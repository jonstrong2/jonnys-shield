// Twelve levels, each written as a list of pieces laid left to right.
var THEMES = [
  {name: 'Muddy Garden', sky: ['#5fb8ff', '#d9f3ff'], far: 'hills', near: 'trees', hill: ['#9fe08a', '#5fbf5a', '#fff'], leaf: ['#3fae4f', '#2e9a46', '#8ee07a'],
    top: ['grass', '#5cc63f', '#3fa62e', '#86e05a', '#fff'], side: ['dirt', '#9a6236', '#7c4a26', '#b57a48'], plank: ['wood', '#d99a55', '#8a5a30'], foe: ['frog'], deco: 'flower'},
  {name: 'Apple Orchard', sky: ['#ffb36b', '#fff0c9'], far: 'hills', near: 'apples', hill: ['#e6c25a', '#c79a3a', '#f6df8a'], leaf: ['#5a9e3a', '#478a2e', '#8cc456'],
    top: ['grass', '#8fbf3a', '#6f9f2a', '#b5d95a', '#fff1d0'], side: ['dirt', '#8a5530', '#6c3f20', '#a86c40'], plank: ['wood', '#c9804a', '#7a4522'], foe: ['bee', 'snail'], deco: 'hay'},
  {name: 'Duck Pond', sky: ['#59c6e8', '#e2fbff'], far: 'hills', near: 'trees', hill: ['#8fd9b0', '#4fb592', '#fff'], leaf: ['#2f9e7a', '#238a6a', '#7fd9b0'],
    top: ['grass', '#48b96a', '#2f9a52', '#7fdc8f', '#ffe0f0'], side: ['rock', '#8a8f9a', '#6a6f7a', '#a6abb5'], plank: ['wood', '#6fbf5a', '#3f8a3a'], water: '#2f8fe0', foe: ['frog', 'bee'], deco: 'reed'},
  {name: 'Playground Park', sky: ['#7aa8ff', '#ffe3f1'], far: 'houses', near: 'trees', hill: ['#a9d98a', '#7fc06a', '#fff'], leaf: ['#ffc2d8', '#c2e0ff', '#fff3b0'],
    top: ['speckle', '#ff9a6a', '#e87a4a', '#ffc09a'], side: ['brick', '#c4553f', '#e8d8c8', '#a8432f'], plank: ['stripes', '#4cc9f0', '#ffffff'], foe: ['ball', 'snail'], deco: 'fence'},
  {name: 'Rainy Town', sky: ['#5a6a92', '#b9c4dc'], rain: true, far: 'houses', near: 'houses', hill: ['#7a8aaa', '#5a6a8a', '#fff'], leaf: ['#7f9ac4', '#b08ab0', '#8ab0a0'],
    top: ['rock', '#7f8798', '#5c6374', '#98a0b0'], side: ['brick', '#8a5a6a', '#c9c0c8', '#73475a'], plank: ['wood', '#a8743f', '#63401f'], water: '#4a78b8', foe: ['snail', 'ball'], deco: 'lamp'},
  {name: 'Snowy Hill', sky: ['#8fb8ff', '#eef6ff'], far: 'snowhills', near: 'pines', hill: ['#ffffff', '#c4d8f4', '#fff'], leaf: ['#2f7a62', '#3f917a', '#fff'],
    top: ['speckle', '#f6fbff', '#d6e8ff', '#c4dcff'], side: ['rock', '#9fc0e8', '#7fa2d0', '#c4dcf6'], plank: ['wood', '#c4553f', '#7a2a1f'], ice: true, foe: ['snowman', 'ball'], deco: 'snowpile'},
  {name: 'Crystal Cave', sky: ['#1d1640', '#4a2f72'], cave: true, far: 'cave', near: 'cave', hill: ['#3a2a66', '#2a1d52', '#fff'], leaf: ['#7ff0ff', '#ff8ae0', '#fff38a'],
    top: ['rock', '#7a5ab0', '#523a80', '#9a78d0'], side: ['rock', '#4a3570', '#2f2050', '#5f4590'], plank: ['stripes', '#7ff0ff', '#4aa8d8'], foe: ['bat', 'snail'], deco: 'crystal'},
  {name: 'Starry Moon', sky: ['#0b1030', '#3a3a7a'], stars: true, far: 'moon', near: 'moon', hill: ['#8a8fb0', '#6a6f90', '#fff'], leaf: ['#fff'],
    top: ['speckle', '#d6d8e8', '#a8abc4', '#eef0ff'], side: ['rock', '#8a8fae', '#666b8a', '#a6abc8'], plank: ['stripes', '#ffd23f', '#e8232f'], grav: 19, foe: ['alien', 'bat'], deco: 'flag'},
  {name: 'Sandy Beach', sky: ['#2fb4ff', '#d8f6ff'], far: 'dunes', near: 'palms', hill: ['#ffe6a8', '#f0c46a', '#fff'], leaf: ['#2fae5a', '#46c46a', '#fff'],
    top: ['speckle', '#ffe08a', '#e8bc5a', '#fff0b8'], side: ['speckle', '#e0ac5c', '#c08c40', '#f0c478'], plank: ['wood', '#d99a55', '#8a5a30'], water: '#1fa8e8', foe: ['crab', 'ball'], deco: 'umbrella'},
  {name: 'Candy Land', sky: ['#c89bff', '#ffe3f4'], far: 'hills', near: 'lollies', hill: ['#ffb8dc', '#ff8ac4', '#fff'], leaf: ['#ff4d6d', '#4cc9f0', '#8ac926'],
    top: ['speckle', '#ff8fc7', '#ffffff', '#ffd23f'], side: ['stripes', '#a86040', '#c4794f'], plank: ['stripes', '#ffffff', '#ff4d6d'], water: '#c46ae0', foe: ['snail', 'alien', 'bee'], deco: 'lolly'},
  {name: 'Autumn Woods', sky: ['#ff9a5a', '#ffe6b0'], far: 'hills', near: 'trees', hill: ['#d9963a', '#a8642a', '#f4c060'], leaf: ['#e8622a', '#c8401e', '#ffc23a'],
    top: ['grass', '#c9932e', '#a86a1e', '#e8b94a', '#e8622a'], side: ['dirt', '#6e4326', '#52301a', '#8a5a34'], plank: ['wood', '#9a6232', '#5c3618'], foe: ['frog', 'bat', 'snail'], deco: 'pumpkin'},
  {name: 'Party Castle', sky: ['#4a3fb0', '#ff9ad0'], stars: true, far: 'houses', near: 'lollies', hill: ['#8d6fd8', '#6a4fb8', '#fff'], leaf: ['#ffd23f', '#7ee0c3', '#ff6fb5'],
    top: ['stripes', '#ffd23f', '#ffb020'], side: ['brick', '#9a7ae0', '#e8dcff', '#8564cc'], plank: ['stripes', '#7ee0c3', '#ffffff'], foe: ['ball', 'bee', 'crab', 'alien'], deco: 'balloons'}
];

// flat(n)  hop(how many, gap)  up(steps)  down(steps)  high(n): platforms overhead  raft(n)  lift(rise)
// swing(n)  boing(rise): a spring that throws her over  pits(n): islands   mud
var PLANS = [
  'flat28 foe flat16 high3 flat14 mud hop2 flat20 foe up2 flat14 foe down2 flat12 mud flat14 high4 hop3 flat18 foe up3 flat12 down3 flat16 foe mud flat12 hop2 flat24',
  'flat24 foe up2 flat16 boing4 flat18 foe foe high3 flat12 down2 flat10 down2 flat14 hop3 flat14 boing5 flat16 foe down3 flat12 down2 flat14 high5 flat12 foe up2 flat14 down2 hop2 flat22',
  'flat22 foe raft12 flat14 foe raft14 flat10 hop3 flat16 high3 raft16 flat12 foe up2 flat14 foe down2 raft12 flat10 raft14 flat16 foe hop4 flat14 raft18 flat22',
  'flat22 foe swing12 flat16 boing4 flat14 foe down4 flat10 high4 flat14 swing16 flat14 foe up3 flat12 lift-3 flat16 foe boing6 flat18 down4 down2 flat12 swing14 flat12 foe high3 flat22',
  'flat20 foe lift5 flat18 foe hop3 flat12 raft12 flat14 boing3 flat14 foe down4 down4 flat12 mud high4 flat12 lift6 flat14 foe hop2 flat10 down3 down3 flat14 raft16 foe flat14 lift4 flat14 down4 flat20',
  'flat24 foe up2 flat14 up2 flat14 foe hop3 flat16 down4 flat20 foe high3 flat12 boing5 flat16 foe down3 down2 flat14 raft14 flat14 foe up3 flat14 hop4 flat18 down3 flat24',
  'flat20 foe down3 flat16 foe raft14 flat12 lift4 flat14 high5 flat10 foe hop4 flat12 boing4 flat16 foe down2 down3 flat14 swing16 flat12 foe up2 lift5 flat16 down4 down3 flat14 foe raft12 flat22',
  'flat22 foe hop3 flat14 boing6 flat18 foe high5 flat12 raft16 flat12 foe up2 lift4 flat14 pits3 flat16 foe down4 down4 flat12 swing18 flat14 foe boing5 flat14 down3 hop4 flat14 foe high4 flat26',
  'flat26 foe high3 flat14 raft14 flat14 foe hop3 flat12 swing14 flat16 foe up2 flat14 boing3 flat16 foe down3 down2 flat12 raft18 flat14 foe pits3 flat16 mud flat14 raft12 flat24',
  'flat22 foe boing4 flat16 foe high5 flat12 pits3 flat14 foe boing5 flat16 lift-4 flat14 foe swing14 flat12 hop4 flat14 foe boing4 flat18 down4 down4 flat14 foe high3 flat12 lift-3 flat24',
  'flat24 foe up3 flat14 foe mud hop2 flat16 down3 flat12 swing16 flat14 foe up2 flat12 up2 flat14 foe hop4 flat16 lift-4 flat14 foe mud flat12 boing4 flat16 foe high4 down3 flat14 raft14 flat24',
  'flat22 foe boing5 flat16 foe raft14 flat12 lift5 flat14 foe high5 flat10 swing18 flat14 foe pits4 flat12 down4 down4 flat16 foe boing6 flat18 foe hop4 flat12 lift-4 flat14 raft16 flat14 foe high4 up3 flat14 boing3 flat30'
];

function makeLevel(n) {
  var L = {ground: [], ledges: [], rafts: [], springs: [], apples: [], foes: [], muds: [], x: -8, y: 0};
  function apple(x, y) { L.apples.push({x: x, y: y + 1}); }
  function ground(len, y) { L.ground.push({x0: L.x, x1: L.x + len, y: y}); L.x += len; return L.x - len; }
  function raft(len, w, y0, y1, speed, dip) { var a = L.x; L.x += len; L.rafts.push({w: w, x0: a + w / 2, x1: a + len - w / 2, y0: y0, y1: y1, speed: speed, dip: dip || 0}); return a; }
  var foeKinds = THEMES[n - 1].foe, foes = 0, i, a;
  PLANS[n - 1].split(' ').forEach(function (piece) {
    var m = piece.match(/^([a-z]+)(-?\d*)$/), what = m[1], v = +m[2] || 0, y = L.y;
    if (what === 'flat') { a = ground(v, y); for (i = 5; i < v - 3; i += 5) apple(a + i, y); }
    else if (what === 'foe') { a = ground(12, y); var kind = foeKinds[foes++ % foeKinds.length]; L.foes.push({x: a + 7, y: y, kind: kind, range: 4}); apple(a + 2, y); }
    else if (what === 'hop') for (i = 0; i < v; i++) { apple(L.x + 1.4, y + 2); L.x += 2.8; ground(5, y); }
    else if (what === 'pits') for (i = 0; i < v; i++) { apple(L.x + 1.7, y + 3); L.x += 3.4; a = ground(4.5, y); apple(a + 2.2, y); }
    else if (what === 'up') for (i = 0; i < v; i++) { L.y += 1.4; a = ground(5, L.y); apple(a + 2.5, L.y); }
    else if (what === 'down') for (i = 0; i < v; i++) { L.y -= 1; a = ground(4, L.y); if (i % 2) apple(a + 2, L.y); }
    else if (what === 'high') { a = ground(v * 6 + 4, y); for (i = 0; i < v; i++) { var h = y + (i % 2 ? 4.2 : 2.2), x = a + 5 + i * 6; L.ledges.push({x0: x - 2, x1: x + 2, y: h}); apple(x - 1, h); apple(x + 1, h); } }
    else if (what === 'mud') { a = ground(12, y); L.muds.push({x0: a + 3, x1: a + 9, y: y}); apple(a + 6, y + 2); }
    else if (what === 'raft') { a = raft(v, 4.4, y, y, 0.6); for (i = 3; i < v; i += 4) apple(a + i, y + 1.2); }
    else if (what === 'swing') { a = raft(v, 4.4, y, y, 0.55, 1.6); for (i = 3; i < v; i += 4) apple(a + i, y - 0.3); }
    else if (what === 'lift') { a = raft(5, 5, y, y + v, 0.65); L.y += v; for (i = 1; i < Math.abs(v); i += 1.5) apple(a + 2.5, y + (v > 0 ? i : -i)); }
    else if (what === 'boing') { a = ground(9, y); L.y += v; var tx = a + 9 + 7 + 4; L.springs.push({x: a + 7, y: y, tx: tx, ty: L.y}); for (i = 1; i <= 4; i++) { var k = i / 5; apple(a + 7 + (tx - a - 7) * k, y + v * k + Math.sin(k * 3.14) * 3); } L.x += 7; }
  });
  L.end = L.x - 6; L.endY = L.y;
  L.low = Math.min.apply(null, L.ground.map(function (g) { return g.y; }));
  return L;
}
