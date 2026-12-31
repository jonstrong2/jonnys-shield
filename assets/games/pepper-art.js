// Every texture is painted here when the game starts, so nothing looks flat.
var T = THREE;
function seeded(n) { return function () { n = (n * 16807) % 2147483647; return n / 2147483647; }; }
function canvas(w, h, paint) { var cv = document.createElement('canvas'); cv.width = w; cv.height = h; paint(cv.getContext('2d'), w, h, seeded(w + h * 7 + 3)); return cv; }
var texCache = {};
function texture(key, w, h, paint) {
  if (texCache[key]) return texCache[key];
  var t = new T.CanvasTexture(canvas(w, h, paint)); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4;
  return texCache[key] = t;
}
function dots(g, r, w, h, colors, n, min, max) {
  for (var i = 0; i < n; i++) { g.fillStyle = colors[i % colors.length]; g.beginPath(); g.arc(r() * w, r() * h, min + r() * (max - min), 0, 6.283); g.fill(); }
}
var PAINT = {
  dirt: function (base, a, b) { return function (g, w, h, r) { g.fillStyle = base; g.fillRect(0, 0, w, h); dots(g, r, w, h, [a, b], 160, 2, 7); dots(g, r, w, h, ['#c9b29b88'], 14, 5, 11); }; },
  grass: function (base, a, b, flower) { return function (g, w, h, r) {
    g.fillStyle = base; g.fillRect(0, 0, w, h); g.lineWidth = 3; g.lineCap = 'round';
    for (var i = 0; i < 420; i++) { var x = r() * w, y = r() * h; g.strokeStyle = i % 2 ? a : b; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + r() * 6 - 3, y - 7, x + r() * 10 - 5, y - 13); g.stroke(); }
    if (flower) for (i = 0; i < 14; i++) { x = r() * w; y = r() * h; g.fillStyle = flower; for (var k = 0; k < 5; k++) { g.beginPath(); g.arc(x + Math.cos(k * 1.257) * 4, y + Math.sin(k * 1.257) * 4, 3, 0, 6.283); g.fill(); } g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(x, y, 3, 0, 6.283); g.fill(); }
  }; },
  wood: function (base, line) { return function (g, w, h, r) {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (var p = 0; p < 4; p++) { var y = p * h / 4; g.strokeStyle = line; g.lineWidth = 4; g.strokeRect(-4, y, w + 8, h / 4); g.lineWidth = 1.5; for (var i = 0; i < 6; i++) { var yy = y + 8 + r() * (h / 4 - 16); g.beginPath(); g.moveTo(0, yy); g.bezierCurveTo(w * 0.3, yy + 6 - r() * 12, w * 0.6, yy + 6 - r() * 12, w, yy); g.stroke(); } g.fillStyle = line; g.beginPath(); g.arc(10, y + h / 8, 3, 0, 6.283); g.arc(w - 10, y + h / 8, 3, 0, 6.283); g.fill(); }
  }; },
  brick: function (base, mortar, alt) { return function (g, w, h, r) {
    g.fillStyle = mortar; g.fillRect(0, 0, w, h);
    for (var row = 0; row < 8; row++) for (var i = -1; i < 5; i++) { g.fillStyle = r() > 0.7 ? alt : base; g.fillRect(i * w / 4 + (row % 2) * w / 8 + 3, row * h / 8 + 3, w / 4 - 6, h / 8 - 6); g.fillStyle = '#ffffff22'; g.fillRect(i * w / 4 + (row % 2) * w / 8 + 3, row * h / 8 + 3, w / 4 - 6, 5); }
  }; },
  stripes: function (a, b) { return function (g, w, h) { g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = b; for (var x = -h; x < w + h; x += 64) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 32, h); g.lineTo(x + 32 + h, 0); g.lineTo(x + h, 0); g.fill(); } }; },
  speckle: function (base, a, b) { return function (g, w, h, r) { g.fillStyle = base; g.fillRect(0, 0, w, h); dots(g, r, w, h, [a, b], 500, 0.8, 3); dots(g, r, w, h, ['#ffffff'], 20, 2, 4); }; },
  rock: function (base, line, light) { return function (g, w, h, r) {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (var i = 0; i < 26; i++) { var x = r() * w, y = r() * h, s = 18 + r() * 28; g.fillStyle = i % 3 ? base : light; g.strokeStyle = line; g.lineWidth = 4; g.beginPath(); for (var k = 0; k < 7; k++) { var q = s * (0.7 + r() * 0.5); g[k ? 'lineTo' : 'moveTo'](x + Math.cos(k * 0.9) * q, y + Math.sin(k * 0.9) * q * 0.7); } g.closePath(); g.fill(); g.stroke(); }
  }; },
  dress: function (g, w, h) { g.fillStyle = '#e8232f'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; for (var y = 0; y < 5; y++) for (var x = 0; x < 9; x++) { g.beginPath(); g.arc(x * 32 + (y % 2) * 16, y * 30 + 14, 5, 0, 6.283); g.fill(); } g.fillStyle = '#b5121f'; g.fillRect(0, h - 16, w, 16); }
};

// One painted strip of scenery that repeats across the distance.
function strip(key, theme, near) {
  var tx = texture(key, 1024, 256, function (g, w, h, r) {
    var i, x, y, kind = near ? theme.near : theme.far;
    function round(x, y, s, color) { g.fillStyle = color; g.beginPath(); g.arc(x, y, s, 0, 6.283); g.fill(); }
    function wrap(fn, x) { fn(x); fn(x - w); fn(x + w); }
    if (kind === 'hills' || kind === 'snowhills' || kind === 'dunes') {
      for (i = 0; i < 7; i++) wrap(function (x) {
        var s = 110 + (i * 37) % 80, top = near ? 150 : 90;
        var gr = g.createLinearGradient(0, top, 0, h); gr.addColorStop(0, theme.hill[0]); gr.addColorStop(1, theme.hill[1]); g.fillStyle = gr;
        g.beginPath(); g.ellipse(x, h + 20, s * 1.3, h + 20 - top - (i * 29) % 50, 0, 0, 6.283); g.fill();
        if (kind === 'hills') for (var k = 0; k < 14; k++) round(x - s + r() * s * 2, h - r() * 80, 3, theme.hill[2]);
      }, i * w / 7 + 40);
    } else if (kind === 'trees' || kind === 'pines' || kind === 'apples') {
      for (i = 0; i < 9; i++) wrap(function (x) {
        var tall = 60 + (i * 53) % 80;
        g.fillStyle = '#7a4a26'; g.fillRect(x - 9, h - tall, 18, tall);
        if (kind === 'pines') for (var k = 0; k < 4; k++) { g.fillStyle = k % 2 ? theme.leaf[0] : theme.leaf[1]; g.beginPath(); g.moveTo(x - 56 + k * 9, h - tall + 50 - k * 30); g.lineTo(x, h - tall - 40 - k * 30); g.lineTo(x + 56 - k * 9, h - tall + 50 - k * 30); g.fill(); }
        else { [[0, -20, 46], [-34, 6, 32], [34, 6, 32], [-16, -46, 30], [20, -44, 30]].forEach(function (p, n) { round(x + p[0], h - tall + p[1], p[2], theme.leaf[n % 2]); });
          for (k = 0; k < 16; k++) round(x - 50 + r() * 100, h - tall - 60 + r() * 80, 2.5, theme.leaf[2]);
          if (kind === 'apples') for (k = 0; k < 7; k++) round(x - 36 + r() * 72, h - tall - 40 + r() * 60, 6, '#e8232f'); }
      }, i * w / 9 + 30);
    } else if (kind === 'palms') {
      for (i = 0; i < 6; i++) wrap(function (x) {
        var tall = 110 + (i * 41) % 70, lean = (i % 2 ? 1 : -1) * 22;
        g.strokeStyle = '#a8703a'; g.lineWidth = 16; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, h); g.quadraticCurveTo(x, h - tall / 2, x + lean, h - tall); g.stroke();
        for (var k = 0; k < 6; k++) { var an = k * 1.047 + 0.3; g.fillStyle = theme.leaf[k % 2]; g.beginPath(); g.ellipse(x + lean + Math.cos(an) * 36, h - tall + Math.sin(an) * 16 + 4, 42, 11, an * 0.5 - 1.2 + (Math.cos(an) > 0 ? 1.5 : 0.9), 0, 6.283); g.fill(); }
        round(x + lean - 7, h - tall + 9, 8, '#7a4a22'); round(x + lean + 9, h - tall + 11, 8, '#7a4a22');
      }, i * w / 6 + 60);
    } else if (kind === 'lollies') {
      for (i = 0; i < 9; i++) wrap(function (x) {
        var tall = 70 + (i * 53) % 90, col = theme.leaf[i % 3];
        g.fillStyle = '#ffffff'; g.fillRect(x - 6, h - tall, 12, tall);
        round(x, h - tall, 40, col); g.strokeStyle = '#ffffffcc'; g.lineWidth = 9; g.beginPath();
        for (var k = 0; k < 40; k++) { var an = k * 0.42, rr = k * 0.95; g[k ? 'lineTo' : 'moveTo'](x + Math.cos(an) * rr, h - tall + Math.sin(an) * rr); } g.stroke();
      }, i * w / 9 + 20);
    } else if (kind === 'houses') {
      for (i = 0; i < 8; i++) wrap(function (x) {
        var bw = 90 + (i * 31) % 40, bh = 80 + (i * 47) % 90, col = theme.leaf[i % theme.leaf.length];
        g.fillStyle = col; g.fillRect(x, h - bh, bw, bh);
        g.fillStyle = '#7a3b4a'; g.beginPath(); g.moveTo(x - 10, h - bh); g.lineTo(x + bw / 2, h - bh - 50); g.lineTo(x + bw + 10, h - bh); g.fill();
        g.fillStyle = '#fff6c4'; for (var yy = h - bh + 16; yy < h - 30; yy += 38) for (var xx = 14; xx < bw - 24; xx += 34) { g.fillRect(x + xx, yy, 20, 24); g.fillStyle = '#ffffff'; g.fillRect(x + xx + 9, yy, 2, 24); g.fillStyle = '#fff6c4'; }
      }, i * w / 8);
    } else if (kind === 'cave') {
      for (i = 0; i < 18; i++) wrap(function (x) {
        g.fillStyle = theme.hill[i % 2]; var s = 30 + r() * 40, l = 40 + r() * 90;
        g.beginPath(); g.moveTo(x - s, 0); g.lineTo(x, l); g.lineTo(x + s, 0); g.fill(); g.beginPath(); g.moveTo(x - s, h); g.lineTo(x + 20, h - l * 0.8); g.lineTo(x + s + 20, h); g.fill();
        round(x + 40, 60 + r() * 130, 5, theme.leaf[i % 3]);
      }, i * w / 18);
    } else if (kind === 'moon') {
      for (i = 0; i < 8; i++) wrap(function (x) { var s = 80 + (i * 23) % 60; round(x, h + 30, s, theme.hill[0]); for (var k = 0; k < 6; k++) { g.fillStyle = theme.hill[1]; g.beginPath(); g.ellipse(x - s / 2 + r() * s, h - r() * 50, 12, 6, 0, 0, 6.283); g.fill(); } }, i * w / 8);
    }
  });
  tx.wrapT = T.ClampToEdgeWrapping;
  return tx;
}
function skyTexture(theme) {
  var tx = texture('sky' + theme.name, 512, 512, function (g, w, h, r) {
    var gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, theme.sky[0]); gr.addColorStop(1, theme.sky[1]); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    if (theme.stars) { dots(g, r, w, h, ['#ffffff', '#fff3a0'], 180, 0.5, 2.2); g.fillStyle = '#fff3c4'; g.beginPath(); g.arc(400, 110, 46, 0, 6.283); g.fill(); dots(g, seeded(5), 60, 60, ['#e8d89a'], 0, 1, 2); }
    else if (!theme.cave) {
      if (!theme.rain) { g.fillStyle = '#fff6a8'; g.beginPath(); g.arc(410, 90, 40, 0, 6.283); g.fill(); g.fillStyle = '#fff6a844'; g.beginPath(); g.arc(410, 90, 62, 0, 6.283); g.fill(); }
      for (var i = 0; i < 6; i++) { var x = r() * w, y = 40 + r() * 200; g.fillStyle = theme.rain ? '#cfd6e8cc' : '#ffffffdd'; [[0, 0, 26], [28, 6, 20], [-28, 8, 18], [8, -14, 20]].forEach(function (p) { g.beginPath(); g.arc(x + p[0], y + p[1], p[2], 0, 6.283); g.fill(); }); }
      if (theme.rain) { g.strokeStyle = '#ffffff55'; g.lineWidth = 2; for (i = 0; i < 160; i++) { x = r() * w; y = r() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 5, y + 16); g.stroke(); } }
    }
  });
  tx.wrapT = T.ClampToEdgeWrapping;
  return tx;
}
