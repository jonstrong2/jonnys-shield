// Freezing: Queen Elsie's quest (one or two players) and the four-lane Reindeer Run.
var W = 1280, H = 720, GRAV = 32, JUMP = 15, SPEED = 7.2;
var view = document.getElementById('gl'), bgc = document.getElementById('bg'), bx = bgc.getContext('2d'), hud = document.getElementById('hud'), c = hud.getContext('2d'); hud.width = W; hud.height = H;
var renderer = new T.WebGLRenderer({canvas: view, antialias: true, alpha: true, powerPreference: 'high-performance'});
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
var camera = new T.PerspectiveCamera(38, W / H, 0.5, 220);

var t = 0, screen = 'title', screenAt = 0, paused = false, row = 0, mode = 0, pick = 0, inputs = {}, blast = null, players = [], scene, back3d, banner = null, fadeAt = -9, inviteImage = null;
var L, th, level = 0, foes = [], shots = [], bits = [], boss = null, run = null, olive = null, cage = null, doneAt = 0, anim = [], showActors = [];
var saved = {unlocked: 1, best: 0};
try { saved = JSON.parse(localStorage.getItem('freezing-save')) || saved; } catch (e) {}
function keep() { try { localStorage.setItem('freezing-save', JSON.stringify(saved)); } catch (e) {} }
function cheer(s, spoken) { banner = {text: s, at: t}; if (spoken !== '') say(spoken || s); }
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

// ---------- making a scene ----------
var LIN = !!T.SRGBColorSpace;
function newScene(theme) {
  th = theme; scene = new T.Scene(); bits = []; shots = []; anim = [];
  var k = LIN ? 1.7 : 0.62;
  var fire = theme.id === 'fire', warm = fire || theme.id === 'forest' || theme.id === 'castle';
  scene.add(new T.HemisphereLight(warm ? '#ffe0d0' : '#c8d4ff', fire ? '#6a1a0a' : '#3a2a50', k * 0.72));
  var sun = new T.DirectionalLight(warm ? '#ffd0a0' : '#dce8ff', k * 0.55); sun.position.set(3, 7, 9); scene.add(sun);
  var rim = new T.DirectionalLight(fire ? '#ff5a14' : theme.id === 'forest' ? '#ffb070' : '#5a9cff', k * 0.95); rim.position.set(-7, 3, -4); scene.add(rim);
  back3d = buildBackdrop(scene, theme); scene.fog = new T.Fog(theme.fog, 42, 100);
}
// the painted layers, sliding past at their own speeds. Alternate copies are mirrored so there is no seam.
function layers(id, o) {
  var list = Paint.land(id), scale = o.scale || 1;
  bx.setTransform(1, 0, 0, 1, 0, 0); bx.fillStyle = o.fill || '#04061a'; bx.fillRect(0, 0, W, H);
  list.forEach(function (l) {
    var s = l.still ? 1 : scale, w = W * s, h = H * s;
    bx.globalCompositeOperation = l.add ? 'lighter' : 'source-over';
    bx.globalAlpha = l.pulse ? 1 - l.pulse + Math.sin(t * 1.3) * l.pulse : 1;
    if (l.still) { bx.drawImage(l.c, 0, 0); return; }
    var off = (o.x || 0) * l.f + (l.sway ? Math.sin(t * 0.25) * 60 + t * 6 : 0), y = (o.y || 0) + (o.rise || 0) * l.f;
    var i = Math.floor(off / w);
    for (var px = i * w - off; px < W; px += w, i++) {
      if (i & 1) { bx.setTransform(-1, 0, 0, 1, px + w, y); bx.drawImage(l.c, 0, 0, w, h); bx.setTransform(1, 0, 0, 1, 0, 0); }
      else bx.drawImage(l.c, px, y, w + 1, h);
    }
  });
  bx.globalAlpha = 1; bx.globalCompositeOperation = 'source-over';
  if (id === 'village' && o.water !== false) for (var k = 0; k < 40; k++) { var a = Math.sin(t * 2 + k * 2.4); if (a > 0) { bx.fillStyle = 'rgba(190,220,255,' + a * 0.45 + ')'; bx.fillRect((k * 331 + t * 9) % W, 470 + (k * 47 % 150), 14 + k % 22, 2); } }
}
function pic(canvas) { var x = new T.CanvasTexture(canvas); x.anisotropy = 4; return x; }
var PICS = {};
function cutout(key, make) { return PICS[key] || (PICS[key] = new T.MeshBasicMaterial({map: pic(make()), transparent: true, alphaTest: 0.04, depthWrite: false})); }
function gather() { anim = []; scene.traverse(function (o) { if (o.userData.flame !== undefined) anim.push(o); }); }
function burst(x, y, z, color, n) {
  for (var i = 0; i < n && bits.length < 130; i++) {
    var m = add(scene, new T.OctahedronGeometry(1), glow(color || ['#ffffff', '#9fefff', '#5fc8ff'][i % 3]), x, y, z, 0.13, 0.22, 0.13);
    bits.push({m: m, vx: (Math.random() - 0.5) * 10, vy: 2 + Math.random() * 8, vz: (Math.random() - 0.5) * 6, life: 0.6 + Math.random() * 0.5});
  }
}
// a monster is swallowed by a block of ice, then shatters
function freezeFoe(f) {
  talk(['Frozen solid!', 'Brr! Got one!', 'Nice shot!', 'Ice to meet you!', 'Chill out!', 'Smashing!'][Math.random() * 6 | 0]);
  f.dead = t; f.ice = add(scene, BOX, new T.MeshLambertMaterial({color: '#bff4ff', transparent: true, opacity: 0.55, emissive: '#1a5a7a'}), f.x, f.y + f.h / 2, f.z || 0, f.r * 2.3, f.h, f.r * 2.2); f.ice.rotation.y = 0.5;
  tone(24, 0, 0.3, 'triangle', 0.12); tone(31, 0.06, 0.3, 'sine', 0.1);
}
function shatter(f) { burst(f.x, f.y + f.h / 2, f.z || 0, null, 16); scene.remove(f.g); scene.remove(f.ice); tone(19, 0, 0.18, 'square', 0.07, 0.4); }
var FOE = {skeleton: {hp: 2, r: 0.6, h: 2.6, sp: 1.5}, zombie: {hp: 2, r: 0.6, h: 2.4, sp: 0.9}, goblin: {hp: 1, r: 0.6, h: 1.8, sp: 2.4}, golem: {hp: 5, r: 1.3, h: 3.4, sp: 0.6}};
function makeFoe(kind) { var s = FOE[kind]; return {kind: kind, g: buildFoe(kind), hp: s.hp, r: s.r, h: s.h, sp: s.sp, dead: 0, hit: -9, cool: 1.5 + Math.random() * 2, seed: Math.random() * 9}; }
function moveFoe(f) {
  var u = f.g.userData, w = Math.sin(t * (f.kind === 'goblin' ? 12 : f.kind === 'golem' ? 3 : 6) + f.seed);
  if (u.legs[0]) { u.legs[0].rotation.x = w * 0.6; u.legs[1].rotation.x = -w * 0.6; }
  if (u.arms[0]) {
    if (f.kind === 'zombie') { u.arms[0].rotation.x = -1.5 + w * 0.2; u.arms[1].rotation.x = -1.4 - w * 0.2; u.head.rotation.z = Math.sin(t * 2 + f.seed) * 0.25; }
    else if (f.kind === 'golem') { var lift = f.throwAt && t - f.throwAt < 0.5 ? -2.4 : 0; u.arms[0].rotation.x = w * 0.25; u.arms[1].rotation.x = lift || -w * 0.25; }
    else { u.arms[0].rotation.x = -0.5 - w * 0.4; u.arms[1].rotation.x = -0.7 + w * 0.7; }
  }
  u.body.position.y = f.kind === 'goblin' ? Math.abs(w) * 0.25 : Math.abs(w) * 0.06;
  var s = t - f.hit < 0.12 ? 1.14 : 1; u.body.scale.set(s, 2 - s, s);
}
// joints for the people: standing, running, jumping or casting
function pose(m, o) {
  var u = m.userData, w = Math.sin(t * 13 + (o.seed || 0)), run = o.run && !o.air;
  u.body.position.y = run ? Math.abs(Math.cos(t * 13)) * 0.09 : Math.sin(t * 2.6 + (o.seed || 0)) * 0.025;
  u.torso.rotation.x = run ? 0.14 : 0;
  u.legs.forEach(function (l, i) { var s = i ? -w : w; l.thigh.rotation.x = o.air ? (i ? 0.35 : -0.65) : run ? s * 0.75 : 0; l.shin.rotation.x = o.air ? 0.8 : run ? Math.max(0, -s) * 1.1 + 0.1 : 0; });
  u.arms.forEach(function (a, i) { var s = i ? w : -w; a.up.rotation.set(run ? s * 0.65 : 0.04, 0, (i ? -1 : 1) * (o.air ? 1.1 : 0.22)); a.low.rotation.x = run ? -0.8 : -0.18; });
  if (o.cast) { u.arms.forEach(function (a, i) { a.up.rotation.set(-1.55 + (i ? 0 : 0.35), 0, (i ? -1 : 1) * 0.08); a.low.rotation.x = -0.1; }); }
  if (o.wave) { u.arms[1].up.rotation.set(0, 0, -2.5 + Math.sin(t * 6) * 0.3); }
  if (u.skirt) { u.skirt.rotation.x = run ? -0.12 : 0; u.skirt.scale.set(1 + (o.air ? 0.16 : 0), o.air ? 0.92 : 1, 1 + (o.air ? 0.16 : 0)); }
  if (u.cape) u.cape.rotation.x = (run || o.air ? 0.75 : 0.08) + Math.sin(t * 5) * 0.08;
  u.tails.forEach(function (g) { g.rotation.x = (run || o.air ? 0.35 : 0.02) + Math.sin(t * 5) * 0.06; });
}

// ---------- the quest ----------
var HEROES = [{name: 'Queen Elsie', build: buildQueen, color: '#5fe8ff'}, {name: 'Eleanor', build: buildSister, color: '#ff6a7a'}];
function playerOf(id) { for (var i = 0; i < players.length; i++) if (players[i].id === id) return players[i]; return null; }
function join(id) {
  if (playerOf(id) || players.length >= 2) return false;
  var who = players.length ? 1 - players[0].who : 0;
  players.push({id: id, who: who, hearts: 5, flakes: 0}); jingle([12, 16, 19]); say(HEROES[who].name + ' is ready!');
  return true;
}
function spawn(p, x, y) {
  p.x = x; p.y = y; p.vx = p.vy = 0; p.face = 1; p.ground = true; p.coyote = p.buffer = p.safe = 0; p.bubble = null; p.cool = 0; p.safeSpot = {x: x, y: y}; p.hearts = 5;
  p.m = HEROES[p.who].build(); p.m.scale.setScalar(1.05); p.m.rotation.y = 1.15; scene.add(p.m);
  p.mark = add(scene, RING, glow(HEROES[p.who].color, 0.7), x, y + 0.04, 0, 0.55); p.mark.rotation.x = -Math.PI / 2;
}
function startLevel(n) {
  level = n; blast = null; PICS = {}; Paint.land(THEMES[n].id); newScene(THEMES[n]); L = makeLevel(n); screen = 'play'; screenAt = fadeAt = t; paused = false; boss = null; olive = cage = null; foes = [];
  var top = tmat(surfTex(th.top), {color: '#8a94b0'});
  var body = mat({castle: '#1c0a06', village: '#1a2038', peaks: '#1a2038', cave: '#0a2a44', forest: '#1c0c16', fire: '#140606'}[th.id]);
  var faces = [244, 54].map(function (h) { var x = pic(Paint.ledge(th.id, h)); x.wrapS = T.MirroredRepeatWrapping; return new T.MeshBasicMaterial({map: x, transparent: true, alphaTest: 0.05}); });
  function slab(x0, x1, y, thick, depth, thin) {
    var len = x1 - x0, mid = (x0 + x1) / 2, hh = thin ? 1.5 : 3;
    add(scene, BOX, body, mid, y - thick / 2 - 0.16, 0, len - 0.1, thick, depth);
    var cap = add(scene, new T.BoxGeometry(len, 0.16, depth), top, mid, y - 0.09, 0, 1), cu = cap.geometry.attributes.uv;
    top.map.wrapS = top.map.wrapT = T.RepeatWrapping;
    for (var k = 8; k < 12; k++) cu.setX(k, cu.getX(k) * len / 3);
    var geo = new T.PlaneGeometry(len + 0.2, hh), uv = geo.attributes.uv;
    for (var v = 0; v < uv.count; v++) uv.setX(v, uv.getX(v) * len / 6);
    add(scene, geo, faces[thin ? 1 : 0], mid, y + 0.14 - hh / 2, depth / 2 + 0.04, 1);
  }
  L.ground.forEach(function (g) { slab(g.x0, g.x1, g.y, g.y + 7, 3.2); });
  L.ledges.forEach(function (g) { slab(g.x0, g.x1, g.y, 0.4, 2.2, true); });
  if (th.id === 'village') L.ground.forEach(function (g) { var x = g.x0 + 2.5; if (x < L.end) add(scene, new T.PlaneGeometry(2.6, 3.9), cutout('lamp', Paint.lampPost), x, g.y + 1.93, -1.5, 1); });
  L.flakes.forEach(function (f) { f.m = add(scene, new T.OctahedronGeometry(1), glow('#c8fbff'), f.x, f.y, 0, 0.22, 0.32, 0.1); add(f.m, new T.OctahedronGeometry(1), glow('#ffffff'), 0, 0, 0, 1.5, 0.25, 0.5); });
  L.foes.forEach(function (d) { var f = makeFoe(d.kind); f.x = f.home = d.x; f.y = d.y; f.x0 = d.x0; f.x1 = d.x1; f.dir = -1; f.g.position.set(f.x, f.y, 0); scene.add(f.g); foes.push(f); });
  if (n === 5) {
    var bm = buildDemonKing(); scene.add(bm);
    boss = {g: bm, x: L.end + 6, y: L.endY, r: 2.2, h: 6, hp: 40 + (players.length > 1 ? 20 : 0), awake: false, cool: 3, turn: 0, hit: -9, dead: 0}; boss.max = boss.hp;
    olive = buildOlive(); olive.position.set(L.end + 12, L.endY, -0.3); scene.add(olive);
    cage = group(scene, L.end + 12, L.endY, -0.3);
    for (var a = 0; a < 10; a++) add(cage, CYL, glow('#ff7a14'), Math.cos(a / 10 * TAU) * 1.4, 1.4, Math.sin(a / 10 * TAU) * 1.4, 0.07, 2.8, 0.07);
    [0.05, 2.8].forEach(function (y) { add(cage, RING, glow('#ff7a14'), 0, y, 0, 1.4).rotation.x = Math.PI / 2; });
  } else {  // a glowing ice gate to the next land
    var gate = group(scene, L.end, L.endY, -0.4), ice = new T.MeshLambertMaterial({color: '#bff4ff', emissive: '#1a6a8a', flatShading: true});
    [-1.3, 1.3].forEach(function (x) { add(gate, new T.OctahedronGeometry(1), ice, x, 1.8, 0, 0.5, 2.2, 0.5); });
    add(gate, new T.TorusGeometry(1.3, 0.22, 5, 12, Math.PI), ice, 0, 3.1, 0, 1); add(gate, new T.CircleGeometry(1.15, 18), glow('#9ff4ff', 0.35), 0, 2, -0.1, 1, 1.6, 1);
  }
  players.forEach(function (p, i) { spawn(p, 1 + i * 1.6, 0); });
  gather(); camera.position.set(2, 5, 19);
  cheer(th.name, (n === 0 ? 'Queen Elsie, your snowman Olive has been taken! ' : '') + th.say);
  jingle([0, 4, 7, 12]);
}
function surfaces() { return L.ground.concat(L.ledges); }
function alive() { return players.filter(function (p) { return !p.bubble; }); }

function cast(p) {
  if (p.cool > 0 || p.bubble) return;
  p.cool = 0.32; p.castAt = t;
  var color = p.who ? '#ffffff' : '#8ff0ff', m = new T.Group();
  if (p.who) add(m, new T.IcosahedronGeometry(1, 1), glow(color), 0, 0, 0, 0.28);
  else { add(m, new T.OctahedronGeometry(1), glow(color), 0, 0, 0, 0.55, 0.2, 0.2); add(m, new T.OctahedronGeometry(1), glow('#ffffff'), 0.2, 0, 0, 0.3, 0.11, 0.11); }
  add(m, BALL, glow(color, 0.22), 0, 0, 0, 0.5);
  var y = p.y + 1.45; m.position.set(p.x + p.face * 0.8, y, 0); scene.add(m);
  shots.push({m: m, x: p.x + p.face * 0.8, y: y, vx: p.face * 17, vy: 0, life: 0.85, foe: false, who: p});
  tone(21 + Math.random() * 4, 0, 0.12, 'sine', 0.09, 1.5);
}
function enemyShot(x, y, vx, vy, grav, r, kind) {
  var m = new T.Group();
  if (kind === 'rock') add(m, new T.IcosahedronGeometry(1, 0), mat('#7a7680'), 0, 0, 0, r);
  else { add(m, new T.OctahedronGeometry(1), glow('#ffd23a'), 0, 0, 0, r * 0.7); add(m, new T.IcosahedronGeometry(1, 0), glow('#ff5a14', 0.6), 0, 0, 0, r * 1.2); }
  m.position.set(x, y, 0); scene.add(m); shots.push({m: m, x: x, y: y, vx: vx, vy: vy, grav: grav, r: r, life: 4, foe: true, wave: kind === 'wave'});
}
function hurt(p, from) {
  if (p.safe > 0 || p.bubble) return;
  talk(['Ouch!', 'Watch out!', 'You are okay!', 'Shake it off!'][Math.random() * 4 | 0]); p.hearts--; p.safe = 1.8; p.vy = 7; p.knock = (p.x < from ? -1 : 1) * 7; tone(3, 0, 0.3, 'triangle', 0.16, 0.5);
  if (p.hearts <= 0) { p.hearts = 5; bubble(p); }
}
// nothing is ever the end: she floats back in a bubble, and can pop it herself
function bubble(p) {
  var friend = alive().filter(function (q) { return q !== p; })[0];
  var to = friend && friend.ground ? {x: friend.x, y: friend.y} : {x: p.safeSpot.x, y: p.safeSpot.y};
  var m = add(scene, new T.IcosahedronGeometry(1, 2), glow('#bdf3ff', 0.32), p.x, p.y, 0, 1.7);
  add(m, LOW, glow('#ffffff'), -0.35, 0.4, 0.75, 0.15);
  p.bubble = {m: m, x0: p.x, y0: Math.max(p.y, to.y - 4), to: to, k: 0, wait: 3.5};
  p.vx = p.vy = p.knock = 0; tone(12, 0, 0.3); tone(17, 0.15, 0.3); say('Pop the bubble!');
}
function pop(p) {
  var b = p.bubble; if (!b || b.k < 0.65) return;
  scene.remove(b.m); p.bubble = null; p.x = b.to.x; p.y = Math.max(p.y, b.to.y + 0.2); p.vy = 0; p.safe = 2; p.ground = false;
  burst(p.x, p.y + 1.2, 0, null, 14); tone(16, 0, 0.12, 'square', 0.12);
}
function float(p, dt) {
  var b = p.bubble, friend = alive().filter(function (q) { return q !== p; })[0];
  b.k = Math.min(1, b.k + dt / 1.4);
  var e = b.k * b.k * (3 - 2 * b.k), over = Math.max(b.y0, b.to.y) + 3.5;
  p.x = b.x0 + (b.to.x - b.x0) * e; p.y = e < 0.5 ? b.y0 + (over - b.y0) * e * 2 : over + (b.to.y + 1.3 - over) * (e * 2 - 1);
  if (b.k >= 1) { p.y += Math.sin(t * 4) * 0.15; b.wait -= dt; if (b.wait <= 0 || (friend && Math.hypot(friend.x - p.x, friend.y + 1 - p.y) < 2)) pop(p); }
  if (p.bubble) { b.m.position.set(p.x, p.y + 1.25, 0); b.m.scale.setScalar(1.75 + Math.sin(t * 6) * 0.07); }
}
function walk(p, dt) {
  var i = inputs[p.id] || {}, x = Math.abs(i.x || 0) > 0.25 ? Math.sign(i.x) : 0;
  if (x) p.face = x;
  var vx = x * SPEED + (p.knock || 0); p.knock = (p.knock || 0) * Math.max(0, 1 - dt * 6);
  var nx = p.x + vx * dt;
  L.ground.forEach(function (g) { if (g.y > p.y + 0.35 && nx + 0.4 > g.x0 && nx - 0.4 < g.x1 && !(p.x + 0.4 > g.x0 && p.x - 0.4 < g.x1)) nx = p.x; });
  var wall = boss && boss.awake && !boss.dead ? L.arena : -6;
  p.x = clamp(nx, wall, boss && !boss.dead ? boss.x - 2.4 : L.end + (level === 5 ? 14 : 1));
  p.coyote = p.ground ? 0.16 : p.coyote - dt; p.buffer -= dt;
  if (p.buffer > 0 && p.coyote > 0) { p.vy = JUMP; p.buffer = p.coyote = 0; p.ground = false; tone(7, 0, 0.18, 'triangle', 0.1, 2); }
  // let go early for a little hop, but a small thumb still gets a good jump
  if (p.vy > 7 && !i.a) p.vy -= GRAV * 0.5 * dt;
  var oy = p.y; p.vy = Math.max(-18, p.vy - GRAV * dt); p.y += p.vy * dt; p.ground = false;
  if (p.vy <= 0) surfaces().forEach(function (s) {
    if (p.x >= s.x0 - 0.45 && p.x <= s.x1 + 0.45 && oy >= s.y - 0.3 && p.y <= s.y) { p.y = s.y; p.vy = 0; p.ground = true; }
  });
  if (p.ground && L.ground.some(function (g) { return g.y === p.y && p.x > g.x0 + 1.2 && p.x < g.x1 - 1.2; })) p.safeSpot = {x: p.x, y: p.y};
  if (p.y < -5) { p.y = -5; bubble(p); }
  p.moving = x !== 0;
}
function questUpdate(dt) {
  players.forEach(function (p, idx) {
    p.safe -= dt; p.cool -= dt;
    if (p.bubble) float(p, dt); else { walk(p, dt); if (inputs[p.id] && inputs[p.id].b) cast(p); }
    var lead = players[1 - idx];
    if (lead && !p.bubble && !lead.bubble && lead.x - p.x > 17 && lead.ground) bubble(p);
    L.flakes.forEach(function (f) { if (!f.got && !p.bubble && Math.abs(f.x - p.x) < 1 && f.y > p.y - 0.4 && f.y < p.y + 2.8) { f.got = true; p.flakes++; scene.remove(f.m); burst(f.x, f.y, 0, null, 4); tone([12, 16, 19, 24][p.flakes % 4], 0, 0.18, 'sine', 0.13); if (p.flakes % 10 === 0) party(p.flakes, HEROES[p.who].name + ', ' + p.flakes + ' snowflakes!'); } });
  });
  foes = foes.filter(function (f) {
    if (f.dead) { if (t - f.dead > 0.45) { shatter(f); return false; } return true; }
    var near = null, best = 1e9; alive().forEach(function (p) { var d = Math.abs(p.x - f.x); if (d < best) { best = d; near = p; } });
    f.g.visible = best < 40; if (!f.g.visible) return true;
    if (near && best < 11 && Math.abs(near.y - f.y) < 4) f.dir = near.x > f.x ? 1 : -1;
    else if (Math.abs(f.x - f.home) > 3) f.dir = f.x > f.home ? -1 : 1;
    if (!(f.kind === 'golem' && best < 8) && t - f.hit > 0.3) f.x = clamp(f.x + f.dir * f.sp * dt, f.x0, f.x1);
    f.g.position.set(f.x, f.y, 0); f.g.rotation.y = f.dir * 1.1; moveFoe(f);
    if (f.kind === 'golem') { f.cool -= dt; if (f.cool <= 0 && near && best < 15 && best > 3) { var T2 = 1.25; enemyShot(f.x, f.y + 3.6, (near.x - f.x) / T2, (near.y + 1 - f.y - 3.6 + 9 * T2 * T2) / T2, 18, 0.5, 'rock'); f.cool = 3.2; f.throwAt = t; tone(-12, 0, 0.25, 'square', 0.1, 0.5); } }
    alive().forEach(function (p) {
      if (f.dead || Math.abs(p.x - f.x) > f.r + 0.3 || p.y > f.y + f.h || p.y + 2.2 < f.y) return;
      if (p.vy < -2 && p.y > f.y + f.h * 0.55) { p.vy = 12; damage(f, 3); } else hurt(p, f.x);
    });
    return true;
  });
  if (boss) bossUpdate(dt);
  shots = shots.filter(function (s) {
    s.life -= dt;
    if (!s.foe) {  // a little help aiming: shards lean toward a monster just above or below
      var aim = null, best = 9;
      (boss && boss.awake && !boss.dead ? foes.concat([boss]) : foes).forEach(function (f) { var d = (f.x - s.x) * Math.sign(s.vx); if (!f.dead && d > 0 && d < best && Math.abs(f.y + 1.2 - s.y) < 3) { best = d; aim = f; } });
      if (aim) s.vy = clamp((aim.y + Math.min(aim.h * 0.5, 2) - s.y) * 8, -9, 9);
    }
    if (s.grav) s.vy -= s.grav * dt;
    s.x += s.vx * dt; s.y += s.vy * dt; s.m.position.set(s.x, s.y, 0);
    if (s.foe) { if (!s.wave) s.m.rotation.x += dt * 7; alive().forEach(function (p) { if (s.life > 0 && Math.abs(p.x - s.x) < s.r + 0.35 && s.y > p.y - s.r && s.y < p.y + 2.3 + s.r) { hurt(p, s.x); s.life = 0; } }); if (s.y < -6) s.life = 0; }
    else {
      s.m.rotation.x += dt * 12;
      foes.forEach(function (f) { if (s.life > 0 && !f.dead && Math.abs(f.x - s.x) < f.r + 0.3 && s.y > f.y - 0.3 && s.y < f.y + f.h + 0.3) { s.life = 0; damage(f, 1); burst(s.x, s.y, 0, null, 4); } });
      if (s.life > 0 && boss && boss.awake && !boss.dead && Math.abs(boss.x - s.x) < boss.r && s.y > boss.y && s.y < boss.y + boss.h) { s.life = 0; hitBoss(1); burst(s.x, s.y, 0.5, null, 5); }
    }
    if (s.life > 0) return true; scene.remove(s.m); return false;
  });
  // the gate, or the freed snowman
  if (level < 5 && players.some(function (p) { return !p.bubble && p.x > L.end - 0.8; })) {
    screen = 'done'; screenAt = t; saved.unlocked = Math.max(saved.unlocked, level + 2); keep(); jingle([0, 4, 7, 12, 7, 12, 16, 19]); cheer('Hooray!', 'Hooray! ' + th.name + ' is safe!');
  }
  if (boss && boss.dead && t - boss.dead > 3) { screen = 'ending'; screenAt = t; saved.unlocked = 6; keep(); startRescue(); }
}
// ---------- the rescue: Olive hops out, Elsie hugs him, and a heart closes over them ----------
var rescue = null;
function startRescue() {
  var x = L.end + 9, queen = null, friends = [];
  players.forEach(function (p) { p.bubble = null; p.safe = 0; if (p.who === 0) queen = p.m; else friends.push(p.m); });
  if (!queen) { queen = buildQueen(); scene.add(queen); queen.position.set(x - 5, L.endY, 0); }
  rescue = {x: x, queen: queen, friends: friends, from: Math.min(queen.position.x, x - 1), ffrom: friends.map(function (m) { return Math.min(m.position.x, x - 2.4); }), olive: olive.position.x, cam: {x: camera.position.x, y: camera.position.y, z: camera.position.z}, cue: 0};
  banner = null; jingle([0, 4, 7, 12, 16]); say('Olive! You are free!');
}
function smooth(v) { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); }
function rescueDraw() {
  var r = rescue, e = t - screenAt, walk = smooth(e / 2.2), hug = smooth((e - 2.2) / 0.6), q = r.queen, y = L.endY;
  if (e > 2.4 && r.cue < 1) { r.cue = 1; jingle([12, 16, 19, 24]); say('Warm hugs!'); }
  if (e > 8.4 && r.cue < 2) { r.cue = 2; jingle([0, 4, 7, 12, 16, 19, 24, 19, 24]); say('You did it! You saved Olive! Hooray, Queen Elsie!'); }
  q.visible = true; q.position.set(r.from + (r.x - 0.45 - r.from) * walk, y, 0); q.rotation.y = 1.1;
  pose(q, {run: walk < 1, seed: 0});
  var u = q.userData;
  if (hug) {
    u.torso.rotation.x = 0.34 * hug; u.head.rotation.z = 0.22 * hug;
    u.arms.forEach(function (a, i) { var in_ = i ? 1 : -1; a.up.rotation.set(-1.0 * hug, 0, in_ * 0.2 * hug + (i ? -0.22 : 0.22) * (1 - hug)); a.low.rotation.set(-0.35 * hug, 0, in_ * 0.6 * hug); });
  } else { u.torso.rotation.x = 0; u.head.rotation.z = 0; }
  olive.position.set(r.olive + (r.x + 0.5 - r.olive) * walk, y + (walk < 1 ? Math.abs(Math.sin(e * 9)) * 0.6 : 0), 0);
  olive.rotation.y = -0.75; olive.userData.head.rotation.z = walk < 1 ? Math.sin(e * 9) * 0.2 : -0.24 * hug + Math.sin(t * 3) * 0.04;
  r.friends.forEach(function (m, i) { m.visible = true; m.position.set(r.ffrom[i] + (r.x - 2.6 - r.ffrom[i]) * walk, y, -0.6); m.rotation.y = 0.9; pose(m, {run: walk < 1, wave: walk === 1, seed: 1}); });
  players.forEach(function (p) { p.mark.visible = false; });
  var k = smooth(e / 2.6);
  camera.position.set(r.cam.x + (r.x - r.cam.x) * k, r.cam.y + (y + 2.1 - r.cam.y) * k, r.cam.z + (9 - r.cam.z) * k);
  camera.lookAt(camera.position.x, camera.position.y - 0.4, 0);
  var unit = H / (0.689 * camera.position.z);
  layers(th.id, {x: camera.position.x * unit, rise: Math.max(0, camera.position.y - 3.4) * unit * 0.8});
  moveBackdrop(back3d, camera.position.x, camera.position.y, 0, t, 0.016);
}
function heartPath(x, y, s) {
  c.moveTo(x, y + s * 0.9);
  c.bezierCurveTo(x - s * 0.5, y + s * 0.5, x - s * 1.15, y + s * 0.1, x - s * 1.15, y - s * 0.35);
  c.bezierCurveTo(x - s * 1.15, y - s * 0.95, x - s * 0.3, y - s * 1.05, x, y - s * 0.45);
  c.bezierCurveTo(x + s * 0.3, y - s * 1.05, x + s * 1.15, y - s * 0.95, x + s * 1.15, y - s * 0.35);
  c.bezierCurveTo(x + s * 1.15, y + s * 0.1, x + s * 0.5, y + s * 0.5, x, y + s * 0.9);
  c.closePath();
}
function heart(x, y, s, color, a) { c.save(); c.globalAlpha = a; c.fillStyle = color; c.beginPath(); heartPath(x, y, s); c.fill(); c.restore(); }
function rescueOverlay() {
  var e = t - screenAt, v = new T.Vector3(rescue.x, L.endY + 1.6, 0).project(camera), x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H;
  if (e > 2.5) for (var i = 0; i < 14; i++) { var age = (e - 2.5 - i * 0.28) % 3.9; if (e - 2.5 > i * 0.28) heart(x + Math.sin(i * 2.4) * 190 + Math.sin(age * 3 + i) * 16, y - 60 - age * 95, 13 + i % 4 * 5, i % 2 ? '#ff5f8f' : '#ff9ab8', clamp(1 - age / 3.9, 0, 1)); }
  if (e < 5.2) return;
  // the iris: closes to a heart round the hug, holds a beat, then shuts
  var s = e < 6.6 ? 1500 - (1500 - 250) * smooth((e - 5.2) / 1.4) : e < 7.6 ? 250 : 250 * (1 - smooth((e - 7.6) / 0.8));
  c.save(); c.fillStyle = '#3a0620'; c.beginPath(); c.rect(0, 0, W, H); if (s > 1) heartPath(x, y, s); c.fill('evenodd');
  if (s > 1) { c.strokeStyle = '#ff5f8f'; c.lineWidth = 10; c.beginPath(); heartPath(x, y, s); c.stroke(); }
  c.restore();
  if (e < 8.4) return;
  var grow = smooth((e - 8.4) / 0.5);
  heart(W / 2, 280, (170 + Math.sin(t * 4) * 7) * grow, '#ff5f8f', 1);
  text('You saved Olive!', W / 2, 540, 72, '#ffe27a'); text('The End', W / 2, 622, 40, '#ffd0dc');
  if (e > 9.4) text('A: home', W / 2, 690, 24, '#ffd0dc');
}
function damage(f, n) { f.hp -= n; f.hit = t; tone(-2, 0, 0.1, 'square', 0.08, 0.5); if (f.hp <= 0 && !f.dead) freezeFoe(f); }
function hitBoss(n) {
  var was = boss.hp; boss.hp -= n; boss.hit = t;
  if (was > boss.max * 0.66 && boss.hp <= boss.max * 0.66) say('He is starting to shiver! Keep going!');
  if (was > boss.max * 0.33 && boss.hp <= boss.max * 0.33) say('Almost frozen! Olive believes in you!'); tone(-7, 0, 0.12, 'square', 0.09, 0.5);
  if (boss.hp <= 0 && !boss.dead) {
    boss.dead = t; shots.forEach(function (s) { if (s.foe) s.life = 0; }); foes.forEach(function (f) { if (!f.dead) freezeFoe(f); });
    boss.ice = add(scene, new T.IcosahedronGeometry(1, 1), new T.MeshLambertMaterial({color: '#bff4ff', transparent: true, opacity: 0.6, emissive: '#1a5a7a', flatShading: true}), boss.x, boss.y + 3, 0, 3, 3.8, 2.4);
    cheer('FROZEN!', 'The demon is frozen solid!'); jingle([24, 28, 31, 36]);
  }
}
function bossUpdate(dt) {
  var b = boss, u = b.g.userData;
  b.g.position.set(b.x, b.y, -0.2); b.g.rotation.y = -1.05;
  if (b.dead) {
    var k = t - b.dead;
    if (k > 1.6 && !b.gone) { b.gone = true; scene.remove(b.g); scene.remove(b.ice); scene.remove(cage); for (var i = 0; i < 6; i++) burst(b.x + Math.random() * 3 - 1.5, b.y + 1 + Math.random() * 5, 0, null, 20); burst(L.end + 12, b.y + 1.5, 0, '#ffd23a', 20); jingle([12, 19, 24]); }
    return;
  }
  var near = alive()[0];
  if (!b.awake && players.some(function (p) { return p.x > L.arena + 2; })) { b.awake = true; cheer('THE FIRE KING!', 'Here comes the fire demon! Freeze him!'); tone(-24, 0, 1.2, 'sawtooth', 0.2, 0.5); players.forEach(function (p) { if (p.x < L.arena) bubble(p); }); }
  var w = Math.sin(t * 2.4);
  u.legs[0].rotation.x = w * 0.15; u.legs[1].rotation.x = -w * 0.15; u.arms[0].rotation.x = -0.5 + w * 0.5; u.arms[1].rotation.x = b.castAt && t - b.castAt < 0.6 ? -2.6 : -0.5 - w * 0.5;
  u.wingL.rotation.y = w * 0.45; u.wingR.rotation.y = -w * 0.45; u.core.scale.setScalar(0.18 + Math.abs(Math.sin(t * 7)) * 0.07);
  var s = t - b.hit < 0.1 ? 1.06 : 1; u.body.scale.setScalar(s);
  if (!b.awake || !near) return;
  b.cool -= dt;
  if (b.cool <= 0) {
    var who = alive()[b.turn % alive().length], kind = b.turn % 3; b.castAt = t; b.cool = b.hp < b.max * 0.4 ? 2.1 : 2.7;
    if (kind === 0) for (var i = -1; i <= 1; i++) { var dx = who.x - b.x, dy = who.y + 1.2 - (b.y + 4.5) + i * 2.4, l = Math.hypot(dx, dy); enemyShot(b.x - 1.5, b.y + 4.5, dx / l * 7, dy / l * 7, 0, 0.45, 'fire'); }
    else if (kind === 1) { enemyShot(b.x - 2, b.y + 0.5, -8, 0, 0, 0.55, 'wave'); cheer('Jump!'); }
    else if (foes.length < 2) { var f = makeFoe('skeleton'); f.x = f.home = b.x - 3; f.y = b.y; f.x0 = L.arena + 1; f.x1 = b.x - 2; f.dir = -1; scene.add(f.g); foes.push(f); burst(f.x, f.y + 1, 0, '#ff7a14', 10); }
    else for (var m = 0; m < 3; m++) enemyShot(who.x - 2.5 + m * 2.5, b.y + 11 + m, 0, -5, 0, 0.45, 'fire');
    b.turn++; tone(-9, 0, 0.35, 'sawtooth', 0.12, 2);
  }
}
function questDraw3d(dt) {
  players.forEach(function (p) {
    var m = p.m;
    m.position.set(p.x, p.y, 0);
    var want = p.face * 1.15; m.rotation.y += (want - m.rotation.y) * Math.min(1, dt * 16);
    pose(m, {run: p.moving, air: !p.ground && !p.bubble, cast: t - p.castAt < 0.22, seed: p.who});
    m.visible = !!p.bubble || p.safe <= 0 || (t * 14 | 0) % 2 === 0;
    p.mark.visible = p.ground && !p.bubble; p.mark.position.set(p.x, p.y + 0.04, 0);
  });
  L.flakes.forEach(function (f) { if (!f.got) { f.m.rotation.y = t * 3 + f.x; f.m.position.y = f.y + Math.sin(t * 3 + f.x) * 0.12; } });
  if (olive && boss) { olive.position.y = boss.gone ? L.endY + Math.abs(Math.sin(t * 7)) * 0.5 : L.endY; olive.userData.head.rotation.z = Math.sin(t * (boss.gone ? 7 : 2)) * 0.2; }
  var n = players.length || 1, mx = 0, my = 0, far = 0;
  players.forEach(function (p) { mx += p.x / n; my += Math.max(-1, p.bubble ? p.bubble.to.y : p.y) / n; });
  if (n > 1) far = clamp((Math.abs(players[0].x - players[1].x) - 8) / 10, 0, 1);
  var fight = boss && boss.awake, tx = fight ? L.arena + 13 : mx + 3.2, d = fight ? 27 : 18.5 + far * 7;
  var k = Math.min(1, dt * 4);
  camera.position.x += (tx - camera.position.x) * k; camera.position.y += (my + (fight ? 5.4 : 3.4) - camera.position.y) * k; camera.position.z += (d - camera.position.z) * k;
  camera.lookAt(camera.position.x, camera.position.y - 0.4, 0);
  var unit = H / (0.689 * camera.position.z);
  layers(th.id, {x: camera.position.x * unit, rise: Math.max(0, camera.position.y - 3.4) * unit * 0.8});
  moveBackdrop(back3d, camera.position.x, camera.position.y, 0, t, dt);
}

// ---------- the reindeer run: four lanes, faster and faster ----------
var LANES = [-3.3, -1.1, 1.1, 3.3], LAND = 280;
function startRun() {
  screen = 'run'; screenAt = t; paused = false; boss = null; blast = null;
  run = {z: 0, lane: 1, x: LANES[1], y: 0, vy: 0, hearts: 3, safe: 0, carrots: 0, apples: 0, mile: 100, theme: 0, speed: 12, nextRow: 26, nextDeco: 0, items: [], tiles: [], decos: [], cool: 0, over: 0, jumps: 0, seed: rng(Date.now() % 100000 + 1)};
  landScene(0); jingle([0, 7, 12, 16]); cheer('Go Juniper!', 'Giddy up! Left and right to steer, A to jump!');
}
function landScene(n) {
  PICS = {}; Paint.land(THEMES[n % 6].id); run.theme = n; newScene(THEMES[n % 6]); run.items = []; run.tiles = []; run.decos = []; shots = []; fadeAt = t;
  scene.fog = new T.Fog(th.fog, 40, 96);
  var deer = buildDeer(), rider = buildRider();
  run.g = group(scene); run.g.add(deer); run.g.add(rider); deer.rotation.y = rider.rotation.y = Math.PI; run.g.scale.setScalar(0.9);
  rider.position.set(0, 0.75, 0.15); run.deer = deer; run.rider = rider;
  run.mark = add(scene, new T.CircleGeometry(0.9, 16), glow('#000000', 0.35), 0, 0.03, 0, 1); run.mark.rotation.x = -Math.PI / 2;
  var road = tmat(surfTex(th.top), {color: '#a4a8bc'}); road.map.wrapS = road.map.wrapT = T.RepeatWrapping;
  var verge = tmat(surfTex(th.id === 'forest' ? 'leaf' : th.side), {color: th.id === 'forest' ? '#6a4a5a' : '#9a9ab8'});
  run.makeTile = function (z) {
    var g = group(scene, 0, 0, z);
    var top = add(g, new T.PlaneGeometry(9.2, 12), road, 0, 0, 0, 1); top.rotation.x = -Math.PI / 2;
    var uv = top.geometry.attributes.uv; for (var i = 0; i < uv.count; i++) { uv.setX(i, uv.getX(i) * 3); uv.setY(i, uv.getY(i) * 4); }
    [-2.2, 0, 2.2].forEach(function (x) { for (var k = -4.5; k < 6; k += 3) add(g, BOX, glow(th.id === 'castle' ? '#ffd65a' : th.id === 'fire' ? '#ff8a2a' : '#7fd8ff', 0.75), x, 0.02, k, 0.09, 0.02, 1.4); });
    [-1, 1].forEach(function (d) { add(g, BOX, verge, d * 4.9, -0.15, 0, 0.6, 0.7, 12); var side = add(g, new T.PlaneGeometry(th.id === 'castle' ? 3 : 36, 12), verge, d * (th.id === 'castle' ? 6.6 : 23), -0.5, 0, 1); side.rotation.x = -Math.PI / 2; });
    if (th.id === 'castle') [-1, 1].forEach(function (d) { add(g, new T.PlaneGeometry(12, 9), cutout('wall', Paint.wall), d * 7.2, 4.2, 0, 1).rotation.y = -d * Math.PI / 2; });
    return g;
  };
  for (var z = 2; z > -100; z -= 12) run.tiles.push(run.makeTile(run.z + z));
  for (var dz = -6; dz > -96; dz -= 8) decorate(run.z + dz);
  run.nextRow = Math.max(run.nextRow, -run.z + 28);
  gather();
}
function decorate(z) {
  [-1, 1].forEach(function (d) {
    var n = run.seed() * 3 | 0, castle = th.id === 'castle', village = th.id === 'village';
    var w = village ? 5 : castle ? 3 : 3.6 + run.seed() * 1.4, h = w * 2;
    var p = add(scene, new T.PlaneGeometry(w, h), cutout(th.id + n, function () { return Paint.sprite(th.id, n); }), d * (castle ? 5.9 : village ? 8 : 6.6 + run.seed() * 3), h / 2 - (castle ? 0.2 : 0.1), z - run.seed() * 3, 1);
    run.decos.push(p);
  });
}
// snacks for Juniper
function snack(kind, x, y, z) {
  var g = group(scene, x, y, z);
  if (kind === 'carrot') { var c = add(g, CONE, '#ff8a1a', 0, -0.05, 0, 0.24, 0.85, 0.24); c.rotation.x = Math.PI; [-0.35, 0, 0.35].forEach(function (a) { add(g, CONE, '#3fbf4a', a * 0.35, 0.55, 0, 0.09, 0.42, 0.09).rotation.z = -a; }); }
  else { add(g, BALL, '#e01c2c', 0, 0, 0, 0.34, 0.32, 0.34); add(g, LOW, glow('#ffb0b0'), -0.12, 0.1, 0.28, 0.07); add(g, CYL, '#4a2a16', 0, 0.38, 0, 0.035, 0.2, 0.035); add(g, LOW, '#3fbf4a', 0.15, 0.41, 0, 0.16, 0.05, 0.09).rotation.z = 0.4; }
  add(g, BALL, glow(kind === 'carrot' ? '#ffd27a' : '#ff9a9a', 0.18), 0, 0.05, 0, 0.6);
  run.items.push({type: 'snack', kind: kind, x: x, h: y, z: z, g: g});
}
// a great big flashing number
function party(n, words) { blast = {n: n, at: t}; say(words); jingle([12, 16, 19, 24, 28, 31]); }
function lowThing(kind, x, z) {
  var g = group(scene, x, 0, z);
  if (kind === 'rock') { var m = tmat(surfTex('stone')); add(g, new T.IcosahedronGeometry(1, 0), m, 0, 0.4, 0, 0.9, 0.7, 0.7).rotation.y = z; add(g, new T.IcosahedronGeometry(1, 0), m, 0.4, 0.2, 0.3, 0.5, 0.4, 0.4); }
  else if (kind === 'log') { var w = tmat(surfTex('mahog')); add(g, CYL, w, 0, 0.45, 0, 0.45, 2, 0.45).rotation.z = Math.PI / 2; [-1, 1].forEach(function (d) { add(g, CYL, '#d8a868', d * 1.01, 0.45, 0, 0.36, 0.04, 0.36).rotation.z = Math.PI / 2; }); }
  else for (var i = -2; i <= 2; i++) add(g, new T.ConeGeometry(1, 1, 5), new T.MeshLambertMaterial({color: th.id === 'fire' ? '#ff7a2a' : '#bff4ff', flatShading: true, emissive: th.id === 'fire' ? '#8a2a00' : '#1a5a7a'}), i * 0.4, 0.5 + (i % 2 ? 0 : 0.2), 0, 0.24, 1 + (i % 2 ? 0 : 0.4), 0.24);
  return g;
}
// a row of trouble. At least one lane can always be ridden straight through.
function addRow() {
  var r = run.seed, dist = run.nextRow, hard = Math.min(1, dist / 1600), z = -dist;
  var order = [0, 1, 2, 3].sort(function () { return r() - 0.5; }), blocked = 1 + (r() < 0.35 + hard * 0.6 ? 1 : 0) + (r() < hard * 0.7 ? 1 : 0);
  if (dist > 40 && r() < 0.06 + hard * 0.12) {  // a crack right across the road: jump it
    var gap = group(scene, 0, 0.03, z); add(gap, new T.PlaneGeometry(9.2, 2.6), new T.MeshBasicMaterial({color: th.id === 'fire' ? '#ff5a10' : '#04061a'}), 0, 0, 0, 1).rotation.x = -Math.PI / 2;
    [-1.35, 1.35].forEach(function (e) { add(gap, BOX, glow(th.id === 'fire' ? '#ffd23a' : '#8ff0ff'), 0, 0.02, e, 9.2, 0.06, 0.16); });
    run.items.push({type: 'crack', z: z, g: gap});
  } else for (var i = 0; i < blocked; i++) {
    var lane = order[i];
    if (r() < 0.38) { var kinds = th.foes, f = makeFoe(kinds[r() * kinds.length | 0]); f.type = 'foe'; f.lane = lane; f.x = LANES[lane]; f.y = 0; f.z = z; if (f.kind === 'golem') { f.g.scale.setScalar(0.72); f.h = 2.5; f.r = 0.95; f.hp = 3; } scene.add(f.g); f.g.position.set(f.x, 0, z); run.items.push(f); }
    else run.items.push({type: 'low', lane: lane, z: z, g: lowThing(['rock', 'log', 'spikes'][r() * 3 | 0], LANES[lane], z)});
  }
  var free = order[3], food = r() < 0.5 ? 'carrot' : 'apple';
  for (var k = 0; k < 3; k++) snack(food, LANES[free], 1.1, z - 2.4 + k * 2.4);
  // and a treat up high for a brave jumper
  var low = run.items.filter(function (o) { return o.type === 'low' && o.z === z; })[0];
  if (low && r() < 0.7) snack(food === 'carrot' ? 'apple' : 'carrot', LANES[low.lane], 3, z);
  run.nextRow += Math.max(10.5, run.speed * (0.95 - hard * 0.25)) + r() * 4;
}
function steer(d) { if (run.over) return; var l = clamp(run.lane + d, 0, 3); if (l !== run.lane) { run.lane = l; tone(d > 0 ? 9 : 7, 0, 0.09, 'triangle', 0.08); } }
function hop() { if (!run.over && run.jumps < 2) { run.vy = 11.5; run.jumps++; tone(5 + run.jumps * 3, 0, 0.2, 'triangle', 0.11, 2); } }
function snowball() {
  if (run.over || run.cool > 0) return; run.cool = 0.4;
  var m = add(scene, new T.IcosahedronGeometry(1, 1), glow('#ffffff'), run.x, run.y + 1.9, run.z - 1.4, 0.3); add(m, BALL, glow('#9fefff', 0.25), 0, 0, 0, 1.7);
  shots.push({m: m, lane: run.lane, z: run.z - 1.4, y: run.y + 1.9, life: 1.1}); tone(19, 0, 0.12, 'sine', 0.1, 1.6);
}
function bonk() {
  if (run.safe > 0) return;
  run.hearts--; run.safe = 1.7; tone(0, 0, 0.4, 'triangle', 0.2, 0.4); burst(run.x, 1.5, run.z, null, 12);
  if (run.hearts <= 0) {
    run.over = t; run.score = Math.floor(-run.z) + (run.carrots + run.apples) * 5; run.record = run.score > saved.best; if (run.record) { saved.best = run.score; keep(); }
    jingle([12, 9, 5, 0]); say('Wipe out! You rode ' + Math.floor(-run.z) + ' meters and fed Juniper ' + (run.carrots + run.apples) + ' snacks!' + (run.record ? ' A new record! Amazing!' : ' Want to ride again?'));
  } else say(['Whoa!', 'Oopsie!', 'Careful!'][Math.random() * 3 | 0]);
}
function runUpdate(dt) {
  if (run.over) { run.speed *= Math.max(0, 1 - dt * 2.5); if (t - run.over > 1.8) { screen = 'over'; screenAt = t; } }
  else run.speed = Math.min(34, 12 - run.z * 0.011);
  var oz = run.z; run.z -= run.speed * dt; run.safe -= dt; run.cool -= dt;
  run.x += (LANES[run.lane] - run.x) * Math.min(1, dt * 13);
  run.vy -= 30 * dt; run.y += run.vy * dt; if (run.y <= 0) { run.y = 0; run.vy = 0; run.jumps = 0; }
  if (inputs[run.pad] && inputs[run.pad].b) snowball();
  if (-run.z >= run.mile && !run.over) {
    party(run.mile, run.mile + ' meters! ' + ['Amazing!', 'Wow!', 'You are flying!', 'Unstoppable!', 'Go Juniper go!'][(run.mile / 100 - 1) % 5]); run.mile += 100;
  }
  var land = Math.floor(-run.z / LAND);
  if (land !== run.theme && !run.over) { run.nextRow = -run.z + 30; landScene(land); cheer(th.name, th.say); jingle([7, 12, 16, 19]); return; }
  while (run.nextRow < -run.z + 88) addRow();
  run.tiles.forEach(function (g) { if (g.position.z > run.z + 16) g.position.z -= run.tiles.length * 12; });
  run.decos = run.decos.filter(function (d) { if (d.position.z < run.z + 10) return true; scene.remove(d); return false; });
  if (-run.z + 90 > run.nextDeco) { run.nextDeco = -run.z + 98; decorate(-run.nextDeco); gather(); }
  run.items = run.items.filter(function (o) {
    if (o.dead) { if (t - o.dead > 0.3) { shatter(o); return false; } return true; }
    if (o.type === 'foe') { o.g.position.z = o.z; moveFoe(o); }
    if (o.type === 'snack') {
      o.g.rotation.y = t * 4; o.g.position.y = o.h + Math.sin(t * 5 + o.z) * 0.1;
      if (!run.over && Math.abs(o.x - run.x) < 1 && o.z <= oz + 0.8 && o.z > run.z - 0.8 && Math.abs(o.h - (run.y + 1.2)) < 1.4) {
        if (o.kind === 'carrot') run.carrots++; else run.apples++;
        var total = run.carrots + run.apples;
        tone([12, 16, 19, 24][total % 4], 0, 0.15, 'sine', 0.13); burst(run.x, o.h, o.z, o.kind === 'carrot' ? '#ffb02a' : '#ff5a5a', 5); scene.remove(o.g);
        if (total % 25 === 0) party(total, total + ' snacks! Juniper is so happy!');
        else if (total % 7 === 1) talk(o.kind === 'carrot' ? ['Yummy carrot!', 'Crunch crunch!', 'Juniper loves carrots!'][Math.random() * 3 | 0] : ['Juicy apple!', 'Apple time!', 'So sweet!'][Math.random() * 3 | 0]);
        return false;
      }
    }
    else if (!run.over) {
      if (o.kind === 'golem' && !o.warned && run.z - o.z < 30) { o.warned = true; talk('A stone giant! Look out!'); }
      var here = o.type === 'crack' || Math.abs(LANES[o.lane] - run.x) < 1.1, depth = o.type === 'crack' ? 1 : 0.9;
      var clear = o.type === 'crack' ? 0.15 : o.type === 'low' ? 0.8 : o.h * 0.75;
      if (here && Math.abs(o.z - run.z) < depth && run.y < clear) { o.hit2 = true; bonk(); }
      if (here && !o.hit2 && !o.passed && o.z > run.z + depth && run.y > 0.3) { o.passed = true; talk(['Great jump!', 'Wheee!', 'Super leap!', 'Wow, Bjorn!'][Math.random() * 4 | 0]); }
    }
    if (o.z > run.z + 9) { scene.remove(o.g); return false; }
    return true;
  });
  shots = shots.filter(function (s) {
    var old = s.z; s.z -= (run.speed + 30) * dt; s.life -= dt; s.m.position.z = s.z;
    run.items.forEach(function (o) { if (s.life > 0 && o.type === 'foe' && !o.dead && o.lane === s.lane && o.z <= old + 0.5 && o.z >= s.z - 0.5) { s.life = 0; o.hp -= o.kind === 'golem' ? 1 : 2; o.hit = t; if (o.hp <= 0) freezeFoe(o); burst(o.x, 1.4, o.z, null, 5); } });
    if (s.life > 0) return true; scene.remove(s.m); return false;
  });
}
function runDraw3d(dt) {
  var deer = run.deer.userData, air = run.y > 0.05, gal = t * (10 + run.speed * 0.25);
  run.g.position.set(run.x, run.y, run.z);
  var lean = (LANES[run.lane] - run.x) * 0.18;
  run.g.rotation.set(run.over ? 0 : -run.vy * 0.018, -lean * 0.4, -lean);
  run.g.visible = run.safe <= 0 || !!run.over || (t * 14 | 0) % 2 === 0;
  deer.legs.forEach(function (l, i) { var front = i < 2, ph = gal + (front ? 0 : 2.4) + (i % 2) * 0.5; l.thigh.rotation.x = air ? (front ? -1.0 : 0.9) : Math.sin(ph) * 0.8; l.shin.rotation.x = air ? (front ? 1.5 : -0.3) : Math.max(0, Math.cos(ph)) * 1.1 * (front ? 1 : -0.6); });
  deer.body.position.y = air ? 0 : Math.abs(Math.sin(gal)) * 0.18; deer.neck.rotation.x = Math.sin(gal + 1) * 0.08;
  var u = run.rider.userData;
  pose(run.rider, {}); run.rider.position.y = 0.72 + deer.body.position.y * 1.2;
  u.torso.rotation.x = 0.28; u.legs.forEach(function (l, i) { l.thigh.rotation.set(-1.35, 0, (i ? -1 : 1) * -0.55); l.shin.rotation.x = 1.4; });
  u.arms.forEach(function (a) { a.up.rotation.x = -0.8; a.low.rotation.x = -0.5; });
  if (run.over) { var k = Math.min(1.4, t - run.over); run.rider.position.set(k * 1.6, 0.72 + Math.sin(k * 2.2) * 2 - k * 0.5, 0.15 - k); run.rider.rotation.set(k * 4, Math.PI, k * 3); run.g.rotation.z = Math.min(1, k) * 0.5; }
  run.mark.position.set(run.x, 0.04, run.z);
  camera.position.set(run.x * 0.5, 5.6 + run.y * 0.25, run.z + 13); camera.lookAt(run.x * 0.6, 2.8 + run.y * 0.2, run.z - 14);
  var base = {castle: 0.66, village: 0.66, peaks: 0.8, cave: 0.62, forest: 0.76, fire: 0.75}[th.id];
  layers(th.id, {scale: 0.72, x: run.x * 60, y: 252 - base * H * 0.72, fill: th.fog, water: false});
  moveBackdrop(back3d, camera.position.x, 5.2, camera.position.z - 12, t, dt);
}

// ---------- the title stage ----------
function showStage() {
  PICS = {}; Paint.land('cave'); newScene(THEMES[3]);
  var face = pic(Paint.ledge('cave', 244)); face.wrapS = T.MirroredRepeatWrapping; face.repeat.set(5, 1);
  add(scene, new T.PlaneGeometry(30, 3), new T.MeshBasicMaterial({map: face, transparent: true}), 0, -1.35, 2.9, 1);
  var queen = buildQueen(), sis = buildSister(), ol = buildOlive(), deer = buildDeer(), rider = buildRider();
  queen.position.set(-5.2, 0, 2); queen.scale.setScalar(1.55); queen.rotation.y = 0.35;
  sis.position.set(-2.9, 0, 0.4); sis.scale.setScalar(1.35); sis.rotation.y = 0.2;
  ol.position.set(5.4, 0, 2.4); ol.scale.setScalar(0.95); ol.rotation.y = -0.4;
  deer.position.set(3.4, 0, -0.8); deer.rotation.y = -0.55; rider.position.set(2.2, 0, 1); rider.scale.setScalar(1.3); rider.rotation.y = -0.2;
  [queen, sis, ol, deer, rider].forEach(function (m) { scene.add(m); });
  queen.position.x += 0.3; showActors = [queen, sis, rider, ol, deer]; gather();
}
function showDraw3d(dt) {
  layers('cave', {x: Math.sin(t * 0.25) * 120});
  bx.fillStyle = 'rgba(1,5,26,0.5)'; bx.fillRect(0, 0, W, H);
  pose(showActors[0], {seed: 0}); pose(showActors[1], {seed: 2, wave: true}); pose(showActors[2], {seed: 4});
  showActors[0].userData.arms[1].up.rotation.set(-0.9, 0, -0.5); showActors[0].userData.arms[1].low.rotation.x = -0.7;
  showActors[3].userData.head.rotation.z = Math.sin(t * 2.5) * 0.18; showActors[3].position.y = Math.abs(Math.sin(t * 3)) * 0.12;
  showActors[4].userData.neck.rotation.x = Math.sin(t * 1.3) * 0.08;
  if (Math.random() < dt * 14) burst(-3.9 + Math.random() * 0.4, 2.9 + Math.random() * 0.4, 2.6, null, 1);
  camera.position.set(Math.sin(t * 0.25) * 0.7, 3.3, 14.5); camera.lookAt(0, 2.35, 0);
  moveBackdrop(back3d, camera.position.x, 4.5, 0, t, dt);
}
function home() { screen = 'title'; screenAt = fadeAt = t; paused = false; boss = null; showStage(); }

// ---------- buttons ----------
function press(id, k) {
  audio0(); unlockMusic();
  if (paused) {
    if (k === 'up' || k === 'down') { row = 1 - row; tone(9, 0, 0.1); }
    else if (k === 'a') { paused = false; if (row) home(); } else if (k === 'start') paused = false;
    return;
  }
  var ok = k === 'a' || k === 'start';
  if (screen === 'title') {
    if (k === 'left' || k === 'right') { mode = 1 - mode; tone(9, 0, 0.1); say(mode ? 'Reindeer run' : 'Queen Elsie'); }
    else if (ok) { if (mode) { startRun(); run.pad = id; } else { screen = 'pick'; screenAt = t; players = []; join(id); pick = saved.unlocked - 1; } }
    return;
  }
  var p = playerOf(id);
  if (screen === 'pick') {
    if (!p) { if (ok) join(id); return; }
    if (k === 'left' || k === 'right') { pick = clamp(pick + (k === 'left' ? -1 : 1), 0, saved.unlocked - 1); tone(9, 0, 0.1); say(THEMES[pick].name); }
    else if (k === 'up' || k === 'down') { if (players.length === 1) { p.who = 1 - p.who; say(HEROES[p.who].name); } }
    else if (ok) startLevel(pick); else if (k === 'b') home();
    return;
  }
  if (screen === 'done') { if (ok && t - screenAt > 1.5) startLevel(level + 1); return; }
  if (screen === 'ending') { if (ok && t - screenAt > 9.4) home(); return; }
  if (screen === 'over') { if (t - screenAt > 1) { if (ok) startRun(); else if (k === 'b') home(); } return; }
  if (k === 'start') { paused = true; row = 0; return; }
  if (screen === 'run') {
    run.pad = id;
    if (k === 'left') steer(-1); else if (k === 'right') steer(1); else if (k === 'a' || k === 'up') hop(); else if (k === 'b') snowball();
    return;
  }
  if (!p) { if (k === 'a' && join(id)) { var lead = players[0]; spawn(players[1], lead.safeSpot.x, lead.safeSpot.y); } return; }
  if (k === 'a') { if (p.bubble) pop(p); else p.buffer = 0.18; }
  else if (k === 'b') cast(p);
}
function audio0() { try { if (ac && ac.state === 'suspended') ac.resume(); else if (!ac) tone(0, 0, 0.01, 'sine', 0.001); } catch (e) {} }
// called by the Shield app and by phones
function input(id, k, v) {
  var s = inputs[id] || (inputs[id] = {x: 0, y: 0, a: 0, b: 0, start: 0}); if (k === 'hop') k = 'b';
  var was = s[k] || 0; s[k] = v;
  if (k === 'x') { if (v < -0.55 && !(was < -0.55)) press(id, 'left'); if (v > 0.55 && !(was > 0.55)) press(id, 'right'); }
  else if (k === 'y') { if (v < -0.55 && !(was < -0.55)) press(id, 'up'); if (v > 0.55 && !(was > 0.55)) press(id, 'down'); }
  else if ((k === 'a' || k === 'b' || k === 'start') && v && !was) press(id, k);
}
function leave(id) {
  delete inputs[id]; var p = playerOf(id);
  if (p && players.length > 1) { players.splice(players.indexOf(p), 1); if (p.m) { scene.remove(p.m); scene.remove(p.mark); if (p.bubble) scene.remove(p.bubble.m); } }
}
function back() { if (screen === 'play' || screen === 'run') { paused = !paused; row = 0; } else if (screen === 'pick') home(); return 'stay'; }
function freeze() { if (screen === 'play' || screen === 'run') paused = true; if (ac) ac.suspend(); stopMusic(); }
function thaw() { if (ac) ac.resume(); unlockMusic(); }
function invite(src) { var i = new Image(); i.onload = function () { inviteImage = i; }; i.src = src; }
var KEYS = {ArrowLeft: ['k', 'x', -1], ArrowRight: ['k', 'x', 1], ArrowUp: ['k', 'y', -1], ArrowDown: ['k', 'y', 1], Space: ['k', 'a', 1], KeyX: ['k', 'b', 1], Enter: ['k', 'a', 1], Escape: ['k', 'start', 1], KeyA: ['k2', 'x', -1], KeyD: ['k2', 'x', 1], KeyW: ['k2', 'a', 1], KeyF: ['k2', 'b', 1]};
['keydown', 'keyup'].forEach(function (type) { document.addEventListener(type, function (e) { var k = KEYS[e.code]; if (!k) return; e.preventDefault(); if (!e.repeat) input(k[0], k[1], type === 'keydown' ? k[2] : 0); }); });
var polled = {};
function pollPads() {
  if (window.TV || !navigator.getGamepads) return;
  Array.prototype.forEach.call(navigator.getGamepads(), function (g) {
    if (!g) return;
    var id = 'w' + g.index, b = function (n) { return g.buttons[n] && g.buttons[n].pressed ? 1 : 0; }, ax = function (v) { return Math.abs(v || 0) > 0.2 ? Math.round(v * 20) / 20 : 0; };
    var now = {x: b(14) ? -1 : b(15) ? 1 : ax(g.axes[0]), y: b(12) ? -1 : b(13) ? 1 : ax(g.axes[1]), a: b(0), b: b(1) || b(2) || b(3), start: b(9)}, was = polled[id] || {};
    for (var k in now) if (now[k] !== (was[k] || 0)) input(id, k, now[k]);
    polled[id] = now;
  });
}
// touch: swipe to steer or jump, tap for A, two fingers' worth of fun on a phone
var touch = null;
hud.addEventListener('pointerdown', function (e) { touch = {x: e.clientX, y: e.clientY}; });
hud.addEventListener('pointerup', function (e) {
  if (!touch) return; var dx = e.clientX - touch.x, dy = e.clientY - touch.y; touch = null;
  var k = Math.abs(dx) > 30 && Math.abs(dx) > Math.abs(dy) ? ['x', Math.sign(dx)] : dy < -30 ? ['a', 1] : dy > 30 ? ['b', 1] : ['a', 1];
  input('touch', k[0], k[1]); setTimeout(function () { input('touch', k[0], 0); }, 140);
});

// ---------- the picture on top ----------
var FANCY = '900 {s}px "Cinzel Decorative", Georgia, "Noto Serif", serif';
function text(s, x, y, size, color, align) {
  c.font = '900 ' + size + 'px system-ui, "Trebuchet MS", sans-serif'; c.textAlign = align || 'center'; c.textBaseline = 'middle';
  c.lineJoin = 'round'; c.lineWidth = Math.max(4, size / 6); c.strokeStyle = '#0a1440'; c.strokeText(s, x, y); c.fillStyle = color || '#fff'; c.fillText(s, x, y);
}
function box(x, y, w, h, fill, line) {
  var r = Math.min(22, w / 2, h / 2);
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  c.fillStyle = fill; c.fill(); if (line) { c.lineWidth = 6; c.strokeStyle = line; c.stroke(); }
}
function star(x, y, r, a) {
  c.save(); c.translate(x, y); c.globalAlpha = a; c.fillStyle = '#fff'; c.shadowColor = '#8ff4ff'; c.shadowBlur = 16; c.beginPath();
  for (var i = 0; i < 8; i++) { var l = i % 2 ? r * 0.18 : r, q = i * Math.PI / 4; c[i ? 'lineTo' : 'moveTo'](Math.cos(q) * l, Math.sin(q) * l); }
  c.fill(); c.restore();
}
// tall icy block letters with depth, a glow, a passing gleam and icicles
var logo = document.createElement('canvas'); logo.width = W; logo.height = 260;
function logoDraw() {
  // turning beams of light and a halo behind the name
  c.save(); c.globalCompositeOperation = 'lighter'; c.translate(W / 2, 130); c.scale(1, 0.42);
  var halo = c.createRadialGradient(0, 0, 20, 0, 0, 560); halo.addColorStop(0, 'rgba(110,220,255,' + (0.34 + Math.sin(t * 2) * 0.1) + ')'); halo.addColorStop(1, 'rgba(110,220,255,0)');
  c.fillStyle = halo; c.fillRect(-640, -640, 1280, 1280);
  for (var n = 0; n < 16; n++) { c.rotate(Math.PI / 8); c.fillStyle = 'rgba(150,230,255,' + (0.05 + 0.04 * Math.sin(t * 3 + n * 2)) + ')'; c.beginPath(); c.moveTo(0, 0); c.lineTo(760, -46 + Math.sin(t + n) * 10); c.lineTo(760, 46); c.fill(); }
  c.restore();
  var g = logo.getContext('2d'), word = 'FREEZING', size = 150, x = W / 2, y = 130;
  g.clearRect(0, 0, W, 260); g.font = FANCY.replace('{s}', size); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.shadowColor = '#4fd8ff'; g.shadowBlur = 34 + Math.sin(t * 2) * 12; g.lineWidth = 20; g.strokeStyle = '#0b2a66'; g.strokeText(word, x, y + 8); g.shadowBlur = 0;
  for (var d = 12; d > 0; d--) { g.fillStyle = 'rgb(' + (20 + (12 - d) * 3) + ',' + (80 + (12 - d) * 8) + ',' + (160 + (12 - d) * 6) + ')'; g.fillText(word, x, y + d); }
  g.lineWidth = 6; g.strokeStyle = '#eaffff'; g.strokeText(word, x, y);
  var q = g.createLinearGradient(0, y - 70, 0, y + 70); q.addColorStop(0, '#ffffff'); q.addColorStop(0.35, '#c8f6ff'); q.addColorStop(0.55, '#6fd4ff'); q.addColorStop(0.62, '#b8efff'); q.addColorStop(1, '#3a96e8');
  g.fillStyle = q; g.fillText(word, x, y);
  g.globalCompositeOperation = 'source-atop';
  var sx = ((t * 420) % (W + 700)) - 350, s = g.createLinearGradient(sx - 90, 0, sx + 90, 60); s.addColorStop(0, 'rgba(255,255,255,0)'); s.addColorStop(0.5, 'rgba(255,255,255,0.95)'); s.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = s; g.fillRect(0, y - 72, W, 140);
  g.globalCompositeOperation = 'source-over';
  var half = g.measureText(word).width / 2;
  for (var i = 0; i < 17; i++) { var ix = x - half + 20 + i * (half * 2 - 40) / 16, len = 14 + (i * 37 % 26); g.fillStyle = 'rgba(200,244,255,0.9)'; g.beginPath(); g.moveTo(ix - 6, y + 62); g.lineTo(ix + 6, y + 62); g.lineTo(ix, y + 62 + len); g.fill(); }
  c.save(); c.shadowColor = '#7fe8ff'; c.shadowBlur = 26 + Math.sin(t * 2.6) * 14; c.drawImage(logo, 0, 0); c.restore();
  for (var k = 0; k < 26; k++) { var tw = (t * 0.7 + k * 0.37) % 1; star(x - half + (k * 173 % (half * 2)), 55 + (k * 59 % 140), 6 + (k % 4 ? 20 : 38) * Math.sin(tw * Math.PI), Math.sin(tw * Math.PI)); }
}
function hearts(n, max, x, y, align, color) { var s = ''; for (var i = 0; i < max; i++) s += i < n ? '♥' : '♡'; text(s, x, y, 38, color, align); }
function draw() {
  c.clearRect(0, 0, W, H);
  if (screen === 'title') {
    logoDraw();
    ['❄  Queen Elsie', '🦌  Reindeer Run'].forEach(function (s, i) { var on = i === mode, x = W / 2 - 390 + i * 400, y = on ? 586 : 598; box(x, y, 380, on ? 96 : 76, on ? 'rgba(40,150,220,0.92)' : 'rgba(10,26,70,0.75)', on ? '#eaffff' : '#3a6ab0'); text(s, x + 190, y + (on ? 48 : 38), on ? 40 : 30); });
    text('◀ ▶ choose    A start', W / 2, 705, 22, '#bfefff');
  } else if (screen === 'pick') {
    box(70, 50, W - 140, 620, 'rgba(6,16,52,0.72)', '#8fe8ff');
    text('Where to, Your Majesty?', W / 2, 110, 52, '#bff4ff');
    THEMES.forEach(function (m, i) {
      var x = 120 + (i % 3) * 360, y = 170 + (i / 3 | 0) * 150, open = i < saved.unlocked, on = i === pick;
      box(x, y, 320, 126, on ? '#1f7ec0' : open ? '#16306a' : '#10162c', on ? '#ffffff' : '#3a6ab0');
      text(open ? (i + 1) + '' : '🔒', x + 160, y + 42, 44, on ? '#fff' : '#8fd8ff'); text(m.name, x + 160, y + 94, 27, open ? '#fff' : '#68749a');
    });
    players.forEach(function (p, i) { text((i ? 'Player 2: ' : 'Player 1: ') + HEROES[p.who].name, W / 2, 505 + i * 42, 34, HEROES[p.who].color); });
    if (players.length < 2) text('Friend: press A to join as ' + HEROES[1 - players[0].who].name, W / 2, 547, 26, '#ffd0d8');
    text('◀ ▶ level    ▲▼ sister    A go    In a level:  A jump, B ice', W / 2, 628, 24, '#bfefff');
    if (inviteImage && players.length < 2) c.drawImage(inviteImage, W - 200, 470, 100, 100);
  } else if (screen === 'play' || screen === 'done' || screen === 'ending') {
    if (screen !== 'ending') players.forEach(function (p, i) { var x = i ? W - 30 : 30, al = i ? 'right' : 'left'; text(HEROES[p.who].name, x, 34, 30, HEROES[p.who].color, al); hearts(p.hearts, 5, x, 74, al, '#ff6a8a'); text('❄ ' + p.flakes, x, 118, 30, '#bff4ff', al); });
    if (boss && boss.awake && !boss.dead) { box(340, 40, 600, 30, '#200808', '#ffd0a0'); if (boss.hp > 0) box(344, 44, 592 * boss.hp / boss.max, 22, '#ff5a14'); text('THE FIRE KING', W / 2, 96, 30, '#ffb070'); }
    players.forEach(function (p) { if (p.bubble && p.bubble.k >= 1 && screen === 'play') text('Press A to pop!', W / 2, 650, 40, '#bff4ff'); });
    if (screen === 'done') { box(340, 230, 600, 250, 'rgba(6,16,52,0.85)', '#8fe8ff'); text('Well done!', W / 2, 300, 72, '#bff4ff'); text(th.name + ' is safe', W / 2, 372, 32); if (t - screenAt > 1.5) text('A: onward!', W / 2, 440, 34, '#ffe27a'); }
    if (screen === 'ending') rescueOverlay();
  } else {
    var dist = Math.floor(-run.z);
    hearts(run.hearts, 3, 30, 44, 'left', '#ff6a8a'); text('🥕 ' + run.carrots + '   🍎 ' + run.apples, 30, 96, 36, '#fff', 'left');
    text(dist + ' m', W - 30, 44, 44, '#fff', 'right'); text('Best ' + saved.best, W - 30, 90, 26, '#bfefff', 'right');
    if (screen === 'run' && t - screenAt < 5) text('◀ ▶ steer     A jump (twice!)     B snowball', W / 2, 680, 28);
    if (screen === 'over') { box(340, 190, 600, 340, 'rgba(6,16,52,0.88)', '#8fe8ff'); text('WIPE OUT!', W / 2, 265, 74, '#ff9a8a'); text('Score ' + run.score, W / 2, 352, 48); text(run.record ? '★ New record! ★' : 'Best ' + saved.best, W / 2, 410, 32, '#ffe27a'); text('A: ride again     B: home', W / 2, 482, 30, '#bfefff'); }
  }
  if (blast && t - blast.at < 2 && (screen === 'play' || screen === 'run')) {
    var age = t - blast.at, size = 190 * Math.min(1, age * 5) * (1 + Math.sin(age * 14) * 0.08), hue = (t * 400) % 360;
    c.save(); c.globalAlpha = age > 1.5 ? (2 - age) * 2 : 1; c.translate(W / 2, 270); c.rotate(Math.sin(age * 8) * 0.06);
    c.globalCompositeOperation = 'lighter';
    for (var n = 0; n < 12; n++) { c.rotate(Math.PI / 6); c.fillStyle = 'hsla(' + (hue + n * 30) + ',100%,60%,0.22)'; c.beginPath(); c.moveTo(0, 0); c.lineTo(420, -38); c.lineTo(420, 38); c.fill(); }
    c.globalCompositeOperation = 'source-over'; c.shadowColor = 'hsl(' + hue + ',100%,60%)'; c.shadowBlur = 40;
    text(blast.n + '!', 0, 0, Math.max(10, size | 0), 'hsl(' + ((hue + 180) % 360) + ',100%,72%)');
    c.restore();
    for (var s = 0; s < 22; s++) { var q = s / 22 * 6.283; star(W / 2 + Math.cos(q) * age * 520, 270 + Math.sin(q) * age * 330, 22, Math.max(0, 1 - age / 1.6)); }
  }
  if (banner && t - banner.at < 2.5 && (screen === 'play' || screen === 'run')) text(banner.text, W / 2, 170, 54, '#dffaff');
  if (t - fadeAt < 0.6) { c.fillStyle = 'rgba(225,248,255,' + (1 - (t - fadeAt) / 0.6) + ')'; c.fillRect(0, 0, W, H); }
  if (paused) {
    c.fillStyle = 'rgba(6,16,52,0.78)'; c.fillRect(0, 0, W, H); text('Paused', W / 2, 220, 72, '#bff4ff');
    ['Keep playing', 'Back to title'].forEach(function (s, i) { box(440, 310 + i * 110, 400, 84, i === row ? '#1f7ec0' : '#16306a', i === row ? '#fff' : null); text(s, W / 2, 353 + i * 110, 36); });
  }
}
function step(dt) {
  if (paused) return;
  t += dt;
  if (screen === 'play') questUpdate(dt);
  if (screen === 'run') runUpdate(dt);
  if (screen === 'title' || screen === 'pick') showDraw3d(dt);
  else if (screen === 'run' || screen === 'over') runDraw3d(dt);
  else { questDraw3d(dt); if (screen !== 'play' && boss) bossUpdate(dt); if (screen === 'ending') rescueDraw(); }
  anim.forEach(function (f) { var s = 1 + Math.sin(t * 17 + f.userData.flame) * 0.18; f.scale.set(1, s, 1); });
  bits = bits.filter(function (b) {
    b.life -= dt; b.vy -= 18 * dt; b.m.position.x += b.vx * dt; b.m.position.y += b.vy * dt; b.m.position.z += b.vz * dt; b.m.rotation.x += dt * 8; b.m.rotation.y += dt * 6;
    if (b.life > 0) return true; scene.remove(b.m); return false;
  });
}
var last = 0;
function frame(now) {
  var dt = Math.min(0.04, (now - last) / 1000 || 0.016); last = now;
  pollPads(); step(dt); music(); renderer.render(scene, camera); draw();
  requestAnimationFrame(frame);
}
home(); fadeAt = -9;
requestAnimationFrame(frame);
