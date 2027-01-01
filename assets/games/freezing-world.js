// Freezing: six lands, painted skies and scenery, shared by the quest and the reindeer run.
var THEMES = [
  {id: 'castle', name: 'The Castle', say: 'The castle is full of skeleton knights!', sky: ['#0b1030', '#2a2f5c', '#4a4468'], top: 'carpet', side: 'mahog', fog: '#2a0c12', amb: '#ffe6c8', foes: ['skeleton'], prop: 'column'},
  {id: 'village', name: 'Erindelle Village', say: 'Erindelle village! Watch out for zombies!', sky: ['#3f86e0', '#9fd2ff', '#ffe6d0'], top: 'snow', side: 'stone', fog: '#14244c', amb: '#c8d4ff', foes: ['zombie', 'goblin'], prop: 'house'},
  {id: 'peaks', name: 'Snowy Peaks', say: 'The snowy peaks, under the northern lights!', sky: ['#02041a', '#0a1548', '#1d3a70'], stars: true, moon: true, aurora: true, top: 'snow', side: 'rockice', fog: '#152452', amb: '#b8d4ff', foes: ['goblin', 'golem', 'zombie'], prop: 'pine'},
  {id: 'cave', name: 'Ice Cave', say: 'Brr! The ice cave!', sky: ['#041a38', '#0d4a78', '#2a86b0'], top: 'ice', side: 'icewall', fog: '#125070', amb: '#c8f2ff', foes: ['skeleton', 'golem'], prop: 'crystal'},
  {id: 'forest', name: 'Enchanted Forest', say: 'The enchanted forest. Stay close!', sky: ['#05040f', '#12102c', '#163a34'], stars: true, moon: true, top: 'leaf', side: 'roots', fog: '#8a6a8c', amb: '#ffe0d0', foes: ['zombie', 'goblin', 'skeleton'], prop: 'tree'},
  {id: 'fire', name: 'The Fire Realm', say: 'The fire realm! The demon has Olive!', sky: ['#0c0204', '#4a0a08', '#d8481a'], top: 'ash', side: 'lava', fog: '#6a1a0a', amb: '#ffb890', foes: ['skeleton', 'golem', 'goblin', 'zombie'], prop: 'spire'}];

function rng(seed) { return function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; }

function surfTex(kind) {
  return canvasTex('surf' + kind, 128, 128, function (g) {
    var r = rng(kind.length * 991 + kind.charCodeAt(0));
    function blocks(base, h, w, mortar) { R(g, 0, 0, 128, 128, mortar); for (var y = 0; y < 128; y += h) for (var x = -w; x < 128; x += w) R(g, x + (y / h % 2) * w / 2 + 2, y + 2, w - 3, h - 3, shade(base, r() * 0.24 - 0.12)); }
    if (kind === 'carpet') { R(g, 0, 0, 128, 128, '#a3121f'); for (var i = 0; i < 128; i += 32) for (var j = 0; j < 128; j += 32) { poly(g, [i + 16, j + 5, i + 27, j + 16, i + 16, j + 27, i + 5, j + 16], '#b81e2c'); oval(g, i + 16, j + 16, 3, 3, '#e8b23a'); } R(g, 0, 0, 128, 8, '#e8b23a'); R(g, 0, 120, 128, 8, '#e8b23a'); }
    else if (kind === 'mahog') { for (var x = 0; x < 128; x += 21) { R(g, x, 0, 21, 128, shade('#5a1c14', r() * 0.2 - 0.08)); R(g, x, 0, 2, 128, '#240806'); for (var k = 0; k < 6; k++) R(g, x + 4 + r() * 13, r() * 128, 1, 20 + r() * 30, '#7a2c1c'); } R(g, 0, 0, 128, 10, '#8a3a22'); R(g, 0, 10, 128, 3, '#e8b23a'); }
    else if (kind === 'leaf') { R(g, 0, 0, 128, 128, '#5a2428'); for (var z = 0; z < 220; z++) oval(g, r() * 128, r() * 128, 3 + r() * 4, 2 + r() * 2, ['#c8502c', '#e0803a', '#8a2428', '#a83a2c', '#e8a84a'][r() * 5 | 0]); }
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

function flame(p, x, y, z, s) {
  var f = group(p, x, y, z); add(f, new T.OctahedronGeometry(1), glow('#ff7a14'), 0, 0, 0, 0.17 * s, 0.34 * s, 0.17 * s); add(f, new T.OctahedronGeometry(1), glow('#ffe23a'), 0, -0.05 * s, 0.08 * s, 0.09 * s, 0.2 * s, 0.09 * s);
  add(f, BALL, new T.MeshBasicMaterial({color: '#ff9a3a', transparent: true, opacity: 0.16, depthWrite: false, blending: T.AdditiveBlending}), 0, 0, 0, 0.9 * s);
  f.userData.flame = Math.random() * 9; return f;
}
// snow, embers, dust or fireflies drifting in front of the painted layers
function buildBackdrop(scene, th) {
  var kind = th.id === 'fire' ? '#ffa03a' : th.id === 'forest' ? '#fff0a8' : th.id === 'castle' ? '#ffd890' : th.id === 'cave' ? '#d8fbff' : '#ffffff';
  var n = th.id === 'castle' ? 40 : 240, pts = new Float32Array(n * 3);
  for (var i = 0; i < n; i++) { pts[i * 3] = Math.random() * 44 - 22; pts[i * 3 + 1] = Math.random() * 20 - 4; pts[i * 3 + 2] = Math.random() * 24 - 14; }
  var bg = new T.BufferGeometry(); bg.setAttribute('position', new T.BufferAttribute(pts, 3));
  var flakes = new T.Points(bg, new T.PointsMaterial({color: kind, size: 0.13, transparent: true, opacity: 0.85, fog: false})); flakes.frustumCulled = false;
  var g = new T.Group(); g.add(flakes); scene.add(g);
  return {g: g, flakes: flakes, th: th};
}
function moveBackdrop(b, x, y, z, t, dt) {
  b.g.position.set(x, 0, z);
  var f = b.flakes.geometry.attributes.position, up = b.th.id === 'fire' ? 1 : b.th.id === 'forest' || b.th.id === 'castle' || b.th.id === 'cave' ? 0 : -1;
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
