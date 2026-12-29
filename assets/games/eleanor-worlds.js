// The three big worlds: rolling ground with painted shadows, far scenery round the edge, and places to go inside.
function smooth01(k) { k = clamp01(k); return k * k * (3 - 2 * k); }
function noise2(x, z) {
  function h(i, j) { var n = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return n - Math.floor(n); }
  var i = Math.floor(x), j = Math.floor(z), u = smooth01(x - i), v = smooth01(z - j);
  return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v;
}
function mound(x, z, cx, cz, r, top, h) { return h * smooth01((r - Math.hypot(x - cx, z - cz)) / (r - top)); }
function curveOf(pts) {
  var c = new T.CatmullRomCurve3(pts.map(function (p) { return new V3(p[0], 0, p[1]); }));
  return c.getPoints(pts.length * 12).map(function (v) { return [v.x, v.z]; });
}
function nearPaths(x, z, paths) {
  var d = 1e9;
  for (var p = 0; p < paths.length; p++) for (var i = 1; i < paths[p].length; i++) {
    var a = paths[p][i - 1], b = paths[p][i];
    if (Math.abs(a[0] - x) > 12 || Math.abs(a[1] - z) > 12) continue;
    d = Math.min(d, segDist(x, z, a, b));
  }
  return d;
}
// still scenery, glued together in patches so what is behind you is never drawn
function Patches() { this.m = {}; }
Patches.prototype.add = function (geo, color, x, y, z, sx, sy, sz, ry, rz) {
  var k = Math.floor((x + 110) / 55) + ',' + Math.floor((z + 110) / 55);
  (this.m[k] || (this.m[k] = new Lump())).add(geo, color, x, y, z, sx, sy, sz, ry, rz);
};
Patches.prototype.into = function (scene) { for (var k in this.m) scene.add(this.m[k].mesh()); };

function bigWorld(id, height, paths) {
  var L = new Level(id);
  L.setGrid(-104, -104, 105, 105, 2);
  L.op(function (x, z) { return height(x, z); });
  L.bounds = {x0: -84, x1: 84, z0: -84, z1: 88};
  L.paths = paths.map(curveOf);
  L.rooms = []; L.spots = [];
  // a solid thing standing on the ground; it is drawn by the world's own scenery
  L.block = function (x, z, w, d, high, o) { var base = height(x, z), s = L.box(x, base + high, z, w, d, o || {}); s.h = high + 1; s.skin = true; return s; };
  L.step = function (x, y, z, w, d, color, o) { var s = L.box(x, y, z, w, d, o || {}); s.h = 0.6; s.color = color; return s; };
  // steps winding up round a tower
  L.stairs = function (x, z, r, from, count, turn, rise, colors) {
    for (var i = 0; i < count; i++) { var a = turn + i * 2.8 / r; L.step(x + Math.cos(a) * r, from + (i + 1) * rise, z + Math.sin(a) * r, 3.4, 3.4, colors[i % colors.length], {round: true}); }
  };
  return L;
}

var COLORS = ['#ff595e', '#ffca3a', '#8ac926', '#4cc9f0', '#9b5de5'];
function pick(i) { return COLORS[((i | 0) % 5 + 5) % 5]; }

function addBox(d, c, x, y, z, sx, sy, sz, ry, rz) { d.add(BOX, c, x, y, z, sx, sy, sz, ry, rz); }
function addCyl(d, c, x, y, z, r, h) { d.add(CYL, c, x, y, z, r, h, r); }
function addCone(d, c, x, y, z, r, h) { d.add(CONE, c, x, y, z, r, h, r); }
function addBall(d, c, x, y, z, sx, sy, sz) { d.add(LOW, c, x, y, z, sx, sy || sx, sz || sx); }

function clearSpot(L, x, z) {
  return nearPaths(x, z, L.paths) > 5 && !L.spots.some(function (s) { return Math.hypot(x - s[0], z - s[1]) < s[2]; }) && !L.solids.some(function (s) { return over(s, x, z, 2); });
}
function sprinkle(L, count, fn) {
  var seed = L.id.charCodeAt(1) * 977 + 13;
  function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  for (var i = 0; i < count; i++) {
    var x = rnd() * 164 - 82, z = rnd() * 164 - 82, y = L.h(x, z);
    if (y > -0.4 && clearSpot(L, x, z)) fn(x, y, z, rnd, i);
  }
}

// ---------- 1. Toy Box Gardens ----------
function h1(x, z) {
  var y = noise2(x * 0.06, z * 0.06) * 1.4 - 0.3;
  y = Math.max(y, mound(x, z, 0, -40, 34, 12, 16), mound(x, z, -48, -60, 26, 7, 10), mound(x, z, 62, -42, 28, 8, 9), mound(x, z, -66, 54, 24, 14, 1), mound(x, z, 34, 66, 18, 5, 4));
  if (Math.hypot(x, z + 40) < 12) y = 16;
  var pond = Math.hypot((x - 42) / 1.3, z - 42); if (pond < 15) y = Math.min(y, -4.5 * smooth01((15 - pond) / 5));
  var river = Math.abs(z - (6 + Math.sin(x * 0.07) * 9)); if (river < 6 && x < -10) y = Math.min(y, -3.5 * smooth01((6 - river) / 3));
  var e = Math.max(Math.abs(x), Math.abs(z)); if (e > 86) y += smooth01((e - 86) / 17) * 9;
  return y;
}
LEVELS.l1 = function () {
  var L = bigWorld('l1', h1, [[[0, 76], [2, 60], [-18, 46], [-40, 30], [-41, 4], [-28, -12], [-12, -18], [-2, -24], [0, -30]], [[2, 60], [26, 48], [30, 24], [46, 4], [30, -16], [8, -24]],
    [[-40, 30], [-58, 36], [-62, 52]], [[46, 4], [62, -16], [62, -36]], [[-28, -12], [-48, -34], [-48, -54]]]);
  L.water = -1.4;
  // the toy castle tower and its winding stairs
  L.block(0, -40, 13, 13, 12, {round: true, tower: true});
  L.stairs(0, -40, 8.4, 16, 24, Math.PI / 2 - 0.5, 0.5, COLORS);
  // bridge over the river
  var bz = 6 + Math.sin(-41 * 0.07) * 9;
  for (var i = -4; i <= 4; i++) L.step(-41, 0.3 + Math.cos(i * 0.36) * 1.3, bz + i * 1.7, 7, 1.8, '#c9774a');
  // stepping blocks further along the river
  [-3, 0, 3].forEach(function (k) { L.step(-62, -0.1, 6 + Math.sin(-62 * 0.07) * 9 + k * 1.5, 3.4, 3.4, '#ffca3a'); });
  // lily pads across the pond
  [[29, 42], [34, 45], [39, 41], [45, 44], [51, 40]].forEach(function (p) { L.step(p[0], -0.3, p[1], 3.6, 3.6, '#3fbf6a', {round: true}); });
  // treehouse: steps up to the deck
  var ty = h1(62, -42);
  for (i = 0; i < 9; i++) L.step(52 + Math.sin(i * 0.7) * 1.5, ty + 0.3 + i * 1.3, -34 - i * 0.9, 3.6, 3.6, '#c9874f');
  L.step(61, ty + 11.8, -43, 10, 10, '#a96a3c');
  // windmill: a lift that rides up beside the blades to a balcony
  var wy = h1(-48, -52);
  L.ride('wheel', [[-41, wy + 0.8, -54], [-41, wy + 13, -54]], 4, 5.5, 5.5);
  L.step(-42, wy + 13, -60, 6, 6, '#ffd23f');
  L.block(-48, -60, 6, 6, 11, {round: true});
  // hedge maze
  for (i = -3; i <= 3; i++) for (var j = -3; j <= 3; j++) {
    if ((i * 3 + j * 5 + 40) % 4 >= 2 || (Math.abs(i) < 2 && Math.abs(j) < 1) || (i > 0 && j < 0)) continue;
    var tall = (i + j) % 2 !== 0;
    L.block(-66 + i * 4.4, 54 + j * 4.4, tall ? 4.4 : 1.4, tall ? 1.4 : 4.4, 2.8, {wall: true, hedge: true});
  }
  L.ride('train', [[14, 1, 68], [-14, 1, 62], [-16, 1, 40], [12, 1, 38], [24, 1, 56]], 5, 6, 4);
  L.star(-66, 54); L.star(45, 44, 0, 1.6); L.star(61, -43); L.star(-42, -60);
  L.foe('teeth', 14, 30, 9); L.foe('bunny', -16, 24, 9); L.foe('sock', -40, -20, 8); L.foe('teeth', 40, -8, 8); L.foe('bunny', 22, -18, 7);
  L.foe('jack', -48, -38, 3); L.foe('vac', 2, 12, 12); L.foe('bunny', -30, 56, 7); L.foe('teeth', 62, 20, 9);
  L.spawn = [0, 0, 74]; L.cage = [0, 0, -41]; L.cageY = 28; L.doll = 'pip';
  L.spots = [[0, -40, 13], [42, 42, 20], [-66, 54, 17], [62, -42, 8], [-48, -60, 9], [0, 74, 9], [-10, 80, 8]];
  L.backdrop = 'hills';
  L.scenery = function (d, roofs) {
    var y = 16, i;
    // the castle tower
    addCyl(d, '#ffe2a8', 0, y + 2, -40, 6.5, 14); addCyl(d, '#d96c8a', 0, y + 9, -40, 6.9, 0.7); addCyl(d, '#cfe8ff', 0, y + 10.4, -40, 6.4, 2.4); addCyl(d, '#ffc9d8', 0, y + 11.8, -40, 6.6, 0.4);
    for (i = 0; i < 12; i++) addBox(d, pick(i), Math.cos(i * 0.524) * 6.1, y + 12.6, -40 + Math.sin(i * 0.524) * 6.1, 1.3, 1.4, 1.3, -i * 0.524);
    addCyl(d, '#ffffff', 0, y + 15, -46, 0.2, 7); addBox(d, '#ffd23f', 1.6, y + 17.6, -46, 3, 1.7, 0.2);
    addBox(d, '#5a3418', 0, y + 2, -33.4, 3, 4, 0.4); addBall(d, '#ffd23f', 0.9, y + 2, -33.1, 0.25);
    // toy train station
    addBox(d, '#c9774a', -10, h1(-10, 80) + 0.5, 80, 8, 1, 5); [-13.5, -6.5].forEach(function (x) { addCyl(d, '#ffffff', x, 3, 80, 0.3, 5); }); addCone(d, '#4cc9f0', -10, 7, 80, 6, 3);
    // windmill
    var wy = h1(-48, -60); addCyl(d, '#fff4df', -48, wy + 5, -60, 3.2, 12); addCone(d, '#e8485a', -48, wy + 13, -60, 4.2, 4);
    for (i = 0; i < 4; i++) { var a = i * Math.PI / 2 + 0.5; addBox(d, '#ffffff', -48 + Math.cos(a) * 3.6, wy + 9 + Math.sin(a) * 3.6, -56.6, 6, 1.2, 0.3, 0, a); addBox(d, '#ffca3a', -48 + Math.cos(a) * 6.4, wy + 9 + Math.sin(a) * 6.4, -56.6, 2.4, 2.4, 0.35, 0, a); }
    // the great tree with the treehouse deck
    var ty = h1(62, -42); addCyl(d, '#8a5a3b', 64.5, ty + 9, -44, 1.6, 20); addBox(d, '#e8a860', 63, ty + 14.6, -46, 5, 5, 5); addCone(d, '#2fae62', 63, ty + 19, -46, 5.2, 4);
    addBall(d, '#4fd24a', 58, ty + 20, -49, 4.5); addBall(d, '#35b84e', 70, ty + 19, -42, 5); addBall(d, '#2fae62', 66, ty + 22, -45, 4);
    // duck in the pond
    addBall(d, '#ffd83d', 40, -0.8, 34, 2.2, 1.6, 1.8); addBall(d, '#ffd83d', 41.8, 1.2, 34, 1.2); addCone(d, '#ff8a3d', 43.3, 1, 34, 0.4, 1.1);
    addBall(d, '#222222', 42.4, 1.6, 34.9, 0.18);
    L.solids.forEach(function (s) { if (s.hedge) { addBox(d, '#2f9e4f', s.x, s.y - 1.9, s.z, s.w, 3.8, s.d); addBox(d, '#3fbf5a', s.x, s.y, s.z, s.w + 0.2, 0.3, s.d + 0.2); } });
    // giant toy blocks all round the edge
    for (i = 0; i < 34; i++) { var an = i / 34 * 6.283, x = Math.cos(an) * 99, z = Math.sin(an) * 99, s = 9 + (i * 7) % 8; addBox(d, pick(i), x, h1(x * 0.88, z * 0.88) + 2, z, s, s, s, an); addBox(d, '#ffffff', x * 0.945, h1(x * 0.88, z * 0.88) + 2, z * 0.945, 2.4, 2.4, 2.4, an + 0.78); }
    sprinkle(L, 620, function (x, y, z, rnd, n) {
      if (n % 11 === 0) { var s = 0.8 + rnd() * 0.6, c = ['#35b84e', '#4fd24a', '#ff9fcb', '#2fae62'][n % 4]; addCyl(d, '#8a5a3b', x, y + 1.6 * s, z, 0.5 * s, 3.2 * s); addBall(d, c, x, y + 4.3 * s, z, 2.3 * s); addBall(d, c, x + 1.3 * s, y + 3.5 * s, z + 0.4, 1.5 * s); }
      else if (n % 2) { addBall(d, ['#ff5a6e', '#ffd23f', '#ffffff', '#b07cff', '#4cc9f0'][n % 5], x, y + 0.7, z, 0.34, 0.22, 0.34); addBox(d, '#2f9e44', x, y + 0.3, z, 0.14, 0.7, 0.14); }
    });
  };
  return L;
};
THEMES.l1 = {top: '#2f8cff', low: '#d9f6ff', ground: '#5fcf45', ground2: '#8be04f', side: '#b9825a', sand: '#f2d58c', path: '#f6dc9a', accent: ['#ff595e', '#ffca3a', '#4cc9f0', '#9b5de5'], tune: 1, water: '#2bb8e8'};

// ---------- 2. Snow Globe Village ----------
function h8(x, z) {
  var y = noise2(x * 0.05, z * 0.05) * 1.6 - 0.4;
  y = Math.max(y, mound(x, z, 0, -50, 44, 12, 18), mound(x, z, -64, -44, 24, 6, 9), mound(x, z, 66, -52, 22, 6, 11), mound(x, z, 62, 56, 20, 7, 0));
  if (Math.hypot(x, z + 50) < 12) y = 18;
  var lake = Math.hypot(x - 42, (z - 52) * 1.2); if (lake < 19) y = Math.min(y, -1.6 * smooth01((19 - lake) / 4));
  var r = Math.hypot(x, z); if (r > 90) y = Math.max(y, smooth01((r - 90) / 13) * 5);
  return y;
}
LEVELS.l8 = function () {
  var L = bigWorld('l8', h8, [[[0, 76], [0, 56], [0, 34], [0, 12], [0, -6], [0, -24], [0, -34]], [[0, 34], [-30, 30], [-50, 10], [-48, -20], [-30, -38], [-16, -44], [-6, -44]],
    [[0, 34], [30, 32], [52, 14], [54, -16], [34, -30], [18, -40], [6, -46]], [[-50, 10], [-62, 34], [-58, 54]], [[-48, -20], [-62, -32]]]);
  var i;
  L.ice = [{x: 42, z: 52, r: 18}];
  // the clock tower and its stairs
  L.block(0, -50, 8, 8, 18, {tower: true});
  L.stairs(0, -50, 8.6, 18, 36, Math.PI / 2 - 0.4, 0.5, ['#ffffff', '#4cc9f0', '#ff8fc7']);
  L.step(0, 36, -50, 14.4, 14.4, '#ffffff', {round: true, top: true});
  // houses: walls with a doorway, and a room inside
  [[-16, 30, 1, '#e8485a'], [16, 30, -1, '#2ec4b6'], [-18, 6, 1, '#ffca3a'], [19, 6, -1, '#9b5de5'], [-34, 46, 1, '#4c8ef0']].forEach(function (p) {
    var x = p[0], z = p[1], f = p[2];  // f: which side the door is on
    var back = L.block(x - f * 4, z, 1, 9, 5, {wall: true}), a = L.block(x, z - 4, 9, 1, 5, {wall: true}), b = L.block(x, z + 4, 9, 1, 5, {wall: true});
    var l = L.block(x + f * 4, z - 3, 1, 3, 5, {wall: true}), r = L.block(x + f * 4, z + 3, 1, 3, 5, {wall: true});
    [back, a, b, l, r].forEach(function (s) { s.house = p[3]; });
    L.rooms.push({x: x, z: z, hx: 4.5, hz: 4.5, color: p[3], y: h8(x, z), kind: 'house', f: f});
  });
  // the ice cave
  var cy = h8(-64, -38);
  L.block(-69.5, -38, 1.5, 12, 6, {wall: true, cave: true}); L.block(-64, -44, 12, 1.5, 6, {wall: true, cave: true}); L.block(-64, -32, 12, 1.5, 6, {wall: true, cave: true});
  L.rooms.push({x: -64, z: -38, hx: 6, hz: 6, color: '#a9d8ff', y: cy, kind: 'cave'});
  // ski lift and sled
  L.ride('wheel', [[50, 1, -22], [66, h8(66, -52) + 12, -52]], 6, 5.5, 5.5);
  L.step(66, h8(66, -52) + 12, -59, 7, 7, '#ff595e');
  L.ride('sled', [[-8, h8(-8, -34) + 1, -34], [-30, 1, -20], [-32, 1, 16], [-8, 1, 20], [0, 1, -10]], 9, 4, 6);
  // snowy platforms round the giant tree
  for (i = 0; i < 7; i++) L.step(10 + Math.cos(i * 1.1 + 1) * 6, 1.4 + i * 1.4, 18 + Math.sin(i * 1.1 + 1) * 6, 3.4, 3.4, i % 2 ? '#ff8fc7' : '#ffffff', {round: true});
  L.block(10, 18, 3, 3, 14, {round: true});
  L.star(-64, -38); L.star(42, 52); L.star(66, -59); L.star(10 + Math.cos(7.6) * 6, 18 + Math.sin(7.6) * 6);
  L.foe('teeth', 0, 46, 8); L.foe('bunny', -30, 26, 8); L.foe('jack', 30, 16, 3); L.foe('sock', 48, -4, 8); L.foe('bunny', -46, -12, 8);
  L.foe('teeth', 30, 34, 8); L.foe('vac', -4, -18, 10); L.foe('bunny', -56, 52, 8); L.foe('jack', -40, -32, 3);
  L.spawn = [0, 0, 74]; L.cage = [0, 0, -50]; L.cageY = 36; L.doll = 'luna';
  L.spots = [[0, -50, 13], [42, 52, 21], [-64, -38, 9], [10, 18, 9], [0, 74, 9], [-58, 54, 10]].concat(L.rooms.map(function (r) { return [r.x, r.z, 8]; }));
  L.backdrop = 'snow'; L.snowing = true;
  L.scenery = function (d, roofs) {
    var y = 18, i, k;
    addBox(d, '#c97b5a', 0, y + 8.6, -50, 8, 17.2, 8);
    for (i = 0; i < 4; i++) addBox(d, '#ffffff', 0, y + 3.5 + i * 4.4, -50, 8.3, 0.4, 8.3);
    d.add(CYL, '#fff8e0', 0, y + 12, -45.8, 3, 0.4, 3, 0, 0); addBox(d, '#c97b5a', 0, y + 12, -46.1, 6.4, 6.4, 0.1);
    d.add(LOW, '#fff8e0', 0, y + 12, -45.8, 3, 3, 0.4); addBox(d, '#1b1430', 0, y + 13, -45.3, 0.3, 2, 0.2); addBox(d, '#1b1430', 0.8, y + 12, -45.3, 1.8, 0.3, 0.2);
    [-5.6, 5.6].forEach(function (x) { [-55.6, -44.4].forEach(function (z) { addCyl(d, '#ffffff', x, y + 22, z, 0.35, 8); }); });
    addCone(d, '#4c8ef0', 0, y + 29, -50, 9, 6); addBall(d, '#ffd23f', 0, y + 32.6, -50, 0.8);
    // houses
    L.solids.forEach(function (s) { if (s.house) addBox(d, s.house, s.x, s.y - s.h / 2, s.z, s.w, s.h, s.d); if (s.cave) { addBox(d, '#8fc3ee', s.x, s.y - s.h / 2, s.z, s.w, s.h, s.d); for (var n = 0; n < 4; n++) addBall(d, '#dff4ff', s.x + (s.w > 2 ? -5 + n * 3.3 : 0), s.y, s.z + (s.d > 2 ? -5 + n * 3.3 : 0), 1.4); } });
    L.rooms.forEach(function (r) {
      var roof = new Lump();
      if (r.kind === 'house') {
        roof.add(CONE, '#ffffff', r.x, r.y + 8, r.z, 7.4, 5, 7.4, Math.PI / 4); roof.add(BOX, r.color, r.x, r.y + 5.3, r.z, 10, 0.6, 10); roof.add(BOX, '#6a4a3a', r.x - 2, r.y + 9, r.z, 1.2, 3, 1.2);
        addBox(d, '#c9874f', r.x, r.y + 0.1, r.z, 8, 0.2, 8); addBox(d, '#ff8fc7', r.x - r.f * 2.4, r.y + 0.7, r.z - 2, 2.2, 1, 3); addBox(d, '#ffffff', r.x - r.f * 2.4, r.y + 1.3, r.z - 3, 2.2, 0.4, 1);
        addBox(d, '#4a2a1a', r.x - r.f * 3.4, r.y + 1.2, r.z + 1.8, 0.4, 2.4, 2.4); addBall(d, '#ff9f1c', r.x - r.f * 3.1, r.y + 0.8, r.z + 1.8, 0.7);
        [-3, 3].forEach(function (k) { addBox(d, '#ffe27a', r.x + r.f * 4.55, r.y + 3, r.z + k, 0.2, 1.4, 1.4); });
      } else {
        roof.add(LOW, '#cfeaff', r.x, r.y + 6.4, r.z, 8.6, 2.6, 8.6); roof.add(LOW, '#ffffff', r.x - 1, r.y + 8.4, r.z, 5, 1.6, 5);
        addBox(d, '#203a70', r.x, r.y + 0.1, r.z, 11, 0.15, 11);
        for (k = 0; k < 6; k++) addCone(d, k % 2 ? '#7ee0ff' : '#c9a0ff', r.x - 4 + (k % 3) * 1.4, r.y + 1.2, r.z - 4.4 + (k % 2) * 8.6, 0.7, 2.6);
      }
      roofs.push({x: r.x, z: r.z, hx: r.hx, hz: r.hz, mesh: roof.mesh()});
    });
    // the giant tree
    var ty = h8(10, 18); addCyl(d, '#6a4a3a', 10, ty + 2, 18, 1.4, 4); for (i = 0; i < 4; i++) addCone(d, '#1f7a52', 10, ty + 5 + i * 3, 18, 5.2 - i * 1.05, 4.2);
    addBall(d, '#ffd23f', 10, ty + 17.6, 18, 1); for (i = 0; i < 30; i++) { var t = i / 30; addBall(d, pick(i), 10 + Math.cos(i * 1.3) * (5 - t * 3.8), ty + 4 + t * 11, 18 + Math.sin(i * 1.3) * (5 - t * 3.8), 0.45); }
    // lamps round the frozen lake
    for (i = 0; i < 8; i++) { var x = 42 + Math.cos(i * 0.785) * 22, z = 52 + Math.sin(i * 0.785) * 19, ly = h8(x, z); addCyl(d, '#7a5a48', x, ly + 2, z, 0.2, 4); addBall(d, '#ffe27a', x, ly + 4.4, z, 0.6); }
    [[-60, 58], [-68, 46], [-50, 62], [-64, 68]].forEach(function (p) { var sy = h8(p[0], p[1]); addBall(d, '#ffffff', p[0], sy + 1.4, p[1], 2); addBall(d, '#ffffff', p[0], sy + 4, p[1], 1.4); addBall(d, '#ffffff', p[0], sy + 6, p[1], 1); addCone(d, '#ff8a3d', p[0], sy + 6, p[1] + 1.2, 0.3, 0.8); addCyl(d, '#2b2b44', p[0], sy + 7.3, p[1], 0.8, 1.2); });
    for (i = 0; i < 4; i++) { var px = 50 + i * 4.6, pz = -22 - i * 8.4; addCyl(d, '#6b7a99', px + 5, h8(px + 5, pz) + 7, pz, 0.4, 14); }
    sprinkle(L, 460, function (x, y, z, rnd, n) {
      if (Math.hypot(x, z) > 90) return;
      if (n % 7 === 0) { var s = 0.8 + rnd() * 0.7; addCyl(d, '#8a5a3b', x, y + s, z, 0.4 * s, 2 * s); addCone(d, '#2f8f6b', x, y + 3.4 * s, z, 2.8 * s, 2.8 * s); addCone(d, '#2f8f6b', x, y + 5.1 * s, z, 2.1 * s, 2.6 * s); addCone(d, '#ffffff', x, y + 6.8 * s, z, 1.4 * s, 2.4 * s); }
      else if (n % 3 === 0) addBall(d, '#ffffff', x, y, z, 0.8 + rnd(), 0.5, 0.8 + rnd());
    });
  };
  return L;
};
THEMES.l8 = {top: '#1b2f7a', low: '#f3b7d8', ground: '#eef6ff', ground2: '#ffffff', side: '#8fa9d6', sand: '#bfe4ff', path: '#c9b9a8', accent: ['#ff4d6d', '#2ec4b6', '#ffd23f', '#9b5de5'], tune: 2};

// ---------- 3. Blanket Fort Mountain: a whole bedroom ----------
function h4(x, z) {
  var y = Math.max(0, mound(x, z, 0, -38, 38, 11, 18), mound(x, z, -58, 44, 22, 14, 0), mound(x, z, 58, 44, 18, 7, 4), mound(x, z, 62, -52, 22, 9, 6));
  var d = Math.hypot(x, z + 38);
  if (d < 36 && d > 11) y += (noise2(x * 0.14, z * 0.14) - 0.4) * 1.1 * smooth01((36 - d) / 8);
  return y;
}
LEVELS.l4 = function () {
  var L = bigWorld('l4', h4, [[[0, 76], [-6, 60], [-28, 48], [-44, 26], [-40, 0], [-22, -14], [-8, -28], [0, -34]], [[-6, 60], [24, 50], [46, 32], [50, 6], [34, -14], [14, -26], [4, -36]],
    [[50, 6], [66, -20], [52, -40]], [[-44, 26], [-62, 34], [-58, 46]], [[-40, 0], [-56, -14], [-66, -28]]]);
  var i;
  L.bounds = {x0: -90, x1: 90, z0: -90, z1: 90};
  // the fort on top: four posts you can stand between
  [[-7, -7], [7, -7], [-7, 7], [7, 7]].forEach(function (p) { L.block(p[0], -38 + p[1], 1.2, 1.2, 8, {round: true, post: true}); });
  L.rooms.push({x: 0, z: -38, hx: 8, hz: 8, kind: 'fort'});
  // blanket tunnel maze
  [[-70, 38, 1.4, 18], [-46, 34, 1.4, 10], [-58, 56, 24, 1.4], [-64, 34, 12, 1.4], [-60, 46, 12, 1.4], [-52, 40, 1.4, 12]].forEach(function (w) { L.block(w[0], w[1], w[2], w[3], 3.2, {wall: true, fort: true}); });
  // trampoline beds, and the shelf above them
  [[56, 48], [68, 34], [52, 28]].forEach(function (p) { L.block(p[0], p[1], 10, 9, 1.6, {bounce: true, bed: true}); });
  L.step(74, 10.5, 50, 10, 10, '#c9874f');
  // a stack of books up to the high shelf
  for (i = 0; i < 12; i++) L.step(46 + i * 2.9, 6 + i * 1.15, -66, 3.4, 8, pick(i));
  L.step(83, 19.8, -66, 9, 14, '#c9874f');
  // round the edge of the room: a ledge of pillows
  for (i = 0; i < 6; i++) L.step(-20 + i * 7.5, 2 + Math.sin(i) * 0.6, 22 - (i % 2) * 4, 5, 5, pick(i + 2), {round: true});
  L.ride('train', [[54, 1.2, 10], [30, 1.2, 56], [-18, 1.2, 62], [-30, 1.2, 14], [20, 1.2, 8]], 7, 6, 4);
  // spiral slide: from the mountain top round to the floor
  [[-9, -31, -24, -30], [-24, -30, -30, -16], [-30, -16, -24, -2], [-24, -2, -12, 2]].forEach(function (s) { L.slides.push({x0: s[0], z0: s[1], x1: s[2], z1: s[3], w: 6}); });
  L.star(83, -66); L.star(74, 50); L.star(-66, -30); L.star(-66, 46);
  L.foe('bunny', -10, 44, 9); L.foe('sock', 24, 34, 9); L.foe('teeth', -34, -44, 9); L.foe('jack', 40, -30, 3); L.foe('bunny', 20, -6, 8);
  L.foe('vac', -6, 16, 12); L.foe('sock', -62, -26, 7); L.foe('teeth', 56, -12, 9); L.foe('bunny', -30, 70, 8);
  L.spawn = [0, 0, 76]; L.cage = [0, 0, -40]; L.doll = 'coco';
  L.spots = [[0, -38, 39], [-58, 44, 18], [58, 44, 20], [62, -52, 24], [-68, -30, 22], [0, 76, 10], [0, 20, 30]];
  L.walls = true;
  L.scenery = function (d, roofs) {
    var y = 18, i;
    // the bedroom itself
    [[-99, 0, 3, 201], [99, 0, 3, 201], [0, -99, 201, 3], [0, 99, 201, 3]].forEach(function (w) { addBox(d, '#5c4a9c', w[0], 26, w[1], w[2], 56, w[3]); addBox(d, '#ffe0b0', w[0] * 0.982, 2.4, w[1] * 0.982, w[2] > 4 ? w[2] : 1, 4.8, w[3] > 4 ? w[3] : 1); addBox(d, '#ffe0b0', w[0] * 0.982, 44, w[1] * 0.982, w[2] > 4 ? w[2] : 1, 1.4, w[3] > 4 ? w[3] : 1); });
    addBox(d, '#101a55', -34, 30, -96.8, 34, 26, 1); addBall(d, '#fff3b0', -41, 35, -96, 4.5, 4.5, 0.5);
    [-17, 0, 17].forEach(function (s) { addBox(d, '#ffffff', -34 + s, 30, -96, 1.2, 26, 0.6); }); addBox(d, '#ffffff', -34, 30, -96, 35, 1.2, 0.6); [-22, 22].forEach(function (s) { addBox(d, '#ff8fc7', -34 + s, 30, -95, 9, 32, 1.4); });
    for (i = 0; i < 24; i++) addBall(d, '#ffffff', -48 + (i * 11.3) % 28, 22 + (i * 7) % 18, -96, 0.35);
    addBox(d, '#c98a55', 30, 20, -96.8, 20, 40, 1); addBall(d, '#ffd23f', 23, 18, -96, 1.2);
    for (i = 0; i < 5; i++) { addBox(d, pick(i), 96.8, 26, -60 + i * 30, 0.6, 14, 11); addBox(d, '#ffffff', 96.4, 26, -60 + i * 30, 0.4, 10, 8); }
    // the fort roof
    var roof = new Lump(); roof.add(BOX, '#ff6fb5', 0, y + 9, -38, 17, 0.8, 17); roof.add(CONE, '#ffca3a', 0, y + 13, -38, 9, 7, 9); roof.add(LOW, '#ffffff', 0, y + 17, -38, 1, 1, 1);
    roofs.push({x: 0, z: -38, hx: 9, hz: 9, mesh: roof.mesh()});
    [[-7, -45], [7, -45], [-7, -31], [7, -31]].forEach(function (p) { addCyl(d, '#c9874f', p[0], y + 4, p[1], 0.6, 9); });
    addBox(d, '#8ab4ff', 0, y + 4, -45.6, 15, 9, 0.5); addBox(d, '#7ee0c3', -7.8, y + 4, -40, 0.5, 9, 10); addBox(d, '#7ee0c3', 7.8, y + 4, -40, 0.5, 9, 10);
    // pillows lying on the mountain
    for (i = 0; i < 46; i++) { var a = i * 2.4, r = 14 + (i * 7) % 22, x = Math.cos(a) * r, z = -38 + Math.sin(a) * r; if (nearPaths(x, z, L.paths) > 4) addBall(d, ['#ffd6e7', '#cfe3ff', '#fff0b8', '#d8ccff'][i % 4], x, h4(x, z) - 0.2, z, 2.4 + (i % 3) * 0.5, 0.8, 1.8); }
    L.solids.forEach(function (s, n) {
      if (s.fort) { var c = ['#ff8fc7', '#7ee0c3', '#8ab4ff'][n % 3]; addBox(d, c, s.x, s.y - 2, s.z, s.w, 4, s.d); addBox(d, '#ffffff', s.x, s.y + 0.1, s.z, s.w + 0.5, 0.35, s.d + 0.5); }
      if (s.bed) { addBox(d, '#c9874f', s.x, s.y - 1.4, s.z, s.w + 0.6, 1.4, s.d + 0.6); addBox(d, pick(n), s.x, s.y - 0.4, s.z, s.w, 0.8, s.d); addBox(d, '#ffffff', s.x - 3, s.y + 0.15, s.z, 2.6, 0.3, s.d - 2); }
    });
    // arches over the tunnel maze
    [[-64, 40], [-52, 50]].forEach(function (p, n) { for (var j = 0; j <= 8; j++) { var an = j * Math.PI / 8; addBox(d, n ? '#7ee0c3' : '#ff8fc7', p[0] + Math.cos(an) * 6, 2.6 + Math.sin(an) * 4, p[1], 2.8, 1.2, 8, 0, an + Math.PI / 2); } });
    // under the big bed: dark, with friendly glowing eyes
    var under = new Lump(); under.add(BOX, '#5a3a6e', -72, 13, -30, 34, 4, 44); under.add(BOX, '#ffffff', -72, 16, -44, 26, 2.4, 12);
    roofs.push({x: -72, z: -30, hx: 17, hz: 22, mesh: under.mesh()});
    [[-87, -50], [-57, -50], [-87, -10], [-57, -10]].forEach(function (p) { addCyl(d, '#5a3a6e', p[0], 6, p[1], 1.6, 12); });
    addBox(d, '#1a1030', -88, 5.5, -30, 1, 11, 42);
    [[-78, -44], [-74, -26], [-82, -16], [-60, -46]].forEach(function (p) { addBall(d, '#d8ff5a', p[0], 4, p[1], 0.7); addBall(d, '#d8ff5a', p[0] + 2.2, 4, p[1], 0.7); });
    // the spiral slide's candy stripes
    L.slides.forEach(function (s, n) { for (var k = 0; k <= 1; k += 0.14) { var sx = s.x0 + (s.x1 - s.x0) * k, sz = s.z0 + (s.z1 - s.z0) * k; addBall(d, k % 0.28 < 0.1 ? '#4cc9f0' : '#ffd23f', sx, h4(sx, sz) + 0.1, sz, 2.4, 0.25, 2.4); } });
    for (i = 0; i < 56; i++) { var t = i / 56 * 6.283; addBox(d, '#6b4a3a', Math.cos(t) * 56, 0.2, Math.sin(t) * 46 + 14, 3.4, 0.3, 1, -t); }
    sprinkle(L, 190, function (x, y, z, rnd, n) { if (y > 0.5) return; var s = 0.8 + rnd() * 1.6; addBox(d, pick(n), x, s / 2 - 0.05, z, s, s, s, rnd() * 3); });
    addCyl(d, '#ffd23f', 82, 14, 66, 1, 28); addCone(d, '#ff8fc7', 82, 33, 66, 12, 12);
  };
  return L;
};
THEMES.l4 = {top: '#141a4a', low: '#8a5bb0', ground: '#c58f5e', ground2: '#d3a06d', side: '#7d5aa8', sand: '#d9b98a', path: '#ff9ec4', accent: ['#ffd23f', '#7ee0c3', '#8ab4ff', '#ff8fc7'], tune: 4};

FRIENDS.l1 = {who: 'bear', at: [-6, 70], item: 'duck', things: [[-41, -6], [62, 6], [-22, 44]], present: [-66, 62]};
FRIENDS.l8 = {who: 'penguin', at: [-6, 70], item: 'mitten', things: [[-16, 30], [52, 14], [-30, -36]], present: [-58, 58]};
FRIENDS.l4 = {who: 'cat', at: [-6, 70], item: 'sock', things: [[56, 48], [-56, 50], [52, -40]], present: [-80, -18]};

// ---------- building the look ----------
function worldGround(scene, L) {
  var th = L.theme, ground = new T.Color(th.ground), ground2 = new T.Color(th.ground2), side = new T.Color(th.side), sand = new T.Color(th.sand), path = new T.Color(th.path);
  var W = L.gw, sun = new V3(0.5, 0.62, 0.4).normalize(), pos = new Float32Array(W * W * 3), col = new Float32Array(W * W * 3), c = new T.Color(), n = new V3(), i, j;
  for (j = 0; j < W; j++) for (i = 0; i < W; i++) {
    var x = L.gx + i * L.cs, z = L.gz + j * L.cs, y = L.grid[j * W + i];
    var dx = L.cell(i - 1, j), dx2 = L.cell(i + 1, j), dz = L.cell(i, j - 1), dz2 = L.cell(i, j + 1);
    if (dx === VOID) dx = y; if (dx2 === VOID) dx2 = y; if (dz === VOID) dz = y; if (dz2 === VOID) dz2 = y;
    var steep = Math.hypot(dx2 - dx, dz2 - dz) / (2 * L.cs);
    c.copy(ground).lerp(ground2, noise2(x * 0.13, z * 0.13));
    if (L.id === 'l4') {
      if (y < 0.3) { c.offsetHSL(0, 0, (Math.floor((x + 200) / 4) % 2) * 0.05 - 0.02); var rug = Math.hypot(x, z - 20); if (rug < 30) c.set(Math.floor(rug / 5) % 2 ? '#7ec8e3' : '#ffe08a'); }
      else c.set((Math.floor(x / 7) + Math.floor(z / 7)) % 2 ? '#ff9ec4' : '#a9a0ff');
    }
    if (L.water !== undefined && y < -0.6) c.copy(sand);
    if (steep > 0.95 && L.id !== 'l4') c.copy(side);
    if (L.ice && L.ice.some(function (o) { return Math.hypot(x - o.x, z - o.z) < o.r; })) c.set((Math.floor(x / 6) + Math.floor(z / 6)) % 2 ? '#a8dcff' : '#bfe8ff');
    var far = nearPaths(x, z, L.paths);
    if (far < 3.2 && y > -0.7) c.lerp(path, smooth01((3.2 - far) / 1.4));
    // shadows are worked out once and painted on, so they cost nothing while playing
    var lit = 1;
    for (var t = 3; t < 45; t += 3) { var hh = L.h(x + sun.x * t, z + sun.z * t); if (hh !== VOID && hh > y + sun.y * t) { lit = 0.68; break; } }
    n.set(dx - dx2, 2 * L.cs, dz - dz2).normalize();
    c.multiplyScalar((0.56 + 0.52 * Math.max(0, n.dot(sun))) * lit * (0.95 + noise2(x * 0.9, z * 0.9) * 0.1));
    var k = (j * W + i) * 3;
    pos[k] = x; pos[k + 1] = y; pos[k + 2] = z; col[k] = c.r; col[k + 1] = c.g; col[k + 2] = c.b;
  }
  var mat = new T.MeshBasicMaterial({vertexColors: true}), S = 13;
  for (var tz = 0; tz < W - 1; tz += S) for (var tx = 0; tx < W - 1; tx += S) {
    var p = [], cc = [], index = [], wide = Math.min(S, W - 1 - tx) + 1, deep = Math.min(S, W - 1 - tz) + 1;
    for (j = 0; j < deep; j++) for (i = 0; i < wide; i++) { var at = ((tz + j) * W + tx + i) * 3; p.push(pos[at], pos[at + 1], pos[at + 2]); cc.push(col[at], col[at + 1], col[at + 2]); }
    for (j = 0; j < deep - 1; j++) for (i = 0; i < wide - 1; i++) { var a = j * wide + i; index.push(a, a + wide, a + 1, a + 1, a + wide, a + wide + 1); }
    var g = new T.BufferGeometry(); g.setIndex(index);
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(cc, 3));
    scene.add(new T.Mesh(g, mat));
  }
}

// the faraway view: one painted ring, so the edge of the world looks like it carries on
function backdrop(scene, L) {
  if (!L.backdrop) return;
  var cv = document.createElement('canvas'); cv.width = 2048; cv.height = 256;
  var g = cv.getContext('2d'), snow = L.backdrop === 'snow', ground = L.theme.ground;
  var seed = 11; function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  function ridge(base, high, color, cap, bumps) {
    g.fillStyle = color; g.beginPath(); g.moveTo(0, 256);
    var pts = [], i;
    for (i = 0; i <= bumps; i++) pts.push([i * 2048 / bumps, base - (i % 2 ? high * (0.55 + rnd() * 0.45) : high * 0.15)]);
    pts[bumps][1] = pts[0][1];
    pts.forEach(function (p, n) { if (!n) g.lineTo(p[0], p[1]); else { var q = pts[n - 1]; if (snow) g.lineTo(p[0], p[1]); else g.bezierCurveTo(q[0] + 30, q[1], p[0] - 30, p[1], p[0], p[1]); } });
    g.lineTo(2048, 256); g.fill();
    if (cap) pts.forEach(function (p, n) { if (n % 2) { g.fillStyle = cap; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[0] - 26, p[1] + 24); g.lineTo(p[0] - 8, p[1] + 17); g.lineTo(p[0] + 6, p[1] + 27); g.lineTo(p[0] + 24, p[1] + 21); g.fill(); } });
  }
  ridge(150, 120, snow ? '#7d8fc4' : '#9fd0f0', snow ? '#ffffff' : null, 18);
  ridge(185, 90, snow ? '#a9bbe4' : '#86cf9a', snow ? '#ffffff' : null, 26);
  ridge(215, 60, snow ? '#d5e2f8' : '#68c46a', null, 34);
  for (var i = 0; i < 260; i++) {
    var x = rnd() * 2040, y = 190 + rnd() * 36, s = 6 + rnd() * 10;
    if (snow) { g.fillStyle = '#2f7a68'; g.beginPath(); g.moveTo(x, y - s * 2); g.lineTo(x - s * 0.8, y); g.lineTo(x + s * 0.8, y); g.fill(); }
    else { g.fillStyle = i % 9 ? '#3fae52' : '#ff9fcb'; g.beginPath(); g.arc(x, y, s * 0.8, 0, 7); g.fill(); }
  }
  g.fillStyle = ground; g.fillRect(0, 226, 2048, 30);
  var tex = new T.CanvasTexture(cv); tex.wrapS = T.RepeatWrapping;
  var ring = new T.Mesh(new T.CylinderGeometry(185, 185, 92, 48, 1, true), new T.MeshBasicMaterial({map: tex, transparent: true, side: T.BackSide, fog: false, depthWrite: false}));
  var rim = L.backdrop === 'snow' ? 4.8 : 8.8;
  ring.position.y = 26 + rim; ring.renderOrder = -1; scene.add(ring);
  var apron = new T.Mesh(new T.RingGeometry(103, 186, 48), new T.MeshBasicMaterial({color: ground, fog: false, side: T.DoubleSide}));
  apron.rotation.x = -Math.PI / 2; apron.position.y = rim; scene.add(apron);
}

var roofs = [], flakes = null;
function buildBigWorld(scene, L) {
  worldGround(scene, L);
  var d = new Patches(), th = L.theme;
  roofs = []; L.scenery(d, roofs); d.into(scene);
  roofs.forEach(function (r) { scene.add(r.mesh); });
  // moving platforms keep their own look; still ones that are not part of the scenery get drawn here
  var l = new Patches();
  L.solids.forEach(function (s, i) { if (!s.skin && !s.move) platformShape(l, s, th, s.x, s.y, s.z, i); });
  l.into(scene);
  backdrop(scene, L);
  flakes = null;
  if (L.snowing) {
    var dome = new T.Mesh(new T.SphereGeometry(150, 32, 16, 0, 6.283, 0, 1.6), new T.MeshBasicMaterial({color: '#cfefff', transparent: true, opacity: 0.07, side: T.BackSide, depthWrite: false, fog: false})); scene.add(dome);
    var p = []; for (var i = 0; i < 500; i++) p.push(Math.random() * 60 - 30, Math.random() * 26, Math.random() * 60 - 30);
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    flakes = new T.Points(g, new T.PointsMaterial({color: '#ffffff', size: 0.28})); flakes.frustumCulled = false; scene.add(flakes);
  }
}
function liveBigWorld(dt) {
  roofs.forEach(function (r) { r.mesh.visible = !(Math.abs(me.x - r.x) < r.hx && Math.abs(me.z - r.z) < r.hz); });
  if (!flakes) return;
  var a = flakes.geometry.attributes.position.array;
  for (var i = 1; i < a.length; i += 3) { a[i] -= dt * 2.4; if (a[i] < -2) a[i] += 26; }
  flakes.geometry.attributes.position.needsUpdate = true;
  flakes.position.set(me.x, me.y - 2, me.z);
}

// ---------- the dollhouse living room ----------
var oldHub = LEVELS.hub;
LEVELS.hub = function () {
  var L = oldHub();
  L.room = true;
  return L;
};
function livingRoom(scene) {
  var d = new Lump(), i;
  // walls, windows and the things that make it a home
  [[-47, -8, 1, 74], [47, -8, 1, 74], [0, -45, 94, 1]].forEach(function (w) { d.add(BOX, '#ffd9e8', w[0], 9, w[1], w[2], 20, w[3]); d.add(BOX, '#c9874f', w[0] * 0.99, 1.2, w[1] * 0.99, w[2] > 2 ? w[2] : 0.6, 2.4, w[3] > 2 ? w[3] : 0.6); });
  for (i = -40; i <= 40; i += 6) d.add(BOX, '#ffc2da', i, 9, -44.3, 1.4, 20, 0.2);
  [-26, 26].forEach(function (x) { d.add(BOX, '#ffffff', x, 11, -44, 12, 9, 0.4); d.add(BOX, '#8fd8ff', x, 11, -43.7, 11, 8, 0.3); d.add(BOX, '#ffffff', x, 11, -43.4, 0.4, 8, 0.2); d.add(BOX, '#ffffff', x, 11, -43.4, 11, 0.4, 0.2); [-7, 7].forEach(function (s) { d.add(BOX, '#ff6fb5', x + s, 11, -43.2, 2.6, 11, 0.8); }); });
  d.add(CYL, '#7ee0c3', 0, 0.04, -4, 14, 0.06, 10); d.add(CYL, '#fff0b8', 0, 0.07, -4, 9, 0.06, 6.4); d.add(CYL, '#ff8fc7', 0, 0.1, -4, 4, 0.06, 3);
  // sofa, lamps and plants along the sides
  d.add(BOX, '#9b5de5', -40, 1.4, 16, 6, 2.8, 14); d.add(BOX, '#8a4cd4', -43, 3.6, 16, 2, 5, 14); [9, 23].forEach(function (z) { d.add(BOX, '#8a4cd4', -40, 3, z, 6, 2.4, 2); });
  [12, 18].forEach(function (z) { d.add(LOW, '#ffca3a', -39.5, 3.4, z, 1.4, 1.1, 1.8); });
  [[42, 18], [-42, -38], [42, -38]].forEach(function (p) { d.add(CYL, '#c96b3a', p[0], 1.2, p[1], 1.4, 2.4, 1.4); for (var k = 0; k < 6; k++) d.add(LOW, k % 2 ? '#3fae5a' : '#57c94a', p[0] + Math.cos(k) * 1, 3.6 + (k % 3), p[1] + Math.sin(k) * 1, 1.1, 1.6, 1.1); });
  d.add(CYL, '#ffffff', 40, 4, 4, 0.3, 8, 0.3); d.add(CONE, '#ffd23f', 40, 8.6, 4, 2.6, 3, 2.6);
  scene.add(d.mesh());
}
// a golden arch with the world's name over it
function goldSign(parent, text, y, wide) {
  var cv = document.createElement('canvas'); cv.width = 512; cv.height = 112;
  var g = cv.getContext('2d'); g.fillStyle = '#2b2a6b'; g.beginPath(); g.rect(6, 6, 500, 100); g.fill(); g.lineWidth = 12; g.strokeStyle = '#ffd23f'; g.stroke();
  g.fillStyle = '#ffffff'; g.font = '900 44px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 256, 58, 470);
  var s = new T.Sprite(new T.SpriteMaterial({map: new T.CanvasTexture(cv)})); s.scale.set(wide, wide * 112 / 512, 1); s.position.y = y; parent.add(s);
}
