// The look of each world: the ground itself and the big things around it.
function segDist(x, z, a, b) {
  var dx = b[0] - a[0], dz = b[1] - a[1], k = clamp01(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1));
  return Math.hypot(x - a[0] - dx * k, z - a[1] - dz * k);
}

function groundMesh(L) {
  var th = L.theme, p = [], n = [], col = [], i, j;
  var ground = new T.Color(th.ground), alt = new T.Color(th.alt || th.ground), side = new T.Color(th.side), path = new T.Color(th.path), c = new T.Color();
  function paint(x, z, lo, hi) {
    if (hi - lo > 0.8) return c.copy(side);
    var tile = L.id === 'l2' || L.id === 'l5' || L.id === 'l4';
    c.copy(tile && (Math.floor(x / (L.id === 'l4' ? 2 : 6)) + (L.id === 'l4' ? 0 : Math.floor(z / 6))) % 2 ? alt : ground);
    if (!tile) c.offsetHSL(0, 0, Math.sin(x * 0.17) * Math.cos(z * 0.21) * 0.05);
    if (L.id === 'l2' && hi > 0.4 && hi < 2 && Math.abs(x) < 24 && z > -42 && z < -8) c.set('#ffffff');
    if (L.id === 'l3' && lo > 1) c.set(['#ffc2dc', '#fff0c9', '#9be8c8', '#ff9ecb'][Math.max(0, Math.min(3, Math.round(lo / 1.9) - 1))]);
    if (L.id === 'l4' && lo > 0.3) c.set((Math.floor(x / 5) + Math.floor(z / 5)) % 2 ? '#ffb3c9' : '#b9a6ff');
    if (L.id === 'l1' && L.water !== undefined && lo < -0.4) c.set('#f1d592');
    var onPath = L.paths.some(function (pts) { for (var k = 1; k < pts.length; k++) if (segDist(x, z, pts[k - 1], pts[k]) < 2.2) return true; return false; });
    if (onPath) c.copy(path);
    L.slides.forEach(function (s) { if (segDist(x, z, [s.x0, s.z0], [s.x1, s.z1]) < s.w / 2) c.set(Math.floor((x + z) / 3) % 2 ? '#4cc9f0' : '#ffd23f'); });
    return c;
  }
  var A = new V3(), B = new V3(), C = new V3(), N = new V3(), M = new V3();
  function tri(pts, color) {
    A.fromArray(pts[0]); B.fromArray(pts[1]); C.fromArray(pts[2]);
    N.subVectors(C, B); M.subVectors(A, B); N.cross(M).normalize();
    for (var k = 0; k < 3; k++) { p.push(pts[k][0], pts[k][1], pts[k][2]); n.push(N.x, N.y, N.z); col.push(color.r, color.g, color.b); }
  }
  for (j = 0; j < GD - 1; j++) for (i = 0; i < GW - 1; i++) {
    var a = L.cell(i, j), b = L.cell(i + 1, j), d = L.cell(i, j + 1), e = L.cell(i + 1, j + 1);
    if (a === VOID || b === VOID || d === VOID || e === VOID) continue;
    var x = GX + i, z = GZ + j, lo = Math.min(a, b, d, e), hi = Math.max(a, b, d, e);
    tri([[x, a, z], [x, d, z + 1], [x + 1, b, z]], paint(x + 0.3, z + 0.3, lo, hi)); tri([[x + 1, b, z], [x, d, z + 1], [x + 1, e, z + 1]], paint(x + 0.7, z + 0.7, lo, hi));
    // the sides of anything floating over nothing
    var drop = -16;
    if (L.cell(i - 1, j) === VOID) { tri([[x, a, z], [x, drop, z], [x, d, z + 1]], side); tri([[x, d, z + 1], [x, drop, z], [x, drop, z + 1]], side); }
    if (L.cell(i + 2, j) === VOID) { tri([[x + 1, e, z + 1], [x + 1, drop, z + 1], [x + 1, b, z]], side); tri([[x + 1, b, z], [x + 1, drop, z + 1], [x + 1, drop, z]], side); }
    if (L.cell(i, j - 1) === VOID) { tri([[x + 1, b, z], [x + 1, drop, z], [x, a, z]], side); tri([[x, a, z], [x + 1, drop, z], [x, drop, z]], side); }
    if (L.cell(i, j + 2) === VOID) { tri([[x, d, z + 1], [x, drop, z + 1], [x + 1, e, z + 1]], side); tri([[x + 1, e, z + 1], [x, drop, z + 1], [x + 1, drop, z + 1]], side); }
  }
  var g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(n, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  return new T.Mesh(g, new T.MeshLambertMaterial({vertexColors: true, side: T.DoubleSide}));
}

function platformShape(l, s, th, x, y, z, i) {
  var geo = s.round ? CYL : BOX, k = s.round ? 0.5 : 1;
  var top = s.color || (s.bounce ? '#ff4fa3' : s.duck ? '#ffd83d' : th.accent[i % th.accent.length]);
  var dark = '#' + new T.Color(top).multiplyScalar(0.72).getHexString();
  if (s.h > 0.5) l.add(geo, dark, x, y - 0.25 - (s.h - 0.25) / 2, z, s.w * k * 0.94, s.h - 0.25, s.d * k * 0.94);
  l.add(geo, top, x, y - 0.15, z, s.w * k, 0.3, s.d * k);
  if (s.duck) {
    l.add(LOW, '#ffd83d', x + s.w * 0.6, y + 0.1, z, 1.1, 1.1, 1.1); l.add(CONE, '#ff8a3d', x + s.w * 0.6 + 1.2, y, z, 0.35, 0.9, 0.35, 0, -Math.PI / 2);
    l.add(LOW, '#222', x + s.w * 0.6 + 0.6, y + 0.55, z + 0.8, 0.17, 0.17, 0.17); l.add(LOW, '#222', x + s.w * 0.6 + 0.6, y + 0.55, z - 0.8, 0.17, 0.17, 0.17);
  }
  if (s.bounce) l.add(geo, '#ffd1ea', x, y + 0.02, z, s.w * k * 0.55, 0.06, s.d * k * 0.55);
}

function scatter(L, count, fn) {
  var seed = L.id.charCodeAt(1) * 977 + 13;
  function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  for (var i = 0; i < count; i++) {
    var x = L.bounds.x0 + rnd() * (L.bounds.x1 - L.bounds.x0), z = L.bounds.z0 + rnd() * (L.bounds.z1 - L.bounds.z0), y = L.h(x, z);
    if (y === VOID || (L.water !== undefined && y < L.water + 0.5)) continue;
    if (L.solids.some(function (s) { return over(s, x, z, 1); })) continue;
    fn(x, y, z, rnd, i);
  }
}

function decorate(l, L) {
  var th = L.theme, i, k, b = L.bounds, mx = (b.x0 + b.x1) / 2, mz = (b.z0 + b.z1) / 2, w = b.x1 - b.x0 + 2, d = b.z1 - b.z0 + 2;
  function col(n) { return th.accent[Math.floor(n) % th.accent.length]; }
  function walls(height, color, trim) {
    [[b.x0 - 1.5, mz, 2, d + 4], [b.x1 + 1.5, mz, 2, d + 4], [mx, b.z0 - 1.5, w + 2, 2]].forEach(function (s) {
      l.add(BOX, color, s[0], height / 2 - 2, s[1], s[2], height, s[3]); l.add(BOX, trim, s[0], height - 2, s[1], s[2] + 0.4, 0.8, s[3] + 0.4);
    });
  }
  if (L.id === 'l1') {
    for (i = b.x0; i <= b.x1; i += 4.6) { l.add(BOX, col(i + 50), i, 1.6, b.z0 - 1.5, 4.2, 4.2 + (Math.abs(i) % 3), 2.5); l.add(BOX, col(i + 51), i, 0.9, b.z1 + 2.5, 4.2, 1.8, 2); }
    for (i = b.z0; i <= b.z1; i += 4.6) [b.x0 - 1.5, b.x1 + 1.5].forEach(function (x, s) { l.add(BOX, col(i + s + 200), x, 1.6, i, 2.5, 4.2 + (Math.abs(i) % 3), 4.2); });
    scatter(L, 500, function (x, y, z, rnd, n) {
      if (n % 17 === 0 && Math.abs(x) > 6) { var s = 0.8 + rnd() * 0.6; l.add(CYL, '#8a5a3b', x, y + s * 1.3, z, 0.4 * s, 2.6 * s, 0.4 * s); l.add(LOW, ['#2fbf5b', '#55d44a', '#ff9ecb'][n % 3], x, y + 3.6 * s, z, 1.9 * s, 1.8 * s, 1.9 * s); }
      else { l.add(LOW, col(rnd() * 9), x, y + 0.34, z, 0.24, 0.18, 0.24); l.add(LOW, '#2f9e44', x, y + 0.12, z, 0.08, 0.18, 0.08); }
    });
    // banding and flags on the great toy tower
    for (i = 0; i < 6; i++) { var an = i * 1.047; l.add(BOX, col(i), 6 + Math.cos(an) * 5.6, 11.2, -49 + Math.sin(an) * 5.6, 1.4, 2.4, 1.4, -an); l.add(CONE, col(i + 1), 6 + Math.cos(an) * 5.6, 13.2, -49 + Math.sin(an) * 5.6, 1.2, 1.6, 1.2); }
  } else if (L.id === 'l2') {
    walls(16, '#bfe6f5', '#fff');
    for (i = b.x0 + 5; i < b.x1; i += 10) l.add(BOX, '#d9f3fb', i, 6, b.z0 - 0.4, 8, 8, 0.2);
    // tap, waterfall, toilet rolls, toothbrush and floating bubbles
    l.add(CYL, '#cfd6e4', 0, 4, -41, 1.1, 6, 1.1); l.add(CYL, '#cfd6e4', 0, 7, -38.5, 0.9, 6, 0.9, 0, 0); l.add(BOX, '#cfd6e4', 0, 7, -38.6, 1.6, 1.4, 6); l.add(CYL, '#8fe3ff', 0, 3, -36.2, 0.5, 7, 0.5);
    [-3.4, 3.4].forEach(function (x, n) { l.add(LOW, n ? '#4cc9f0' : '#ff6fb5', x, 4.6, -41, 0.9, 0.9, 0.9); });
    l.add(CYL, '#ff8fc7', 40, 5, 12, 1, 12, 1); l.add(BOX, '#fff', 40, 12, 12, 2.2, 3, 2.2); l.add(CYL, '#7ee0c3', -41, 3, 14, 3, 6, 3); l.add(CYL, '#fff', -41, 6.4, 14, 2, 1, 2);
    scatter(L, 90, function (x, y, z, rnd) { var s = 0.2 + rnd() * 0.45; l.add(LOW, '#ffffff', x, y + s * 0.6, z, s, s, s); });
  } else if (L.id === 'l3') {
    for (i = 0; i < 26; i++) {
      var a = i * 0.242 * Math.PI * 2 / 1.6, x = Math.cos(a) * (62 + i % 3 * 9), z = -24 + Math.sin(a) * (66 + i % 4 * 7), s = 3 + i % 4;
      l.add(CYL, '#fff', x, -4, z, 0.5, 20, 0.5); l.add(LOW, col(i), x, 7 + i % 5, z, s, s, s * 0.45); l.add(LOW, '#fff', x, 7 + i % 5, z + s * 0.36, s * 0.45, s * 0.45, s * 0.2);
    }
    for (i = 0; i < 18; i++) { var an2 = i * 0.349; l.add(LOW, '#fff', -4 + Math.cos(an2) * 7.4, 7.7, -46 + Math.sin(an2) * 7.4, 0.7, 0.55, 0.7); l.add(LOW, '#ff4d6d', -4 + Math.cos(an2) * 13.9, 3.9, -46 + Math.sin(an2) * 13.9, 0.55, 0.55, 0.55); }
    [[-9, -46], [1, -44], [-4, -52]].forEach(function (p) { l.add(CYL, '#ff6fb5', p[0], 9, p[1], 0.3, 2.8, 0.3); l.add(LOW, '#ffd23f', p[0], 10.8, p[1], 0.35, 0.55, 0.35); });
    l.add(BOX, '#d99a5b', 25, -0.12, -17, 8, 0.3, 9);
    [[35, 4], [-36, -30], [36, -58]].forEach(function (p, n) { l.add(CYL, '#ffd23f', p[0], 2.2, p[1], 3, 4.4, 3); l.add(CYL, col(n), p[0], 5, p[1], 3.5, 1.4, 3.5); });
    scatter(L, 260, function (x, y, z, rnd) { l.add(BOX, col(rnd() * 9), x, y + 0.06, z, 0.55, 0.12, 0.16, rnd() * 3); });
  } else if (L.id === 'l4') {
    walls(20, '#6d5aa8', '#ffd6a5');
    l.add(BOX, '#20285c', -18, 10, b.z0 - 0.4, 16, 10, 0.3); l.add(LOW, '#fff3a0', -22, 12, b.z0 - 0.2, 2, 2, 0.3);
    for (i = 0; i < 14; i++) l.add(LOW, '#fff', -25 + i * 1.1, 7 + (i * 7) % 7, b.z0 - 0.1, 0.18, 0.18, 0.18);
    l.add(CYL, '#ffd23f', 39, 5, 16, 0.6, 10, 0.6); l.add(CONE, '#ff8fc7', 39, 12, 16, 4, 5, 4);
    for (i = 0; i < 5; i++) l.add(BOX, col(i), -41, 0.8 + i * 1.6, -62, 6 - i * 0.5, 1.5, 4, i * 0.3);
    for (i = 0; i < 40; i++) { var px = -2 + Math.cos(i * 2.4) * (10 + i % 5 * 4), pz = -44 + Math.sin(i * 2.4) * (10 + i % 5 * 4); if (segDist(px, pz, [3, -38], [28, -14]) > 5) l.add(LOW, col(i), px, L.h(px, pz), pz, 2.2, 0.7, 1.6, i); }
    scatter(L, 90, function (x, y, z, rnd) { if (y < 0.2) l.add(BOX, col(rnd() * 9), x, y + 0.45, z, 0.9, 0.9, 0.9, rnd() * 3); });
  } else if (L.id === 'l5') {
    walls(14, '#54438f', '#ffd23f');
    for (i = b.x0; i <= b.x1; i += 4) l.add(BOX, '#54438f', i, 13, b.z0 - 1.5, 2, 2, 2.2);
    [[-33, -18], [33, -18], [-33, -58], [33, -58]].forEach(function (p, n) { l.add(CYL, '#ffd23f', p[0] + (p[0] < 0 ? -4.6 : 4.6), 8, p[1], 0.3, 6, 0.3); l.add(CONE, col(n), p[0] + (p[0] < 0 ? -4.6 : 4.6), 11, p[1], 1.6, 2, 1.6); });
    for (i = 0; i < 320; i++) l.add(LOW, col(i), -44 + (i * 7.31) % 88, -1.3 + (i % 4) * 0.12, -8.4 + (i * 3.17) % 6.8, 0.55, 0.55, 0.55);
    [-38, -26, 26, 38].forEach(function (x, n) { l.add(BOX, col(n), x, 3, 20, 5, 6, 3); l.add(BOX, '#bff4ff', x, 4, 18.4, 3.8, 2.6, 0.3); l.add(LOW, '#ff595e', x - 1, 2, 18.2, 0.4, 0.4, 0.4); });
    scatter(L, 120, function (x, y, z, rnd) { l.add(BOX, col(rnd() * 9), x, y + 0.06, z, 0.5, 0.1, 0.5, rnd() * 3); });
  } else {
    [[-22, 0, 1, 36], [22, 0, 1, 36], [0, -18, 44, 1]].forEach(function (s) { l.add(BOX, '#b79cff', s[0], 1.2, s[1], s[2], 2.4, s[3]); });
    for (i = 0; i < 50; i++) { var h = i * 2.4, r = 70 + i % 7 * 9, sz = 2 + i % 4; l.add(BOX, col(i), Math.cos(h) * r, -6 + (i * 5) % 28, Math.sin(h) * r - 20, sz, sz, sz, i); }
    scatter(L, 120, function (x, y, z, rnd) { l.add(BOX, col(rnd() * 9), x, y + 0.03, z, 0.5, 0.05, 0.16, rnd() * 3); });
  }
}
