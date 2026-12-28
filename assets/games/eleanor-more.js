// Five more worlds, plus the things that make every world feel lived in: friends, jobs, rides, secrets and critters.
var T3 = {
  l6: {top: '#41b6ff', low: '#fff6c9', ground: '#63c94a', side: '#8b6a3e', path: '#d9b77a', accent: ['#ff6fb5', '#ffd23f', '#b07cff', '#ff8a3d'], tune: 1},
  l7: {top: '#3fd0b0', low: '#f4ffe8', ground: '#e8c98f', alt: '#dcbb7e', side: '#6aa56a', path: '#9be08a', accent: ['#ff595e', '#4cc9f0', '#8ac926', '#ffca3a'], tune: 3},
  l8: {top: '#5b8cff', low: '#eaf4ff', ground: '#f7fbff', side: '#a9c8ee', path: '#cfe6ff', accent: ['#ff4d6d', '#2ec4b6', '#ffd23f', '#9b5de5'], tune: 2},
  l9: {top: '#0d0b3a', low: '#5b3f9e', ground: '#b9a6ff', side: '#4d3a8c', path: '#ffe985', accent: ['#4cc9f0', '#ff8fc7', '#ffd23f', '#7ee0c3'], tune: 4},
  l10: {top: '#3b2270', low: '#ff9ec4', ground: '#d99a6c', alt: '#c9875a', side: '#7a5aa6', path: '#ff8fc7', accent: ['#c9a0ff', '#7ee0c3', '#ffd23f', '#ff8fc7'], tune: 5}
};
for (var id3 in T3) THEMES[id3] = T3[id3];
var MORE = ['l6', 'l7', 'l8', 'l9', 'l10'];
ORDER = ['l1', 'l2', 'l3', 'l4', 'l5'].concat(MORE);
TITLES.l6 = 'Giant Garden'; TITLES.l7 = 'Pet Shop Jungle'; TITLES.l8 = 'Snow Globe Village'; TITLES.l9 = 'Space Nursery'; TITLES.l10 = 'Friendly Dollhouse';

var DOLL_OF = {l1: 'pip', l2: 'mimi', l3: 'juni', l4: 'coco', l6: 'nova', l7: 'bibi', l8: 'luna', l9: 'zuzu', l10: 'dot'};
var DOLL_NAMES = {pip: 'Pip', mimi: 'Mimi', juni: 'Juniper', coco: 'Coco', nova: 'Nova', bibi: 'Bibi', luna: 'Luna', zuzu: 'Zuzu', dot: 'Dot'};
DOLLS.nova = {skin: '#e0a878', hair: '#2a5bd7', eye: '#ff8a3d', style: 'top', band: '#ffd23f'};
DOLLS.bibi = {skin: '#fbd3b5', hair: '#ff7ab8', eye: '#3c9be8', style: 'pigtails', band: '#8ac926'};
DOLLS.luna = {skin: '#a86c48', hair: '#e8e4ff', eye: '#8a5ad6', style: 'puffs', band: '#4cc9f0'};
DOLLS.zuzu = {skin: '#f7c9a8', hair: '#7b52d6', eye: '#27ae8f', style: 'curls', band: '#ffd23f'};
DOLLS.dot = {skin: '#8d5a3b', hair: '#c0392b', eye: '#7fae3f', style: 'buns', band: '#ffffff'};

// ---------- extra ways to shape a world ----------
Level.prototype.island = function (x, z, r, h) { this.op(function (px, pz, y) { return Math.hypot(px - x, pz - z) <= r ? h : y; }); };
// something you can ride: it waits at the first stop, then goes round
Level.prototype.ride = function (kind, pts, speed, w, d) {
  var s = this.box(pts[0][0], pts[0][1], pts[0][2], w || 5, d || 5, {h: 0.8, ride: kind, move: {}, route: pts, speed: speed || 5, leg: 0, along: 0, wait: 3, round: kind === 'record' || kind === 'ladybug' || kind === 'bubble' || kind === 'wheel'});
  return s;
};

LEVELS.l6 = function () {
  var L = new Level('l6');
  L.hill(-30, -18, 14, 4, 4); L.hill(30, -10, 13, 4, 3.5);
  L.bowl(22, -36, 11, 4); L.water = -1.2;
  L.spiral(-4, -52, 6.5, 14, 9);
  L.path([[0, 18], [-6, 2], [-2, -18], [8, -30], [-2, -37]]); L.path([[-6, 2], [-30, -18]]);
  [[-20, 2, 1.8], [-25, -1, 3.6], [-31, 1, 5.4], [14, -14, 1.8], [19, -18, 3.6]].forEach(function (f, i) { L.box(f[0], f[2], f[1], 4.2, 4.2, {round: true, h: 0.7, flower: true, color: ['#ff6fb5', '#ffd23f', '#b07cff', '#ff8a3d', '#4cc9f0'][i]}); });
  L.ride('ladybug', [[8, 1.6, 6], [26, 3, -8], [36, 6, -34], [22, 5, -52], [10, 2.5, -26]], 6, 5, 5);
  L.box(37, 7.6, -38, 5, 5, {h: 0.6, color: '#8ac926'});
  L.star(-31, 1); L.star(37, -38); L.star(22, -36, 0, 0.8); L.star(-30, -18);
  [[14.5, -33], [18.5, -35], [22, -36]].forEach(function (p) { L.box(p[0], -0.6, p[1], 3.8, 3.8, {round: true, h: 0.6, color: '#3fbf6a'}); });
  L.foe('bunny', 10, -8); L.foe('sock', -14, -20); L.foe('bunny', -28, -40); L.foe('teeth', 30, -10, 4); L.foe('jack', -30, -18, 3);
  L.spawn = [0, 0, 18]; L.cage = [-4, 0, -55]; L.doll = 'nova';
  return L;
};
LEVELS.l7 = function () {
  var L = new Level('l7');
  L.rect(-22, -28, 13, 11, -7); L.swim = {x: -22, z: -28, hx: 13, hz: 11, top: -0.3};
  L.ramp(-22, -10, 0, -22, -17, -7, 6);
  L.rect(12, -58, 16, 9, 8); L.ramp(36, -34, 0, 36, -58, 8, 7); L.rect(32, -59, 4, 5, 8);
  L.path([[0, 18], [8, 0], [36, -30], [36, -58], [14, -58]]); L.path([[0, 18], [-22, 0], [-22, -10]]);
  L.ride('wheel', [[10, 1, -44], [10, 8, -44]], 3, 6, 6);
  L.box(-2, 2, -20, 5, 5, {h: 0.7, color: '#8a5a3b'}); L.box(6, 3.8, -28, 5, 5, {h: 0.7, color: '#8a5a3b'}); L.box(16, 5.6, -30, 5, 5, {h: 0.7, color: '#8a5a3b', move: {x: 4, t: 7}});
  L.star(-22, -30, 0, -5); L.star(16, -30); L.star(36, -62); L.star(-38, -60);
  L.foe('bunny', 14, 6); L.foe('sock', -10, 8); L.foe('teeth', -36, -55); L.foe('vac', 20, -18, 5); L.foe('bunny', 8, -60, 4);
  L.spawn = [0, 0, 18]; L.cage = [2, 0, -60]; L.doll = 'bibi';
  return L;
};
LEVELS.l8 = function () {
  var L = new Level('l8');
  L.hill(0, -52, 30, 8, 11); L.hill(-34, -14, 12, 4, 4);
  L.slide(-5, -47, 11, -30, -26, 0, 6);
  L.ice = [{x: 22, z: -18, r: 11}];
  L.path([[0, 18], [6, -4], [18, -32], [24, -52], [10, -60], [0, -54]]);
  [[-24, 6, '#ff4d6d'], [30, 4, '#2ec4b6'], [34, -40, '#9b5de5']].forEach(function (h) { L.box(h[0], 3.6, h[1], 7, 6, {h: 3.6, color: h[2], house: true}); L.box(h[0] - 5.5, 1.8, h[1], 3, 3, {h: 1.8, color: '#fff'}); });
  L.ride('sled', [[10, 0.8, 8], [30, 0.8, -14], [20, 0.8, -28], [0, 0.8, -10]], 8, 4, 6);
  L.star(-24, 6); L.star(30, 4); L.star(22, -18); L.star(-34, -14);
  L.foe('bunny', 12, -2); L.foe('jack', -16, -6); L.foe('teeth', 22, -18, 6); L.foe('bunny', -24, -50, 5); L.foe('sock', 4, -52, 3);
  L.spawn = [0, 0, 18]; L.cage = [1, 0, -55]; L.doll = 'luna';
  return L;
};
LEVELS.l9 = function () {
  var L = new Level('l9');
  L.base = VOID; L.kill = -12; L.gravity = 17; L.bounds = {x0: -46, x1: 46, z0: -74, z1: 30};
  L.island(0, 12, 13, 0); L.island(0, -12, 9, 1); L.island(-17, -24, 10, 2); L.island(17, -24, 10, 2.5); L.island(0, -35, 10, 3); L.island(-18, -48, 9, 4); L.island(0, -59, 13, 5); L.island(28, -40, 8, 4);
  L.ride('bubble', [[13, 0.5, 8], [32, 3, -12], [30, 4.5, -36], [20, 3, -14]], 5, 5, 5);
  L.box(-10, 0.8, -2, 4, 4, {round: true, h: 0.6}); L.box(9, 1.6, -36, 4, 4, {round: true, h: 0.6}); L.box(-29, 5.8, -41, 4.5, 4.5, {round: true, h: 0.6});
  L.star(-18, -24); L.star(30, -44); L.star(-29, -41); L.star(-20, -48);
  L.foe('bunny', 0, -34, 5); L.foe('teeth', -18, -24, 5); L.foe('jack', 18, -24, 4); L.foe('bunny', 0, -58, 8);
  L.spawn = [0, 0, 18]; L.cage = [0, 0, -62]; L.doll = 'zuzu';
  return L;
};
LEVELS.l10 = function () {
  var L = new Level('l10');
  L.rect(0, -56, 26, 12, 7); L.ramp(-36, -24, 0, -36, -52, 7, 7); L.rect(-33, -55, 7, 5, 7); L.ramp(36, -24, 0, 36, -52, 7, 7); L.rect(33, -55, 7, 5, 7);
  L.path([[0, 18], [-18, 0], [-36, -22], [-36, -52], [-10, -56], [0, -56]]);
  // rooms with wide doorways
  [[-30, -8, 24, 1], [30, -8, 24, 1], [0, -30, 22, 1], [-18, -20, 1, 14], [18, -20, 1, 14]].forEach(function (w) { L.box(w[0], 3, w[1], w[2], w[3], {h: 3, wall: true, color: '#b06fd0'}); });
  L.box(-6, 1.8, -16, 6, 6, {h: 1.8, color: '#7ee0c3'}); L.box(2, 3.6, -20, 5, 5, {h: 0.7, color: '#ffd23f'}); L.box(9, 5.2, -26, 5, 5, {h: 0.7, color: '#ff8fc7'});
  L.ride('broom', [[0, 1.5, 4], [30, 3, -18], [26, 7.5, -42], [-26, 7.5, -42], [-30, 3, -18]], 6, 5, 4);
  L.star(9, -26); L.star(30, -20); L.star(-30, -20); L.star(22, -62);
  L.foe('ghost', -8, 4); L.foe('ghost', 30, -18); L.foe('ghost', -30, -18); L.foe('ghost', -14, -56, 5); L.foe('ghost', 14, -58, 5);
  L.spawn = [0, 0, 18]; L.cage = [0, 0, -60]; L.doll = 'dot';
  return L;
};
ENEMIES.ghost = {hp: 1, speed: 2.4, hop: 0.5, r: 0.9, make: function (g) {
  ball(g, '#ffffff', 0, 1.3, 0, 0.8, 0.9, 0.75); part(g, CONE, '#ffffff', 0, 0.55, 0, 0.8, 1.1, 0.75).rotation.x = Math.PI;
  ball(g, '#ff8fc7', -0.45, 1.1, 0.62, 0.15, 0.1, 0.08); ball(g, '#ff8fc7', 0.45, 1.1, 0.62, 0.15, 0.1, 0.08); eyes(g, 0.27, 1.45, 0.62, 0.2);
}};

// ---------- friends and their jobs ----------
// kind of friend, where they stand, what they lose, where the three lost things and the secret present are
var FRIENDS = {
  l1: {who: 'bear', at: [-7, 12], item: 'duck', things: [[-27, -2], [20, -16], [-6, -30]], present: [24, -58]},
  l2: {who: 'frog', at: [-6, 12], item: 'soap', things: [[-34, 6], [30, -52], [-8, -58]], present: [-38, -62]},
  l3: {who: 'mouse', at: [-7, 12], item: 'cookie', things: [[-30, -4], [30, -30], [-30, -44]], present: [30, -62]},
  l4: {who: 'cat', at: [-7, 12], item: 'sock', things: [[24, 9], [-36, -34], [36, -44]], present: [-38, -62]},
  l5: {who: 'robot', at: [-7, 14], item: 'gear', things: [[-38, 6], [20, -30], [0, -64]], present: [38, -66]},
  l6: {who: 'bunny', at: [-7, 12], item: 'carrot', things: [[30, -10], [-36, -40], [18, -60]], present: [-40, -62]},
  l7: {who: 'cat', at: [7, 12], item: 'fish', things: [[-28, -26], [30, 8], [0, -44]], present: [38, -8]},
  l8: {who: 'penguin', at: [-7, 12], item: 'mitten', things: [[34, -34], [-32, -40], [14, -8]], present: [-38, -62]},
  l9: {who: 'robot', at: [-6, 16], item: 'moon', things: [[-18, -20], [18, -28], [-20, -44]], present: [6, -36]},
  l10: {who: 'ghost', at: [-7, 14], item: 'key', things: [[30, -26], [-30, -26], [18, -56]], present: [-22, -62]}
};

function makeFriend(kind) {
  var g = group(), c = {bear: '#b9844f', frog: '#62c94f', mouse: '#b9bccb', cat: '#ff9f43', robot: '#8fd0e8', bunny: '#ffd9e8', penguin: '#33406b', ghost: '#ffffff'}[kind];
  ball(g, c, 0, 0.8, 0, 0.75, 0.85, 0.65); ball(g, kind === 'penguin' ? '#fff' : '#fff4e0', 0, 0.72, 0.42, 0.45, 0.55, 0.3);
  ball(g, c, 0, 2.05, 0, 0.72, 0.66, 0.66);
  [-1, 1].forEach(function (s) {
    ball(g, '#fff', s * 0.26, 2.2, 0.56, 0.2); ball(g, '#1b1430', s * 0.26, 2.19, 0.73, 0.1); ball(g, '#fff', s * 0.3, 2.25, 0.82, 0.04);
    ball(g, c, s * 0.8, 1.05, 0.1, 0.22, 0.4, 0.22); ball(g, kind === 'penguin' ? '#ff9f1c' : c, s * 0.35, 0.12, 0.25, 0.3, 0.17, 0.42);
    if (kind === 'bear' || kind === 'mouse') ball(g, c, s * 0.52, 2.62, 0, kind === 'mouse' ? 0.36 : 0.25);
    if (kind === 'bunny') ball(g, c, s * 0.3, 3.05, 0, 0.17, 0.6, 0.14);
    if (kind === 'cat') part(g, CONE, c, s * 0.42, 2.7, 0, 0.26, 0.5, 0.2);
    if (kind === 'frog') { ball(g, c, s * 0.3, 2.58, 0.25, 0.3); ball(g, '#fff', s * 0.3, 2.66, 0.46, 0.17); ball(g, '#1b1430', s * 0.3, 2.66, 0.61, 0.09); }
  });
  if (kind === 'robot') { part(g, CYL, '#c7cde0', 0, 2.85, 0, 0.07, 0.5, 0.07); ball(g, '#ff595e', 0, 3.15, 0, 0.16); }
  ball(g, kind === 'penguin' ? '#ff9f1c' : '#e8677d', 0, 1.95, 0.66, 0.11, 0.08, 0.09);
  return bake(g);
}
function makeThing(kind) {
  var g = group();
  if (kind === 'duck') { ball(g, '#ffd83d', 0, 0, 0, 0.55, 0.42, 0.45); ball(g, '#ffd83d', 0.35, 0.45, 0, 0.32); part(g, CONE, '#ff8a3d', 0.72, 0.4, 0, 0.14, 0.35, 0.14).rotation.z = -Math.PI / 2; }
  else if (kind === 'soap') { ball(g, '#ff9ecb', 0, 0, 0, 0.65, 0.32, 0.45); ball(g, '#fff', 0.3, 0.4, 0, 0.2); ball(g, '#fff', -0.2, 0.5, 0.1, 0.13); }
  else if (kind === 'cookie') { part(g, CYL, '#d99a5b', 0, 0, 0, 0.6, 0.18, 0.6).rotation.x = 1.2; for (var i = 0; i < 5; i++) ball(g, '#5a3418', Math.cos(i * 1.26) * 0.3, Math.sin(i * 1.26) * 0.3, 0.14, 0.09); }
  else if (kind === 'sock') { part(g, CYL, '#4cc9f0', 0, 0.1, 0, 0.26, 0.8, 0.26); ball(g, '#4cc9f0', 0.22, -0.32, 0, 0.42, 0.26, 0.28); part(g, CYL, '#fff', 0, 0.5, 0, 0.29, 0.18, 0.29); }
  else if (kind === 'gear') { part(g, new T.TorusGeometry(0.42, 0.18, 6, 8), '#ffca3a', 0, 0, 0, 1, 1, 1, 80); }
  else if (kind === 'carrot') { part(g, CONE, '#ff8a3d', 0, -0.1, 0, 0.3, 1.1, 0.3).rotation.x = Math.PI; ball(g, '#5ccc4a', 0, 0.6, 0, 0.14, 0.3, 0.14); }
  else if (kind === 'fish') { ball(g, '#ff8a3d', 0, 0, 0, 0.55, 0.35, 0.2); part(g, CONE, '#ffb648', -0.68, 0, 0, 0.3, 0.45, 0.12).rotation.z = -Math.PI / 2; ball(g, '#1b1430', 0.3, 0.1, 0.18, 0.08); }
  else if (kind === 'mitten') { ball(g, '#ff4d6d', 0, 0.05, 0, 0.42, 0.55, 0.25); ball(g, '#ff4d6d', 0.42, 0, 0, 0.2, 0.28, 0.18); part(g, CYL, '#fff', 0, -0.5, 0, 0.34, 0.24, 0.24); }
  else if (kind === 'moon') { part(g, new T.TorusGeometry(0.45, 0.2, 8, 16, Math.PI * 1.3), '#ffe985', 0, 0, 0, 1, 1, 1, 90); }
  else { part(g, new T.TorusGeometry(0.28, 0.11, 8, 16), '#ffd23f', 0, 0.35, 0, 1, 1, 1, 90); part(g, BOX, '#ffd23f', 0, -0.25, 0, 0.14, 0.8, 0.14); part(g, BOX, '#ffd23f', 0.2, -0.55, 0, 0.3, 0.13, 0.13); }
  g.scale.setScalar(1.3);
  return bake(g);
}
function makePresent() {
  var g = group();
  part(g, BOX, '#b07cff', 0, 0.8, 0, 1.6, 1.5, 1.6); part(g, BOX, '#ffd23f', 0, 0.8, 0, 1.65, 1.55, 0.3); part(g, BOX, '#ffd23f', 0, 0.8, 0, 0.3, 1.55, 1.65);
  [-1, 1].forEach(function (s) { part(g, new T.TorusGeometry(0.3, 0.1, 6, 14), '#ffd23f', s * 0.3, 1.8, 0, 1, 0.7, 1); });
  return bake(g);
}

function rideShape(l, s) {
  var k = s.ride, i;
  if (k === 'train') { l.add(BOX, '#ff595e', 0, -0.3, 0, s.w, 0.6, s.d); l.add(CYL, '#4cc9f0', s.w * 0.62, 0.2, 0, 0.9, 1.8, 0.9); l.add(CYL, '#ffd23f', s.w * 0.62, 1.4, 0, 0.35, 0.8, 0.35); [-1.6, 1.6].forEach(function (x) { [-1, 1].forEach(function (z) { l.add(LOW, '#2b2b44', x, -0.7, z * s.d / 2, 0.6, 0.6, 0.3); }); }); }
  else if (k === 'ladybug') { l.add(CYL, '#ff3b4e', 0, -0.4, 0, s.w / 2, 0.8, s.d / 2); for (i = 0; i < 6; i++) l.add(CYL, '#1b1430', Math.cos(i * 1.047) * 1.4, 0.01, Math.sin(i * 1.047) * 1.4, 0.4, 0.04, 0.4); l.add(LOW, '#1b1430', s.w / 2 + 0.3, -0.2, 0, 1, 0.9, 1); [-1, 1].forEach(function (z) { l.add(LOW, '#fff', s.w / 2 + 1.1, 0.1, z * 0.4, 0.28, 0.28, 0.28); }); }
  else if (k === 'plane') { l.add(BOX, '#ffffff', 0, -0.2, 0, s.w, 0.3, s.d); l.add(CONE, '#e6efff', s.w * 0.78, -0.3, 0, 1.4, 3, 1.4, 0, -Math.PI / 2); l.add(BOX, '#ff8fc7', 0, -0.6, 0, s.w * 0.9, 0.6, 0.4); }
  else if (k === 'record') { l.add(CYL, '#23233a', 0, -0.25, 0, s.w / 2, 0.5, s.d / 2); l.add(CYL, '#ff6fb5', 0, 0.02, 0, s.w / 6, 0.04, s.d / 6); l.add(BOX, '#ffd23f', s.w / 3, 0.02, 0, 0.8, 0.05, 0.25); }
  else if (k === 'sled') { l.add(BOX, '#c0392b', 0, -0.25, 0, s.w, 0.5, s.d); [-1, 1].forEach(function (x) { l.add(BOX, '#ffd23f', x * (s.w / 2 - 0.3), -0.75, 0, 0.3, 0.25, s.d + 1.4); }); l.add(BOX, '#c0392b', 0, 0.3, s.d / 2, s.w, 1, 0.3); }
  else if (k === 'wheel') { l.add(CYL, '#ffca3a', 0, -0.25, 0, s.w / 2, 0.5, s.d / 2); for (i = 0; i < 10; i++) l.add(BOX, '#e08e0b', Math.cos(i * 0.628) * 2.6, 0.02, Math.sin(i * 0.628) * 2.6, 0.9, 0.08, 0.3, -i * 0.628); }
  else if (k === 'bubble') { l.add(CYL, '#bff4ff', 0, -0.25, 0, s.w / 2, 0.5, s.d / 2); l.add(LOW, '#ffffff', 1.2, 0.05, 1, 0.5, 0.2, 0.5); }
  else { l.add(BOX, '#8a5a3b', 0, -0.25, 0, s.w, 0.45, s.d * 0.5); l.add(CONE, '#e8b84b', -s.w * 0.75, -0.25, 0, 1.4, 3, 1.4, 0, -Math.PI / 2); l.add(BOX, '#b07cff', 0, -0.05, 0, s.w * 0.8, 0.14, s.d * 0.8); }
}
// every older world gets a ride too
(function () {
  var add = {l1: ['train', [[-10, 1, -2], [14, 1, -4], [22, 1, -22], [2, 1, -26], [-10, 1, -18]], 5, 6, 4],
    l2: ['plane', [[16, 1.6, 8], [34, 6, -18], [20, 9, -46], [-28, 7, -36], [-24, 2.5, 2]], 7, 6, 4],
    l3: ['wheel', [[-20, 1, -32], [-20, 7.8, -32], [-12, 7.8, -42]], 3, 5, 5],
    l4: ['record', [[14, 1, 4]], 0, 8, 8],
    l5: ['train', [[-24, 1, 12], [24, 1, 12], [24, 1, 2], [-24, 1, 2]], 6, 6, 4]};
  Object.keys(add).forEach(function (id) {
    var base = LEVELS[id], r = add[id];
    LEVELS[id] = function () { var L = base(); L.ride(r[0], r[1], r[2], r[3], r[4]); return L; };
  });
})();

// ---------- butterflies and flowers that notice you ----------
var critters = [], blooms = [];
function addLife(L, scene) {
  critters = []; blooms = [];
  var cols = ['#ff6fb5', '#ffd23f', '#4cc9f0', '#b07cff', '#ff8a3d'];
  var wing = new T.CircleGeometry(0.3, 8);
  scatter(L, 16, function (x, y, z, rnd, i) {
    var g = group(scene, x, y + 1.2, z), m = new T.MeshBasicMaterial({color: cols[i % 5], side: T.DoubleSide});
    var w = [-1, 1].map(function (s) { var p = group(g); var d = new T.Mesh(wing, m); d.position.x = s * 0.27; d.rotation.x = -Math.PI / 2; p.add(d); return p; });
    critters.push({g: g, w: w, hx: x, hz: z, y: y, flee: 0, phase: rnd() * 6});
  });
  var petal = new T.SphereGeometry(1, 6, 4);
  scatter(L, 70, function (x, y, z, rnd, i) {
    var g = group(scene, x, y, z);
    part(g, petal, '#2f9e44', 0, 0.3, 0, 0.08, 0.35, 0.08);
    part(g, petal, cols[i % 5], 0, 0.7, 0, 0.34, 0.22, 0.34); part(g, petal, '#fff6a0', 0, 0.86, 0, 0.14);
    blooms.push({g: bake(g), x: x, z: z, y: y, wob: 0});
  });
}
