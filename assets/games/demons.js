// Kids Pop Demon Slayers: one shared stage, up to two singers, a fresh tour every time. Nobody ever loses.
var view = document.getElementById('gl'), hud = document.getElementById('hud'), c = hud.getContext('2d'), W = 1280, H = 720;
hud.width = W; hud.height = H;
var renderer = new T.WebGLRenderer({canvas: view, antialias: true, powerPreference: 'high-performance'});
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
var camera = new T.PerspectiveCamera(33.5, W / H, 0.5, 300);
camera.position.set(0, 23, 22.5); camera.lookAt(0, 0, -0.4);

var STAGES = 6, TALK = 2.5;
var scene, venue, venueAt = 0, t = 0, screen = 'title', paused = false, pausePick = 0, players = [], demons = [], shots = [], bits = [], fans = [],
  boss = null, stage = 1, tour = 1, meter = 0, gifts = [], giftPick = 1, giftOwner = 0, screenAt = 0, banner = null, inviteImage = null, order = [], chorusAt = -9;
var saved = {tours: 0};
try { saved = JSON.parse(localStorage.getItem('demons-save')) || saved; } catch (e) {}
function keep() { try { localStorage.setItem('demons-save', JSON.stringify(saved)); } catch (e) {} }
function say(text) {
  if (window.TV) TV.say(text);
  else if (window.speechSynthesis) { speechSynthesis.cancel(); speechSynthesis.speak(new SpeechSynthesisUtterance(text)); }
}
function cheer(text, spoken) { banner = {text: text, at: t}; if (spoken !== '') say(spoken || text); }
function rand(a, b) { return a + Math.random() * (b - a); }
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.random() * (i + 1) | 0, x = a[i]; a[i] = a[j]; a[j] = x; } return a; }

var GIFTS = [
  {id: 'triple', name: 'Triple Notes', say: 'Three notes at once!', icon: '🎶', max: 2},
  {id: 'big', name: 'Giant Notes', say: 'Giant notes!', icon: '🔊', max: 3},
  {id: 'fast', name: 'Dance Shoes', say: 'Super fast shoes!', icon: '👟', max: 3},
  {id: 'quick', name: 'Quick Singing', say: 'Sing faster!', icon: '⚡', max: 3},
  {id: 'heart', name: 'Extra Heart', say: 'One more heart!', icon: '💖', max: 4},
  {id: 'shield', name: 'Bubble Shield', say: 'A bubble shield!', icon: '🫧', max: 1},
  {id: 'pet', name: 'Glow Puppy', say: 'A glow puppy friend!', icon: '🐶', max: 2},
  {id: 'spin', name: 'Super Spin', say: 'A super spin!', icon: '🌀', max: 3},
  {id: 'pierce', name: 'Rainbow Notes', say: 'Rainbow notes go right through!', icon: '🌈', max: 1}];

// ---------- players ----------
function padInput() { return {x: 0, y: 0, cx: 0, cy: 0, a: 0, b: 0, l: 0, r: 0, start: 0, hop: 0}; }
var inputs = {};
function playerOf(id) { for (var i = 0; i < players.length; i++) if (players[i].id === id) return players[i]; return null; }
function join(id) {
  if (playerOf(id) || players.length >= 2) return;
  var n = players.length, easy = n === 1;
  players.push({id: id, who: n, easy: easy, outfit: 0, ready: false, dir: {x: 0, y: 1}});
  sfx('free'); say('Player ' + (n + 1) + '! Pick your singer.');
}
function maxHearts(p) { return (p.easy ? 5 : 4) + (p.gift.heart || 0); }
function startTour() {
  stage = 1; meter = 0; order = shuffle([0, 1, 2, 3, 4]);
  players.forEach(function (p) { p.gift = {}; p.hp = maxHearts(p); });
  startStage();
}
function startStage() {
  screen = 'play'; screenAt = t; wave = null; screenDone = 0; demons = []; shots = []; bits = []; fans = []; boss = null;
  scene = new T.Scene();
  venueAt = order[(stage - 1) % 5];
  var v = VENUES[venueAt];
  scene.background = new T.Color(v.sky); scene.fog = new T.Fog(v.sky, 45, 80);
  scene.add(new T.HemisphereLight('#ffffff', '#6a5a9a', 0.9));
  var sun = new T.DirectionalLight('#ffffff', 0.45); sun.position.set(5, 12, 8); scene.add(sun);
  venue = buildVenue(v); scene.add(venue);
  players.forEach(function (p, i) {
    p.x = players.length > 1 ? (i ? 2 : -2) : 0; p.z = 4; p.vx = p.vz = 0; p.cool = 0; p.safe = 2; p.bubble = 0; p.spinAt = -9; p.spinReady = 0;
    p.hp = Math.max(p.hp, maxHearts(p) - 1); p.shield = !!p.gift.shield;
    p.model = buildSinger(p.who, p.outfit); p.model.scale.setScalar(1.3); scene.add(p.model);
    p.mark = add(scene, RING, glow(SINGERS[p.who].main), 0, 0.05, 0, 0.8); p.mark.rotation.x = -Math.PI / 2;
    p.shieldMesh = add(scene, BALL, glow('#bdf3ff', 0.22), 0, 1.1, 0, 1.35);
    p.bubbleMesh = add(scene, BALL, glow('#bdf3ff', 0.45), 0, 1.5, 0, 1.6);
    p.pets = [];
    for (var k = 0; k < (p.gift.pet || 0); k++) {
      var pet = new T.Group(), col = glow('#fff3a0');
      add(pet, BALL, col, 0, 0, 0, 0.3, 0.26, 0.38); add(pet, BALL, col, 0, 0.28, 0.25, 0.25); [-0.17, 0.17].forEach(function (x) { add(pet, BALL, '#ffb347', x, 0.45, 0.2, 0.1, 0.17, 0.07); add(pet, LOW, '#20104a', x * 0.55, 0.32, 0.48, 0.045); });
      scene.add(pet); p.pets.push({m: pet, cool: k * 0.5});
    }
  });
  var isBoss = stage === STAGES;
  if (isBoss) {
    var kind = (tour - 1) % 3, hp = 60 * (players.length > 1 ? 1.6 : 1) * (1 + Math.min(tour - 1, 4) * 0.2);
    boss = {kind: kind, x: 0, z: -3.5, hp: hp, max: hp, r: 2.2, cool: 3, turn: 0, hit: 0, m: buildBoss(kind)};
    scene.add(boss.m); cheer(BOSSES[kind].name + '!', 'Uh oh! It is ' + BOSSES[kind].name + '! Sing together!');
  } else {
    var n = 4 + stage + Math.min(tour - 1, 3) + (players.length > 1 ? 3 : 0), kinds = ['imp', 'hopper', 'puffer', 'ghost'].slice(0, Math.min(4, 1 + stage));
    wave = {n: Math.ceil(n * 0.75), kinds: kinds};
    for (var i = 0; i < n; i++) spawn(i < kinds.length ? kinds[i] : kinds[Math.random() * kinds.length | 0], rand(-11, 11), rand(-6, 0), 1 + i * 0.35);
    var free = 2 + (Math.random() * 2 | 0);
    for (var f = 0; f < free; f++) { var fan = {x: rand(-10.5, 10.5), z: rand(-6, 5.5), k: f, freed: 0, m: buildFan(f + stage)}; scene.add(fan.m); fans.push(fan); }
    cheer(v.name + '  ' + stage + ' / ' + STAGES, v.name + '! Pop the demons and free the fans!');
  }
}
function spawn(kind, x, z, delay) {
  var d = {kind: kind, x: x, z: z, y: 0, vx: 0, vz: 0, r: 0.7, hp: kind === 'puffer' ? 3 : 2, born: t + (delay || 0), cool: rand(2.5, 5), hit: 0, seed: Math.random() * 9, m: buildDemon(kind)};
  d.m.scale.setScalar(1.25);
  d.m.visible = false; scene.add(d.m); demons.push(d);
}

// ---------- fighting ----------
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
function sing(p) {
  var rx = p.input.cx, ry = p.input.cy, dx, dz;
  if (!p.easy && Math.hypot(rx, ry) > 0.35) { dx = rx; dz = ry; }
  else {
    // Easy Step finds a demon anywhere; Free Step only gives a little help toward where you face
    var d = p.easy ? nearest(p.x, p.z) : nearest(p.x, p.z, p.dir, 0.9);
    if (d) { dx = d.x - p.x; dz = d.z - p.z; if (p.easy) { p.face = Math.atan2(dx, dz); } } else { dx = p.dir.x; dz = p.dir.y; }
  }
  var a = Math.atan2(dx, dz), spread = p.gift.triple || 0, size = 1 + (p.gift.big || 0) * 0.35;
  for (var i = -spread; i <= spread; i++) noteShot(p, p.x + Math.sin(a) * 0.7, p.z + Math.cos(a) * 0.7, Math.sin(a + i * 0.22), Math.cos(a + i * 0.22), size, 1 + (p.gift.big || 0) * 0.25);
  p.cool = 0.3 * Math.pow(0.8, p.gift.quick || 0); p.sang = t; p.face = a;
  sfx('sing');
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
  p.bubble = 0; p.hp = by ? maxHearts(p) : Math.ceil(maxHearts(p) / 2); p.safe = 2.5; burst(p.x, 1.5, p.z, '#bdf3ff', 24); sfx('free');
  if (by) cheer('Great rescue!');
}
function spin(p) {
  if (meter >= 1) { golden(); return; }
  if (t < p.spinReady) return;
  p.spinAt = t; p.spinReady = t + 1.6; p.safe = Math.max(p.safe, 0.5); sfx('spin');
  var R = 2.6 + (p.gift.spin || 0) * 0.8;
  var ring = add(scene, RING, glow(SINGERS[p.who].trim), p.x, 0.6, p.z, 0.5); ring.rotation.x = -Math.PI / 2;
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

// ---------- each frame ----------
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
  if (x || y) { var n = Math.hypot(x, y); p.dir = {x: x / n, y: y / n}; if (!(t - p.sang < 0.25)) p.face = Math.atan2(x, y); }
  p.x = clamp(p.x + x * speed * dt, -HALF_W, HALF_W); p.z = clamp(p.z + y * speed * dt, -HALF_D, HALF_D);
  p.moving = !!(x || y);
}
function update(dt) {
  players.forEach(function (p, idx) {
    p.safe -= dt; p.cool -= dt;
    if (p.bubble > 0) {
      p.bubble -= dt;
      var friend = players[1 - idx];
      if (friend) {
        // the bubble drifts toward the friend, so a little one can always reach it
        p.x += clamp(friend.x - p.x, -1, 1) * dt; p.z += clamp(friend.z - p.z, -1, 1) * dt;
        if (friend.bubble <= 0 && Math.hypot(friend.x - p.x, friend.z - p.z) < 2) unbubble(p, friend);
        else if (friend.bubble > 0) p.bubble = Math.min(p.bubble, 2);
      }
      if (p.bubble <= 0 && p.hp <= 0) unbubble(p);
      return;
    }
    movePlayer(p, dt);
    var aiming = !p.easy && Math.hypot(p.input.cx, p.input.cy) > 0.35;
    // Easy Step sings by itself whenever a demon is close
    var near = p.easy && nearest(p.x, p.z);
    if (p.cool <= 0 && (p.input.a || aiming || (near && Math.hypot(near.x - p.x, near.z - p.z) < 6 && t - p.sang > 0.8))) sing(p);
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
      d.x = clamp(d.x + dx * sp * dt, -HALF_W, HALF_W); d.z = clamp(d.z + dz * sp * dt, -HALF_D, HALF_D);
      d.m.rotation.y = Math.atan2(p.x - d.x, p.z - d.z) * 0.6;
    }
    demons.forEach(function (e) { if (e !== d && t >= e.born) { var ex = d.x - e.x, ez = d.z - e.z, l = Math.hypot(ex, ez); if (l < 1.2 && l > 0.01) { d.x += ex / l * dt * 2; d.z += ez / l * dt * 2; } } });
    if (t > d.safeUntil && d.y < 1) players.forEach(function (q) { if (Math.hypot(q.x - d.x, q.z - d.z) < d.r + 0.4) hurt(q); });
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
    players.forEach(function (q) { if (Math.hypot(q.x - b.x, q.z - b.z) < b.r + 0.3) hurt(q); });
  }
  shots.forEach(function (s) {
    s.life -= dt; s.x += s.vx * dt; s.z += s.vz * dt;
    if (Math.abs(s.x) > HALF_W + 2 || Math.abs(s.z) > HALF_D + 2) s.life = 0;
    if (s.life <= 0) return;
    if (s.foe) players.forEach(function (p) { if (s.life > 0 && p.bubble <= 0 && Math.hypot(p.x - s.x, p.z - s.z) < s.r + 0.4) { hurt(p); s.life = 0; } });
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
    for (var i = 0; i < wave.n; i++) spawn(wave.kinds[Math.random() * wave.kinds.length | 0], rand(-11, 11), rand(-6, -2), 0.6 + i * 0.3);
    wave = null; cheer('Here come more!');
  }
  // the stage is done when every demon is gone and every fan is free
  if (!boss && !demons.length) {
    if (!screenDone) { screenDone = t; fans.forEach(function (f) { if (!f.freed) freeFan(f); }); cheer(stage === STAGES ? 'YOU SAVED THE SHOW!' : 'Stage clear!'); sfx('gift'); }
    else if (t - screenDone > TALK) { screenDone = 0; if (stage === STAGES) win(); else offerGifts(); }
  } else screenDone = 0;
}
var screenDone = 0, wave = null;
function freeFan(f) {
  f.freed = t; f.m.userData.bubble.visible = false; burst(f.x, 1, f.z, '#bdf3ff', 14); sfx('free');
  meter = Math.min(1, meter + 0.1);
  players.forEach(function (p) { if (p.hp < maxHearts(p) && p.bubble <= 0) p.hp++; });
}
function offerGifts() {
  var pool = GIFTS.filter(function (g) { return players.some(function (p) { return (p.gift[g.id] || 0) < g.max; }); });
  gifts = shuffle(pool).slice(0, 3); giftPick = 1; giftOwner = (stage - 1) % players.length; screen = 'gift'; screenAt = t;
  say((players.length > 1 ? SINGERS[players[giftOwner].who].name + ', p' : 'P') + 'ick a present for the band! ' + gifts[1].name);
}
function takeGift() {
  var g = gifts[giftPick];
  // a present goes to the whole band, so nobody feels left out
  players.forEach(function (p) { if ((p.gift[g.id] || 0) < g.max) { p.gift[g.id] = (p.gift[g.id] || 0) + 1; if (g.id === 'heart') p.hp++; } });
  sfx('gift'); say(g.say); stage++; startStage(); say(g.say);
}
function win() {
  saved.tours++; keep(); screen = 'win'; screenAt = t; sfx('chorus');
  say('You did it! The demons are gone and everybody is dancing!' + (saved.tours < OUTFITS.length ? ' You won a new jacket!' : ''));
}
function openOutfits() { return Math.min(OUTFITS.length, 1 + saved.tours); }

// ---------- buttons ----------
function press(id, k) {
  var p = playerOf(id);
  if (paused) {
    if (k === 'up' || k === 'down') { pausePick = 1 - pausePick; sfx('move'); }
    else if (k === 'a') { if (pausePick) quit(); else paused = false; }
    else if (k === 'start') paused = false;
    return;
  }
  if (screen === 'title') { if (k === 'a' || k === 'start') { screen = 'pick'; screenAt = t; players = []; join(id); players[0].input = inputs[id]; } return; }
  if (screen === 'pick') {
    if (!p) { if (k === 'a' || k === 'start') { join(id); if (playerOf(id)) playerOf(id).input = inputs[id]; } return; }
    if (k === 'b') { if (p.ready) p.ready = false; return; }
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
  if (screen === 'win') { if (k === 'a' && t - screenAt > 2) { tour++; startTour(); } else if (k === 'b' && t - screenAt > 2) { screen = 'title'; } return; }
  if (screen === 'play') {
    if (k === 'start') { paused = true; pausePick = 0; return; }
    if (!p) { if (k === 'a' && players.length < 2) addLate(id); return; }
    if (k === 'b' && p.bubble <= 0) spin(p);
  }
}
// someone can jump in halfway: they join at the start of a fresh copy of this stage
function addLate(id) {
  var taken = players[0].who;
  join(id); var p = playerOf(id); if (!p) return;
  p.input = inputs[id]; p.who = (taken + 1) % 3; p.gift = JSON.parse(JSON.stringify(players[0].gift)); p.hp = maxHearts(p);
  startStage();
}
function quit() { if (window.TV && TV.quit) TV.quit(); else { paused = false; screen = 'title'; } }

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
    players.splice(players.indexOf(p), 1); giftOwner = 0;
    if (p.model) { scene.remove(p.model); scene.remove(p.mark); scene.remove(p.shieldMesh); scene.remove(p.bubbleMesh); p.pets.forEach(function (pet) { scene.remove(pet.m); }); }
  } else { p.input = padInput(); if (screen === 'play') paused = true; }
}
function back() { if (paused) { paused = false; return 'stay'; } if (screen === 'play' || screen === 'gift') { paused = true; pausePick = 0; return 'stay'; } return 'stay'; }
function freeze() { if (screen === 'play') paused = true; if (ac) ac.suspend(); }
function thaw() { if (ac) ac.resume(); }
function invite(src) { inviteImage = new Image(); inviteImage.src = src; }

// ---------- keyboard and browser gamepads, for trying it away from the Shield ----------
var KEYS = {KeyW: ['k1', 'y', -1], KeyS: ['k1', 'y', 1], KeyA: ['k1', 'x', -1], KeyD: ['k1', 'x', 1], Space: ['k1', 'a', 1], KeyE: ['k1', 'b', 1], KeyQ: ['k1', 'hop', 1], Escape: ['k1', 'start', 1],
  ArrowUp: ['k2', 'y', -1], ArrowDown: ['k2', 'y', 1], ArrowLeft: ['k2', 'x', -1], ArrowRight: ['k2', 'x', 1], Enter: ['k2', 'a', 1], ShiftRight: ['k2', 'b', 1],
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
    var now = {x: b(14) ? -1 : b(15) ? 1 : ax(g.axes[0]), y: b(12) ? -1 : b(13) ? 1 : ax(g.axes[1]), cx: ax(g.axes[2]), cy: ax(g.axes[3]), a: b(0), b: b(1) || b(2), hop: b(3), start: b(9)};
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
function animate(dt) {
  players.forEach(function (p) {
    var m = p.model, u = m.userData, b = p.bubble > 0, run = p.moving && !b;
    var lift = b ? 0.9 + Math.sin(t * 3) * 0.2 : 0;
    m.position.set(p.x, lift, p.z);
    var face = p.face === undefined ? 0 : p.face;
    if (t - p.spinAt < 0.35) m.rotation.y = (t - p.spinAt) / 0.35 * 6.283;
    else { var d = Math.atan2(Math.sin(face - m.rotation.y), Math.cos(face - m.rotation.y)); m.rotation.y += d * Math.min(1, dt * 14); }
    u.legs[0].rotation.x = run ? Math.sin(t * 13) * 0.8 : 0; u.legs[1].rotation.x = run ? -Math.sin(t * 13) * 0.8 : 0;
    u.body.position.y = run ? Math.abs(Math.sin(t * 13)) * 0.12 : Math.abs(Math.sin(t * 4)) * 0.06;
    u.arms[1].rotation.x = t - p.sang < 0.2 ? -1.6 : run ? Math.sin(t * 13) * 0.5 : 0;
    u.arms[0].rotation.x = run ? -Math.sin(t * 13) * 0.5 : 0;
    m.visible = b || p.safe <= 0 || (t * 14 | 0) % 2 === 0;
    p.mark.position.set(p.x, 0.06, p.z);
    p.shieldMesh.visible = p.shield && !b; p.shieldMesh.position.set(p.x, 1.2, p.z);
    p.bubbleMesh.visible = b; p.bubbleMesh.position.set(p.x, 1.4 + lift, p.z);
  });
  demons.forEach(function (d) {
    d.m.position.set(d.x, d.y, d.z);
    var s = 1 + (t - d.hit < 0.12 ? 0.25 : Math.sin(t * 6 + d.seed) * 0.05);
    d.m.userData.body.scale.set(s, 2 - s, s);
  });
  if (boss) { boss.m.position.set(boss.x, Math.abs(Math.sin(t * 3)) * 0.25, boss.z); var bs = t - boss.hit < 0.1 ? 1.06 : 1; boss.m.userData.body.scale.set(bs, bs, bs); boss.m.userData.body.rotation.z = Math.sin(t * 3) * 0.05; }
  fans.forEach(function (f) { f.m.position.set(f.x, f.freed ? Math.abs(Math.sin((t - f.freed) * 7)) * 0.6 : 0.25 + Math.sin(t * 2 + f.k) * 0.2, f.z); });
  venue.userData.lights.forEach(function (l, i) { l.rotation.z = Math.sin(t * 0.9 + i * 2) * 0.35; });
  bits.forEach(function (b) {
    b.life -= dt;
    if (b.ring) b.m.scale.setScalar(0.5 + (1 - b.life / b.max) * b.ring);
    else { b.vy -= 20 * dt; b.m.position.x += b.vx * dt; b.m.position.y = Math.max(0.1, b.m.position.y + b.vy * dt); b.m.position.z += b.vz * dt; b.m.rotation.x += dt * 9; b.m.rotation.y += dt * 7; }
  });
  bits = bits.filter(function (b) { if (b.life > 0) return true; scene.remove(b.m); return false; });
  shots.forEach(function (s) { s.m.position.x = s.x; s.m.position.z = s.z; if (!s.foe) s.m.rotation.z = Math.sin(t * 20) * 0.3; });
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
  text('KIDS POP', W / 2, 95, 84, '#ffd23f'); text('DEMON SLAYERS', W / 2, 190, 100, '#ff4fa3');
}
function draw() {
  c.clearRect(0, 0, W, H);
  if (screen === 'title') {
    title(); text('Press A to start the show', W / 2, 630, 44 + Math.sin(t * 4) * 3);
    if (saved.tours) text('★ Shows saved: ' + saved.tours, W / 2, 685, 28, '#7ff0ff');
  } else if (screen === 'pick' || screen === 'go') {
    text('Pick your singer', W / 2, 60, 52, '#ffd23f');
    for (var i = 0; i < 2; i++) {
      var p = players[i], x = i ? 680 : 120;
      box(x, 110, 480, 540, 'rgba(26,11,59,0.28)', p ? SINGERS[p.who].main : '#6a5a9a');
      if (!p) { text('Player 2', x + 240, 320, 44); text('Press A to join', x + 240, 390, 34, '#7ff0ff'); continue; }
      text('◀ ' + SINGERS[p.who].name + ' ▶', x + 240, 160, 48, '#fff');
      box(x + 40, 500, 400, 74, p.easy ? '#18c7b8' : '#9b5de5');
      text(p.easy ? '✚  EASY STEP' : '✦  FREE STEP', x + 240, 538, 38);
      text(p.easy ? 'Left, right, up, down. Sings for you.' : 'Move anywhere. Right stick aims.', x + 240, 598, 24);
      text(p.ready ? '✔ READY!' : '▲▼ step' + (openOutfits() > 1 ? '   Y jacket' : '') + '   A ready', x + 240, 630, 26, p.ready ? '#7bdc4a' : '#ffd23f');
    }
    if (players.length < 2) text('One player can start alone', W / 2, 690, 24);
    if (inviteImage && players.length < 2) c.drawImage(inviteImage, W - 118, H - 118, 100, 100);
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
  if (paused) {
    c.fillStyle = 'rgba(26,11,59,0.75)'; c.fillRect(0, 0, W, H);
    text('Paused', W / 2, 220, 72, '#ffd23f');
    ['Keep playing', 'Quit game'].forEach(function (s, i) { box(440, 310 + i * 110, 400, 84, i === pausePick ? '#9b5de5' : '#3b2270', i === pausePick ? '#ffd23f' : null); text(s, W / 2, 353 + i * 110, 36); });
  }
}
// the title and pick screens show the band on stage
var show, showBand = [], showKey = '';
function showScene() {
  var key = screen === 'title' ? 'title' : players.map(function (p) { return p.who + ':' + p.outfit + ':' + p.ready; }).join();
  if (!show) {
    show = new T.Scene(); show.background = new T.Color('#231150'); show.add(new T.HemisphereLight('#ffffff', '#6a5a9a', 0.95));
    show.add(buildVenue(VENUES[0]));
  }
  if (key !== showKey) {
    showKey = key; showBand.forEach(function (b) { show.remove(b.m); });
    var list = screen === 'title' ? [[0, 0, 0, 3.2], [1, 0, -5.5, 2.8], [2, 0, 5.5, 2.8]] : players.map(function (p, i) { return [p.who, p.outfit, i ? 4.9 : -4.9, 2.5]; });
    showBand = list.map(function (l) { var m = buildSinger(l[0], l[1]); m.position.set(l[2], 0, screen === 'title' ? 3 : 1.8); m.scale.setScalar(l[3]); show.add(m); return {m: m}; });
  }
  showBand.forEach(function (b, i) { var u = b.m.userData; u.body.position.y = Math.abs(Math.sin(t * 6 + i)) * 0.1; u.arms[0].rotation.z = -Math.max(0, Math.sin(t * 3 + i)) * 1.2; b.m.rotation.y = Math.sin(t * 1.5 + i) * 0.3; });
  return show;
}
var last = 0;
function frame(now) {
  var dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
  pollPads();
  if (!paused) {
    t += dt;
    if (screen === 'go' && t - screenAt > 0.8) { tour = 1; startTour(); }
    if (screen === 'play') update(dt);
    music(screen === 'play' ? (boss ? 3 : venueAt % 3) : 0);
  }
  var menu = screen === 'title' || screen === 'pick' || screen === 'go';
  if (!menu && !paused) animate(dt);
  renderer.render(menu ? showScene() : scene, camera);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
