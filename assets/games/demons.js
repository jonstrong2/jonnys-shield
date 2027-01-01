// Kids Pop Demon Slayers: one shared stage, up to two singers, a fresh tour every time. Nobody ever loses.
var view = document.getElementById('gl'), hud = document.getElementById('hud'), c = hud.getContext('2d'), W = 1280, H = 720;
hud.width = W; hud.height = H;
var renderer = new T.WebGLRenderer({canvas: view, antialias: true, powerPreference: 'high-performance'});
renderer.setPixelRatio(1); renderer.setSize(854, 480, false);  // drawn small and scaled up, like the old consoles
view.style.imageRendering = 'pixelated';
var LIN = !!T.SRGBColorSpace;
var camera = new T.PerspectiveCamera(36, W / H, 0.5, 300), cam = {x: 0, z: 0, d: 1};
// one camera for both: it follows the middle of the band and backs off as they spread out. Up on the stick is always up on screen.
function aim(dt) {
  var n = players.length, mx = 0, mz = 0, spread = 0;
  players.forEach(function (p) { mx += p.x / n; mz += p.z / n; });
  if (n > 1) spread = Math.max(Math.abs(players[0].x - players[1].x) / 20, Math.abs(players[0].z - players[1].z) / 13);
  var k = Math.min(1, dt * 4); cam.x += (mx * 0.55 - cam.x) * k; cam.z += (mz * 0.45 - cam.z) * k; cam.d += (0.8 + spread * 0.32 + (boss ? 0.14 : 0) - cam.d) * k;
  var v = VENUES[venueAt].cam;
  if (camera.fov !== v.fov) { camera.fov = v.fov; camera.updateProjectionMatrix(); }
  camera.position.set(cam.x, v.h * cam.d, cam.z + v.d * cam.d); camera.lookAt(cam.x, v.ly, cam.z + v.lz);
}

var STAGES = 6, RANGE = 3, TALK = 2.5;
var mode = 'battle', MODES = [{id: 'battle', name: 'STAGE BATTLE', icon: '⚔️', line: 'Clear the room, pick a present'}, {id: 'run', name: 'TOUR RUN', icon: '🏃', line: 'Run, jump and climb across the city'}];
var scene, venue, venueAt = 0, t = 0, screen = 'load', paused = false, pausePick = 0, players = [], demons = [], shots = [], bits = [], fans = [],
  boss = null, stage = 1, tour = 1, meter = 0, gifts = [], giftPick = 1, giftOwner = 0, screenAt = 0, banner = null, inviteImage = null, order = [], chorusAt = -9;
var saved = {tours: 0};
try { saved = JSON.parse(localStorage.getItem('demons-save')) || saved; } catch (e) {}
function keep() { try { localStorage.setItem('demons-save', JSON.stringify(saved)); } catch (e) {} }
var saidAt = -9;
function say(text) {
  saidAt = t;
  if (window.TV) TV.say(text);
  else if (window.speechSynthesis) { speechSynthesis.cancel(); speechSynthesis.speak(new SpeechSynthesisUtterance(text)); }
}
function cheer(text, spoken) { banner = {text: text, at: t}; if (spoken !== '') say(spoken || text); }
function rand(a, b) { return a + Math.random() * (b - a); }
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.random() * (i + 1) | 0, x = a[i]; a[i] = a[j]; a[j] = x; } return a; }

var GIFTS = [
  {id: 'wave', name: 'Sound Waves', say: 'Your sword shoots sound waves!', icon: '🌊', max: 2},
  {id: 'big', name: 'Longer Blade', say: 'A longer sword!', icon: '🗡️', max: 3},
  {id: 'fast', name: 'Dance Boots', say: 'Super fast boots!', icon: '👢', max: 3},
  {id: 'quick', name: 'Quick Slash', say: 'Swing faster!', icon: '⚡', max: 3},
  {id: 'heart', name: 'Extra Heart', say: 'One more heart!', icon: '💖', max: 4},
  {id: 'shield', name: 'Bubble Shield', say: 'A bubble shield!', icon: '🫧', max: 1},
  {id: 'pet', name: 'Glow Puppy', say: 'A glow puppy friend!', icon: '🐶', max: 2},
  {id: 'spin', name: 'Super Spin', say: 'A super spin!', icon: '🌀', max: 3},
  {id: 'power', name: 'Rainbow Blade', say: 'A rainbow sword!', icon: '🌈', max: 2}];

// ---------- players ----------
function padInput() { return {x: 0, y: 0, cx: 0, cy: 0, a: 0, b: 0, swing: 0, l: 0, r: 0, start: 0, hop: 0}; }
var inputs = {};
function playerOf(id) { for (var i = 0; i < players.length; i++) if (players[i].id === id) return players[i]; return null; }
function join(id) {
  if (playerOf(id) || players.length >= 2) return;
  var n = players.length, easy = n === 1;
  players.push({id: id, who: n, easy: easy, outfit: 0, ready: false, dir: {x: 0, y: 1}});
  sfx('free'); say('Player ' + (n + 1) + '! Pick your singer.');
}
function maxHearts(p) { return (p.easy ? 5 : 4) + (p.gift.heart || 0); }
function modeName() { return MODES[mode === 'run' ? 1 : 0].name.toLowerCase(); }
function startTour() {
  fadeAt = t; stage = 1; meter = 0; order = tourRooms();
  players.forEach(function (p) { p.gift = {}; p.hp = maxHearts(p); });
  startStage();
}
function roomNamed(n) { for (var i = 0; i < VENUES.length; i++) if (VENUES[i].name === n) return i; return -1; }
// rooms come off a shuffled deck that is remembered, so every room gets a turn before any repeats
function tourRooms() {
  var stageAt = roomNamed('Grand Stage'), rooms = [];
  var deck = (saved.deck || []).filter(function (n) { var i = roomNamed(n); return i >= 0 && i !== stageAt; });
  while (rooms.length < STAGES - 1) {
    if (!deck.length) deck = shuffle(VENUES.map(function (v) { return v.name; }).filter(function (n) { var i = roomNamed(n); return i !== stageAt && rooms.indexOf(i) < 0; }));
    rooms.push(roomNamed(deck.shift()));
  }
  saved.deck = deck; keep();
  lavaStage = 1 + (Math.random() * (STAGES - 1) | 0);  // which room it is stays a secret
  rooms.push(stageAt);
  return rooms;
}
function startStage() {
  screen = 'play'; screenAt = t; wave = null; demons = []; shots = []; bits = []; fans = []; boss = null;
  // hand the last room's shapes back to the graphics chip; shared ones are simply sent again when next drawn
  if (scene) scene.traverse(function (o) { if (o.geometry) o.geometry.dispose(); });
  scene = new T.Scene(); cleared = 0; doorOpen = 0; trails = [];
  venueAt = order[stage - 1];
  var v = VENUES[venueAt];
  scene.background = new T.Color(v.sky); scene.fog = new T.Fog(v.sky, v.fog[0], v.fog[1]);
  lights(scene, v.amb);
  freeRoom(venue); venue = buildRoom(v); scene.add(venue);
  pads = venue.userData.pads || [];
  // 'wait' until the alarm, 'count' for the scramble, 'hot' while the floor is lava, 'done' after
  lava = {state: stage === lavaStage && stage < STAGES ? 'wait' : 'done', at: t + rand(8, 16), left: 10, said: 0, mesh: null};
  if (stage === STAGES) restartSong('boss');
  players.forEach(function (p, i) {
    p.x = players.length > 1 ? (i ? 2 : -2) : 0; p.z = 4.5; p.face = Math.PI; p.dir = {x: 0, y: -1}; p.swing = null; p.combo = 0; p.yaw = Math.PI; p.vx = p.vz = 0; p.cool = 0; p.safe = 2; p.bubble = 0; p.spinAt = -9; p.spinReady = 0;
    p.hp = Math.max(p.hp, maxHearts(p) - 1); p.shield = !!p.gift.shield;
    p.lift = 0; p.air = false; p.vy = 0; p.dash = null; p.slam = false; p.dashReady = 0; p.flipAt = -9;
    p.model = buildSinger(p.who, p.outfit); p.model.scale.setScalar(1.12); p.model.rotation.y = p.yaw; scene.add(p.model); makeTrail(p);
    p.mark = footing(SINGERS[p.who].main, 1.05); scene.add(p.mark);
    p.shieldMesh = add(scene, new T.IcosahedronGeometry(1, 1), glow('#bdf3ff', 0.18), 0, 1.7, 0, 1.6);
    p.bubbleMesh = add(scene, new T.IcosahedronGeometry(1, 1), glow('#bdf3ff', 0.35), 0, 2, 0, 2);
    p.pets = [];
    for (var k = 0; k < (p.gift.pet || 0); k++) {
      var pet = new T.Group(), col = glow('#fff3a0');
      add(pet, BALL, col, 0, 0, 0, 0.3, 0.26, 0.38); add(pet, BALL, col, 0, 0.28, 0.25, 0.25); [-0.17, 0.17].forEach(function (x) { add(pet, BALL, '#ffb347', x, 0.45, 0.2, 0.1, 0.17, 0.07); add(pet, LOW, '#20104a', x * 0.55, 0.32, 0.48, 0.045); });
      scene.add(pet); p.pets.push({m: pet, cool: k * 0.5});
    }
  });
  var isBoss = stage === STAGES;
  if (isBoss) {
    var kind = (tour - 1) % 3, hp = 70 * (players.length > 1 ? 1.6 : 1) * (1 + Math.min(tour - 1, 4) * 0.2);
    boss = {kind: kind, x: 0, z: -3.5, hp: hp, max: hp, r: 1.9, cool: 3, turn: 0, hit: 0, m: buildBoss(kind)};
    boss.m.add(footing('#ff3048', 2.1)); scene.add(boss.m); cheer(BOSSES[kind].name + '!', 'Uh oh! It is ' + BOSSES[kind].name + '! Sing together!');
  } else {
    var n = 4 + stage + Math.min(tour - 1, 3) + (players.length > 1 ? 3 : 0), kinds = ['imp', 'hopper', 'puffer', 'ghost'].slice(0, Math.min(4, 1 + stage));
    wave = {left: 2, n: Math.ceil(n * 0.75), kinds: kinds};
    for (var i = 0; i < n; i++) spawn(i < kinds.length ? kinds[i] : kinds[Math.random() * kinds.length | 0], rand(-9.5, 9.5), rand(-6.5, 0), 1 + i * 0.35);
    var free = 2 + (Math.random() * 2 | 0);
    for (var f = 0; f < free; f++) { var fan = {x: rand(-9, 9), z: rand(-5.5, 5.5), k: f, freed: 0, m: buildFan(f + stage)}; scene.add(fan.m); fans.push(fan); }
    cheer(v.name + '  ' + stage + ' / ' + STAGES, v.name + '! Pop the demons and free the fans!');
  }
}
var DISC = new T.CircleGeometry(1, 20);
function footing(color, r) {
  var g = new T.Group(), dark = add(g, DISC, glow('#05020c', 0.6), 0, 0.06, 0, r), ring = add(g, RING, glow(color), 0, 0.09, 0, r);
  dark.rotation.x = ring.rotation.x = -Math.PI / 2; return g;
}
function spawn(kind, x, z, delay) {
  var d = {kind: kind, x: x, z: z, y: 0, vx: 0, vz: 0, r: 0.7, hp: kind === 'puffer' ? 3 : 2, born: t + (delay || 0), cool: rand(2.5, 5), hit: 0, seed: Math.random() * 9, m: buildDemon(kind)};
  d.m.scale.setScalar(1.05); d.kx = d.kz = 0;
  d.m.add(footing('#ff3048', 0.95)); d.m.visible = false; scene.add(d.m); demons.push(d);
}

// ---------- fighting ----------
var ARC = new T.TorusGeometry(0.55, 0.1, 4, 14, Math.PI), GEM = new T.OctahedronGeometry(1);
function burst(x, y, z, color, n) {
  for (var i = 0; i < n; i++) {
    var m = add(scene, BOX, glow(color || ['#ff4fa3', '#ffd23f', '#4cc9f0', '#7bdc4a'][i % 4]), x, y, z, 0.18);
    bits.push({m: m, vx: rand(-5, 5), vy: rand(2, 8), vz: rand(-5, 5), life: rand(0.5, 1)});
  }
}
function noteShot(p, x, z, dx, dz, size, dmg) {
  var color = p.gift.pierce ? ['#ff4fa3', '#ffd23f', '#4cc9f0', '#7bdc4a', '#b54cff'][(t * 12 | 0) % 5] : SINGERS[p.who].main;
  var m = new T.Group(); add(m, BALL, glow(color), 0, 0, 0, 0.32, 0.26, 0.32); add(m, BOX, glow('#ffffff'), 0.27, 0.42, 0, 0.09, 0.8, 0.09); add(m, BOX, glow(color), 0.43, 0.76, 0, 0.36, 0.14, 0.1);
  m.scale.setScalar(size); m.position.set(x, 1, z); scene.add(m);
  shots.push({m: m, x: x, z: z, vx: dx * 16, vz: dz * 16, r: 0.4 * size, dmg: dmg, life: 1.4, foe: false, pierce: !!p.gift.pierce, hit: []});
}
function foeShot(x, z, dx, dz, speed, color) {
  var m = add(scene, BALL, glow(color), x, 0.9, z, 0.38);
  add(m, RING, glow('#ffffff'), 0, 0, 0, 1.15).rotation.x = -Math.PI / 2;
  shots.push({m: m, x: x, z: z, vx: dx * speed, vz: dz * speed, r: 0.3, life: 6, foe: true});
}
function targets() { var a = demons.filter(function (d) { return t >= d.born; }); if (boss) a.push(boss); return a; }
function nearest(x, z, dir, cone) {
  var best = null, score = 1e9;
  targets().forEach(function (d) {
    var dx = d.x - x, dz = d.z - z, l = Math.hypot(dx, dz) || 1;
    if (dir && (dx * dir.x + dz * dir.y) / l < cone) return;
    if (l < score) { score = l; best = d; }
  });
  return best;
}
// ---------- swords ----------
function makeTrail(p) {
  var n = 20, g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 6), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(n * 6), 3));
  var idx = []; for (var i = 0; i < n - 1; i++) { var a = i * 2; idx.push(a, a + 1, a + 3, a, a + 3, a + 2); } g.setIndex(idx);
  var m = new T.Mesh(g, new T.MeshBasicMaterial({vertexColors: true, transparent: true, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending}));
  m.frustumCulled = false; scene.add(m); p.trail = {mesh: m, pts: [], n: n};
}
function bladeRange(p) { return RANGE + (p.gift.big || 0) * 0.55; }
function attack(p) {
  var rx = p.input.cx, ry = p.input.cy, dx = p.dir.x, dz = p.dir.y;
  if (!p.easy && Math.hypot(rx, ry) > 0.35) { dx = rx; dz = ry; }
  else {
    // Easy Step turns to the closest demon; Free Step only gets a nudge toward one already in front
    var d = p.easy ? nearest(p.x, p.z) : nearest(p.x, p.z, p.dir, 0.7);
    if (d && Math.hypot(d.x - p.x, d.z - p.z) < bladeRange(p) + d.r + 1.5) { dx = d.x - p.x; dz = d.z - p.z; }
  }
  p.combo = t - p.comboAt < 0.5 ? (p.combo + 1) % 3 : 0;
  var speed = Math.pow(0.82, p.gift.quick || 0), dur = (p.combo === 2 ? 0.42 : 0.26) * speed;
  p.face = Math.atan2(dx, dz); p.swing = {at: t, dur: dur, kind: p.combo, hit: [], waved: false};
  p.cool = dur + (p.combo === 2 ? 0.2 : 0.06) * speed; p.comboAt = t + p.cool;
  sfx(p.combo === 2 ? 'spin' : 'slash');
}
function strike(p, reach, dmg, half) {
  var s = p.swing;
  targets().forEach(function (d) {
    var dx = d.x - p.x, dz = d.z - p.z, l = Math.hypot(dx, dz) || 1;
    if (s.hit.indexOf(d) >= 0 || l > reach + d.r) return;
    if (l > d.r + 0.9 && Math.acos(clamp((dx * Math.sin(p.face) + dz * Math.cos(p.face)) / l, -1, 1)) > half) return;
    s.hit.push(d); burst(d.x - dx / l * 0.4, 1.3, d.z - dz / l * 0.4, SINGERS[p.who].blade, 5); sfx('hit');
    if (d !== boss) { d.kx = dx / l * 9; d.kz = dz / l * 9; }
    damage(d, dmg);
  });
  fans.forEach(function (f) { if (!f.freed && Math.hypot(f.x - p.x, f.z - p.z) < reach) freeFan(f); });
  shots.forEach(function (q) { if (q.foe && Math.hypot(q.x - p.x, q.z - p.z) < reach) { q.life = 0; burst(q.x, 1, q.z, '#ffffff', 4); } });
}
function swingStep(p) {
  var s = p.swing; if (!s) return;
  var k = (t - s.at) / s.dur;
  if (k > 0.25 && k < 0.85) strike(p, bladeRange(p), (s.kind === 2 ? 2 : 1) * (1 + (p.gift.power || 0) * 0.5), s.kind === 2 ? 3.2 : 1.9);
  if (k > 0.4 && !s.waved && p.gift.wave) {
    s.waved = true;
    for (var i = 0; i < p.gift.wave; i++) { var a = p.face + (i - (p.gift.wave - 1) / 2) * 0.35; noteShot(p, p.x + Math.sin(a), p.z + Math.cos(a), Math.sin(a), Math.cos(a), 1.1, 0.8); }
  }
  if (k >= 1) p.swing = null;
}
function noteShot(p, x, z, dx, dz, size, dmg) {
  var m = new T.Group(), arc = add(m, ARC, glow(SINGERS[p.who].blade), 0, 0, 0, 1);
  arc.rotation.x = Math.PI / 2; m.rotation.y = Math.atan2(dx, dz); m.scale.setScalar(size); m.position.set(x, 1.3, z); scene.add(m);
  shots.push({m: m, x: x, z: z, vx: dx * 15, vz: dz * 15, r: 0.5 * size, dmg: dmg, life: 0.7, foe: false, pierce: false, hit: []});
}
function foeShot(x, z, dx, dz, speed, color) {
  var m = add(scene, GEM, glow(color), x, 1.2, z, 0.38);
  add(m, GEM, glow('#ffffff'), 0, 0, 0, 0.55);
  add(m, RING, glow(color, 0.5), 0, 0, 0, 1.3).rotation.x = Math.PI / 2;
  shots.push({m: m, x: x, z: z, vx: dx * speed, vz: dz * speed, r: 0.3, life: 6, foe: true});
}
function targets() { var a = demons.filter(function (d) { return t >= d.born; }); if (boss) a.push(boss); return a; }
function nearest(x, z, dir, cone) {
  var best = null, score = 1e9;
  targets().forEach(function (d) {
    var dx = d.x - x, dz = d.z - z, l = Math.hypot(dx, dz) || 1;
    if (dir && (dx * dir.x + dz * dir.y) / l < cone) return;
    if (l < score) { score = l; best = d; }
  });
  return best;
}
function damage(d, n) {
  d.hp -= n; d.hit = t;
  if (d === boss) {
    if (d.hp <= 0) {
      burst(d.x, 2, d.z, null, 90); scene.remove(d.m); boss = null; sfx('chorus');
      demons.forEach(function (e) { burst(e.x, 1, e.z, null, 6); scene.remove(e.m); }); demons = [];
      shots.forEach(function (s) { if (s.foe) s.life = 0; });
    }
    return;
  }
  if (d.hp <= 0) {
    burst(d.x, 0.9, d.z, null, 16); scene.remove(d.m); demons.splice(demons.indexOf(d), 1); sfx('pop');
    var before = meter; meter = Math.min(1, meter + 0.09);
    if (meter === 1 && before < 1) cheer('GOLDEN SONG READY!', 'Golden song ready! Press B!');
  }
}
function hurt(p) {
  if (p.safe > 0 || p.bubble > 0) return;
  p.safe = 1.6; sfx('ouch');
  if (p.shield) { p.shield = false; burst(p.x, 1.3, p.z, '#bdf3ff', 12); return; }
  p.hp--;
  if (p.hp <= 0) { p.bubble = players.length > 1 ? 7 : 3; cheer(SINGERS[p.who].name + ' is in a bubble!', players.length > 1 ? 'Help your friend! Pop the bubble!' : 'Bubble time!'); }
}
function unbubble(p, by) {
  p.bubble = 0; p.hp = by ? maxHearts(p) : Math.ceil(maxHearts(p) / 2); p.safe = 2.5; if (lava.state === 'hot') toPad(p); burst(p.x, 1.5, p.z, '#bdf3ff', 24); sfx('free');
  if (by) cheer('Great rescue!');
}
function spin(p) {
  if (meter >= 1) { golden(); return; }
  if (t < p.spinReady) return;
  p.spinAt = t; p.spinReady = t + 1.6; p.safe = Math.max(p.safe, 0.6); p.swing = {at: t, dur: 0.5, kind: 2, hit: [], waved: false}; sfx('spin');
  var R = bladeRange(p) + 0.5 + (p.gift.spin || 0) * 0.8;
  var ring = add(scene, RING, glow(SINGERS[p.who].blade), p.x, 0.6, p.z, 0.5); ring.rotation.x = -Math.PI / 2;
  bits.push({m: ring, ring: R, life: 0.35, max: 0.35});
  targets().forEach(function (d) { if (Math.hypot(d.x - p.x, d.z - p.z) < R + d.r) { damage(d, 2 + (p.gift.spin || 0)); if (d !== boss) { var l = Math.hypot(d.x - p.x, d.z - p.z) || 1; d.x += (d.x - p.x) / l * 1.5; d.z += (d.z - p.z) / l * 1.5; } } });
  shots.forEach(function (s) { if (s.foe && Math.hypot(s.x - p.x, s.z - p.z) < R) s.life = 0; });
}
function golden() {
  meter = 0; chorusAt = t; sfx('chorus'); cheer('★ GOLDEN SONG ★', 'Golden song!');
  shots.forEach(function (s) { if (s.foe) s.life = 0; });
  targets().forEach(function (d) { damage(d, d === boss ? boss.max * 0.15 : 9); });
  players.forEach(function (p) { if (p.bubble > 0) unbubble(p, true); p.hp = maxHearts(p); });
}

// ---------- the floor is lava ----------
var lava = {state: 'done'}, pads = [], lavaStage = 0, PAD_TOP = 0.55;
function padAt(x, z, grow) {
  for (var i = 0; i < pads.length; i++) { var q = pads[i]; if (Math.abs(x - q.x) <= q.w / 2 + grow && Math.abs(z - q.z) <= q.d / 2 + grow) return q; }
  return null;
}
function liftAt(x, z) { return padAt(x, z, 0.2) ? PAD_TOP : 0; }
function toPad(p) {
  var best = null, far = 1e9;
  pads.forEach(function (q) { var x = clamp(p.x, q.x - q.w / 2 + 0.5, q.x + q.w / 2 - 0.5), z = clamp(p.z, q.z - q.d / 2 + 0.5, q.z + q.d / 2 - 0.5), l = Math.hypot(x - p.x, z - p.z); if (l < far) { far = l; best = {x: x, z: z}; } });
  if (best) { p.x = best.x; p.z = best.z; }
}
var JUMP = 11, GRAVITY = 28, AIR = 2 * JUMP / GRAVITY;
// a quick burst the way you are facing: through demons, out of trouble
function dash(p) {
  if (t < (p.dashReady || 0) || p.slam) return;
  var x = p.stick ? p.stick.x : 0, y = p.stick ? p.stick.y : 0, l = Math.hypot(x, y);
  if (l < 0.35) { x = Math.sin(p.face); y = Math.cos(p.face); l = 1; }
  p.dash = {until: t + 0.18, x: x / l, z: y / l, hit: []}; p.dashReady = t + 0.7; p.safe = Math.max(p.safe, 0.35); p.face = Math.atan2(x, y); p.aim = null;
  if (p.air) p.vy = 0;
  sfx('dash'); burst(p.x, p.lift + 0.6, p.z, SINGERS[p.who].blade, 6);
}
// from the air, straight down, with a ring that knocks everything over
function slam(p) {
  if (p.slam) return;
  p.slam = true; p.vy = -24; p.aim = {x: 0, z: 0}; p.dash = null; p.swing = null; p.safe = Math.max(p.safe, 0.8); sfx('spin');
}
function slamLand(p) {
  p.slam = false; p.safe = Math.max(p.safe, 0.6); sfx('lava');
  var R = 3.6 + (p.gift.spin || 0) * 0.6, ring = add(scene, RING, glow(SINGERS[p.who].blade), p.x, p.lift + 0.15, p.z, 0.5); ring.rotation.x = -Math.PI / 2;
  bits.push({m: ring, ring: R, life: 0.35, max: 0.35}); burst(p.x, p.lift + 0.3, p.z, '#ffffff', 14);
  targets().forEach(function (d) { var l = Math.hypot(d.x - p.x, d.z - p.z) || 1; if (l < R + d.r) { if (d !== boss) { d.kx = (d.x - p.x) / l * 11; d.kz = (d.z - p.z) / l * 11; } damage(d, 2); } });
  fans.forEach(function (f) { if (!f.freed && Math.hypot(f.x - p.x, f.z - p.z) < R) freeFan(f); });
  shots.forEach(function (q) { if (q.foe && Math.hypot(q.x - p.x, q.z - p.z) < R) q.life = 0; });
}
function jump(p) {
  if (p.slam) return;
  if (p.air) {
    // once more in mid air, with a flip
    if (p.twice) return;
    p.twice = true; p.vy = JUMP * 0.85; p.flipAt = t; p.aim = null; sfx('jump'); burst(p.x, p.lift, p.z, '#ffffff', 6); return;
  }
  p.air = true; p.twice = false; p.vy = JUMP; p.aim = null; sfx('jump');
  var x = p.input.x, y = p.input.y;
  if (p.easy) { if (p.stick) { x = p.stick.x; y = p.stick.y; } }
  var l = Math.hypot(x, y);
  if (lava.state !== 'hot' || l < 0.35) return;
  // very forgiving: if there is a platform roughly that way, land on it
  var speed = (p.easy ? 6 : 7.5) * (1 + (p.gift.fast || 0) * 0.14), px = p.x + x / l * speed * AIR, pz = p.z + y / l * speed * AIR, here = padAt(p.x, p.z, 0.35), best = null, near = 4;
  pads.forEach(function (q) {
    if (q === here) return;
    var tx = clamp(px, q.x - q.w / 2 + 0.6, q.x + q.w / 2 - 0.6), tz = clamp(pz, q.z - q.d / 2 + 0.6, q.z + q.d / 2 - 0.6), far = Math.hypot(tx - px, tz - pz), reach = Math.hypot(tx - p.x, tz - p.z);
    if (far < near && reach < speed * AIR * 1.5 && (tx - p.x) * x + (tz - p.z) * y > 0.3 * l * reach) { near = far; best = {x: (tx - p.x) / AIR, z: (tz - p.z) / AIR}; }
  });
  p.aim = best;
}
// height: steps up on to platforms, jumps and comes down, and the lava gets anyone who touches it
function heights(p, dt) {
  var ground = liftAt(p.x, p.z);
  if (p.dash) {
    // a dash holds its height, then gravity has its say again
    var q = p.dash;
    targets().forEach(function (d) { if (q.hit.indexOf(d) < 0 && Math.hypot(d.x - p.x, d.z - p.z) < d.r + 0.9) { q.hit.push(d); if (d !== boss) { d.kx = q.x * 9; d.kz = q.z * 9; } burst(d.x, 1.2, d.z, SINGERS[p.who].blade, 5); sfx('hit'); damage(d, 1); } });
    fans.forEach(function (f) { if (!f.freed && Math.hypot(f.x - p.x, f.z - p.z) < 1.6) freeFan(f); });
    if (t >= q.until) p.dash = null;
    p.off = 0; return;
  }
  if (p.air) {
    p.vy -= GRAVITY * dt; p.lift += p.vy * dt;
    if (p.vy < 0 && p.lift <= ground) { p.lift = ground; p.air = false; p.aim = null; p.off = 0; if (p.slam) slamLand(p); }
    return;
  }
  p.lift += (ground - p.lift) * Math.min(1, dt * 18);
  if (lava.state !== 'hot' || padAt(p.x, p.z, 0.35)) { p.off = 0; return; }
  p.off = (p.off || 0) + dt;  // a moment's grace at the edge, long enough to jump
  if (p.off > 0.12) sink(p);
}
function sink(p) {
  p.dash = null; p.slam = false; p.bubble = players.length > 1 ? 7 : 3; p.swing = null; p.air = false; p.aim = null; p.off = 0;
  burst(p.x, 0.3, p.z, '#ff8a1c', 20); sfx('ouch'); cheer(SINGERS[p.who].name + ' is in a bubble!', '');
}
function lavaAlarm() {
  lava.state = 'count'; lava.left = 10; lava.said = 99; lava.clock = 0;
  lava.song = hasSong('lava');
  if (lava.song) restartSong('lava'); else say('Uh oh!');
}
function lavaStep(dt) {
  if (lava.state === 'wait') { if (t >= lava.at) lavaAlarm(); return; }
  if (lava.state === 'count') {
    // the floor follows the song: it flips ten seconds in. Without a song the numbers are said aloud instead.
    lava.clock += dt;
    var at = lava.song ? songTime('lava') : 0;
    lava.left = lava.clock > 13 ? 0 : 10 - (at > 0 ? at : lava.clock);
    var n = Math.ceil(lava.left);
    if (!lava.song && n >= 1 && n <= 10 && n < lava.said) { lava.said = n; say(String(n)); sfx('alarm'); }
    if (lava.left <= 0) lavaFlip();
  } else if (lava.state === 'hot') {
    lava.left -= dt;
    lava.rise = Math.min(1, lava.rise + dt * 2.5); lava.stones.group.position.y = (lava.rise - 1) * 0.8;
    if (lava.left <= 0) {
      lava.state = 'done'; scene.remove(lava.mesh); scene.remove(lava.stones.group); pads = pads.filter(function (q) { return !q.stone; });
      cheer('Phew! All clear!'); sfx('gift');
    }
  }
}
function lavaFlip() {
  lava.state = 'hot'; lava.left = 20; sfx('lava'); cheer('THE FLOOR IS LAVA!', 'The floor is lava!');
  lava.mesh = lavaSheet(); scene.add(lava.mesh);
  shots.forEach(function (q) { if (q.foe) q.life = 0; });
  players.forEach(function (p) { if (p.bubble <= 0 && !p.air && !padAt(p.x, p.z, 0.35)) sink(p); });
  // stepping stones rise, and fresh demons come to fight over them
  lava.stones = lavaStones(); scene.add(lava.stones.group); lava.rise = 0; pads = pads.concat(lava.stones.pads);
  var n = 3 + (players.length > 1 ? 2 : 0);
  for (var i = 0; i < n; i++) spawn(['ghost', 'imp', 'hopper', 'ghost', 'imp'][i], rand(-9, 9), rand(-6, 1), 0.8 + i * 0.5);
}

// ---------- each frame ----------
function demonHeight(d) { return d.y + (lava.state === 'hot' ? Math.max(0.35, liftAt(d.x, d.z)) : liftAt(d.x, d.z)); }
function movePlayer(p, dt) {
  var i = p.input, x = i.x, y = i.y;
  if (p.easy) {
    // either stick, and only ever straight left, right, up or down
    if (Math.hypot(i.cx, i.cy) > Math.hypot(x, y)) { x = i.cx; y = i.cy; }
    if (Math.hypot(x, y) < 0.35) x = y = 0;
    else {
      // stick with the current direction until the push clearly changes, so a wobbly thumb does not zigzag
      var wasX = p.axis === 'x', useX = Math.abs(x) * (wasX ? 1.35 : 1) > Math.abs(y) * (wasX ? 1 : 1.35);
      p.axis = useX ? 'x' : 'y';
      if (useX) { x = Math.sign(x); y = 0; } else { y = Math.sign(y); x = 0; }
    }
  } else { var l = Math.hypot(x, y); if (l < 0.18) x = y = 0; else if (l > 1) { x /= l; y /= l; } }
  var speed = (p.easy ? 6 : 7.5) * (1 + (p.gift.fast || 0) * 0.14);
  if (p.swing) speed *= 0.4;
  if (x || y) { var n = Math.hypot(x, y); p.dir = {x: x / n, y: y / n}; if (!p.swing) p.face = Math.atan2(x, y); }
  p.stick = {x: x, y: y};
  if (p.dash) { x = p.dash.x; y = p.dash.z; speed = 21; }
  // a helped jump flies itself to the platform it picked
  if (p.air && p.aim) { x = p.aim.x / speed; y = p.aim.z / speed; }
  p.x = clamp(p.x + x * speed * dt, -HALF_W, HALF_W); p.z = clamp(p.z + y * speed * dt, doorOpen && Math.abs(p.x) < 1.6 ? -HALF_D - 1.2 : -HALF_D, HALF_D);
  p.moving = !!(x || y);
}
function update(dt) {
  players.forEach(function (p, idx) {
    p.safe -= dt; p.cool -= dt; if (p.bubble > 0) { p.swing = null; p.air = false; p.aim = null; p.dash = null; p.slam = false; }
    if (p.bubble > 0) {
      p.bubble -= dt;
      var friend = players[1 - idx];
      if (friend) {
        // the bubble drifts toward the friend, so a little one can always reach it
        p.x += clamp(friend.x - p.x, -1, 1) * dt; p.z += clamp(friend.z - p.z, -1, 1) * dt;
        if (friend.bubble <= 0 && Math.hypot(friend.x - p.x, friend.z - p.z) < 2) unbubble(p, friend);
        else if (friend.bubble > 0) p.bubble = Math.min(p.bubble, 2);
      }
      if (p.bubble <= 0) { if (p.hp <= 0) unbubble(p); else if (lava.state === 'hot') toPad(p); }
      return;
    }
    movePlayer(p, dt);
    heights(p, dt);
    if (p.bubble > 0) return;
    var aiming = !p.easy && Math.hypot(p.input.cx, p.input.cy) > 0.35;
    // Easy Step swings by itself whenever a demon is in reach
    var near = p.easy && nearest(p.x, p.z);
    if (p.cool <= 0 && (p.input.swing || aiming || (near && Math.hypot(near.x - p.x, near.z - p.z) < bladeRange(p) + near.r - 0.4))) attack(p);
    swingStep(p);
    p.pets.forEach(function (pet, k) {
      pet.cool -= dt;
      var px = p.x + Math.sin(t * 2 + k * 3) * 1.5, pz = p.z + Math.cos(t * 2 + k * 3) * 1.5;
      pet.m.position.set(px, 1.2 + Math.sin(t * 5 + k) * 0.15, pz);
      var d = nearest(px, pz);
      if (d && pet.cool <= 0) { var l = Math.hypot(d.x - px, d.z - pz) || 1; noteShot(p, px, pz, (d.x - px) / l, (d.z - pz) / l, 0.7, 0.7); pet.cool = 1.4; }
      if (d) pet.m.rotation.y = Math.atan2(d.x - px, d.z - pz);
    });
  });
  demons.forEach(function (d) {
    if (t < d.born) return;
    if (!d.m.visible) { d.m.visible = true; burst(d.x, 0.6, d.z, '#b54cff', 6); d.safeUntil = t + 0.8; }
    var p = null, best = 1e9;
    players.forEach(function (q) { if (q.bubble <= 0) { var l = Math.hypot(q.x - d.x, q.z - d.z); if (l < best) { best = l; p = q; } } });
    d.y = 0;
    if (p) {
      var dx = (p.x - d.x) / (best || 1), dz = (p.z - d.z) / (best || 1), sp = 1.7 + Math.min(tour - 1, 4) * 0.15, easyOnly = players.every(function (q) { return q.easy; });
      if (easyOnly) sp *= 0.75;
      if (d.kind === 'hopper') { var h = (t * 1.1 + d.seed) % 1.6; if (h < 0.7) { d.y = Math.sin(h / 0.7 * Math.PI) * 1.6; sp *= 2; } else sp = 0; }
      else if (d.kind === 'puffer') {
        sp *= best > 7 ? 0.8 : 0; d.cool -= dt;
        if (d.cool <= 0) { foeShot(d.x, d.z, dx, dz, easyOnly ? 3.5 : 5, '#ff7a45'); d.cool = rand(3.5, 5); }
      } else if (d.kind === 'ghost') { var w = Math.sin(t * 2 + d.seed) * 1.4, ox = dx; dx += -dz * w; dz += ox * w; d.y = 0.3 + Math.sin(t * 3 + d.seed) * 0.2; }
      if (t - d.hit < 0.25) sp = 0;
      d.x = clamp(d.x + dx * sp * dt, -HALF_W, HALF_W); d.z = clamp(d.z + dz * sp * dt, -HALF_D, HALF_D);
      d.m.rotation.y = Math.atan2(p.x - d.x, p.z - d.z);
    }
    d.x = clamp(d.x + d.kx * dt, -HALF_W, HALF_W); d.z = clamp(d.z + d.kz * dt, -HALF_D, HALF_D); d.kx *= Math.max(0, 1 - dt * 8); d.kz *= Math.max(0, 1 - dt * 8);
    demons.forEach(function (e) { if (e !== d && t >= e.born) { var ex = d.x - e.x, ez = d.z - e.z, l = Math.hypot(ex, ez); if (l < 1.2 && l > 0.01) { d.x += ex / l * dt * 2; d.z += ez / l * dt * 2; } } });
    if (t > d.safeUntil && d.y < 1) players.forEach(function (q) { if (q.lift - demonHeight(d) < 1.2 && Math.hypot(q.x - d.x, q.z - d.z) < d.r + 0.4) hurt(q); });
  });
  if (boss) {
    var b = boss; b.cool -= dt; b.x = Math.sin((t - screenAt) * 0.4) * 5;
    if (b.cool <= 0) {
      var col = BOSSES[b.kind].shot, kids = players.every(function (q) { return q.easy; }), spd = kids ? 3.2 : 4.4, who = players[b.turn % players.length];
      if (b.turn % 3 === 2 && demons.length < 3) { spawn('imp', b.x - 3, b.z, 0); spawn(b.kind === 2 ? 'ghost' : 'hopper', b.x + 3, b.z, 0.3); }
      else if (b.kind === 1 || b.turn % 3 === 1) { var ringN = kids ? 8 : 12, off = b.turn * 0.4; for (var i = 0; i < ringN; i++) foeShot(b.x, b.z, Math.sin(off + i * 6.283 / ringN), Math.cos(off + i * 6.283 / ringN), spd * 0.85, col); }
      else { var a = Math.atan2(who.x - b.x, who.z - b.z); for (var k = -2; k <= 2; k++) foeShot(b.x, b.z, Math.sin(a + k * 0.3), Math.cos(a + k * 0.3), spd, col); }
      b.turn++; b.cool = kids ? 3 : 2.3;
    }
    players.forEach(function (q) { if (q.lift < 1.5 && Math.hypot(q.x - b.x, q.z - b.z) < b.r + 0.3) hurt(q); });
  }
  shots.forEach(function (s) {
    s.life -= dt; s.x += s.vx * dt; s.z += s.vz * dt;
    if (Math.abs(s.x) > HALF_W + 2 || Math.abs(s.z) > HALF_D + 2) s.life = 0;
    if (s.life <= 0) return;
    if (s.foe) players.forEach(function (p) { if (s.life > 0 && p.bubble <= 0 && p.lift < 1.4 && Math.hypot(p.x - s.x, p.z - s.z) < s.r + 0.4) { hurt(p); s.life = 0; } });
    else {
      targets().forEach(function (d) {
        if (s.life > 0 && s.hit.indexOf(d) < 0 && Math.hypot(d.x - s.x, d.z - s.z) < s.r + d.r) { s.hit.push(d); damage(d, s.dmg); burst(s.x, 1, s.z, '#ffffff', 3); if (!s.pierce) s.life = 0; }
      });
      fans.forEach(function (f) { if (!f.freed && Math.hypot(f.x - s.x, f.z - s.z) < s.r + 0.8) { freeFan(f); s.life = 0; } });
    }
  });
  fans.forEach(function (f) { if (!f.freed) players.forEach(function (p) { if (!f.freed && p.bubble <= 0 && Math.hypot(p.x - f.x, p.z - f.z) < 1.4) freeFan(f); }); });
  shots = shots.filter(function (s) { if (s.life > 0) return true; scene.remove(s.m); return false; });
  if (wave && demons.length <= 1) {
    for (var i = 0; i < wave.n; i++) spawn(wave.kinds[Math.random() * wave.kinds.length | 0], rand(-9.5, 9.5), rand(-6.5, -2), 0.6 + i * 0.3);
    if (--wave.left <= 0) wave = null; cheer('Here come more!');
  }
  // the room stays locked until every demon is gone; then a present, the gate sinks, and whoever gets there first takes both
  lavaStep(dt);
  if (!boss && !demons.length && !wave && lava.state === 'wait') lavaAlarm();
  if (!boss && !demons.length && !wave && lava.state === 'done') {
    if (!cleared) { cleared = t; fans.forEach(function (f) { if (!f.freed) freeFan(f); }); cheer(stage === STAGES ? 'YOU SAVED THE SHOW!' : 'Room clear!'); sfx('gift'); }
    else if (!doorOpen && t - cleared > TALK) { if (stage === STAGES) win(); else offerGifts(); }
  }
  if (doorOpen && players.some(function (p) { return p.bubble <= 0 && p.z < -HALF_D - 0.5; })) { stage++; fadeAt = t; startStage(); }
}
var nextPop = 0, cleared = 0, doorOpen = 0, wave = null, trails = [], fadeAt = -9;
function freeFan(f) {
  f.freed = t; f.m.userData.bubble.visible = false; burst(f.x, 1, f.z, '#bdf3ff', 14); sfx('free');
  meter = Math.min(1, meter + 0.1);
  players.forEach(function (p) { if (p.hp < maxHearts(p) && p.bubble <= 0) p.hp++; });
}
function offerGifts() {
  var pool = GIFTS.filter(function (g) { return players.some(function (p) { return (p.gift[g.id] || 0) < g.max; }); });
  gifts = shuffle(pool).slice(0, 3); giftPick = 1; giftOwner = (stage - 1) % players.length; players.forEach(function (p) { p.moving = false; p.swing = null; }); screen = 'gift'; screenAt = t;
  say((players.length > 1 ? SINGERS[players[giftOwner].who].name + ', p' : 'P') + 'ick a present for the band! ' + gifts[1].name);
}
function takeGift() {
  var g = gifts[giftPick];
  // a present goes to the whole band, so nobody feels left out
  players.forEach(function (p) { if ((p.gift[g.id] || 0) < g.max) { p.gift[g.id] = (p.gift[g.id] || 0) + 1; if (g.id === 'heart') p.hp++; } });
  screen = 'play'; doorOpen = t; sfx('gift'); cheer('Door open!', g.say + ' Run to the door!');
}
function win() {
  saved.tours++; keep(); screen = 'win'; screenAt = t; sfx('chorus');
  say('You did it! The demons are gone and everybody is dancing!' + (saved.tours < OUTFITS.length ? ' You won a new jacket!' : ''));
}
function openOutfits() { return Math.min(OUTFITS.length, 1 + saved.tours); }

// ---------- buttons ----------
function press(id, k) {
  var p = playerOf(id);
  if (screen === 'load') { if (loaded && (k === 'a' || k === 'start')) { unlockSongs(); sfx('gift'); screen = 'title'; screenAt = t; } return; }
  if (paused) {
    if (k === 'up' || k === 'down') { pausePick = 1 - pausePick; sfx('move'); }
    else if (k === 'a') { if (pausePick) quit(); else paused = false; }
    else if (k === 'start') paused = false;
    return;
  }
  if (screen === 'title') { if (k === 'a' || k === 'start') { screen = 'mode'; screenAt = t; say('Pick a game! ' + modeName()); } return; }
  if (screen === 'mode') {
    if (k === 'left' || k === 'right') { mode = mode === 'battle' ? 'run' : 'battle'; sfx('move'); say(modeName()); }
    else if (k === 'b') screen = 'title';
    else if (k === 'a' || k === 'start') { screen = 'pick'; screenAt = t; sfx('gift'); players = []; join(id); players[0].input = inputs[id]; }
    return;
  }
  if (screen === 'pick') {
    if (!p) { if (k === 'a' || k === 'start') { join(id); if (playerOf(id)) playerOf(id).input = inputs[id]; } return; }
    if (k === 'b') { if (p.ready) p.ready = false; else if (players.length === 1) { players = []; screen = 'mode'; } return; }
    if (p.ready) return;
    var taken = players.filter(function (q) { return q !== p; }).map(function (q) { return q.who; });
    if (k === 'left' || k === 'right') { do p.who = (p.who + (k === 'left' ? 2 : 1)) % 3; while (taken.indexOf(p.who) >= 0); sfx('move'); say(SINGERS[p.who].name); }
    else if (k === 'up' || k === 'down') { p.easy = !p.easy; sfx('move'); say(p.easy ? 'Easy step' : 'Free step'); }
    else if (k === 'y' || k === 'r') { p.outfit = (p.outfit + 1) % openOutfits(); sfx('move'); }
    else if (k === 'a' || k === 'start') {
      p.ready = true; sfx('gift'); say(SINGERS[p.who].name + ' is ready!');
      if (players.every(function (q) { return q.ready; })) { screenAt = t; screen = 'go'; }
    }
    return;
  }
  if (screen === 'gift') {
    if (!p || t - screenAt < 0.8 || (players.length > 1 && p !== players[giftOwner])) return;
    if (k === 'left' || k === 'right') { giftPick = (giftPick + (k === 'left' ? gifts.length - 1 : 1)) % gifts.length; sfx('move'); say(gifts[giftPick].name); }
    else if (k === 'a') takeGift();
    return;
  }
  if (screen === 'win') { if (k === 'a' && t - screenAt > 2) { tour++; if (mode === 'run') Run.start(); else startTour(); } else if (k === 'b' && t - screenAt > 2) { screen = 'title'; } return; }
  if (screen === 'run') {
    if (k === 'start') { paused = true; pausePick = 0; return; }
    if (!p) { if (k === 'a' && players.length < 2) { var taken = players[0].who; join(id); p = playerOf(id); p.input = inputs[id]; p.who = (taken + 1) % 3; Run.join(p); } return; }
    Run.press(p, k); return;
  }
  if (screen === 'play') {
    if (k === 'start') { paused = true; pausePick = 0; return; }
    if (!p) { if (k === 'a' && players.length < 2) addLate(id); return; }
    if (p.bubble > 0) return;
    if (k === 'a') jump(p);
    else if (k === 'b') { if (p.air && meter < 1) slam(p); else spin(p); }
    else if (k === 'y' || k === 'r') dash(p);
  }
}
// someone can jump in halfway: they join at the start of a fresh copy of this stage
function addLate(id) {
  var taken = players[0].who;
  join(id); var p = playerOf(id); if (!p) return;
  p.input = inputs[id]; p.who = (taken + 1) % 3; p.gift = JSON.parse(JSON.stringify(players[0].gift)); p.hp = maxHearts(p);
  startStage();
}
function quit() { songHold(); if (window.TV && TV.quit) TV.quit(); else { paused = false; screen = 'title'; } }

// called by the Shield app and by phones
function input(id, k, v) {
  var s = inputs[id] || (inputs[id] = padInput()), was = s[k];
  s[k] = v;
  var p = playerOf(id); if (p) p.input = s;
  audio();
  if (k === 'x') { if (v < -0.6 && !(was < -0.6)) press(id, 'left'); if (v > 0.6 && !(was > 0.6)) press(id, 'right'); }
  else if (k === 'y') { if (v < -0.6 && !(was < -0.6)) press(id, 'up'); if (v > 0.6 && !(was > 0.6)) press(id, 'down'); }
  else if (k !== 'cx' && k !== 'cy' && v && !was) press(id, k === 'hop' ? 'y' : k);
}
function leave(id) {
  delete inputs[id];
  var p = playerOf(id); if (!p) return;
  if (players.length > 1) {
    if (screen === 'run') Run.leave(p);
    players.splice(players.indexOf(p), 1); giftOwner = 0;
    if (p.model) { scene.remove(p.model); scene.remove(p.mark); scene.remove(p.shieldMesh); scene.remove(p.bubbleMesh); scene.remove(p.trail.mesh); p.pets.forEach(function (pet) { scene.remove(pet.m); }); }
  } else { p.input = padInput(); if (screen === 'play' || screen === 'run') paused = true; }
}
function back() { if (paused) { paused = false; return 'stay'; } if (screen === 'play' || screen === 'gift' || screen === 'run') { paused = true; pausePick = 0; return 'stay'; } return 'stay'; }
function freeze() { if (screen === 'play' || screen === 'run') paused = true; songHold(); if (ac) ac.suspend(); }
function thaw() { if (ac) ac.resume(); }
function invite(src) { inviteImage = new Image(); inviteImage.src = src; }

// ---------- keyboard and browser gamepads, for trying it away from the Shield ----------
var KEYS = {KeyW: ['k1', 'y', -1], KeyS: ['k1', 'y', 1], KeyA: ['k1', 'x', -1], KeyD: ['k1', 'x', 1], Space: ['k1', 'a', 1], KeyE: ['k1', 'b', 1], KeyQ: ['k1', 'hop', 1], Escape: ['k1', 'start', 1],
  ArrowUp: ['k2', 'y', -1], ArrowDown: ['k2', 'y', 1], ArrowLeft: ['k2', 'x', -1], ArrowRight: ['k2', 'x', 1], Enter: ['k2', 'a', 1], ShiftRight: ['k2', 'b', 1], KeyF: ['k1', 'swing', 1], Slash: ['k2', 'swing', 1],
  KeyI: ['k1', 'cy', -1], KeyK: ['k1', 'cy', 1], KeyJ: ['k1', 'cx', -1], KeyL: ['k1', 'cx', 1]};
['keydown', 'keyup'].forEach(function (type) {
  document.addEventListener(type, function (e) {
    var k = KEYS[e.code]; if (!k) return; e.preventDefault(); if (e.repeat) return;
    input(k[0], k[1], type === 'keydown' ? k[2] : 0);
  });
});
var polled = {};
function pollPads() {
  if (window.TV || !navigator.getGamepads) return;  // the Shield app sends these itself
  Array.prototype.forEach.call(navigator.getGamepads(), function (g) {
    if (!g) return;
    var id = 'w' + g.index, b = function (n) { return g.buttons[n] && g.buttons[n].pressed ? 1 : 0; };
    var ax = function (v) { return Math.abs(v || 0) > 0.15 ? Math.round(v * 20) / 20 : 0; };
    var now = {x: b(14) ? -1 : b(15) ? 1 : ax(g.axes[0]), y: b(12) ? -1 : b(13) ? 1 : ax(g.axes[1]), cx: ax(g.axes[2]), cy: ax(g.axes[3]), a: b(0), b: b(1), swing: b(2), hop: b(3), r: b(5), start: b(9)};
    var was = polled[id] || {};
    for (var k in now) if (now[k] !== (was[k] || 0)) input(id, k, now[k]);
    polled[id] = now;
  });
}
// a finger on the screen works too: drag to move, tap to press A
var touch = null;
hud.addEventListener('pointerdown', function (e) { if (e.pointerType === 'mouse' && e.button) return; touch = {x: e.clientX, y: e.clientY, moved: false}; hud.setPointerCapture(e.pointerId); });
hud.addEventListener('pointermove', function (e) {
  if (!touch) return;
  var dx = (e.clientX - touch.x) / 50, dy = (e.clientY - touch.y) / 50;
  if (Math.hypot(dx, dy) < 0.4) return;
  touch.moved = true; input('touch', 'x', clamp(dx, -1, 1)); input('touch', 'y', clamp(dy, -1, 1));
});
['pointerup', 'pointercancel'].forEach(function (n) {
  hud.addEventListener(n, function () {
    if (!touch) return;
    if (!touch.moved) { input('touch', 'a', 1); setTimeout(function () { input('touch', 'a', 0); }, 120); }
    input('touch', 'x', 0); input('touch', 'y', 0); touch = null;
  });
});

// ---------- drawing ----------
// puts a singer's joints where they belong for running, standing or part-way through a swing
function pose(p, run, k) {
  var u = p.model.userData, s = p.swing, step = Math.sin(t * 12 + p.who), sw = u.sword.g, L = u.arms[0], Ra = u.arms[1];
  u.body.position.y = run ? Math.abs(Math.cos(t * 12 + p.who)) * 0.1 : Math.sin(t * 3 + p.who) * 0.025;
  u.body.rotation.y = 0; u.torso.rotation.set(run ? 0.2 : 0, run ? step * 0.12 : 0, 0); u.head.rotation.set(run ? -0.12 : 0, 0, run ? 0 : Math.sin(t * 1.4 + p.who) * 0.05);
  u.legs.forEach(function (l, i) {
    var w = i ? -step : step;
    l.thigh.rotation.set(run ? w * 0.9 - 0.15 : i ? 0.06 : -0.08, 0, run ? 0 : (i ? 0.07 : -0.07)); l.shin.rotation.x = run ? 0.25 + Math.max(0, -Math.cos(t * 12 + p.who) * (i ? -1 : 1)) * 1.2 : 0.06;
  });
  L.up.rotation.set(run ? -step * 0.8 : 0.05, 0, -0.16); L.low.rotation.set(run ? -1.1 : -0.25, 0, 0);
  // at rest the sword is held low and swept back
  Ra.up.rotation.set(run ? 0.35 + step * 0.25 : 0.12, 0, 0.3); Ra.low.rotation.set(-0.35, 0, 0); sw.rotation.set(1.5, 0, 0.15);
  if (s) {
    var e = clamp((k - 0.12) / 0.76, 0, 1); e = e * e * (3 - 2 * e);
    var side = s.kind === 1 ? -1 : 1, a = side * (-2.1 + e * 4.1);
    if (s.kind === 2) { u.body.rotation.y = e * TAU; a = 0.2; u.body.position.y = Math.sin(e * Math.PI) * 0.55; }
    Ra.up.rotation.set(-1.5 + (s.kind === 2 ? 0 : (e - 0.5) * side * 0.5), a, 0); Ra.low.rotation.set(0, 0, 0); sw.rotation.set(0, 0, 0);
    u.torso.rotation.set(0.15, s.kind === 2 ? 0 : a * 0.35, 0); u.head.rotation.y = s.kind === 2 ? 0 : -a * 0.25;
    L.up.rotation.set(-0.4, 0, -0.9); L.low.rotation.set(-0.9, 0, 0);
    u.legs[0].thigh.rotation.x = -0.6; u.legs[0].shin.rotation.x = 0.8; u.legs[1].thigh.rotation.x = 0.4;
  }
  u.tails.forEach(function (g, i) { g.rotation.x = (run || s ? 0.45 : 0.04) + Math.sin(t * (run ? 12 : 2.5) + i) * 0.08; g.rotation.z = Math.sin(t * 3 + i * 2) * 0.07; });
}
var va = new T.Vector3(), vb = new T.Vector3();
// the ribbon of light behind the blade: sampled several times a frame so a fast cut still draws a smooth arc
function trail(p, dt, run) {
  var tr = p.trail, u = p.model.userData, s = p.swing;
  tr.pts.forEach(function (q) { q.life -= dt; });
  if (s) {
    var k = (t - s.at) / s.dur, from = Math.max(0, k - dt / s.dur), now = t;
    for (var i = 1; i <= 5; i++) {
      var q = from + (k - from) * i / 5; if (q < 0.14 || q > 0.92) continue;
      pose(p, run, q); p.model.updateMatrixWorld(true);
      u.sword.base.getWorldPosition(va); u.sword.tip.getWorldPosition(vb);
      tr.pts.push({a: va.clone(), b: vb.clone(), life: 0.17 - (5 - i) * dt / 5});
    }
    pose(p, run, k);
  }
  tr.pts = tr.pts.filter(function (q) { return q.life > 0; }).slice(-tr.n);
  var pos = tr.mesh.geometry.attributes.position, col = tr.mesh.geometry.attributes.color;
  var c = new T.Color(p.gift.power ? ['#ff4fa3', '#ffd23f', '#4cc9f0', '#7bdc4a'][(t * 10 | 0) % 4] : SINGERS[p.who].blade);
  for (var j = 0; j < tr.n; j++) {
    var e = tr.pts[Math.min(j, tr.pts.length - 1)], f = e ? Math.max(0, e.life / 0.17) : 0;
    if (e) { pos.setXYZ(j * 2, e.a.x, e.a.y, e.a.z); pos.setXYZ(j * 2 + 1, e.b.x, e.b.y, e.b.z); }
    col.setXYZ(j * 2, c.r * f * 0.15, c.g * f * 0.15, c.b * f * 0.15); col.setXYZ(j * 2 + 1, c.r * f * 0.95, c.g * f * 0.95, c.b * f * 0.95);
  }
  pos.needsUpdate = col.needsUpdate = true; tr.mesh.visible = tr.pts.length > 1;
}
function animate(dt) {
  players.forEach(function (p) {
    var m = p.model, b = p.bubble > 0, run = p.moving && !b && !p.swing;
    var lift = b ? 0.7 + Math.sin(t * 3) * 0.2 : p.lift;
    m.position.set(p.x, lift, p.z);
    var d = Math.atan2(Math.sin(p.face - p.yaw), Math.cos(p.face - p.yaw)); p.yaw += d * Math.min(1, dt * (p.swing ? 40 : 14)); m.rotation.y = p.yaw;
    pose(p, run && !p.air, p.swing ? (t - p.swing.at) / p.swing.dur : 0);
    var u = m.userData, flip = t - p.flipAt;
    if (p.air && !p.swing) u.legs.forEach(function (l, i) { l.thigh.rotation.x = i ? 0.35 : -1; l.shin.rotation.x = i ? 0.5 : 1.3; });
    u.body.rotation.x = p.dash ? 0.55 : p.slam ? 0.35 : flip < 0.45 ? flip / 0.45 * TAU : 0;
    if (p.slam) u.legs.forEach(function (l) { l.thigh.rotation.x = -1.3; l.shin.rotation.x = 1.8; });
    trail(p, dt, run);
    m.visible = b || p.safe <= 0 || !!p.swing || (t * 14 | 0) % 2 === 0;
    p.mark.position.set(p.x, liftAt(p.x, p.z), p.z); p.mark.visible = !b;
    p.shieldMesh.visible = p.shield && !b; p.shieldMesh.position.set(p.x, 1.7, p.z); p.shieldMesh.rotation.y = t;
    p.bubbleMesh.visible = b; p.bubbleMesh.position.set(p.x, 1.8 + lift, p.z); p.bubbleMesh.rotation.y = t * 0.7;
  });
  demons.forEach(function (d) {
    d.m.position.set(d.x, demonHeight(d), d.z);
    var u = d.m.userData, hurtNow = t - d.hit < 0.15, w = Math.sin(t * 9 + d.seed);
    u.body.scale.set(hurtNow ? 1.2 : 1, hurtNow ? 0.82 : 1, hurtNow ? 1.2 : 1);
    if (u.legs) { u.legs[0].rotation.x = w * 0.7; u.legs[1].rotation.x = -w * 0.7; u.arms[0].rotation.x = -0.7 - w * 0.5; u.arms[1].rotation.x = -0.7 + w * 0.5; u.head.rotation.z = w * 0.08; }
    else if (d.kind === 'hopper') u.body.scale.y *= d.y > 0 ? 1.15 : 1 + w * 0.05;
    else u.body.position.y = Math.sin(t * 3 + d.seed) * 0.15;
  });
  if (boss) {
    var u = boss.m.userData, w = Math.sin(t * 3), hit = t - boss.hit < 0.1 ? 1.05 : 1;
    boss.m.position.set(boss.x, Math.abs(w) * 0.2, boss.z); u.body.scale.setScalar(hit); u.body.rotation.z = w * 0.04;
    u.arms[0].rotation.x = -0.5 - Math.sin(t * 6) * 0.7; u.arms[1].rotation.x = -0.5 + Math.sin(t * 6) * 0.7; u.legs[0].rotation.x = w * 0.25; u.legs[1].rotation.x = -w * 0.25;
  }
  fans.forEach(function (f) { f.m.position.set(f.x, liftAt(f.x, f.z) + (f.freed ? Math.abs(Math.sin((t - f.freed) * 7)) * 0.6 : 0.3 + Math.sin(t * 2 + f.k) * 0.2), f.z); });
  var r = venue.userData;
  r.tick(t);
  if (cleared && r.fireworks && t >= nextPop) { nextPop = t + 0.35; burst(rand(-14, 14), rand(3, 6), rand(-14, -9), NEON[Math.random() * NEON.length | 0], 12); }
  var open = doorOpen ? Math.min(1, (t - doorOpen) / 0.7) : 0;
  r.gate.position.y = -open * 4.1; r.lock.visible = !open; r.lock.rotation.y = t * 2;
  r.arrow.visible = r.mark.visible = open > 0.5; r.arrow.position.y = 3.2 + Math.sin(t * 5) * 0.3;
  bits.forEach(function (b) {
    b.life -= dt;
    if (b.ring) b.m.scale.setScalar(0.5 + (1 - b.life / b.max) * b.ring);
    else { b.vy -= 20 * dt; b.m.position.x += b.vx * dt; b.m.position.y = Math.max(0.1, b.m.position.y + b.vy * dt); b.m.position.z += b.vz * dt; b.m.rotation.x += dt * 9; b.m.rotation.y += dt * 7; }
  });
  bits = bits.filter(function (b) { if (b.life > 0) return true; scene.remove(b.m); return false; });
  shots.forEach(function (s) { s.m.position.x = s.x; s.m.position.z = s.z; if (s.foe) s.m.rotation.y += dt * 6; });
}
function text(s, x, y, size, color, align) {
  c.font = '900 ' + size + 'px system-ui, "Trebuchet MS", sans-serif'; c.textAlign = align || 'center'; c.textBaseline = 'middle';
  c.lineJoin = 'round'; c.lineWidth = Math.max(4, size / 6); c.strokeStyle = '#1a0b3b'; c.strokeText(s, x, y); c.fillStyle = color || '#fff'; c.fillText(s, x, y);
}
function box(x, y, w, h, fill, line) {
  var r = Math.min(24, w / 2, h / 2);
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  c.fillStyle = fill; c.fill(); if (line) { c.lineWidth = 7; c.strokeStyle = line; c.stroke(); }
}
function title() {
  text('KIDS POP', W / 2, 62, 58, '#ffd23f'); text('DEMON SLAYERS', W / 2, 128, 76, '#ff4fa3');
}
function draw() {
  c.clearRect(0, 0, W, H);
  if (screen === 'title') {
    title(); text('Press A to start the show', W / 2, 630, 44 + Math.sin(t * 4) * 3);
    if (saved.tours) text('★ Shows saved: ' + saved.tours, W / 2, 685, 28, '#7ff0ff');
  } else if (screen === 'mode') {
    text('Pick a game', W / 2, 90, 60, '#ffd23f');
    MODES.forEach(function (m, i) {
      var on = m.id === mode, x = i ? 680 : 120, y = on ? 170 : 200;
      box(x, y, 480, on ? 420 : 360, on ? 'rgba(155,93,229,0.92)' : 'rgba(26,11,59,0.72)', on ? '#ffd23f' : '#6a5a9a');
      text(m.icon, x + 240, y + 130, on ? 140 : 100); text(m.name, x + 240, y + (on ? 290 : 250), on ? 52 : 42); text(m.line, x + 240, y + (on ? 350 : 305), 26, '#7ff0ff');
    });
    text('◀ ▶ choose    A play    B back', W / 2, 660, 30);
  } else if (screen === 'pick' || screen === 'go') {
    text('Pick your singer', W / 2, 60, 52, '#ffd23f');
    for (var i = 0; i < 2; i++) {
      var p = players[i], x = i ? 680 : 120;
      box(x, 110, 480, 540, 'rgba(26,11,59,0.28)', p ? SINGERS[p.who].main : '#6a5a9a');
      if (!p) { text('Player 2', x + 240, 320, 44); text('Press A to join', x + 240, 390, 34, '#7ff0ff'); continue; }
      text('◀ ' + SINGERS[p.who].name + ' ▶', x + 240, 160, 48, '#fff');
      box(x + 40, 500, 400, 74, p.easy ? '#18c7b8' : '#9b5de5');
      text(p.easy ? '✚  EASY STEP' : '✦  FREE STEP', x + 240, 538, 38);
      text(p.easy ? 'A jumps. Swings for you.' : 'A jump   X swing   Y dash   B super', x + 240, 598, 24);
      text(p.ready ? '✔ READY!' : '▲▼ step' + (openOutfits() > 1 ? '   Y jacket' : '') + '   A ready', x + 240, 630, 26, p.ready ? '#7bdc4a' : '#ffd23f');
    }
    if (players.length < 2) text('One player can start alone', W / 2, 690, 24);
    if (inviteImage && players.length < 2) c.drawImage(inviteImage, W - 118, H - 118, 100, 100);
  } else if (mode === 'run') {
    if (screen === 'run') Run.draw();
    else if (screen === 'win') { title(); text('YOU SAVED THE TOUR!', W / 2, 330, 64, '#7ff0ff'); if (saved.tours < OUTFITS.length) text('New jacket unlocked!', W / 2, 410, 38, '#7bdc4a'); if (t - screenAt > 2) text('A: next tour     B: home', W / 2, 660, 36); }
  } else {
    players.forEach(function (p, i) {
      var x = i ? W - 30 : 30, al = i ? 'right' : 'left', h = '';
      text(SINGERS[p.who].name, x, 34, 32, '#fff', al);
      for (var k = 0; k < maxHearts(p); k++) h += k < p.hp ? '♥' : '♡';
      text(h, x, 74, 38, '#ff4fa3', al);
    });
    // the golden song meter, shared by the band
    box(W / 2 - 200, 20, 400, 30, '#1a0b3b', '#fff');
    if (meter > 0.06) box(W / 2 - 196, 24, 392 * meter, 22, meter >= 1 ? ['#ffd23f', '#fff3a0'][(t * 6 | 0) % 2] : '#ffb000');
    text(meter >= 1 ? 'PRESS B!' : '♫', W / 2, 72, 28, '#ffd23f');
    if (boss) { box(340, 660, 600, 30, '#1a0b3b', '#fff'); if (boss.hp / boss.max > 0.04) box(344, 664, 592 * boss.hp / boss.max, 22, '#ff4fa3'); text(BOSSES[boss.kind].name, W / 2, 638, 28); }
    if (lava.state === 'count' && screen === 'play' && lava.left <= 10) {
      var left = Math.max(1, Math.ceil(lava.left)), r0 = 62 + Math.sin(t * 12) * 7;
      if (left <= 3) { c.fillStyle = 'rgba(224,48,60,' + (0.1 + 0.1 * Math.abs(Math.sin(t * 8))) + ')'; c.fillRect(0, 0, W, H); }
      c.beginPath();
      for (var sp = 0; sp < 32; sp++) { var ang = sp / 32 * Math.PI * 2 + t, rr = sp % 2 ? r0 : r0 + 24; c.lineTo(W - 120 + Math.cos(ang) * rr, 220 + Math.sin(ang) * rr); }
      c.closePath(); c.fillStyle = left <= 3 ? '#e0303c' : '#ff8a1c'; c.fill(); c.lineWidth = 7; c.strokeStyle = '#1a0b3b'; c.stroke();
      text(String(left), W - 120, 223, 70);
    }
    if (banner && t - banner.at < 2.4 && screen === 'play') text(banner.text, W / 2, 140, 52, '#ffd23f');
    if (t - chorusAt < 1) { c.fillStyle = 'rgba(255,214,63,' + (1 - (t - chorusAt)) * 0.45 + ')'; c.fillRect(0, 0, W, H); }
    if (screen === 'gift') {
      c.fillStyle = 'rgba(26,11,59,0.75)'; c.fillRect(0, 0, W, H);
      text((players.length > 1 ? SINGERS[players[giftOwner].who].name + ' picks' : 'Pick') + ' a present for the band', W / 2, 130, 46, '#ffd23f');
      gifts.forEach(function (g, i) {
        var on = i === giftPick, x = W / 2 + (i - (gifts.length - 1) / 2) * 340, y = on ? 220 : 245;
        box(x - 150, y, 300, on ? 330 : 280, on ? '#9b5de5' : '#3b2270', on ? '#ffd23f' : '#6a5a9a');
        text(g.icon, x, y + 110, on ? 120 : 96); text(g.name, x, y + (on ? 260 : 220), 32);
      });
      text('◀ ▶ choose    A take it', W / 2, 640, 28);
    }
    if (screen === 'win') {
      title(); text('YOU SAVED THE SHOW!', W / 2, 330, 64, '#7ff0ff');
      if (saved.tours < OUTFITS.length) text('New jacket unlocked!', W / 2, 410, 38, '#7bdc4a');
      if (t - screenAt > 2) text('A: next tour     B: home', W / 2, 660, 36);
    }
  }
  if (t - fadeAt < 0.5 && (screen === 'play' || screen === 'run')) { c.fillStyle = 'rgba(8,3,20,' + (1 - (t - fadeAt) / 0.5) + ')'; c.fillRect(0, 0, W, H); }
  if (paused) {
    c.fillStyle = 'rgba(26,11,59,0.75)'; c.fillRect(0, 0, W, H);
    text('Paused', W / 2, 220, 72, '#ffd23f');
    ['Keep playing', 'Quit game'].forEach(function (s, i) { box(440, 310 + i * 110, 400, 84, i === pausePick ? '#9b5de5' : '#3b2270', i === pausePick ? '#ffd23f' : null); text(s, W / 2, 353 + i * 110, 36); });
  }
}
// the title and pick screens show the band up close
function lights(sc, amb) {
  // newer builds of the engine measure light differently, so the numbers depend on which one is here
  var k = LIN ? 1.6 : 0.55;
  sc.add(new T.HemisphereLight(amb, '#4a3a78', k));
  var sun = new T.DirectionalLight('#ffffff', k * 0.9); sun.position.set(6, 11, 9); sc.add(sun);
  var rim = new T.DirectionalLight('#ff6ac0', k * 0.45); rim.position.set(-9, 5, -6); sc.add(rim);
}
var show, showCam, showRoom, showBand = [], showKey = '';
function showScene() {
  var key = screen === 'title' || screen === 'mode' ? 'title' : players.map(function (p) { return p.who + ':' + p.outfit; }).join();
  if (!show) {
    show = new T.Scene(); show.background = new T.Color('#160a2c'); show.fog = new T.Fog('#160a2c', 60, 150); lights(show, '#fff0ff'); showRoom = buildRoom(VENUES[roomNamed('Grand Stage')]); show.add(showRoom);
    showCam = new T.PerspectiveCamera(30, W / H, 0.5, 100);
  }
  if (key !== showKey) {
    showKey = key; showBand.forEach(function (b) { show.remove(b.m); });
    var list = screen === 'title' || screen === 'mode' ? [[0, 0, 0, 1.4], [1, 0, -2.3, 0.4], [2, 0, 2.3, 0.4]] : players.map(function (p, i) { return [p.who, p.outfit, i ? 2.6 : -2.6, 1.4]; });
    showBand = list.map(function (l) { var m = buildSinger(l[0], l[1]); m.position.set(l[2], 0, l[3]); show.add(m); return {m: m, who: l[0], x: l[2]}; });
  }
  if (screen === 'title' || screen === 'mode') { showCam.position.set(Math.sin(t * 0.3) * 0.8, 2.6, 11.5); showCam.lookAt(0, 2.25, 0); }
  else { showCam.position.set(0, 2.8, 12.2); showCam.lookAt(0, 1.85, 0); }
  showRoom.userData.tick(t);
  showBand.forEach(function (b, i) {
    var p = {model: b.m, who: b.who, swing: null};
    pose(p, false, 0);
    var u = b.m.userData; u.arms[0].up.rotation.z = -0.35 - (i === 0 ? 0 : 0.1); u.torso.rotation.y = Math.sin(t * 1.5 + i) * 0.1;
    b.m.rotation.y = (screen === 'title' || screen === 'mode' ? -b.x * 0.12 : Math.sin(t * 0.8 + i) * 0.5);
  });
  return show;
}
var last = 0;
// ---------- getting ready: every room is painted and drawn once, so nothing stutters the first time it is seen ----------
var loaded = false, loadAt = 0, loadWait = 0;
function loadStep(dt) {
  if (loadAt < VENUES.length) {
    var v = VENUES[loadAt], sc = new T.Scene(); sc.fog = new T.Fog(v.sky, v.fog[0], v.fog[1]); lights(sc, v.amb);
    var room = buildRoom(v); sc.add(room); camera.position.set(0, 12, 22); camera.lookAt(0, 1, -2); renderer.render(sc, camera); freeRoom(room); loadAt++;
  } else if (loadAt === VENUES.length) {
    var cast = new T.Scene(); lights(cast, '#ffffff'); cast.add(lavaSheet());
    for (var i = 0; i < 3; i++) { var m = buildSinger(i, 0); m.position.x = i * 2 - 2; cast.add(m); var boss_ = buildBoss(i); boss_.position.set(i * 4 - 4, 0, -5); cast.add(boss_); }
    ['imp', 'hopper', 'puffer', 'ghost'].forEach(function (k, n) { var d = buildDemon(k); d.position.set(n * 2 - 3, 0, 3); cast.add(d); });
    cast.add(buildFan(0)); camera.position.set(0, 10, 20); camera.lookAt(0, 1, 0); renderer.render(cast, camera); loadAt++;
  } else { loadWait += dt; if (songsReady() || loadWait > 8) loaded = true; }
}
function loadScreen() {
  var g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1a0b3b'); g.addColorStop(1, '#4a1660'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  for (var i = 0; i < 40; i++) { c.fillStyle = NEON[i % 6]; var x = (i * 197) % W, y = H - ((t * (40 + i % 7 * 18) + i * 53) % (H + 40)); c.fillRect(x, y, 6, 18); }
  title();
  if (!loaded) {
    text('Setting up the stage…', W / 2, 420, 36, '#7ff0ff');
    var done = Math.min(1, loadAt / (VENUES.length + 2));
    box(W / 2 - 304, 466, 608, 40, '#1a0b3b', '#fff'); if (done > 0.04) box(W / 2 - 298, 472, 596 * done, 28, '#ff4fa3');
  } else text('Press A or tap to start', W / 2, 450, 52 + Math.sin(t * 5) * 4, '#ffd23f');
}
// if the box cannot keep up, draw a little smaller rather than stutter
var SIZES = [[854, 480], [736, 414], [640, 360]], sizeAt = 0, slowSum = 0, slowN = 0;
function keepSmooth(real) {
  if ((screen !== 'play' && screen !== 'run') || paused || real > 0.2) return;
  slowSum += real; if (++slowN < 120) return;
  if (slowSum / slowN > 0.024 && sizeAt < SIZES.length - 1) { sizeAt++; renderer.setSize(SIZES[sizeAt][0], SIZES[sizeAt][1], false); }
  slowSum = slowN = 0;
}
function songWanted() {
  if (screen === 'load') return '';
  if (screen === 'run') return Run.song();
  if (screen !== 'play' && screen !== 'gift') return 'calm';
  if (lava.state === 'count' || lava.state === 'hot') return 'lava';
  if (cleared) return 'calm';
  return stage === STAGES && hasSong('boss') ? 'boss' : 'action';
}
function frame(now) {
  var real = (now - last) / 1000 || 0.016, dt = Math.min(0.05, real); last = now;
  pollPads();
  if (screen === 'load') { t += dt; loadStep(dt); loadScreen(); requestAnimationFrame(frame); return; }
  keepSmooth(real);
  if (!paused) {
    t += dt;
    if (screen === 'go' && t - screenAt > 0.8) { tour = 1; if (mode === 'run') Run.start(); else startTour(); }
    if (screen === 'play') update(dt);
    else if (screen === 'run') Run.update(dt);
  }
  if (paused) songHold();
  else if (!mixSongs(songWanted(), dt, t - saidAt < 2.2)) music(screen === 'play' ? (boss ? 3 : venueAt % 3) : 0);
  var menu = screen === 'title' || screen === 'mode' || screen === 'pick' || screen === 'go', running = !menu && mode === 'run';
  if (menu) renderer.render(showScene(), showCam);
  else if (running) { if (!paused) Run.animate(dt); renderer.render(Run.scene(), camera); }
  else { if (!paused) animate(dt); aim(dt); renderer.render(scene, camera); }
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
