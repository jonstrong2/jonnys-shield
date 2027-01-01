// Freezing: six lands, painted skies and scenery, shared by the quest and the reindeer run.
var THEMES = [
  {id: 'castle', name: 'The Castle', say: 'The castle is full of skeleton knights!', sky: ['#0b1030', '#2a2f5c', '#4a4468'], top: 'carpet', side: 'mahog', fog: '#1a1428', amb: '#ffe6c8', foes: ['skeleton'], prop: 'column'},
  {id: 'village', name: 'Erindelle Village', say: 'Erindelle village! Watch out for zombies!', sky: ['#3f86e0', '#9fd2ff', '#ffe6d0'], top: 'snow', side: 'stone', fog: '#bfdcf5', amb: '#ffffff', foes: ['zombie', 'goblin'], prop: 'house'},
  {id: 'peaks', name: 'Snowy Peaks', say: 'The snowy peaks, under the northern lights!', sky: ['#02041a', '#0a1548', '#1d3a70'], stars: true, moon: true, aurora: true, top: 'snow', side: 'rockice', fog: '#0e1c4a', amb: '#b8d4ff', foes: ['goblin', 'golem', 'zombie'], prop: 'pine'},
  {id: 'cave', name: 'Ice Cave', say: 'Brr! The ice cave!', sky: ['#041a38', '#0d4a78', '#2a86b0'], top: 'ice', side: 'icewall', fog: '#0b3a60', amb: '#c8f2ff', foes: ['skeleton', 'golem'], prop: 'crystal'},
  {id: 'forest', name: 'Enchanted Forest', say: 'The dark enchanted forest. Stay close!', sky: ['#05040f', '#12102c', '#163a34'], stars: true, moon: true, top: 'moss', side: 'roots', fog: '#0c1a1e', amb: '#bfeadb', foes: ['zombie', 'goblin', 'skeleton'], prop: 'tree'},
  {id: 'fire', name: 'The Fire Realm', say: 'The fire realm! The demon has Olive!', sky: ['#0c0204', '#4a0a08', '#d8481a'], top: 'ash', side: 'lava', fog: '#3a0c08', amb: '#ffb890', foes: ['skeleton', 'golem', 'goblin', 'zombie'], prop: 'spire'}];

function rng(seed) { return function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; }

function surfTex(kind) {
  return canvasTex('surf' + kind, 128, 128, function (g) {
    var r = rng(kind.length * 991 + kind.charCodeAt(0));
    function blocks(base, h, w, mortar) { R(g, 0, 0, 128, 128, mortar); for (var y = 0; y < 128; y += h) for (var x = -w; x < 128; x += w) R(g, x + (y / h % 2) * w / 2 + 2, y + 2, w - 3, h - 3, shade(base, r() * 0.24 - 0.12)); }
    if (kind === 'carpet') { R(g, 0, 0, 128, 128, '#a3121f'); for (var i = 0; i < 128; i += 32) for (var j = 0; j < 128; j += 32) { poly(g, [i + 16, j + 5, i + 27, j + 16, i + 16, j + 27, i + 5, j + 16], '#b81e2c'); oval(g, i + 16, j + 16, 3, 3, '#e8b23a'); } R(g, 0, 0, 128, 8, '#e8b23a'); R(g, 0, 120, 128, 8, '#e8b23a'); }
    else if (kind === 'mahog') { for (var x = 0; x < 128; x += 21) { R(g, x, 0, 21, 128, shade('#5a1c14', r() * 0.2 - 0.08)); R(g, x, 0, 2, 128, '#240806'); for (var k = 0; k < 6; k++) R(g, x + 4 + r() * 13, r() * 128, 1, 20 + r() * 30, '#7a2c1c'); } R(g, 0, 0, 128, 10, '#8a3a22'); R(g, 0, 10, 128, 3, '#e8b23a'); }
    else if (kind === 'stone') blocks('#7a7c88', 24, 40, '#3a3a44');
    else if (kind === 'rockice') { blocks('#3a4a78', 30, 48, '#161c38'); for (var s = 0; s < 14; s++) poly(g, [s * 10, 0, s * 10 + 10, 0, s * 10 + 5, 12 + r() * 22], '#eaf6ff'); }
    else if (kind === 'icewall') { R(g, 0, 0, 128, 128, '#2a78a8'); for (var f = 0; f < 26; f++) { var px = r() * 128, py = r() * 128; poly(g, [px, py, px + 30 * r(), py + 8, px + 12, py + 36 * r()], r() < 0.5 ? '#5fc4e8' : '#1a5a88'); } R(g, 0, 0, 128, 9, '#d8faff'); }
    else if (kind === 'roots') { R(g, 0, 0, 128, 128, '#241a18'); g.strokeStyle = '#4a3222'; g.lineWidth = 7; for (var q = 0; q < 8; q++) { g.beginPath(); g.moveTo(q * 18, 0); g.bezierCurveTo(q * 18 + 30, 40, q * 18 - 30, 80, q * 18 + 8, 128); g.stroke(); } for (var m = 0; m < 20; m++) oval(g, r() * 128, r() * 128, 3, 3, '#4affb0'); R(g, 0, 0, 128, 12, '#2f6a44'); }
    else if (kind === 'lava') { R(g, 0, 0, 128, 128, '#1c0a0a'); g.strokeStyle = '#ff6a14'; g.lineWidth = 5; for (var c = 0; c < 7; c++) { g.beginPath(); var cx = r() * 128; g.moveTo(cx, 0); for (var y2 = 20; y2 <= 128; y2 += 20) g.lineTo(cx += r() * 40 - 20, y2); g.stroke(); } }
    else {
      var base = {snow: '#cfdef5', ice: '#9fe0f4', moss: '#27583a', ash: '#3a2624'}[kind];
      R(g, 0, 0, 128, 128, base); for (var d = 0; d < 60; d++) oval(g, r() * 128, r() * 128, 3 + r() * 10, 2 + r() * 6, shade(base, r() * 0.24 - 0.1));
      if (kind === 'ice') for (var l = 0; l < 10; l++) R(g, r() * 128, r() * 128, 30, 2, '#ffffff');
      if (kind === 'ash') for (var e = 0; e < 14; e++) oval(g, r() * 128, r() * 128, 2, 2, '#ff8a2a');
    }
    grain(g, 128, 128, 900, 0.08);
  });
}

// sky: gradient, stars and a big moon, painted once per land
function skyTex(th) {
  return canvasTex('sky' + th.id, 1024, 576, function (g, w, h) {
    var q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, th.sky[0]); q.addColorStop(0.55, th.sky[1]); q.addColorStop(0.85, th.sky[2]); R(g, 0, 0, w, h, q);
    var r = rng(77);
    if (th.stars) for (var i = 0; i < 320; i++) { var s = r() < 0.06 ? 3 : 1.5; R(g, r() * w, r() * h * 0.65, s, s, r() < 0.2 ? '#9fd8ff' : '#fff'); }
    if (th.moon) { var glowq = g.createRadialGradient(800, 120, 40, 800, 120, 190); glowq.addColorStop(0, 'rgba(210,230,255,0.55)'); glowq.addColorStop(1, 'rgba(210,230,255,0)'); R(g, 600, 0, 400, 320, glowq); oval(g, 800, 120, 66, 66, '#f4f8ff'); [[778, 100, 15], [820, 140, 20], [815, 92, 8], [770, 145, 9]].forEach(function (c) { oval(g, c[0], c[1], c[2], c[2], '#d2dcf0'); }); }
    if (th.id === 'village') { for (var c = 0; c < 22; c++) oval(g, r() * w, 60 + r() * 140, 30 + r() * 60, 10 + r() * 12, 'rgba(255,255,255,0.6)'); oval(g, 190, 100, 40, 40, '#fff6cc'); }
    if (th.id === 'fire') for (var e = 0; e < 60; e++) oval(g, r() * w, r() * h * 0.6, 20 + r() * 70, 6 + r() * 14, 'rgba(20,0,0,0.35)');
  });
}
// see-through strips of scenery that slide past behind everything else
function stripTex(th, near) {
  var t = canvasTex('strip' + th.id + near, 1024, 256, function (g, w, h) {
    var r = rng(near ? 131 : 57);
    function ridge(base, amp, n, color, cap) {
      var pts = [0, h], peaks = [];
      for (var i = 0; i <= n; i++) { var x = i * w / n, y = i === 0 || i === n ? base : base - (i % 2 ? amp * (0.55 + r() * 0.45) : amp * 0.12 * r()); pts.push(x, y); if (i % 2) peaks.push([x, y]); }
      pts.push(w, h); poly(g, pts, color);
      if (cap) peaks.forEach(function (p) { var k = w / n * 0.34, d = (base - p[1]) * 0.34; poly(g, [p[0], p[1], p[0] + k, p[1] + d, p[0] + k * 0.4, p[1] + d * 0.75, p[0], p[1] + d * 1.1, p[0] - k * 0.45, p[1] + d * 0.7, p[0] - k, p[1] + d], cap); poly(g, [p[0], p[1], p[0] + k, p[1] + d, p[0] + k * 0.1, p[1] + d * 0.5], 'rgba(0,20,60,0.22)'); });
    }
    function pines(color, n, lo, hi) { for (var i = 0; i < n; i++) { var x = i * w / n + r() * 12, s = lo + r() * (hi - lo); for (var k = 0; k < 3; k++) poly(g, [x, h - s + k * s * 0.22, x - s * (0.18 + k * 0.07), h - s * 0.5 + k * s * 0.22, x + s * (0.18 + k * 0.07), h - s * 0.5 + k * s * 0.22], color); R(g, x - 2, h - s * 0.1, 4, s * 0.1, color); } }
    if (th.id === 'village') { if (!near) { ridge(190, 165, 10, '#5a78b0', '#ffffff'); R(g, 0, 190, w, 66, '#3a78b8'); for (var i = 0; i < 90; i++) R(g, r() * w, 195 + r() * 55, 20 + r() * 40, 2, 'rgba(255,255,255,0.45)'); } else { ridge(232, 90, 16, '#3f6a5a', '#e8f4ff'); pines('#1f4a3a', 46, 30, 66); } }
    else if (th.id === 'peaks') { if (!near) ridge(220, 200, 12, '#1a2a60', '#a8c8f0'); else { ridge(250, 120, 14, '#0c1638', '#5a78b0'); pines('#081028', 30, 30, 70); } }
    else if (th.id === 'forest') { if (!near) { pines('#122a2c', 40, 110, 230); } else { pines('#081416', 22, 140, 250); for (var e = 0; e < 16; e++) { var ex = r() * w, ey = 130 + r() * 100, ec = r() < 0.5 ? '#ffe23a' : '#ff4a3a'; oval(g, ex, ey, 3, 2, ec); oval(g, ex + 11, ey, 3, 2, ec); } } }
    else if (th.id === 'fire') { if (!near) { ridge(230, 180, 12, '#2a0808', '#ff5a14'); } else { ridge(256, 140, 22, '#120404'); for (var f = 0; f < 60; f++) oval(g, r() * w, 200 + r() * 50, 2, 2, '#ffb03a'); } }
    else if (th.id === 'cave') { var c = near ? '#0a3050' : '#14557e'; for (var s = 0; s < (near ? 22 : 34); s++) { var sx = r() * w, sw = 12 + r() * 30; poly(g, [sx - sw, 0, sx + sw, 0, sx, 40 + r() * (near ? 110 : 70)], c); poly(g, [sx - sw, h, sx + sw, h, sx + r() * 20, h - 40 - r() * (near ? 90 : 60)], c); poly(g, [sx - sw, 0, sx - sw * 0.5, 0, sx, 40], 'rgba(190,240,255,0.35)'); } }
    else { if (!near) ridge(236, 120, 8, '#141838', '#8a90b8'); }
  }, [1, 1]);
  return t;
}

// the castle's far wall: grey blocks, tall barred windows with the night outside, banners
function castleWall() {
  return canvasTex('castlewall', 256, 256, function (g) {
    var r = rng(5); R(g, 0, 0, 256, 256, '#33343e');
    for (var y = 0; y < 256; y += 26) for (var x = -50; x < 256; x += 50) R(g, x + (y / 26 % 2) * 25 + 2, y + 2, 46, 22, shade('#6e707c', r() * 0.2 - 0.14));
    function arch(cx, top, hw, bot, col) { g.fillStyle = col; g.beginPath(); g.moveTo(cx - hw, bot); g.lineTo(cx - hw, top + hw); g.arc(cx, top + hw, hw, Math.PI, 0); g.lineTo(cx + hw, bot); g.fill(); }
    arch(70, 38, 42, 180, '#9a9caa'); arch(70, 46, 34, 172, '#0d1642'); oval(g, 84, 80, 12, 12, '#f4f8ff'); for (var s = 0; s < 14; s++) R(g, 40 + r() * 60, 60 + r() * 100, 2, 2, '#fff');
    for (var b = 44; b <= 100; b += 14) R(g, b, 46, 4, 126, '#17161c'); R(g, 36, 100, 68, 4, '#17161c'); R(g, 36, 140, 68, 4, '#17161c'); R(g, 26, 180, 88, 10, '#9a9caa');
    R(g, 170, 30, 50, 6, '#e8b23a'); poly(g, [173, 36, 217, 36, 217, 160, 195, 138, 173, 160], '#8a1220'); poly(g, [195, 58, 205, 80, 195, 102, 185, 80], '#e8b23a');
    R(g, 0, 226, 256, 30, '#4a1810'); R(g, 0, 226, 256, 5, '#e8b23a'); grain(g, 256, 256, 2600, 0.1);
  });
}

function flame(p, x, y, z, s) {
  var f = group(p, x, y, z); add(f, new T.OctahedronGeometry(1), glow('#ff7a14'), 0, 0, 0, 0.17 * s, 0.34 * s, 0.17 * s); add(f, new T.OctahedronGeometry(1), glow('#ffe23a'), 0, -0.05 * s, 0.08 * s, 0.09 * s, 0.2 * s, 0.09 * s);
  add(f, BALL, new T.MeshBasicMaterial({color: '#ff9a3a', transparent: true, opacity: 0.16, depthWrite: false, blending: T.AdditiveBlending}), 0, 0, 0, 0.9 * s);
  f.userData.flame = Math.random() * 9; return f;
}
// one piece of scenery, standing with its base at zero
function buildProp(th, r) {
  var g = new T.Group(), k = th.prop;
  if (k === 'column') { var st = tmat(surfTex('stone')); add(g, CYL, st, 0, 3, 0, 0.5, 6, 0.5); add(g, BOX, st, 0, 0.25, 0, 1.4, 0.5, 1.4); add(g, BOX, st, 0, 6.1, 0, 1.4, 0.4, 1.4); add(g, BOX, '#3a2a22', 0, 2.7, 0.55, 0.18, 0.7, 0.18); flame(g, 0, 3.25, 0.62, 1.2); }
  else if (k === 'house') {
    var cols = [['#a8322a', '#f3e0b0'], ['#2f5c7a', '#e8c8a0'], ['#3f6a3a', '#f0d0c0']][r() * 3 | 0];
    var wall = lit(canvasTex('house' + cols[0], 128, 128, function (c) { R(c, 0, 0, 128, 128, cols[0]); for (var x = 0; x < 128; x += 12) R(c, x, 0, 2, 128, 'rgba(0,0,0,.28)'); R(c, 0, 0, 128, 6, cols[1]); R(c, 0, 62, 128, 5, cols[1]); [[14, 18], [84, 18], [14, 78]].forEach(function (p) { R(c, p[0] - 3, p[1] - 3, 36, 36, cols[1]); R(c, p[0], p[1], 30, 30, '#ffd86a'); R(c, p[0] + 14, p[1], 3, 30, cols[1]); R(c, p[0], p[1] + 14, 30, 3, cols[1]); }); R(c, 76, 76, 36, 52, '#4a2a18'); R(c, 82, 82, 24, 46, '#6a3c22'); grain(c, 128, 128, 700, 0.1); }), 0.25);
    add(g, BOX, wall, 0, 1.3, 0, 3.2, 2.6, 2.2);
    [-1, 1].forEach(function (d) { add(g, BOX, tmat(surfTex('snow')), d * 0.92, 3.28, 0, 2.5, 0.28, 2.7).rotation.z = -d * 0.72; add(g, BOX, '#4a2618', d * 0.9, 3.06, 0, 2.4, 0.16, 2.6).rotation.z = -d * 0.72; });
    flat(g, [-1.6, 2.6, 1.1, 1.6, 2.6, 1.1, 0, 3.95, 1.1], mat(cols[0]));
    add(g, BOX, '#5a4a52', 0.9, 3.7, -0.4, 0.4, 1, 0.4);
  } else if (k === 'pine') { var s = 0.8 + r() * 0.7; add(g, CYL, '#3a2416', 0, 0.5 * s, 0, 0.22 * s, s, 0.22 * s); for (var i = 0; i < 3; i++) { add(g, CONE, '#143a3a', 0, (1.5 + i * 0.95) * s, 0, (1.5 - i * 0.34) * s, 1.5 * s, (1.5 - i * 0.34) * s); add(g, CONE, '#eaf4ff', 0, (1.95 + i * 0.95) * s, 0, (0.72 - i * 0.16) * s, 0.65 * s, (0.72 - i * 0.16) * s); } }
  else if (k === 'crystal') { [['#6fe8ff', 0, 2.6, 0], ['#a8b8ff', 0.7, 1.6, -0.5], ['#d8fbff', -0.65, 1.3, 0.45], ['#7ff0ff', 0.25, 0.9, 0.2]].forEach(function (c) { var m = add(g, new T.OctahedronGeometry(1), new T.MeshLambertMaterial({color: c[0], flatShading: true, transparent: true, opacity: 0.85, emissive: '#0a4a6a'}), c[1], c[2] * 0.45, 0, 0.42, c[2] * 0.62, 0.42); m.rotation.z = c[3]; }); }
  else if (k === 'tree') {
    var bark = plain('bark', '#2c2030');
    tube(g, [[0, 0, 0, 0.55], [0.15, 1.6, 0, 0.34], [-0.2, 3.2, 0, 0.26], [0.1, 4.6, 0, 0.02]], 7, bark);
    [-1, 1].forEach(function (d) { tube(g, [[0, 2.1 + d * 0.4, 0, 0.18], [d * 1.1, 3.2 + d * 0.3, 0, 0.1], [d * 1.7, 3.0 + d * 0.5, 0, 0.004]], 6, bark); tube(g, [[d * 0.35, 0.3, 0, 0.22], [d * 1.2, 0, 0.3, 0.004]], 5, bark); ico(g, glow('#ffe23a'), d * 0.14, 1.9, 0.38, 0.07, 0.045, 0.03); });
    add(g, BOX, '#0c060c', 0, 1.4, 0.36, 0.34, 0.12, 0.05);
    if (r() < 0.7) { var col = r() < 0.5 ? '#4affc0' : '#d86aff'; add(g, CYL, '#d8d0e8', 1.1, 0.25, 0.4, 0.09, 0.5, 0.09); add(g, CONE, glow(col), 1.1, 0.62, 0.4, 0.38, 0.34, 0.38); add(g, BALL, glow(col, 0.14), 1.1, 0.6, 0.4, 0.9); }
  } else { var lm = lit(surfTex('lava'), 0.6); var hgt = 2.5 + r() * 2.5; loft(g, [[0, 1.2, 1], [hgt * 0.45, 0.7, 0.6, r() * 0.5 - 0.25], [hgt, 0.06, 0.06, r() - 0.5]], 6, lm); flame(g, 1.4, 0.4, 0.3, 1.6); }
  return g;
}

// the sky, the sliding strips and the land's own moving extras; all of it travels with the camera
function buildBackdrop(scene, th) {
  var g = new T.Group(); scene.add(g);
  scene.background = skyTex(th); scene.fog = new T.Fog(th.fog, 34, 90);
  var strips = [false, true].map(function (near) {
    var tex = stripTex(th, near).clone(); tex.needsUpdate = true; tex.wrapS = T.RepeatWrapping; tex.repeat.set(near ? 1.9 : 1.4, 1);
    var m = add(g, new T.PlaneGeometry(near ? 110 : 150, near ? 20 : 34), new T.MeshBasicMaterial({map: tex, transparent: true, depthWrite: false, fog: false}), 0, 0, near ? -42 : -55, 1);
    m.renderOrder = near ? -1 : -2; return m;
  });
  var aur = [];
  if (th.aurora) ['#3affb0', '#3ac8ff', '#b06aff'].forEach(function (col, i) {
    var geo = new T.PlaneGeometry(100, 9, 40, 1), colors = [], pos = geo.attributes.position, c = new T.Color(col);
    for (var v = 0; v < pos.count; v++) { var low = pos.getY(v) < 0 ? 1 : 0; colors.push(c.r * low, c.g * low, c.b * low); }
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    var m = add(g, geo, new T.MeshBasicMaterial({vertexColors: true, transparent: true, opacity: 0.42, depthWrite: false, fog: false, blending: T.AdditiveBlending, side: T.DoubleSide}), i * 9 - 9, 20 + i * 2.5, -58, 1);
    m.userData.base = Float32Array.from(pos.array); m.renderOrder = -2; aur.push(m);
  });
  // falling snow, drifting embers or fireflies
  var kind = th.id === 'fire' ? '#ffa03a' : th.id === 'forest' ? '#c8ff6a' : th.id === 'castle' ? '#ffd890' : '#ffffff';
  var n = th.id === 'castle' ? 40 : 240, pts = new Float32Array(n * 3);
  for (var i = 0; i < n; i++) { pts[i * 3] = Math.random() * 44 - 22; pts[i * 3 + 1] = Math.random() * 20 - 4; pts[i * 3 + 2] = Math.random() * 24 - 14; }
  var bg = new T.BufferGeometry(); bg.setAttribute('position', new T.BufferAttribute(pts, 3));
  var flakes = new T.Points(bg, new T.PointsMaterial({color: kind, size: 0.14, transparent: true, opacity: 0.9, fog: false})); flakes.frustumCulled = false; g.add(flakes);
  return {g: g, strips: strips, aur: aur, flakes: flakes, th: th};
}
function moveBackdrop(b, x, y, z, scroll, t, dt) {
  b.g.position.set(x, 0, z);
  b.strips.forEach(function (s, i) { s.position.y = y * (i ? 0.75 : 0.9) + (i ? -6 : -1); s.material.map.offset.x = scroll * (i ? 0.007 : 0.003); });
  b.aur.forEach(function (m, i) { var p = m.geometry.attributes.position, base = m.userData.base; for (var v = 0; v < p.count; v++) p.setY(v, base[v * 3 + 1] + Math.sin(base[v * 3] * 0.11 + t * 0.7 + i * 2) * 2.2); p.needsUpdate = true; });
  var f = b.flakes.geometry.attributes.position, up = b.th.id === 'fire' ? 1 : b.th.id === 'forest' || b.th.id === 'castle' ? 0 : -1;
  for (var k = 0; k < f.count; k++) {
    var fy = f.getY(k) + (up ? up * (1.2 + (k % 5) * 0.25) : Math.sin(t * 2 + k) * 0.5) * dt;
    if (fy < -4) fy += 20; if (fy > 16) fy -= 20;
    f.setY(k, fy); f.setX(k, f.getX(k) + Math.sin(t + k) * 0.35 * dt);
  }
  f.needsUpdate = true; b.flakes.position.y = y * 0.5;
}

// ---------- the quest's six levels ----------
function makeLevel(n) {
  var th = THEMES[n], r = rng(1234 + n * 97), L = {ground: [{x0: -8, x1: 18, y: 0}], ledges: [], foes: [], flakes: [], props: []};
  var x = 18, y = 0, length = 130 + n * 14;
  while (x < length) {
    var gap = n > 0 && r() < 0.6 ? 1.8 + r() * (0.5 + n * 0.12) : 0, w = 11 + r() * 7;
    var ny = Math.max(0, Math.min(3.6, y + [-1.2, 0, 0, 1.2][r() * 4 | 0]));
    x += gap; L.ground.push({x0: x, x1: x + w, y: ny}); y = ny;
    if (r() < 0.65) { var px = x + 2 + r() * (w - 7), pw = 3.4 + r() * 1.8; L.ledges.push({x0: px, x1: px + pw, y: y + 2.7}); for (var i = 0; i < 3; i++) L.flakes.push({x: px + 0.7 + i * (pw - 1.4) / 2, y: y + 3.6}); }
    else for (var j = 0; j < 4; j++) L.flakes.push({x: x + 2 + j * 1.3, y: y + 1 + Math.sin(j / 3 * Math.PI) * 1.6});
    var count = 1 + (w > 14 && n > 0 ? 1 : 0);
    for (var e = 0; e < count; e++) {
      var kind = th.foes[r() * th.foes.length | 0];
      if (x > 24) L.foes.push({kind: kind, x: x + w * (0.45 + e * 0.35), y: y, home: x + w * (0.45 + e * 0.35), x0: x + 1, x1: x + w - 1});
    }
    x += w;
  }
  x += 1.5; L.ground.push({x0: x, x1: x + (n === 5 ? 36 : 16), y: y});
  L.end = x + (n === 5 ? 20 : 9); L.endY = y; L.arena = x;
  return L;
}
