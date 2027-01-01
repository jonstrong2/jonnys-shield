// Kids Pop Demon Slayers: low-poly, hand-painted-texture art in the style of late-90s consoles. All original.
var T = THREE, TAU = Math.PI * 2, TEX = {}, MATS = {};
var BALL = new T.SphereGeometry(1, 10, 8), LOW = new T.SphereGeometry(1, 7, 5), BOX = new T.BoxGeometry(1, 1, 1),
  CONE = new T.ConeGeometry(1, 1, 6), CYL = new T.CylinderGeometry(1, 1, 1, 10), RING = new T.TorusGeometry(1, 0.07, 5, 28);

// ---------- textures, painted on small canvases so they keep that chunky console look ----------
function canvasTex(key, w, h, paint, repeat) {
  if (TEX[key]) return TEX[key];
  var cv = document.createElement('canvas'); cv.width = w; cv.height = h; paint(cv.getContext('2d'), w, h);
  var x = new T.CanvasTexture(cv); x.magFilter = T.NearestFilter; x.minFilter = T.LinearMipmapLinearFilter;
  if (T.SRGBColorSpace) x.colorSpace = T.SRGBColorSpace;
  if (repeat) { x.wrapS = x.wrapT = T.RepeatWrapping; x.repeat.set(repeat[0], repeat[1]); }
  return TEX[key] = x;
}
function shade(hex, f) {
  var n = parseInt(hex.slice(1), 16), c = [n >> 16, n >> 8 & 255, n & 255].map(function (v) { return Math.max(0, Math.min(255, Math.round(f > 0 ? v + (255 - v) * f : v * (1 + f)))); });
  return '#' + ((1 << 24) + (c[0] << 16) + (c[1] << 8) + c[2]).toString(16).slice(1);
}
function R(g, x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); }
function poly(g, pts, c) { g.fillStyle = c; g.beginPath(); g.moveTo(pts[0], pts[1]); for (var i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.fill(); }
function oval(g, x, y, rx, ry, c) { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill(); }
function grain(g, w, h, n, a) { for (var i = 0; i < n; i++) R(g, Math.random() * w | 0, Math.random() * h | 0, 2, 2, Math.random() < 0.5 ? 'rgba(0,0,0,' + a + ')' : 'rgba(255,255,255,' + a + ')'); }
// base colour with soft darker sides, as if the light was painted in
function cloth(g, w, h, base) {
  var q = g.createLinearGradient(0, 0, w, 0); [[0, -0.4], [0.25, -0.12], [0.42, 0.14], [0.58, 0], [0.75, -0.18], [1, -0.4]].forEach(function (s) { q.addColorStop(s[0], shade(base, s[1])); });
  R(g, 0, 0, w, h, q); grain(g, w, h, w * h / 40, 0.05);
}
function tmat(tex, opts) { var o = {map: tex, side: T.DoubleSide}; for (var k in opts || {}) o[k] = opts[k]; return new T.MeshLambertMaterial(o); }
function mat(c) { return MATS[c] || (MATS[c] = new T.MeshLambertMaterial({color: c, flatShading: true})); }
function glow(c, o) { var k = c + '|' + (o || 1); return MATS[k] || (MATS[k] = new T.MeshBasicMaterial({color: c, transparent: !!o, opacity: o || 1, depthWrite: !o, side: T.DoubleSide})); }
function add(p, geo, c, x, y, z, sx, sy, sz) {
  var m = new T.Mesh(geo, typeof c === 'string' ? mat(c) : c);
  m.position.set(x, y, z); m.scale.set(sx, sy === undefined ? sx : sy, sz === undefined ? sx : sz); p.add(m); return m;
}
function group(p, x, y, z) { var g = new T.Group(); g.position.set(x || 0, y || 0, z || 0); if (p) p.add(g); return g; }

// ---------- low-poly shapes ----------
// rings from bottom to top: [y, half width, half depth, x offset, z offset]. The texture wraps round, its middle facing front.
function mesh(p, pos, uv, idx, material) {
  var g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  var m = new T.Mesh(g, typeof material === 'string' ? mat(material) : material); p.add(m); return m;
}
function loft(p, rings, seg, material, caps) {
  var pos = [], uv = [], idx = [], lo = rings[0][0], hi = rings[rings.length - 1][0], n = seg + 1;
  rings.forEach(function (r) {
    for (var i = 0; i <= seg; i++) { var a = (i / seg - 0.5) * TAU; pos.push((r[3] || 0) + Math.sin(a) * r[1], r[0], (r[4] || 0) + Math.cos(a) * r[2]); uv.push(i / seg, (r[0] - lo) / (hi - lo || 1)); }
  });
  for (var j = 0; j < rings.length - 1; j++) for (var i = 0; i < seg; i++) { var a = j * n + i; idx.push(a, a + 1, a + n + 1, a, a + n + 1, a + n); }
  if (caps !== false) [0, rings.length - 1].forEach(function (j) {
    var r = rings[j], c = pos.length / 3; pos.push(r[3] || 0, r[0], r[4] || 0); uv.push(0.02, j ? 0.98 : 0.02);
    for (var i = 0; i < seg; i++) { if (j) idx.push(c, j * n + i, j * n + i + 1); else idx.push(c, j * n + i + 1, j * n + i); }
  });
  return mesh(p, pos, uv, idx, material);
}
// a tapering tube through points [x, y, z, radius]: hair tails, horns, straps
function tube(p, pts, seg, material) {
  var pos = [], uv = [], idx = [], n = seg + 1;
  pts.forEach(function (q, j) {
    for (var i = 0; i <= seg; i++) { var a = i / seg * TAU; pos.push(q[0] + Math.cos(a) * q[3], q[1], q[2] + Math.sin(a) * q[3] * 0.75); uv.push(i / seg, 1 - j / (pts.length - 1)); }
  });
  for (var j = 0; j < pts.length - 1; j++) for (var i = 0; i < seg; i++) { var a = j * n + i; idx.push(a, a + n + 1, a + 1, a, a + n, a + n + 1); }
  return mesh(p, pos, uv, idx, material);
}
function flat(p, pts, material) {
  var pos = [], uv = [], idx = [];
  for (var i = 0; i < pts.length; i += 3) { pos.push(pts[i], pts[i + 1], pts[i + 2]); uv.push(0.5 + pts[i], 0.5 + pts[i + 1]); }
  for (var k = 1; k < pts.length / 3 - 1; k++) idx.push(0, k, k + 1);
  return mesh(p, pos, uv, idx, material);
}

// ---------- the band ----------
var SINGERS = [
  {name: 'Lumi', main: '#8f4fe0', trim: '#ffc933', dark: '#241a3c', hair: '#5b2bb0', eye: '#7a3fd0', lip: '#c8456f', skin: '#f6c8a4', style: 'pony', bottom: 'shorts', blade: '#c79bff'},
  {name: 'Zizi', main: '#ff3f98', trim: '#46d6f5', dark: '#2a1830', hair: '#f453a8', eye: '#1f9fd0', lip: '#d63a6a', skin: '#ffd6bc', style: 'buns', bottom: 'skirt', blade: '#ff9ad0'},
  {name: 'Koko', main: '#12b5a8', trim: '#ff8a3c', dark: '#14283c', hair: '#1d3f7a', eye: '#0f8f84', lip: '#b84a52', skin: '#c99070', style: 'long', bottom: 'pants', blade: '#8ff5e4'}];
var OUTFITS = [null, '#f2b705', '#e8ecff', '#e0303c', '#4fbf3a', '#30304a'];

function faceTex(s) {
  return canvasTex('face' + s.name, 256, 128, function (g, w, h) {
    cloth(g, w, h, s.skin); R(g, 96, 20, 64, 100, s.skin);
    [-1, 1].forEach(function (d) {
      var x = 128 + d * 20;
      oval(g, x, 66, 12, 10, '#fff'); oval(g, x - d, 67, 8, 10, s.eye); oval(g, x - d, 68, 4, 6, '#160a24'); R(g, x - 5, 60, 4, 4, '#fff');
      poly(g, [x - 13, 60, x, 52, x + 13, 58, x + 17 * (d > 0 ? 1 : .8), 54 + (d > 0 ? 0 : 6), x + 12, 64, x, 57, x - 12, 64, x - 17 * (d < 0 ? 1 : .8), 54 + (d < 0 ? 0 : 6)], '#1c0d2c');
      R(g, x - 9, 76, 18, 2, shade(s.skin, -0.18));
      poly(g, [x - 13, 44 + (d < 0 ? 2 : 0), x, 39, x + 13, 44 + (d > 0 ? 2 : 0), x, 43], shade(s.hair, -0.35));
      oval(g, x + d * 9, 84, 8, 4, 'rgba(255,90,120,0.28)');
    });
    poly(g, [127, 74, 131, 86, 125, 86], shade(s.skin, -0.16));
    poly(g, [117, 98, 124, 95, 128, 97, 132, 95, 139, 98, 128, 101], shade(s.lip, -0.25));
    poly(g, [118, 99, 138, 99, 132, 105, 124, 105], s.lip); R(g, 124, 101, 6, 2, shade(s.lip, 0.4));
  });
}
function hairTex(s) {
  return canvasTex('hair' + s.name, 128, 128, function (g, w, h) {
    cloth(g, w, h, s.hair);
    for (var i = 0; i < 70; i++) { var x = Math.random() * w; R(g, x, Math.random() * h * 0.5, 1 + Math.random() * 2, 30 + Math.random() * 60, Math.random() < 0.5 ? shade(s.hair, -0.3) : shade(s.hair, 0.22)); }
    for (var k = 0; k < w; k += 3) R(g, k, 30 + Math.sin(k / 9) * 6, 3, 7, shade(s.hair, 0.45));
  });
}
function torsoTex(s, main) {
  return canvasTex('torso' + s.name + main, 256, 128, function (g, w, h) {
    cloth(g, w, h, main);
    // fitted stage top, cropped jacket worn open over it, with lapels, piping and studs
    R(g, 100, 0, 56, h, s.dark); poly(g, [108, 0, 148, 0, 128, 26], s.skin); R(g, 126, 30, 4, 60, shade(s.dark, 0.25));
    [-1, 1].forEach(function (d) {
      poly(g, [128 + d * 20, 0, 128 + d * 46, 0, 128 + d * 34, 50], s.dark); poly(g, [128 + d * 20, 0, 128 + d * 27, 0, 128 + d * 34, 50], s.trim);
      R(g, 128 + d * 28 - 2, 50, 4, 52, s.trim); for (var y = 56; y < 96; y += 12) oval(g, 128 + d * 38, y, 3, 3, '#f4f7ff');
    });
    R(g, 0, 98, w, 6, s.trim); R(g, 0, 104, w, 24, s.dark); R(g, 0, 110, w, 9, shade(s.trim, -0.15));
    for (var x = 6; x < w; x += 14) R(g, x, 112, 5, 5, '#f4f7ff'); R(g, 118, 106, 20, 17, '#e9eef8'); R(g, 123, 110, 10, 9, main);
    poly(g, [116, 30, 128, 20, 140, 30, 128, 46], s.trim); oval(g, 128, 31, 4, 4, '#fff');
    // a star across the back
    poly(g, [10, 30, 22, 56, 2, 42, 24, 42, 4, 58], s.trim); poly(g, [246, 30, 256, 56, 236, 42, 256, 42, 234, 58], s.trim);
  });
}
function legTex(s, main) {
  return canvasTex('leg' + s.name + main, 128, 256, function (g, w, h) {
    cloth(g, w, h, s.bottom === 'pants' ? s.dark : shade(s.dark, 0.08));
    if (s.bottom === 'pants') { R(g, 30, 0, 5, h, s.trim); R(g, 40, 0, 3, h, main); R(g, 0, 120, w, 3, shade(s.dark, -0.3)); }
    if (s.bottom !== 'pants') for (var y = 4; y < 150; y += 8) R(g, 0, y, w, 1, 'rgba(255,255,255,0.08)');
    // tall boots with a folded cuff, laces and a thick sole
    var top = s.bottom === 'pants' ? 196 : 138;
    R(g, 0, top, w, h - top, main); var q = g.createLinearGradient(0, 0, w, 0); q.addColorStop(0, 'rgba(0,0,0,.45)'); q.addColorStop(0.45, 'rgba(255,255,255,.28)'); q.addColorStop(1, 'rgba(0,0,0,.45)'); R(g, 0, top, w, h - top, q);
    R(g, 0, top, w, 12, s.trim); R(g, 0, top + 12, w, 3, '#160a24');
    for (var k = top + 22; k < 226; k += 13) { R(g, 52, k, 24, 3, '#f4f7ff'); }
    R(g, 0, 240, w, 16, '#15101f'); R(g, 0, 238, w, 4, '#e9eef8');
  });
}
function armTex(s, main) {
  return canvasTex('arm' + s.name + main, 64, 256, function (g, w, h) {
    cloth(g, w, h, s.skin); R(g, 0, 0, w, 92, main); R(g, 0, 78, w, 14, s.trim); R(g, 0, 20, w, 5, s.dark);
    R(g, 0, 168, w, 70, s.dark); R(g, 0, 168, w, 7, s.trim); R(g, 0, 226, w, 6, '#e9eef8'); grain(g, w, h, 200, 0.05);
  });
}
function skirtTex(s, main) {
  return canvasTex('skirt' + s.name + main, 256, 64, function (g, w, h) {
    cloth(g, w, h, s.bottom === 'skirt' ? main : s.dark);
    if (s.bottom === 'skirt') { for (var x = 0; x < w; x += 24) { poly(g, [x, 0, x + 9, 0, x + 14, h, x, h], 'rgba(0,0,0,.25)'); R(g, x + 16, 0, 2, h, 'rgba(255,255,255,.25)'); } R(g, 0, 46, w, 7, s.dark); R(g, 0, 56, w, 4, s.trim); }
    else { R(g, 0, h - 9, w, 5, s.trim); R(g, 112, 8, 32, 30, shade(s.dark, 0.2)); R(g, 118, 12, 20, 3, s.trim); }
    R(g, 0, 0, w, 7, shade(s.trim, -0.1));
  });
}

function hairCap(head, material, long) {
  var seg = 16, rows = 6, pos = [], uv = [], idx = [], top = 0.33;
  for (var j = 0; j <= rows; j++) for (var i = 0; i <= seg; i++) {
    var a = (i / seg - 0.5) * TAU, f = Math.abs(a), low = f < 0.85 ? 0.13 : f < 1.7 ? -0.06 : long ? -0.3 : -0.18;
    var y = low + (top - low) * Math.sin(j / rows * Math.PI / 2), r = j === rows ? 0.02 : 0.315 * Math.sqrt(Math.max(0.12, 1 - Math.pow(Math.max(0, y) / (top + 0.015), 2)));
    pos.push(Math.sin(a) * r, y, Math.cos(a) * r * 1.02 - 0.015); uv.push(i / seg, j / rows);
  }
  for (var j2 = 0; j2 < rows; j2++) for (var i2 = 0; i2 < seg; i2++) { var k = j2 * (seg + 1) + i2; idx.push(k, k + 1, k + seg + 2, k, k + seg + 2, k + seg + 1); }
  mesh(head, pos, uv, idx, material);
}

function buildSword(color) {
  var g = new T.Group(), n = 9, back = [], edge = [];
  // a long, gently curved blade that points down the local -y axis
  for (var i = 0; i < n; i++) { var k = i / (n - 1), y = -0.2 - k * 1.75, z = k * k * 0.22, w = i === n - 1 ? 0 : 0.075 * (1 - k * 0.3); back.push([y, z - w]); edge.push([y, z + w]); }
  var steel = new T.MeshBasicMaterial({color: '#f3f7ff', side: T.DoubleSide}), lit = glow(color);
  for (var j = 0; j < n - 1; j++) {
    flat(g, [0, back[j][0], back[j][1], 0.022, back[j][0], (back[j][1] + edge[j][1]) / 2, 0.022, back[j + 1][0], (back[j + 1][1] + edge[j + 1][1]) / 2, 0, back[j + 1][0], back[j + 1][1]], steel);
    flat(g, [0.022, back[j][0], (back[j][1] + edge[j][1]) / 2, 0, edge[j][0], edge[j][1], 0, edge[j + 1][0], edge[j + 1][1], 0.022, back[j + 1][0], (back[j + 1][1] + edge[j + 1][1]) / 2], lit);
  }
  add(g, CYL, '#ffc933', 0, -0.18, 0, 0.12, 0.045, 0.12); add(g, CYL, '#241a3c', 0, 0.01, 0, 0.04, 0.34, 0.04); add(g, LOW, '#ffc933', 0, 0.2, 0, 0.06);
  [-0.08, 0.02, 0.12].forEach(function (y) { add(g, CYL, color, 0, y - 0.03, 0, 0.047, 0.035, 0.047); });
  var base = group(g, 0, -0.45, 0.02), tip = group(g, 0, -1.95, 0.22);
  return {g: g, base: base, tip: tip};
}

// a tall, slim idol: hips, torso, head and two-part arms and legs so they can run and swing properly
function buildSinger(who, outfit) {
  var s = SINGERS[who], main = OUTFITS[outfit] || s.main, root = new T.Group(), body = group(root);
  var skin = tmat(canvasTex('skin' + s.name, 32, 32, function (g) { cloth(g, 32, 32, s.skin); })), leg = tmat(legTex(s, main)), arm = tmat(armTex(s, main)), hair = tmat(hairTex(s));
  var hips = group(body, 0, 1.6, 0);
  loft(hips, [[-0.2, 0.2, 0.14], [-0.04, 0.27, 0.18], [0.14, 0.2, 0.135], [0.24, 0.155, 0.11]], 10, tmat(skirtTex(s, main)));
  if (s.bottom === 'skirt') loft(hips, [[-0.42, 0.43, 0.34], [-0.12, 0.3, 0.22], [0.12, 0.21, 0.145]], 12, tmat(skirtTex(s, main)), false);
  else if (s.bottom === 'shorts') flat(hips, [-0.24, 0.08, -0.16, 0.24, 0.08, -0.16, 0.36, -0.75, -0.34, 0, -0.62, -0.38, -0.36, -0.75, -0.34], tmat(skirtTex(s, main)));
  else flat(hips, [-0.23, 0.12, 0.12, -0.08, 0.1, 0.15, -0.2, -0.65, 0.22, -0.32, -0.55, 0.18], glow(s.trim));
  var legs = [-1, 1].map(function (d) {
    var thigh = group(hips, d * 0.125, -0.08, 0);
    loft(thigh, [[-0.7, 0.082, 0.085], [-0.4, 0.108, 0.11], [-0.08, 0.135, 0.135], [0.06, 0.12, 0.12]], 8, leg);
    // the leg texture runs from hip to heel, so each half uses its own slice of it
    uvSlice(thigh.children[0], 0.5, 1);
    var shin = group(thigh, 0, -0.7, 0);
    uvSlice(loft(shin, [[-0.74, 0.085, 0.09], [-0.62, 0.068, 0.072], [-0.28, 0.112, 0.118, 0, -0.012], [0.02, 0.083, 0.088]], 8, leg), 0, 0.5);
    loft(shin, [[-0.84, 0.095, 0.17, 0, 0.07], [-0.74, 0.092, 0.15, 0, 0.055], [-0.68, 0.075, 0.09, 0, 0.01]], 8, '#231a34');
    add(shin, BOX, main, 0, -0.745, 0.12, 0.15, 0.06, 0.2);
    return {thigh: thigh, shin: shin};
  });
  var torso = group(body, 0, 1.82, 0);
  loft(torso, [[-0.02, 0.15, 0.108], [0.18, 0.19, 0.13], [0.36, 0.255, 0.165, 0, 0.012], [0.54, 0.275, 0.135], [0.66, 0.2, 0.1], [0.71, 0.075, 0.07]], 12, tmat(torsoTex(s, main)));
  loft(torso, [[0.69, 0.07, 0.07], [0.84, 0.066, 0.066]], 8, skin, false);
  add(torso, CYL, s.dark, 0, 0.73, 0, 0.078, 0.05, 0.078);
  // jacket collar and shoulder pieces
  [-1, 1].forEach(function (d) { flat(torso, [d * 0.06, 0.72, 0.09, d * 0.2, 0.74, 0.02, d * 0.14, 0.54, 0.16], tmat(skirtTex(s, main))); add(torso, CONE, s.trim, d * 0.31, 0.61, 0, 0.1, 0.13, 0.1).rotation.z = -d * 0.9; });
  var arms = [-1, 1].map(function (d) {
    var up = group(torso, d * 0.31, 0.56, 0); up.rotation.order = 'YXZ';
    uvSlice(loft(up, [[-0.46, 0.056, 0.056], [-0.22, 0.068, 0.068], [0, 0.1, 0.095], [0.08, 0.05, 0.05]], 8, arm), 0.5, 1);
    var low = group(up, 0, -0.46, 0);
    uvSlice(loft(low, [[-0.42, 0.04, 0.04], [-0.26, 0.068, 0.068], [0.02, 0.055, 0.055]], 8, arm), 0, 0.5);
    loft(low, [[-0.58, 0.028, 0.025], [-0.51, 0.055, 0.04], [-0.42, 0.04, 0.035]], 6, skin);
    return {up: up, low: low};
  });
  var head = group(torso, 0, 1.1, 0.01); head.scale.setScalar(1.08);
  loft(head, [[-0.285, 0.035, 0.04, 0, 0.14], [-0.24, 0.13, 0.15, 0, 0.055], [-0.15, 0.215, 0.235, 0, 0.012], [-0.02, 0.265, 0.27], [0.12, 0.27, 0.275], [0.24, 0.2, 0.21], [0.3, 0.07, 0.08]], 16, tmat(faceTex(s), {emissive: '#ffffff', emissiveMap: faceTex(s), emissiveIntensity: 0.2}));
  hairCap(head, hair, s.style === 'long');
  // swept fringe
  [[-0.27, -0.13, -0.04, 0.02], [-0.14, 0.08, 0.06, -0.02], [0.03, 0.2, 0.17, 0.04], [0.14, 0.28, 0.27, -0.06]].forEach(function (b) { flat(head, [b[0], 0.25, 0.24, b[2], b[3] + 0.03, 0.31, b[1], 0.23, 0.25], hair); });
  [-1, 1].forEach(function (d) { tube(head, [[d * 0.25, 0.1, 0.13, 0.055], [d * 0.29, -0.13, 0.12, 0.045], [d * 0.25, -0.4, 0.14, 0.004]], 5, hair); add(head, LOW, glow(s.trim), d * 0.29, -0.14, 0.03, 0.03, 0.055, 0.03); });
  var tails = [];
  function tail(x, y, z, pts) { var g = group(head, x, y, z); tube(g, pts, 7, hair); tails.push(g); return g; }
  if (s.style === 'pony') { tail(0, 0.25, -0.24, [[0, 0, 0, 0.09], [0, 0.12, -0.17, 0.17], [0, -0.22, -0.34, 0.18], [0, -0.75, -0.3, 0.13], [0, -1.3, -0.36, 0.005]]); add(head, RING, s.trim, 0, 0.27, -0.28, 0.11).rotation.x = 0.9; }
  else if (s.style === 'buns') [-1, 1].forEach(function (d) { add(head, BALL, hair, d * 0.22, 0.31, -0.03, 0.14); add(head, RING, s.trim, d * 0.22, 0.25, -0.02, 0.105).rotation.x = Math.PI / 2; tail(d * 0.26, 0.24, -0.08, [[0, 0, 0, 0.06], [d * 0.18, -0.2, -0.1, 0.11], [d * 0.22, -0.65, -0.12, 0.085], [d * 0.34, -1.05, -0.1, 0.004]]); });
  else { tail(0, 0, -0.17, [[0, 0.1, 0, 0.24], [0, -0.35, -0.1, 0.29], [0, -0.8, -0.1, 0.23], [0, -1.15, -0.06, 0.1]]); add(head, BOX, s.trim, 0.21, 0.2, 0.22, 0.16, 0.035, 0.05).rotation.set(0, 0.6, -0.35); }
  var sword = buildSword(s.blade); arms[1].low.add(sword.g); sword.g.position.set(0, -0.52, 0.02);
  root.userData = {body: body, hips: hips, torso: torso, head: head, legs: legs, arms: arms, tails: tails, sword: sword};
  return root;
}
function uvSlice(m, lo, hi) { var u = m.geometry.attributes.uv; for (var i = 0; i < u.count; i++) u.setY(i, lo + u.getY(i) * (hi - lo)); }

// ---------- demons ----------
function skinTex(key, base, mark) {
  return canvasTex('demon' + key, 128, 128, function (g, w, h) {
    cloth(g, w, h, base); grain(g, w, h, 900, 0.1);
    g.strokeStyle = mark; g.lineWidth = 3;
    for (var i = 0; i < 9; i++) { var x = Math.random() * w, y = Math.random() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 9, y + 13); g.lineTo(x + 2, y + 22); g.lineTo(x + 12, y + 34); g.stroke(); }
  });
}
function maskTex(key, base, eye) {
  return canvasTex('mask' + key, 256, 128, function (g, w, h) {
    cloth(g, w, h, base); grain(g, w, h, 700, 0.09);
    [-1, 1].forEach(function (d) {
      poly(g, [128 + d * 4, 58, 128 + d * 34, 34, 128 + d * 30, 60, 128 + d * 18, 68], '#190820');
      poly(g, [128 + d * 10, 57, 128 + d * 28, 44, 128 + d * 24, 60, 128 + d * 17, 63], eye); R(g, 128 + d * 18 - 2, 52, 4, 10, '#190820');
      poly(g, [128 + d * 2, 48, 128 + d * 40, 22, 128 + d * 38, 34], shade(base, -0.5));
    });
    poly(g, [96, 82, 160, 82, 150, 104, 128, 112, 106, 104], '#2a0616');
    for (var x = 100; x < 154; x += 11) poly(g, [x, 82, x + 9, 82, x + 4, x === 100 || x === 144 ? 100 : 92], '#fff6e6');
    for (var k = 108; k < 148; k += 12) poly(g, [k, 108, k + 8, 108, k + 4, 97], '#fff6e6');
  });
}
function glowing(tex) { return tmat(tex, {emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.18}); }
function horn(p, d, x, y, s, c) { tube(p, [[d * x, y, 0, 0.11 * s], [d * (x + 0.17 * s), y + 0.22 * s, 0.02, 0.075 * s], [d * (x + 0.15 * s), y + 0.52 * s, 0.1 * s, 0.002]], 5, c || mat('#f3e4c8')); }
function claw(p, x, y, z, s) { [-1, 0, 1].forEach(function (k) { add(p, CONE, '#f3e4c8', x + k * 0.06 * s, y, z, 0.03 * s, 0.16 * s, 0.03 * s).rotation.x = Math.PI - 0.5; }); }
function biped(p, skin, face, o) {
  var u = {arms: [], legs: []}, hips = group(p, 0, 0.62, 0);
  loft(hips, [[-0.1, 0.18, 0.15], [0.12, 0.23, 0.19], [0.5, 0.42, 0.28, 0, -0.03], [0.68, 0.3, 0.2]], 8, skin);
  loft(hips, [[-0.22, 0.3, 0.24], [0.08, 0.235, 0.195]], 8, tmat(skinTex('wrap' + o.wrap, o.wrap, shade(o.wrap, 0.5))), false);
  [-1, 1].forEach(function (d) {
    var l = group(hips, d * 0.17, -0.02, 0); loft(l, [[-0.6, 0.085, 0.14, 0, 0.06], [-0.46, 0.065, 0.07], [-0.3, 0.12, 0.12], [0, 0.13, 0.13]], 7, skin); claw(l, 0, -0.56, 0.22, 1); u.legs.push(l);
    var a = group(hips, d * 0.42, 0.5, 0); a.rotation.z = d * 0.35; loft(a, [[-0.72, 0.11, 0.11], [-0.42, 0.075, 0.075], [-0.2, 0.11, 0.11], [0.05, 0.14, 0.14]], 7, skin); claw(a, 0, -0.78, 0.03, 1.2); u.arms.push(a);
  });
  var head = group(hips, 0, 0.93, 0.05);
  loft(head, [[-0.27, 0.12, 0.12, 0, 0.06], [-0.13, 0.31, 0.27], [0.1, 0.33, 0.28], [0.25, 0.21, 0.19], [0.3, 0.06, 0.06]], 12, glowing(face));
  [-1, 1].forEach(function (d) { horn(head, d, 0.17, 0.18, o.horn || 1); flat(head, [d * 0.29, 0.06, 0, d * 0.56, 0.17, -0.04, d * 0.29, -0.09, 0], skin); });
  u.head = head; u.hips = hips; return u;
}
function buildDemon(kind) {
  var g = new T.Group(), body = group(g), u = {};
  if (kind === 'imp') u = biped(body, tmat(skinTex('imp', '#7a36b8', '#ff5fd0')), maskTex('imp', '#8a44c8', '#ffe44a'), {wrap: '#2b1740'});
  else if (kind === 'hopper') {
    var hide = tmat(skinTex('hop', '#2f9a66', '#b6ff6a'));
    loft(body, [[0.14, 0.36, 0.34], [0.32, 0.66, 0.6], [0.72, 0.7, 0.62], [1.06, 0.46, 0.42], [1.22, 0.14, 0.14]], 9, glowing(maskTex('hop', '#35a870', '#ff5040')));
    [-1, 1].forEach(function (d) { horn(body, d, 0.36, 1.02, 1.2); tube(body, [[d * 0.55, 0.55, 0.15, 0.2], [d * 0.85, 0.3, 0.3, 0.13], [d * 0.8, 0.06, 0.5, 0.11]], 6, hide); claw(body, d * 0.8, 0.07, 0.62, 1.5); });
    for (var i = 0; i < 4; i++) add(body, CONE, '#17402e', 0, 1.18 - i * 0.2, -0.28 - i * 0.14, 0.1, 0.34, 0.1).rotation.x = -0.4 - i * 0.35;
  } else if (kind === 'puffer') {
    var lamp = group(body, 0, 1.25, 0);
    loft(lamp, [[-0.58, 0.18, 0.18], [-0.42, 0.48, 0.46], [0, 0.62, 0.58], [0.4, 0.5, 0.46], [0.56, 0.2, 0.2]], 10, glowing(maskTex('puff', '#e2542c', '#fff27a')));
    add(lamp, CYL, '#241022', 0, 0.62, 0, 0.24, 0.14, 0.24); add(lamp, CYL, '#241022', 0, -0.63, 0, 0.22, 0.12, 0.22);
    [-1, 1].forEach(function (d) { horn(lamp, d, 0.34, 0.44, 1.1, mat('#ffc933')); flat(lamp, [d * 0.55, 0.1, -0.1, d * 1.15, 0.5, -0.3, d * 0.95, 0.05, -0.25, d * 1.1, -0.25, -0.3], glow('#ff9a3c')); });
    tube(lamp, [[0, -0.68, 0, 0.09], [0.08, -0.95, 0, 0.06], [-0.04, -1.15, 0, 0.002]], 5, glow('#ffc933'));
  } else {
    var robe = tmat(skinTex('ghost', '#243a6e', '#7ff0ff'), {transparent: true, opacity: 0.92});
    loft(body, [[0.45, 0.55, 0.42], [0.75, 0.34, 0.28], [1.2, 0.36, 0.27], [1.5, 0.2, 0.18]], 10, robe, false);
    for (var k = 0; k < 10; k++) { var a = k / 10 * TAU; add(body, CONE, '#243a6e', Math.sin(a) * 0.48, 0.34, Math.cos(a) * 0.37, 0.11, 0.34, 0.08).rotation.x = Math.PI; }
    var hood = group(body, 0, 1.68, 0.02);
    loft(hood, [[-0.24, 0.12, 0.13, 0, 0.08], [-0.08, 0.27, 0.25, 0, 0.03], [0.14, 0.27, 0.24], [0.3, 0.08, 0.1]], 12, glowing(maskTex('ghost', '#cfe8ff', '#28e0ff')));
    loft(hood, [[-0.2, 0.3, 0.2, 0, -0.14], [0.18, 0.37, 0.28, 0, -0.12], [0.44, 0.03, 0.04, 0, -0.22]], 9, robe, false);
    [-1, 1].forEach(function (d) { tube(body, [[d * 0.3, 1.3, 0, 0.13], [d * 0.6, 1.02, 0.2, 0.1], [d * 0.62, 0.95, 0.5, 0.05]], 6, robe); claw(body, d * 0.62, 0.92, 0.56, 1.3); });
  }
  u.body = body; g.userData = u;
  return g;
}

var BOSSES = [
  {name: 'DJ Grumble', shot: '#ff4fa3', skin: '#6a2f9e', mark: '#ff5fd0', eye: '#7ff0ff', wrap: '#1b1030'},
  {name: 'Boom Baron', shot: '#ffd23f', skin: '#b8322f', mark: '#ffc933', eye: '#fff27a', wrap: '#3a1410'},
  {name: 'King Snooze', shot: '#7ff0ff', skin: '#2f55a8', mark: '#9ff5ff', eye: '#ff8ad8', wrap: '#14204a'}];
function buildBoss(i) {
  var b = BOSSES[i], g = new T.Group(), body = group(g), inner = group(body);
  var u = biped(inner, tmat(skinTex('boss' + i, b.skin, b.mark)), maskTex('boss' + i, b.skin, b.eye), {wrap: b.wrap, horn: 1.7});
  inner.scale.setScalar(2.4);
  if (i === 0) { add(u.head, new T.TorusGeometry(0.4, 0.05, 5, 16, Math.PI), '#46d6f5', 0, 0.03, 0, 1); [-1, 1].forEach(function (d) { add(u.head, CYL, '#46d6f5', d * 0.4, 0, 0, 0.16, 0.14, 0.16).rotation.z = Math.PI / 2; add(u.head, RING, glow('#ff4fa3'), d * 0.48, 0, 0, 0.1).rotation.y = Math.PI / 2; }); add(u.hips, RING, glow('#ff4fa3'), 0, 0.3, 0.27, 0.16); }
  else if (i === 1) { var drum = add(u.hips, CYL, '#e8374f', 0, 0.14, 0.3, 0.36, 0.3, 0.36); drum.rotation.x = Math.PI / 2; add(u.hips, CYL, '#fff3da', 0, 0.14, 0.46, 0.32, 0.03, 0.32).rotation.x = Math.PI / 2; add(u.hips, RING, '#ffc933', 0, 0.14, 0.47, 0.34); [-1, 1].forEach(function (d) { add(u.arms[(d + 1) / 2], CYL, '#c89b5a', 0, -0.8, 0.22, 0.035, 0.55, 0.035).rotation.x = Math.PI / 2; add(u.arms[(d + 1) / 2], LOW, '#fff3da', 0, -0.8, 0.52, 0.09); }); }
  else { add(u.head, CYL, '#ffc933', 0, 0.34, 0, 0.2, 0.1, 0.2); for (var k = 0; k < 6; k++) { var a = k / 6 * TAU; add(u.head, CONE, '#ffc933', Math.sin(a) * 0.18, 0.46, Math.cos(a) * 0.18, 0.05, 0.18, 0.05); } flat(u.hips, [-0.38, 0.6, -0.24, 0.38, 0.6, -0.24, 0.62, -0.55, -0.55, -0.62, -0.55, -0.55], glow('#ff4fa3')); }
  u.body = body; g.userData = u;
  return g;
}

function buildFan(k) {
  var g = new T.Group(), c = ['#ffd23f', '#4cc9f0', '#ff8fc7', '#7bdc4a'][k % 4], skin = ['#f6c8a4', '#c98e66', '#8d5a3c'][k % 3], hair = ['#3a2418', '#d98b2b', '#20104a'][(k + 1) % 3];
  loft(g, [[0, 0.14, 0.12], [0.45, 0.16, 0.13]], 7, '#2b2750'); loft(g, [[0.45, 0.2, 0.15], [0.95, 0.24, 0.16], [1.08, 0.08, 0.07]], 8, c);
  loft(g, [[1.06, 0.06, 0.06], [1.14, 0.18, 0.18], [1.34, 0.2, 0.2], [1.46, 0.08, 0.08]], 8, skin); loft(g, [[1.28, 0.215, 0.215, 0, -0.035], [1.45, 0.17, 0.17, 0, -0.03], [1.54, 0.03, 0.03]], 8, hair);
  [-0.07, 0.07].forEach(function (x) { add(g, BOX, '#20104a', x, 1.24, 0.195, 0.045, 0.06, 0.02); });
  add(g, CYL, glow(c), 0.33, 1.05, 0, 0.04, 0.55, 0.04).rotation.z = -0.5;
  var bubble = add(g, new T.IcosahedronGeometry(1, 1), glow('#bdf3ff', 0.28), 0, 0.85, 0, 1);
  g.userData = {bubble: bubble};
  return g;
}

// ---------- rooms ----------
var HALF_W = 11, HALF_D = 7.5;
var VENUES = [
  {name: 'Neon Dojo', floor: 'boards', f: '#8a5a3a', wall: 'screens', w: '#e8dcc4', trim: '#ff3f98', sky: '#160a2c', amb: '#fff0ff'},
  {name: 'Night Market', floor: 'stones', f: '#5a4a68', wall: 'bricks', w: '#8a3a44', trim: '#ffc933', sky: '#150a24', amb: '#ffe8d0'},
  {name: 'Rooftop', floor: 'tiles', f: '#55607a', wall: 'city', w: '#1c1650', trim: '#46d6f5', sky: '#0c0a30', amb: '#dce4ff'},
  {name: 'Backstage', floor: 'carpet', f: '#7a2650', wall: 'mirrors', w: '#3a2458', trim: '#ffc933', sky: '#120820', amb: '#fff4e8'},
  {name: 'Subway', floor: 'tiles', f: '#8a92a0', wall: 'subway', w: '#d8e4e8', trim: '#12b5a8', sky: '#080c14', amb: '#e8fff8'},
  {name: 'Grand Stage', floor: 'stage', f: '#241a48', wall: 'screens2', w: '#1a1038', trim: '#ff3f98', sky: '#0a0418', amb: '#f4e8ff'}];
function floorTex(v) {
  return canvasTex('floor' + v.name, 128, 128, function (g) {
    R(g, 0, 0, 128, 128, v.f);
    if (v.floor === 'boards') for (var x = 0; x < 128; x += 16) { R(g, x, 0, 16, 128, shade(v.f, (x / 16 % 3) * 0.08 - 0.08)); R(g, x, 0, 2, 128, shade(v.f, -0.45)); R(g, x, (x * 7) % 128, 16, 2, shade(v.f, -0.45)); }
    else if (v.floor === 'stones') for (var y = 0; y < 128; y += 32) for (var k = -1; k < 4; k++) { var sx = k * 42 + (y / 32 % 2) * 20; R(g, sx + 2, y + 2, 38, 28, shade(v.f, ((k * 5 + y) % 7) * 0.035 - 0.1)); R(g, sx + 2, y + 2, 38, 3, shade(v.f, 0.25)); }
    else if (v.floor === 'carpet') for (var i = 0; i < 128; i += 32) for (var j = 0; j < 128; j += 32) { poly(g, [i + 16, j + 3, i + 29, j + 16, i + 16, j + 29, i + 3, j + 16], shade(v.f, 0.14)); oval(g, i + 16, j + 16, 3, 3, '#ffc933'); }
    else for (var a = 0; a < 2; a++) for (var b = 0; b < 2; b++) { R(g, a * 64 + 2, b * 64 + 2, 60, 60, shade(v.f, (a + b) % 2 ? 0.08 : -0.08)); R(g, a * 64 + 2, b * 64 + 2, 60, 3, shade(v.f, 0.3)); if (v.floor === 'stage') R(g, a * 64 + 28, b * 64 + 28, 8, 8, (a + b) % 2 ? '#ff3f98' : '#46d6f5'); }
    grain(g, 128, 128, 1200, 0.07);
  }, [6, 4]);
}
function wallTex(v) {
  return canvasTex('wall' + v.name, 256, 128, function (g, w, h) {
    R(g, 0, 0, w, h, v.w);
    if (v.wall === 'screens') { for (var x = 0; x < w; x += 64) { R(g, x, 0, 64, h, '#3a2218'); R(g, x + 5, 5, 54, 88, v.w); for (var i = 1; i < 3; i++) R(g, x + 5 + i * 18, 5, 2, 88, '#5a3a28'); for (var j = 1; j < 4; j++) R(g, x + 5, 5 + j * 22, 54, 2, '#5a3a28'); } oval(g, 96, 48, 22, 22, '#e0303c'); R(g, 0, 98, w, 4, v.trim); }
    else if (v.wall === 'bricks') { for (var y = 0; y < h; y += 12) for (var k = -1; k < 11; k++) R(g, k * 26 + (y / 12 % 2) * 13, y + 1, 24, 10, shade(v.w, ((k * 7 + y) % 5) * 0.06 - 0.15)); [[20, '#ffc933'], [148, '#46d6f5']].forEach(function (s) { R(g, s[0], 24, 80, 40, '#1a0c20'); R(g, s[0] + 4, 28, 72, 32, s[1]); for (var n = 0; n < 4; n++) R(g, s[0] + 10 + n * 16, 36, 10, 16, '#1a0c20'); }); R(g, 0, 78, w, 10, '#f4f0ff'); for (var q = 0; q < w; q += 20) poly(g, [q, 78, q + 10, 78, q + 10, 100, q, 94], '#e0303c'); }
    else if (v.wall === 'city') { var s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#0c0a30'); s.addColorStop(1, '#7a2a78'); R(g, 0, 0, w, h, s); oval(g, 200, 26, 15, 15, '#fff4c8'); for (var n = 0; n < 14; n++) { var bx = n * 20, bh = 36 + (n * 37) % 56; R(g, bx, h - bh, 18, bh, '#191040'); for (var wy = h - bh + 5; wy < h - 20; wy += 9) for (var wx = 3; wx < 15; wx += 6) if ((wx + wy + n) % 3) R(g, bx + wx, wy, 3, 4, (wy + n) % 4 ? '#ffd76a' : '#7ff0ff'); } R(g, 0, h - 18, w, 18, '#3a3a58'); R(g, 0, h - 18, w, 4, v.trim); }
    else if (v.wall === 'mirrors') { for (var m = 0; m < w; m += 64) { R(g, m + 8, 12, 48, 70, '#ffc933'); var gl = g.createLinearGradient(m, 16, m + 40, 78); gl.addColorStop(0, '#cfe8ff'); gl.addColorStop(1, '#6a7ab8'); R(g, m + 12, 16, 40, 62, gl); poly(g, [m + 14, 60, m + 40, 18, m + 46, 18, m + 14, 70], 'rgba(255,255,255,.4)'); for (var d = 16; d < 80; d += 13) { oval(g, m + 8, d, 3, 3, '#fff8d0'); oval(g, m + 56, d, 3, 3, '#fff8d0'); } R(g, m + 4, 86, 56, 8, '#5a3a78'); } }
    else if (v.wall === 'subway') { for (var ty = 0; ty < h; ty += 10) for (var tx = -1; tx < 14; tx++) R(g, tx * 20 + (ty / 10 % 2) * 10, ty + 1, 18, 8, shade(v.w, ((tx + ty) % 4) * 0.04 - 0.08)); R(g, 0, 36, w, 16, v.trim); for (var l = 20; l < w; l += 90) { oval(g, l, 44, 12, 12, '#fff'); oval(g, l, 44, 7, 7, '#e0303c'); } R(g, 140, 60, 76, 40, '#1a0c30'); poly(g, [178, 64, 190, 92, 160, 74, 196, 74, 166, 92], '#ff3f98'); }
    else { for (var c = 0; c < w; c += 32) { R(g, c, 0, 30, h, shade(v.w, (c / 32 % 2) * 0.12)); for (var e = 8; e < 100; e += 12) R(g, c + 12, e, 6, 6, (c / 32 + e) % 3 ? '#ff3f98' : '#46d6f5'); } R(g, 80, 14, 96, 60, '#0a0418'); poly(g, [128, 20, 138, 40, 160, 42, 143, 55, 150, 70, 128, 60, 106, 70, 113, 55, 96, 42, 118, 40], '#ffc933'); }
    R(g, 0, h - 8, w, 8, shade(v.w, -0.55)); grain(g, w, h, 1500, 0.05);
  });
}
function buildRoom(v) {
  var g = new T.Group(), W = HALF_W + 1, D = HALF_D + 1, H = 5.2, wall = wallTex(v);
  var fm = new T.MeshLambertMaterial({map: floorTex(v), color: '#a8a8a8'}), wm = tmat(wall, {emissive: '#ffffff', emissiveMap: wall, emissiveIntensity: 0.08, color: '#bbbbbb'});
  var floor = add(g, new T.PlaneGeometry(W * 2, D * 2 + 3), fm, 0, 0, 1.5, 1); floor.rotation.x = -Math.PI / 2;
  function panel(x, z, width, ry) { var m = add(g, new T.PlaneGeometry(width, H), wm, x, H / 2, z, 1); m.rotation.y = ry || 0; var u = m.geometry.attributes.uv; for (var i = 0; i < u.count; i++) u.setX(i, u.getX(i) * width / 10); add(g, BOX, v.trim, x, H + 0.1, z, ry ? 0.35 : width, 0.2, ry ? width : 0.35); }
  panel(-(W + 1.7) / 2, -D, W - 1.7); panel((W + 1.7) / 2, -D, W - 1.7); panel(-W, 0, D * 2, Math.PI / 2); panel(W, 0, D * 2, -Math.PI / 2);
  add(g, BOX, shade(v.w, -0.4), 0, H - 0.6, -D, 3.6, 1.2, 0.4);
  // the door: a passage, two posts, and a gate that sinks away once the room is clear
  add(g, BOX, '#05020c', 0, 2, -D - 1.4, 3.6, 4, 0.2);
  [-1.75, 1.75].forEach(function (x) { add(g, CYL, v.trim, x, 2, -D, 0.2, 4, 0.2); add(g, new T.OctahedronGeometry(1), glow('#ffffff'), x, 4.25, -D + 0.1, 0.24); });
  var gate = group(g, 0, 0, -D + 0.05);
  for (var i = -3; i <= 3; i++) add(gate, CYL, '#3a3050', i * 0.47, 2, 0, 0.09, 4, 0.09);
  [0.9, 2.9].forEach(function (y) { add(gate, BOX, v.trim, 0, y, 0.02, 3.3, 0.18, 0.12); });
  var lock = add(gate, new T.OctahedronGeometry(1), glow('#ff3f4f'), 0, 1.9, 0.2, 0.4);
  var arrow = add(g, new T.ConeGeometry(0.5, 1, 4), glow('#7bff6a'), 0, 3.2, -D + 0.9, 1); arrow.rotation.x = Math.PI; arrow.visible = false;
  var mark = add(g, new T.PlaneGeometry(3.2, 1.8), glow('#7bff6a', 0.25), 0, 0.03, -D + 1, 1); mark.rotation.x = -Math.PI / 2; mark.visible = false;
  // pillars, lanterns and stacked gear round the edges
  var crate = tmat(canvasTex('crate', 64, 64, function (c) { R(c, 0, 0, 64, 64, '#2a2440'); R(c, 4, 4, 56, 56, '#3c3460'); oval(c, 32, 32, 19, 19, '#14101f'); oval(c, 32, 32, 12, 12, '#4a4270'); oval(c, 32, 32, 5, 5, '#14101f'); [[8, 8], [56, 8], [8, 56], [56, 56]].forEach(function (p) { oval(c, p[0], p[1], 3, 3, '#aab'); }); }));
  [-1, 1].forEach(function (d) {
    [-D + 0.8, 0.5, D - 2].forEach(function (z, k) {
      add(g, CYL, shade(v.w, -0.3), d * (W - 0.15), H / 2, z, 0.28, H, 0.28);
      var lamp = add(g, new T.OctahedronGeometry(1), glow(k % 2 ? '#ffc933' : v.trim), d * (W - 0.65), 3.5, z, 0.32, 0.46, 0.32); lamp.userData.spin = 1;
    });
    add(g, BOX, crate, d * (W - 0.6), 0.6, -D + 2.2, 1.1, 1.2, 1.2); add(g, BOX, crate, d * (W - 0.6), 1.65, -D + 2.2, 0.9, 0.9, 1); add(g, BOX, crate, d * 4.6, 0.55, -D + 0.5, 1.4, 1.1, 0.8);
    var beam = add(g, new T.ConeGeometry(1.9, 8, 10, 1, true), new T.MeshBasicMaterial({color: d < 0 ? '#ff3f98' : '#46d6f5', transparent: true, opacity: 0.09, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending}), d * 6, 4, -D + 2, 1);
    beam.userData.beam = d;
  });
  g.userData = {gate: gate, lock: lock, arrow: arrow, mark: mark};
  return g;
}
