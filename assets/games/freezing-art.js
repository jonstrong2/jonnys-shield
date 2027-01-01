// Freezing: original low-poly, painted-texture characters and monsters.
var T = THREE, TAU = Math.PI * 2, TEX = {}, MATS = {};
var BALL = new T.SphereGeometry(1, 22, 16), LOW = new T.SphereGeometry(1, 14, 10), BOX = new T.BoxGeometry(1, 1, 1),
  CONE = new T.ConeGeometry(1, 1, 6), CYL = new T.CylinderGeometry(1, 1, 1, 10), RING = new T.TorusGeometry(1, 0.07, 5, 28);

// ---------- textures, painted on small canvases so they keep that chunky console look ----------
function canvasTex(key, w, h, paint, repeat) {
  if (TEX[key]) return TEX[key];
  var cv = document.createElement('canvas'), k = Math.max(w, h) <= 128 ? 4 : Math.max(w, h) <= 256 ? 2 : 1; cv.width = w * k; cv.height = h * k;
  var g = cv.getContext('2d'); g.scale(k, k); paint(g, w, h);
  var x = new T.CanvasTexture(cv); x.anisotropy = 4; x.minFilter = T.LinearMipmapLinearFilter;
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
  // round the profile off between the rings, and give it twice the sides
  var out = [], at = function (i) { return rings[Math.max(0, Math.min(rings.length - 1, i))]; };
  for (var i = 0; i < rings.length - 1; i++) for (var k = 0; k < 3; k++) {
    var s = k / 3, q = [];
    for (var j = 0; j < 5; j++) { var a = at(i - 1)[j] || 0, b = at(i)[j] || 0, c = at(i + 1)[j] || 0, d = at(i + 2)[j] || 0, v = 0.5 * (2 * b + (c - a) * s + (2 * a - 5 * b + 4 * c - d) * s * s + (3 * b - a - 3 * c + d) * s * s * s); q.push(j === 1 || j === 2 ? Math.max(0.004, v) : v); }
    out.push(q);
  }
  out.push(rings[rings.length - 1]);
  return loftRaw(p, out, seg * 2, material, caps);
}
function loftRaw(p, rings, seg, material, caps) {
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


function lit(tex, e) { return tmat(tex, {emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: e || 0.18}); }
function plain(key, color) { return tmat(canvasTex(key, 64, 64, function (g) { cloth(g, 64, 64, color); })); }
function ico(p, c, x, y, z, sx, sy, sz) { return add(p, new T.IcosahedronGeometry(1, 0), c, x, y, z, sx, sy, sz); }

// ---------- the heroes ----------
function faceTex(key, skin, eye, lip, brow) {
  return canvasTex('face' + key, 256, 128, function (g, w, h) {
    cloth(g, w, h, skin); R(g, 90, 16, 76, 108, skin);
    [-1, 1].forEach(function (d) {
      var x = 128 + d * 21;
      oval(g, x, 66, 13, 12, '#fff'); oval(g, x - d, 68, 9, 11, eye); oval(g, x - d, 69, 4.5, 7, '#0e0a22'); R(g, x - 6, 61, 5, 5, '#fff');
      poly(g, [x - 14, 59, x, 52, x + 14, 59, x + 12, 62, x, 56, x - 12, 62], '#2a1420');
      poly(g, [x - 12, 45, x, 40, x + 12, 45, x, 44], brow);
      oval(g, x + d * 10, 85, 9, 5, 'rgba(255,100,120,0.32)');
    });
    poly(g, [127, 76, 131, 86, 125, 86], shade(skin, -0.14));
    poly(g, [115, 97, 141, 97, 134, 106, 122, 106], lip); R(g, 119, 97, 18, 3, '#fff');
  });
}
function hairTex(key, color) {
  return canvasTex('hair' + key, 128, 128, function (g, w, h) {
    cloth(g, w, h, color);
    for (var i = 0; i < 80; i++) R(g, Math.random() * w, Math.random() * h * 0.5, 1 + Math.random() * 2, 30 + Math.random() * 60, Math.random() < 0.5 ? shade(color, -0.22) : shade(color, 0.3));
    for (var k = 0; k < w; k += 3) R(g, k, 28 + Math.sin(k / 9) * 6, 3, 7, shade(color, 0.5));
  });
}
function dressTex(key, base, bodice, trim, flower) {
  return canvasTex('dress' + key, 256, 128, function (g, w, h) {
    cloth(g, w, h, base);
    for (var x = 0; x < w; x += 22) poly(g, [x, 0, x + 7, 0, x + 13, h, x, h], 'rgba(0,0,0,0.16)');
    // embroidered hem: a band of little flowers between two gold lines
    R(g, 0, 90, w, 24, bodice); R(g, 0, 88, w, 4, trim); R(g, 0, 112, w, 4, trim);
    for (var f = 10; f < w; f += 24) { for (var a = 0; a < 5; a++) oval(g, f + Math.cos(a * 1.26) * 5, 101 + Math.sin(a * 1.26) * 5, 3.5, 3.5, flower); oval(g, f, 101, 2.5, 2.5, trim); poly(g, [f + 8, 101, f + 13, 97, f + 16, 101, f + 13, 105], '#5fc46a'); }
    R(g, 0, 118, w, 10, '#fbfdff');
  });
}
function bodiceTex(key, base, trim, lace) {
  return canvasTex('bodice' + key, 256, 128, function (g, w, h) {
    cloth(g, w, h, base); R(g, 96, 0, 64, 30, '#fbfdff'); poly(g, [96, 0, 128, 66, 160, 0, 148, 0, 128, 44, 108, 0], trim);
    for (var y = 66; y < 112; y += 11) { g.strokeStyle = lace; g.lineWidth = 3; g.beginPath(); g.moveTo(112, y); g.lineTo(144, y + 9); g.moveTo(144, y); g.lineTo(112, y + 9); g.stroke(); oval(g, 110, y + 2, 3, 3, trim); oval(g, 146, y + 2, 3, 3, trim); }
    R(g, 0, 110, w, 18, trim); for (var x = 8; x < w; x += 20) { oval(g, x, 119, 4, 4, '#fff'); }
    [40, 216].forEach(function (x) { for (var a = 0; a < 6; a++) oval(g, x + Math.cos(a) * 9, 48 + Math.sin(a) * 9, 4, 4, trim); oval(g, x, 48, 4, 4, '#fff'); });
  });
}
// a person who can run: used for the sisters and the rider
function person(o) {
  var root = new T.Group(), body = group(root), skin = plain('skin' + o.key, o.skin), hair = tmat(hairTex(o.key, o.hair)), boot = plain('boot' + o.key, o.boot), sleeve = plain('sleeve' + o.key, o.sleeve), leg = plain('leg' + o.key, o.leg);
  var hips = group(body, 0, 1.12, 0);
  var legs = [-1, 1].map(function (d) {
    var thigh = group(hips, -d * 0.13, -0.05, 0);
    loft(thigh, [[-0.5, 0.085, 0.085], [0.04, 0.13, 0.13]], 8, leg);
    var shin = group(thigh, 0, -0.5, 0);
    loft(shin, [[-0.5, 0.08, 0.08], [-0.2, 0.11, 0.11], [0.03, 0.085, 0.085]], 8, boot);
    loft(shin, [[-0.6, 0.11, 0.18, 0, 0.07], [-0.48, 0.09, 0.14, 0, 0.04]], 8, boot);
    loft(shin, [[-0.18, 0.125, 0.125], [-0.1, 0.12, 0.12]], 8, o.furTrim);
    return {thigh: thigh, shin: shin};
  });
  var skirt = null;
  if (o.dress) { skirt = group(hips, 0, 0, 0); loft(skirt, [[-0.72, 0.56, 0.5], [-0.4, 0.43, 0.38], [-0.1, 0.28, 0.24], [0.14, 0.18, 0.14]], 16, lit(o.dress, 0.12), false); }
  else loft(hips, [[-0.28, 0.24, 0.18], [0.14, 0.22, 0.16]], 10, leg);
  var torso = group(body, 0, 1.22, 0);
  loft(torso, [[-0.02, 0.18, 0.13], [0.22, 0.215, 0.15], [0.45, 0.28, 0.17, 0, 0.01], [0.6, 0.2, 0.12], [0.66, 0.08, 0.07]], 12, lit(o.bodice, 0.12));
  loft(torso, [[0.63, 0.07, 0.07], [0.76, 0.065, 0.065]], 8, skin, false);
  loft(torso, [[0.52, 0.3, 0.2], [0.62, 0.23, 0.16], [0.68, 0.12, 0.1]], 12, o.furTrim, false);
  var arms = [-1, 1].map(function (d) {
    var up = group(torso, -d * 0.29, 0.5, 0);
    ico(up, sleeve, 0, -0.02, 0, 0.15, 0.17, 0.15); loft(up, [[-0.36, 0.06, 0.06], [0, 0.085, 0.085]], 8, sleeve);
    var low = group(up, 0, -0.36, 0);
    loft(low, [[-0.3, 0.05, 0.05], [0.02, 0.066, 0.066]], 8, sleeve); loft(low, [[-0.34, 0.07, 0.07], [-0.27, 0.065, 0.065]], 8, o.furTrim);
    ico(low, skin, 0, -0.41, 0, 0.07, 0.09, 0.07);
    return {up: up, low: low};
  });
  var head = group(torso, 0, 1.06, 0); head.scale.setScalar(1.28);
  loft(head, [[-0.285, 0.04, 0.045, 0, 0.13], [-0.24, 0.14, 0.15, 0, 0.055], [-0.15, 0.22, 0.235, 0, 0.012], [-0.02, 0.265, 0.27], [0.12, 0.27, 0.275], [0.24, 0.2, 0.21], [0.3, 0.07, 0.08]], 16, lit(o.face, 0.28));
  var cape = null;
  if (o.cape) { cape = group(torso, 0, 0.6, -0.14); flat(cape, [-0.24, 0, 0, 0.24, 0, 0, 0.52, -1.3, -0.25, 0, -1.4, -0.32, -0.52, -1.3, -0.25], tmat(canvasTex('cape' + o.key, 64, 64, function (g) { cloth(g, 64, 64, o.cape); for (var i = 0; i < 26; i++) oval(g, Math.random() * 64, Math.random() * 64, 1.4, 1.4, '#dffcff'); }))); }
  root.userData = {body: body, hips: hips, torso: torso, head: head, legs: legs, arms: arms, skirt: skirt, cape: cape, hair: hair, tails: []};
  return root;
}
function hairCap(head, material, low) {
  var seg = 16, rows = 6, pos = [], uv = [], idx = [], top = 0.33;
  for (var j = 0; j <= rows; j++) for (var i = 0; i <= seg; i++) {
    var a = (i / seg - 0.5) * TAU, f = Math.abs(a), lo = f < 0.85 ? 0.13 : f < 1.7 ? -0.06 : low;
    var y = lo + (top - lo) * Math.sin(j / rows * Math.PI / 2), r = j === rows ? 0.02 : 0.315 * Math.sqrt(Math.max(0.12, 1 - Math.pow(Math.max(0, y) / (top + 0.015), 2)));
    pos.push(Math.sin(a) * r, y, Math.cos(a) * r * 1.02 - 0.015); uv.push(i / seg, j / rows);
  }
  for (var j2 = 0; j2 < rows; j2++) for (var i2 = 0; i2 < seg; i2++) { var k = j2 * (seg + 1) + i2; idx.push(k, k + 1, k + seg + 2, k, k + seg + 2, k + seg + 1); }
  mesh(head, pos, uv, idx, material);
}
function fringe(head, hair, list) { list.forEach(function (b) { flat(head, [b[0], 0.25, 0.24, b[2], b[3] + 0.03, 0.31, b[1], 0.23, 0.25], hair); }); }

// Queen Elsie: golden crown braid, loose waves, a teal folk gown with white fur and a starry cape
function buildQueen() {
  var g = person({key: 'queen', skin: '#ffd9c2', hair: '#f5cf5a', leg: '#f4fbff', boot: '#d8f6ff', sleeve: '#2fc4c0', cape: '#0f7f92', furTrim: plain('ermine', '#ffffff'),
    face: faceTex('queen', '#ffd9c2', '#2f8fe0', '#d8506e', '#c99a30'), dress: dressTex('queen', '#16aeb0', '#0b6f86', '#ffd65a', '#ffffff'), bodice: bodiceTex('queen', '#0e8f9c', '#ffd65a', '#ffffff')});
  var u = g.userData, head = u.head, hair = u.hair;
  hairCap(head, hair, -0.22);
  fringe(head, hair, [[-0.28, -0.1, -0.22, -0.04], [-0.14, 0.14, 0.12, 0.06], [0.1, 0.28, 0.27, -0.05]]);
  for (var i = 0; i < 18; i++) { var a = i / 18 * TAU; ico(head, hair, Math.sin(a) * 0.27, 0.235 - Math.cos(a) * 0.05, Math.cos(a) * 0.25 - 0.02, 0.07, 0.055, 0.07).rotation.set(i, i * 2, 0); }
  var back = group(head, 0, 0.05, -0.2); tube(back, [[0, 0.1, 0, 0.23], [0, -0.25, -0.08, 0.29], [0.03, -0.6, -0.1, 0.22], [-0.02, -0.92, -0.08, 0.12], [0, -1.1, -0.05, 0.004]], 8, hair); u.tails.push(back);
  [-1, 1].forEach(function (d) { tube(head, [[d * 0.25, 0.08, 0.12, 0.055], [d * 0.3, -0.2, 0.08, 0.06], [d * 0.27, -0.45, 0.1, 0.004]], 5, hair); });
  var gold = mat('#ffd65a');
  add(head, new T.TorusGeometry(0.2, 0.022, 5, 16), gold, 0, 0.33, 0, 1).rotation.x = Math.PI / 2;
  [-0.13, 0, 0.13].forEach(function (x, k) { add(head, CONE, gold, x, 0.4 + (k === 1 ? 0.04 : 0), 0.15, 0.035, 0.14 + (k === 1 ? 0.06 : 0), 0.035); });
  ico(head, glow('#5ff4ff'), 0, 0.37, 0.21, 0.045, 0.06, 0.03);
  ico(u.torso, glow('#5ff4ff'), 0, 0.5, 0.19, 0.05, 0.065, 0.035);
  return g;
}
// Annika, the big sister: brown wavy bob, red ribbon, red folk dress with white sleeves and a black laced bodice
function buildSister() {
  var g = person({key: 'eleanor', skin: '#f7c9a6', hair: '#f0bc4e', leg: '#2a1c2c', boot: '#3a241c', sleeve: '#fff6ee', cape: null, furTrim: plain('creamfur', '#f3e6d2'),
    face: faceTex('eleanor', '#f7c9a6', '#3a8a6a', '#c44358', '#b07a2a'), dress: dressTex('eleanor', '#c8232f', '#1f1420', '#ffd65a', '#ff8a9a'), bodice: bodiceTex('eleanor', '#241a26', '#c8232f', '#ffd65a')});
  var u = g.userData, head = u.head, hair = u.hair;
  hairCap(head, hair, -0.28);
  fringe(head, hair, [[-0.28, -0.02, -0.08, 0.04], [-0.05, 0.27, 0.22, 0]]);
  for (var i = 0; i < 11; i++) { var a = 1.1 + i / 10 * (TAU - 2.2); ico(head, hair, Math.sin(a) * 0.27, -0.2, Math.cos(a) * 0.25, 0.12, 0.13, 0.12).rotation.set(i * 2, i, 0); }
  add(head, new T.TorusGeometry(0.285, 0.032, 5, 18), '#e02a3c', 0, 0.2, -0.02, 1).rotation.x = Math.PI / 2 - 0.25;
  [-1, 1].forEach(function (d) { flat(head, [0.2, 0.26, 0.2, 0.2 + d * 0.14, 0.34, 0.2, 0.2 + d * 0.15, 0.2, 0.23], mat('#e02a3c')); });
  return g;
}
// Bjorn the mountain lad: red-brown tufts under a knit cap, a mustard wool coat
function buildRider() {
  var g = person({key: 'rider', skin: '#eeb48c', hair: '#a4521f', leg: '#3c3a4a', boot: '#5a3a22', sleeve: '#c98a1e', cape: null, furTrim: plain('wool', '#e8dcc0'),
    face: faceTex('rider', '#eeb48c', '#3f7a3a', '#a85a52', '#6a3010'), dress: null, bodice: bodiceTex('rider', '#b87c18', '#2f5c3a', '#f3e6d2')});
  var u = g.userData, head = u.head;
  hairCap(head, u.hair, -0.1); fringe(head, u.hair, [[-0.24, -0.06, -0.16, 0.06], [-0.04, 0.14, 0.08, 0.08], [0.12, 0.27, 0.24, 0.05]]);
  var knit = tmat(canvasTex('knit', 64, 64, function (c) { cloth(c, 64, 64, '#2f5c3a'); for (var x = 0; x < 64; x += 8) { poly(c, [x, 40, x + 4, 34, x + 8, 40], '#f3e6d2'); R(c, x, 0, 2, 64, 'rgba(0,0,0,.2)'); } R(c, 0, 48, 64, 16, '#a8322a'); }));
  loft(head, [[0.17, 0.32, 0.32, 0, -0.01], [0.3, 0.27, 0.27, 0, -0.02], [0.46, 0.14, 0.14, 0, -0.07], [0.54, 0.02, 0.02, 0, -0.1]], 12, knit);
  ico(head, mat('#f3e6d2'), 0, 0.57, -0.11, 0.09);
  return g;
}
// Juniper the reindeer: silvery dappled coat, dark mane, wide antlers, a red saddle blanket
function buildDeer() {
  var root = new T.Group(), body = group(root);
  var coat = tmat(canvasTex('coat', 128, 128, function (g) { cloth(g, 128, 128, '#9aa0ae'); for (var i = 0; i < 90; i++) oval(g, Math.random() * 128, Math.random() * 128, 2 + Math.random() * 3, 2 + Math.random() * 3, 'rgba(255,255,255,0.55)'); grain(g, 128, 128, 900, 0.12); }));
  var dark = plain('dcoat', '#3b3646'), white = plain('wcoat', '#f1f4fb'), horn = plain('antler', '#d9b77a');
  var trunk = group(body, 0, 1.35, 0); trunk.rotation.x = Math.PI / 2;
  loft(trunk, [[-1, 0.24, 0.26], [-0.78, 0.46, 0.5], [-0.1, 0.42, 0.44], [0.55, 0.52, 0.56], [0.92, 0.3, 0.34]], 12, coat);
  var neck = group(body, 0, 1.55, 0.72); tube(neck, [[0, 0, 0, 0.3], [0, 0.45, 0.28, 0.23], [0, 0.85, 0.42, 0.18]], 8, coat); tube(neck, [[0, -0.15, 0.2, 0.18], [0, 0.35, 0.45, 0.14], [0, 0.7, 0.55, 0.02]], 6, white);
  var head = group(neck, 0, 0.95, 0.5);
  ico(head, coat, 0, 0.02, 0, 0.25, 0.25, 0.3); loft(head, [[-0.22, 0.13, 0.13, 0, 0.36], [-0.06, 0.17, 0.17, 0, 0.3], [0.08, 0.1, 0.1, 0, 0.16]], 8, white);
  ico(head, '#1c1420', 0, -0.07, 0.48, 0.09, 0.07, 0.07);
  [-1, 1].forEach(function (d) {
    ico(head, '#fff', d * 0.18, 0.09, 0.17, 0.07, 0.085, 0.05); ico(head, '#201018', d * 0.2, 0.08, 0.215, 0.045, 0.06, 0.03); ico(head, glow('#ffffff'), d * 0.21, 0.11, 0.245, 0.015);
    add(head, CONE, dark, d * 0.3, 0.17, -0.06, 0.08, 0.3, 0.05).rotation.z = -d * 1.1;
    tube(head, [[d * 0.1, 0.2, -0.05, 0.06], [d * 0.34, 0.55, -0.14, 0.05], [d * 0.66, 0.8, -0.1, 0.04], [d * 0.72, 1.14, -0.02, 0.004]], 6, horn);
    tube(head, [[d * 0.34, 0.55, -0.14, 0.04], [d * 0.28, 0.9, 0.04, 0.003]], 5, horn); tube(head, [[d * 0.66, 0.8, -0.1, 0.035], [d * 0.98, 0.94, 0.04, 0.003]], 5, horn);
  });
  var legs = [[-0.27, 0.56], [0.27, 0.56], [-0.27, -0.66], [0.27, -0.66]].map(function (p) {
    var l = group(body, p[0], 1.2, p[1]); loft(l, [[-0.62, 0.08, 0.08], [0.06, 0.19, 0.2]], 8, coat);
    var s = group(l, 0, -0.6, 0); loft(s, [[-0.52, 0.065, 0.065], [0.02, 0.085, 0.085]], 7, dark); loft(s, [[-0.62, 0.12, 0.14, 0, 0.03], [-0.5, 0.075, 0.08]], 8, plain('hoof', '#1e1822'));
    return {thigh: l, shin: s};
  });
  loft(trunk, [[-0.48, 0.49, 0.52], [0.22, 0.52, 0.55]], 12, tmat(canvasTex('blanket', 128, 64, function (g) { cloth(g, 128, 64, '#c52c3a'); R(g, 0, 6, 128, 7, '#ffd65a'); R(g, 0, 51, 128, 7, '#ffd65a'); for (var x = 4; x < 128; x += 16) poly(g, [x, 32, x + 6, 22, x + 12, 32, x + 6, 42], '#f4f7ff'); })), false);
  add(body, CONE, white, 0, 1.6, -1.05, 0.14, 0.4, 0.12).rotation.x = -2.2;
  root.userData = {body: body, neck: neck, head: head, legs: legs};
  return root;
}
// Olive the snowman: round and squat in a plum beanie and a tangerine scarf, holding an olive sprig
function buildOlive() {
  var g = new T.Group(), snow = lit(canvasTex('snow', 64, 64, function (c) { cloth(c, 64, 64, '#eef6ff'); grain(c, 64, 64, 300, 0.07); }), 0.22);
  ico(g, snow, 0, 0.5, 0, 0.68, 0.55, 0.62); var head = group(g, 0, 1.3, 0); add(head, new T.IcosahedronGeometry(1, 1), snow, 0, 0, 0, 0.48, 0.44, 0.45);
  [-1, 1].forEach(function (d) { ico(head, '#16202c', d * 0.16, 0.07, 0.42, 0.075, 0.095, 0.04); ico(head, glow('#fff'), d * 0.18, 0.11, 0.47, 0.022); ico(head, '#ff9db0', d * 0.28, -0.05, 0.36, 0.08, 0.05, 0.03); tube(g, [[d * 0.55, 0.75, 0, 0.09], [d * 0.9, 0.95, 0.05, 0.12], [d * 1.0, 1.08, 0.05, 0.004]], 6, plain('mitten', '#7a3f9c')); });
  ico(head, '#5b6a78', 0, -0.04, 0.46, 0.06);
  for (var i = -2; i <= 2; i++) ico(head, '#3a2a2a', i * 0.075, -0.17 + i * i * 0.018, 0.41, 0.028);
  loft(head, [[0.25, 0.4, 0.38], [0.48, 0.28, 0.27], [0.62, 0.05, 0.05]], 10, plain('beanie', '#7a3f9c')); ico(head, '#ff9a3c', 0, 0.68, 0, 0.1);
  add(g, new T.TorusGeometry(0.38, 0.11, 6, 14), plain('scarf', '#ff8a2a'), 0, 0.95, 0, 1).rotation.x = Math.PI / 2;
  tube(g, [[0.2, 0.95, 0.4, 0.1], [0.28, 0.55, 0.62, 0.09], [0.3, 0.3, 0.68, 0.02]], 5, plain('scarf', '#ff8a2a'));
  tube(g, [[-1.0, 1.05, 0.05, 0.018], [-1.08, 1.5, 0.05, 0.01]], 4, mat('#5a3a22'));
  for (var k = 0; k < 4; k++) { ico(g, '#5c9a4a', -1.03 - (k % 2 ? 0.1 : -0.04), 1.15 + k * 0.1, 0.06, 0.09, 0.035, 0.04).rotation.z = k % 2 ? 0.6 : -0.6; }
  ico(g, '#4a5a22', -0.96, 1.3, 0.1, 0.06, 0.08, 0.06); ico(g, '#2e2436', -1.14, 1.42, 0.08, 0.055, 0.07, 0.055);
  g.userData = {head: head};
  return g;
}

// ---------- the monsters ----------
function skullTex() {
  return canvasTex('skull', 256, 128, function (g, w, h) {
    cloth(g, w, h, '#d8cfae'); grain(g, w, h, 900, 0.12);
    [-1, 1].forEach(function (d) { poly(g, [128 + d * 7, 52, 128 + d * 40, 44, 128 + d * 38, 74, 128 + d * 14, 80], '#120a14'); oval(g, 128 + d * 24, 65, 7, 7, '#ff2a1a'); oval(g, 128 + d * 24, 65, 3, 3, '#ffd0a0'); });
    poly(g, [128, 76, 137, 92, 119, 92], '#1a1018'); R(g, 98, 98, 60, 17, '#1a1018'); for (var x = 100; x < 156; x += 10) { R(g, x, 98, 7, 8, '#e8e0c0'); R(g, x + 2, 108, 7, 7, '#cfc6a4'); }
    g.strokeStyle = '#5a4a3a'; g.lineWidth = 2; g.beginPath(); g.moveTo(150, 10); g.lineTo(140, 24); g.lineTo(152, 34); g.lineTo(144, 44); g.stroke();
  });
}
function ghoulTex(key, skin, eye, blood) {
  return canvasTex('ghoul' + key, 256, 128, function (g, w, h) {
    cloth(g, w, h, skin); grain(g, w, h, 1300, 0.14);
    for (var i = 0; i < 16; i++) oval(g, 70 + Math.random() * 120, Math.random() * h, 3 + Math.random() * 9, 2 + Math.random() * 7, shade(skin, -0.3));
    [-1, 1].forEach(function (d) { poly(g, [128 + d * 4, 58, 128 + d * 38, 40, 128 + d * 34, 70, 128 + d * 14, 74], '#140c10'); oval(g, 128 + d * 22, 60, 9, 7, eye); R(g, 128 + d * 22 - 1, 55, 3, 11, '#140c10'); poly(g, [128 + d * 2, 52, 128 + d * 44, 28, 128 + d * 40, 42], shade(skin, -0.55)); });
    poly(g, [96, 88, 160, 84, 146, 112, 112, 114], '#1c0a10');
    for (var x = 100; x < 154; x += 12) poly(g, [x, 87, x + 8, 86, x + 3, 98 + (x % 3) * 3], '#ded8b0'); for (var k = 114; k < 145; k += 11) poly(g, [k, 112, k + 7, 112, k + 3, 101], '#ded8b0');
    if (blood) { g.strokeStyle = '#1c0a10'; g.lineWidth = 2; for (var s = 0; s < 6; s++) { g.beginPath(); g.moveTo(150, 30 + s * 6); g.lineTo(162, 34 + s * 6); g.stroke(); } g.beginPath(); g.moveTo(156, 26); g.lineTo(156, 70); g.stroke(); }
  });
}
// a two-legged monster: returns the joints so it can lurch and swing
function ghoul(g, o) {
  var body = group(g), hips = group(body, 0, o.hip, 0), u = {body: body, hips: hips, legs: [], arms: []};
  var torso = group(hips, 0, 0, 0); torso.rotation.x = o.hunch;
  loft(torso, [[-0.05, 0.2 * o.w, 0.15], [0.3, 0.22 * o.w, 0.17], [0.62, 0.38 * o.w, 0.25], [0.8, 0.22 * o.w, 0.16]], 8, o.chest);
  [-1, 1].forEach(function (d) {
    var l = group(hips, d * 0.17 * o.w, 0, 0); loft(l, [[-o.hip + 0.1, 0.07, 0.07], [-o.hip * 0.5, 0.08, 0.08], [0.02, 0.12, 0.12]], 6, o.limb); loft(l, [[-o.hip, 0.11, 0.2, 0, 0.08], [-o.hip + 0.13, 0.08, 0.1]], 6, o.foot); u.legs.push(l);
    var a = group(torso, d * 0.43 * o.w, 0.66, 0); loft(a, [[-0.74, 0.08 * o.arm, 0.08 * o.arm], [-0.4, 0.06, 0.06], [-0.3, 0.09 * o.arm, 0.09 * o.arm], [0.05, 0.11, 0.11]], 6, o.limb);
    [-1, 0, 1].forEach(function (k) { add(a, CONE, o.claw, k * 0.06, -0.82, 0.02, 0.028, 0.17, 0.028).rotation.x = Math.PI - 0.35; }); u.arms.push(a);
  });
  var head = group(torso, 0, 1.04, 0.06); head.rotation.x = -o.hunch;
  loft(head, [[-0.25, 0.11, 0.12, 0, 0.06], [-0.12, 0.25, 0.25], [0.08, 0.29, 0.27], [0.22, 0.2, 0.19], [0.28, 0.06, 0.06]], 12, o.face);
  u.head = head; u.torso = torso; return u;
}
function buildFoe(kind) {
  var g = new T.Group(), u;
  if (kind === 'skeleton') {
    var bone = plain('bone', '#d3c9a6'), iron = tmat(canvasTex('iron', 64, 64, function (c) { cloth(c, 64, 64, '#3a3f52'); grain(c, 64, 64, 500, 0.15); R(c, 0, 8, 64, 3, '#8a8fa8'); R(c, 0, 50, 64, 3, '#8a8fa8'); for (var x = 5; x < 64; x += 12) oval(c, x, 30, 2, 2, '#c9ccda'); for (var i = 0; i < 20; i++) oval(c, Math.random() * 64, Math.random() * 64, 3, 2, '#5c3424'); }));
    u = ghoul(g, {hip: 0.85, w: 0.9, arm: 0.8, hunch: 0.1, chest: iron, limb: bone, foot: iron, claw: '#d3c9a6', face: lit(skullTex(), 0.3)});
    loft(u.head, [[0.1, 0.32, 0.3], [0.28, 0.24, 0.23], [0.4, 0.04, 0.04]], 10, iron);
    [-1, 1].forEach(function (d) { tube(u.head, [[d * 0.24, 0.22, 0, 0.07], [d * 0.48, 0.34, 0, 0.05], [d * 0.52, 0.62, 0.04, 0.003]], 5, bone); ico(u.torso, iron, d * 0.43, 0.7, 0, 0.2, 0.14, 0.18); });
    var sw = group(u.arms[1], 0, -0.78, 0.05); sw.rotation.x = 1.9; add(sw, BOX, '#aeb4c4', 0, -0.62, 0, 0.11, 1.05, 0.035); add(sw, CONE, '#aeb4c4', 0, -1.24, 0, 0.055, 0.22, 0.02).rotation.x = Math.PI; add(sw, BOX, '#5c3424', 0, -0.08, 0, 0.36, 0.09, 0.1);
    var sh = add(u.arms[0], CYL, iron, -0.1, -0.5, 0.18, 0.36, 0.08, 0.36); sh.rotation.x = Math.PI / 2; add(u.arms[0], CONE, '#c52c3a', -0.1, -0.5, 0.28, 0.1, 0.16, 0.1).rotation.x = Math.PI / 2;
  } else if (kind === 'zombie') {
    var rot = plain('rot', '#6f8f5a'), rag = tmat(canvasTex('rag', 64, 64, function (c) { cloth(c, 64, 64, '#4a3f5c'); grain(c, 64, 64, 600, 0.18); for (var i = 0; i < 9; i++) poly(c, [i * 8, 64, i * 8 + 4, 42 + Math.random() * 14, i * 8 + 8, 64], '#6f8f5a'); poly(c, [20, 14, 34, 20, 26, 36], '#6f8f5a'); }));
    u = ghoul(g, {hip: 0.75, w: 1, arm: 1, hunch: 0.38, chest: rag, limb: rot, foot: plain('mud', '#2c241c'), claw: '#c9c4a0', face: lit(ghoulTex('z', '#789a62', '#e8ff3a', true), 0.3)});
    for (var i = 0; i < 7; i++) add(u.head, CONE, '#2a2430', Math.sin(i * 2.1) * 0.18, 0.28, Math.cos(i * 1.7) * 0.14, 0.03, 0.2, 0.03).rotation.set(Math.sin(i), 0, Math.cos(i * 3));
  } else if (kind === 'goblin') {
    var hide = plain('gob', '#3f7a34');
    u = ghoul(g, {hip: 0.55, w: 1.05, arm: 1.2, hunch: 0.25, chest: plain('leather', '#6a4424'), limb: hide, foot: hide, claw: '#e8e0c0', face: lit(ghoulTex('g', '#4a8a3a', '#ff7a1a'), 0.28)});
    [-1, 1].forEach(function (d) { flat(u.head, [d * 0.25, 0.1, 0, d * 0.75, 0.32, -0.06, d * 0.55, 0.02, -0.02, d * 0.25, -0.1, 0], hide); });
    add(u.head, CONE, hide, 0, -0.05, 0.38, 0.08, 0.28, 0.08).rotation.x = 1.75;
    var club = group(u.arms[1], 0, -0.76, 0.05); club.rotation.x = 1.9; loft(club, [[-0.95, 0.2, 0.2], [-0.62, 0.16, 0.16], [0.08, 0.05, 0.05]], 7, plain('wood', '#7a4a24')); [0, 1.6, 3.2, 4.8].forEach(function (a) { var s = add(club, CONE, '#c9ccda', Math.sin(a) * 0.2, -0.76, Math.cos(a) * 0.2, 0.05, 0.18, 0.05); s.rotation.set(Math.cos(a) * 1.57, 0, -Math.sin(a) * 1.57); });
    g.scale.setScalar(0.92);
  } else {  // stone giant
    var rock = tmat(canvasTex('rock', 128, 128, function (c) { cloth(c, 128, 128, '#6c6a74'); grain(c, 128, 128, 2200, 0.16); c.strokeStyle = '#2a2630'; c.lineWidth = 3; for (var i = 0; i < 12; i++) { var x = Math.random() * 128, y = Math.random() * 128; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 14, y + 10); c.lineTo(x + 8, y + 26); c.stroke(); } for (var k = 0; k < 7; k++) oval(c, Math.random() * 128, Math.random() * 20, 12, 5, '#4f7a4a'); }), {flatShading: true});
    var body = group(g); u = {body: body, legs: [], arms: []};
    [-1, 1].forEach(function (d) { var l = group(body, d * 0.5, 0.9, 0); ico(l, rock, 0, -0.55, 0.05, 0.38, 0.42, 0.42); ico(l, rock, 0, -0.1, 0, 0.3, 0.36, 0.3); u.legs.push(l); });
    ico(body, rock, 0, 1.75, 0, 0.95, 0.9, 0.7).rotation.set(0.4, 0.3, 0.1); ico(body, rock, 0, 2.3, -0.2, 0.75, 0.45, 0.6).rotation.y = 1;
    var head = group(body, 0, 2.55, 0.42); ico(head, rock, 0, 0, 0, 0.42, 0.38, 0.4).rotation.y = 0.5; [-1, 1].forEach(function (d) { ico(head, glow('#ff8a1a'), d * 0.15, 0.04, 0.37, 0.085, 0.05, 0.05); add(head, BOX, rock, d * 0.17, 0.15, 0.34, 0.24, 0.09, 0.14).rotation.z = d * 0.4; }); add(head, BOX, '#1a1018', 0, -0.17, 0.36, 0.34, 0.08, 0.06);
    [-1, 1].forEach(function (d) { var a = group(body, d * 1.05, 2.1, 0); ico(a, rock, d * 0.05, 0, 0, 0.36, 0.38, 0.36); ico(a, rock, d * 0.14, -0.6, 0.05, 0.28, 0.42, 0.28); ico(a, rock, d * 0.18, -1.2, 0.12, 0.42, 0.4, 0.42); u.arms.push(a); });
    ico(body, glow('#ffb03a'), 0, 1.75, 0.68, 0.14, 0.24, 0.05);
    g.scale.setScalar(1.05);
  }
  g.userData = u;
  return g;
}
function buildDemonKing() {
  var g = new T.Group(), hide = tmat(canvasTex('hell', 128, 128, function (c) { cloth(c, 128, 128, '#5a1410'); grain(c, 128, 128, 1600, 0.15); c.lineWidth = 4; for (var i = 0; i < 14; i++) { var x = Math.random() * 128, y = Math.random() * 128; c.strokeStyle = '#ff8a1a'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 12, y + 16); c.lineTo(x + 3, y + 30); c.lineTo(x + 16, y + 44); c.stroke(); c.lineWidth = 1.5; c.strokeStyle = '#ffe07a'; c.stroke(); c.lineWidth = 4; } }), {emissive: '#451004'});
  var black = plain('char', '#1c0e12');
  var u = ghoul(g, {hip: 0.95, w: 1.55, arm: 1.9, hunch: 0.15, chest: hide, limb: hide, foot: black, claw: '#1c0e12', face: lit(ghoulTex('k', '#7a1c14', '#fff23a'), 0.45)});
  u.head.scale.setScalar(1.45);
  [-1, 1].forEach(function (d) {
    tube(u.head, [[d * 0.17, 0.18, 0, 0.13], [d * 0.55, 0.34, 0, 0.1], [d * 0.72, 0.72, 0.06, 0.06], [d * 0.55, 1.05, 0.14, 0.003]], 7, black);
    var w = group(u.torso, d * 0.3, 0.7, -0.25);
    flat(w, [0, 0, 0, d * 0.7, 0.95, -0.15, d * 1.9, 1.1, -0.35, d * 1.65, 0.4, -0.35, d * 1.85, -0.15, -0.3, d * 1.15, 0.05, -0.25, d * 1.0, -0.6, -0.2, d * 0.45, -0.25, -0.1], mat('#3a0a14'));
    tube(w, [[0, 0, 0, 0.09], [d * 0.7, 0.95, -0.15, 0.06], [d * 1.9, 1.1, -0.35, 0.003]], 5, black); u['wing' + (d > 0 ? 'R' : 'L')] = w;
    ico(u.torso, black, d * 0.68, 0.74, 0, 0.3, 0.22, 0.28); add(u.torso, CONE, '#ffb03a', d * 0.72, 1.05, 0, 0.09, 0.35, 0.09).rotation.z = -d * 0.4;
  });
  u.core = ico(u.torso, glow('#ffd23a'), 0, 0.52, 0.28, 0.16, 0.2, 0.08);
  for (var i = 0; i < 5; i++) add(u.head, CONE, glow(i % 2 ? '#ffd23a' : '#ff6a1a'), (i - 2) * 0.11, 0.4 + (i === 2 ? 0.08 : 0), -0.05, 0.07, 0.35, 0.07);
  g.scale.setScalar(2.3); g.userData = u;
  return g;
}
