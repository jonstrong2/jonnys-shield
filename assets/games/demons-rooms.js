// The places the band plays. All original, built from boxes and painted canvases.
// For the Shield's sake, everything that stands still is merged into a few big meshes, and anything
// that bounces (the crowd, lanterns, fish) is moved by the graphics chip, not by code.
var HALF_W = 11, HALF_D = 7.5;
var NEON = ['#ff3f98', '#46d6f5', '#ffd23f', '#7bff6a', '#b54cff', '#ff8a3d'];
var CLOCK = {value: 0};

// ---------- merging ----------
var FLAT = {};
var G = {box: BOX, ball: LOW, head: new T.IcosahedronGeometry(1, 0), cone: CONE, cyl: CYL,
  plane: new T.PlaneGeometry(1, 1), ring: new T.TorusGeometry(1, 0.09, 4, 24), gem: new T.OctahedronGeometry(1)};
var VM = new T.Matrix4(), VQ = new T.Quaternion(), VE = new T.Euler(), VP = new T.Vector3(), VS = new T.Vector3(), VC = new T.Color(), VN = new T.Matrix3();
function moving(material) {
  material.onBeforeCompile = function (s) {
    s.uniforms.uClock = CLOCK;
    s.vertexShader = 'attribute vec4 aMove;\nuniform float uClock;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += aMove.xyz * abs(sin(uClock * 4.0 + aMove.w));');
  };
  return material;
}
var SHARED = {
  lit: moving(new T.MeshLambertMaterial({vertexColors: true, color: '#c4c4c4'})),
  glow: moving(new T.MeshBasicMaterial({vertexColors: true, side: T.DoubleSide}))
};
function Bag() { this.parts = {}; }
// kind: 'lit' or 'glow', or a material of its own (textured)
Bag.prototype.add = function (kind, geo, color, x, y, z, sx, sy, sz, o) {
  o = o || {};
  var key = typeof kind === 'string' ? kind : kind.uuid, part = this.parts[key] || (this.parts[key] = {m: typeof kind === 'string' ? SHARED[kind] : kind, pos: [], nor: [], col: [], uv: [], move: []});
  var flat = FLAT[geo.uuid] || (FLAT[geo.uuid] = geo.index ? geo.toNonIndexed() : geo);
  VE.set(o.rx || 0, o.ry || 0, o.rz || 0); VQ.setFromEuler(VE);
  VM.compose(VP.set(x, y, z), VQ, VS.set(sx, sy === undefined ? sx : sy, sz === undefined ? sx : sz)); VN.getNormalMatrix(VM);
  VC.set(color);
  var p = flat.attributes.position, n = flat.attributes.normal, u = flat.attributes.uv, mv = o.move || [0, 0, 0, 0], uv = o.uv || [1, 1], off = o.off || [0, 0];
  for (var i = 0; i < p.count; i++) {
    VP.fromBufferAttribute(p, i).applyMatrix4(VM); part.pos.push(VP.x, VP.y, VP.z);
    VP.fromBufferAttribute(n, i).applyMatrix3(VN).normalize(); part.nor.push(VP.x, VP.y, VP.z);
    part.col.push(VC.r, VC.g, VC.b); part.uv.push(u.getX(i) * uv[0] + off[0], u.getY(i) * uv[1] + off[1]); part.move.push(mv[0], mv[1], mv[2], mv[3]);
  }
};
Bag.prototype.build = function (parent, owned) {
  for (var k in this.parts) {
    var p = this.parts[k], g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(p.pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(p.nor, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(p.col, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(p.uv, 2));
    g.setAttribute('aMove', new T.Float32BufferAttribute(p.move, 4));
    var m = new T.Mesh(g, p.m); m.frustumCulled = false; parent.add(m); owned.push(g);
  }
};
var TMATS = {};
function textured(key, w, h, paint, opts) {
  if (TMATS[key]) return TMATS[key];
  var tex = canvasTex('room-' + key, w, h, paint, [1, 1]), o = {map: tex, vertexColors: true, side: T.DoubleSide};
  for (var k in opts || {}) o[k] = opts[k];
  var lit = o.lit; delete o.lit;
  return TMATS[key] = moving(lit ? new T.MeshLambertMaterial(o) : new T.MeshBasicMaterial(o));
}
function rnd(a, b) { return a + Math.random() * (b - a); }
function any(list) { return list[Math.random() * list.length | 0]; }

// ---------- textures ----------
function windowsMat(key, wallColor, lights) {
  return textured('win-' + key, 64, 128, function (c) {
    R(c, 0, 0, 64, 128, wallColor);
    for (var y = 4; y < 128; y += 9) for (var x = 4; x < 60; x += 10) R(c, x, y, 6, 5, Math.random() < 0.55 ? any(lights) : shade(wallColor, 0.12));
  });
}
function signMat(word, color) {
  return textured('sign-' + word + color, 256, 96, function (c) {
    R(c, 0, 0, 256, 96, '#12081f'); c.strokeStyle = color; c.lineWidth = 8; c.strokeRect(8, 8, 240, 80);
    c.fillStyle = color; c.font = '900 54px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(word, 128, 52);
  });
}
function floorMat(v) {
  return textured('floor-' + v.name, 128, 128, function (g) {
    R(g, 0, 0, 128, 128, v.f);
    var x, y, k, i, j;
    if (v.floor === 'boards') for (x = 0; x < 128; x += 16) { R(g, x, 0, 16, 128, shade(v.f, (x / 16 % 3) * 0.08 - 0.08)); R(g, x, 0, 2, 128, shade(v.f, -0.45)); R(g, x, (x * 7) % 128, 16, 2, shade(v.f, -0.45)); }
    else if (v.floor === 'stones') for (y = 0; y < 128; y += 32) for (k = -1; k < 4; k++) { var sx = k * 42 + (y / 32 % 2) * 20; R(g, sx + 2, y + 2, 38, 28, shade(v.f, ((k * 5 + y) % 7) * 0.035 - 0.1)); R(g, sx + 2, y + 2, 38, 3, shade(v.f, 0.25)); }
    else if (v.floor === 'carpet') for (i = 0; i < 128; i += 32) for (j = 0; j < 128; j += 32) { poly(g, [i + 16, j + 3, i + 29, j + 16, i + 16, j + 29, i + 3, j + 16], shade(v.f, 0.14)); oval(g, i + 16, j + 16, 3, 3, '#ffc933'); }
    else if (v.floor === 'snow') { for (i = 0; i < 260; i++) oval(g, rnd(0, 128), rnd(0, 128), rnd(2, 7), rnd(2, 5), Math.random() < 0.5 ? '#ffffff' : shade(v.f, -0.07)); }
    else for (i = 0; i < 2; i++) for (j = 0; j < 2; j++) { R(g, i * 64 + 2, j * 64 + 2, 60, 60, shade(v.f, (i + j) % 2 ? 0.08 : -0.08)); R(g, i * 64 + 2, j * 64 + 2, 60, 3, shade(v.f, 0.3)); if (v.floor === 'stage') R(g, i * 64 + 28, j * 64 + 28, 8, 8, (i + j) % 2 ? '#ff3f98' : '#46d6f5'); }
    if (v.mark === 'helipad') { g.strokeStyle = '#ffd23f'; g.lineWidth = 3; g.strokeRect(6, 6, 116, 116); }
    grain(g, 128, 128, 1200, 0.07);
  }, {lit: true, color: '#7e7e7e'});
}

// ---------- shared scenery ----------
function sky(bag, top, stars, moon) {
  for (var i = 0; i < stars; i++) bag.add('glow', G.gem, any(['#ffffff', '#bfe9ff', '#ffe9b0']), rnd(-120, 120), rnd(2, 40), rnd(-170, -150), rnd(0.15, 0.4));
  if (moon) { bag.add('glow', G.ball, moon, 30, 6, -150, 8); bag.add('glow', G.ball, shade(moon, -0.12), 28, 8, -142, 2); bag.add('glow', G.ball, shade(moon, -0.12), 33, 3.5, -142, 1.4); }
}
// towers standing in a street far below: [from x, to x, z, tallest, lowest]
function city(bag, rows, groundY) {
  var mats = [windowsMat('blue', '#141c48', ['#ffe9a8', '#9fe8ff', '#ffffff']), windowsMat('violet', '#28134a', ['#ff9fd0', '#ffd23f', '#b9a8ff']), windowsMat('teal', '#0d2c40', ['#7fffd4', '#ffffff', '#ffc27a'])];
  rows.forEach(function (r) {
    for (var x = r[0]; x < r[1];) {
      var w = rnd(4, 8), top = rnd(r[3], r[4]), h = top - groundY, d = rnd(4, 7), cx = x + w / 2, z = r[2] + rnd(-3, 3), m = any(mats);
      bag.add(m, G.box, '#ffffff', cx, groundY + h / 2, z, w, h, d, {uv: [w / 5, h / 10]});
      var trim = any(NEON);
      bag.add('glow', G.box, trim, cx, top + 0.15, z + d / 2, w, 0.3, 0.2);
      if (Math.random() < 0.5) bag.add(m, G.box, '#ffffff', cx, top + 1.5, z, w * 0.55, 3, d * 0.6, {uv: [w / 9, 0.3]});
      else { bag.add('lit', G.cyl, '#39406a', cx, top + 2, z, 0.14, 4, 0.14); bag.add('glow', G.gem, '#ff4f5f', cx, top + 4.1, z, 0.35, 0.35, 0.35, {move: [0, 0.2, 0, x]}); }
      if (Math.random() < 0.45) bag.add('glow', G.box, any(NEON), cx + (Math.random() < 0.5 ? -w / 2 : w / 2) * 0.8, top - rnd(5, 9), z + d / 2 + 0.15, 0.7, rnd(5, 9), 0.15);
      x += w + rnd(0.6, 2.5);
    }
  });
}
function signs(bag, list) { list.forEach(function (s) { bag.add(signMat(s[0], s[1]), G.plane, '#ffffff', s[2], s[3], s[4], s[5], s[5] * 0.375, 1, {ry: s[6] || 0}); }); }
// a waist-high glass rail with a glowing top, so you can see over the edge
function rail(bag, color) {
  var W = HALF_W + 0.9, D = HALF_D + 0.9;
  [[-(W + 1.8) / 2, -D, W - 1.8, 0.12], [(W + 1.8) / 2, -D, W - 1.8, 0.12], [-W, 0, 0.12, D * 2], [W, 0, 0.12, D * 2]].forEach(function (s) {
    bag.add('glow', G.box, color, s[0], 1.05, s[1], s[2], 0.1, s[3]);
    bag.add('lit', G.box, '#2a3260', s[0], 0.15, s[1], s[2], 0.3, s[3]);
  });
  for (var x = -W; x <= W; x += 2.38) { if (Math.abs(x) > 1.8) bag.add('lit', G.box, '#c9d2f0', x, 0.55, -D, 0.1, 1.1, 0.1); }
  for (var z = -D; z <= D; z += 2.4) [-W, W].forEach(function (x) { bag.add('lit', G.box, '#c9d2f0', x, 0.55, z, 0.1, 1.1, 0.1); });
}
// the building or island the floor sits on
function base(bag, color, depth, lights) {
  var W = HALF_W + 1.1, D = HALF_D + 1.1;
  bag.add('lit', G.box, color, 0, -depth / 2 - 0.06, 0.75, W * 2, depth, D * 2 + 1.5);
  if (lights) for (var y = -1.2; y > -depth; y -= 2.2) for (var x = -W + 1; x < W; x += 2) { if (Math.random() < 0.6) bag.add('glow', G.box, any(['#ffe9a8', '#9fe8ff']), x, y, D + 1.52, 1.1, 0.9, 0.06); }
}
function walls(bag, v) {
  var W = HALF_W + 1, D = HALF_D + 1, H = 5.2, m = textured('wall-' + v.name, 256, 128, v.wall, {lit: true, color: '#c4c4c4'});
  function panel(x, z, width, ry) { bag.add(m, G.plane, '#ffffff', x, H / 2, z, width, H, 1, {ry: ry || 0, uv: [width / 10, 1]}); bag.add('lit', G.box, v.trim, x, H + 0.1, z, ry ? 0.35 : width, 0.2, ry ? width : 0.35); }
  panel(-(W + 1.7) / 2, -D, W - 1.7); panel((W + 1.7) / 2, -D, W - 1.7); panel(-W, 0, D * 2, Math.PI / 2); panel(W, 0, D * 2, -Math.PI / 2);
  bag.add('lit', G.box, shade(v.trim, -0.6), 0, H - 0.6, -D, 3.6, 1.2, 0.4);
  [-1, 1].forEach(function (d) { [-D + 0.8, 0.5, D - 2].forEach(function (z, k) { bag.add('lit', G.cyl, shade(v.trim, -0.55), d * (W - 0.15), H / 2, z, 0.28, H, 0.28); bag.add('glow', G.gem, k % 2 ? '#ffc933' : v.trim, d * (W - 0.65), 3.5, z, 0.32, 0.46, 0.32); }); });
}
// a person in the crowd or on the street: two boxes, a head, and something glowing held up
function person(bag, x, y, z, s, phase, holds) {
  var body = any(['#4a3a78', '#7a2f62', '#2f5a80', '#3f6a4a', '#8a4a30', '#5a5a90']), skin = any(['#f6c8a4', '#c98e66', '#8d5a3c']), hop = [0, 0.35 * s, 0, phase];
  bag.add('lit', G.box, body, x, y + 0.55 * s, z, 0.55 * s, 1.1 * s, 0.4 * s, {move: hop});
  bag.add('lit', G.head, skin, x, y + 1.36 * s, z, 0.27 * s, 0.27 * s, 0.27 * s, {move: hop});
  if (holds) {
    var side = Math.random() < 0.5 ? -1 : 1, sway = [0.35 * s * side, 0.5 * s, 0, phase + 0.7];
    bag.add('lit', G.box, skin, x + side * 0.36 * s, y + 1.35 * s, z, 0.12 * s, 0.7 * s, 0.12 * s, {move: sway});
    if (holds === 'phone') bag.add('glow', G.box, any(['#dff4ff', '#ffffff', '#cfe0ff']), x + side * 0.36 * s, y + 1.9 * s, z, 0.24 * s, 0.38 * s, 0.06, {move: sway});
    else bag.add('glow', G.box, any(NEON), x + side * 0.36 * s, y + 2.05 * s, z, 0.13 * s, 0.75 * s, 0.13 * s, {move: sway});
  }
}
// camera flashes popping somewhere in a set of places
function flashes(room, spots, n) {
  var pos = new Float32Array(n * 3), geo = new T.BufferGeometry(), cv = document.createElement('canvas');
  cv.width = cv.height = 32; var c = cv.getContext('2d'), q = c.createRadialGradient(16, 16, 0, 16, 16, 16); q.addColorStop(0, '#ffffff'); q.addColorStop(0.25, 'rgba(255,255,255,.9)'); q.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = q; c.fillRect(0, 0, 32, 32);
  geo.setAttribute('position', new T.BufferAttribute(pos, 3));
  var pts = new T.Points(geo, new T.PointsMaterial({size: 2.6, map: new T.CanvasTexture(cv), transparent: true, depthWrite: false, blending: T.AdditiveBlending}));
  pts.frustumCulled = false; room.group.add(pts); room.owned.push(geo);
  var next = 0, i = 0;
  room.ticks.push(function (t) {
    if (t < next) return; next = t + 0.05;
    for (var k = 0; k < 2; k++) { var s = any(spots); pos[i * 3] = s[0]; pos[i * 3 + 1] = s[1] + 1.8; pos[i * 3 + 2] = s[2] + 0.3; i = (i + 1) % n; }
    geo.attributes.position.needsUpdate = true;
  });
}
// a group of merged things that slides along x and comes round again
function slider(room, fill, speed, from, to, y, z) {
  var bag = new Bag(), g = new T.Group(); fill(bag); bag.build(g, room.owned); room.group.add(g);
  var at = rnd(0, to - from);
  room.ticks.push(function (t) { var len = to - from; g.position.set(from + ((at + t * speed) % len + len) % len, y, z); });
  return g;
}
function spinner(room, fill, x, y, z, speed, axis) {
  var bag = new Bag(), g = new T.Group(); fill(bag); bag.build(g, room.owned); g.position.set(x, y, z); room.group.add(g);
  room.ticks.push(function (t) { g.rotation[axis || 'z'] = t * speed; });
  return g;
}
function beams(room, colors, z, y) {
  colors.forEach(function (col, i) {
    var geo = new T.ConeGeometry(1.7, 11, 8, 1, true), m = new T.Mesh(geo, new T.MeshBasicMaterial({color: col, transparent: true, opacity: 0.1, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending}));
    m.position.set((i - (colors.length - 1) / 2) * 7, y, z); room.group.add(m); room.owned.push(geo);
    room.ticks.push(function (t) { m.rotation.z = Math.sin(t * 0.9 + i * 2.1) * 0.45; });
  });
}

// ---------- the places ----------
var OPEN = {h: 11.5, d: 21, ly: 1.8, lz: -3.5, fov: 40}, INSIDE = {h: 15.5, d: 19, ly: 1.2, lz: -0.8, fov: 36};
var VENUES = [
  {name: 'Rooftop', floor: 'tiles', f: '#55607a', mark: 'helipad', trim: '#46d6f5', sky: '#120f3a', amb: '#dce4ff', cam: OPEN, fog: [80, 260], build: function (room, bag) {
    sky(bag, 30, 140, '#fff4c8'); base(bag, '#20264e', 40, true); rail(bag, '#46d6f5');
    city(bag, [[-48, -17, -8, -14, -1], [17, 48, -8, -14, -1], [-46, 46, -30, -18, -4], [-75, 75, -55, -15, -1], [-110, 110, -90, -12, 3]], -40);
    // the tall needle tower on its hill
    bag.add('lit', G.cone, '#162a3a', -24, -28, -82, 20, 26, 9); bag.add('lit', G.cyl, '#8a93b8', -24, -8, -82, 0.9, 20, 0.9);
    bag.add('lit', G.cyl, '#c9d2f0', -24, 2, -82, 2.8, 2.6, 2.8); bag.add('glow', G.cyl, '#ff3f98', -24, 3.6, -82, 3, 0.45, 3); bag.add('glow', G.cyl, '#46d6f5', -24, 0.6, -82, 3, 0.45, 3);
    bag.add('lit', G.cyl, '#c9d2f0', -24, 6.6, -82, 0.25, 6, 0.25); bag.add('glow', G.gem, '#ff4f5f', -24, 9.8, -82, 0.7, 0.7, 0.7, {move: [0, 0.4, 0, 0]});
    signs(bag, [['서울의 밤', '#ff3f98', -20, -1, -24, 12], ['음악', '#46d6f5', 22, -3, -26, 10], ['별빛', '#ffd23f', 9, -10, -34, 9], ['노래방', '#7bff6a', -38, -6, -18, 9]]);
    // traffic far below
    [[-12, 9, '#ff5a4a'], [-19, -12, '#fff4c8'], [-42, 7, '#ff5a4a']].forEach(function (l, n) {
      slider(room, function (b) { for (var x = -60; x < 60; x += rnd(3, 9)) b.add('glow', G.box, l[2], x, 0, 0, 1.6, 0.25, 0.6); }, l[1], -30, 30, -30 - n, l[0]);
    });
    // a blimp drifting over, with a heart on its side
    slider(room, function (b) { b.add('lit', G.ball, '#ff8fc7', 0, 0, 0, 4.2, 1.7, 1.7); b.add('lit', G.box, '#c9d2f0', 0, -1.9, 0, 1.6, 0.6, 0.7); b.add('lit', G.box, '#b54cff', -3.9, 0.7, 0, 1.3, 1.5, 0.15); b.add('glow', G.gem, '#ffffff', 0.3, 0, 1.75, 0.9, 0.9, 0.2); }, 1.6, -40, 40, 6, -40);
    // rooftop clutter: vents with turning fans, a water tank, an antenna
    [-1, 1].forEach(function (d) {
      bag.add('lit', G.box, '#7a84a8', d * 9.9, 0.5, -6.6, 1.6, 1, 1.4); spinner(room, function (b) { b.add('lit', G.box, '#20264e', 0, 0, 0, 1.2, 0.08, 0.2); b.add('lit', G.box, '#20264e', 0, 0, 0, 0.2, 0.08, 1.2); }, d * 9.9, 1.06, -6.6, 5 * d, 'y');
    });
    bag.add('lit', G.cyl, '#b06a48', 13.6, 1.6, -5, 1.3, 2.4, 1.3); bag.add('lit', G.cone, '#7a4430', 13.6, 3.3, -5, 1.6, 1, 1.6);
    bag.add('lit', G.cyl, '#c9d2f0', -13.2, 2.5, -7, 0.1, 5, 0.1); bag.add('glow', G.gem, '#ff4f5f', -13.2, 5.2, -7, 0.3, 0.3, 0.3, {move: [0, 0.2, 0, 1]});
    room.fireworks = true;
  }},
  {name: 'Night Market', floor: 'stones', f: '#5a4a68', trim: '#ffc933', sky: '#1c0e2c', amb: '#ffe8d0', cam: OPEN, fog: [70, 180], build: function (room, bag) {
    sky(bag, 30, 60, '#ffd9a0'); rail(bag, '#ffc933');
    bag.add('lit', G.box, '#3a2c48', 0, -0.6, -20, 90, 1, 40);
    var words = ['떡볶이', '라면', '호떡', '김밥', '만두', '어묵'];
    [[-16, -11], [-9, -12], [9, -12], [16, -11], [-18, -3], [18, -3], [-18, 4], [18, 4]].forEach(function (s, i) {
      var x = s[0], z = s[1], col = NEON[i % 6];
      bag.add('lit', G.box, '#8a5a3a', x, 0.6, z, 4.2, 1.2, 2); [-2, 2].forEach(function (dx) { bag.add('lit', G.cyl, '#5a3a28', x + dx, 1.9, z + 0.9, 0.1, 3.8, 0.1); });
      for (var k = 0; k < 6; k++) bag.add('lit', G.box, k % 2 ? '#fff0e0' : col, x - 1.9 + k * 0.76, 3.9, z + 0.4, 0.76, 0.2, 2.4, {rx: 0.35});
      for (var f = 0; f < 7; f++) { bag.add('glow', G.ball, any(['#ff7a45', '#ffd23f', '#e0303c', '#7bdc4a']), x - 1.6 + f * 0.53, 1.4, z + 0.5, 0.25); if (f % 2) bag.add('glow', G.ball, '#bfc4d8', x - 1.6 + f * 0.53, 1.7, z + 0.3, 0.18, 0.18, 0.18, {move: [0, 1.6, 0, f + i]}); }
      signs(bag, [[words[i % 6], col, x, 5.1, z + 0.6, 3.6]]);
      person(bag, x + rnd(-1.5, 1.5), 0, z + 2.2, 1.2, rnd(0, 6));
    });
    for (var row = 0; row < 3; row++) for (var x = -20; x <= 20; x += 2) bag.add('glow', G.ball, x % 4 ? '#ff6a3d' : '#ffd23f', x, 6.4 - row * 0.4 - Math.cos(x / 6) * 0.7, -9.5 - row * 4, 0.42, 0.5, 0.42, {move: [0.25, 0, 0, x + row]});
    city(bag, [[-55, 55, -30, 4, 11], [-80, 80, -48, 6, 14]], -1);
  }},
  {name: 'Subway', floor: 'tiles', f: '#8a92a0', trim: '#12b5a8', sky: '#080c14', amb: '#e8fff8', cam: OPEN, fog: [60, 150], build: function (room, bag) {
    var D = HALF_D + 1;
    rail(bag, '#ffd23f');
    bag.add('lit', G.box, '#161a26', 0, -1.6, -14, 80, 1, 10.5);
    [-11.4, -14.6].forEach(function (z) { bag.add('lit', G.box, '#8a92a8', 0, -1, z, 80, 0.14, 0.2); });
    for (var x = -38; x < 38; x += 1.6) bag.add('lit', G.box, '#4a3828', x, -1.08, -13, 0.5, 0.1, 4.4);
    var wall = textured('subway-wall', 256, 128, function (g, w, h) { R(g, 0, 0, w, h, '#d8e4e8'); for (var y = 0; y < h; y += 10) for (var k = -1; k < 14; k++) R(g, k * 20 + (y / 10 % 2) * 10, y + 1, 18, 8, shade('#d8e4e8', ((k + y) % 4) * 0.04 - 0.08)); R(g, 0, 36, w, 16, '#12b5a8'); }, {color: '#8890a0'});
    bag.add(wall, G.plane, '#ffffff', 0, 3, -19, 76, 9, 1, {uv: [7, 1]});
    signs(bag, [['홍대입구', '#12b5a8', -13, 4, -18.8, 7], ['콘서트!', '#ff3f98', 0, 4.4, -18.8, 7], ['강남', '#ffd23f', 13, 4, -18.8, 7]]);
    [-1, 1].forEach(function (d) {
      bag.add('lit', G.box, '#5a6478', d * 14, 2, -4, 1, 5, 1); bag.add('glow', G.box, '#dffcff', d * 14, 4.7, 0, 0.5, 0.2, 12);
      bag.add('lit', G.box, '#a8453a', d * 12.9, 0.5, 2, 1, 1, 3); bag.add('lit', G.box, '#a8453a', d * 13.3, 1.3, 2, 0.25, 0.8, 3);
      person(bag, d * 13.6, 0, -1.5, 1.2, d, 'phone'); person(bag, d * 13.2, 0, 5.5, 1.2, d * 3);
    });
    // the train
    slider(room, function (b) {
      for (var car = 0; car < 4; car++) {
        var cx = car * 12.4;
        b.add('lit', G.box, '#dfe6f2', cx, 1.6, 0, 12, 3.2, 2.6); b.add('glow', G.box, '#12b5a8', cx, 0.8, 1.33, 12, 0.35, 0.06); b.add('lit', G.box, '#6a7390', cx, 3.35, 0, 11.6, 0.3, 2.2);
        for (var w = -4.5; w <= 4.5; w += 2.25) { b.add('glow', G.box, '#fff2b8', cx + w, 2.15, 1.34, 1.5, 1.2, 0.05); if (Math.random() < 0.6) b.add('glow', G.ball, '#3a2a48', cx + w, 1.9, 1.38, 0.3, 0.3, 0.04); }
      }
      b.add('glow', G.box, '#fffbe0', 43.4, 0.9, 1.3, 0.3, 0.5, 0.3);
    }, 17, -90, 60, -1.1, -13);
  }},
  {name: 'Neon Dojo', floor: 'boards', f: '#8a5a3a', trim: '#ff3f98', sky: '#1a0f3c', amb: '#fff0ff', cam: OPEN, fog: [70, 200], build: function (room, bag) {
    sky(bag, 30, 120, '#fff0d8'); rail(bag, '#ff3f98');
    bag.add('lit', G.box, '#1c3a34', 0, -0.8, -20, 100, 1, 50);
    bag.add('lit', G.box, '#2a5a80', 9, -0.25, -16, 13, 0.1, 8);
    for (var i = 0; i < 16; i++) bag.add('glow', G.ball, i % 2 ? '#ff8a3d' : '#ffffff', rnd(3.5, 14.5), -0.15, rnd(-19, -13), 0.45, 0.06, 0.2, {ry: rnd(0, 3), move: [0.5, 0, 0.2, i]});
    [[-19, -14], [-11, -18], [-26, -6], [19, -12], [24, -2], [-22, 5], [3, -26], [-4, -30]].forEach(function (t, k) {
      bag.add('lit', G.cyl, '#5a3a30', t[0], 1.5, t[1], 0.45, 4, 0.45);
      for (var j = 0; j < 9; j++) bag.add('lit', G.ball, j % 3 ? '#ff9fd0' : '#ffc4e4', t[0] + rnd(-2, 2), rnd(3.2, 5.4), t[1] + rnd(-1.5, 1.5), rnd(1, 1.8));
    });
    // a temple gate and a pagoda across the garden
    [-5, 5].forEach(function (x) { bag.add('lit', G.cyl, '#b8303c', x - 7, 3, -22, 0.6, 7, 0.6); });
    bag.add('lit', G.box, '#b8303c', -7, 6.2, -22, 13, 0.7, 0.8); bag.add('lit', G.box, '#20104a', -7, 7.2, -22, 15, 0.6, 1.4);
    for (var f = 0; f < 4; f++) { bag.add('lit', G.box, '#e8dcc4', 17, f * 2.6 + 0.6, -30, 5 - f, 1.8, 5 - f); bag.add('lit', G.cone, '#2a6a70', 17, f * 2.6 + 2, -30, 5.5 - f, 1.1, 5.5 - f); bag.add('glow', G.box, '#ffd23f', 17, f * 2.6 + 0.7, -30 + (5 - f) / 2 + 0.05, 1, 0.9, 0.05); }
    [[-13, -6], [13, -6], [-13, 5], [13, 5]].forEach(function (p) { bag.add('lit', G.box, '#8a92a0', p[0], 0.6, p[1], 0.5, 1.6, 0.5); bag.add('glow', G.box, '#ffd9a0', p[0], 1.7, p[1], 0.8, 0.7, 0.8); bag.add('lit', G.cone, '#6a7280', p[0], 2.4, p[1], 0.9, 0.6, 0.9); });
    // blossom falling
    [0, 3].forEach(function (o) {
      var bagP = new Bag(), g = new T.Group(); for (var i = 0; i < 70; i++) bagP.add('glow', G.gem, '#ffc4e4', rnd(-18, 18), rnd(0, 8), rnd(-14, 6), 0.14, 0.05, 0.1, {ry: rnd(0, 3), move: [0.8, 0, 0, i]});
      bagP.build(g, room.owned); room.group.add(g); room.ticks.push(function (t) { g.position.y = 8 - (t * 1.1 + o * 1.3) % 9; });
    });
  }},
  {name: 'Backstage', floor: 'carpet', f: '#7a2650', trim: '#ffc933', sky: '#120820', amb: '#fff4e8', cam: INSIDE, fog: [38, 70], wall: function (g, w, h) {
    R(g, 0, 0, w, h, '#3a2458');
    for (var m = 0; m < w; m += 64) { R(g, m + 8, 12, 48, 70, '#ffc933'); var gl = g.createLinearGradient(m, 16, m + 40, 78); gl.addColorStop(0, '#cfe8ff'); gl.addColorStop(1, '#6a7ab8'); R(g, m + 12, 16, 40, 62, gl); poly(g, [m + 14, 60, m + 40, 18, m + 46, 18, m + 14, 70], 'rgba(255,255,255,.4)'); for (var d = 16; d < 80; d += 13) { oval(g, m + 8, d, 3, 3, '#fff8d0'); oval(g, m + 56, d, 3, 3, '#fff8d0'); } R(g, m + 4, 88, 56, 8, '#8a5a3a'); }
  }, build: function (room, bag, v) {
    walls(bag, v); var W = HALF_W + 1;
    [-1, 1].forEach(function (d) {
      bag.add('lit', G.cyl, '#c9d2f0', d * (W - 1), 2.6, 3, 0.06, 4.6, 0.06, {rx: Math.PI / 2});
      for (var k = 0; k < 9; k++) { var col = NEON[k % 6]; bag.add('lit', G.cone, col, d * (W - 1), 1.6, 1 + k * 0.5, 0.5, 2, 0.14); bag.add('glow', G.gem, '#ffffff', d * (W - 1), 2.65, 1 + k * 0.5, 0.08); }
      bag.add('lit', G.box, '#3c3460', d * (W - 0.9), 0.6, -6, 1.2, 1.2, 1.4); bag.add('lit', G.box, '#3c3460', d * (W - 0.9), 1.65, -6, 1, 0.9, 1.2);
      bag.add('glow', G.ring, '#14101f', d * (W - 1.5), 1.1, -6, 0.4);
      bag.add('lit', G.cyl, '#ff8fc7', d * (W - 0.9), 0.5, -3, 0.6, 1, 0.6); bag.add('glow', G.gem, NEON[d > 0 ? 2 : 1], d * (W - 0.9), 1.4, -3, 0.45, 0.6, 0.45, {move: [0, 0.2, 0, d]});
    });
    // a big screen over the door showing the crowd waiting out front
    bag.add('lit', G.box, '#14101f', -6, 3.4, -HALF_D - 0.8, 7, 3, 0.2);
    for (var i = 0; i < 70; i++) { var x = -9.2 + (i % 14) * 0.49, y = 2.3 + (i / 14 | 0) * 0.45; bag.add('glow', G.ball, '#3a2a68', x, y, -HALF_D - 0.65, 0.18, 0.2, 0.03); bag.add('glow', G.box, any(NEON), x + 0.18, y + 0.12, -HALF_D - 0.62, 0.06, 0.26, 0.02, {move: [0.12, 0.1, 0, i]}); }
    signs(bag, [['대기실', '#ff3f98', 6, 3.6, -HALF_D - 0.8, 5]]);
  }},
  {name: 'River Bridge', floor: 'tiles', f: '#6a6f88', trim: '#ff8a3d', sky: '#160f40', amb: '#e0e8ff', cam: OPEN, fog: [80, 250], build: function (room, bag) {
    sky(bag, 30, 120, '#fff4c8'); rail(bag, '#ff8a3d'); base(bag, '#2c3054', 2.5);
    bag.add('lit', G.box, '#101a48', 0, -16, -40, 260, 1, 150);
    for (var i = 0; i < 160; i++) { var z = rnd(-68, -10); bag.add('glow', G.box, any(['#ff9fd0', '#7fe4ff', '#ffe9a8', '#b9a8ff']), rnd(-60, 60), -15.4, z, rnd(0.6, 2.5), 0.05, 0.25, {move: [1.2, 0, 0, i]}); }
    [-8, 8].forEach(function (x) { bag.add('lit', G.box, '#2c3054', x, -10, 0, 2.6, 16, 5); });
    // the next bridge along, with its coloured arches
    bag.add('lit', G.box, '#3a4070', 0, -8, -34, 130, 1, 3);
    for (var a = -56; a <= 56; a += 16) for (var s = 0; s <= 12; s++) { var ang = s / 12 * Math.PI; bag.add('glow', G.gem, NEON[(s + (a + 56) / 16) % 6 | 0], a - Math.cos(ang) * 7.5, -7.5 + Math.sin(ang) * 7, -34, 0.55); }
    slider(room, function (b) { for (var x = -60; x < 60; x += rnd(5, 12)) { b.add('lit', G.box, any(NEON), x, 0, 0, 2.2, 0.8, 1.2); b.add('glow', G.box, '#fff4c8', x + 1.15, 0, 0, 0.15, 0.3, 0.9); } }, 8, -30, 30, -7, -34);
    slider(room, function (b) { b.add('lit', G.box, '#dfe6f2', 0, 0, 0, 9, 1.2, 2.6); b.add('lit', G.box, '#ff3f98', -0.5, 1.2, 0, 5, 1.2, 2); for (var x = -2.5; x <= 1.5; x += 1) b.add('glow', G.box, '#fff2b8', x, 1.2, 1.05, 0.6, 0.6, 0.05); }, 2.4, -40, 40, -14.6, -17);
    city(bag, [[-100, 100, -72, -2, 10], [-130, 130, -100, 2, 14]], -16);
    room.fireworks = true;
  }},
  {name: 'Lantern Palace', floor: 'stones', f: '#8a7260', trim: '#ff5a4a', sky: '#14123c', amb: '#fff0d8', cam: OPEN, fog: [70, 200], build: function (room, bag) {
    sky(bag, 30, 130, '#ffeab0'); rail(bag, '#ff5a4a');
    bag.add('lit', G.box, '#4a3e48', 0, -0.8, -20, 100, 1, 50);
    function hall(x, z, w) {
      bag.add('lit', G.box, '#c9b8a0', x, 0.4, z, w + 3, 1.4, 7); bag.add('lit', G.box, '#a83238', x, 2.8, z, w, 3.6, 5);
      for (var c = -w / 2 + 1; c <= w / 2 - 1; c += 2) { bag.add('lit', G.cyl, '#7a1c28', x + c - 0.9, 2.8, z + 2.6, 0.22, 3.6, 0.22); bag.add('glow', G.box, '#ffd98a', x + c, 2.4, z + 2.55, 1.1, 2.2, 0.06); }
      bag.add('lit', G.box, '#2f8a7a', x, 4.9, z, w + 0.6, 0.6, 5.4);
      bag.add('lit', G.box, '#1e2c40', x, 5.7, z, w + 3.4, 0.5, 7.4); bag.add('lit', G.box, '#24344c', x, 6.5, z, w + 1.4, 1.2, 4.6); bag.add('lit', G.box, '#1a2436', x, 7.4, z, w - 1, 0.5, 1.6);
      [-1, 1].forEach(function (d) { bag.add('lit', G.box, '#1e2c40', x + d * (w / 2 + 1.9), 6.15, z, 1.2, 0.35, 7.4, {rz: d * 0.45}); });
    }
    hall(0, -27, 18); hall(-24, -16, 9); hall(24, -16, 9);
    for (var i = 0; i < 70; i++) bag.add('glow', G.box, any(['#ffb347', '#ff6a3d', '#ffd23f', '#ff8fc7']), rnd(-34, 34), rnd(2, 13), rnd(-48, -12), 0.5, 0.7, 0.5, {move: [0.3, rnd(0.8, 2), 0, i]});
    [-14, 14].forEach(function (x) { [-8, -1, 6].forEach(function (z) { bag.add('lit', G.cyl, '#5a3a28', x, 1.2, z, 0.14, 3, 0.14); bag.add('glow', G.ball, '#ff6a3d', x, 3, z, 0.6, 0.75, 0.6); person(bag, x + (x > 0 ? 1.4 : -1.4), -0.3, z + 2, 1.15, z, 'stick'); }); });
    room.fireworks = true;
  }},
  {name: 'Pixel Arcade', floor: 'carpet', f: '#2a2a6a', trim: '#7bff6a', sky: '#0c0820', amb: '#f0e8ff', cam: INSIDE, fog: [38, 70], wall: function (g, w, h) {
    R(g, 0, 0, w, h, '#1c1240');
    for (var i = 0; i < 90; i++) R(g, rnd(0, w) | 0, rnd(0, h) | 0, 4, 4, any(NEON));
    for (var x = 12; x < w; x += 64) { R(g, x, 20, 40, 4, any(NEON)); oval(g, x + 20, 55, 14, 14, any(NEON)); oval(g, x + 14, 52, 3, 3, '#1c1240'); oval(g, x + 26, 52, 3, 3, '#1c1240'); R(g, x + 6, 55, 28, 16, shade('#1c1240', 0.4)); }
  }, build: function (room, bag, v) {
    walls(bag, v); var W = HALF_W + 1;
    var screens = [];
    [-1, 1].forEach(function (d) {
      for (var z = -6; z <= 4; z += 2.5) {
        var col = any(NEON); bag.add('lit', G.box, col, d * (W - 0.8), 1.3, z, 1.1, 2.6, 1.6); bag.add('glow', G.box, '#0a0620', d * (W - 1.37), 1.8, z, 0.06, 1.1, 1.2);
        bag.add('glow', G.box, any(NEON), d * (W - 1.43), 1.8 + rnd(-0.3, 0.3), z + rnd(-0.4, 0.4), 0.05, 0.25, 0.25, {move: [0, 0.35, 0, z * d]});
        bag.add('glow', G.box, '#ffffff', d * (W - 0.8), 2.75, z, 1.1, 0.25, 1.6); bag.add('glow', G.ball, '#ff3f4f', d * (W - 1.45), 1, z - 0.3, 0.12); bag.add('glow', G.ball, '#ffd23f', d * (W - 1.45), 1, z + 0.3, 0.12);
      }
    });
    // a claw machine full of plushies, and a dance pad of lights
    [-6, 6].forEach(function (x) {
      bag.add('lit', G.box, '#ff3f98', x, 0.6, -HALF_D - 0.2, 3, 1.2, 1.2); bag.add('lit', G.box, '#ffd23f', x, 3.8, -HALF_D - 0.2, 3, 0.6, 1.2);
      for (var i = 0; i < 9; i++) bag.add('glow', G.ball, any(NEON), x + rnd(-1.1, 1.1), rnd(1.4, 1.9), -HALF_D - 0.2, 0.4);
      bag.add('lit', G.cyl, '#c9d2f0', x, 3, -HALF_D - 0.2, 0.05, 1.2, 0.05); bag.add('glow', G.gem, '#dffcff', x, 2.3, -HALF_D - 0.2, 0.3, 0.2, 0.3, {move: [0.8, 0, 0, x]});
    });
    signs(bag, [['오락실', '#7bff6a', -9.6, 4.3, -HALF_D - 0.9, 4.4], ['HIGH SCORE', '#ffd23f', 9.6, 4.3, -HALF_D - 0.9, 4.4]]);
  }},
  {name: 'Star Park', floor: 'boards', f: '#b06a9a', trim: '#b54cff', sky: '#1a0f48', amb: '#f4e8ff', cam: OPEN, fog: [80, 220], build: function (room, bag) {
    sky(bag, 30, 130, '#fff4c8'); rail(bag, '#b54cff');
    bag.add('lit', G.box, '#24406a', 0, -0.9, -25, 140, 1, 70);
    // the big wheel
    var wx = -15, wy = 5, wz = -36;
    [-1, 1].forEach(function (d) { bag.add('lit', G.box, '#c9d2f0', wx + d * 3.5, 1.5, wz - 0.6, 0.7, 12, 0.5, {rz: d * 0.4}); });
    var wheel = spinner(room, function (b) {
      b.add('glow', G.ring, '#ff3f98', 0, 0, 0, 10); b.add('glow', G.ring, '#46d6f5', 0, 0, 0, 7);
      for (var i = 0; i < 12; i++) { var a = i / 12 * TAU; b.add('lit', G.box, '#c9d2f0', Math.cos(a) * 5, Math.sin(a) * 5, 0, 10, 0.18, 0.18, {rz: a}); b.add('glow', G.ball, NEON[i % 6], Math.cos(a) * 10.4, Math.sin(a) * 10.4, 0.5, 1.1); }
    }, wx, wy, wz, 0.22);
    // carousel
    var cx = 17, cz = -18;
    bag.add('lit', G.cyl, '#ffd23f', cx, 0, cz, 5, 0.8, 5); bag.add('lit', G.cone, '#ff3f98', cx, 6, cz, 6, 2.4, 6); bag.add('glow', G.cyl, '#ffffff', cx, 4.7, cz, 5.9, 0.25, 5.9);
    spinner(room, function (b) { for (var i = 0; i < 8; i++) { var a = i / 8 * TAU, x = Math.sin(a) * 4, z = Math.cos(a) * 4, hop = [0, 0.9, 0, i * 1.6]; b.add('lit', G.cyl, '#c9d2f0', x, 2.4, z, 0.1, 4.4, 0.1); b.add('lit', G.box, NEON[i % 6], x, 1.5, z, 1.4, 0.7, 0.5, {ry: a, move: hop}); b.add('lit', G.ball, '#ffffff', x + Math.cos(a) * 0.8, 2.1, z - Math.sin(a) * 0.8, 0.4, 0.4, 0.4, {move: hop}); } }, cx, 0, cz, 0.7, 'y');
    // the coaster
    for (var s = -40; s <= 40; s += 1.2) { var y = 3.5 + Math.sin(s / 6) * 3.5; bag.add('glow', G.box, '#7bff6a', s, y, -52, 1.4, 0.35, 0.4, {rz: Math.atan(Math.cos(s / 6) * 0.58)}); if ((s + 40) % 4.8 < 1.2) bag.add('lit', G.box, '#6a5a9a', s, y / 2 - 0.5, -52, 0.25, y + 1, 0.25); }
    var cart = new Bag(), cg = new T.Group(); for (var k = 0; k < 4; k++) cart.add('lit', G.box, NEON[k], k * 1.6, 0, 0, 1.3, 0.9, 0.9); cart.build(cg, room.owned); room.group.add(cg);
    room.ticks.push(function (t) { var x = (t * 11) % 90 - 45; cg.position.set(x, 4.2 + Math.sin(x / 6) * 3.5, -52); cg.rotation.z = Math.atan(Math.cos(x / 6) * 0.58); });
    [[-14, -7], [14, 2], [-15, 5]].forEach(function (p, i) { bag.add('lit', G.cyl, '#c9d2f0', p[0], 1.6, p[1], 0.06, 3.2, 0.06); for (var n = 0; n < 5; n++) bag.add('glow', G.ball, NEON[(n + i) % 6], p[0] + rnd(-0.7, 0.7), rnd(3.2, 4.4), p[1] + rnd(-0.4, 0.4), 0.45, 0.55, 0.45, {move: [0.15, 0.25, 0, n]}); });
    room.fireworks = true;
  }},
  {name: 'Aquarium', floor: 'tiles', f: '#2a7a90', trim: '#46d6f5', sky: '#06304c', amb: '#c8f4ff', cam: OPEN, fog: [30, 90], build: function (room, bag) {
    rail(bag, '#7fffd4'); base(bag, '#0e4660', 3);
    bag.add('lit', G.box, '#c9b07a', 0, -3.4, -25, 120, 1, 60);
    for (var i = 0; i < 90; i++) { var x = rnd(-40, 40), z = rnd(-42, -11), h = rnd(2, 7); bag.add('lit', G.cone, any(['#2fae6a', '#1f8a5a', '#7bdc4a']), x, -3 + h / 2, z, 0.4, h, 0.4, {move: [0.6, 0, 0, i]}); }
    for (var c = 0; c < 26; c++) bag.add('glow', G.ball, any(['#ff6a8a', '#ff9a4a', '#c86aff']), rnd(-34, 34), -2.6, rnd(-36, -10), rnd(0.5, 1.6));
    for (var b = 0; b < 90; b++) bag.add('glow', G.ball, '#bfefff', rnd(-26, 26), rnd(-2, 8), rnd(-30, -10), 0.14, 0.14, 0.14, {move: [0.2, 1.4, 0, b]});
    // schools of fish and one slow whale
    [[3, 2.4, -14], [-2, 5, -20], [4, 0, -26], [-3.4, 1, -12]].forEach(function (s, n) {
      var col = NEON[(n * 2 + 2) % 6], dir = s[0] > 0 ? 1 : -1;
      slider(room, function (bg) { for (var i = 0; i < 9; i++) { var x = rnd(-4, 4), y = rnd(-1.2, 1.2), m = [0, 0.4, 0, i]; bg.add('glow', G.ball, col, x, y, 0, 0.6, 0.3, 0.15, {move: m}); bg.add('glow', G.cone, col, x - dir * 0.75, y, 0, 0.28, 0.4, 0.08, {rz: -dir * Math.PI / 2, move: m}); bg.add('glow', G.ball, '#06203a', x + dir * 0.3, y + 0.06, 0.16, 0.08, 0.08, 0.04, {move: m}); } }, s[0], -34, 34, s[1], s[2]);
    });
    slider(room, function (bg) { bg.add('lit', G.ball, '#4a6aa8', 0, 0, 0, 7, 2.3, 2); bg.add('lit', G.ball, '#cfe0ff', 0.6, -0.9, 0.2, 5.6, 1.4, 1.9); bg.add('lit', G.box, '#4a6aa8', -7.6, 0.6, 0, 1.4, 0.4, 3.4); bg.add('glow', G.ball, '#06203a', 5, 0.2, 1.85, 0.3, 0.3, 0.15); }, 1.7, -55, 55, 3, -36);
    for (var r = -30; r <= 30; r += 12) bag.add('lit', G.box, '#0e4660', r, 2, -44, 1, 16, 1);
  }},
  {name: 'Snow Festival', floor: 'snow', f: '#b4c4e0', trim: '#46d6f5', sky: '#1a2458', amb: '#e8f0ff', cam: OPEN, fog: [70, 200], build: function (room, bag) {
    sky(bag, 30, 120, '#eef6ff'); rail(bag, '#46d6f5');
    bag.add('lit', G.box, '#7c8cb4', 0, -0.9, -25, 140, 1, 70);
    [[-32, -44, 13], [-8, -56, 18], [22, -48, 15], [46, -52, 12]].forEach(function (m) { bag.add('lit', G.cone, '#5a6aa0', m[0], m[2] / 2 - 1, m[1], m[2], m[2], 8); bag.add('lit', G.cone, '#ffffff', m[0], m[2] - 2.6, m[1] + 0.2, m[2] * 0.3, m[2] * 0.3, 2.5); });
    for (var i = 0; i < 34; i++) { var x = rnd(-34, 34), z = rnd(-32, -11); if (Math.abs(x) < 5 && z > -18) continue; bag.add('lit', G.cyl, '#5a3a30', x, 0.3, z, 0.25, 1.2, 0.25); [0, 1, 2].forEach(function (k) { bag.add('lit', G.cone, '#2a7a68', x, 1.5 + k * 0.9, z, 1.6 - k * 0.4, 1.4, 1.6 - k * 0.4); }); bag.add('glow', G.gem, any(NEON), x + rnd(-0.6, 0.6), rnd(1.4, 3), z + 1.1, 0.2, 0.2, 0.2, {move: [0, 0.1, 0, i]}); }
    // igloo, snow friends and glowing ice towers
    bag.add('lit', G.ball, '#f4fbff', -14, -0.3, -9, 3.2); bag.add('glow', G.box, '#ffb347', -14, 0.6, -6.1, 1.2, 1.4, 0.3);
    [[13.6, -7], [-13.6, 3], [14, 4]].forEach(function (p, i) { bag.add('lit', G.ball, '#ffffff', p[0], 0.7, p[1], 0.9); bag.add('lit', G.ball, '#ffffff', p[0], 1.9, p[1], 0.65); bag.add('lit', G.ball, '#ffffff', p[0], 2.8, p[1], 0.45); bag.add('glow', G.cone, '#ff8a3d', p[0], 2.8, p[1] + 0.55, 0.12, 0.5, 0.12, {rx: Math.PI / 2}); [-0.16, 0.16].forEach(function (x) { bag.add('glow', G.ball, '#20104a', p[0] + x, 2.95, p[1] + 0.4, 0.07); }); bag.add('lit', G.cyl, NEON[i], p[0], 2.35, p[1], 0.52, 0.18, 0.52); });
    [-9, 9].forEach(function (x) { for (var k = 0; k < 4; k++) bag.add('glow', G.box, ['#9fe8ff', '#b9a8ff', '#ff9fd0', '#ffffff'][k], x, k * 1.4 + 0.4, -13, 2.6 - k * 0.5, 1.2, 2.6 - k * 0.5, {ry: k * 0.4}); });
    [0, 4].forEach(function (o) {
      var bagP = new Bag(), g = new T.Group(); for (var i = 0; i < 90; i++) bagP.add('glow', G.gem, '#ffffff', rnd(-22, 22), rnd(0, 8), rnd(-20, 7), 0.09, 0.09, 0.09, {move: [0.6, 0, 0, i]});
      bagP.build(g, room.owned); room.group.add(g); room.ticks.push(function (t) { g.position.y = 8 - (t * 0.9 + o) % 8; });
    });
  }},
  // ---- the two special ones ----
  {name: 'Floor is Lava', lava: true, trim: '#ff8a3d', sky: '#2a0a10', amb: '#ffd8c0', cam: INSIDE, fog: [45, 90], build: function (room, bag) {
    var D = HALF_D + 1;
    var tex = canvasTex('lava', 128, 128, function (g) {
      R(g, 0, 0, 128, 128, '#e8420c');
      for (var i = 0; i < 70; i++) oval(g, rnd(0, 128), rnd(0, 128), rnd(5, 14), rnd(3, 9), any(['#ff8a1c', '#ffb82e', '#c82a08', '#ffd23f']));
      for (var k = 0; k < 14; k++) oval(g, rnd(0, 128), rnd(0, 128), rnd(4, 9), rnd(3, 6), '#5a1408');
    }, [6, 5]);
    var lavaGeo = new T.PlaneGeometry(44, 34), lava = new T.Mesh(lavaGeo, new T.MeshBasicMaterial({map: tex}));
    lava.rotation.x = -Math.PI / 2; lava.position.set(0, -0.6, -2); room.group.add(lava); room.owned.push(lavaGeo);
    room.cool = function () { lava.material = mat('#3a2430'); lava.position.y = -0.03; };
    room.ticks.push(function (t) { tex.offset.set(Math.sin(t * 0.25) * 0.15, t * 0.03); if (lava.position.y < -0.1) lava.position.y = -0.6 + Math.sin(t * 2) * 0.05; });
    for (var i = 0; i < 70; i++) bag.add('glow', G.ball, any(['#ffd23f', '#ff8a1c']), rnd(-14, 14), -0.75, rnd(-9, 9), 0.25, 0.25, 0.25, {move: [0, 0.6, 0, i * 1.7]});
    // rocks round the edge and two volcanoes behind
    for (var x = -22; x <= 22; x += 2.4) bag.add('lit', G.ball, '#3a2028', x, -0.5, -D - 5 - rnd(0, 2), rnd(1.4, 2.6), rnd(1.2, 3), 1.6);
    [-1, 1].forEach(function (d) { for (var z = -10; z < 12; z += 2.6) bag.add('lit', G.ball, '#3a2028', d * rnd(13.5, 15), -0.5, z, rnd(1, 2), rnd(1, 2.4), 1.5); bag.add('lit', G.cone, '#4a2830', d * 17, 1.5, -20, 8, 9, 6); bag.add('glow', G.cyl, '#ff8a1c', d * 17, 5.6, -20, 1.1, 0.5, 1.1); for (var k = 0; k < 12; k++) bag.add('glow', G.gem, '#ffb82e', d * 17 + rnd(-1.5, 1.5), 6, -20 + rnd(-1, 1), 0.3, 0.3, 0.3, {move: [rnd(-1, 1), rnd(1.5, 4), 0, k]}); });
    room.pads = lavaPads();
    room.pads.forEach(function (p) { drawPad(bag, p); });
  }},
  {name: 'Grand Stage', floor: 'stage', f: '#241a48', trim: '#ff3f98', sky: '#0a0418', amb: '#f4e8ff', cam: OPEN, fog: [60, 150], build: function (room, bag) {
    var W = HALF_W + 1.1, D = HALF_D + 1.1, spots = [];
    base(bag, '#1a1038', 2.6);
    for (var x = -W + 0.5; x < W; x += 1) bag.add('glow', G.gem, NEON[(x + 20) % 6 | 0], x, -0.25, D + 1.6, 0.18, 0.18, 0.18, {move: [0, 0.06, 0, x]});
    [-1, 1].forEach(function (d) { bag.add('glow', G.box, '#46d6f5', d * W, 0.08, 0, 0.18, 0.18, D * 2); });
    // two towers of screens either side of the band's door
    [-1, 1].forEach(function (d) {
      bag.add('lit', G.box, '#14101f', d * 6.6, 2.4, -D, 7, 4.8, 0.4);
      for (var i = 0; i < 40; i++) { var col = i % 5, row = i / 5 | 0; bag.add('glow', G.box, NEON[(row + col * 2) % 3], d * 6.6 - 2.6 + col * 1.3, 0.6 + row * 0.55, -D + 0.25, 1.15, 0.42, 0.04, {move: [0, 0.12, 0, col * 1.3 + row * 0.4]}); }
      bag.add('glow', G.gem, '#ffd23f', d * 6.6, 2.6, -D + 0.5, 1.5, 1.5, 0.15, {move: [0, 0.3, 0, d]});
      bag.add('lit', G.cyl, '#c9d2f0', d * 11, 4, -D, 0.2, 8, 0.2); bag.add('lit', G.box, '#14101f', d * 10.4, 0.6, 5.5, 1.2, 1.2, 1); bag.add('glow', G.ring, '#46d6f5', d * 10.4, 0.7, 6.05, 0.35);
    });
    // the audience: behind, both sides, and down in front
    var seat = function (x, y, z, s) { var r = Math.random(); person(bag, x + rnd(-0.25, 0.25), y, z + rnd(-0.2, 0.2), s, rnd(0, 6.3), r < 0.42 ? 'stick' : r < 0.72 ? 'phone' : null); spots.push([x, y, z]); };
    var row, x, z;
    for (row = 0; row < 7; row++) { var y = -2.4 + row * 0.75, bz = -D - 3 - row * 2.3; bag.add('lit', G.box, row % 2 ? '#241640' : '#1c1034', 0, y - 1.4, bz, 52 + row * 4, 2.8, 2.3); for (x = -25 - row * 2; x <= 25 + row * 2; x += 1.55) seat(x, y, bz, 1.25); }
    [-1, 1].forEach(function (d) {
      for (row = 0; row < 5; row++) { var y2 = -2.4 + row * 0.9, sx = d * (W + 2 + row * 2); bag.add('lit', G.box, row % 2 ? '#241640' : '#1c1034', sx, y2 - 1.4, 0.5, 2, 2.8, 19); for (z = -8; z <= 9; z += 1.55) seat(sx, y2, z, 1.15); }
    });
    for (row = 0; row < 2; row++) for (x = -17; x <= 17; x += 1.5) seat(x, -3.6 - row * 0.5, D + 3.2 + row * 1.8, 1.25);
    // lightsticks stretching into the dark
    for (var i = 0; i < 420; i++) { var far = rnd(-70, -27); bag.add('glow', G.box, any(NEON), rnd(-60, 60), 2.5 + (-27 - far) * 0.16 + rnd(-0.5, 0.5), far, 0.22, 0.7, 0.2, {move: [0.6, 0.35, 0, rnd(0, 6.3)]}); }
    signs(bag, [['사랑해', '#ff3f98', -23, 7, -30, 10], ['최고!', '#46d6f5', 23, 7, -30, 10]]);
    flashes(room, spots, 14); beams(room, ['#ff3f98', '#46d6f5', '#ffd23f', '#b54cff'], -D - 2, 4.5);
    room.fireworks = true;
  }}];

// ---------- the lava room's stepping places ----------
var PAD_KINDS = ['speaker', 'gift', 'keys', 'record', 'crate'];
function padsTouch(a, b) {
  var gx = Math.max(0, Math.abs(a.x - b.x) - (a.w + b.w) / 2), gz = Math.max(0, Math.abs(a.z - b.z) - (a.d + b.d) / 2);
  return Math.hypot(gx, gz) < 1.7;
}
function padsConnected(pads) {
  var seen = [pads[0]];
  for (var i = 0; i < seen.length; i++) pads.forEach(function (p) { if (seen.indexOf(p) < 0 && padsTouch(seen[i], p)) seen.push(p); });
  return seen.length === pads.length;
}
function lavaPads() {
  var D = HALF_D;
  // the start is first and the door step is second; neither is ever taken away
  var pads = [{x: 0, z: 5.9, w: 21.4, d: 3.2, kind: 'start'}, {x: 0, z: -(D + 5.4) / 2 - 0.2, w: 21.4, d: D - 4.6 + 0.4 + 1.2, kind: 'door'}], grid = [];
  [2.4, -1.6].forEach(function (z) { [-8.8, -4.4, 0, 4.4, 8.8].forEach(function (x) { grid.push({x: x, z: z, w: 3.4, d: 2.8, kind: any(PAD_KINDS)}); }); });
  var all = pads.concat(grid), left = 1 + (Math.random() * 2 | 0);
  shuffle(grid.slice()).forEach(function (p) {
    if (!left) return;
    var without = all.filter(function (q) { return q !== p; });
    if (padsConnected(without)) { all = without; left--; }
  });
  return all;
}
function drawPad(bag, p) {
  var x = p.x, z = p.z, w = p.w, d = p.d, front = z + d / 2 + 0.02, i;
  function slab(color, top) { bag.add('lit', G.box, color, x, -0.52, z, w, 0.9, d); bag.add('lit', G.box, top, x, -0.06, z, w - 0.16, 0.1, d - 0.16); }
  if (p.kind === 'speaker') { slab('#2a2440', '#4a4270'); [-0.8, 0.8].forEach(function (dx) { bag.add('glow', G.ring, '#46d6f5', x + dx, -0.48, front, 0.36); bag.add('glow', G.ball, '#14101f', x + dx, -0.48, front, 0.24, 0.24, 0.05); }); bag.add('glow', G.ring, '#46d6f5', x, 0.02, z, 0.8, 0.8, 0.2, {rx: Math.PI / 2}); }
  else if (p.kind === 'gift') { var col = any(['#ff4fa3', '#4cc9f0', '#7bdc4a', '#b54cff']); slab(col, shade(col, 0.25)); bag.add('glow', G.box, '#ffd23f', x, -0.5, z, 0.45, 0.92, d + 0.06); bag.add('glow', G.box, '#ffd23f', x, 0, z, w - 0.14, 0.02, 0.45); bag.add('glow', G.box, '#ffd23f', x, 0, z, 0.45, 0.03, d - 0.14); }
  else if (p.kind === 'keys') { slab('#20104a', '#ffffff'); for (i = 1; i < 6; i++) { bag.add('glow', G.box, '#20104a', x - w / 2 + i * w / 6, 0, z, 0.06, 0.02, d - 0.2); if (i !== 3) bag.add('glow', G.box, '#14101f', x - w / 2 + i * w / 6, 0.01, z - d * 0.22, 0.28, 0.02, d * 0.5); } }
  else if (p.kind === 'record') { slab('#3a3050', '#14101f'); bag.add('glow', G.ring, '#6a5a9a', x, 0, z, Math.min(w, d) * 0.42, Math.min(w, d) * 0.42, 0.2, {rx: Math.PI / 2}); bag.add('glow', G.ring, '#6a5a9a', x, 0, z, Math.min(w, d) * 0.28, Math.min(w, d) * 0.28, 0.2, {rx: Math.PI / 2}); bag.add('glow', G.cyl, '#ff3f98', x, 0, z, 0.45, 0.04, 0.45); }
  else if (p.kind === 'crate') { slab('#8a5a3a', '#b07a4a'); for (i = -1; i <= 1; i++) bag.add('lit', G.box, '#6a4028', x, -0.5, front, 0.14, 0.8, 0.04); bag.add('lit', G.box, '#6a4028', x, 0, z, w - 0.2, 0.02, 0.12); }
  else { slab('#3a2458', '#503878'); bag.add('glow', G.box, '#ffd23f', x, 0, z + d / 2 - 0.25, w - 0.3, 0.02, 0.2); bag.add('glow', G.box, '#ffd23f', x, 0, z - d / 2 + 0.25, w - 0.3, 0.02, 0.2); }
  bag.add('glow', G.box, '#ffd23f', x, -0.95, z, w + 0.35, 0.12, d + 0.35);
}

// ---------- putting a room together ----------
var owned = [];
function buildRoom(v) {
  var g = new T.Group(), bag = new Bag(), room = {group: g, ticks: [], owned: [], pads: null, fireworks: false, cool: null};
  var W = HALF_W + 1, D = HALF_D + 1;
  if (!v.lava) bag.add(floorMat(v), G.plane, '#ffffff', 0, 0, 0.75, W * 2, D * 2 + 1.5, 1, {rx: -Math.PI / 2, uv: [6, 4]});
  v.build(room, bag, v);
  // the door: a passage, two posts, and a gate that sinks away once the room is clear
  bag.add('lit', G.box, '#05020c', 0, 2, -D - 1.4, 3.6, 4, 0.2);
  [-1.75, 1.75].forEach(function (x) { bag.add('lit', G.cyl, v.trim, x, 2, -D, 0.2, 4, 0.2); bag.add('glow', G.gem, '#ffffff', x, 4.25, -D + 0.1, 0.24); });
  bag.add('lit', G.box, v.trim, 0, 4.1, -D, 3.9, 0.3, 0.3);
  bag.build(g, room.owned);
  var gate = group(g, 0, 0, -D + 0.05), gateBag = new Bag();
  for (var i = -3; i <= 3; i++) gateBag.add('lit', G.cyl, '#3a3050', i * 0.47, 2, 0, 0.09, 4, 0.09);
  [0.9, 2.9].forEach(function (y) { gateBag.add('lit', G.box, v.trim, 0, y, 0.02, 3.3, 0.18, 0.12); });
  gateBag.build(gate, room.owned);
  var lock = add(gate, G.gem, glow('#ff3f4f'), 0, 1.9, 0.2, 0.4);
  var arrow = add(g, new T.ConeGeometry(0.5, 1, 4), glow('#7bff6a'), 0, 3.2, -D + 0.9, 1); arrow.rotation.x = Math.PI; arrow.visible = false;
  var markGeo = new T.PlaneGeometry(3.2, 1.8), mark = add(g, markGeo, glow('#7bff6a', 0.25), 0, 0.03, -D + 1, 1); mark.rotation.x = -Math.PI / 2; mark.visible = false;
  room.owned.push(arrow.geometry, markGeo);
  g.userData = {gate: gate, lock: lock, arrow: arrow, mark: mark, pads: room.pads, cool: room.cool, fireworks: room.fireworks, owned: room.owned,
    tick: function (t) { CLOCK.value = t; for (var i = 0; i < room.ticks.length; i++) room.ticks[i](t); }};
  return g;
}
function freeRoom(g) { if (g) g.userData.owned.forEach(function (geo) { geo.dispose(); }); }
