// Kids Pop Demon Slayers: original singers, silly demons and stages, all built from simple shapes.
var T = THREE;
var BALL = new T.SphereGeometry(1, 18, 14), LOW = new T.SphereGeometry(1, 9, 7), BOX = new T.BoxGeometry(1, 1, 1),
  CONE = new T.ConeGeometry(1, 1, 14), CYL = new T.CylinderGeometry(1, 1, 1, 18), RING = new T.TorusGeometry(1, 0.09, 8, 36), MATS = {};
function mat(c) { return MATS[c] || (MATS[c] = new T.MeshLambertMaterial({color: c})); }
function glow(c, o) { var k = c + '|' + (o || 1); return MATS[k] || (MATS[k] = new T.MeshBasicMaterial({color: c, transparent: !!o, opacity: o || 1, depthWrite: !o})); }
function add(p, geo, c, x, y, z, sx, sy, sz) {
  var m = new T.Mesh(geo, typeof c === 'string' ? mat(c) : c);
  m.position.set(x, y, z); m.scale.set(sx, sy === undefined ? sx : sy, sz === undefined ? sx : sz); p.add(m); return m;
}

var SINGERS = [
  {name: 'Lumi', main: '#9b5de5', trim: '#ffd23f', hair: '#5a2ea6', style: 'pony', tool: 'mic'},
  {name: 'Zizi', main: '#ff4fa3', trim: '#4cc9f0', hair: '#ff7ac0', style: 'buns', tool: 'sticks'},
  {name: 'Koko', main: '#18c7b8', trim: '#ff924c', hair: '#123c69', style: 'bob', tool: 'fan'}];
// jackets unlocked by finishing tours
var OUTFITS = [null, '#ffd23f', '#ffffff', '#ff595e', '#7bdc4a', '#222244'];

function buildSinger(i, outfit) {
  var s = SINGERS[i], main = OUTFITS[outfit] || s.main, g = new T.Group(), body = new T.Group(), skin = '#ffd7b5';
  g.add(body);
  var legs = [-0.2, 0.2].map(function (x) {
    var l = new T.Group(); l.position.set(x, 0.55, 0); body.add(l);
    add(l, CYL, skin, 0, -0.17, 0, 0.1, 0.34, 0.1); add(l, CYL, '#ffffff', 0, -0.39, 0, 0.13, 0.16, 0.13); add(l, BALL, s.trim, 0, -0.48, 0.06, 0.16, 0.11, 0.23); return l;
  });
  add(body, new T.CylinderGeometry(0.3, 0.55, 0.4, 18), s.trim, 0, 0.72, 0, 1);
  add(body, new T.CylinderGeometry(0.26, 0.36, 0.52, 18), main, 0, 1.15, 0, 1);
  add(body, BALL, glow('#ffffff'), 0, 1.22, 0.31, 0.08);
  var arms = [-1, 1].map(function (d) {
    var a = new T.Group(); a.position.set(d * 0.3, 1.32, 0); body.add(a);
    add(a, BALL, main, 0, 0, 0, 0.14); add(a, CYL, skin, d * 0.13, -0.2, 0, 0.075, 0.38, 0.075).rotation.z = d * 0.6; add(a, BALL, skin, d * 0.25, -0.37, 0, 0.11); return a;
  });
  var hand = new T.Group(); hand.position.set(0.28, -0.33, 0.12); arms[1].add(hand);
  if (s.tool === 'mic') { add(hand, CYL, '#333355', 0, 0.06, 0, 0.05, 0.34, 0.05); add(hand, BALL, glow(s.trim), 0, 0.28, 0, 0.13); }
  else if (s.tool === 'sticks') { [-0.08, 0.1].forEach(function (x) { add(hand, CYL, glow('#7ff0ff'), x, 0.22, 0, 0.035, 0.6, 0.035).rotation.z = -x * 2.5; }); }
  else { var f = add(hand, new T.CircleGeometry(0.38, 18, 0, Math.PI), new T.MeshBasicMaterial({color: s.trim, side: T.DoubleSide}), 0, 0.08, 0, 1); f.rotation.z = -0.2; }
  var head = new T.Group(); head.position.y = 1.92; body.add(head);
  add(head, BALL, skin, 0, 0, 0, 0.54, 0.52, 0.5);
  add(head, BALL, s.hair, 0, 0.13, -0.09, 0.59, 0.53, 0.53);
  [-0.26, 0.03, 0.3].forEach(function (x, k) { add(head, BALL, s.hair, x, 0.4 - (k === 2 ? 0.04 : 0), 0.28, 0.24, 0.15, 0.2); });
  [-0.18, 0.18].forEach(function (x) {
    add(head, BALL, '#ffffff', x, -0.01, 0.44, 0.115, 0.14, 0.07); add(head, BALL, '#2a1650', x, -0.02, 0.5, 0.072, 0.095, 0.035); add(head, BALL, glow('#ffffff'), x + 0.03, 0.025, 0.535, 0.025);
    add(head, BALL, '#ff9eb5', x * 1.9, -0.17, 0.39, 0.09, 0.055, 0.04);
  });
  add(head, new T.TorusGeometry(0.09, 0.022, 6, 12, Math.PI), '#b0305c', 0, -0.2, 0.47, 1).rotation.z = Math.PI;
  var tails = new T.Group(); head.add(tails);
  if (s.style === 'pony') { add(tails, BALL, s.hair, 0, 0.35, -0.55, 0.26); add(tails, BALL, s.hair, 0, -0.05, -0.75, 0.24, 0.4, 0.22); add(tails, BALL, s.hair, 0, -0.55, -0.74, 0.17, 0.3, 0.15); add(head, RING, s.trim, 0, 0.38, -0.47, 0.18); }
  else if (s.style === 'buns') [-1, 1].forEach(function (d) { add(tails, BALL, s.hair, d * 0.48, 0.48, -0.05, 0.25); add(head, RING, s.trim, d * 0.4, 0.37, -0.02, 0.15).rotation.y = Math.PI / 2; });
  else { [-1, 1].forEach(function (d) { add(tails, BALL, s.hair, d * 0.46, -0.12, -0.04, 0.18, 0.42, 0.34); }); add(head, BOX, s.trim, 0.3, 0.42, 0.34, 0.2, 0.08, 0.08).rotation.z = -0.4; }
  g.userData = {body: body, legs: legs, arms: arms, tails: tails};
  return g;
}

// Demons here are grumpy, silly and round. They burst into confetti.
function face(g, y, z, s, cross) {
  [-1, 1].forEach(function (d) {
    add(g, LOW, '#ffffff', d * s * 1.6, y, z, s, s * 1.15, s * 0.7); add(g, LOW, '#20104a', d * s * 1.4, y, z + s * 0.62, s * 0.48);
    if (cross !== false) add(g, BOX, '#20104a', d * s * 1.6, y + s * 1.35, z + s * 0.3, s * 1.9, s * 0.35, s * 0.35).rotation.z = d * 0.42;
  });
}
function horns(g, x, y, s) { [-1, 1].forEach(function (d) { add(g, CONE, '#ffd9f0', d * x, y, 0, s, s * 2.4, s).rotation.z = -d * 0.4; }); }
function buildDemon(kind) {
  var g = new T.Group(), body = new T.Group(); g.add(body);
  if (kind === 'imp') { add(body, BALL, '#b54cff', 0, 0.65, 0, 0.62, 0.6, 0.55); face(body, 0.78, 0.47, 0.13); horns(body, 0.35, 1.25, 0.13); [-0.25, 0.25].forEach(function (x) { add(body, BALL, '#7b2fc4', x, 0.1, 0.1, 0.18, 0.12, 0.25); }); add(body, BOX, '#ffffff', 0.08, 0.48, 0.54, 0.09, 0.11, 0.05); }
  else if (kind === 'hopper') { add(body, BALL, '#4be08a', 0, 0.55, 0, 0.72, 0.52, 0.65); face(body, 0.75, 0.55, 0.15); horns(body, 0.4, 1.08, 0.11); [-0.62, 0.62].forEach(function (x) { add(body, BALL, '#27a862', x, 0.18, 0.05, 0.28, 0.18, 0.42); }); }
  else if (kind === 'puffer') { add(body, BALL, '#ff7a45', 0, 0.9, 0, 0.72); face(body, 1.05, 0.62, 0.14); add(body, LOW, '#6a1e0c', 0, 0.65, 0.68, 0.17, 0.17, 0.08); for (var i = 0; i < 7; i++) add(body, CONE, '#ffd23f', Math.cos(i * 0.9) * 0.72, 0.9 + Math.sin(i * 0.9) * 0.72, -0.1, 0.13, 0.35, 0.13).rotation.z = i * 0.9 - Math.PI / 2; }
  else { add(body, BALL, new T.MeshLambertMaterial({color: '#9fd8ff', transparent: true, opacity: 0.85}), 0, 1, 0, 0.6, 0.68, 0.5); [-0.35, 0, 0.35].forEach(function (x) { add(body, CONE, '#9fd8ff', x, 0.38, 0, 0.2, 0.4, 0.2).rotation.x = Math.PI; }); face(body, 1.12, 0.45, 0.13, false); add(body, LOW, '#ff8fc7', 0, 0.86, 0.5, 0.09, 0.06, 0.04); }
  g.userData = {body: body};
  return g;
}

var BOSSES = [
  {name: 'DJ Grumble', shot: '#ff4fa3'}, {name: 'Big Boom Drum', shot: '#ffd23f'}, {name: 'King Snooze', shot: '#7ff0ff'}];
function buildBoss(i) {
  var g = new T.Group(), body = new T.Group(); g.add(body);
  if (i === 0) {
    add(body, BOX, '#3b2270', 0, 1.9, 0, 3.4, 3.4, 1.8); horns(body, 1.25, 4.1, 0.38);
    [-0.85, 0.85].forEach(function (x) { add(body, RING, glow('#ff4fa3'), x, 1.15, 0.95, 0.6); add(body, BALL, '#1a0b3b', x, 1.15, 0.9, 0.45, 0.45, 0.18); });
    face(body, 2.75, 0.95, 0.34);
    add(body, RING, '#4cc9f0', 0, 3.2, 0, 2, 1.5, 1);
    [-2, 2].forEach(function (x) { add(body, BALL, '#4cc9f0', x, 2.8, 0, 0.45, 0.7, 0.6); });
  } else if (i === 1) {
    add(body, CYL, '#e8374f', 0, 1.6, 0, 2, 2.4, 2); add(body, CYL, '#fff3da', 0, 2.85, 0, 1.9, 0.15, 1.9); add(body, CYL, '#ffd23f', 0, 0.45, 0, 2.08, 0.2, 2.08); add(body, CYL, '#ffd23f', 0, 2.75, 0, 2.08, 0.2, 2.08);
    face(body, 2, 1.95, 0.34); add(body, BALL, '#5a0f1e', 0, 1.1, 1.9, 0.6, 0.28, 0.2); horns(body, 1.2, 3.5, 0.34);
    [-2.4, 2.4].forEach(function (x) { add(body, CYL, '#c89b5a', x, 2.4, 0.6, 0.12, 2.2, 0.12).rotation.z = x * 0.22; add(body, BALL, '#fff3da', x * 1.22, 3.45, 0.6, 0.38); });
  } else {
    add(body, BALL, '#5566e0', 0, 1.8, 0, 2.2, 2, 1.7); face(body, 2.3, 1.62, 0.33, false);
    [-0.55, 0.55].forEach(function (x) { add(body, BOX, '#39419c', x, 2.48, 2, 0.75, 0.28, 0.15); });
    add(body, LOW, '#1a0b3b', 0, 1.45, 1.75, 0.35, 0.42, 0.12);
    add(body, CYL, '#ffd23f', 0, 3.75, 0, 1, 0.5, 1); [-0.75, 0, 0.75].forEach(function (x) { add(body, CONE, '#ffd23f', x, 4.35, 0, 0.3, 0.75, 0.3); add(body, LOW, glow('#ff4fa3'), x, 4.78, 0, 0.15); });
    [-2.1, 2.1].forEach(function (x) { add(body, BALL, '#5566e0', x, 1.1, 0.5, 0.65, 0.5, 0.6); });
  }
  g.userData = {body: body};
  return g;
}

function buildFan(k) {
  var g = new T.Group(), c = ['#ffd23f', '#4cc9f0', '#ff8fc7', '#7bdc4a'][k % 4];
  add(g, new T.CylinderGeometry(0.18, 0.34, 0.55, 12), c, 0, 0.4, 0, 1);
  add(g, BALL, ['#ffd7b5', '#c98e66', '#8d5a3c'][k % 3], 0, 0.98, 0, 0.34); add(g, BALL, ['#3a2418', '#d98b2b', '#20104a'][(k + 1) % 3], 0, 1.1, -0.07, 0.37, 0.3, 0.34);
  [-0.11, 0.11].forEach(function (x) { add(g, LOW, '#20104a', x, 0.98, 0.31, 0.045); });
  add(g, CYL, glow(c), 0.36, 0.78, 0, 0.045, 0.5, 0.045).rotation.z = -0.5;
  var bubble = add(g, BALL, glow('#bdf3ff', 0.35), 0, 0.72, 0, 0.85);
  g.userData = {bubble: bubble};
  return g;
}

var VENUES = [
  {name: 'Rooftop Show', sky: '#231150', floor: '#4a3a7a', tile: '#564690', edge: '#ff4fa3', prop: 'tower'},
  {name: 'Night Market', sky: '#2a0f2e', floor: '#7a3f4c', tile: '#8a4a55', edge: '#ffd23f', prop: 'stall'},
  {name: 'Beach Stage', sky: '#5ec8f2', floor: '#f1d28a', tile: '#f7dc9c', edge: '#18c7b8', prop: 'palm'},
  {name: 'Candy Arena', sky: '#ffb3d9', floor: '#a9e4d7', tile: '#c2efe5', edge: '#ff4fa3', prop: 'lolly'},
  {name: 'Neon Station', sky: '#07152e', floor: '#27405f', tile: '#30507a', edge: '#7ff0ff', prop: 'sign'}];
var HALF_W = 12, HALF_D = 7;
function buildVenue(v) {
  var g = new T.Group(), lights = [];
  add(g, BOX, v.floor, 0, -0.5, 0, HALF_W * 2 + 1.6, 1, HALF_D * 2 + 1.6);
  for (var x = 0; x < 12; x++) for (var z = 0; z < 7; z++) if ((x + z) % 2) add(g, BOX, v.tile, -11 + x * 2, 0.004, -6 + z * 2, 2, 0.01, 2);
  [[0, -HALF_D - 0.8, HALF_W * 2 + 1.8, 0.25], [0, HALF_D + 0.8, HALF_W * 2 + 1.8, 0.25], [-HALF_W - 0.8, 0, 0.25, HALF_D * 2 + 1.8], [HALF_W + 0.8, 0, 0.25, HALF_D * 2 + 1.8]].forEach(function (e) { add(g, BOX, glow(v.edge), e[0], 0.15, e[1], e[2], 0.3, e[3]); });
  for (var i = -3; i <= 3; i++) {
    var px = i * 4.4, z0 = -HALF_D - 3;
    if (v.prop === 'tower') { add(g, BOX, '#342262', px, 1.5 + (i & 1), z0 - 1, 2.6, 5 + (i & 1) * 2, 1.5); for (var k = 0; k < 6; k++) add(g, BOX, glow(k % 3 ? '#ffd76a' : '#7ff0ff'), px - 0.6 + (k % 2) * 1.2, 1 + Math.floor(k / 2) * 0.9, z0 - 0.2, 0.4, 0.4, 0.1); }
    else if (v.prop === 'stall') { add(g, BOX, '#5a2a30', px, 0.7, z0, 2.8, 1.4, 1.4); add(g, CONE, i & 1 ? '#ff595e' : '#ffd23f', px, 2.7, z0, 2, 1.1, 1.4); add(g, BALL, glow('#ffb347'), px + 1.9, 2.4, z0 + 0.5, 0.4, 0.5, 0.4); }
    else if (v.prop === 'palm') { add(g, CYL, '#a9743f', px, 1.6, z0, 0.22, 3.2, 0.22); for (var p = 0; p < 5; p++) add(g, BALL, '#2fae55', px + Math.cos(p * 1.26) * 0.9, 3.25, z0 + Math.sin(p * 1.26) * 0.9, 1, 0.14, 0.35).rotation.y = -p * 1.26; }
    else if (v.prop === 'lolly') { add(g, CYL, '#ffffff', px, 1.3, z0, 0.15, 2.6, 0.15); add(g, BALL, ['#ff4fa3', '#9b5de5', '#ffd23f'][(i + 3) % 3], px, 3, z0, 1.1); add(g, RING, '#ffffff', px, 3, z0 + 0.5, 0.7); }
    else { add(g, BOX, '#1c3a66', px, 1.6, z0, 3.4, 3.2, 0.4); add(g, RING, glow(i & 1 ? '#ff4fa3' : '#7ff0ff'), px, 2, z0 + 0.35, 0.8); }
  }
  [-1, 1].forEach(function (d) {
    add(g, BOX, '#1a1230', d * (HALF_W + 2), 1.1, -HALF_D + 0.5, 1.5, 2.2, 1.2); add(g, RING, glow(v.edge), d * (HALF_W + 2), 1.4, -HALF_D + 1.15, 0.45);
    var beam = add(g, new T.ConeGeometry(2.4, 11, 18, 1, true), new T.MeshBasicMaterial({color: d < 0 ? '#ff4fa3' : '#4cc9f0', transparent: true, opacity: 0.12, depthWrite: false, side: T.DoubleSide}), d * 7, 5.5, -HALF_D - 1, 1);
    lights.push(beam);
  });
  g.userData = {lights: lights};
  return g;
}
