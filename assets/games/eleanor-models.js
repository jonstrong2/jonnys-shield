// Shapes for Eleanor's adventure: the dolls, the toy enemies and scenery helpers.
var T = THREE, V3 = T.Vector3;
var BOX = new T.BoxGeometry(1, 1, 1), BALL = new T.SphereGeometry(1, 16, 12), LOW = new T.SphereGeometry(1, 8, 6),
  CYL = new T.CylinderGeometry(1, 1, 1, 18), CONE = new T.ConeGeometry(1, 1, 10), DISC = new T.CircleGeometry(1, 24);

function mat(color, shine) { return new T.MeshPhongMaterial({color: color, shininess: shine === undefined ? 12 : shine, specular: '#444444'}); }
function part(parent, geo, color, x, y, z, sx, sy, sz, shine) {
  var m = new T.Mesh(geo, mat(color, shine));
  m.position.set(x, y, z); m.scale.set(sx, sy === undefined ? sx : sy, sz === undefined ? sx : sz); parent.add(m); return m;
}
function ball(p, color, x, y, z, sx, sy, sz, shine) { return part(p, BALL, color, x, y, z, sx, sy, sz, shine); }
function group(parent, x, y, z) { var g = new T.Group(); g.position.set(x || 0, y || 0, z || 0); if (parent) parent.add(g); return g; }

// Glues many still shapes into one mesh so a whole level draws quickly.
function Lump() { this.p = []; this.n = []; this.c = []; }
Lump.prototype.add = function (geo, color, x, y, z, sx, sy, sz, ry, rz) {
  var g = geo.index ? geo.toNonIndexed() : geo.clone();
  g.applyMatrix4(new T.Matrix4().compose(new V3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(0, ry || 0, rz || 0)), new V3(sx, sy, sz)));
  var col = new T.Color(color), p = g.attributes.position.array, n = g.attributes.normal.array;
  for (var i = 0; i < p.length; i += 3) { this.p.push(p[i], p[i + 1], p[i + 2]); this.n.push(n[i], n[i + 1], n[i + 2]); this.c.push(col.r, col.g, col.b); }
  g.dispose();
};
Lump.prototype.mesh = function () {
  var g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
  return new T.Mesh(g, new T.MeshLambertMaterial({vertexColors: true}));
};

// Fuses the still pieces of each moving part into one mesh, so a doll costs a handful of draws instead of ninety.
function bake(node) {
  var still = node.children.filter(function (m) { return m.isMesh && !m.userData.keep && !m.children.length; });
  node.children.forEach(function (child) { if (!child.isMesh) bake(child); });
  if (still.length < 2) return node;
  var p = [], n = [], col = [];
  still.forEach(function (m) {
    m.updateMatrix();
    var g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); g.applyMatrix4(m.matrix);
    var gp = g.attributes.position.array, gn = g.attributes.normal.array, k = m.material.color;
    for (var i = 0; i < gp.length; i += 3) { p.push(gp[i], gp[i + 1], gp[i + 2]); n.push(gn[i], gn[i + 1], gn[i + 2]); col.push(k.r, k.g, k.b); }
    g.dispose(); m.material.dispose(); node.remove(m);
  });
  var geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  geo.setAttribute('normal', new T.Float32BufferAttribute(n, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  node.add(new T.Mesh(geo, new T.MeshPhongMaterial({vertexColors: true, shininess: 30, specular: '#3a3a3a'})));
  return node;
}

// ---------- dolls ----------
var DOLLS = {
  hero: {skin: '#f6c7a4', hair: '#b4653a', eye: '#3c9be8', style: 'buns', band: '#ff3f6c'},
  pip: {skin: '#fbd3b5', hair: '#f4cd5a', eye: '#7fae3f', style: 'top', band: '#d63384'},
  mimi: {skin: '#b9825c', hair: '#3b2418', eye: '#8a5a2b', style: 'puffs', band: '#ffd23f'},
  juni: {skin: '#f7c9a8', hair: '#e8622c', eye: '#27ae8f', style: 'pigtails', band: '#4cc9f0'},
  coco: {skin: '#8d5a3b', hair: '#1f1512', eye: '#6b3fa0', style: 'curls', band: '#7cd957'}
};
var OUTFITS = [
  {id: 'kungfu', name: 'Kung fu robe', stars: 0, main: '#e8334a', trim: '#ffd23f', shoe: '#2b2b44'},
  {id: 'soldier', name: 'Toy soldier', stars: 5, main: '#8fbf6a', trim: '#f7a1c4', shoe: '#6b5a44'},
  {id: 'ninja', name: 'Pajama ninja', stars: 10, main: '#7b52d6', trim: '#ffe985', shoe: '#ff8fc7'},
  {id: 'space', name: 'Space explorer', stars: 15, main: '#f4f6ff', trim: '#3aa8ff', shoe: '#ff7a3d'}
];

function lock(group, color, x, y, z, sx, sy, sz, rz, rx) {  // one sculpted strand of hair
  var m = ball(group, color, x, y, z, sx, sy, sz, 45); m.rotation.z = rz || 0; m.rotation.x = rx || 0; return m;
}

function makeDoll(who, outfit) {
  var d = DOLLS[who], o = outfit || OUTFITS[0], g = group(), body = group(g), u = g.userData;
  var i, hair = d.hair, dark = '#' + new T.Color(hair).multiplyScalar(0.78).getHexString();
  // robe: a flared little body with a sash
  var robe = part(body, new T.CylinderGeometry(0.36, 0.66, 1, 18), o.main, 0, 0.98, 0, 1, 1, 1, 40);
  part(body, CYL, o.trim, 0, 0.86, 0, 0.55, 0.17, 0.55, 60);
  var v1 = part(body, BOX, o.trim, -0.13, 1.24, 0.41, 0.09, 0.52, 0.06); v1.rotation.z = -0.5; v1.rotation.x = -0.25;
  var v2 = part(body, BOX, o.trim, 0.13, 1.24, 0.41, 0.09, 0.52, 0.06); v2.rotation.z = 0.5; v2.rotation.x = -0.25;
  if (o.id === 'kungfu') { ball(body, o.trim, 0.3, 0.84, 0.5, 0.13); part(body, BOX, o.trim, 0.34, 0.62, 0.55, 0.1, 0.4, 0.05).rotation.z = 0.2; part(body, BOX, o.trim, 0.22, 0.62, 0.57, 0.1, 0.4, 0.05).rotation.z = -0.1; }
  if (o.id === 'soldier') { [[-0.3, 1.1, 0.34], [0.34, 0.75, 0.46], [-0.35, 0.65, 0.48], [0.2, 1.2, -0.38], [-0.3, 0.8, -0.48]].forEach(function (p, i) { ball(body, i % 2 ? '#5f8a4a' : '#d9c58b', p[0], p[1], p[2], 0.2, 0.14, 0.09); }); part(body, BOX, '#8a6b4a', 0, 1.05, -0.55, 0.62, 0.66, 0.36); }
  if (o.id === 'ninja') [[-0.28, 0.66, 0.52], [0.3, 1.14, 0.38], [0.36, 0.6, 0.48], [-0.3, 1.15, 0.36]].forEach(function (p) { ball(body, o.trim, p[0], p[1], p[2], 0.07); });
  if (o.id === 'space') { part(body, BOX, o.trim, 0, 1.16, 0.45, 0.4, 0.28, 0.1); [-0.24, 0.24].forEach(function (x) { part(body, CYL, '#c7cde0', x, 1.08, -0.52, 0.2, 0.75, 0.2, 80); part(body, CONE, '#ff7a3d', x, 0.55, -0.52, 0.16, 0.3, 0.16).rotation.x = Math.PI; }); }
  u.arms = [-1, 1].map(function (s) {
    var a = group(body, s * 0.42, 1.34, 0);
    part(a, new T.CylinderGeometry(0.15, 0.23, 0.5, 12), o.main, s * 0.16, -0.19, 0, 1, 1, 1).rotation.z = s * 0.7;
    ball(a, o.trim, s * 0.31, -0.37, 0, 0.19, 0.07, 0.19);
    ball(a, d.skin, s * 0.4, -0.51, 0.02, 0.16, 0.17, 0.16, 40);
    return a;
  });
  u.legs = [-1, 1].map(function (s) {
    var l = group(body, s * 0.24, 0.55, 0);
    ball(l, d.skin, 0, -0.14, 0, 0.19, 0.27, 0.19, 40);
    ball(l, o.shoe, 0, -0.42, 0.09, 0.22, 0.15, 0.31, 60);
    return l;
  });
  // the big head
  var h = u.head = group(body, 0, 2.38, 0);
  ball(h, d.skin, 0, 0, 0, 1, 0.94, 0.95, 28);
  ball(h, d.skin, -0.96, -0.1, 0, 0.14, 0.2, 0.1); ball(h, d.skin, 0.96, -0.1, 0, 0.14, 0.2, 0.1);
  u.eyes = [-1, 1].map(function (s) {
    var e = group(h, s * 0.37, -0.03, 0.83); e.rotation.y = s * 0.3;
    ball(e, '#ffffff', 0, 0, 0, 0.29, 0.31, 0.13, 60);
    ball(e, d.eye, -s * 0.02, -0.02, 0.085, 0.215, 0.235, 0.07, 90);
    ball(e, '#160f1e', -s * 0.02, -0.02, 0.135, 0.125, 0.14, 0.04, 90);
    part(e, LOW, '#ffffff', 0.08, 0.08, 0.18, 0.062).material = new T.MeshBasicMaterial({color: '#fff'});
    part(e, LOW, '#ffffff', -0.07, -0.09, 0.18, 0.03).material = new T.MeshBasicMaterial({color: '#fff'});
    var lash = part(e, new T.TorusGeometry(0.295, 0.035, 6, 18, Math.PI * 0.86), '#3a2018', 0, 0.015, 0.06, 1, 1.03, 1); lash.rotation.z = Math.PI * 0.07;
    var flick = part(e, CONE, '#3a2018', s * 0.31, 0.13, 0.05, 0.035, 0.16, 0.035); flick.rotation.z = -s * 1.1;
    return e;
  });
  [-1, 1].forEach(function (s) {
    var brow = part(h, new T.TorusGeometry(0.2, 0.025, 5, 12, Math.PI * 0.6), dark, s * 0.38, 0.22, 0.89, 1, 0.7, 1); brow.rotation.z = Math.PI * 0.2;
    ball(h, '#f59a8e', s * 0.58, -0.36, 0.72, 0.15, 0.09, 0.05).rotation.y = s * 0.6;
  });
  ball(h, d.skin, 0, -0.26, 0.95, 0.09, 0.07, 0.08, 35);
  ball(h, '#e8677d', -0.06, -0.48, 0.855, 0.12, 0.065, 0.06, 80); ball(h, '#e8677d', 0.06, -0.48, 0.855, 0.12, 0.065, 0.06, 80);
  ball(h, '#f08a9a', 0, -0.545, 0.83, 0.13, 0.055, 0.06, 80);
  // glossy moulded hair
  var cap = part(h, new T.SphereGeometry(1.05, 32, 14, 0, Math.PI * 2, 0, Math.PI * 0.4), hair, 0, 0.03, -0.04, 1, 0.98, 1, 45); cap.rotation.x = -0.28;
  part(h, new T.SphereGeometry(1.045, 28, 16, Math.PI * 0.92, Math.PI * 1.16, 0, Math.PI * 0.74), hair, 0, 0.02, -0.02, 1, 0.97, 1, 45);
  lock(h, hair, -0.34, 0.68, 0.67, 0.55, 0.18, 0.22, 0.45, -0.55);
  lock(h, hair, 0.12, 0.74, 0.68, 0.56, 0.17, 0.22, -0.28, -0.6);
  lock(h, dark, 0.48, 0.6, 0.66, 0.36, 0.12, 0.17, -0.75, -0.5);
  lock(h, dark, -0.08, 0.88, 0.5, 0.5, 0.13, 0.2, 0.15, -0.4);
  if (d.style === 'buns') [-1, 1].forEach(function (s) {
    var bun = group(h, s * 0.68, 0.82, -0.08);
    ball(bun, hair, 0, 0, 0, 0.34, 0.32, 0.32, 45); part(bun, new T.TorusGeometry(0.22, 0.085, 8, 18), dark, 0, 0.04, 0.23, 1, 1, 1, 45); ball(bun, hair, s * 0.1, 0.3, 0, 0.15, 0.2, 0.15, 45);
  });
  if (d.style === 'top') { ball(h, hair, 0, 1.12, -0.1, 0.34, 0.3, 0.34, 45); for (i = 0; i < 5; i++) lock(h, i % 2 ? dark : hair, Math.cos(i * 1.256) * 0.24, 1.35, -0.1 + Math.sin(i * 1.256) * 0.24, 0.1, 0.27, 0.1, -Math.cos(i * 1.256) * 0.7, Math.sin(i * 1.256) * 0.7); part(h, new T.TorusGeometry(0.25, 0.07, 8, 18), d.band, 0, 1.0, -0.08, 1, 1, 1).rotation.x = Math.PI / 2; }
  if (d.style === 'puffs') [-1, 1].forEach(function (s) { ball(h, hair, s * 0.85, 0.7, -0.15, 0.46, 0.46, 0.44, 30); for (var k = 0; k < 7; k++) ball(h, k % 2 ? dark : hair, s * 0.85 + Math.cos(k) * 0.3, 0.7 + Math.sin(k) * 0.3, 0.14, 0.17); ball(h, d.band, s * 0.62, 0.5, 0.35, 0.12); });
  if (d.style === 'pigtails') [-1, 1].forEach(function (s) { ball(h, d.band, s * 1.02, 0.3, -0.15, 0.14); lock(h, hair, s * 1.22, -0.08, -0.18, 0.24, 0.55, 0.24, s * 0.38); lock(h, dark, s * 1.36, -0.5, -0.12, 0.14, 0.26, 0.14, -s * 0.4); });
  if (d.style === 'curls') for (i = 0; i < 34; i++) { var a = i * 2.4, y = 0.25 + (i % 7) * 0.13, r = Math.sqrt(Math.max(0.05, 1.12 - y * y)); if (Math.sin(a) * r > 0.55 && y < 0.68) continue; ball(h, i % 3 ? hair : dark, Math.cos(a) * r, y, Math.sin(a) * r, 0.23, 0.22, 0.23, 45); }
  if (who === 'hero' || d.style === 'curls' || d.style === 'pigtails') {
    var band = part(h, new T.TorusGeometry(1.035, 0.06, 8, 40, Math.PI), d.band, 0, 0.02, 0.22, 1, 0.98, 1, 60); band.rotation.x = -0.12;
  }
  u.tails = [];
  if (who === 'hero' && (o.id === 'kungfu' || o.id === 'ninja')) {
    part(h, new T.TorusGeometry(1.0, 0.08, 8, 36), o.id === 'kungfu' ? o.main : o.trim, 0, 0.34, -0.06, 1.035, 1.02, 1, 40).rotation.x = Math.PI / 2 - 0.3;
    u.tails = [-1, 1].map(function (s) { var tl = group(h, s * 0.1, 0.05, -1.0); part(tl, BOX, o.id === 'kungfu' ? o.main : o.trim, s * 0.08, -0.05, -0.34, 0.16, 0.05, 0.72).rotation.y = -s * 0.25; return tl; });
  }
  if (who === 'hero' && o.id === 'soldier') [-1, 1].forEach(function (s) { part(h, new T.TorusGeometry(0.22, 0.06, 8, 18), '#5a4632', s * 0.3, 0.7, 0.86, 1, 1, 1).rotation.x = -0.65; ball(h, '#9fe6ff', s * 0.3, 0.7, 0.85, 0.18, 0.16, 0.07, 100).rotation.x = -0.65; });
  u.body = body;
  return bake(g);
}

function makeGun() {
  var g = group();
  ball(g, '#4cc9f0', 0, 0, 0.12, 0.17, 0.19, 0.34, 70); part(g, CYL, '#ff6fb5', 0, 0.02, 0.52, 0.1, 0.34, 0.1, 70).rotation.x = Math.PI / 2;
  ball(g, '#ffd23f', 0, 0.19, 0.08, 0.13, 0.13, 0.13, 70); part(g, BOX, '#ff6fb5', 0, -0.2, 0.02, 0.1, 0.24, 0.13); ball(g, '#ff8a3d', 0, 0.02, 0.74, 0.11, 0.11, 0.07);
  return bake(g);
}

// ---------- toy enemies ----------
function eyes(g, x, y, z, size) {
  var open = group(g), shut = group(g); shut.visible = false;
  [-1, 1].forEach(function (s) {
    ball(open, '#ffffff', s * x, y, z, size); ball(open, '#1b1430', s * x, y - size * 0.1, z + size * 0.75, size * 0.5);
    ball(shut, '#ffffff', s * x, y, z, size);
    [0.785, -0.785].forEach(function (a) { part(shut, BOX, '#1b1430', s * x, y, z + size * 0.98, size * 1.5, size * 0.28, size * 0.2).rotation.z = a; });
  });
  g.userData.open = open; g.userData.shut = shut;
}
var ENEMIES = {
  teeth: {hp: 1, speed: 3.4, hop: 0.7, r: 0.9, make: function (g) {
    ball(g, '#ff5d73', 0, 0.55, 0, 0.85, 0.34, 0.75); var top = group(g, 0, 0.95, -0.2); ball(top, '#ff5d73', 0, 0.3, 0.2, 0.85, 0.38, 0.75);
    for (var i = 0; i < 6; i++) { var x = -0.55 + i * 0.22; part(g, BOX, '#fff', x, 0.86, 0.58 - Math.abs(x) * 0.25, 0.17, 0.24, 0.14); part(top, BOX, '#fff', x, 0.04, 0.78 - Math.abs(x) * 0.25, 0.17, 0.2, 0.14); }
    eyes(top, 0.3, 0.72, 0.45, 0.22); g.userData.open = top.userData.open; g.userData.shut = top.userData.shut; g.userData.jaw = top;
    [-1, 1].forEach(function (s) { ball(g, '#ffd23f', s * 0.4, 0.16, 0.15, 0.26, 0.17, 0.4); });
  }},
  sock: {hp: 1, speed: 3, hop: 0, r: 0.9, make: function (g) {
    g.userData.segs = [];
    for (var i = 0; i < 6; i++) { var seg = ball(g, i % 2 ? '#ffffff' : '#5a8dff', 0, 0.45, 0.3 - i * 0.5, 0.45 - i * 0.03); seg.userData.keep = true; g.userData.segs.push(seg); }
    ball(g, '#5a8dff', 0, 0.95, 0.65, 0.55, 0.5, 0.65); eyes(g, 0.24, 1.3, 0.95, 0.19); ball(g, '#ff6b81', 0, 0.72, 1.28, 0.2, 0.06, 0.35);
  }},
  vac: {hp: 2, speed: 3.8, hop: 0, r: 1.3, make: function (g) {
    part(g, CYL, '#8a94a8', 0, 0.45, 0, 1.25, 0.6, 1.25, 80); part(g, CYL, '#ff9f1c', 0, 0.82, 0, 0.8, 0.2, 0.8, 80); part(g, CYL, '#2b2f45', 0, 0.25, 0, 1.33, 0.18, 1.33);
    eyes(g, 0.36, 1.15, 0.5, 0.28); [-1, 1].forEach(function (s) { part(g, BOX, '#2b2f45', s * 0.36, 1.5, 0.66, 0.5, 0.09, 0.1).rotation.z = s * 0.35; });
  }},
  bunny: {hp: 1, speed: 3, hop: 1.2, r: 0.8, make: function (g) {
    ball(g, '#a9a3b8', 0, 0.75, 0, 0.75);
    for (var i = 0; i < 9; i++) ball(g, i % 2 ? '#bdb7cc' : '#928ca3', Math.cos(i * 0.7) * 0.6, 0.6 + (i % 3) * 0.25, Math.sin(i * 0.7) * 0.6, 0.3);
    [-1, 1].forEach(function (s) { ball(g, '#a9a3b8', s * 0.3, 1.65, -0.1, 0.17, 0.55, 0.14).rotation.z = -s * 0.2; });
    eyes(g, 0.26, 0.9, 0.66, 0.2);
  }},
  jack: {hp: 1, speed: 0, hop: 0, r: 1, make: function (g) {
    part(g, BOX, '#ffca3a', 0, 0.7, 0, 1.6, 1.4, 1.6); part(g, BOX, '#ff595e', 0, 0.7, 0, 1.65, 0.3, 1.65);
    var up = group(g, 0, 1.4, 0); g.userData.pop = up;
    for (var i = 0; i < 4; i++) part(up, new T.TorusGeometry(0.28, 0.07, 6, 14), '#c7cde0', 0, i * 0.18, 0, 1, 1, 1).rotation.x = Math.PI / 2;
    ball(up, '#ffe0c2', 0, 1.15, 0, 0.55); ball(up, '#ff4d6d', 0, 1.02, 0.55, 0.14); part(up, CONE, '#4cc9f0', 0, 1.85, 0, 0.42, 0.7, 0.42); ball(up, '#fff', 0, 2.25, 0, 0.14);
    eyes(up, 0.2, 1.28, 0.45, 0.16); g.userData.open = up.userData.open; g.userData.shut = up.userData.shut;
  }}
};

var STAR_GEO = (function () {
  var s = new T.Shape();
  for (var i = 0; i < 10; i++) { var a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.46 : 1; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  var g = new T.ExtrudeGeometry(s, {depth: 0.25, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 2});
  g.translate(0, 0, -0.12); return g;
})();
function makeStar(found) {
  var m = new T.Mesh(STAR_GEO, new T.MeshPhongMaterial({color: found ? '#bcd7ff' : '#ffd521', emissive: found ? '#33466e' : '#8a5a00', shininess: 90, transparent: !!found, opacity: found ? 0.45 : 1}));
  return m;
}
