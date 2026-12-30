// Elsie's Block Adventure: a side-on climb from one block to twelve.
var T = THREE, LEVELS = 6, MAX = 12, BUBBLES = 3, GRAV = 30, JUMP = 14, SPEED = 7;
var NAMES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve'];
var COLORS = ['#2ec4b6', '#ff595e', '#ff924c', '#ffca3a', '#8ac926', '#4cc9f0', '#9b5de5', '#f15bb5', '#2ec4b6', '#5a78ff', '#ff6fb5', '#00d1a0', '#ffd23f'];
var view = document.getElementById('gl'), hud = document.getElementById('hud'), c = hud.getContext('2d'), W = 1280, H = 720;
hud.width = W; hud.height = H;
var renderer = new T.WebGLRenderer({canvas: view, antialias: true, powerPreference: 'high-performance'});
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
var camera = new T.PerspectiveCamera(45, W / H, 0.5, 400);

var pads = {}, scene, L, theme, hero, me, t = 0, screen = 'title', paused = false, row = 0, pick = 1, level = 1;
var parts = {}, shots = [], bits = [], banner = null, inviteImage = null, ac, wonAt = 0, saidAt = -9, nextNote = 0, beat = 0;

function unlocked() { try { return Math.max(1, Math.min(LEVELS, +localStorage.getItem('elsie-blocks') || 1)); } catch (e) { return 1; } }
function unlock(n) { try { if (n > unlocked()) localStorage.setItem('elsie-blocks', Math.min(LEVELS, n)); } catch (e) {} }
function startCount(n) { return 2 * n - 1; }
function goalCount(n) { return Math.min(MAX, 2 * n + 1); }

function say(text) {
  saidAt = t;
  if (window.TV) TV.say(text);
  else if (window.speechSynthesis) { speechSynthesis.cancel(); speechSynthesis.speak(new SpeechSynthesisUtterance(text)); }
}
function cheer(text, spoken) { banner = {text: text, at: t}; say(spoken || text); }
function note(n, at, len, type, vol) {
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume();
    var o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + (at || 0);
    o.type = type || 'triangle'; o.frequency.value = 262 * Math.pow(2, n / 12);
    g.gain.setValueAtTime(vol || 0.2, s); g.gain.exponentialRampToValueAtTime(0.001, s + (len || 0.25));
    o.connect(g); g.connect(ac.destination); o.start(s); o.stop(s + (len || 0.25));
  } catch (e) {}
}
function tune(notes, step) { notes.forEach(function (n, i) { note(n, i * (step || 0.09), 0.3); }); }
var SONG = [0, 4, 7, 4, 9, 7, 4, 2, 5, 9, 12, 9, 7, 4, 2, -5];
function music() {
  if (screen !== 'play' || paused || t < nextNote) return;
  nextNote = t + 0.28; note(SONG[beat % 16] + (Math.floor(beat / 32) % 2 ? 2 : 0), 0, 0.3, 'sine', 0.05);
  if (beat % 4 === 0) note(SONG[beat % 16] - 24, 0, 0.6, 'triangle', 0.06);
  beat++;
}

// ---------- the pieces ----------
var BOX = new T.BoxGeometry(1, 1, 1), BALL = new T.SphereGeometry(1, 14, 10), CONE = new T.ConeGeometry(1, 1, 10), mats = {};
function mat(color) { return mats[color] || (mats[color] = new T.MeshLambertMaterial({color: color})); }
function add(parent, geo, color, x, y, z, sx, sy, sz, material) {
  var m = new T.Mesh(geo, material || mat(color)); m.position.set(x, y, z); m.scale.set(sx, sy, sz); parent.add(m); return m;
}
function label(text, size, color) {
  var cv = document.createElement('canvas'); cv.width = cv.height = 128;
  var g = cv.getContext('2d'); g.font = '900 96px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 16; g.strokeStyle = '#2b2a6b'; g.strokeText(text, 64, 70); g.fillStyle = color || '#fff'; g.fillText(text, 64, 70);
  var s = new T.Sprite(new T.SpriteMaterial({map: new T.CanvasTexture(cv), depthTest: false})); s.scale.setScalar(size); return s;
}

// her buddy: a stack of little cubes, two wide, with a face on top
function heroHeight(n) { return Math.ceil(n / 2) * 0.55 + 1; }
function buildHero() {
  if (hero) scene.remove(hero);
  var g = new T.Group(), n = me.count, color = COLORS[n], rows = Math.ceil(n / 2), body = new T.Group();
  g.add(body);
  for (var i = 1; i <= n; i++) {
    var alone = i === n && n % 2;
    add(body, BOX, color, alone ? 0 : (i % 2 ? -0.29 : 0.29), 0.45 + Math.floor((i - 1) / 2) * 0.55, 0, 0.53, 0.52, 0.53);
  }
  var head = new T.Group(); head.position.y = 0.55 * rows + 0.6; body.add(head);
  add(head, BALL, color, 0, 0, 0, 0.55, 0.48, 0.5);
  var eyes = new T.Group(), crosses = new T.Group(); head.add(eyes); head.add(crosses); crosses.visible = false;
  [-0.19, 0.19].forEach(function (x) {
    add(eyes, BALL, '#ffffff', x + 0.06, 0.07, 0.42, 0.15, 0.17, 0.11); add(eyes, BALL, '#14183a', x + 0.09, 0.06, 0.52, 0.075, 0.09, 0.05);
    [0.7, -0.7].forEach(function (a) { add(crosses, BOX, '#14183a', x, 0.07, 0.52, 0.28, 0.07, 0.05).rotation.z = a; });
  });
  add(head, BALL, '#14183a', 0.08, -0.18, 0.46, 0.15, 0.05, 0.04);
  add(head, BALL, '#ffd23f', 0, 0.54, 0, 0.11, 0.11, 0.11);
  var feet = [-0.28, 0.28].map(function (x) { return add(body, BALL, '#ff595e', x, 0.1, 0.08, 0.25, 0.14, 0.32); });
  g.userData = {body: body, eyes: eyes, crosses: crosses, feet: feet};
  hero = g; scene.add(g);
}

function bubbleMesh(r) { return new T.Mesh(BALL, new T.MeshBasicMaterial({color: '#dff8ff', transparent: true, opacity: 0.35, depthWrite: false})); }

function load(n) {
  level = n; L = makeLevel(n); theme = THEMES[n - 1];
  scene = new T.Scene(); scene.background = new T.Color(theme.sky); scene.fog = new T.Fog(theme.sky, 40, 90);
  scene.add(new T.HemisphereLight('#ffffff', '#8a6a9a', 0.85));
  var sun = new T.DirectionalLight('#fff2d0', 0.55); sun.position.set(-4, 8, 6); scene.add(sun);
  L.ground.forEach(function (g) {
    var w = g.x1 - g.x0, x = (g.x0 + g.x1) / 2;
    add(scene, BOX, theme.side, x, g.y - 5.4, 0, w, 10, 3.4);
    add(scene, BOX, theme.top, x, g.y - 0.2, 0, w + 0.1, 0.45, 3.7);
    for (var f = g.x0 + 2; f < g.x1 - 1; f += 4.5) add(scene, BALL, theme.extra, f, g.y + 0.15, -1.4, 0.18, 0.18, 0.18);
  });
  L.ledges.forEach(function (l) { add(scene, BOX, theme.extra, (l.x0 + l.x1) / 2, l.y - 0.25, 0, l.x1 - l.x0, 0.5, 2.4); });
  L.rafts.forEach(function (r) { r.mesh = add(scene, BOX, '#c9874f', r.x0, r.y0 - 0.3, 0, r.w, 0.6, 3); r.x = r.x0; r.y = r.y0; r.k = 0; r.dx = r.dy = 0; });
  L.jellies.forEach(function (j) { j.mesh = add(scene, BALL, '#ff4fa3', j.x, j.y, 0, 1.3, 0.6, 1.3); j.squash = 0; });
  L.blocks.forEach(function (b) {
    b.g = new T.Group(); b.g.position.set(b.x, b.y, 0);
    add(b.g, BOX, '#ffd23f', 0, 0, 0, 0.8, 0.8, 0.8);
    var tag = label('+1', 1.2); tag.position.y = 1.1; b.g.add(tag); scene.add(b.g);
  });
  L.crates.forEach(function (k) {
    k.g = new T.Group(); k.g.position.set(k.x, k.y, 0);
    add(k.g, BOX, '#c98a4a', 0, 1, 0, 1.6, 2, 2.6);
    var tag = label(k.need, 1.5, COLORS[k.need]); tag.position.set(0, 1, 1.4); k.g.add(tag); scene.add(k.g);
  });
  L.bugs.forEach(function (b, i) {
    var g = new T.Group(), color = ['#9b5de5', '#ff595e', '#8ac926'][(i + n) % 3];
    add(g, BALL, color, 0, 0.55, 0, 0.75, 0.55, 0.65);
    [-0.25, 0.25].forEach(function (x) { add(g, BALL, '#ffffff', x, 0.85, 0.5, 0.2, 0.22, 0.14); add(g, BALL, '#14183a', x, 0.84, 0.63, 0.09, 0.1, 0.06); add(g, BALL, '#ffd23f', x, 1.35, 0.1, 0.12, 0.12, 0.12); });
    g.position.set(b.x, b.y, 0); scene.add(g); b.g = g; b.home = b.x; b.dir = -1; b.caught = 0;
  });
  // the finish: a flag in the level's colours
  var flag = new T.Group(); flag.position.set(L.end, L.endY, -0.8);
  add(flag, BOX, '#ffffff', 0, 3, 0, 0.18, 6, 0.18);
  add(flag, BOX, COLORS[goalCount(n)], 1.1, 5.3, 0, 2.1, 1.3, 0.1);
  var tag = label(goalCount(n), 1.3); tag.position.set(1.1, 5.3, 0.2); flag.add(tag); scene.add(flag);
  // far away: hills, trees and clouds, at different depths so they slide past each other
  for (var x = -20; x < L.x + 25; x += 9) {
    var s = 5 + (x * 7 % 5 + 5) % 5;
    add(scene, BALL, theme.hill, x, -5, -22 - (x % 4 + 4) % 4, s * 1.5, s * 1.4, 2);
    add(scene, BOX, theme.side, x + 4, -1, -11, 0.5, 7, 0.5); add(scene, n === 2 ? BALL : CONE, theme.tree, x + 4, 3.2, -11, 1.6, n === 2 ? 1.6 : 3.4, 1.6);
    var cy = 9 + (x % 3 + 3) % 3; [[0, 0, 1.3], [1.4, -0.2, 1], [-1.4, -0.3, 0.9]].forEach(function (p) { add(scene, BALL, '#ffffff', x + 2 + p[0], cy + p[1], -18, p[2], p[2], p[2]); });
  }
  if (theme.sea) add(scene, BOX, theme.sea, L.x / 2, -7, -6, L.x + 80, 1, 30);
  me = {x: 0, y: 0, vx: 0, vy: 0, face: 1, count: startCount(n), bubbles: BUBBLES, ground: null, coyote: 0, buffer: 0, safe: 0, safeSpot: {x: 0, y: 0}, bubble: null, dead: 0, shot: 0};
  shots = []; bits = []; hero = null; buildHero();
  camera.position.set(0, 4, 17);
}

function start(n) {
  load(n); screen = 'play'; paused = false;
  cheer(theme.name, (n === 1 ? 'Hi Elsie! ' : '') + theme.name + '! You are ' + NAMES[me.count] + '. Find the blocks!');
  tune([0, 4, 7, 12]);
}

// ---------- controls ----------
function padFor(id) { return pads[id] || (pads[id] = {x: 0, y: 0, a: 0, b: 0, start: 0}); }
function input(id, control, value) {
  var p = padFor(id), was = p[control];
  p[control] = value;
  if (control === 'x' || control === 'y') {
    var dir = value > 0.55 ? 1 : value < -0.55 ? -1 : 0, key = control + 'Dir';
    if (dir && p[key] !== dir) {
      if (screen === 'pick' && control === 'x') { pick = Math.max(1, Math.min(unlocked(), pick + dir)); note(9, 0, 0.1, 'sine'); }
      if (paused && control === 'y') { row = (row + dir + 3) % 3; note(9, 0, 0.1, 'sine'); }
    }
    p[key] = dir; return;
  }
  if (!value || was) return;
  if (screen === 'title') { if (control === 'a' || control === 'b' || control === 'start') { screen = 'pick'; pick = unlocked(); say('Pick a level!'); } return; }
  if (screen === 'pick') { if (control === 'a' || control === 'start') start(pick); else if (control === 'b') screen = 'title'; return; }
  if (screen === 'done') { if ((control === 'a' || control === 'start') && t - wonAt > 2.5) { if (level < LEVELS) start(level + 1); else { screen = 'pick'; pick = 1; } } return; }
  if (control === 'start') { paused = !paused; row = 0; return; }
  if (paused) {
    if (control === 'a') {
      if (row === 0) paused = false;
      else if (row === 1) { paused = false; screen = 'pick'; pick = level; }
      else if (window.TV && TV.quit) TV.quit();
    } else if (control === 'b') paused = false;
    return;
  }
  if (me.dead) return;
  if (control === 'a') { if (me.bubble) popBubble(); else me.buffer = 0.16; }
  if (control === 'b') shoot();
}
function leave(id) { delete pads[id]; }
function freeze() { if (screen === 'play') { paused = true; row = 0; } }
function thaw() {}
function back() { if (screen === 'play') { paused = !paused; row = 0; } else if (screen === 'pick') screen = 'title'; return 'stay'; }  // hold Back to leave
function invite(picture) { var img = new Image(); img.onload = function () { inviteImage = img; }; img.src = picture; }
function stickX() { var x = 0; for (var id in pads) if (Math.abs(pads[id].x) > Math.abs(x)) x = pads[id].x; return Math.abs(x) > 0.2 ? x : 0; }

// ---------- what is under her feet ----------
var HALF = 0.5;
function surfaces() {
  return L.ground.concat(L.ledges, L.rafts.map(function (r) { return {x0: r.x - r.w / 2, x1: r.x + r.w / 2, y: r.y, raft: r}; }));
}
// is there something to stand on at x, close to height y?
function support(x, y) { return surfaces().some(function (s) { return x >= s.x0 - 0.35 && x <= s.x1 + 0.35 && s.y <= y + 0.45 && s.y >= y - 1.25; }); }
function wallAt(x, y) {
  return L.ground.some(function (g) { return g.y > y + 0.45 && x + HALF > g.x0 && x - HALF < g.x1; }) ||
    L.crates.some(function (k) { return k.g.visible && me.count < k.need && Math.abs(k.x - x) < 0.8 + HALF && y < k.y + 2; });
}

function shoot() {
  if (me.shot > 0 || me.bubble) return;
  me.shot = 0.28;
  var m = bubbleMesh(); m.scale.setScalar(0.4); scene.add(m);
  shots.push({g: m, x: me.x + me.face * 0.8, y: me.y + 0.8, dir: me.face, life: 0.9});
  note(19 + Math.random() * 5, 0, 0.12, 'sine', 0.1);
}
function burst(x, y, color, n) {
  for (var i = 0; i < n && bits.length < 120; i++) {
    var m = add(scene, BOX, color || COLORS[1 + i % 12], x, y, 0, 0.2, 0.2, 0.2);
    bits.push({g: m, vx: (Math.random() - 0.5) * 9, vy: 3 + Math.random() * 8, life: 0.9 + Math.random() * 0.6});
  }
}

// ---------- bubbles and falling ----------
function fall() {
  if (me.bubbles > 0) {
    me.bubbles--;
    var m = bubbleMesh(); scene.add(m);
    me.bubble = {x0: me.x, y0: Math.max(me.y, -5), k: 0, mesh: m}; me.vx = me.vy = 0; me.ground = null;
    note(12, 0, 0.3, 'sine'); note(17, 0.15, 0.3, 'sine');
    cheer(me.bubbles ? me.bubbles + (me.bubbles === 1 ? ' bubble left!' : ' bubbles left!') : 'Last bubble used!', me.bubbles ? 'Bubble! ' + NAMES[me.bubbles] + ' left.' : 'That was your last bubble. Be careful!');
  } else {  // flops over with crosses for eyes, then the level starts again
    me.dead = 0.001; me.x = me.safeSpot.x; me.y = me.safeSpot.y; me.vx = me.vy = 0;
    hero.userData.eyes.visible = false; hero.userData.crosses.visible = true;
    note(-5, 0, 0.4, 'sine'); note(-10, 0.25, 0.6, 'sine');
    cheer('Oh no! Try again!', 'Oh no! Let’s try again!');
  }
}
function popBubble(arrived) {
  var b = me.bubble; if (!b || (!arrived && b.k < 0.85)) return;
  scene.remove(b.mesh); b.mesh.material.dispose(); me.bubble = null;
  me.x = me.safeSpot.x; me.vy = 0; me.safe = 1.5; note(16, 0, 0.1, 'square', 0.12);
}

function bumped(b) {
  me.safe = 2.5; me.vy = 8; me.ground = null;
  note(-5, 0, 0.25, 'sine'); note(-10, 0.1, 0.3, 'sine');
  if (me.count <= startCount(level)) return cheer('Boing!');
  me.count--; buildHero();
  var x = me.x - (b.x > me.x ? 2.6 : -2.6);
  if (!support(x, me.safeSpot.y)) x = me.safeSpot.x;
  var g = new T.Group(); add(g, BOX, '#ffd23f', 0, 0, 0, 0.8, 0.8, 0.8); g.position.set(x, me.safeSpot.y + 1, 0); scene.add(g);
  L.blocks.push({x: x, y: me.safeSpot.y + 1, g: g, wait: 0.9});
  cheer('Oopsie! Grab your block!');
}

function collect(b) {
  scene.remove(b.g); b.got = true; burst(b.x, b.y + 0.5, null, 16);
  if (me.count >= MAX) return;
  me.count++; buildHero(); tune([me.count, me.count + 4, me.count + 7]);
  var n = me.count;
  cheer(NAMES[n] + ' blocks!' + (n === 6 ? ' Halfway there!' : n === 10 ? ' Wow, so tall!' : n === 12 ? ' You are giant!' : ''));
}

function finish() {
  screen = 'done'; wonAt = t; unlock(level + 1);
  if (level === LEVELS) cheer('TWELVE! You did it!', 'Hooray! Twelve blocks! You did the whole adventure, Elsie!');
  else cheer('You did it!', 'You did it! You are ' + NAMES[me.count] + ' blocks!');
  tune([0, 4, 7, 12, 7, 12, 16, 19, 24], 0.13);
}

// ---------- playing ----------
function update(dt) {
  t += dt;
  if (paused) return;
  music();
  L.rafts.forEach(function (r) {
    r.k += dt * r.speed;
    var k = 0.5 - 0.5 * Math.cos(r.k), x = r.x0 + (r.x1 - r.x0) * k, y = r.y0 + (r.y1 - r.y0) * k;
    r.dx = x - r.x; r.dy = y - r.y; r.x = x; r.y = y; r.mesh.position.set(x, y - 0.3, 0);
  });
  L.jellies.forEach(function (j) { j.squash = Math.max(0, j.squash - dt * 3); j.mesh.scale.y = 0.6 - j.squash * 0.35; });
  var u = hero.userData;
  if (me.dead) {
    me.dead += dt; u.body.rotation.z = Math.min(1.5, me.dead * 4); u.body.position.y = Math.min(0.5, me.dead);
    hero.position.set(me.x, me.y, 0); hero.visible = true;
    if (me.dead > 2.4) start(level);
  } else if (me.bubble) {
    var b = me.bubble; b.k = Math.min(1, b.k + dt / 2);
    var e = b.k * b.k * (3 - 2 * b.k), top = me.safeSpot.y + 4;
    me.x = b.x0 + (me.safeSpot.x - b.x0) * e;
    me.y = e < 0.5 ? b.y0 + (top - b.y0) * e * 2 : top + (me.safeSpot.y + 1 - top) * (e * 2 - 1);
    hero.position.set(me.x, me.y, 0); hero.visible = true;
    var r = heroHeight(me.count) * 0.75 + 0.5;
    b.mesh.position.set(me.x, me.y + heroHeight(me.count) / 2, 0); b.mesh.scale.setScalar(r + Math.sin(t * 6) * 0.05);
    if (b.k >= 1) popBubble(true);
  } else walk(dt, u);

  L.blocks.forEach(function (k) {
    if (k.got) return;
    if (k.wait > 0) { k.wait -= dt; return; }
    var dx = me.x - k.x, dy = me.y + 1 - k.y, d = Math.hypot(dx, dy);
    if (screen === 'play' && !me.bubble && !me.dead && d < 3.2) { k.x += dx * Math.min(1, 6 * dt); k.y += dy * Math.min(1, 6 * dt); if (d < 1.1) collect(k); }
    k.g.position.set(k.x, k.y + Math.sin(t * 3 + k.x) * 0.15, 0); k.g.children[0].rotation.y += dt * 2;
  });
  L.crates.forEach(function (k) {
    if (k.g.visible && me.count >= k.need && Math.abs(k.x - me.x) < 1.6 && me.y < k.y + 2 && !me.bubble) {
      k.g.visible = false; burst(k.x, k.y + 1, '#c98a4a', 22); note(-8, 0, 0.2, 'square', 0.15); cheer('Smash! ' + NAMES[k.need] + ' is strong!');
    } else if (k.g.visible && me.count < k.need && Math.abs(k.x - me.x) < 2 && t - saidAt > 4) cheer('You need ' + NAMES[k.need] + '!');
  });
  L.bugs.forEach(function (bug) {
    if (bug.caught) {
      bug.caught += dt; bug.g.position.y += dt * 4; bug.g.rotation.z += dt * 3;
      if (bug.caught > 1.2 && bug.g.visible) { bug.g.visible = false; burst(bug.x, bug.g.position.y, null, 10); note(24, 0, 0.1, 'square', 0.1); }
      return;
    }
    bug.x += bug.dir * 1.4 * dt;
    if (Math.abs(bug.x - bug.home) > bug.range || !support(bug.x + bug.dir * 0.8, bug.y)) { bug.dir *= -1; bug.x += bug.dir * 0.1; }
    bug.g.position.set(bug.x, bug.y + Math.abs(Math.sin(t * 6 + bug.home)) * 0.12, 0); bug.g.rotation.y = bug.dir * 0.6;
    if (screen !== 'play' || me.bubble || me.dead) return;
    if (Math.abs(bug.x - me.x) < 1.1 && me.y < bug.y + 1.1 && me.y + heroHeight(me.count) > bug.y) {
      if (me.vy < -2 && me.y > bug.y + 0.35) { bug.caught = 0.01; me.vy = 10; tune([12, 16, 19]); }  // jumped on it
      else if (me.safe <= 0) bumped(bug);
    }
  });
  for (var i = shots.length - 1; i >= 0; i--) {
    var s = shots[i]; s.life -= dt; s.x += s.dir * 16 * dt;
    s.g.position.set(s.x, s.y + Math.sin(t * 14) * 0.1, 0);
    var hit = null;
    L.bugs.forEach(function (bug) { if (!hit && !bug.caught && Math.abs(bug.x - s.x) < 1.1 && Math.abs(bug.y + 0.6 - s.y) < 1.8) hit = bug; });
    if (hit) { hit.caught = 0.01; tune([12, 16, 19]); if (t - saidAt > 3) cheer('Pop!'); }
    if (hit || s.life <= 0) { scene.remove(s.g); s.g.material.dispose(); shots.splice(i, 1); }
  }
  for (i = bits.length - 1; i >= 0; i--) {
    var p = bits[i]; p.life -= dt; p.vy -= 18 * dt; p.g.position.x += p.vx * dt; p.g.position.y += p.vy * dt; p.g.rotation.x += dt * 6; p.g.rotation.z += dt * 4;
    if (p.life <= 0) { scene.remove(p.g); bits.splice(i, 1); }
  }
  if (screen === 'done' && Math.random() < dt * 6) burst(me.x + (Math.random() - 0.5) * 14, me.y + 4 + Math.random() * 5, null, 8);
  if (screen === 'play' && !me.bubble && !me.dead && me.x > L.end - 0.5 && me.y > L.endY - 0.5) {
    if (me.count >= goalCount(level)) finish();
    else if (t - saidAt > 4) cheer('Find the last block!', 'Go back and find your block!');
  }

  // the camera stands further off the taller she gets
  var far = 12.5 + heroHeight(me.count) * 1.5, lookY = Math.max(-1, me.bubble ? me.safeSpot.y : me.y) + 1 + heroHeight(me.count) * 0.4;
  var want = new T.Vector3(me.x + me.face * 2, lookY + 1.8, far);
  camera.position.lerp(want, Math.min(1, 4 * dt));
  camera.lookAt(camera.position.x, camera.position.y - 1.8, 0);
}

function walk(dt, u) {
  var x = screen === 'play' ? stickX() : 0;
  if (x) me.face = x > 0 ? 1 : -1;
  var grip = L.ice && me.ground ? 3.5 : me.ground ? 14 : 8;
  me.vx += (x * SPEED - me.vx) * Math.min(1, grip * dt);
  me.safe = Math.max(0, me.safe - dt); me.shot -= dt; me.buffer -= dt; me.coyote -= dt;
  if (me.ground && me.ground.raft) { me.x += me.ground.raft.dx; me.y = me.ground.raft.y; }
  var nx = Math.max(-7, Math.min(L.x - 1, me.x + me.vx * dt));
  if (wallAt(nx, me.y)) { nx = me.x; me.vx = 0; }
  // invisible rails: walking never takes her over an edge. Jumping does.
  if (me.ground && me.buffer <= 0 && !support(nx, me.y) && support(me.x, me.y)) { nx = me.x; me.vx = 0; }
  me.x = nx;
  if (me.buffer > 0 && (me.ground || me.coyote > 0)) { me.vy = JUMP; me.ground = null; me.coyote = 0; me.buffer = 0; note(7, 0, 0.18, 'sine'); note(14, 0.08, 0.2, 'sine'); }
  var all = surfaces(), under = null;
  if (me.ground) {
    all.forEach(function (s) { if (me.x >= s.x0 - 0.35 && me.x <= s.x1 + 0.35 && s.y <= me.y + 0.45 && s.y >= me.y - 1.25 && (!under || s.y > under.y)) under = s; });
    if (under) { me.y = under.y; me.ground = under; me.vy = 0; } else me.ground = null;
  }
  if (!me.ground) {
    me.vy = Math.max(-22, me.vy - GRAV * dt);
    var ny = me.y + me.vy * dt;
    if (me.vy <= 0) all.forEach(function (s) { if (me.x >= s.x0 - 0.35 && me.x <= s.x1 + 0.35 && me.y >= s.y - 0.35 && ny <= s.y && (!under || s.y > under.y)) under = s; });
    if (under) { me.ground = under; ny = under.y; me.vy = 0; me.thrown = false; }
    me.y = ny;
  }
  if (me.ground) {
    me.coyote = 0.18;
    if (!me.ground.raft && me.x > me.ground.x0 + 0.8 && me.x < me.ground.x1 - 0.8 && !L.bugs.some(function (b) { return !b.caught && Math.abs(b.x - me.x) < 3; })) me.safeSpot = {x: me.x, y: me.ground.y};
  }
  if (me.thrown) me.vx = me.thrown;  // a jelly has hold of her until she lands
  L.jellies.forEach(function (j) {
    if (Math.abs(j.x - me.x) < 1.2 && me.y < j.y + 0.7 && me.y > j.y - 0.5 && me.vy <= 0) {
      var up = j.ty - me.y + 3, vy = Math.sqrt(2 * GRAV * up), time = vy / GRAV + Math.sqrt(2 * 3 / GRAV);
      me.vy = vy; me.thrown = me.vx = (j.tx - me.x) / time; me.ground = null; me.coyote = 0; me.y += 0.3; j.squash = 1;
      tune([0, 7, 12], 0.05);
    }
  });
  if (me.y < -7) { me.thrown = 0; fall(); }

  var moving = Math.abs(me.vx) > 0.5 && me.ground;
  hero.position.set(me.x, me.y + (moving ? Math.abs(Math.sin(t * 11)) * 0.1 : 0), 0);
  u.body.rotation.y += (me.face * 0.75 - u.body.rotation.y) * Math.min(1, 10 * dt);
  u.feet.forEach(function (f, i) { f.position.z = 0.08 + (moving ? Math.sin(t * 12 + i * 3.14) * 0.3 : 0); });
  hero.visible = me.safe <= 0 || Math.floor(t * 10) % 3 > 0;
}

// ---------- words on top ----------
function text(s, x, y, size, color) {
  c.font = '900 ' + size + 'px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.lineJoin = 'round'; c.lineWidth = size / 6; c.strokeStyle = '#2b2a6b'; c.strokeText(s, x, y);
  c.fillStyle = color || '#fff'; c.fillText(s, x, y);
}
function card(x, y, w, h, color, r) {
  c.fillStyle = color; c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.fill();
}
function drawHud() {
  c.clearRect(0, 0, W, H);
  if (screen === 'title') {
    text('Elsie’s', W / 2, 120, 70, '#ff8ac4'); text('Block Adventure', W / 2, 220, 100, '#ffe135');
    text('Press A to play!', W / 2, 590 + Math.sin(t * 4) * 6, 48);
    text('Stick: walk    A: jump    B: bubbles', W / 2, 660, 26);
    if (inviteImage) { card(W - 168, H - 190, 144, 144, '#fff', 14); c.drawImage(inviteImage, W - 160, H - 182, 128, 128); text('Phone controller', W - 96, H - 24, 18); }
    return;
  }
  if (screen === 'pick') {
    c.fillStyle = '#1b1f5acc'; c.fillRect(0, 0, W, H); text('Pick a level', W / 2, 130, 70, '#ffe135');
    for (var i = 1; i <= LEVELS; i++) {
      var x = 70 + (i - 1) * 192, open = i <= unlocked(), on = i === pick, y = on ? 250 : 270;
      card(x, y, 176, 230, on ? '#ffe135' : '#ffffff44', 28);
      card(x + 10, y + 10, 156, 210, open ? THEMES[i - 1].sky : '#8b8fa8', 22);
      text(open ? goalCount(i) : '🔒', x + 88, y + 110, 90, open ? COLORS[goalCount(i)] : '#fff');
      text(i, x + 88, y + 195, 30);
    }
    text(THEMES[pick - 1].name, W / 2, 560, 46); text('Stick: choose    A: play', W / 2, 640, 28);
    return;
  }
  // number bar, bubbles left, and how far along
  card(20, 18, 12 * 40 + 24, 62, '#ffffffcc', 20);
  for (var n = 1; n <= MAX; n++) { card(34 + (n - 1) * 40, 30, 36, 38, n <= me.count ? COLORS[me.count] : '#c9cbe3', 8); text(n, 52 + (n - 1) * 40, 50, 20); }
  card(20, 90, 236, 70, '#ffffffcc', 20);
  for (var k = 0; k < BUBBLES; k++) {
    var cx = 62 + k * 74;
    c.beginPath(); c.arc(cx, 125, 27, 0, 6.283); c.fillStyle = k < me.bubbles ? '#7fd8ff' : '#d4d6e6'; c.fill(); c.lineWidth = 5; c.strokeStyle = '#2b2a6b'; c.stroke();
    if (k < me.bubbles) { c.beginPath(); c.arc(cx - 9, 116, 7, 0, 6.283); c.fillStyle = '#fff'; c.fill(); }
  }
  text(me.count, W - 90, 78, 110, COLORS[me.count]);
  card(W / 2 - 200, H - 34, 400, 16, '#ffffff99', 8); card(W / 2 - 200, H - 34, 16 + 384 * Math.max(0, Math.min(1, me.x / L.end)), 16, '#ffd23f', 8);
  if (banner && t - banner.at < 2.6) text('✨ ' + banner.text + ' ✨', W / 2, 210, 26 + 28 * Math.min(1, (t - banner.at) * 5), '#ffe135');
  if (me.bubble && me.bubble.k > 0.85) text('Press A to pop!', W / 2, 300, 34);
  if (screen === 'done' && t - wonAt > 2.5) text(level < LEVELS ? 'Press A for the next level' : 'Press A to play again', W / 2, 620, 42);
  if (paused) {
    c.fillStyle = '#1b1f5acc'; c.fillRect(0, 0, W, H); text('Paused', W / 2, 170, 84);
    ['Keep playing', 'Pick a level', 'Quit game'].forEach(function (s, i) { card(W / 2 - 240, 270 + i * 100, 480, 78, row === i ? '#ffe135' : '#ffffff33', 36); text(s, W / 2, 311 + i * 100, 40); });
  }
}

document.addEventListener('keydown', function (e) { if (!e.repeat) keys(e, 1); });
document.addEventListener('keyup', function (e) { keys(e, 0); });
function keys(e, v) {  // for keyboards
  var k = {ArrowLeft: ['x', -1], ArrowRight: ['x', 1], ArrowUp: ['y', -1], ArrowDown: ['y', 1], ' ': ['a', 1], Enter: ['a', 1], b: ['b', 1], p: ['start', 1]}[e.key];
  if (k) input('keys', k[0], v ? k[1] : 0);
}

load(1);
var before = 0;
requestAnimationFrame(function frame(now) {
  var dt = Math.min(0.04, (now - before) / 1000 || 0); before = now;
  update(dt); renderer.render(scene, camera); drawHud();
  requestAnimationFrame(frame);
});
