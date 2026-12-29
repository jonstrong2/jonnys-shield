// Hearts, coins, sticky toy darts, the flop-over, and starting a new game.
var MAX_HALF = 20, health = MAX_HALF, coinsGot = 0, coins = null, loose = [], healers = [], healWait = 0, pool = [], nextDart = 0, partyAt = -9, holdNew = -1;

// ---------- hearts ----------
function hurt(halves) {
  if (me.dead || level.id === 'hub') return false;
  health = Math.max(0, health - halves);
  if (health === 0) { flop(); return true; }
  return false;
}
function flop() {
  if (me.bubble) { hero.remove(me.bubble.mesh); me.bubble = null; }
  me.dead = 0.001; me.vx = me.vz = me.vy = 0;
  var ground = floorAt(me.x, me.z, me.y);
  if (ground < -900 || (level.water !== undefined && ground < level.water)) { var s = safe[safe.length - 1]; me.x = s.x; me.y = s.y; me.z = s.z; } else me.y = ground;
  crossEyes(true); Audio3.play('bump'); Audio3.say('flop', true);
  subtitle = {text: 'Oopsie! Back to the start!', at: t};
}
function crossEyes(on) {
  var u = hero.userData;
  if (on && !u.crosses) u.crosses = u.eyes.map(function (e) {
    var g = group(e.parent, e.position.x, e.position.y, e.position.z + 0.3);
    part(g, BALL, '#ffffff', 0, 0, -0.08, 0.27, 0.27, 0.1);
    [0.785, -0.785].forEach(function (a) { part(g, BOX, '#1b1430', 0, 0, 0.04, 0.44, 0.09, 0.08).rotation.z = a; });
    return g;
  });
  u.eyes.forEach(function (e) { e.visible = !on; });
  if (u.crosses) u.crosses.forEach(function (g) { g.visible = on; });
}
function flopping(dt) {
  me.dead += dt;
  var k = Math.min(1, me.dead * 2.4);
  hero.visible = true; hero.position.set(me.x, me.y + 0.5 * k, me.z); hero.rotation.set(-1.45 * k, me.face, 0, 'YXZ');
  if (me.dead < 2.4) return;
  me.dead = 0; health = MAX_HALF; crossEyes(false); hero.rotation.set(0, Math.PI, 0);
  me.x = level.spawn[0]; me.y = level.spawn[1]; me.z = level.spawn[2]; me.face = Math.PI; me.ground = TERRAIN; TERRAIN.y = me.y; me.safe = 2.5;
  if (two.active) {
    var mate = two.p[1 - two.cur], spot = mate.safe[mate.safe.length - 1];
    if (!mate.me.dead) { me.x = spot.x; me.y = spot.y; me.z = spot.z; TERRAIN.y = me.y; me.ground = null; }
  }
  safe = [{x: me.x, y: me.y, z: me.z}]; camAngle = Math.PI; camera.position.set(me.x, me.y + 8, me.z + 14);
  burst(me.x, me.y + 2, me.z, 30); Audio3.play('pop');
}

function heartShape(size, color) {
  var s = new T.Shape(); s.moveTo(0, -1); s.bezierCurveTo(-1.6, 0.1, -1.1, 1.3, 0, 0.55); s.bezierCurveTo(1.1, 1.3, 1.6, 0.1, 0, -1);
  var g = new T.ExtrudeGeometry(s, {depth: 0.3, bevelEnabled: false}); g.translate(0, 0, -0.15); g.scale(size, size, size);
  return new T.Mesh(g, new T.MeshBasicMaterial({color: color}));
}
// when she is running low, a few hearts turn up nearby: she has to go and get them
function rescueHearts(dt) {
  healWait -= dt;
  if (health < 6 && health > 0 && !healers.length && healWait <= 0 && level.id !== 'hub' && !me.bubble) {
    for (var i = 0; i < 16 && healers.length < 3; i++) {
      var a = t + i * 2.4, far = 9 + (i % 4) * 2, x = me.x + Math.sin(a) * far, z = me.z + Math.cos(a) * far, y = floorAt(x, z, me.y + 1.5), b = level.bounds;
      if (x < b.x0 || x > b.x1 || z < b.z0 || z > b.z1 || y < -900 || Math.abs(y - me.y) > 2 || (level.water !== undefined && y < level.water)) continue;
      var m = heartShape(0.65, '#ff3f6c'); m.position.set(x, y + 1.4, z); scene.add(m); healers.push({g: m, age: 0, y: y + 1.4});
    }
    if (healers.length) { healWait = 30; Audio3.play('open'); Audio3.say('hearts'); }
  }
  for (var n = healers.length - 1; n >= 0; n--) {
    var h = healers[n], p = h.g.position; h.age += dt;
    h.g.rotation.y = camAngle + Math.sin(t * 4 + n) * 0.5; p.y = h.y + Math.sin(t * 4 + n) * 0.25;
    var got = !me.bubble && !me.dead && Math.hypot(p.x - me.x, p.z - me.z) < 1.6 && Math.abs(p.y - me.y - 1.4) < 2.5;
    if (got) { health = Math.min(MAX_HALF, health + 2); Audio3.play('flower'); Audio3.play('star'); burst(p.x, p.y, p.z, 8); }
    if (got || h.age > 40) { scene.remove(h.g); h.g.geometry.dispose(); h.g.material.dispose(); healers.splice(n, 1); }
  }
}

// ---------- coins: one shape drawn many times over ----------
var COIN_GEO = new T.TorusGeometry(0.5, 0.2, 6, 12), coinDummy = new T.Object3D();
function layCoins() {
  coins = null; loose = [];
  if (level.id === 'hub') return;
  var list = [];
  level.paths.forEach(function (pts) {
    var gone = 0;
    for (var i = 1; i < pts.length; i++) {
      var a = pts[i - 1], b = pts[i], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (var d = 4.5 - gone; d < len; d += 4.5) {
        var x = a[0] + (b[0] - a[0]) * d / len, z = a[1] + (b[1] - a[1]) * d / len, y = level.h(x, z);
        if (y !== VOID && !(level.water !== undefined && y < level.water) && !level.solids.some(function (s) { return !s.move && over(s, x, z, 0.3) && s.y > y + 0.2 && s.y - s.h < y + 2; })) list.push({x: x, y: y + 1.2, z: z, got: false});
      }
      gone = (gone + len) % 4.5;
    }
  });
  // and a little pile on top of every platform
  level.solids.forEach(function (s, i) { if (!s.move && !s.wall && !s.post && !s.tower && !s.bed && i % 3 === 0) list.push({x: s.x, y: s.y + 1.2, z: s.z, got: false}); });
  if (!list.length) return;
  var mesh = new T.InstancedMesh(COIN_GEO.clone(), new T.MeshBasicMaterial({color: '#ffcf1a'}), list.length);
  mesh.frustumCulled = false; scene.add(mesh);
  coins = {mesh: mesh, list: list, chime: 0, lastAt: 0};
}
function gotCoin(x, y, z) {
  coinsGot++;
  coins.chime = t - coins.lastAt < 1.2 ? Math.min(12, coins.chime + 1) : 0; coins.lastAt = t;
  Audio3.play('coin', coins.chime);
  if (coinsGot % 50 === 0) {
    health = Math.min(MAX_HALF, health + 4); partyAt = t; Audio3.play('open'); Audio3.say('party', true); title(coinsGot + ' coins! Dance party!');
    burst(x, y + 3, z, 80);
  }
}
function spillCoins(x, y, z, n) {  // toys burst into coins that fly to you
  if (!coins) return;
  for (var i = 0; i < n; i++) {
    var m = new T.Mesh(COIN_GEO.clone(), new T.MeshBasicMaterial({color: '#ffcf1a'})); m.position.set(x, y + 1, z); scene.add(m);
    loose.push({g: m, vx: Math.cos(i * 6.283 / n) * 5, vy: 9, vz: Math.sin(i * 6.283 / n) * 5, age: 0});
  }
}
function moveCoins(dt) {
  if (!coins) return;
  var list = coins.list;
  for (var i = 0; i < list.length; i++) {
    var k = list[i];
    if (!k.got && anyone(function (p) { return !p.bubble && !p.dead && Math.abs(k.x - p.x) < 1.9 && Math.abs(k.z - p.z) < 1.9 && k.y - p.y > -1.5 && k.y - p.y < 3.4; })) { k.got = true; gotCoin(k.x, k.y, k.z); }
    coinDummy.position.set(k.x, k.y, k.z); coinDummy.rotation.set(0, t * 3 + i * 0.4, 0);
    coinDummy.scale.setScalar(k.got || !anyone(function (p) { return Math.hypot(k.x - p.x, k.z - p.z) < 90; }) ? 0 : 1); coinDummy.updateMatrix();
    coins.mesh.setMatrixAt(i, coinDummy.matrix);
  }
  coins.mesh.instanceMatrix.needsUpdate = true;
  for (i = loose.length - 1; i >= 0; i--) {
    var c = loose[i], p = c.g.position; c.age += dt; c.g.rotation.y += dt * 9;
    if (c.age < 0.45) { c.vy -= 30 * dt; p.x += c.vx * dt; p.y += c.vy * dt; p.z += c.vz * dt; }
    var to = two.active ? meOf(nearestPlayer(p.x, p.z)) : me;
    if (c.age >= 0.45) { var pull = Math.min(1, (c.age - 0.3) * 14 * dt); p.x += (to.x - p.x) * pull; p.y += (to.y + 1.4 - p.y) * pull; p.z += (to.z - p.z) * pull; }
    if (c.age > 0.45 && Math.hypot(p.x - to.x, p.z - to.z) < 1.2 || c.age > 3) { gotCoin(p.x, p.y, p.z); scene.remove(c.g); c.g.geometry.dispose(); c.g.material.dispose(); loose.splice(i, 1); }
  }
}

// ---------- toy darts: a few, used over and over ----------
function makeDartPool() {
  pool = []; nextDart = 0;
  for (var i = 0; i < 10; i++) {
    var g = group();
    part(g, CYL, '#ff8a1c', 0, 0, -0.05, 0.14, 0.75, 0.14).rotation.x = Math.PI / 2;
    part(g, CYL, '#ffffff', 0, 0, -0.3, 0.15, 0.08, 0.15).rotation.x = Math.PI / 2;
    part(g, CYL, '#2f7bff', 0, 0, 0.37, 0.17, 0.12, 0.17).rotation.x = Math.PI / 2;
    part(g, CYL, '#2f7bff', 0, 0, 0.47, 0.25, 0.09, 0.25).rotation.x = Math.PI / 2;
    bake(g); g.visible = false; scene.add(g);
    pool.push({g: g, v: new V3(), state: 0, wob: 0, host: null});
  }
}
function fireDart(from, dir) {
  var d = pool[nextDart]; nextDart = (nextDart + 1) % pool.length;
  scene.add(d.g);  // takes it back off whatever it was stuck to
  d.g.visible = true; d.g.scale.setScalar(1.25); d.g.position.copy(from).addScaledVector(dir, 1);
  d.g.traverse(function (m) { if (m.material) { m.material.opacity = 1; m.material.transparent = false; } });
  d.v.copy(dir).multiplyScalar(34); d.state = 1; d.life = 1.4; d.host = null;
  d.g.lookAt(d.g.position.clone().add(d.v));
}
function stickDart(d, host) {
  d.state = 2; d.wob = 0.45; d.base = d.g.rotation.x; d.host = host || null;
  if (host) host.attach(d.g);
  d.base = d.g.rotation.x; Audio3.play('plop');
}
function moveDarts(dt) {
  var solids = level.solids;
  for (var i = 0; i < pool.length; i++) {
    var d = pool[i];
    if (d.state === 2 && d.wob > 0) { d.wob -= dt; d.g.rotation.x = d.base + Math.sin(d.wob * 55) * d.wob * 0.5; }
    if (d.state !== 1) continue;
    d.life -= dt; d.v.y -= 7 * dt;
    var p = d.g.position, done = false;
    for (var sub = 0; sub < 4 && !done; sub++) {
      p.addScaledVector(d.v, dt / 4);
      var list = targets();
      for (var n = 0; n < list.length && !done; n++) {
        var o = list[n];
        if (Math.hypot(o.x - p.x, o.y - p.y, o.z - p.z) > o.r * 0.85) continue;
        done = true;
        var host = o.f ? o.f.g : o.gift ? gift.g : null;
        stickDart(d, host);
        if (o.f) hit(o.f); else if (o.boss) hurtBoss(); else if (o.gift) hitGift(); else openCage();
        if (o.gift && !gift) { scene.add(d.g); d.g.visible = false; d.state = 0; }
      }
      if (done) break;
      var ground = level.h(p.x, p.z);
      if (ground !== VOID && p.y <= ground + 0.15) {
        if (level.water !== undefined && ground < level.water && p.y < level.water) { done = true; d.state = 0; d.g.visible = false; Audio3.play('splash'); }
        else { done = true; p.y = Math.max(p.y, ground + 0.1); stickDart(d); }
        break;
      }
      for (var k = 0; k < solids.length; k++) {
        var s = solids[k];
        if (p.y < s.y && p.y > s.y - s.h && over(s, p.x, p.z, 0.15)) { done = true; stickDart(d, s.move ? s.mesh : null); break; }
      }
    }
    if (d.state === 1) { d.g.lookAt(p.x + d.v.x, p.y + d.v.y, p.z + d.v.z); if (d.life <= 0) { d.state = 0; d.g.visible = false; } }
  }
}
// a toy that has faded away lets go of its darts
function freeDarts(host) { pool.forEach(function (d) { if (d.host === host) { scene.add(d.g); d.g.visible = false; d.state = 0; d.host = null; } }); }

// ---------- hearts and coins on screen ----------
function heartPath(x, y, s) { c.beginPath(); c.moveTo(x, y + s); c.bezierCurveTo(x - s * 1.6, y - s * 0.1, x - s * 0.9, y - s * 1.2, x, y - s * 0.4); c.bezierCurveTo(x + s * 0.9, y - s * 1.2, x + s * 1.6, y - s * 0.1, x, y + s); c.closePath(); }
function drawHearts(withCoins) {
  c.save(); c.scale(0.62, 0.62);
  card(18, 14, 452, 62, '#ffffffdd', 24);
  for (var i = 0; i < 10; i++) {
    var x = 50 + i * 43, full = health - i * 2, beat = health < 6 && full > 0 ? 1 + Math.sin(t * 10) * 0.12 : 1;
    heartPath(x, 46, 17 * beat); c.fillStyle = '#d4d6e8'; c.fill();
    if (full > 0) { c.save(); if (full === 1) { c.beginPath(); c.rect(x - 30, 0, 30, 90); c.clip(); } heartPath(x, 46, 17 * beat); c.fillStyle = '#ff2f62'; c.fill(); c.restore(); }
    heartPath(x, 46, 17 * beat); c.lineWidth = 3; c.strokeStyle = '#6b1840'; c.stroke();
  }
  if (!withCoins) { c.restore(); return; }
  card(18, 84, 150, 50, '#ffffffdd', 18);
  c.beginPath(); c.arc(46, 109, 16, 0, 7); c.fillStyle = '#ffcf1a'; c.fill(); c.lineWidth = 4; c.strokeStyle = '#8a5a00'; c.stroke();
  text(String(coinsGot), 110, 111, 32);
  c.restore();
}

// ---------- starting over ----------
function newGame() {
  save = {stars: {}, saved: {}, outfit: 'kungfu', vol: save.vol, turn: save.turn};
  fillSave(); keep(); coinsGot = 0; holdNew = -1; paused = false;
  go('hub'); say('newgame', true); title('A brand new adventure!');
}
// grown-ups hold A for three seconds, so it cannot happen by accident
function watchNewGame(dt) {
  if (holdNew < 0) return;
  var held = false; for (var id in pads) if (pads[id].a) held = true;
  if (!held || !paused) { holdNew = -1; return; }
  holdNew += dt;
  if (holdNew >= 3) newGame();
}

// things that do something silly when you walk up to them
function liveFun() {
  (level.fun || []).forEach(function (o) {
    if (o.done === scene || Math.hypot(o.x - me.x, o.z - me.z) > 5) return;
    o.done = scene; Audio3.play('splash'); Audio3.play('boing'); say(o.say, true); title(o.title); spillCoins(o.x, me.y, o.z, o.coins);
  });
}
