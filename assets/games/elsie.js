// Elsie's Number Blocks: collect blocks, grow to twelve, bubble the giant bugs. Nothing can be lost for good.
var MAX = 12, NAMES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve'];
var COLORS = ['#2ec4b6', '#2ec4b6', '#ff6fb5', '#8ac926', '#9b5de5', '#ff924c', '#4cc9f0', '#f15bb5', '#ffca3a', '#5a78ff', '#ff595e', '#00d1a0', '#ffd23f'];
var view = document.getElementById('gl'), hud = document.getElementById('hud'), c = hud.getContext('2d'), W = 1280, H = 720;
hud.width = W; hud.height = H;
var renderer = new T.WebGLRenderer({canvas: view, antialias: true, powerPreference: 'high-performance'});
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
var camera = new T.PerspectiveCamera(60, W / H, 0.5, 900);

var pads = {}, scene, sky, hero, blocks = [], bugs = [], bubbles = [], bits = [], t = 0, screen = 'title', paused = false;
var me = {x: 0, z: 9, y: 0, vy: 0, face: Math.PI, count: 1, safe: 0, shot: 0, hop: 0}, camAngle = Math.PI, camTurn = 0;
var banner = null, popped = 0, wonAt = 0, saidAt = 0, inviteImage = null, fps = 60, frames = 0, fpsAt = 0, worldNumber = 0, lastSky = -1, ac;

function store(k, v) { try { if (v === undefined) return +localStorage.getItem(k) || 0; localStorage.setItem(k, v); } catch (e) { return 0; } }
function say(text) {
  saidAt = t;
  if (window.TV) TV.say(text);
  else if (window.speechSynthesis) { speechSynthesis.cancel(); speechSynthesis.speak(new SpeechSynthesisUtterance(text)); }
}
function cheer(text, spoken) { banner = {text: text, at: t}; say(spoken || text); }
function note(n, at, len, type, vol) {
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    var o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + (at || 0);
    o.type = type || 'triangle'; o.frequency.value = 262 * Math.pow(2, n / 12);
    g.gain.setValueAtTime(vol || 0.2, s); g.gain.exponentialRampToValueAtTime(0.001, s + (len || 0.25));
    o.connect(g); g.connect(ac.destination); o.start(s); o.stop(s + (len || 0.25));
  } catch (e) {}
}
function tune(notes, step) { notes.forEach(function (n, i) { note(n, i * (step || 0.09), 0.3); }); }

// ---------- the pieces ----------
function mat(color) { return new T.MeshLambertMaterial({color: color}); }
function ball(parent, color, x, y, z, sx, sy, sz, basic) {
  var m = new T.Mesh(BALL, basic ? new T.MeshBasicMaterial({color: color}) : mat(color));
  m.position.set(x, y, z); m.scale.set(sx, sy || sx, sz || sx); parent.add(m); return m;
}
var shadowMat = new T.MeshBasicMaterial({color: '#000', transparent: true, opacity: 0.22, depthWrite: false}), DISC = new T.CircleGeometry(1, 20);
function shadow(r) { var m = new T.Mesh(DISC, shadowMat); m.rotation.x = -Math.PI / 2; m.scale.setScalar(r); scene.add(m); return m; }
var CUBE = new T.BoxGeometry(0.94, 0.94, 0.94);

// The hero is two blocks wide, like a ten frame, with a face on top.
function buildHero() {
  if (hero) { scene.remove(hero); scene.remove(hero.userData.shadow); }
  var g = new T.Group(), n = me.count, color = COLORS[n], rows = Math.ceil(n / 2);
  for (var i = 1; i <= n; i++) {
    var row = Math.floor((i - 1) / 2), alone = i === n && n % 2;
    var cube = new T.Mesh(CUBE, mat(color)); cube.position.set(alone ? 0 : (i % 2 ? -0.48 : 0.48), 0.75 + row, 0); g.add(cube);
  }
  var head = 0.75 + rows + 0.15, h = new T.Group(); h.position.y = head; g.add(h);
  ball(h, color, 0, 0, 0, 0.75, 0.68, 0.7);
  [-0.27, 0.27].forEach(function (x) { ball(h, '#fff', x, 0.1, 0.55, 0.22, 0.25, 0.18, true); ball(h, '#14183a', x, 0.09, 0.71, 0.11, 0.13, 0.08, true); });
  ball(h, '#14183a', 0, -0.24, 0.66, 0.22, 0.07, 0.06, true);
  ball(h, '#ffd23f', 0, 0.75, 0, 0.13);
  g.userData.arms = [-1, 1].map(function (s) {
    var arm = new T.Group(); arm.position.set(s * (n > 1 ? 0.95 : 0.47), 0.75 + Math.max(0, rows - 1) * 0.6, 0); g.add(arm);
    ball(arm, color, s * 0.3, -0.1, 0, 0.36, 0.14, 0.14); ball(arm, '#fff', s * 0.62, -0.12, 0, 0.18); return arm;
  });
  g.userData.feet = [-0.45, 0.45].map(function (x) { return ball(g, '#ff595e', x, 0.14, 0.1, 0.34, 0.2, 0.48); });
  var gun = new T.Group(); gun.position.set(0.66, -0.12, 0.15); g.userData.arms[1].add(gun);
  ball(gun, '#4cc9f0', 0, 0, 0.2, 0.2, 0.2, 0.42); ball(gun, '#ff6fb5', 0, 0.14, 0.02, 0.2); ball(gun, '#ffd23f', 0, 0, 0.64, 0.14);
  g.userData.top = head + 1; g.userData.shadow = shadow(1.2);
  hero = g; scene.add(g);
}

function clearSpot(min, max) {
  for (var i = 0; i < 40; i++) {
    var a = Math.random() * 6.283, d = min + Math.random() * (max - min), x = me.x + Math.cos(a) * d, z = me.z + Math.sin(a) * d;
    if (Math.hypot(x, z) < WORLD - 8 && colliders.every(function (o) { return Math.hypot(o.x - x, o.z - z) > o.r + 2; })) return {x: x, z: z};
  }
  return {x: (Math.random() - 0.5) * 16, z: 8 + Math.random() * 6};
}

function addBlock(x, z, fromY) {
  var color = COLORS[1 + Math.floor(Math.random() * 12)], g = new T.Group();
  var cube = new T.Mesh(new T.BoxGeometry(1.3, 1.3, 1.3), new T.MeshLambertMaterial({color: color, emissive: color, emissiveIntensity: 0.35}));
  g.add(cube);
  var beam = new T.Mesh(POLE, new T.MeshBasicMaterial({color: color, transparent: true, opacity: 0.22, depthWrite: false}));
  beam.scale.set(0.5, 14, 0.5); beam.position.y = 7.5; g.add(beam);
  scene.add(g);
  blocks.push({g: g, cube: cube, x: x, z: z, fall: fromY || 0, age: 0, shadow: shadow(0.9)});
}
function removeBlock(i) { scene.remove(blocks[i].g); scene.remove(blocks[i].shadow); blocks.splice(i, 1); }

function addBug() {
  var at = clearSpot(26, 60), kind = Math.floor(Math.random() * 3), g = new T.Group(), legs = [];
  var color = ['#ff595e', '#9b5de5', '#8ac926'][kind], i;
  if (kind === 2) for (i = 0; i < 5; i++) ball(g, i % 2 ? '#b5e655' : color, 0, 1.2, -i * 1.15, 1.05 - i * 0.08);
  else {
    ball(g, color, 0, 1.6, -0.3, 1.8, 1.4, 2.1);
    if (kind === 0) for (i = 0; i < 6; i++) ball(g, '#2b2140', (i % 2 ? 0.9 : -0.9), 2.55, -1.6 + Math.floor(i / 2) * 0.95, 0.35, 0.3, 0.35);
    else { ball(g, '#d6c4ff', -1, 2.8, -0.6, 1.1, 0.2, 1.7); ball(g, '#d6c4ff', 1, 2.8, -0.6, 1.1, 0.2, 1.7); }
  }
  ball(g, kind === 2 ? color : '#4a3b78', 0, 1.7, 1.55, 1.05);
  [-0.45, 0.45].forEach(function (x) {  // big friendly eyes and feelers
    ball(g, '#fff', x, 2.1, 2.35, 0.42, 0.45, 0.3, true); ball(g, '#14183a', x, 2.05, 2.62, 0.2, 0.22, 0.12, true);
    ball(g, '#4a3b78', x * 1.3, 3, 1.8, 0.09, 0.55, 0.09); ball(g, '#ffd23f', x * 1.3, 3.55, 1.8, 0.25);
  });
  if (kind !== 2) for (i = 0; i < 6; i++) legs.push(ball(g, '#4a3b78', (i % 2 ? 1.7 : -1.7), 0.45, -1.3 + Math.floor(i / 2) * 1.1, 0.2, 0.6, 0.2));
  scene.add(g);
  bugs.push({g: g, x: at.x, z: at.z, a: Math.random() * 6.283, turn: 0, legs: legs, caught: 0, wait: 0, shadow: shadow(2.2)});
}

function newWorld() {
  var i = Math.floor(Math.random() * SKIES.length);
  if (i === lastSky) i = (i + 1) % SKIES.length;
  lastSky = i; worldNumber++;
  var w = buildWorld(1 + Math.floor(Math.random() * 1e9), i);
  scene = w.scene; sky = w.sky; hero = null; blocks = []; bugs = []; bubbles = []; bits = [];
  me = {x: 0, z: 9, y: 0, vy: 0, face: Math.PI, count: 1, safe: 3, shot: 0, hop: 0}; wonAt = 0; popped = 0;
  buildHero();
  // start on a path out of town; the first block is right in front of you, so the idea is clear at once
  var ox = Math.cos(w.lane), oz = Math.sin(w.lane);
  me.x = ox * 19; me.z = oz * 19; me.face = camAngle = Math.atan2(ox, oz);
  addBlock(ox * 26, oz * 26);
  for (i = 0; i < 9; i++) { var at = clearSpot(12, 55); addBlock(at.x, at.z); }
  for (i = 0; i < 6; i++) addBug();
}

// ---------- controls ----------
function padFor(id) { return pads[id] || (pads[id] = {x: 0, y: 0, cx: 0, a: 0, b: 0, l: 0, r: 0, start: 0, gas: 0}); }
function input(id, control, value) {
  var p = padFor(id), was = p[control];
  p[control] = value;
  if (!value || was) return;
  if (control === 'start') { if (screen === 'play') paused = !paused; else if (screen === 'title') startPlay(); return; }
  if (control !== 'a' && control !== 'b') return;
  if (screen === 'title') startPlay();
  else if (paused) paused = false;
  else if (screen === 'won' && t - wonAt > 4) { newWorld(); startPlay(); }
  else if (screen === 'play') { if (control === 'b') jump(); else me.shot = 0; }
}
function leave(id) { delete pads[id]; }
function freeze() { paused = screen === 'play'; }
function thaw() {}
function back() { if (screen === 'play') { paused = !paused; } return 'stay'; }  // hold Back to leave
function invite(picture) { var img = new Image(); img.onload = function () { inviteImage = img; }; img.src = picture; }

function startPlay() { screen = 'play'; paused = false; cheer('Find the blocks!', 'Hi Elsie! Let’s find the blocks!'); tune([0, 4, 7, 12]); }
function jump() { if (me.y <= height(me.x, me.z) + 0.05) { me.vy = 11; note(7, 0, 0.18, 'sine'); note(14, 0.08, 0.2, 'sine'); } }

function stick() {
  var x = 0, y = 0, cam = 0, fire = false;
  for (var id in pads) {
    var p = pads[id];
    if (Math.abs(p.x) > Math.abs(x)) x = p.x;
    if (Math.abs(p.y) > Math.abs(y)) y = p.y;
    cam += (p.cx || 0) + (p.r ? 1 : 0) - (p.l ? 1 : 0);
    if (p.a || p.gas > 0) fire = true;
  }
  return {x: x, y: y, cam: Math.max(-1, Math.min(1, cam)), fire: fire};
}

// ---------- playing ----------
function nearest(list, range) {
  var best = null, bd = range || 1e9;
  list.forEach(function (o) { var d = Math.hypot(o.x - me.x, o.z - me.z); if (d < bd && !o.caught && !o.wait) { bd = d; best = o; } });
  return best;
}

function push(o, r) {
  colliders.forEach(function (s) {
    var dx = o.x - s.x, dz = o.z - s.z, d = Math.hypot(dx, dz), min = s.r + r;
    if (d < min && d > 0.001) { o.x = s.x + dx / d * min; o.z = s.z + dz / d * min; }
  });
  var far = Math.hypot(o.x, o.z);
  if (far > WORLD) { o.x *= WORLD / far; o.z *= WORLD / far; }
}

function shoot() {
  me.shot = 0.22;
  var dir = me.face, target = nearest(bugs, 30);
  if (target) {  // little hands get help aiming
    var want = Math.atan2(target.x - me.x, target.z - me.z), off = Math.atan2(Math.sin(want - me.face), Math.cos(want - me.face));
    if (Math.abs(off) < 1.3) { dir = want; me.face = want; }
  }
  var m = new T.Mesh(BALL, new T.MeshBasicMaterial({color: '#bff4ff', transparent: true, opacity: 0.65}));
  ball(m, '#fff', -0.35, 0.4, 0.5, 0.2, 0.2, 0.2, true);
  m.scale.setScalar(0.55); scene.add(m);
  bubbles.push({g: m, x: me.x + Math.sin(dir) * 1.6, z: me.z + Math.cos(dir) * 1.6, y: me.y + 1.6, dx: Math.sin(dir) * 24, dz: Math.cos(dir) * 24, life: 1.5});
  note(19 + Math.random() * 5, 0, 0.12, 'sine', 0.1);
}

function burst(x, y, z, color, n) {
  for (var i = 0; i < n && bits.length < 220; i++) {
    var m = new T.Mesh(CUBE, new T.MeshBasicMaterial({color: color || COLORS[1 + i % 12]}));
    m.scale.setScalar(0.18 + Math.random() * 0.2); m.position.set(x, y, z); scene.add(m);
    bits.push({g: m, vx: (Math.random() - 0.5) * 10, vy: 4 + Math.random() * 9, vz: (Math.random() - 0.5) * 10, life: 1.2 + Math.random()});
  }
}

function collect(i) {
  var b = blocks[i];
  burst(b.x, me.y + 2, b.z, null, 14);
  removeBlock(i);
  if (me.count >= MAX) return;
  me.count++; buildHero(); me.hop = 0.5;
  tune([me.count, me.count + 4, me.count + 7]);
  var n = me.count;
  if (n === MAX) return win();
  var extra = n === 6 ? ' Halfway there!' : n === 10 ? ' Wow, so tall!' : n === 2 ? ' Great job!' : n === 11 ? ' Just one more!' : '';
  cheer(NAMES[n] + ' blocks!' + extra);
}

function win() {
  screen = 'won'; wonAt = t;
  var giants = store('elsie-giants') + 1; store('elsie-giants', giants);
  cheer('TWELVE! You are GIANT!', 'Hooray! Twelve blocks! You did it, Elsie! You are a giant!');
  tune([0, 4, 7, 12, 7, 12, 16, 19, 24], 0.14);
  bugs.forEach(function (b) { if (!b.wait) b.caught = b.caught || 0.01; });
}

function bumped(bug) {
  me.safe = 3;
  var dx = me.x - bug.x, dz = me.z - bug.z, d = Math.hypot(dx, dz) || 1;
  me.x += dx / d * 4; me.z += dz / d * 4; push(me, 1.1); me.vy = 7;
  note(-5, 0, 0.3, 'sine'); note(-10, 0.12, 0.35, 'sine');
  if (me.count > 1) {
    me.count--; buildHero();
    var at = clearSpot(6, 11); addBlock(at.x, at.z, 8);  // the block you dropped lands nearby
    cheer('Oopsie! Get it back!', 'Oopsie! Grab your block!');
  } else cheer('Boing!');
}

function update(dt) {
  t += dt; moveSky(dt, t);
  var u = hero.userData, s = stick(), playing = screen === 'play' && !paused;
  if (paused) return;
  camTurn = s.cam;
  var mag = Math.min(1, Math.hypot(s.x, s.y)), moving = playing && mag > 0.2;
  if (moving) {  // up means "away from the camera"
    var go = camAngle + Math.atan2(-s.x, -s.y);
    var turn = Math.atan2(Math.sin(go - me.face), Math.cos(go - me.face));
    me.face += turn * Math.min(1, 12 * dt);
    var speed = 11 * mag;
    me.x += Math.sin(go) * speed * dt; me.z += Math.cos(go) * speed * dt; push(me, 1.1);
    // the camera drifts round behind you, but not while you walk toward it
    var behind = Math.atan2(Math.sin(me.face - camAngle), Math.cos(me.face - camAngle));
    if (Math.abs(behind) < 2.4) camAngle += behind * Math.min(1, 1.3 * dt);
  }
  camAngle -= camTurn * 2.2 * dt;
  var floor = height(me.x, me.z);
  me.vy -= 28 * dt; me.y += me.vy * dt;
  if (me.y <= floor) { me.y = floor; me.vy = 0; }
  me.safe = Math.max(0, me.safe - dt); me.hop = Math.max(0, me.hop - dt); me.shot -= dt;
  if (playing && s.fire && me.shot <= 0) shoot();

  hero.position.set(me.x, me.y + (moving ? Math.abs(Math.sin(t * 11)) * 0.18 : 0), me.z);
  hero.rotation.y = screen === 'title' ? me.face + Math.PI + Math.sin(t) * 0.4 : me.face;  // says hello on the start screen
  hero.scale.setScalar(1 + me.hop * 0.3);
  hero.visible = me.safe <= 0 || screen !== 'play' || Math.floor(t * 9) % 2 === 0 || me.safe > 2.6;
  u.shadow.position.set(me.x, floor + 0.08, me.z);
  u.feet.forEach(function (f, i) { f.position.z = 0.1 + (moving ? Math.sin(t * 11 + i * 3.14) * 0.45 : 0); });
  u.arms.forEach(function (arm, i) { arm.rotation.z = screen === 'won' ? (i ? 1 : -1) * (0.8 + Math.sin(t * 9) * 0.4) : 0; arm.rotation.y = i === 1 && s.fire ? -1.4 : 0; });

  for (var i = blocks.length - 1; i >= 0; i--) {
    var b = blocks[i];
    b.age += dt; b.fall = Math.max(0, b.fall - 14 * dt);
    var dist = Math.hypot(b.x - me.x, b.z - me.z);
    if (playing && b.fall === 0 && b.age > 0.8 && dist < 5) { b.x += (me.x - b.x) * Math.min(1, 4 * dt); b.z += (me.z - b.z) * Math.min(1, 4 * dt); }
    var gy = height(b.x, b.z);
    b.g.position.set(b.x, gy + 1.4 + Math.sin(t * 3 + b.x) * 0.3 + b.fall, b.z);
    b.cube.rotation.y += dt * 1.6; b.shadow.position.set(b.x, gy + 0.07, b.z);
    if (playing && b.age > 0.8 && dist < 1.9) collect(i);
  }
  // keep some blocks about, and always one close enough to see
  if (playing) {
    if (blocks.length < 9) { var at = clearSpot(20, 50); addBlock(at.x, at.z, 18); }
    var close = nearest(blocks, 40);
    if (!close) { at = clearSpot(12, 22); addBlock(at.x, at.z, 18); }
  }

  bugs.forEach(function (bug) {
    if (bug.wait) {
      bug.wait -= dt;
      if (bug.wait <= 0 && screen !== 'won') { var at = clearSpot(35, 60); bug.x = at.x; bug.z = at.z; bug.wait = 0; bug.caught = 0; bug.g.visible = bug.shadow.visible = true; bug.g.scale.setScalar(1); if (bug.bubble) bug.g.remove(bug.bubble); bug.bubble = null; }
      return;
    }
    if (bug.caught) {  // floats away in a bubble and pops
      bug.caught += dt;
      if (!bug.bubble) { bug.bubble = ball(bug.g, '#bff4ff', 0, 1.8, 0, 3.6, 3.6, 3.6, true); bug.bubble.material.transparent = true; bug.bubble.material.opacity = 0.35; bug.bubble.material.depthWrite = false; }
      var lift = bug.caught * bug.caught * 3.2;
      bug.g.position.set(bug.x, height(bug.x, bug.z) + lift, bug.z); bug.g.rotation.y += dt * 2; bug.shadow.visible = false;
      if (bug.caught > 2.2) { burst(bug.x, height(bug.x, bug.z) + lift, bug.z, null, 20); note(24, 0, 0.1, 'square', 0.1); bug.g.visible = false; bug.wait = 7; }
      return;
    }
    var dx = me.x - bug.x, dz = me.z - bug.z, d = Math.hypot(dx, dz), chase = playing && d < 18 && me.safe <= 0 && Math.hypot(me.x, me.z) > 12;
    bug.turn -= dt;
    if (chase) bug.a = Math.atan2(dx, dz);
    else if (bug.turn <= 0) { bug.turn = 2 + Math.random() * 3; bug.a += (Math.random() - 0.5) * 2.5; }
    var sp = chase ? 4.6 : 2.6;  // always slower than you
    bug.x += Math.sin(bug.a) * sp * dt; bug.z += Math.cos(bug.a) * sp * dt; push(bug, 2);
    if (Math.hypot(bug.x, bug.z) < 14) bug.a = Math.atan2(bug.x, bug.z);  // bugs stay out of the town square
    var y = height(bug.x, bug.z);
    bug.g.position.set(bug.x, y + Math.abs(Math.sin(t * 6 + bug.x)) * 0.2, bug.z); bug.g.rotation.y = bug.a;
    bug.legs.forEach(function (leg, i) { leg.position.y = 0.45 + Math.max(0, Math.sin(t * 10 + i * 2)) * 0.25; });
    bug.shadow.position.set(bug.x, y + 0.06, bug.z);
    if (playing && me.safe <= 0 && d < 2.9 && me.y < y + 3) bumped(bug);
  });

  for (i = bubbles.length - 1; i >= 0; i--) {
    var bl = bubbles[i];
    bl.life -= dt; bl.x += bl.dx * dt; bl.z += bl.dz * dt;
    var want = height(bl.x, bl.z) + 1.7;
    bl.y += (want - bl.y) * Math.min(1, 7 * dt);
    bl.g.position.set(bl.x, bl.y + Math.sin(t * 14 + i) * 0.1, bl.z);
    bl.g.scale.setScalar(Math.min(1.1, 0.55 + (1.5 - bl.life)));
    var hit = null;
    bugs.forEach(function (bug) { if (!hit && !bug.caught && !bug.wait && Math.hypot(bug.x - bl.x, bug.z - bl.z) < 3) hit = bug; });
    if (hit) {
      hit.caught = 0.01; popped++; tune([12, 16, 19]);
      if (popped === 1) cheer('Bubbled!', 'Yay! You bubbled a bug!');
      else if (popped % 5 === 0) cheer('Bubble champion!', popped + ' bugs! You are a bubble champion!');
      else if (t - saidAt > 3) cheer(['Pop!', 'Nice shot!', 'Bye bye bug!'][popped % 3]);
    }
    if (hit || bl.life <= 0) { scene.remove(bl.g); bl.g.material.dispose(); bubbles.splice(i, 1); }
  }
  for (i = bits.length - 1; i >= 0; i--) {
    var p = bits[i];
    p.life -= dt; p.vy -= 16 * dt; p.g.position.x += p.vx * dt; p.g.position.y += p.vy * dt; p.g.position.z += p.vz * dt; p.g.rotation.x += dt * 6; p.g.rotation.y += dt * 5;
    if (p.life <= 0) { scene.remove(p.g); p.g.material.dispose(); bits.splice(i, 1); }
  }
  if (screen === 'won' && Math.random() < dt * 5) burst(me.x + (Math.random() - 0.5) * 16, me.y + 6 + Math.random() * 8, me.z + (Math.random() - 0.5) * 16, null, 8);

  // camera: further back and higher the bigger you are
  var size = u.top, back = screen === 'won' ? camAngle + Math.sin((t - wonAt) * 0.4) * 1.2 : camAngle;
  var far = 10 + size * 1.15, high = 7 + size * 0.85;
  var cx = me.x - Math.sin(back) * far, cz = me.z - Math.cos(back) * far;
  // if a tree or house is in the way, look over the top of it
  var hidden = colliders.some(function (o) {
    var dx = cx - me.x, dz = cz - me.z, k = Math.max(0, Math.min(1, ((o.x - me.x) * dx + (o.z - me.z) * dz) / (dx * dx + dz * dz)));
    return k > 0.08 && Math.hypot(me.x + dx * k - o.x, me.z + dz * k - o.z) < o.r + 1.4;
  });
  if (hidden) { cx = me.x - Math.sin(back) * far * 0.65; cz = me.z - Math.cos(back) * far * 0.65; high += 9; }
  var cy = Math.max(me.y + high, height(cx, cz) + 3);
  camera.position.lerp(new T.Vector3(cx, cy, cz), Math.min(1, 3.5 * dt));
  camera.lookAt(me.x, me.y + size * 0.55, me.z);
}

// ---------- words on top ----------
function text(s, x, y, size, color, align) {
  c.font = '900 ' + size + 'px sans-serif'; c.textAlign = align || 'center'; c.textBaseline = 'middle';
  c.lineJoin = 'round'; c.lineWidth = size / 6; c.strokeStyle = '#2b2a6b'; c.strokeText(s, x, y);
  c.fillStyle = color || '#fff'; c.fillText(s, x, y);
}
function card(x, y, w, h, color, r) {
  c.fillStyle = color; c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.fill();
}

function drawHud() {
  c.clearRect(0, 0, W, H);
  if (screen === 'title') {
    text('Elsie’s', W / 2, 110, 70, '#ff8ac4'); text('Number Blocks', W / 2, 205, 104, '#ffe135');
    text('Press A to play!', W / 2, 615 + Math.sin(t * 4) * 6, 48);
    text('Stick: walk    A: bubbles    B: jump', W / 2, 678, 26);
    if (inviteImage) { card(W - 168, H - 190, 144, 144, '#fff', 14); c.drawImage(inviteImage, W - 160, H - 182, 128, 128); text('Phone controller', W - 96, H - 24, 18); }
  } else {
    card(24, 20, 12 * 46 + 28, 74, '#ffffffcc', 24);
    for (var i = 1; i <= MAX; i++) {
      var x = 40 + (i - 1) * 46;
      card(x, 36, 40, 42, i <= me.count ? COLORS[me.count] : '#c9cbe3', 9);
      text(i, x + 20, 58, 22);
    }
    text(me.count, W - 100, 82, 120, COLORS[me.count]);
    var to = screen === 'play' && !paused && nearest(blocks);
    if (to && Math.hypot(to.x - me.x, to.z - me.z) > 9) {  // an arrow that points to the closest block
      var a = Math.atan2(to.x - me.x, to.z - me.z) - camAngle;
      c.save(); c.translate(W / 2, 158); c.rotate(Math.atan2(-Math.cos(a), -Math.sin(a)));
      c.beginPath(); c.moveTo(48, 0); c.lineTo(-20, -32); c.lineTo(-6, 0); c.lineTo(-20, 32); c.closePath();
      c.lineWidth = 8; c.strokeStyle = '#2b2a6b'; c.stroke(); c.fillStyle = '#ffe135'; c.fill(); c.restore();
    }
  }
  if (banner && t - banner.at < 3) {
    var age = t - banner.at, pop = Math.min(1, age * 5);
    text('✨ ' + banner.text + ' ✨', W / 2, H * 0.34, 30 + 34 * pop, '#ffe135');
  }
  if (screen === 'won' && t - wonAt > 4) {
    text('Giant buddy!  ' + Array(Math.min(8, store('elsie-giants')) + 1).join('★'), W / 2, 560, 52, '#ffe135');
    text('Press A for a new world', W / 2, 640, 40);
  }
  if (paused) { c.fillStyle = '#1b1f5acc'; c.fillRect(0, 0, W, H); text('Paused', W / 2, 290, 90); text('Press A to keep playing', W / 2, 420, 40, '#ffe135'); text('Grown-ups: hold Back to leave', W / 2, 500, 26); }
  text(fps + ' fps', W - 10, H - 12, 14, '#fff', 'right');
}

document.addEventListener('keydown', function (e) { if (!e.repeat) keys(e, 1); });
document.addEventListener('keyup', function (e) { keys(e, 0); });
function keys(e, v) {  // for keyboards
  var k = {ArrowLeft: ['x', -1], ArrowRight: ['x', 1], ArrowUp: ['y', -1], ArrowDown: ['y', 1], ' ': ['a', 1], Enter: ['a', 1], b: ['b', 1], p: ['start', 1]}[e.key];
  if (k) input('keys', k[0], v ? k[1] : 0);
}

newWorld();
var before = 0;
requestAnimationFrame(function frame(now) {
  var dt = Math.min(0.05, (now - before) / 1000 || 0); before = now;
  update(dt); renderer.render(scene, camera); drawHud();
  frames++; if (now - fpsAt > 1000) { fps = Math.round(frames * 1000 / (now - fpsAt)); frames = 0; fpsAt = now; }
  requestAnimationFrame(frame);
});
