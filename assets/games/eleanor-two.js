// Two players, side by side. Off unless it is turned on in the pause menu.
// The game is written around one doll (me, hero, camera...). For player 2 those are swapped in,
// the same code runs, and player 1 is swapped back.
var two = {on: false, active: false, cur: 0, p: [{}, {}], id: null, hostId: null, look: null}, lastId = null, lastReal = -1e9;

function stash() { var p = two.p[two.cur]; p.me = me; p.hero = hero; p.shadow = shadow; p.safe = safe; p.camAngle = camAngle; p.camera = camera; p.health = health; p.healWait = healWait; p.healers = healers; p.peek = peek; }
function use(i) {
  if (i === two.cur) return;
  stash(); two.cur = i;
  var p = two.p[i];
  me = p.me; hero = p.hero; shadow = p.shadow; safe = p.safe; camAngle = p.camAngle; camera = p.camera; health = p.health; healWait = p.healWait; healers = p.healers; peek = p.peek;
}
// run something once for every player
function each(fn) {
  use(0);
  fn(0);
  if (two.active) { use(1); fn(1); use(0); }
}
function meOf(i) { return i === two.cur ? me : two.p[i].me; }
function anyone(test) { return test(me) || (two.active && test(meOf(1 - two.cur))); }
function nearestPlayer(x, z) {
  var a = meOf(0), b = meOf(1);
  return (a.dead || Math.hypot(b.x - x, b.z - z) < Math.hypot(a.x - x, a.z - z)) && !b.dead ? 1 : 0;
}

function lookDoll(o) {
  var doll = makeDoll('mimi', o), gun = makeGun();
  gun.position.set(0.46, -0.52, 0.12); doll.userData.arms[1].add(gun);
  return doll;
}
function ring(doll, color) {
  var r = new T.Mesh(new T.RingGeometry(0.95, 1.25, 24), new T.MeshBasicMaterial({color: color, side: T.DoubleSide}));
  r.rotation.x = -Math.PI / 2; r.position.y = 0.12; doll.add(r); doll.userData.ring = r;
}
// put player 2 into whatever world we are in, beside player 1
function addPartner() {
  use(0); stash();
  var a = two.p[0], b = two.p[1], x = a.me.x + 2.2, z = a.me.z, y = floorAt(x, z, a.me.y + 1);
  if (y < -900 || Math.abs(y - a.me.y) > 1.5) { x = a.me.x; y = a.me.y; }
  b.hero = lookDoll(two.look || OUTFITS[2]); ring(b.hero, '#4cc9f0'); scene.add(b.hero);
  if (!a.hero.userData.ring) ring(a.hero, '#ff6fb5');
  b.shadow = new T.Mesh(DISC, a.shadow.material); b.shadow.rotation.x = -Math.PI / 2; scene.add(b.shadow);
  b.me = {x: x, y: y, z: z, vx: 0, vz: 0, vy: 0, face: a.me.face, ground: TERRAIN, stage: 0, landed: -9, lastGround: 0, buffer: 0, flip: 0, shot: 0, safe: 2, stomp: 0, bubble: null};
  b.safe = [{x: x, y: y, z: z}]; b.camAngle = a.camAngle; b.camera = new T.PerspectiveCamera(60, W / H, 0.5, 800); b.camera.position.copy(a.camera.position);
  b.health = MAX_HALF; b.healWait = 0; b.healers = []; b.peek = 0;
  two.active = true;
}
function dropPartner() {
  if (!two.active) return;
  use(0);
  var b = two.p[1];
  scene.remove(b.hero); scene.remove(b.shadow); b.healers.forEach(function (h) { scene.remove(h.g); });
  if (hero.userData.ring) { hero.remove(hero.userData.ring); delete hero.userData.ring; }
  two.active = false; two.id = null;
}
function setTwo(on) {
  two.on = on; two.hostId = lastId;
  if (!on) dropPartner();
}

// which player a controller drives
function playerOf(id) { return two.active && id === two.id ? 1 : 0; }

// Called for every button and stick. Returns true when there is nothing more to do with it.
function twoInput(id, control, value, was) {
  var now = Date.now();
  if (id !== 'remote') {
    if (value) { lastReal = now; if (pads.remote) pads.remote.x = pads.remote.y = pads.remote.a = pads.remote.b = 0; }
    lastId = id;
  } else if (screen === 'play' && !paused && control !== 'start' && now - lastReal < 120000) {
    padFor(id)[control] = 0; return true;  // a real controller is in use: the TV remote stays out of it
  }
  // player 2 joins with A on a second controller
  if (two.on && !two.active && screen === 'play' && !paused && control === 'a' && value && !was && id !== 'remote' && id !== two.hostId) {
    two.id = id; addPartner(); title('Player 2 is here!'); Audio3.play('pop'); Audio3.say('letsgo'); return true;
  }
  if (control === 'hop') { if (value && !was && two.active && !paused) hopOver(playerOf(id)); return true; }
  return false;
}
// jump across to the other player
function hopOver(i) {
  use(i);
  var other = two.p[1 - i], to = other.safe[other.safe.length - 1];
  if (!me.dead && !other.me.dead) {
    if (me.bubble) { hero.remove(me.bubble.mesh); me.bubble = null; }
    me.x = to.x; me.y = to.y + 0.3; me.z = to.z; me.vx = me.vy = me.vz = 0; me.ground = null; me.safe = 1.5;
    safe.length = 0; safe.push({x: to.x, y: to.y, z: to.z}); burst(me.x, me.y + 2, me.z, 16); Audio3.play('pop');
  }
  use(0);
}
// the dollhouse shares one screen, so nobody is left out of sight
function keepTogether() {
  if (!two.active || level.id !== 'hub') return;
  var b = two.p[1].me, far = Math.abs(b.x - me.x) > 24 || Math.abs(b.y - me.y) > 6 && me.ground && b.ground;
  if (far) hopOver(1);
}

// ---------- drawing ----------
var splitNow = false;
function lens(cam, split) {
  var aspect = split ? W / 2 / H : W / H;
  if (cam.aspect !== aspect) { cam.aspect = aspect; cam.fov = split ? 74 : 60; cam.updateProjectionMatrix(); }
}
// things that depend on who is looking
function lookFrom() {
  roofs.forEach(function (r) { r.mesh.visible = !(Math.abs(me.x - r.x) < r.hx && Math.abs(me.z - r.z) < r.hz); });
  critters.forEach(function (b) { b.g.visible = Math.hypot(b.g.position.x - me.x, b.g.position.z - me.z) < 55; });
  blooms.forEach(function (f) { f.g.visible = Math.hypot(f.x - me.x, f.z - me.z) < 55; });
  if (flakes) flakes.position.set(me.x, me.y - 2, me.z);
  foes.forEach(function (f) { f.g.visible = Math.hypot(me.x - f.x, me.z - f.z) < 70 && (!f.def.rises || f.up > 0 || !!f.dead); });
}
function drawWorld() {
  var split = two.active && level.id !== 'hub' && screen === 'play';
  if (split !== splitNow) { splitNow = split; renderer.setScissorTest(split); if (!split) renderer.setViewport(0, 0, W, H); }
  if (!split) { lens(camera, false); renderer.render(scene, camera); return; }
  each(function (i) {
    lens(camera, true); lookFrom();
    renderer.setViewport(i * W / 2, 0, W / 2, H); renderer.setScissor(i * W / 2, 0, W / 2, H);
    renderer.render(scene, camera);
  });
}
function arrowAt(x, y, a, color) {
  c.save(); c.translate(x, y); c.scale(0.62, 0.62); c.rotate(Math.atan2(-Math.cos(a), -Math.sin(a)));
  c.beginPath(); c.moveTo(34, 0); c.lineTo(-16, -24); c.lineTo(-5, 0); c.lineTo(-16, 24); c.closePath();
  c.lineWidth = 7; c.strokeStyle = '#2b2a6b'; c.stroke(); c.fillStyle = color; c.fill(); c.restore();
}
// each half gets its own hearts, an arrow to the goal and one to the other player
function drawSplitHud() {
  c.fillStyle = '#1b1f5a'; c.fillRect(W / 2 - 3, 0, 6, H);
  each(function (i) {
    var left = i * W / 2, g = goal(), other = two.p[1 - i].me;
    c.save(); c.translate(left, 0); drawHearts(i === 0); c.restore();
    if (g && Math.hypot(g.x - me.x, g.z - me.z) > 9) arrowAt(left + W / 2 - 40, 170, Math.atan2(g.x - me.x, g.z - me.z) - camAngle, '#ffe135');
    if (Math.hypot(other.x - me.x, other.z - me.z) > 14) {
      var a = Math.atan2(other.x - me.x, other.z - me.z) - camAngle;
      arrowAt(left + W / 4 - Math.sin(a) * 280, H / 2 - Math.cos(a) * 280, a, i ? '#ff6fb5' : '#4cc9f0');
    }
  });
}
