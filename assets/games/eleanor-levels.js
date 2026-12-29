// The playroom and five worlds. Each world is solid ground (a height map) with things to climb on it.
var THEMES = {
  hub: {top: '#8f7bff', low: '#ffd9ec', ground: '#ffb3c9', side: '#d9668f', path: '#ffd9e6', accent: ['#ffd23f', '#4cc9f0', '#8ac926'], tune: 0},
  l1: {top: '#3d9bff', low: '#d8f4ff', ground: '#72d455', side: '#b98050', path: '#f1d592', accent: ['#ff595e', '#ffca3a', '#4cc9f0', '#9b5de5'], tune: 1},
  l2: {top: '#8fd8ff', low: '#f3fcff', ground: '#d5ecf5', alt: '#aed7ea', side: '#8fc3da', path: '#ffc2dc', accent: ['#ffd23f', '#ff8fc7', '#7ee0c3'], tune: 2, water: '#35b6e8'},
  l3: {top: '#ff9ecf', low: '#fff1d6', ground: '#f6d296', side: '#c27c45', path: '#fff0c9', accent: ['#ff6fb5', '#7ee0c3', '#fff3b0', '#c9a0ff'], tune: 3, water: '#7a4324'},
  l4: {top: '#27336e', low: '#c58fd6', ground: '#c99a6b', alt: '#b98a5e', side: '#8d6ab8', path: '#ffd6a5', accent: ['#ffd23f', '#7ee0c3', '#8ab4ff', '#ff8fc7'], tune: 4},
  l5: {top: '#2a1a55', low: '#ff9a76', ground: '#9d8cf0', alt: '#8a78dc', side: '#54438f', path: '#ffd23f', accent: ['#ffd23f', '#ff595e', '#4cc9f0'], tune: 5, water: '#ff6fb5'}
};

var GX = -64, GZ = -90, GW = 129, GD = 137, VOID = -999;

function Level(id) {
  this.id = id; this.theme = THEMES[id];
  this.solids = []; this.ops = []; this.enemies = []; this.stars = []; this.paths = []; this.slides = []; this.kill = -14;
  this.base = 0; this.gx = GX; this.gz = GZ; this.gw = GW; this.gd = GD; this.cs = 1; this.bounds = {x0: -46, x1: 46, z0: -70, z1: 26};
}
Level.prototype.setGrid = function (x, z, w, d, cell) { this.gx = x; this.gz = z; this.gw = w; this.gd = d; this.cs = cell; };
// ---- shaping the ground (later shapes go on top) ----
Level.prototype.op = function (f) { this.ops.push(f); };
function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
// a cone with a flat top: walkable if (R - rTop) is more than about twice h
Level.prototype.hill = function (x, z, R, rTop, h) { this.op(function (px, pz, y) { if (y === VOID) return y; var d = Math.hypot(px - x, pz - z); return Math.max(y, h * clamp01((R - d) / (R - rTop))); }); };
Level.prototype.tier = function (x, z, r, h) { this.op(function (px, pz, y) { return y !== VOID && Math.hypot(px - x, pz - z) <= r ? Math.max(y, h) : y; }); };
Level.prototype.rect = function (x, z, hx, hz, h) { this.op(function (px, pz, y) { return Math.abs(px - x) <= hx && Math.abs(pz - z) <= hz ? h : y; }); };
Level.prototype.bowl = function (x, z, r, depth) { this.op(function (px, pz, y) { var d = Math.hypot(px - x, pz - z); return d < r ? Math.min(y, -depth * clamp01((r - d) / 3)) : y; }); };
Level.prototype.ramp = function (x0, z0, h0, x1, z1, h1, w) {
  var dx = x1 - x0, dz = z1 - z0, len = dx * dx + dz * dz;
  this.op(function (px, pz, y) {
    var t = ((px - x0) * dx + (pz - z0) * dz) / len, side = Math.abs((px - x0) * dz - (pz - z0) * dx) / Math.sqrt(len);
    return t >= 0 && t <= 1 && side <= w / 2 ? h0 + (h1 - h0) * t : y;
  });
};
Level.prototype.slide = function (x0, z0, h0, x1, z1, h1, w) { this.ramp(x0, z0, h0, x1, z1, h1, w); this.slides.push({x0: x0, z0: z0, x1: x1, z1: z1, w: w}); };
// a path winding up around a flat-topped tower
Level.prototype.spiral = function (x, z, rIn, rOut, top) {
  this.op(function (px, pz, y) {
    var d = Math.hypot(px - x, pz - z);
    if (d <= rIn) return top;
    if (d > rOut) return y;
    var f = (Math.atan2(pz - z, px - x) - Math.PI / 2) / (Math.PI * 2);
    return Math.max(y, top * (f - Math.floor(f)));
  });
};
Level.prototype.path = function (pts) { this.paths.push(pts); };
// ---- things standing on the ground ----
Level.prototype.box = function (x, y, z, w, d, o) { var s = {x: x, y: y, z: z, w: w, d: d, h: 1.6}; for (var k in o) s[k] = o[k]; this.solids.push(s); return s; };
Level.prototype.foe = function (type, x, z, r) { this.enemies.push({type: type, x: x, z: z, r: r || 7}); };
Level.prototype.star = function (x, z, lift, y) { this.stars.push({x: x, z: z, lift: lift === undefined ? 1.8 : lift, y: y}); };

// Turns the shapes into a grid, so what you see is exactly what you stand on.
Level.prototype.build = function () {
  var g = this.grid = new Float32Array(this.gw * this.gd), i, j, k;
  for (j = 0; j < this.gd; j++) for (i = 0; i < this.gw; i++) {
    var x = this.gx + i * this.cs, z = this.gz + j * this.cs, y = this.base;
    for (k = 0; k < this.ops.length; k++) y = this.ops[k](x, z, y);
    g[j * this.gw + i] = y;
  }
  var self = this;
  this.stars = this.stars.map(function (s) {
    var top = self.h(s.x, s.z);
    self.solids.forEach(function (o) { if (!o.move && over(o, s.x, s.z, 0) && o.y > top) top = o.y; });
    return [s.x, s.y !== undefined ? s.y : top + s.lift, s.z];
  });
  this.spawn[1] = this.h(this.spawn[0], this.spawn[2]) === VOID ? 0 : this.h(this.spawn[0], this.spawn[2]);
  if (this.cage) this.cage[1] = this.cageY !== undefined ? this.cageY : this.h(this.cage[0], this.cage[2]);
  return this;
};
Level.prototype.cell = function (i, j) { return i < 0 || j < 0 || i >= this.gw || j >= this.gd ? VOID : this.grid[j * this.gw + i]; };
Level.prototype.h = function (x, z) {
  var fx = (x - this.gx) / this.cs, fz = (z - this.gz) / this.cs, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
  var near = this.cell(Math.round(fx), Math.round(fz));
  if (near === VOID) return VOID;
  var a = this.cell(i, j), b = this.cell(i + 1, j), c = this.cell(i, j + 1), d = this.cell(i + 1, j + 1);
  if (a === VOID) a = near; if (b === VOID) b = near; if (c === VOID) c = near; if (d === VOID) d = near;
  return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
};

var LEVELS = {
  // A walled garden: two hills, a pond with lily pads and a giant toy tower with a path spiralling up it.
  l1: function () {
    var L = new Level('l1');
    L.hill(-27, -8, 17, 4, 6); L.hill(29, -30, 16, 4, 6); L.hill(-34, -55, 14, 3, 5);
    L.bowl(-19, -37, 11, 4); L.water = -1.2;
    L.spiral(6, -49, 6.5, 14, 10);
    L.path([[0, 18], [0, 4], [9, -8], [6, -20], [-4, -28], [6, -35]]); L.path([[9, -8], [-14, -6], [-27, -8]]); L.path([[6, -20], [18, -28], [29, -30]]);
    [[-23, -40], [-19, -37], [-15, -34]].forEach(function (p) { L.box(p[0], -0.2, p[1], 3.4, 3.4, {round: true, h: 0.6, color: '#3fbf6a'}); });
    L.box(35, 7.8, -33, 4, 4); L.box(39, 9.6, -37, 4, 4); L.box(39, 11.4, -43, 4, 4);
    L.box(-12, 1.7, 8, 4, 4, {h: 1.7}); L.box(-16, 3.4, 8, 4, 4, {h: 3.4});
    L.star(-27, -8); L.star(-19, -37); L.star(39, -43); L.star(-34, -55);
    L.foe('teeth', 10, -4); L.foe('bunny', -8, -18); L.foe('teeth', 22, -12); L.foe('sock', -27, -8, 4); L.foe('jack', 29, -30, 3); L.foe('bunny', 22, -58);
    L.spawn = [0, 0, 18]; L.cage = [8, 0, -52]; L.doll = 'pip';
    return L;
  },
  // A giant bathroom: a tub to hop or swim around, towel ramps and a tall sink counter.
  l2: function () {
    var L = new Level('l2');
    L.rect(0, -25, 23, 16, 1.5); L.rect(0, -25, 20, 13, -5); L.water = -0.6;
    L.ramp(-12, 2, 0, -12, -9.5, 1.5, 7); L.ramp(34, -25, 0, 22.5, -25, 1.5, 7); L.ramp(-34, -25, 0, -22.5, -25, 1.5, 7);
    L.tier(0, -25, 5.5, 1);
    L.rect(-4, -59, 16, 9, 7); L.ramp(33, -48, 0, 33, -52, 0.5, 8); L.ramp(33, -58, 0, 11.5, -59, 7, 8);
    L.path([[0, 18], [-12, 4], [-12, -9]]); L.path([[0, 18], [24, 4], [33, -25], [33, -58]]);
    L.box(-12, 0.3, -15, 5, 4, {h: 0.9, color: '#ff9ecb'}); L.box(-7, 0.1, -20, 5, 5, {duck: true, move: {z: 2, t: 8}});
    L.box(7, 0.1, -30, 5, 5, {duck: true, move: {x: 3, t: 9}}); L.box(12, 0.3, -35, 5, 4, {h: 0.9, color: '#9be8c8'});
    L.box(-31, 1.8, -52, 6, 6, {round: true, h: 1.8, color: '#fff'}); L.box(-31, 3.6, -57, 5, 5, {round: true, h: 3.6, color: '#fff'}); L.box(-31, 5.4, -62, 5, 5, {round: true, h: 5.4, color: '#fff'});
    L.box(-23, 6.4, -62, 6, 4, {h: 0.6, color: '#ff9ecb'});
    L.star(0, -25); L.star(-31, -62); L.star(12, -35); L.star(-26, -8);
    L.foe('sock', 10, 8); L.foe('bunny', -28, 4); L.foe('sock', 33, -40, 5); L.foe('teeth', -30, -40); L.foe('bunny', -13, -59, 4); L.foe('teeth', 15, -2);
    L.spawn = [0, 0, 18]; L.cage = [-8, 0, -61]; L.doll = 'mimi';
    return L;
  },
  // A giant countertop in the sky: a chocolate river and a layer cake mountain.
  l3: function () {
    var L = new Level('l3');
    L.base = VOID; L.rect(0, -23, 44, 47, 0); L.water = -0.8; L.bounds = {x0: -44, x1: 44, z0: -70, z1: 24};
    L.rect(0, -17, 44, 4, -3); L.rect(25, -17, 4, 4, 0);
    L.tier(-4, -46, 18, 1.9); L.tier(-4, -46, 14, 3.8); L.tier(-4, -46, 10.5, 5.7); L.tier(-4, -46, 7.5, 7.6);
    L.ramp(-4, -20, 0, -4, -29, 1.9, 6);
    L.path([[0, 18], [8, 0], [25, -10], [25, -24], [6, -26], [-4, -22]]);
    [[-14, -14.6], [-14, -19.4]].forEach(function (p) { L.box(p[0], 0.2, p[1], 3.6, 3.6, {round: true, h: 0.8, color: '#d99a5b'}); });
    L.box(-28, 0.2, -17, 4.5, 4.5, {round: true, h: 0.8, color: '#d99a5b', move: {z: 2.6, t: 7}});
    L.box(20, 0.6, -46, 5, 5, {bounce: true, round: true, h: 0.6});
    L.box(28, 7.5, -46, 7, 7, {h: 0.8, color: '#f0b86e'});
    L.box(-32, 1.8, 6, 6, 6, {h: 1.8, color: '#e7a95c'}); L.box(-34, 3.6, 0, 5, 5, {h: 3.6, color: '#d99a5b'});
    L.star(-28, -17, 0, 2.2); L.star(28, -46); L.star(-34, 0); L.star(-4, -67);
    L.foe('teeth', 12, 4); L.foe('bunny', -18, 0); L.foe('vac', -30, -36); L.foe('jack', 34, -30, 4); L.foe('sock', 24, -60); L.foe('teeth', -30, -60);
    L.spawn = [0, 0, 18]; L.cage = [-3, 0, -48]; L.doll = 'juni';
    return L;
  },
  // A bedroom: climb the pillow mountain, explore the blanket tunnels and slide back down.
  l4: function () {
    var L = new Level('l4');
    L.hill(-2, -44, 32, 8, 13); L.hill(-34, -6, 12, 4, 4);
    L.slide(3, -38, 13, 28, -14, 0, 6);
    L.path([[0, 18], [-6, -4], [-22, -22], [-26, -44], [-14, -56], [-6, -48], [-2, -44]]);
    // two blanket tunnels
    [[-28, 10], [24, -2]].forEach(function (p) {
      L.box(p[0] - 3.4, 4.8, p[1], 0.8, 11, {h: 4.8, color: '#ff8fc7', wall: true}); L.box(p[0] + 3.4, 4.8, p[1], 0.8, 11, {h: 4.8, color: '#ff8fc7', wall: true});
      L.box(p[0], 5.6, p[1], 7.6, 11, {h: 0.8, color: '#7ee0c3'});
    });
    L.box(31, 2, -52, 12, 16, {h: 2, color: '#8ab4ff'}); L.box(31, 3.3, -57, 8, 4, {h: 1.3, color: '#fff'}); L.box(31, 2.5, -48, 4, 4, {bounce: true, h: 0.5});
    L.box(31, 10, -39, 5, 5, {h: 0.8, color: '#ffd23f'});
    L.box(8, 14.8, -50, 3.5, 3.5, {h: 0.7, color: '#ffd23f'}); L.box(13, 16.6, -53, 3.5, 3.5, {h: 0.7, color: '#ff8fc7'});
    L.star(-28, 10, 0, 1.6); L.star(31, -39); L.star(13, -53); L.star(-34, -6);
    L.foe('jack', -12, 0); L.foe('bunny', 12, 6); L.foe('teeth', -30, -30); L.foe('bunny', -20, -52, 4); L.foe('vac', 22, -30, 5); L.foe('teeth', -6, -46, 3);
    L.spawn = [0, 0, 18]; L.cage = [-1, 0, -46]; L.doll = 'coco';
    return L;
  },
  // An arcade castle: cross the ball pit moat, explore the walls and towers, then face the claw.
  l5: function () {
    var L = new Level('l5');
    L.water = -0.8;
    L.rect(0, -5, 46, 4, -3); L.rect(0, -5, 4.5, 4.5, 0);
    [[-33, -18], [33, -18], [-33, -58], [33, -58]].forEach(function (p, i) { L.tier(p[0], p[1], 6, 5); });
    L.ramp(-33, -35, 0, -33, -23.5, 5, 6); L.ramp(33, -35, 0, 33, -23.5, 5, 6); L.ramp(-33, -41, 0, -33, -52.5, 5, 6); L.ramp(33, -41, 0, 33, -52.5, 5, 6);
    L.path([[0, 18], [0, -5], [0, -36]]);
    [[-24, -2.6], [-24, -7.4]].forEach(function (p) { L.box(p[0], 0.2, p[1], 3.6, 3.6, {round: true, h: 0.8, color: '#ffd23f'}); });
    L.box(24, 0.2, -5, 4.5, 4.5, {round: true, h: 0.8, color: '#4cc9f0', move: {z: 2.4, t: 7}});
    L.box(-24, 6.6, -58, 4, 4, {h: 0.6}); L.box(-18, 8.2, -61, 4, 4, {h: 0.6});
    L.star(-33, -18); L.star(33, -58); L.star(24, -5, 0, 2.2); L.star(-18, -61);
    L.foe('teeth', -14, 10); L.foe('teeth', 14, 10); L.foe('jack', -20, -28, 4); L.foe('jack', 20, -28, 4); L.foe('vac', 0, -58, 6); L.foe('bunny', -34, 8);
    L.spawn = [0, 0, 18]; L.cage = [0, 0, -52]; L.boss = {x: 0, z: -34, line: -12};
    return L;
  },
  hub: function () {
    var L = new Level('hub');
    L.base = 0; L.bounds = {x0: -29, x1: 29, z0: -17, z1: 19};
    L.spawn = [0, 0, 9];
    return L;
  }
};
var ORDER = ['l1', 'l2', 'l3', 'l4', 'l5'];
var TITLES = {hub: 'The Playroom', l1: 'Toy Box Gardens', l2: 'Bathtub Bay', l3: 'Candy Kitchen', l4: 'Blanket Fort Mountain', l5: 'Claw Machine Castle'};
