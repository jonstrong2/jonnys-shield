// Bathtub Bay, Candy Kitchen and the Haunted Dollhouse.
function mesh(scene, geo, col, x, y, z, sx, sy, sz, mat) { var m = new T.Mesh(geo, mat || mat0(col)); m.position.set(x, y, z); m.scale.set(sx, sy, sz); scene.add(m); return m; }
function mat0(col) { return new T.MeshLambertMaterial({color: col}); }
function room(d, wall, trim) {
  [[-99, 0, 3, 201], [99, 0, 3, 201], [0, -99, 201, 3], [0, 99, 201, 3]].forEach(function (w) {
    addBox(d, wall, w[0], 26, w[1], w[2], 56, w[3]); addBox(d, trim, w[0] * 0.982, 2.4, w[1] * 0.982, w[2] > 4 ? w[2] : 1, 4.8, w[3] > 4 ? w[3] : 1); addBox(d, trim, w[0] * 0.982, 44, w[1] * 0.982, w[2] > 4 ? w[2] : 1, 1.4, w[3] > 4 ? w[3] : 1); });
}
function flat(x, z) { return 0; }
function inR(x, z, cx, cz, hx, hz) { return Math.abs(x - cx) <= hx && Math.abs(z - cz) <= hz; }

// ---- 4. Bathtub Bay ----
function h2(x, z) {
  var y = 0;
  // the tub: a high rim round a basin
  var u = Math.max(Math.abs(x + 34) / 36, Math.abs(z - 0) / 30); if (u < 1.18 && u > 0.9) y = 7 * smooth01((1.18 - u) / 0.1) * smooth01((u - 0.9) / 0.08);
  // towel ramp up to the rim, and down into the sea
  if (inR(x, z, -34, 44, 6, 9)) y = Math.max(y, 7 * smooth01((53 - z) / 17));
  if (inR(x, z, 36, -58, 34, 16)) y = 11;                       // sink counter
  if (inR(x, z, 62, -30, 6, 14)) y = Math.max(y, 11 * smooth01((-16 - z) / 24));
  y = Math.max(y, mound(x, z, 56, 46, 26, 5, 9));               // bubble mountain
  if (inR(x, z, -34, 19.5, 6, 8.5)) y = Math.max(y, 7 * smooth01((z - 11) / 17));  // a ramp out of the tub
  return y;
}
LEVELS.l2 = function () {
  var L = bigWorld('l2', h2, [[[0, 76], [0, 50], [-16, 54], [-34, 52], [-34, 34]], [[0, 50], [24, 34], [40, 8], [58, -14], [62, -30], [56, -52], [36, -58]], [[24, 34], [44, 48]], [[0, 50], [6, 16], [8, -20], [-20, -48], [-56, -52]]]);
  L.paths = L.paths.slice(); L.spawn = [0, 0, 74]; L.cage = [36, 0, -62]; L.doll = 'mimi';
  L.floor = function (c, x, y, z) {
    c.set((Math.floor(x / 8) + Math.floor(z / 8)) % 2 ? '#dff6fb' : '#7fd3e6');
    if (y > 0.3 && x < 14 && z > -40) c.set('#f4f9ff');
    if (inR(x, z, -34, 44, 6, 9) && y > 0.2) c.set(Math.floor(z / 2) % 2 ? '#ff8fc7' : '#ffffff');
    if (inR(x, z, 36, -58, 34, 16)) c.set((Math.floor(x / 5) + Math.floor(z / 5)) % 2 ? '#c9a0ff' : '#b48be8');
    if (y > 0.4 && Math.hypot(x - 56, z - 46) < 26) c.set('#ffffff');
    if (inR(x, z, 8, 8, 9, 14)) c.set(Math.floor((x + z) / 3) % 2 ? '#ffd23f' : '#ffb03a');  // bath mat
  };
  L.bounds = {x0: -90, x1: 90, z0: -90, z1: 90}; L.walls = true; L.noLife = true;
  L.swim = {x: -34, z: 0, hx: 36, hz: 33, top: 5.8};
  L.slide(20, -42, 11, 20, -14, 0, 7);
  [[-40, -16], [-20, 4], [-46, -2], [-30, -2]].forEach(function (p) { L.step(p[0], 6.3, p[1], 7, 5, '#ffffff', {skin: true}); });
  L.ride('bubble', [[-56, 6, 22], [-14, 6, 20], [-12, 6, -22], [-54, 6, -22]], 6, 6, 6);
  for (var n = 0; n < 9; n++) L.block(-40 + n * 5.2, -52 - (n % 2) * 5, 5.2, 5.2, 1.4 + n * 1.1, {round: true});
  L.spots = [[-34, 0, 40], [36, -58, 34], [56, 46, 26], [0, 74, 10], [76, 10, 14]];
  L.fun = [{x: 66, z: 12, say: 'flush', coins: 12, title: 'Flushhh!'}];
  L.foe('bunny', -4, 40, 9); L.foe('teeth', 24, 14, 9); L.foe('sock', 50, 16, 8); L.foe('bunny', -50, 58, 8); L.foe('jack', -62, -60, 3);
  L.foe('vac', 34, -18, 8); L.foe('teeth', 48, -58, 8); L.foe('sock', 70, -76, 7); L.foe('bunny', 20, 62, 8);
  L.star(-34, 0); L.star(56, 46); L.star(-62, -60); L.star(20, -68);
  L.scenery = function (d) {
    var i;
    room(d, '#8fd6c9', '#ffffff');
    for (i = -90; i <= 90; i += 12) addBox(d, '#b6e8df', i, 20, -97.3, 0.5, 40, 0.3);
    // the tub's white sides, gold feet and taps
    [[-34, 34.5, 74, 2], [-34, -34.5, 74, 2], [-71.5, 0, 2, 70], [3.5, 0, 2, 70]].forEach(function (w, n) { if (n) addBox(d, '#ffffff', w[0], 3.4, w[1], w[2], 6.8, w[3]); else { addBox(d, '#ffffff', -56, 3.4, w[1], 30, 6.8, 2); addBox(d, '#ffffff', -12, 3.4, w[1], 30, 6.8, 2); } addBox(d, '#ffd23f', w[0], 7.3, w[1], w[2] + 0.8, 0.7, w[3] + 0.8); });
    [[-72, 35], [4, 35], [-72, -35], [4, -35]].forEach(function (p) { addBall(d, '#ffc21a', p[0], 1.4, p[1], 2.6, 2.4, 2.6); });
    addCyl(d, '#ffc21a', -66, 11, -20, 1.2, 9); addBox(d, '#ffc21a', -61, 15, -20, 11, 1.6, 2); addCyl(d, '#9fe4ff', -56, 9.5, -20, 0.8, 10);
    // rubber ducks, soap boats, bubbles
    [[-50, 12, 1.6], [-18, -14, 1], [-28, 18, 0.8], [-56, -8, 0.7]].forEach(function (p) { var s = p[2]; addBall(d, '#ffd83d', p[0], 4.6 + s, p[1], 3.4 * s, 2.4 * s, 2.8 * s); addBall(d, '#ffd83d', p[0] + 2.6 * s, 4.6 + 3.8 * s, p[1], 1.9 * s); addCone(d, '#ff8a3d', p[0] + 4.8 * s, 4.6 + 3.4 * s, p[1], 0.8 * s, 1.8 * s); addBall(d, '#202030', p[0] + 3.6 * s, 4.6 + 4.6 * s, p[1] + 1.4 * s, 0.35 * s); });
    [['#ff8fc7', -40, -16], ['#7ee0c3', -20, 4], ['#c9a0ff', -46, -2], ['#ffd23f', -30, -2]].forEach(function (p) { addBox(d, p[0], p[1], 5.6, p[2], 7, 1.4, 5); addBox(d, '#ffffff', p[1], 6.4, p[2], 4, 0.3, 2.6); });
    for (i = 0; i < 130; i++) { var a = i * 2.4, r = (i % 13) * 1.9; addBall(d, i % 3 ? '#ffffff' : '#e3f7ff', 56 + Math.cos(a) * r, h2(56 + Math.cos(a) * r, 46 + Math.sin(a) * r) + 0.6, 46 + Math.sin(a) * r, 0.8 + (i % 5) * 0.5); }
    // sink, mirror, toothbrush cup on the counter
    addCyl(d, '#ffffff', 14, 12, -60, 9, 2); addCyl(d, '#9fe4ff', 14, 13.1, -60, 7.6, 0.2); addCyl(d, '#cfd6e4', 14, 17, -70, 1, 9); addBox(d, '#cfd6e4', 14, 21, -66, 2, 1.4, 9);
    addBox(d, '#ffc21a', 30, 31, -97, 62, 26, 1); addBox(d, '#cdefff', 30, 31, -96.3, 57, 22, 0.6); [[12, 36, 14], [18, 30, 7]].forEach(function (m) { addBox(d, '#ffffff', m[0], m[1], -95.9, 1.4, m[2], 0.2, 0, -0.7); });
    addCyl(d, '#4cc9f0', 60, 15, -66, 4, 8); [['#ff595e', 58], ['#8ac926', 61], ['#ff6fb5', 63]].forEach(function (b, n) { addBox(d, b[0], b[1], 23, -66 + n, 0.8, 12, 0.8, 0, (n - 1) * 0.18); addBox(d, '#ffffff', b[1] - (n - 1) * 1.1, 29.4, -66 + n, 2.4, 1.4, 1); });
    // toilet-roll stairs, toilet, towel rail
    for (i = 0; i < 9; i++) { addCyl(d, '#ffffff', -40 + i * 5.2, (1.4 + i * 1.1) / 2, -52 - (i % 2) * 5, 2.6, 1.4 + i * 1.1); addCyl(d, '#c9874f', -40 + i * 5.2, 1.45 + i * 1.1, -52 - (i % 2) * 5, 1, 0.1); }
    addCyl(d, '#ffffff', 76, 5, 10, 9, 10); addCyl(d, '#7fd3e6', 76, 10.1, 10, 7, 0.2); addBox(d, '#ffffff', 90, 14, 10, 7, 20, 16);
    addBox(d, '#cfd6e4', -96, 22, 40, 1, 1, 30); addBox(d, '#ff8fc7', -95.6, 14, 40, 0.8, 16, 22);
  };
  L.extra = function (scene) {
    var bubbles = new T.InstancedMesh(BALL.clone(), new T.MeshPhongMaterial({color: '#ffffff', transparent: true, opacity: 0.45, shininess: 140, depthWrite: false}), 30), o = new T.Object3D();
    for (var i = 0; i < 30; i++) { o.position.set(-68 + (i * 17) % 68, 9 + (i % 9) * 2.4, -30 + (i * 23) % 60); o.scale.setScalar(0.8 + i % 3 * 0.5); o.updateMatrix(); bubbles.setMatrixAt(i, o.matrix); }
    scene.add(bubbles);
  };
  return L;
};
THEMES.l2 = {top: '#9fdcff', low: '#e8fbff', ground: '#dff6fb', ground2: '#dff6fb', side: '#7fd3e6', sand: '#dff6fb', path: '#a8e6c9', accent: ['#ffd23f', '#ff8fc7', '#7ee0c3', '#c9a0ff'], tune: 2};

// ---- 5. Candy Kitchen ----
function h3(x, z) {
  var y = 0;
  if (inR(x, z, 6, -68, 72, 14)) y = 12;                                   // the counter
  if (inR(x, z, 72, -38, 7, 18)) y = Math.max(y, 12 * smooth01((-18 - z) / 34));  // a baking tray leaning on it
  return y;
}
LEVELS.l3 = function () {
  var L = bigWorld('l3', h3, [[[0, 76], [-4, 56], [10, 34], [36, 20], [40, -10], [62, -20], [72, -38], [70, -62], [30, -66], [-10, -66]], [[-4, 56], [-34, 46], [-52, 18], [-60, -18], [-58, -34]], [[10, 34], [-18, 22], [-24, -8], [-4, -26], [40, -10]]]);
  L.spawn = [0, 0, 74]; L.cage = [10, 0, 6]; L.cageY = 16; L.doll = 'juni';
  L.bounds = {x0: -90, x1: 90, z0: -90, z1: 90}; L.walls = true; L.noLife = true;
  // the layer cake: four tiers, each with its own easy stairs
  var tiers = [[24, 4, '#8a5236'], [17, 8, '#ffd9a0'], [11, 12, '#ff9ecb'], [6, 16, '#fff4e6']];
  tiers.forEach(function (c) { L.block(10, 6, c[0] * 2, c[0] * 2, c[1], {round: true, cake: c[2]}); });
  L.stairs(10, 6, 25.5, 0, 8, 1.2, 0.5, ['#ffffff', '#ff8fc7']); L.stairs(10, 6, 18.8, 4, 8, 2.4, 0.5, ['#ffd23f', '#ffffff']);
  L.stairs(10, 6, 12.8, 8, 8, 3.8, 0.5, ['#ffffff', '#7ee0c3']); L.stairs(10, 6, 7.6, 12, 8, 5.4, 0.5, ['#ff8fc7', '#ffffff']);
  for (var n = 0; n < 8; n++) L.block(-48 + n * 5, -50, 5, 9, 1.5 + n * 1.5, {drawer: true});
  [[46, 40], [58, 52], [66, 34]].forEach(function (p) { L.block(p[0], p[1], 10, 10, 1.6, {round: true, bounce: true}); });
  for (n = 0; n < 4; n++) L.step(-78, 2 + n * 2, -40 + n * 5, 4.4, 4.4, pick(n), {round: true});
  L.step(-85, 10, -28, 12, 28, '#9fd8ff');
  L.ride('train', [[-30, 1.2, 62], [24, 1.2, 60], [42, 1.2, 14], [-24, 1.2, -30], [-44, 1.2, 6]], 7, 6, 4);
  L.ice = [{x: -24, z: 30, r: 11}];
  for (n = 0; n < 8; n++) L.step(-12 - n * 2.6, 2 * (n + 1), 44, 3, 5, n % 2 ? '#e8734a' : '#ffb03a');  // a stair of stacked things up to the table
  L.step(-52, 16, 40, 40, 28, '#c9874f', {skin: true});
  L.spots = [[10, 6, 29], [6, -68, 60], [-52, 40, 24], [-84, -28, 16], [0, 74, 10], [56, 42, 18]];
  L.foe('teeth', -4, 46, 9); L.foe('bunny', 36, 24, 8); L.foe('sock', -40, 6, 9); L.foe('jack', -62, 62, 3); L.foe('vac', 40, -30, 10);
  L.foe('teeth', 20, -68, 9); L.foe('bunny', -40, -66, 9); L.foe('sock', 70, 66, 8); L.foe('bunny', -16, -26, 8);
  L.floor = function (c, x, y, z) {
    c.set((Math.floor(x / 10) + Math.floor(z / 10)) % 2 ? '#fff3dc' : '#f2a7b8');
    if (y > 10 && z < -52) c.set((Math.floor(x / 4) + Math.floor(z / 4)) % 2 ? '#e9e2f5' : '#cfc4e4');
    if (inR(x, z, 72, -38, 7, 18)) c.set('#b9c2d0');
    if (Math.hypot(x + 24, (z - 30) * 1.3) < 11 && y < 1) c.set('#ffffff');
  };
  L.star(30, -70); L.star(-85, -28); L.star(-52, 40, 2, 17.8); L.star(58, 52, 0, 12);
  L.scenery = function (d) {
    var i, k;
    room(d, '#ffd48a', '#ffffff');
    // cabinets, drawers that stick out as stairs, window over the counter
    addBox(d, '#4fb8c9', 6, 6, -54.6, 144, 11.6, 1.2); for (i = -60; i <= 66; i += 18) { addBox(d, '#7ed3df', i, 6, -53.8, 15, 9, 0.5); addBall(d, '#ffd23f', i, 8, -53.2, 0.7); }
    for (i = 0; i < 8; i++) { addBox(d, '#c9874f', -48 + i * 5, 0.75 + i * 0.75, -50, 5, 1.5 + i * 1.5, 9); addBall(d, '#ffd23f', -48 + i * 5, 0.9 + i * 1.5, -45.2, 0.6); }
    L.solids.forEach(function (s) { if (s.cake) { addCyl(d, s.cake, s.x, s.y - 2, s.z, s.w / 2, 4); addCyl(d, '#ffffff', s.x, s.y - 0.15, s.z, s.w / 2 + 0.35, 0.4); } if (s.bounce && s.skin) return; });
    for (i = -60; i <= 66; i += 24) addBox(d, '#4fb8c9', i, 36, -93, 20, 17, 9);
    addBox(d, '#ffffff', -6, 24, -96.8, 30, 18, 1); addBox(d, '#8fd8ff', -6, 24, -96.2, 27, 15, 0.6); addBox(d, '#ffffff', -6, 24, -95.8, 0.8, 15, 0.3); addBall(d, '#ffd23f', 2, 28, -95.6, 3, 3, 0.4);
    // stove with a bubbling pot, mixer, jars
    addBox(d, '#3a3a52', 44, 12.2, -68, 28, 0.6, 24); [[36, -74], [52, -74], [36, -62], [52, -62]].forEach(function (p) { addCyl(d, '#ff5a3d', p[0], 12.6, p[1], 4.4, 0.3); addCyl(d, '#222233', p[0], 12.8, p[1], 3, 0.3); });
    addCyl(d, '#ff595e', 36, 17, -74, 4.6, 8); for (i = 0; i < 9; i++) addBall(d, '#ffb3d9', 36 + Math.cos(i) * 3, 21 + (i % 3), -74 + Math.sin(i * 2) * 3, 1.5);
    [['#ff6fb5', -20], ['#ffd23f', -10], ['#7ee0c3', 0]].forEach(function (j) { addCyl(d, '#dff4ff', j[1], 16, -76, 3.6, 8); addCyl(d, j[0], j[1], 14.8, -76, 3.8, 5); addCyl(d, '#c96b3a', j[1], 20.6, -76, 3.9, 1.2); });
    // the fridge with its door open
    addBox(d, '#eaf3ff', -86, 18, -44, 14, 36, 4); addBox(d, '#eaf3ff', -86, 18, -12, 14, 36, 4); addBox(d, '#cfe4ff', -92, 18, -28, 3, 36, 30); addBox(d, '#eaf3ff', -86, 37, -28, 16, 3, 36);
    [8, 18, 28].forEach(function (y) { addBox(d, '#9fd8ff', -85, y, -28, 12, 0.6, 28); for (k = 0; k < 4; k++) addCyl(d, pick(k + y), -85, y + 2.6, -38 + k * 7, 1.8, 4.4); });
    addBox(d, '#eaf3ff', -72, 18, -52, 16, 34, 3, -0.7);
    // table and chairs
    addBox(d, '#c9874f', -52, 15, 40, 40, 2, 28); [[-70, 28], [-34, 28], [-70, 52], [-34, 52]].forEach(function (p) { addCyl(d, '#b06f3a', p[0], 7, p[1], 1.6, 14); });
    addCyl(d, '#ffffff', -52, 16.6, 40, 9, 1); for (i = 0; i < 6; i++) addCyl(d, '#d99a5b', -52 + Math.cos(i) * 5, 17.6, 40 + Math.sin(i) * 5, 3, 1);
    [[-24, 46], [-78, 8]].forEach(function (p) { addBox(d, '#e8734a', p[0], 8, p[1], 11, 1.4, 11); addBox(d, '#e8734a', p[0], 16, p[1] + 5, 11, 15, 1.4); [-4, 4].forEach(function (a) { [-4, 4].forEach(function (b) { addCyl(d, '#c9582f', p[0] + a, 4, p[1] + b, 0.8, 8); }); }); });
    // cake toppings and candles
    [[24, 4, 30, 1.5], [17, 8, 22, 1.2], [11, 12, 14, 1]].forEach(function (t) { for (k = 0; k < t[2]; k++) { var a = k / t[2] * 6.283; addBall(d, k % 2 ? '#ffffff' : '#ff4d6d', 10 + Math.cos(a) * (t[0] - 1), t[1] + 0.6, 6 + Math.sin(a) * (t[0] - 1), t[3]); } });
    [-3, 3].forEach(function (a) { addCyl(d, '#4cc9f0', 10 + a, 18.6, 4, 0.5, 5); addBall(d, '#ffd23f', 10 + a, 21.7, 4, 0.7, 1.3, 0.7); });
    // jelly trampolines, lollipops, candy canes, cereal
    [[46, 40, '#ff4fa3'], [58, 52, '#8ac926'], [66, 34, '#4cc9f0']].forEach(function (j) { addCyl(d, '#ffffff', j[0], 0.3, j[1], 6.4, 0.6); addBall(d, j[2], j[0], 0.8, j[1], 5.6, 3.6, 5.6); });
    for (i = 0; i < 16; i++) { var x = -78 + (i * 41) % 160, z = -20 + (i * 29) % 90; if (Math.hypot(x - 10, z - 6) < 30 || Math.abs(x) < 12) continue; addCyl(d, '#ffffff', x, 5, z, 0.4, 10); addBall(d, pick(i), x, 11, z, 3, 3, 1.2); addBall(d, '#ffffff', x, 11, z + 1, 1.2, 1.2, 0.5); }
    sprinkle(L, 170, function (x, y, z, rnd, n) { if (y < 0.5) d.add(CYL, pick(n), x, 0.2, z, 0.7, 0.4, 0.7); });
  };
  return L;
};
THEMES.l3 = {top: '#ff9ecf', low: '#fff1d6', ground: '#fff3dc', ground2: '#fff3dc', side: '#c27c45', sand: '#fff3dc', path: '#c9a0ff', accent: ['#ff6fb5', '#7ee0c3', '#fff3b0', '#c9a0ff'], tune: 3};

// ---- 6. Haunted Dollhouse ----
var LANTERNS = [[-10, 62], [10, 62], [-12, 40], [14, 34], [-32, 20], [34, 14], [-20, -14], [20, -14], [-58, 34], [58, 36], [-52, -44], [56, -46], [-70, -4], [72, -8], [0, 16]];
function h10(x, z) { return Math.max(mound(x, z, -56, 44, 22, 9, 6), mound(x, z, 58, -50, 24, 9, 7)); }
LEVELS.l10 = function () {
  var L = bigWorld('l10', h10, [[[0, 76], [0, 50], [-4, 28], [0, 8], [0, -18]], [[0, 50], [-30, 46], [-52, 40]], [[-4, 28], [-36, 14], [-52, -16], [-46, -42], [-24, -40]], [[0, 8], [34, 10], [56, -12], [58, -44]]]);
  L.spawn = [0, 0, 74]; L.cage = [0, 0, -44]; L.cageY = 24; L.doll = 'dot';
  L.bounds = {x0: -90, x1: 90, z0: -90, z1: 90}; L.walls = true; L.noLife = true;
  L.stage = {x0: -27, x1: 27, z0: -56, z1: -23};
  // floors you can walk on, and wide shallow stairs: no jumping needed
  [8, 16, 24].forEach(function (y) { L.step(0, y, -44, 46, 20, '#8a5a78', {skin: true}); });
  for (var n = 0; n < 3; n++) {
    var way = n % 2 ? -1 : 1, z = n % 2 ? -26.5 : -31.5;
    for (var k = 0; k < 16; k++) L.step(way * (-18 + k * 2.4), n * 8 + (k + 1) * 0.5, z, 2.8, 5, '#b9885a', {skin: true, stair: true});
    L.step(way * 21.5, n * 8 + 8, -29, 6, 11, '#8a5a78', {skin: true});
  }
  L.spots = [[0, -40, 30], [-56, 44, 22], [58, -50, 12], [72, 44, 26], [0, 74, 10]];
  L.foe('ghost', -9, 46, 10); L.foe('zombie', -5, 22, 10); L.foe('skeleton', 11, 38, 8); L.foe('skeleton', -52, 36, 9); L.foe('skeleton', -62, 58, 9);
  L.foe('ghost', 34, -6, 10); L.foe('zombie', 46, 30, 9); L.foe('ghost', -40, -40, 9); L.foe('zombie', 52, -38, 9);
  L.floor = function (c, x, y, z) {
    c.set((Math.floor((x + 200) / 5)) % 2 ? '#3a2a4c' : '#332544');
    var rug = Math.hypot(x, z - 34); if (rug < 22) c.set(Math.floor(rug / 4) % 2 ? '#5a2348' : '#2a1a3a');
    if (y > 0.3) c.set('#2f4a3a');
    var g = 0; LANTERNS.forEach(function (l) { var k = 1 - Math.hypot(x - l[0], z - l[1]) / 11; if (k > 0) g += k * k * 0.55; }); return g;
  };
  L.star(-56, 44); L.star(58, -50); L.star(-12, -44, 0, 9.8); L.star(72, 44);
  L.scenery = function (d) {
    var i, k;
    room(d, '#1c1538', '#3a2a5c');
    for (i = -90; i <= 90; i += 14) addBox(d, '#251b48', i, 26, -97.3, 5, 56, 0.3);
    // the dollhouse
    addBox(d, '#4a2f5e', 0, 16, -54.8, 48, 32, 1.5); [-23.8, 23.8].forEach(function (x) { addBox(d, '#5c3a72', x, 16, -45, 1.2, 32, 19); });
    [0.1, 8, 16, 24].forEach(function (y, n) { addBox(d, '#8a5a78', 0, y - 0.35, -44, 46, 0.7, 20); addBox(d, '#2a1a3a', 0, y - 0.35, -33.9, 46.4, 0.9, 0.3); if (n < 3) [-16, -8, 8, 16].forEach(function (x, m) { addBox(d, m % 2 ? '#6b4a8c' : '#7a3a5a', x, y + 4, -53.8, 0.5, 6, 0.3); }); });
    L.solids.forEach(function (s) { if (s.stair) { addBox(d, '#c99a6a', s.x, s.y - 0.25, s.z, 2.5, 0.5, 5); addBox(d, '#5c3a72', s.x, s.y - 1.1, s.z, 0.5, 1.2, 4); } else if (s.z === -29 && s.w === 6) addBox(d, '#8a5a78', s.x, s.y - 0.3, s.z, 6, 0.6, 11); });
    addBox(d, '#2a1a3a', -13, 37, -44, 29, 1.4, 22, 0, 0.5); addBox(d, '#2a1a3a', 13, 37, -44, 29, 1.4, 22, 0, -0.5); addBox(d, '#2a1a3a', 17, 42, -48, 4, 9, 4);
    addBox(d, '#7a2f4a', -12, 1.4, -48, 9, 2, 5); addBox(d, '#7a2f4a', -12, 3.4, -50.4, 9, 4, 1); addBox(d, '#e8e0f0', 10, 9.4, -49, 8, 1.6, 6); addBox(d, '#5a3a2a', 17, 11, -52, 5, 6, 2); addCyl(d, '#d8d0e8', -12, 17.6, -46, 4, 2);
    // shelves of jack-o'-lanterns on the walls
    [-60, 60].forEach(function (x) { addBox(d, '#4a3060', x, 14, -96, 34, 1.2, 5); addBox(d, '#4a3060', x, 28, -96, 34, 1.2, 5); });
    [-96, 96].forEach(function (x) { for (i = -50; i <= 50; i += 50) addBox(d, '#4a3060', x, 16, i, 5, 1.2, 22); });
    // toy graveyard, dead tree, under the bed
    for (i = 0; i < 16; i++) { var gx = -70 + (i % 4) * 9, gz = 24 + Math.floor(i / 4) * 11, gy = h10(gx, gz); addBox(d, '#8a86a8', gx, gy + 1.8, gz, 3.4, 3.6, 1, (i % 3 - 1) * 0.2, (i % 5 - 2) * 0.07); addCyl(d, '#8a86a8', gx, gy + 3.6, gz, 1.6, 0.9); addBox(d, '#5a5678', gx, gy + 2.6, gz + 0.6, 1.6, 0.35, 0.2); addBox(d, '#5a5678', gx, gy + 2.4, gz + 0.6, 0.35, 1.8, 0.2); }
    var ty = h10(58, -50); addCyl(d, '#2a1a22', 58, ty + 8, -50, 1.8, 16); [[1, 0.9, 14], [-1, 1.1, 11], [1, 1.4, 8], [-1, 0.6, 16]].forEach(function (b) { addBox(d, '#2a1a22', 58 + b[0] * 3.6, ty + b[2], -50, 9, 0.8, 0.8, 0, b[0] * b[1] * 0.5); });
    var bed = new Lump(); bed.add(BOX, '#3a2450', 72, 13, 44, 34, 4, 40); roofs.push({x: 72, z: 44, hx: 17, hz: 20, mesh: bed.mesh()});
    [[57, 26], [87, 26], [57, 62], [87, 62]].forEach(function (p) { addCyl(d, '#3a2450', p[0], 6, p[1], 1.6, 12); });
    for (i = 0; i < 40; i++) { var wx = -92 + (i * 47) % 184, wz = -80 + (i * 31) % 168; if (Math.abs(wx) < 30 && wz < -20) continue; if (Math.abs(wx) > 8) addBox(d, pick(i), wx, 0.7, wz, 1.4, 1.4, 1.4, i); }
  };
  L.extra = function (scene) {
    var glow = document.createElement('canvas'); glow.width = glow.height = 64; var g = glow.getContext('2d'), gr = g.createRadialGradient(32, 32, 2, 32, 32, 32); gr.addColorStop(0, 'rgba(255,190,70,.9)'); gr.addColorStop(0.4, 'rgba(255,130,20,.3)'); gr.addColorStop(1, 'rgba(255,120,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    var halo = new T.SpriteMaterial({map: new T.CanvasTexture(glow), transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false});
    // every pumpkin in the room is one shape, and every glow is one more
    var lit = new Lump(), glows = [];
    function pumpkin(x, y, z, s, turn) {
      var cs = Math.cos(turn || 0), sn = Math.sin(turn || 0);
      function put(geo, col, px, py, pz, sx, sy, sz) { lit.add(geo, col, x + (px * cs + pz * sn) * s, y + py * s, z + (-px * sn + pz * cs) * s, sx * s, sy * s, sz * s, turn || 0); }
      [[-0.55, 0.72, '#e8620a'], [0, 1, '#ff7a12'], [0.55, 0.72, '#e8620a']].forEach(function (a) { put(LOW, a[2], a[0], 1, 0, a[1], 1, 1); });
      [-0.45, 0.45].forEach(function (a) { put(CONE, '#fff07a', a, 1.35, 0.98, 0.24, 0.36, 0.1); });
      for (var i = -2; i <= 2; i++) put(BOX, '#fff07a', i * 0.24, 0.6 + Math.abs(i) * 0.1, 1.02, 0.25, i % 2 ? 0.16 : 0.34, 0.08);
      put(CYL, '#3f7a3a', 0, 2.1, 0, 0.18, 0.4, 0.18);
      glows.push(x + sn * s, y + 1.1 * s, z + cs * s);
    }
    LANTERNS.forEach(function (l, i) { pumpkin(l[0] + (i % 2 ? 2.6 : -2.6), h10(l[0], l[1]), l[1], 1.4, 0); });
    [-70, -60, -50, 50, 60, 70].forEach(function (x, i) { pumpkin(x, i % 2 ? 14.6 : 28.6, -95, 2.6, 0); });
    [-1, 1].forEach(function (s) { [-50, 0, 50].forEach(function (z) { pumpkin(s * 95, 16.6, z, 2.6, -s * Math.PI / 2); }); });
    [[-19, 0.2], [19, 8], [-19, 16], [8, 24]].forEach(function (p) { pumpkin(p[0], p[1], -37, 1, 0); });
    var pm = lit.mesh(); pm.material = new T.MeshBasicMaterial({vertexColors: true}); scene.add(pm);
    var gg = new T.BufferGeometry(); gg.setAttribute('position', new T.Float32BufferAttribute(glows, 3));
    scene.add(new T.Points(gg, new T.PointsMaterial({map: halo.map, size: 9, transparent: true, blending: T.AdditiveBlending, depthWrite: false})));
    mesh(scene, BALL, 0, -44, 40, -95, 8, 8, 1, new T.MeshBasicMaterial({color: '#e8f0ff', fog: false}));
    var moon = new T.Sprite(new T.SpriteMaterial({map: halo.map, color: '#8fb0ff', transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false})); moon.position.set(-44, 40, -94); moon.scale.set(44, 44, 1); scene.add(moon);
    mesh(scene, BOX, '#3a2a5c', -44, 40, -94.5, 1, 26, 0.6); mesh(scene, BOX, '#3a2a5c', -44, 40, -94.4, 26, 1, 0.6);
  };
  return L;
};

// ---------- the spooky toys ----------
ENEMIES.skeleton = {hp: 1, speed: 2.6, hop: 0.25, r: 0.9, rises: true, make: function (g) {
  ball(g, '#f2efe0', 0, 2.3, 0, 0.62, 0.58, 0.56); part(g, BOX, '#f2efe0', 0, 1.86, 0.2, 0.55, 0.22, 0.45); eyes(g, 0.23, 2.34, 0.46, 0.18);
  part(g, BOX, '#f2efe0', 0, 1.15, 0, 0.16, 1.1, 0.16); [1.55, 1.25, 0.95].forEach(function (y, i) { part(g, BOX, '#f2efe0', 0, y, 0.05, 0.9 - i * 0.14, 0.13, 0.3); });
  [-1, 1].forEach(function (s) { part(g, BOX, '#f2efe0', s * 0.68, 1.3, 0, 0.14, 0.8, 0.14).rotation.z = s * 0.6; part(g, BOX, '#f2efe0', s * 0.28, 0.4, 0, 0.16, 0.85, 0.16); ball(g, '#f2efe0', s * 0.3, 0.06, 0.15, 0.2, 0.1, 0.32); });
}};
ENEMIES.zombie = {hp: 2, speed: 2, hop: 0.15, r: 0.9, make: function (g) {
  part(g, BOX, '#6a5a8c', 0, 1.0, 0, 0.9, 1.0, 0.6); ball(g, '#8fce6a', 0, 2.0, 0, 0.66, 0.6, 0.58); eyes(g, 0.25, 2.08, 0.5, 0.18); part(g, BOX, '#3a2a3a', 0.02, 1.68, 0.55, 0.42, 0.09, 0.08).rotation.z = 0.15;
  part(g, BOX, '#c0506a', 0.34, 2.45, 0.2, 0.32, 0.22, 0.4); [-1, 1].forEach(function (s) { part(g, BOX, '#8fce6a', s * 0.55, 1.35, 0.55, 0.22, 0.22, 1.1); part(g, BOX, '#4a3a66', s * 0.25, 0.3, 0, 0.3, 0.6, 0.34); });
}};
TITLES.l10 = 'Haunted Dollhouse';
FRIENDS.l2 = {who: 'frog', at: [-6, 70], item: 'soap', things: [[-34, -18], [56, 40], [50, -66]], present: [-80, -60]};
FRIENDS.l3 = {who: 'mouse', at: [-6, 70], item: 'cookie', things: [[-70, 66], [40, -70], [74, 10]], present: [-70, -60]};
FRIENDS.l10 = {who: 'ghost', at: [-6, 70], item: 'key', things: [[-48, 56], [58, -40], [70, 34]], present: [-74, -50]};
