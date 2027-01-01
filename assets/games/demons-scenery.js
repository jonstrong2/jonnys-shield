// Painted floors, painted far distances, and the clutter that makes a place look lived in.

// ---------- brushes ----------
function halo(g, x, y, r, color) {
  var q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, color); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2);
}
function word(g, s, x, y, size, color) { g.font = '900 ' + size + 'px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(s, x, y); }
function star(g, x, y, r, color) { var p = []; for (var i = 0; i < 10; i++) { var a = i / 10 * TAU - TAU / 4, q = i % 2 ? r * 0.45 : r; p.push(x + Math.cos(a) * q, y + Math.sin(a) * q); } poly(g, p, color); }
function ringLine(g, x, y, r, w, color) { g.strokeStyle = color; g.lineWidth = w; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); }
function path(g, pts, w, color) { g.strokeStyle = color; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(pts[0], pts[1]); for (var i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.stroke(); }
function tiles(g, w, h, size, base, edge, vary) {
  for (var y = 0; y < h; y += size) for (var x = 0; x < w; x += size) { R(g, x, y, size, size, shade(base, rnd(-vary, vary))); R(g, x, y, size, 2, edge); R(g, x, y, 2, size, edge); }
}
function speckle(g, w, h, n, colors, lo, hi) { for (var i = 0; i < n; i++) oval(g, rnd(0, w), rnd(0, h), rnd(lo, hi), rnd(lo, hi), any(colors)); }

// ---------- floors: one painting covers the whole room, 960 wide by 704 deep ----------
var FW = 960, FH = 704;
var FLOORS = {
  'Rooftop': function (g) {
    tiles(g, FW, FH, 80, '#3a4260', '#262c44', 0.08); speckle(g, FW, FH, 500, ['#333a56', '#454e70'], 2, 6);
    [[170, 520, '#ff3f98'], [760, 190, '#46d6f5'], [640, 600, '#b54cff'], [260, 150, '#ffd23f']].forEach(function (p) { halo(g, p[0], p[1], 110, p[2] + '55'); oval(g, p[0], p[1], 60, 26, p[2] + '30'); });
    ringLine(g, 480, 352, 230, 16, '#e8ecff'); ringLine(g, 480, 352, 262, 5, '#ffd23f'); word(g, 'H', 480, 362, 260, '#e8ecff');
    for (var i = 0; i < 16; i++) { var a = i / 16 * TAU; oval(g, 480 + Math.cos(a) * 286, 352 + Math.sin(a) * 286, 7, 7, '#ff5a4a'); halo(g, 480 + Math.cos(a) * 286, 352 + Math.sin(a) * 286, 22, '#ff5a4a66'); }
    [[60, 60], [820, 560], [80, 590]].forEach(function (p) { R(g, p[0], p[1], 90, 70, '#555e80'); for (var k = 8; k < 70; k += 10) R(g, p[0] + 8, p[1] + k, 74, 4, '#232842'); });
    path(g, [0, 130, 150, 150, 200, 60, 420, 40], 9, '#14182c'); path(g, [960, 470, 820, 440, 800, 320, 900, 260], 9, '#14182c');
    for (var x = 0; x < FW; x += 44) { poly(g, [x, 0, x + 22, 0, x + 6, 26, x - 16, 26], '#ffd23f'); poly(g, [x, FH - 26, x + 22, FH - 26, x + 6, FH, x - 16, FH], '#ffd23f'); }
  },
  'Night Market': function (g) {
    R(g, 0, 0, FW, FH, '#33283e');
    for (var y = 0; y < FH; y += 34) for (var x = -40; x < FW; x += 52) { var ox = (y / 34 % 2) * 26; R(g, x + ox + 2, y + 2, 47, 29, shade('#5a4a68', rnd(-0.22, 0.12))); R(g, x + ox + 4, y + 3, 42, 4, 'rgba(255,255,255,.08)'); }
    R(g, 300, 0, 360, FH, 'rgba(20,12,30,.45)'); for (var d = 20; d < FH; d += 90) R(g, 472, d, 16, 50, '#ffd23f99');
    [[90, 130, '#ff7a45'], [870, 180, '#ffd23f'], [120, 520, '#ff3f98'], [850, 560, '#46d6f5'], [480, 90, '#ffb347']].forEach(function (p) { halo(g, p[0], p[1], 190, p[2] + '66'); });
    [[250, 250], [700, 480]].forEach(function (p) { oval(g, p[0], p[1], 38, 38, '#1c1626'); ringLine(g, p[0], p[1], 30, 4, '#6a5a78'); for (var k = -20; k <= 20; k += 10) R(g, p[0] - 24, p[1] + k, 48, 3, '#6a5a78'); });
    speckle(g, FW, FH, 260, ['#ffd23f', '#ff8fc7', '#46d6f5', '#e8e0f0'], 1, 4);
    word(g, '야시장', 150, 640, 60, '#ffd23faa'); word(g, '맛있다', 810, 60, 54, '#ff8fc7aa');
  },
  'Subway': function (g) {
    tiles(g, FW, FH, 64, '#737c90', '#4c5468', 0.07); speckle(g, FW, FH, 300, ['#646c80', '#8a92a6'], 1, 5);
    R(g, 0, 0, FW, 70, '#d8b020'); for (var x = 8; x < FW; x += 22) for (var y = 8; y < 68; y += 20) oval(g, x, y, 6, 6, '#f8d850'); R(g, 0, 70, FW, 8, '#1a1c28');
    for (var i = 0; i < 4; i++) { var cx = 130 + i * 235; poly(g, [cx, 110, cx + 45, 165, cx + 18, 165, cx + 18, 220, cx - 18, 220, cx - 18, 165, cx - 45, 165], '#e8ecf8cc'); word(g, (i + 1) + '-' + (i % 2 + 2), cx, 255, 40, '#1a1c28'); }
    R(g, 0, 330, FW, 46, '#12b5a8'); R(g, 0, 380, FW, 14, '#0e8a80');
    for (var s = 40; s < FW; s += 160) { oval(g, s, 353, 17, 17, '#fff'); oval(g, s, 353, 10, 10, '#e0303c'); word(g, '▶', s + 80, 355, 26, '#fff'); }
    word(g, '2호선  홍대입구', 480, 530, 66, '#dfe6f2cc'); halo(g, 480, 352, 400, 'rgba(220,255,250,.16)');
    for (var e = 0; e < FW; e += 46) { poly(g, [e, FH - 30, e + 23, FH - 30, e + 8, FH, e - 15, FH], '#d8b020'); }
  },
  'Neon Dojo': function (g) {
    R(g, 0, 0, FW, FH, '#4a2e20');
    for (var y = 0; y < FH; y += 176) for (var x = 0; x < FW; x += 192) {
      R(g, x + 6, y + 6, 180, 164, shade('#b59a58', rnd(-0.12, 0.06)));
      for (var k = 10; k < 166; k += 5) R(g, x + 10, y + k, 172, 2, 'rgba(90,66,24,.35)');
      R(g, x + 6, y + 6, 180, 12, '#3a2a50'); R(g, x + 6, y + 158, 180, 12, '#3a2a50');
    }
    oval(g, 480, 352, 190, 190, '#5a1c3ccc'); ringLine(g, 480, 352, 190, 12, '#ff3f98'); ringLine(g, 480, 352, 160, 4, '#ffd23f');
    for (var i = 0; i < 8; i++) { var a = i / 8 * TAU; oval(g, 480 + Math.cos(a) * 82, 352 + Math.sin(a) * 82, 62, 62, '#ff9fd0aa'); }
    oval(g, 480, 352, 68, 68, '#ffd23f'); word(g, '용기', 480, 356, 62, '#5a1c3c');
    speckle(g, FW, FH, 130, ['#ffc4e4', '#ff9fd0'], 3, 7);
  },
  'Backstage': function (g) {
    R(g, 0, 0, FW, FH, '#33132c'); speckle(g, FW, FH, 2200, ['#3d1a35', '#2a0f24'], 2, 4);
    R(g, 380, 0, 200, FH, '#a81e44'); R(g, 380, 0, 12, FH, '#ffc933'); R(g, 568, 0, 12, FH, '#ffc933');
    for (var y = 40; y < FH; y += 150) { star(g, 480, y, 52, '#ffc933'); star(g, 480, y, 30, '#fff0b8'); }
    for (var i = 0; i < 30; i++) { var x = rnd(0, 340) + (i % 2) * 610, yy = rnd(0, FH), a = rnd(0, 3); path(g, [x, yy, x + Math.cos(a) * 46, yy + Math.sin(a) * 46], 10, any(['#ffd23f', '#46d6f5', '#7bff6a', '#e8e8f0'])); }
    path(g, [40, 0, 90, 200, 40, 360, 160, 520, 130, 704], 10, '#120810'); path(g, [920, 0, 840, 170, 900, 400, 820, 704], 10, '#120810');
    [[190, 180], [770, 520]].forEach(function (p) { halo(g, p[0], p[1], 160, 'rgba(255,240,200,.28)'); word(g, '★ STAGE ➜', p[0], p[1], 40, '#ffc933cc'); });
  },
  'River Bridge': function (g) {
    R(g, 0, 0, FW, FH, '#2c3048'); speckle(g, FW, FH, 1800, ['#333854', '#25293e', '#3a3f5c'], 1, 4);
    R(g, 0, 60, FW, 14, '#ffd23f'); R(g, 0, 84, FW, 14, '#ffd23f'); R(g, 0, FH - 98, FW, 14, '#e8ecff');
    for (var x = 20; x < FW; x += 130) R(g, x, 360, 80, 16, '#e8ecff');
    for (var c = 140; c < 600; c += 56) R(g, 420, c, 120, 30, '#e8ecffcc');
    [[80, 200, '#ff8a3d'], [880, 200, '#ff8a3d'], [240, 560, '#ff3f98'], [720, 560, '#46d6f5']].forEach(function (p) { halo(g, p[0], p[1], 170, p[2] + '66'); });
    poly(g, [150, 240, 220, 290, 180, 290, 180, 340, 120, 340, 120, 290, 80, 290], '#e8ecffaa'); poly(g, [810, 480, 880, 430, 840, 430, 840, 390, 780, 390, 780, 430, 740, 430], '#e8ecffaa');
    word(g, '한강대교', 750, 220, 60, '#e8ecff99');
  },
  'Lantern Palace': function (g) {
    tiles(g, FW, FH, 96, '#6e5a4e', '#43342c', 0.14); speckle(g, FW, FH, 350, ['#5e4a40', '#826e60'], 2, 6);
    R(g, 400, 0, 160, FH, '#8a6a54'); for (var y = 0; y < FH; y += 60) { R(g, 410, y + 4, 140, 52, shade('#9a7a62', rnd(-0.08, 0.08))); }
    oval(g, 480, 352, 220, 220, '#5a2c30'); ringLine(g, 480, 352, 220, 14, '#ffc933'); ringLine(g, 480, 352, 186, 6, '#2f8a7a');
    for (var i = 0; i < 12; i++) { var a = i / 12 * TAU; g.save(); g.translate(480, 352); g.rotate(a); oval(g, 108, 0, 66, 26, '#e0586a'); oval(g, 100, 0, 38, 12, '#ffb0b8'); g.restore(); }
    oval(g, 480, 352, 64, 64, '#2f8a7a'); oval(g, 480, 320, 30, 30, '#e0303c'); oval(g, 480, 384, 30, 30, '#2a5ac0');
    [[90, 90], [870, 90], [90, 610], [870, 610]].forEach(function (p) { halo(g, p[0], p[1], 130, 'rgba(255,150,60,.45)'); });
    speckle(g, FW, FH, 90, ['#ff9a4a', '#ff6a8a'], 3, 7);
  },
  'Pixel Arcade': function (g) {
    R(g, 0, 0, FW, FH, '#140c34');
    for (var i = 0; i < 260; i++) {
      var x = rnd(0, FW), y = rnd(0, FH), col = any(NEON) + '99', k = i % 5;
      if (k === 0) star(g, x, y, rnd(8, 18), col); else if (k === 1) ringLine(g, x, y, rnd(7, 16), 4, col); else if (k === 2) path(g, [x, y, x + 14, y - 14, x + 28, y, x + 42, y - 14], 5, col);
      else if (k === 3) { poly(g, [x, y, x + 20, y + 30, x - 20, y + 30], col); } else { R(g, x, y, 12, 12, col); R(g, x + 12, y + 12, 12, 12, col); }
    }
    for (var l = 0; l <= FW; l += 120) R(g, l, 0, 3, FH, '#46d6f555'); for (var m = 0; m <= FH; m += 120) R(g, 0, m, FW, 3, '#ff3f9855');
    R(g, 330, 220, 300, 264, '#0a0620'); for (var a = 0; a < 3; a++) for (var b = 0; b < 3; b++) { var cx = 345 + a * 95, cy = 232 + b * 84; R(g, cx, cy, 80, 72, NEON[(a + b * 2) % 6] + 'cc'); word(g, ['▲', '▶', '▼', '◀', '★'][(a + b) % 5], cx + 40, cy + 38, 40, '#fff'); }
    word(g, 'DANCE!', 480, 540, 70, '#ffd23f');
  },
  'Star Park': function (g) {
    R(g, 0, 0, FW, FH, '#5a2c68');
    for (var i = 0; i < 24; i++) { var a = i / 24 * TAU, b = (i + 1) / 24 * TAU; poly(g, [480, 352, 480 + Math.cos(a) * 760, 352 + Math.sin(a) * 760, 480 + Math.cos(b) * 760, 352 + Math.sin(b) * 760], i % 2 ? '#7a3a80' : '#6a3274'); }
    for (var r = 100; r < 600; r += 60) ringLine(g, 480, 352, r, 3, 'rgba(30,8,40,.45)');
    ringLine(g, 480, 352, 200, 14, '#46d6f5'); oval(g, 480, 352, 186, 186, '#2a1650'); star(g, 480, 352, 170, '#ffd23f'); star(g, 480, 352, 110, '#ff8fc7'); star(g, 480, 352, 55, '#fff');
    for (var s = 0; s < 70; s++) star(g, rnd(0, FW), rnd(0, FH), rnd(5, 14), any(['#ffd23faa', '#46d6f5aa', '#ffffff88']));
    speckle(g, FW, FH, 200, NEON, 2, 4);
  },
  'Aquarium': function (g) {
    var q = g.createLinearGradient(0, 0, 0, FH); q.addColorStop(0, '#0e4a6a'); q.addColorStop(1, '#156a84'); R(g, 0, 0, FW, FH, q);
    for (var i = 0; i < 130; i++) { var x = rnd(0, FW), y = rnd(0, FH); path(g, [x, y, x + rnd(20, 50), y + rnd(-18, 18), x + rnd(60, 100), y + rnd(-10, 10)], rnd(2, 6), 'rgba(160,245,255,.2)'); }
    for (var a = 0; a < FW; a += 160) R(g, a, 0, 6, FH, '#08304866'); for (var b = 0; b < FH; b += 160) R(g, 0, b, FW, 6, '#08304866');
    [[150, 160], [800, 560], [760, 120], [200, 590]].forEach(function (p) { star(g, p[0], p[1], 30, '#ff7a5a'); oval(g, p[0], p[1], 7, 7, '#ffd0a8'); });
    g.save(); g.translate(480, 352); oval(g, 0, 0, 130, 70, '#0a3450aa'); poly(g, [110, 0, 200, -60, 180, 0, 200, 60], '#0a3450aa'); oval(g, -70, -14, 10, 10, '#bff4ff'); g.restore();
    speckle(g, FW, FH, 160, ['rgba(200,250,255,.35)'], 2, 7);
  },
  'Snow Festival': function (g) {
    R(g, 0, 0, FW, FH, '#8ea4d0'); speckle(g, FW, FH, 900, ['#9cb2dc', '#84a0cc', '#b0c4e8'], 4, 16);
    oval(g, 480, 352, 280, 210, '#6a9ac8'); oval(g, 480, 352, 260, 192, '#86bce4');
    for (var i = 0; i < 40; i++) { var a = rnd(0, TAU), r = rnd(0, 1), x = 480 + Math.cos(a) * 240 * r, y = 352 + Math.sin(a) * 180 * r; path(g, [x, y, x + rnd(-40, 40), y + rnd(-14, 14)], 2, 'rgba(255,255,255,.6)'); }
    for (var s = 0; s < 14; s++) { var sx = 40 + s * 24, sy = 660 - s * 26; oval(g, sx, sy, 11, 16, '#6a80ac'); oval(g, sx + 30, sy + 12, 11, 16, '#6a80ac'); }
    for (var f = 0; f < 40; f++) { var fx = rnd(0, FW), fy = rnd(0, FH); for (var k = 0; k < 3; k++) { var an = k * TAU / 6; path(g, [fx - Math.cos(an) * 12, fy - Math.sin(an) * 12, fx + Math.cos(an) * 12, fy + Math.sin(an) * 12], 2, '#eef6ff'); } }
    [[100, 110, '#ffb347'], [860, 140, '#ff9fd0'], [870, 590, '#9fe8ff']].forEach(function (p) { halo(g, p[0], p[1], 150, p[2] + '66'); });
  },
  'Grand Stage': function (g) {
    tiles(g, FW, FH, 64, '#1c1438', '#0a0620', 0.12);
    for (var x = 32; x < FW; x += 64) for (var y = 32; y < FH; y += 64) if (Math.random() < 0.3) { R(g, x - 6, y - 6, 12, 12, any(['#ff3f98', '#46d6f5', '#ffd23f'])); halo(g, x, y, 22, 'rgba(255,120,220,.25)'); }
    ringLine(g, 480, 352, 250, 10, '#ff3f98'); ringLine(g, 480, 352, 224, 4, '#46d6f5'); star(g, 480, 352, 190, '#3a2470'); star(g, 480, 352, 150, '#ffd23f55');
    for (var i = -4; i <= 4; i++) path(g, [480, 352, 480 + i * 170, 760], 3, 'rgba(70,214,245,.3)');
    word(g, 'KIDS POP', 480, 352, 84, '#ffffffcc');
  }
};
function floorArt(v) { return textured('floor2-' + v.name, FW, FH, FLOORS[v.name], {lit: true, color: '#585858'}); }

// ---------- far away: one long painting, sky at the top fading into the room's own sky ----------
function skyPaint(g, w, h, top, low, stars) {
  var q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, top); q.addColorStop(1, low); R(g, 0, 0, w, h, q);
  for (var i = 0; i < stars; i++) R(g, rnd(0, w), rnd(0, h * 0.6), 2, 2, any(['#ffffff', '#bfe9ff', '#ffe9b0']));
}
function hills(g, w, h, base, height, color) {
  var p = [0, h], x = 0; while (x <= w + 80) { p.push(x, h - base - rnd(0, height)); x += rnd(50, 130); } p.push(w, h); poly(g, p, color);
}
function skyline(g, w, h, base, lo, hi, wall, lights) {
  for (var x = 0; x < w;) { var bw = rnd(22, 60), bh = rnd(lo, hi); R(g, x, h - base - bh, bw, bh + base, wall); for (var y = h - base - bh + 5; y < h - base; y += 9) for (var wx = x + 4; wx < x + bw - 5; wx += 9) if (Math.random() < 0.4) R(g, wx, y, 4, 4, any(lights)); x += bw + rnd(2, 8); }
}
function roof(g, x, y, w, color) { poly(g, [x - w / 2 - 14, y, x - w / 2 + 8, y - 14, x - w / 4, y - 24, x + w / 4, y - 24, x + w / 2 - 8, y - 14, x + w / 2 + 14, y], color); }
var DISTANCE = {
  market: function (g, w, h) {
    skyPaint(g, w, h, '#1c0e2c', '#6a2a5a', 160); skyline(g, w, h, 60, 60, 160, '#241438', ['#ffd23f', '#ff9fd0', '#9fe8ff']); skyline(g, w, h, 10, 40, 90, '#3a2048', ['#ffd98a']);
    ['떡볶이', '라면', '분식', '치킨', '커피', '노래방', '만화', '꽃'].forEach(function (s, i) { var x = 120 + i * 255 + rnd(-40, 40), c = NEON[i % 6]; R(g, x - 50, h - 100, 100, 36, '#12081f'); word(g, s, x, h - 81, 26, c); halo(g, x, h - 81, 80, c + '44'); });
  },
  garden: function (g, w, h) {
    skyPaint(g, w, h, '#1a0f3c', '#6a3a8a', 220); oval(g, w * 0.62, 70, 48, 48, '#fff0d8'); halo(g, w * 0.62, 70, 130, 'rgba(255,240,216,.4)');
    hills(g, w, h, 90, 80, '#3a2a6a'); hills(g, w, h, 50, 60, '#2a2458'); hills(g, w, h, 16, 40, '#1c3450');
    for (var i = 0; i < 90; i++) { var x = rnd(0, w), th = rnd(60, 150); R(g, x, h - th, 5, th, '#16403a'); for (var k = 0; k < 5; k++) oval(g, x + rnd(-14, 14), h - th + k * 16, 14, 5, '#1e5a48'); }
    for (var t = 0; t < 60; t++) oval(g, rnd(0, w), h - rnd(4, 40), rnd(14, 30), rnd(10, 22), any(['#c86a9a', '#ff9fd0', '#8a4a80']));
  },
  palace: function (g, w, h) {
    skyPaint(g, w, h, '#14123c', '#5a3a6a', 260); oval(g, w * 0.4, 60, 36, 36, '#ffeab0'); halo(g, w * 0.4, 60, 110, 'rgba(255,234,176,.4)');
    hills(g, w, h, 80, 90, '#2c2658'); hills(g, w, h, 40, 50, '#221e48');
    for (var x = 80; x < w; x += rnd(150, 260)) { var bw = rnd(100, 190), y = h - rnd(45, 75); R(g, x - bw / 2, y, bw, h - y, '#7a2830'); for (var wx = x - bw / 2 + 12; wx < x + bw / 2 - 16; wx += 24) R(g, wx, y + 10, 12, 30, '#ffd98a'); roof(g, x, y, bw, '#141e30'); R(g, x - bw / 2, y - 2, bw, 5, '#2f8a7a'); }
    for (var i = 0; i < 160; i++) { var lx = rnd(0, w), ly = rnd(20, h - 60), c = any(['#ffb347', '#ff6a3d', '#ffd23f']); halo(g, lx, ly, 12, c + '66'); R(g, lx - 3, ly - 4, 6, 8, c); }
  },
  fair: function (g, w, h) {
    skyPaint(g, w, h, '#1a0f48', '#7a2a80', 240); skyline(g, w, h, 40, 20, 80, '#2a1656', ['#ffd23f', '#9fe8ff']);
    for (var f = 0; f < 9; f++) { var x = rnd(60, w - 60), y = rnd(30, 120), c = any(NEON); for (var i = 0; i < 18; i++) { var a = i / 18 * TAU; path(g, [x + Math.cos(a) * 10, y + Math.sin(a) * 10, x + Math.cos(a) * 44, y + Math.sin(a) * 44], 2, c); oval(g, x + Math.cos(a) * 48, y + Math.sin(a) * 48, 3, 3, c); } halo(g, x, y, 60, c + '44'); }
    for (var t = 30; t < w; t += rnd(110, 180)) { var c2 = any(NEON); poly(g, [t - 55, h - 34, t, h - 96, t + 55, h - 34], c2); for (var s = -40; s < 40; s += 22) poly(g, [t, h - 96, t + s, h - 34, t + s + 11, h - 34], '#fff4e0'); R(g, t - 45, h - 34, 90, 34, '#4a1c5a'); R(g, t - 12, h - 26, 24, 26, '#ffd98a'); star(g, t, h - 106, 9, '#ffd23f'); }
  },
  deep: function (g, w, h) {
    skyPaint(g, w, h, '#06304c', '#0a5470', 0);
    for (var i = 0; i < 14; i++) { var x = rnd(0, w); poly(g, [x, 0, x + rnd(20, 60), 0, x + rnd(60, 180), h, x + rnd(0, 40), h], 'rgba(170,240,255,.07)'); }
    hills(g, w, h, 40, 100, '#07344e'); hills(g, w, h, 10, 55, '#052438');
    for (var k = 0; k < 200; k++) { var kx = rnd(0, w), kh = rnd(30, 120); path(g, [kx, h, kx + rnd(-16, 16), h - kh / 2, kx + rnd(-20, 20), h - kh], rnd(4, 8), any(['#0f6a52', '#14805a', '#0a5448'])); }
    for (var c = 0; c < 90; c++) oval(g, rnd(0, w), h - rnd(0, 34), rnd(8, 24), rnd(6, 18), any(['#a8486a', '#b06a3a', '#7a4aa8']));
    for (var f = 0; f < 160; f++) { var fx = rnd(0, w), fy = rnd(20, h - 70), col = any(['#9fe8ff88', '#ffd23f88', '#ff9fd088']); oval(g, fx, fy, 8, 4, col); poly(g, [fx - 6, fy, fx - 14, fy - 5, fx - 14, fy + 5], col); }
  },
  aurora: function (g, w, h) {
    skyPaint(g, w, h, '#101a48', '#3a4a8a', 300);
    ['rgba(90,255,190,', 'rgba(120,180,255,', 'rgba(200,120,255,'].forEach(function (c, n) { for (var x = 0; x < w; x += 6) { var y = 30 + n * 22 + Math.sin(x / 120 + n * 2) * 26; var q = g.createLinearGradient(0, y, 0, y + 70); q.addColorStop(0, c + '0.32)'); q.addColorStop(1, c + '0)'); g.fillStyle = q; g.fillRect(x, y, 6, 70); } });
    for (var i = 0; i < 12; i++) { var mx = i * 190 + rnd(-60, 60), mh = rnd(90, 170); poly(g, [mx - 150, h, mx, h - mh, mx + 150, h], '#4a5a94'); poly(g, [mx - 42, h - mh + 48, mx, h - mh, mx + 42, h - mh + 48, mx + 14, h - mh + 36, mx - 10, h - mh + 52], '#e8f0ff'); }
    hills(g, w, h, 14, 30, '#8a9cc8');
    for (var v = 40; v < w; v += rnd(60, 120)) { var y2 = h - rnd(20, 40); R(g, v - 18, y2, 36, h - y2, '#5a3a48'); poly(g, [v - 26, y2, v, y2 - 22, v + 26, y2], '#f0f6ff'); R(g, v - 9, y2 + 8, 8, 9, '#ffd98a'); R(g, v + 3, y2 + 8, 8, 9, '#ffd98a'); halo(g, v, y2 + 12, 30, 'rgba(255,200,120,.35)'); }
  }
};
function distance(bag, key, z) {
  var m = textured('far-' + key, 2048, 256, DISTANCE[key], {fog: false});
  bag.add(m, G.plane, '#ffffff', 0, 8, z, 150, 22, 1);
}
// the ground outside the room
function ground(bag, key, paint, y, z, w, d) {
  var m = textured('ground-' + key, 256, 256, paint, {});
  m.map.wrapS = m.map.wrapT = T.RepeatWrapping;
  bag.add(m, G.plane, '#ffffff', 0, y, z, w, d, 1, {rx: -Math.PI / 2, uv: [w / 14, d / 14]});
}
function groundPaint(base, colors, n) { return function (g, w, h) { R(g, 0, 0, w, h, base); speckle(g, w, h, n || 400, colors, 2, 9); grain(g, w, h, 1500, 0.06); }; }

// ---------- clutter ----------
function crateStack(bag, x, y, z) {
  var c = any(['#3c3460', '#2a3a58', '#4a2a40']);
  bag.add('lit', G.box, c, x, y + 0.5, z, 1.4, 1, 1.1); bag.add('lit', G.box, shade(c, 0.15), x + 0.15, y + 1.35, z, 1, 0.7, 0.9);
  [-0.6, 0.6].forEach(function (d) { bag.add('glow', G.box, '#aab4d0', x + d, y + 0.5, z + 0.57, 0.1, 0.9, 0.04); });
}
function bench(bag, x, z, color) {
  bag.add('lit', G.box, color, x, 0.55, z, 0.8, 0.18, 2.6); bag.add('lit', G.box, color, x + (x > 0 ? 0.4 : -0.4), 1.05, z, 0.14, 0.8, 2.6);
  [-1.1, 1.1].forEach(function (d) { bag.add('lit', G.box, '#2a2e40', x, 0.25, z + d, 0.6, 0.5, 0.14); });
}
function vending(bag, x, z, color) {
  bag.add('lit', G.box, color, x, 1.5, z, 1.3, 3, 1.6); var f = x > 0 ? -0.66 : 0.66;
  bag.add('glow', G.box, '#dff4ff', x + f, 1.9, z, 0.04, 1.8, 1.3);
  for (var r = 0; r < 4; r++) for (var k = 0; k < 4; k++) bag.add('glow', G.box, any(NEON), x + f * 1.06, 1.25 + r * 0.42, z - 0.48 + k * 0.32, 0.03, 0.26, 0.16);
}
function crowdOf(bag, n, x0, x1, z0, z1, y, holds) {
  for (var i = 0; i < n; i++) person(bag, rnd(x0, x1), y, rnd(z0, z1), 1.15, rnd(0, 6.3), Math.random() < 0.35 ? holds : null, 0.15);
}
function bamboo(bag, x, z) {
  for (var i = 0; i < 7; i++) { var bx = x + rnd(-1.6, 1.6), bz = z + rnd(-1.2, 1.2), h = rnd(4, 7.5); bag.add('lit', G.cyl, '#3a8a5a', bx, h / 2 - 0.5, bz, 0.13, h, 0.13); for (var k = 1.6; k < h; k += 1.5) { bag.add('lit', G.cyl, '#9ac86a', bx, k - 0.5, bz, 0.16, 0.1, 0.16); bag.add('lit', G.gem, '#4aaa68', bx + rnd(-0.5, 0.5), k, bz + 0.2, 0.55, 0.14, 0.2, {rz: rnd(-0.6, 0.6)}); } }
}
function rocks(bag, n, x0, x1, z0, z1, y, color) { for (var i = 0; i < n; i++) bag.add('lit', G.head, shade(color, rnd(-0.2, 0.2)), rnd(x0, x1), y, rnd(z0, z1), rnd(0.5, 1.7), rnd(0.4, 1.3), rnd(0.5, 1.5), {ry: rnd(0, 3)}); }

// what gets added to each room on top of what it already had
var DRESSING = {
  'Rooftop': function (bag) {
    ground(bag, 'street', groundPaint('#0c0e1c', ['#ffd98a', '#ff5a4a', '#151a30'], 160), -40, -30, 220, 160);
    [-1, 1].forEach(function (d) { crateStack(bag, d * 13.4, -0.05, 3); vending(bag, d * 13.6, -1.5, d > 0 ? '#b8303c' : '#2a5ac0'); crowdOf(bag, 3, d * 12.8, d * 14.2, 4.5, 7.5, 0, 'phone'); });
  },
  'Night Market': function (bag, room) {
    distance(bag, 'market', -44);
    [[-22, -19], [-13, -20], [-4.5, -19], [4.5, -20], [13, -19], [22, -20]].forEach(function (s, i) {
      var col = NEON[(i + 3) % 6];
      bag.add('lit', G.box, '#6a4a38', s[0], 0.5, s[1], 5, 1.4, 2); for (var k = 0; k < 7; k++) bag.add('lit', G.box, k % 2 ? '#fff0e0' : col, s[0] - 2.4 + k * 0.8, 3.6, s[1] + 0.4, 0.8, 0.2, 2.4, {rx: 0.35});
      for (var f = 0; f < 9; f++) bag.add('glow', G.ball, any(['#ff7a45', '#ffd23f', '#e0303c', '#7bdc4a']), s[0] - 2 + f * 0.5, 1.45, s[1] + 0.6, 0.26);
    });
    crowdOf(bag, 46, -24, 24, -17, -11, -0.2, 'phone');
    [-1, 1].forEach(function (d) { crowdOf(bag, 10, d * 13.2, d * 16, -7, 8, -0.2, 'phone'); crateStack(bag, d * 13.4, -0.1, -7.5); vending(bag, d * 15.5, 8, '#b8303c'); });
  },
  'Subway': function (bag) {
    [-1, 1].forEach(function (d) {
      bench(bag, d * 14.2, -5, '#c8864a'); bench(bag, d * 14.2, 4, '#c8864a'); vending(bag, d * 16, 0.5, d > 0 ? '#12b5a8' : '#ff3f98');
      crowdOf(bag, 9, d * 13, d * 17, -7, 8, -0.1, 'phone');
      for (var z = -6; z <= 6; z += 6) { bag.add('lit', G.cyl, '#c9d2e4', d * 17.5, 3, z, 0.4, 7, 0.4); bag.add('glow', G.box, '#12b5a8', d * 17.5, 3.2, z, 0.9, 0.35, 0.9); }
    });
    var ads = [['신곡 발매!', '#ff3f98'], ['치킨', '#ffd23f'], ['KIDS POP', '#46d6f5'], ['콘서트 투어', '#b54cff'], ['바나나우유', '#7bff6a']];
    ads.forEach(function (a, i) { var x = -24 + i * 12; bag.add(signMat(a[0], a[1]), G.plane, '#ffffff', x, 1.5, -18.7, 7, 2.6, 1); });
    for (var x = -36; x <= 36; x += 9) bag.add('glow', G.box, '#eaffff', x, 6.4, -18.5, 5, 0.25, 0.2);
  },
  'Neon Dojo': function (bag) {
    distance(bag, 'garden', -46);
    ground(bag, 'moss', groundPaint('#1c3a34', ['#24504a', '#16302c', '#3a6a58', '#c86a9a']), -0.28, -24, 110, 44);
    [[-16, -10], [-22, -24], [24, -20], [18, -8], [-29, -2], [30, -6], [-34, -18], [34, -26]].forEach(function (p) { bamboo(bag, p[0], p[1]); });
    rocks(bag, 40, -34, -13, -30, -4, -0.2, '#6a7290'); rocks(bag, 40, 13, 34, -30, -4, -0.2, '#6a7290');
    for (var i = 0; i < 9; i++) bag.add('lit', G.cyl, '#8a92a8', -1 + Math.sin(i) * 0.8, -0.2, -10.5 - i * 1.9, 0.9, 0.12, 0.7);
    [[-8, -15], [2, -18], [13, -22], [-17, -20]].forEach(function (p) { bag.add('lit', G.box, '#8a92a0', p[0], 0.4, p[1], 0.5, 1.4, 0.5); bag.add('glow', G.box, '#ffd9a0', p[0], 1.4, p[1], 0.8, 0.7, 0.8); bag.add('lit', G.cone, '#6a7280', p[0], 2.1, p[1], 0.9, 0.6, 0.9); });
    [-1, 1].forEach(function (d) { crowdOf(bag, 4, d * 13, d * 15, -2, 7, -0.2, 'stick'); });
  },
  'Backstage': function (bag) {
    ground(bag, 'concrete', groundPaint('#1a1224', ['#221830', '#140e1c', '#2c2040']), -0.15, 0, 60, 44);
    [-1, 1].forEach(function (d) {
      for (var z = -7; z <= 8; z += 3.2) crateStack(bag, d * (14.5 + Math.abs(z % 2)), -0.1, z);
      crowdOf(bag, 5, d * 16.5, d * 19, -6, 7, -0.1, 'phone');
      // lighting rig across the back wall
      bag.add('lit', G.cyl, '#8a92b0', d * 6.5, 5.6, -HALF_D - 0.6, 0.09, 10, 0.09, {rz: Math.PI / 2});
      for (var i = 1; i < 6; i++) { bag.add('lit', G.cyl, '#2a2840', d * i * 2, 5.25, -HALF_D - 0.5, 0.28, 0.5, 0.28); bag.add('glow', G.ball, NEON[i % 6], d * i * 2, 4.98, -HALF_D - 0.45, 0.24, 0.14, 0.24); }
    });
    [[-9.6, 1.6, '#ff3f98', '월드 투어'], [9.6, 1.6, '#46d6f5', 'KIDS POP'], [-3.9, 3.2, '#ffd23f', '★ 파이팅'], [3.9, 1.7, '#7bff6a', '리허설']].forEach(function (p) { bag.add(signMat(p[3], p[2]), G.plane, '#ffffff', p[0], p[1], -HALF_D - 0.85, 3.2, 1.2, 1); });
  },
  'River Bridge': function (bag) {
    [-1, 1].forEach(function (d) {
      for (var z = -6; z <= 6; z += 6) { bag.add('lit', G.cyl, '#8a92b8', d * 13.2, 2.4, z, 0.14, 5, 0.14); bag.add('glow', G.ball, '#ffd9a0', d * 13.2, 5, z, 0.45); bag.add('lit', G.box, '#2c3054', d * 13.2, -0.2, z, 1.4, 0.4, 1.4); }
    });
    for (var i = 0; i < 30; i++) { var x = rnd(-50, 50), z = rnd(-55, -14); bag.add('lit', G.box, any(['#dfe6f2', '#ff8fc7', '#ffd23f']), x, -15.2, z, rnd(1.4, 3), 0.5, 0.9); bag.add('glow', G.box, '#fff2b8', x, -14.7, z, 0.5, 0.5, 0.5); }
  },
  'Lantern Palace': function (bag) {
    distance(bag, 'palace', -46);
    ground(bag, 'court', function (g, w, h) { tiles(g, w, h, 64, '#5a4a46', '#372c2a', 0.14); grain(g, w, h, 1500, 0.06); }, -0.28, -24, 110, 44);
    [-1, 1].forEach(function (d) {
      for (var x = 5; x < 36; x += 4) { bag.add('lit', G.box, '#c9b8a0', d * x, 0.9, -34, 4, 2.4, 1); bag.add('lit', G.box, '#1e2c40', d * x, 2.4, -34, 4.4, 0.6, 1.8); }
      crowdOf(bag, 14, d * 6, d * 24, -21, -11, -0.3, 'stick');
      [-18, -12].forEach(function (z) { bag.add('lit', G.cyl, '#5a3a28', d * 8, 1, z, 0.14, 2.8, 0.14); bag.add('glow', G.ball, '#ffb347', d * 8, 2.8, z, 0.55, 0.7, 0.55); });
    });
  },
  'Pixel Arcade': function (bag) {
    ground(bag, 'dark', groundPaint('#100a26', ['#1a1240', '#ff3f98', '#46d6f5'], 90), -0.15, 0, 60, 44);
    [-1, 1].forEach(function (d) {
      for (var z = -6; z <= 8; z += 2.4) { var col = any(NEON); bag.add('lit', G.box, col, d * 15, 1.3, z, 1.2, 2.6, 1.6); bag.add('glow', G.box, any(NEON), d * 14.38, 1.8, z, 0.05, 1, 1.1); bag.add('glow', G.box, '#ffffff', d * 15, 2.75, z, 1.2, 0.25, 1.6); }
      crowdOf(bag, 8, d * 16.4, d * 19, -6, 7, -0.1, 'phone');
      // more cabinets and prizes against the back wall
      [3.1, 9.8].forEach(function (x) { bag.add('lit', G.box, any(NEON), d * x, 1.1, -HALF_D - 0.3, 1.5, 2.2, 0.9); bag.add('glow', G.box, '#0a0620', d * x, 1.5, -HALF_D + 0.18, 1.2, 0.9, 0.04); for (var k = 0; k < 5; k++) bag.add('glow', G.box, any(NEON), d * x + rnd(-0.45, 0.45), 1.5 + rnd(-0.3, 0.3), -HALF_D + 0.22, 0.18, 0.18, 0.03, {move: [0.2, 0.15, 0, k]}); });
      bag.add('glow', G.box, d > 0 ? '#ff3f98' : '#46d6f5', d * 7, 5.05, -HALF_D - 0.8, 9, 0.18, 0.1);
    });
  },
  'Star Park': function (bag) {
    distance(bag, 'fair', -60);
    ground(bag, 'grass', groundPaint('#20385a', ['#2a4a6a', '#183050', '#3a6a7a', '#ffd23f']), -0.38, -30, 140, 60);
    [[-28, -20, '#ff3f98'], [-6, -30, '#46d6f5'], [7, -26, '#ffd23f'], [29, -30, '#7bff6a']].forEach(function (p) { bag.add('lit', G.cyl, '#fff0e0', p[0], 0.9, p[1], 3, 2.6, 3); bag.add('lit', G.cone, p[2], p[0], 3.4, p[1], 3.6, 2.6, 3.6); bag.add('glow', G.box, '#ffd98a', p[0], 0.7, p[1] + 3, 1.3, 1.8, 0.1); });
    crowdOf(bag, 44, -24, 24, -22, -11, -0.35, 'stick');
    [-1, 1].forEach(function (d) { crowdOf(bag, 8, d * 13, d * 18, -8, 8, -0.35, 'stick'); bench(bag, d * 14.5, -3, '#b54cff'); });
  },
  'Aquarium': function (bag) {
    distance(bag, 'deep', -48);
    ground(bag, 'sand', groundPaint('#8a7a5a', ['#a08c64', '#6a5c44', '#c0a878']), -3.35, -24, 120, 60);
    rocks(bag, 70, -36, 36, -40, -11, -2.8, '#3a5a70'); rocks(bag, 14, -17, -13, -8, 8, -2, '#3a5a70'); rocks(bag, 14, 13, 17, -8, 8, -2, '#3a5a70');
    [-1, 1].forEach(function (d) { for (var i = 0; i < 14; i++) { var z = rnd(-9, 9), x = d * rnd(13, 19), h = rnd(2, 5); bag.add('lit', G.cone, any(['#2fae6a', '#1f8a5a', '#c86aff', '#ff6a8a']), x, -3 + h / 2, z, 0.35, h, 0.35, {move: [0.4, 0, 0, i]}); } });
  },
  'Snow Festival': function (bag) {
    distance(bag, 'aurora', -46);
    ground(bag, 'drift', groundPaint('#8296c0', ['#94a8d0', '#6e82ac', '#b8c8e8']), -0.38, -24, 120, 44);
    [[-24, -16], [-11, -24], [12, -22], [26, -14]].forEach(function (p) { bag.add('lit', G.box, '#8a5a48', p[0], 1, p[1], 5, 2.8, 4); bag.add('lit', G.cone, '#f0f6ff', p[0], 3.6, p[1], 4.2, 2.4, 3.6); [-1.3, 1.3].forEach(function (d) { bag.add('glow', G.box, '#ffd98a', p[0] + d, 1.1, p[1] + 2.05, 1, 1, 0.08); }); });
    for (var row = 0; row < 2; row++) for (var x = -20; x <= 20; x += 1.6) bag.add('glow', G.gem, NEON[(x * 5 | 0) % 6 < 0 ? 0 : (x * 5 | 0) % 6], x, 4.4 - row - Math.cos(x / 5) * 0.6, -11 - row * 5, 0.2, 0.26, 0.2);
    crowdOf(bag, 22, -18, 18, -15, -11, -0.3, 'stick');
    [-1, 1].forEach(function (d) { crowdOf(bag, 5, d * 13, d * 16, -6, 7, -0.3, 'stick'); });
  },
  'Grand Stage': function () {}
};
