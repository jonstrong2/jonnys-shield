// Pepper Pig: twelve side-on levels of apples, silly creatures and a bubble gun.
var LEVELS = 12, GRAV = 30, JUMP = 14.2, SPEED = 7.5, WAIT = 6;
var view = document.getElementById('gl'), hud = document.getElementById('hud'), c = hud.getContext('2d'), W = 1280, H = 720;
hud.width = W; hud.height = H;
var renderer = new T.WebGLRenderer({canvas: view, antialias: true, powerPreference: 'high-performance'});
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
var camera = new T.PerspectiveCamera(45, W / H, 0.5, 400);

var pads = {}, scene, L, theme, hero, me, t = 0, screen = 'title', paused = false, row = 0, pick = 1, level = 1;
var shots = [], bits = [], layers = [], sky, banner = null, inviteImage = null, ac, wonAt = 0, saidAt = -9, nextNote = 0, beat = 0;

function unlocked() { try { return Math.max(1, Math.min(LEVELS, +localStorage.getItem('pepper-level') || 1)); } catch (e) { return 1; } }
function unlock(n) { try { if (n > unlocked()) localStorage.setItem('pepper-level', Math.min(LEVELS, n)); } catch (e) {} }
function say(text) {
  saidAt = t;
  if (window.TV) TV.say(text);
  else if (window.speechSynthesis) { speechSynthesis.cancel(); speechSynthesis.speak(new SpeechSynthesisUtterance(text)); }
}
function cheer(text, spoken) { banner = {text: text, at: t}; if (spoken !== '') say(spoken || text); }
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
var SONGS = [[0, 4, 7, 4, 9, 7, 4, 2, 5, 9, 12, 9, 7, 4, 2, -5], [7, 9, 12, 9, 7, 4, 0, 4, 5, 7, 9, 7, 4, 2, 0, 2], [0, 7, 4, 7, 2, 9, 5, 9, 4, 11, 7, 11, 5, 4, 2, -1], [12, 7, 9, 4, 5, 0, 2, 7, 12, 14, 16, 12, 9, 7, 4, 2]];
function music() {
  if (screen !== 'play' || paused || t < nextNote) return;
  var song = SONGS[(level - 1) % 4], n = song[beat % 16] + (level > 6 ? -3 : Math.floor(beat / 32) % 2 ? 2 : 0);
  nextNote = t + 0.26; note(n, 0, 0.3, 'sine', 0.05);
  if (beat % 4 === 0) note(song[beat % 16] - 24, 0, 0.6, 'triangle', 0.06);
  beat++;
}

// ---------- the pieces ----------
var BOX = new T.BoxGeometry(1, 1, 1), BALL = new T.SphereGeometry(1, 18, 14), LOW = new T.SphereGeometry(1, 8, 6), CONE = new T.ConeGeometry(1, 1, 12), CYL = new T.CylinderGeometry(1, 1, 1, 16), mats = {};
function mat(color) { return mats[color] || (mats[color] = new T.MeshLambertMaterial({color: color})); }
function painted(key, spec) {
  var name = 'm' + key;
  return mats[name] || (mats[name] = new T.MeshLambertMaterial({map: texture(key, 256, 256, spec === 'dress' ? PAINT.dress : PAINT[spec[0]].apply(null, spec.slice(1)))}));
}
function add(parent, geo, color, x, y, z, sx, sy, sz) {
  var m = new T.Mesh(geo, typeof color === 'string' ? mat(color) : color); m.position.set(x, y, z); m.scale.set(sx, sy === undefined ? sx : sy, sz === undefined ? sx : sz); parent.add(m); return m;
}
// a box whose texture keeps its size however long the box is
function slab(parent, w, h, d, material, x, y, z) {
  var g = new T.BoxGeometry(w, h, d), uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (var f = 0; f < 6; f++) for (var v = 0; v < 4; v++) { var i = f * 4 + v; uv.setXY(i, uv.getX(i) * dims[f][0] / 4, uv.getY(i) * dims[f][1] / 4); }
  var m = new T.Mesh(g, material); m.position.set(x, y, z); parent.add(m); return m;
}

// Pepper: a little pig who stands up, in a red spotty dress with a white collar.
var PINK = '#ffb6c9', DEEP = '#f27d9d';
function buildHero() {
  var g = new T.Group(), body = new T.Group(); g.add(body);
  var legs = [-0.22, 0.22].map(function (x) {
    var leg = new T.Group(); leg.position.set(x, 0.55, 0); body.add(leg);
    add(leg, CYL, PINK, 0, -0.2, 0, 0.11, 0.4, 0.11); add(leg, BALL, '#ffd23f', 0.06, -0.43, 0.05, 0.19, 0.13, 0.27); return leg;
  });
  add(body, new T.CylinderGeometry(0.34, 0.66, 0.9, 20), painted('dress', 'dress'), 0, 0.93, 0, 1);
  add(body, CYL, '#ffffff', 0, 1.39, 0, 0.37, 0.09, 0.37);
  var arms = [-1, 1].map(function (s) {
    var arm = new T.Group(); arm.position.set(s * 0.36, 1.25, 0); body.add(arm);
    add(arm, BALL, '#d81f2a', 0, 0, 0, 0.17); add(arm, CYL, PINK, s * 0.2, -0.18, 0, 0.08, 0.42, 0.08).rotation.z = s * 0.85; add(arm, BALL, PINK, s * 0.38, -0.33, 0, 0.12); return arm;
  });
  var head = new T.Group(); head.position.y = 2.05; body.add(head);
  add(head, BALL, PINK, 0, 0, 0, 0.66, 0.62, 0.6);
  var snout = add(head, CYL, PINK, 0, -0.1, 0.6, 0.27, 0.22, 0.2); snout.rotation.x = Math.PI / 2;
  add(head, BALL, DEEP, 0, -0.1, 0.71, 0.24, 0.17, 0.04);
  [-0.09, 0.09].forEach(function (x) { add(head, BALL, '#a83a5c', x, -0.1, 0.755, 0.042, 0.065, 0.02); });
  var eyes = new T.Group(); head.add(eyes);
  [-0.23, 0.23].forEach(function (x) { add(eyes, BALL, '#ffffff', x, 0.17, 0.51, 0.135, 0.16, 0.09); add(eyes, BALL, '#2a1830', x, 0.16, 0.59, 0.075, 0.095, 0.04); add(eyes, BALL, '#ffffff', x + 0.03, 0.2, 0.625, 0.025); add(head, BALL, '#ff8aa8', x * 1.75, -0.12, 0.43, 0.12, 0.09, 0.06); });
  var smile = add(head, new T.TorusGeometry(0.13, 0.025, 6, 12, Math.PI), '#a83a5c', 0, -0.31, 0.5, 1); smile.rotation.z = Math.PI;
  var ears = [-1, 1].map(function (s) {
    var ear = new T.Group(); ear.position.set(s * 0.38, 0.47, 0); ear.rotation.z = -s * 0.55; head.add(ear);
    add(ear, CONE, PINK, 0, 0.18, 0, 0.21, 0.46, 0.12); add(ear, CONE, DEEP, 0, 0.14, 0.06, 0.12, 0.3, 0.07); return ear;
  });
  [-1, 1].forEach(function (s) { add(head, CONE, '#e8232f', 0.05 + s * 0.17, 0.63, 0.22, 0.14, 0.3, 0.09).rotation.z = s * Math.PI / 2; });
  add(head, BALL, '#ffffff', 0.05, 0.63, 0.24, 0.08);
  var tail = add(body, new T.TorusGeometry(0.13, 0.045, 6, 16, Math.PI * 1.6), DEEP, -0.05, 0.75, -0.62, 1); tail.rotation.y = 1.2;
  var gun = new T.Group(); gun.position.set(0.42, -0.34, 0.14); arms[1].add(gun);
  add(gun, BALL, '#4cc9f0', 0, 0, 0.14, 0.13, 0.13, 0.28); add(gun, BALL, '#9b5de5', 0, 0.13, 0.02, 0.13); add(gun, CYL, '#ffd23f', 0, 0, 0.45, 0.09, 0.09, 0.09).rotation.x = Math.PI / 2;
  g.userData = {body: body, legs: legs, arms: arms, ears: ears, eyes: eyes, tail: tail};
  return g;
}

function makeFoe(kind) {
  var g = new T.Group(), parts = [];
  function eyes(y, z, s) { [-0.22, 0.22].forEach(function (x) { add(g, LOW, '#ffffff', x, y, z, s); add(g, LOW, '#14183a', x, y, z + s * 0.7, s * 0.5); }); }
  if (kind === 'frog') { var skin = painted('frogskin', ['speckle', '#5fcf4a', '#3fa832', '#8ee870']); add(g, BALL, skin, 0, 0.5, 0, 0.75, 0.5, 0.6); eyes(1, 0.35, 0.22); add(g, BALL, '#e8ffd0', 0, 0.35, 0.4, 0.45, 0.25, 0.25); [-0.6, 0.6].forEach(function (x) { add(g, BALL, skin, x, 0.15, 0.1, 0.3, 0.16, 0.45); }); }
  else if (kind === 'bee') { var fur = painted('beefur', ['stripes', '#ffd23f', '#2b2140']); add(g, BALL, fur, 0, 1, 0, 0.6, 0.5, 0.5); eyes(1.15, 0.45, 0.17); parts = [-0.45, 0.45].map(function (x) { return add(g, LOW, '#e8f6ff', x, 1.6, -0.1, 0.35, 0.07, 0.5); }); add(g, CONE, '#2b2140', -0.7, 1, 0, 0.12, 0.3, 0.12).rotation.z = Math.PI / 2; }
  else if (kind === 'snail') { add(g, BALL, painted('shell', ['stripes', '#ff924c', '#c9603a']), -0.15, 0.7, 0, 0.6, 0.6, 0.45); add(g, BALL, '#b5e655', 0.15, 0.22, 0, 0.9, 0.22, 0.4); add(g, BALL, '#b5e655', 0.75, 0.55, 0, 0.28, 0.4, 0.28); eyes(1.05, 0.3, 0.14); g.children.slice(-4).forEach(function (m) { m.position.x += 0.75; }); }
  else if (kind === 'ball') { add(g, BALL, painted('beachball', ['stripes', '#ff595e', '#ffffff']), 0, 0.65, 0, 0.65); eyes(0.85, 0.55, 0.17); [-0.3, 0.3].forEach(function (x) { add(g, LOW, '#2b2140', x, 0.08, 0.1, 0.2, 0.1, 0.28); }); }
  else if (kind === 'snowman') { var snow = painted('snowball', ['speckle', '#ffffff', '#dcecff', '#c4dcff']); add(g, BALL, snow, 0, 0.45, 0, 0.6); add(g, BALL, snow, 0, 1.2, 0, 0.42); eyes(1.3, 0.34, 0.11); add(g, CONE, '#ff924c', 0, 1.15, 0.55, 0.09, 0.35, 0.09).rotation.x = Math.PI / 2; add(g, CYL, '#2b2140', 0, 1.65, 0, 0.26, 0.3, 0.26); }
  else if (kind === 'bat') { add(g, BALL, '#8a5ad0', 0, 1.1, 0, 0.5); eyes(1.2, 0.42, 0.17); parts = [-0.8, 0.8].map(function (x) { return add(g, BALL, '#6a3fb0', x, 1.15, 0, 0.6, 0.3, 0.08); }); [-0.25, 0.25].forEach(function (x) { add(g, CONE, '#8a5ad0', x, 1.65, 0, 0.14, 0.32, 0.1); }); }
  else if (kind === 'crab') { var shell = painted('crabshell', ['speckle', '#ff6a4a', '#d8462e', '#ff9a80']); add(g, BALL, shell, 0, 0.5, 0, 0.7, 0.4, 0.5); eyes(1.05, 0.2, 0.16); [-0.2, 0.2].forEach(function (x) { add(g, CYL, '#d8462e', x, 0.85, 0.2, 0.05, 0.35, 0.05); }); parts = [-0.95, 0.95].map(function (x) { return add(g, BALL, shell, x, 0.75, 0.1, 0.28, 0.24, 0.16); }); [-0.55, -0.25, 0.25, 0.55].forEach(function (x) { add(g, CYL, '#d8462e', x, 0.12, 0.15, 0.06, 0.3, 0.06); }); }
  else { add(g, BALL, painted('alienskin', ['speckle', '#7ee0c3', '#4ab89a', '#b0f4de']), 0, 0.7, 0, 0.55, 0.65, 0.5); add(g, LOW, '#ffffff', 0, 0.95, 0.42, 0.28); add(g, LOW, '#14183a', 0, 0.95, 0.66, 0.13); add(g, CYL, '#7ee0c3', 0, 1.45, 0, 0.04, 0.4, 0.04); add(g, LOW, '#ff6fb5', 0, 1.72, 0, 0.14); }
  g.userData.parts = parts;
  return g;
}

function deco(kind, x, y) {
  var g = new T.Group(); g.position.set(x, y, -1.5); scene.add(g);
  if (kind === 'flower') { add(g, CYL, '#2e9a46', 0, 0.45, 0, 0.07, 0.9, 0.07); for (var i = 0; i < 6; i++) add(g, LOW, '#ff8fc7', Math.cos(i) * 0.28, 1 + Math.sin(i) * 0.28, 0, 0.18); add(g, LOW, '#ffd23f', 0, 1, 0.1, 0.17); }
  else if (kind === 'hay') add(g, CYL, painted('hay', ['wood', '#e8c25a', '#b58a2a']), 0, 0.6, 0, 0.8, 1.3, 0.8).rotation.z = Math.PI / 2;
  else if (kind === 'reed') for (var k = -1; k < 2; k++) { add(g, CYL, '#3f8a5a', k * 0.3, 0.8, 0, 0.05, 1.6, 0.05); add(g, CYL, '#8a5a30', k * 0.3, 1.65, 0, 0.11, 0.45, 0.11); }
  else if (kind === 'fence') for (var f = -2; f < 3; f++) add(g, BOX, painted('picket', ['wood', '#ffffff', '#c4c8d8']), f * 0.55, 0.6, 0, 0.35, 1.2, 0.12);
  else if (kind === 'lamp') { add(g, CYL, '#3a4050', 0, 1.6, 0, 0.1, 3.2, 0.1); add(g, BALL, new T.MeshBasicMaterial({color: '#fff3a0'}), 0, 3.3, 0, 0.35); }
  else if (kind === 'snowpile') { add(g, BALL, '#ffffff', 0, 0.1, 0, 1, 0.55, 0.7); add(g, BALL, '#eef6ff', 0.7, 0.05, 0, 0.6, 0.4, 0.5); }
  else if (kind === 'crystal') [['#7ff0ff', 0, 1.8], ['#ff8ae0', 0.55, 1.1], ['#fff38a', -0.5, 0.9]].forEach(function (p) { add(g, CONE, new T.MeshBasicMaterial({color: p[0], transparent: true, opacity: 0.85}), p[1], p[2] / 2, 0, 0.28, p[2], 0.28).rotation.z = -p[1] * 0.4; });
  else if (kind === 'umbrella') { add(g, CYL, '#ffffff', 0, 1.1, 0, 0.06, 2.2, 0.06); add(g, CONE, painted('parasol', ['stripes', '#ff595e', '#ffffff']), 0, 2.35, 0, 1.3, 0.75, 1.3); add(g, BALL, '#ffd23f', 1, 0.25, 0.2, 0.28); }
  else if (kind === 'lolly') { add(g, CYL, '#ffffff', 0, 0.9, 0, 0.08, 1.8, 0.08); add(g, CYL, painted('lolly', ['stripes', '#ff4fa3', '#fff3b0']), 0, 2.2, 0, 0.75, 0.2, 0.75).rotation.x = Math.PI / 2; }
  else if (kind === 'pumpkin') { add(g, BALL, painted('pumpkin', ['stripes', '#ff8c1a', '#e8700a']), 0, 0.45, 0, 0.7, 0.55, 0.6); add(g, CYL, '#4a7a2a', 0, 1.05, 0, 0.1, 0.3, 0.1); }
  else if (kind === 'balloons') [['#ff595e', -0.4, 2.2], ['#4cc9f0', 0.45, 2.6], ['#ffd23f', 0.1, 3.1]].forEach(function (p) { add(g, CYL, '#ffffff', p[1] / 2, p[2] / 2, 0, 0.02, p[2], 0.02).rotation.z = -p[1] / p[2]; add(g, BALL, p[0], p[1], p[2], 0.45, 0.55, 0.45); });
  else { add(g, CYL, '#d6d8e8', 0, 1.1, 0, 0.06, 2.2, 0.06); add(g, BOX, '#e8232f', 0.55, 1.9, 0, 1.05, 0.65, 0.06); }
  return g;
}

function appleMesh() {
  var g = new T.Group();
  add(g, BALL, painted('apple', ['speckle', '#e8232f', '#c4121f', '#ff5a5a']), 0, 0, 0, 0.42, 0.4, 0.42);
  add(g, CYL, '#7a4a26', 0, 0.46, 0, 0.05, 0.22, 0.05); add(g, LOW, '#4fbf3a', 0.18, 0.48, 0, 0.2, 0.07, 0.12).rotation.z = 0.4;
  add(g, LOW, '#ffffff', -0.15, 0.13, 0.36, 0.08);
  return g;
}

function load(n) {
  level = n; L = makeLevel(n); theme = THEMES[n - 1];
  scene = new T.Scene(); scene.fog = new T.Fog(theme.sky[1], 46, 110);
  scene.add(new T.HemisphereLight('#ffffff', theme.cave || theme.stars ? '#6a5aa8' : '#8a7a6a', theme.cave ? 1 : 0.85));
  var sun = new T.DirectionalLight('#fff2d0', 0.6); sun.position.set(-4, 8, 7); scene.add(sun);
  // the sky and two painted layers follow the camera and slide at different speeds
  sky = add(scene, new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({map: skyTexture(theme), fog: false, depthWrite: false}), 0, 0, -60, 150, 86, 1); sky.renderOrder = -3;
  layers = [false, true].map(function (near, i) {
    var tex = strip('strip' + n + near, theme, near).clone(); tex.needsUpdate = true; tex.repeat.set(near ? 2.4 : 2, 1);
    var m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({map: tex, transparent: true, depthWrite: false, fog: false, opacity: near ? 1 : 0.85}));
    m.scale.set(near ? 90 : 120, near ? 15 : 24, 1); m.position.z = near ? -12 : -30; m.renderOrder = near ? -1 : -2; scene.add(m);
    return {mesh: m, tex: tex, near: near};
  });
  var top = painted('top' + n, theme.top), side = painted('side' + n, theme.side), plank = painted('plank' + n, theme.plank);
  L.ground.forEach(function (g) {
    var w = g.x1 - g.x0, x = (g.x0 + g.x1) / 2;
    g.meshes = [slab(scene, w, 12, 3.4, side, x, g.y - 6.4, 0), slab(scene, w + 0.12, 0.55, 3.8, top, x, g.y - 0.27, 0)];
  });
  L.ledges.forEach(function (l) { slab(scene, l.x1 - l.x0, 0.55, 2.4, plank, (l.x0 + l.x1) / 2, l.y - 0.28, 0); });
  L.rafts.forEach(function (r) { r.mesh = slab(scene, r.w, 0.6, 3, plank, r.x0, r.y0 - 0.3, 0); r.x = r.x0; r.y = r.y0; r.k = 0; r.dx = 0; });
  L.springs.forEach(function (j) { j.g = new T.Group(); j.g.position.set(j.x, j.y, 0); add(j.g, CYL, '#9aa0b0', 0, 0.2, 0, 0.55, 0.4, 0.55); add(j.g, CYL, painted('spring', ['stripes', '#ff4fa3', '#ffd23f']), 0, 0.5, 0, 1.15, 0.28, 1.15); scene.add(j.g); j.squash = 0; });
  L.muds.forEach(function (m) { add(scene, CYL, painted('mud', ['speckle', '#7a4a2a', '#5c341c', '#9a6840']), (m.x0 + m.x1) / 2, m.y + 0.02, 0, (m.x1 - m.x0) / 2, 0.08, 1.6); });
  L.decos = [];
  L.ground.forEach(function (g) { for (var x = g.x0 + 2.5; x < g.x1 - 2; x += 8.5) L.decos.push(deco(theme.deco, x, g.y)); });
  L.apples.forEach(function (a) { a.g = appleMesh(); a.g.position.set(a.x, a.y, 0); scene.add(a.g); });
  L.foes.forEach(function (f) { f.g = makeFoe(f.kind); f.g.position.set(f.x, f.y, 0); scene.add(f.g); f.home = f.x; f.dir = -1; f.gone = 0; });
  if (theme.water) { var sea = slab(scene, L.x + 80, 1, 30, painted('water' + n, ['stripes', theme.water, '#5fb0f0']), L.x / 2, L.low - 7, -6); sea.material.transparent = true; sea.material.opacity = 0.92; }
  // home at the end
  var house = new T.Group(); house.position.set(L.end + 2.5, L.endY, -1.2); scene.add(house);
  add(house, BOX, painted('homewall', ['brick', '#ffd27a', '#fff3d8', '#f4be5a']), 0, 1.7, 0, 4, 3.4, 1.4);
  add(house, CONE, painted('homeroof', ['brick', '#e8232f', '#ffb0a0', '#c4121f']), 0, 4.55, 0, 3.4, 2.3, 1.4).rotation.y = Math.PI / 4;
  add(house, BOX, painted('door', ['wood', '#8a5ad0', '#5a3a90']), -0.9, 1.1, 0.72, 1.2, 2.2, 0.1); add(house, BALL, '#ffd23f', -0.55, 1.1, 0.82, 0.11);
  [0.9].forEach(function (x) { add(house, BOX, new T.MeshBasicMaterial({color: '#fff3a0'}), x, 2, 0.72, 1.1, 1.1, 0.1); add(house, BOX, '#ffffff', x, 2, 0.8, 0.1, 1.1, 0.05); add(house, BOX, '#ffffff', x, 2, 0.8, 1.1, 0.1, 0.05); });
  me = {x: 0, y: 0, vx: 0, vy: 0, face: 1, ground: null, coyote: 0, buffer: 0, safe: 0, safeSpot: {x: 0, y: 0}, bubble: null, shot: 0, apples: 0, thrown: 0};
  shots = []; bits = [];
  hero = buildHero(); scene.add(hero);
  camera.position.set(0, 4, 17); frameView(1);
}

function start(n) {
  load(n); screen = 'play'; paused = false;
  cheer(theme.name, (n === 1 ? 'Hi Elsie! This is Pepper. ' : '') + theme.name + '! Let’s find apples!');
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
      if (screen === 'pick') { pick = Math.max(1, Math.min(unlocked(), pick + (control === 'x' ? dir : dir * 6))); note(9, 0, 0.1, 'sine'); }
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
  if (control === 'a') { if (me.bubble) popBubble(); else me.buffer = 0.18; }
  if (control === 'b') shoot();
}
function leave(id) { delete pads[id]; }
function freeze() { if (screen === 'play') { paused = true; row = 0; } }
function thaw() {}
function back() { if (screen === 'play') { paused = !paused; row = 0; } else if (screen === 'pick') screen = 'title'; return 'stay'; }  // hold Back to leave
function invite(picture) { var img = new Image(); img.onload = function () { inviteImage = img; }; img.src = picture; }
function held(k) { for (var id in pads) if (pads[id][k]) return true; return false; }
function stickX() { var x = 0; for (var id in pads) if (Math.abs(pads[id].x) > Math.abs(x)) x = pads[id].x; return Math.abs(x) > 0.2 ? x : 0; }

// ---------- what is under her feet ----------
var HALF = 0.45;
function surfaces() { return L.ground.concat(L.ledges, L.rafts.map(function (r) { return {x0: r.x - r.w / 2, x1: r.x + r.w / 2, y: r.y, raft: r}; })); }
function on(s, x) { return x >= s.x0 - 0.35 && x <= s.x1 + 0.35; }
function support(x, y) { return surfaces().some(function (s) { return on(s, x) && s.y <= y + 0.45 && s.y >= y - 1.25; }); }
function wallAt(x, y) { return L.ground.some(function (g) { return g.y > y + 0.45 && x + HALF > g.x0 && x - HALF < g.x1; }); }

function shoot() {
  if (me.shot > 0 || me.bubble) return;
  me.shot = 0.3;
  var m = new T.Mesh(BALL, new T.MeshBasicMaterial({color: '#dff8ff', transparent: true, opacity: 0.55, depthWrite: false})); m.scale.setScalar(0.42); scene.add(m);
  add(m, LOW, new T.MeshBasicMaterial({color: '#ffffff'}), -0.3, 0.45, 0.8, 0.18);
  shots.push({g: m, x: me.x + me.face * 0.9, y: me.y + 1, dir: me.face, life: 0.95});
  note(19 + Math.random() * 5, 0, 0.12, 'sine', 0.1);
}
function burst(x, y, color, n) {
  for (var i = 0; i < n && bits.length < 90; i++) {
    var m = add(scene, BOX, color || ['#ff595e', '#ffd23f', '#4cc9f0', '#8ac926', '#ff6fb5'][i % 5], x, y, 0.3, 0.18);
    bits.push({g: m, vx: (Math.random() - 0.5) * 9, vy: 3 + Math.random() * 7, life: 0.8 + Math.random() * 0.5});
  }
}

// ---------- the floating bubble ----------
// A fall is never the end: she floats back over the last safe spot. Pop it in time and carry on;
// if not, the bubble takes her all the way to the start.
function fall() {
  var m = new T.Mesh(BALL, new T.MeshBasicMaterial({color: '#dff8ff', transparent: true, opacity: 0.32, depthWrite: false})); scene.add(m);
  me.bubble = {mesh: m, x0: me.x, y0: Math.max(me.y, me.safeSpot.y - 6), k: 0, wait: WAIT, home: false};
  me.vx = me.vy = me.thrown = 0; me.ground = null;
  note(12, 0, 0.3, 'sine'); note(17, 0.15, 0.3, 'sine');
  banner = null; say('Pop the bubble!');
}
function popBubble() {
  var b = me.bubble; if (!b || (!b.home && b.k < 0.7)) return;
  scene.remove(b.mesh); b.mesh.material.dispose(); me.bubble = null;
  if (!b.home) me.x = me.safeSpot.x;
  else {  // popped on the way back: drop onto the ground under her, or the nearest bit behind
    var g = behind(me.x);
    me.x = Math.max(g.x0 + 1, Math.min(g.x1 - 1, me.x)); me.y = Math.max(me.y, g.y + 0.3); me.safeSpot = {x: me.x, y: g.y};
  }
  me.vy = 0; me.safe = 1.5; burst(me.x, me.y + 1.2, '#dff8ff', 14); note(16, 0, 0.1, 'square', 0.12);
}
// the last piece of ground that starts at or before x
function behind(x) { var best = L.ground[0]; L.ground.forEach(function (g) { if (g.x0 + 0.5 <= x) best = g; }); return best; }
function float(dt) {
  var b = me.bubble, to = me.safeSpot;
  if (b.home) {  // drifts back over the whole level, slowly enough to pop wherever she likes
    b.k = Math.min(1, b.k + dt / b.time);
    me.x = b.x0 * (1 - b.k);
    me.y += (behind(me.x).y + 3 + Math.sin(t * 4) * 0.25 - me.y) * Math.min(1, 3 * dt);
    if (b.k >= 1) { popBubble(); return; }
  } else {
    b.k = Math.min(1, b.k + dt / 1.5);
    var e = b.k * b.k * (3 - 2 * b.k), over = Math.max(b.y0, to.y) + 4;
    me.x = b.x0 + (to.x - b.x0) * e;
    me.y = e < 0.5 ? b.y0 + (over - b.y0) * e * 2 : over + (to.y + 1.5 - over) * (e * 2 - 1);
    if (b.k >= 1) {
      me.y += Math.sin(t * 4) * 0.2; b.wait -= dt;
      if (b.wait <= 0) { b.home = true; b.x0 = me.x; b.k = 0; b.time = Math.max(3, Math.min(14, me.x / 25)); cheer('Back we go!', 'Whee! Press A to hop out!'); }
    }
  }
  b.mesh.position.set(me.x, me.y + 1.3, 0); b.mesh.scale.setScalar(1.85 + Math.sin(t * 6) * 0.06);
}

function collect(a) {
  a.got = true; scene.remove(a.g); me.apples++; burst(a.x, a.y, null, 6);
  note([0, 4, 7, 12][me.apples % 4] + 12, 0, 0.15, 'sine', 0.14);
  if (me.apples % 10 === 0) { tune([0, 4, 7, 12]); cheer(me.apples + ' apples!'); }
}
function zap(f) { if (f.gone) return; f.gone = 0.01; tune([12, 16, 19]); if (t - saidAt > 3) cheer(['Pop!', 'Got one!', 'Bye bye!'][Math.floor(Math.random() * 3)]); }
function finish() {
  screen = 'done'; wonAt = t; unlock(level + 1);
  if (level === LEVELS) cheer('You did them all!', 'Hooray Elsie! You and Pepper did every level! You found ' + me.apples + ' apples!');
  else cheer('Home!', 'You made it home! ' + me.apples + ' apples!');
  tune([0, 4, 7, 12, 7, 12, 16, 19, 24], 0.13);
}

// ---------- playing ----------
function update(dt) {
  t += dt;
  if (paused) return;
  music();
  L.rafts.forEach(function (r) {
    r.k += dt * r.speed;
    var k = 0.5 - 0.5 * Math.cos(r.k), x = r.x0 + (r.x1 - r.x0) * k, y = r.y0 + (r.y1 - r.y0) * k - Math.sin(k * 3.14159) * r.dip;
    r.dx = x - r.x; r.x = x; r.y = y; r.mesh.position.set(x, y - 0.3, 0);
  });
  L.springs.forEach(function (j) { j.squash = Math.max(0, j.squash - dt * 3); j.g.scale.y = 1 - j.squash * 0.5; });
  var u = hero.userData, moving = false;
  if (me.bubble) float(dt); else moving = walk(dt);

  // held buttons keep the bubble gun going
  if (screen === 'play' && held('b') && !me.bubble) shoot();
  me.shot -= dt;
  L.apples.forEach(function (a) {
    if (a.got) return;
    a.g.visible = Math.abs(a.x - me.x) < 30; if (!a.g.visible) return;
    a.g.position.y = a.y + Math.sin(t * 3 + a.x) * 0.14; a.g.rotation.y = Math.sin(t * 2 + a.x) * 0.6;
    if (screen === 'play' && !me.bubble && Math.abs(a.x - me.x) < 1.2 && a.y > me.y - 0.8 && a.y < me.y + 3.2) collect(a);
  });
  L.foes.forEach(function (f) {
    if (f.gone) {  // floats off in a bubble and pops
      if (f.gone > 9) return;
      f.gone += dt; f.g.position.y += dt * 3.5; f.g.rotation.z += dt * 4; f.g.scale.setScalar(Math.max(0.1, 1 - f.gone * 0.4));
      if (f.gone > 1.1) { f.g.visible = false; burst(f.x, f.g.position.y, null, 8); note(24, 0, 0.1, 'square', 0.08); f.gone = 10; }
      return;
    }
    f.g.visible = Math.abs(f.x - me.x) < 34; if (!f.g.visible) return;
    var fly = f.kind === 'bee' || f.kind === 'bat';
    f.x += f.dir * (f.kind === 'snail' ? 0.8 : 1.6) * dt;
    if (Math.abs(f.x - f.home) > f.range) { f.dir = f.x > f.home ? -1 : 1; }
    var hop = f.kind === 'frog' || f.kind === 'alien' || f.kind === 'ball' ? Math.abs(Math.sin(t * 3 + f.home)) * 0.8 : fly ? Math.sin(t * 3 + f.home) * 0.35 : 0;
    f.g.position.set(f.x, f.y + hop, 0); f.g.rotation.y = f.dir * 0.7;
    if (f.kind === 'ball') f.g.rotation.z = Math.sin(t * 6) * 0.2;
    f.g.userData.parts.forEach(function (p, i) { p.rotation.z = (i ? 1 : -1) * Math.sin(t * 18) * 0.6; });
    if (screen !== 'play' || me.bubble) return;
    var top = f.y + hop + (fly ? 1.5 : 1.1);
    if (Math.abs(f.x - me.x) < 1.15 && me.y < top && me.y + 2.4 > f.y + hop + (fly ? 0.6 : 0)) {
      if (me.vy < -1 && me.y > f.y + hop + 0.35) { zap(f); me.vy = 11; note(2, 0, 0.15, 'square', 0.15); }  // boing, right on its head
      else if (me.safe <= 0) {  // a harmless bump: she bounces back and drops nothing
        me.safe = 2; me.vy = 6; me.ground = null; var back = me.x < f.x ? -1.5 : 1.5;
        if (support(me.x + back, me.safeSpot.y) && !wallAt(me.x + back, me.y)) me.x += back;
        note(-5, 0, 0.25, 'sine'); note(-10, 0.1, 0.3, 'sine'); cheer('Oof!', '');
      }
    }
  });
  for (var i = shots.length - 1; i >= 0; i--) {
    var s = shots[i]; s.life -= dt; s.x += s.dir * 17 * dt;
    s.g.position.set(s.x, s.y + Math.sin(t * 14) * 0.1, 0);
    var hit = null;
    L.foes.forEach(function (f) { if (!hit && !f.gone && Math.abs(f.x - s.x) < 1.2 && s.y > f.y - 0.8 && s.y < f.y + 3) hit = f; });
    if (hit) zap(hit);
    if (hit || s.life <= 0) { scene.remove(s.g); s.g.material.dispose(); shots.splice(i, 1); }
  }
  for (i = bits.length - 1; i >= 0; i--) {
    var p = bits[i]; p.life -= dt; p.vy -= 18 * dt; p.g.position.x += p.vx * dt; p.g.position.y += p.vy * dt; p.g.rotation.x += dt * 6; p.g.rotation.z += dt * 4;
    if (p.life <= 0) { scene.remove(p.g); bits.splice(i, 1); }
  }
  if (screen === 'done' && Math.random() < dt * 6) burst(me.x + (Math.random() - 0.5) * 14, me.y + 4 + Math.random() * 5, null, 8);
  if (screen === 'play' && !me.bubble && me.x > L.end - 0.5 && me.y > L.endY - 0.5) finish();

  // Pepper herself
  hero.position.set(me.x, me.y + (moving ? Math.abs(Math.sin(t * 11)) * 0.12 : 0), 0);
  u.body.rotation.y += ((screen === 'done' ? 0 : me.face * 0.8) - u.body.rotation.y) * Math.min(1, 10 * dt);
  var air = !me.ground;
  u.legs.forEach(function (l, i) { l.rotation.x = moving ? Math.sin(t * 12 + i * 3.14) * 0.8 : air ? (i ? 0.4 : -0.5) : 0; });
  u.arms[0].rotation.x = moving ? Math.sin(t * 12) * 0.6 : 0; u.arms[0].rotation.z = screen === 'done' ? -1.6 - Math.sin(t * 8) * 0.4 : air ? -0.9 : 0;
  u.arms[1].rotation.x = -0.15; u.arms[1].rotation.z = screen === 'done' ? 1.6 + Math.sin(t * 8) * 0.4 : 0;
  u.ears.forEach(function (e, i) { e.rotation.x = Math.sin(t * (moving ? 11 : 2.5) + i) * (moving ? 0.16 : 0.05) - (air ? 0.25 : 0); });
  u.eyes.scale.y = (t % 3.5) < 0.12 ? 0.15 : 1; u.eyes.position.y = (t % 3.5) < 0.12 ? 0.14 : 0;
  u.tail.rotation.z = Math.sin(t * 5) * 0.3;
  hero.visible = me.safe <= 0 || !!me.bubble || Math.floor(t * 10) % 3 > 0;
  frameView(Math.min(1, (me.bubble && me.bubble.home ? 14 : 4) * dt));
}

// the camera walks along with her; the painted layers slide past behind
function frameView(ease) {
  var lookY = (me.bubble && me.bubble.home ? me.y - 3 : me.bubble ? me.safeSpot.y : Math.max(me.y, me.safeSpot.y - 5)) + 2.2;
  camera.position.lerp(new T.Vector3(me.x + me.face * 2.5, lookY + 1.6, 16), ease);
  camera.lookAt(camera.position.x, camera.position.y - 1.6, 0);
  var cx = camera.position.x, cy = camera.position.y;
  sky.position.set(cx, cy, -60);
  layers.forEach(function (l) {
    l.mesh.position.x = cx; l.mesh.position.y = l.near ? cy - 4.5 : cy - 1;
    l.tex.offset.x = cx * (l.near ? 0.014 : 0.005);
  });
}

function walk(dt) {
  var x = screen === 'play' ? stickX() : 0;
  if (x) me.face = x > 0 ? 1 : -1;
  var mud = me.ground && L.muds.some(function (m) { return me.x > m.x0 && me.x < m.x1 && Math.abs(me.y - m.y) < 0.3; });
  var grip = theme.ice && me.ground ? 3.5 : me.ground ? 14 : 8;
  me.vx += (x * (theme.grav && !me.ground ? 5.6 : SPEED) - me.vx) * Math.min(1, grip * dt);
  me.safe = Math.max(0, me.safe - dt); me.buffer -= dt; me.coyote -= dt;
  if (mud && Math.abs(me.vx) > 3 && Math.random() < dt * 9) { burst(me.x, me.y + 0.3, '#7a4a2a', 3); note(-12 + Math.random() * 4, 0, 0.08, 'sine', 0.12); }
  if (me.ground && me.ground.raft) { me.x += me.ground.raft.dx; me.y = me.ground.raft.y; }
  var nx = Math.max(-7, Math.min(L.x - 1, me.x + me.vx * dt));
  if (wallAt(nx, me.y)) { nx = me.x; me.vx = 0; }
  // invisible rails: walking never takes her over an edge. Jumping does.
  if (me.ground && me.buffer <= 0 && !support(nx, me.y) && support(me.x, me.y)) { nx = me.x; me.vx = 0; }
  me.x = nx;
  var grav = theme.grav || GRAV;
  if (me.buffer > 0 && (me.ground || me.coyote > 0)) { me.vy = theme.grav ? 11 : JUMP; me.ground = null; me.coyote = 0; me.buffer = 0; note(7, 0, 0.18, 'sine'); note(14, 0.08, 0.2, 'sine'); }
  var all = surfaces(), under = null;
  if (me.ground) {
    all.forEach(function (s) { if (on(s, me.x) && s.y <= me.y + 0.45 && s.y >= me.y - 1.25 && (!under || s.y > under.y)) under = s; });
    if (under) { me.y = under.y; me.ground = under; me.vy = 0; } else me.ground = null;
  }
  if (!me.ground) {
    me.vy = Math.max(-22, me.vy - grav * dt);
    var ny = me.y + me.vy * dt;
    if (me.vy <= 0) all.forEach(function (s) { if (on(s, me.x) && me.y >= s.y - 0.35 && ny <= s.y && (!under || s.y > under.y)) under = s; });
    if (under) { me.ground = under; ny = under.y; me.vy = 0; me.thrown = 0; }
    me.y = ny;
  }
  if (me.ground) {
    me.coyote = 0.2;
    if (!me.ground.raft && me.x > me.ground.x0 + 0.9 && me.x < me.ground.x1 - 0.9 && !L.foes.some(function (f) { return !f.gone && Math.abs(f.x - me.x) < 3; })) me.safeSpot = {x: me.x, y: me.ground.y};
  }
  if (me.thrown) me.vx = me.thrown;  // a spring has hold of her until she lands
  L.springs.forEach(function (j) {
    if (Math.abs(j.x - me.x) < 1.2 && me.y < j.y + 0.7 && me.y > j.y - 0.5 && me.vy <= 0) {
      var up = Math.max(j.ty - me.y, 0) + 3.5, vy = Math.sqrt(2 * grav * up), time = vy / grav + Math.sqrt(2 * (me.y + up - j.ty) / grav);
      me.y += 0.3; me.vy = vy; me.thrown = me.vx = (j.tx - me.x) / time; me.ground = null; me.coyote = 0; j.squash = 1;
      tune([0, 7, 12], 0.05);
    }
  });
  if (me.y < L.low - 8 || (me.vy < 0 && me.y < me.safeSpot.y - 9)) fall();
  return Math.abs(me.vx) > 0.5 && !!me.ground;
}

// ---------- words on top ----------
function text(s, x, y, size, color) {
  c.font = '900 ' + size + 'px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.lineJoin = 'round'; c.lineWidth = size / 6; c.strokeStyle = '#5a1f3f'; c.strokeText(s, x, y);
  c.fillStyle = color || '#fff'; c.fillText(s, x, y);
}
function card(x, y, w, h, color, r) {
  c.fillStyle = color; c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.fill();
}
function appleIcon(x, y, r) {
  c.fillStyle = '#e8232f'; c.beginPath(); c.arc(x - r * 0.3, y, r * 0.8, 0, 6.283); c.arc(x + r * 0.3, y, r * 0.8, 0, 6.283); c.fill();
  c.strokeStyle = '#7a4a26'; c.lineWidth = 5; c.beginPath(); c.moveTo(x, y - r * 0.7); c.lineTo(x + r * 0.2, y - r * 1.3); c.stroke();
  c.fillStyle = '#4fbf3a'; c.beginPath(); c.ellipse(x + r * 0.55, y - r * 1.05, r * 0.4, r * 0.2, -0.4, 0, 6.283); c.fill();
}
function drawHud() {
  c.clearRect(0, 0, W, H);
  if (screen === 'title') {
    text('Pepper Pig', W / 2, 130, 110, '#ff8ab0');
    text('Press A to play!', W / 2, 610 + Math.sin(t * 4) * 6, 48);
    text('Stick: walk    A: jump    B: bubble gun', W / 2, 674, 26);
    if (inviteImage) { card(W - 168, H - 190, 144, 144, '#fff', 14); c.drawImage(inviteImage, W - 160, H - 182, 128, 128); text('Phone controller', W - 96, H - 24, 18); }
    return;
  }
  if (screen === 'pick') {
    c.fillStyle = '#3a1f4acc'; c.fillRect(0, 0, W, H); text('Pick a level', W / 2, 90, 64, '#ffe135');
    for (var i = 1; i <= LEVELS; i++) {
      var x = 42 + ((i - 1) % 6) * 204, y = 160 + Math.floor((i - 1) / 6) * 225, open = i <= unlocked(), sel = i === pick;
      card(x - (sel ? 8 : 0), y - (sel ? 8 : 0), 180 + (sel ? 16 : 0), 200 + (sel ? 16 : 0), sel ? '#ffe135' : '#ffffff33', 28);
      card(x + 8, y + 8, 164, 184, open ? THEMES[i - 1].sky[0] : '#8b8fa8', 22);
      text(open ? i : '🔒', x + 90, y + 78, 80);
      text(THEMES[i - 1].name, x + 90, y + 162, 18);
    }
    text('Stick: choose    A: play', W / 2, 660, 28);
    return;
  }
  card(20, 18, 190, 76, '#ffffffd8', 34); appleIcon(66, 62, 22); text(me.apples, 142, 57, 46, '#ff595e');
  card(W / 2 - 220, H - 34, 440, 16, '#ffffffaa', 8); card(W / 2 - 220, H - 34, 16 + 424 * Math.max(0, Math.min(1, me.x / L.end)), 16, '#ff8ab0', 8);
  if (banner && t - banner.at < 2.4) text('✨ ' + banner.text + ' ✨', W / 2, 150, 24 + 26 * Math.min(1, (t - banner.at) * 5), '#ffe135');
  var b = me.bubble;
  if (b && (b.home || b.k >= 0.7)) {
    text('Press A to pop!', W / 2, 175 + Math.sin(t * 6) * 4, 48);
    if (!b.home) c.beginPath(), c.arc(W / 2, 240, 30, -1.571, -1.571 + 6.283 * Math.max(0, b.wait / WAIT)), c.lineWidth = 12, c.strokeStyle = '#7fd8ff', c.stroke();
  }
  if (screen === 'done' && t - wonAt > 2.5) text(level < LEVELS ? 'Press A for the next level' : 'Press A to play again', W / 2, 620, 42);
  if (paused) {
    c.fillStyle = '#3a1f4acc'; c.fillRect(0, 0, W, H); text('Paused', W / 2, 170, 84);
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
