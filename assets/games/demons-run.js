// Tour Run: the side-on mode. Six places a tour, each built fresh from a seed: ground and gaps to get
// across, ledges to climb for stars and trapped fans, demons on the way and a boss under the stage lights.
// Nobody can lose: a fall or an empty row of hearts is a bubble that waits, then floats back until popped.
var Run = (function () {
  var LEVELS = 6, GRAV = 40, FALL = 50, JUMP = 15, SPEED = 9, DOUBLE = 13.5, WAIT = 5, LAVA_Y = 1.1, CHUNK = 60, PIT = -4;
  var sc = new T.Scene(), L = null, level = 0, themes = [], lavaLevel = 0, foes = [], shots = [], pals = [], boss = null,
    camX = 0, camY = 0, camD = 20, camV = 0, camLead = 2, doneAt = 0, lava = {state: 'done'}, notes = null, noteMat4 = new T.Matrix4(), noteSize = new T.Vector3(), got = 0, nextPop = 0, seed0 = 1;

  function rng(seed) { var a = seed >>> 0; return function () { a = a + 0x6D2B79F5 | 0; var q = Math.imul(a ^ a >>> 15, 1 | a); q = q + Math.imul(q ^ q >>> 7, 61 | q) ^ q; return ((q ^ q >>> 14) >>> 0) / 4294967296; }; }

  // ---------- making a level ----------
  // route: the pieces of the way through, in order, each within one jump of the one before
  function generate(seed, index, flood) {
    var r = rng(seed), finale = index === LEVELS - 1;
    var l = {plats: [], route: [], high: [], foes: [], fans: [], notes: [], end: 0, flood: flood, finale: finale, seed: seed};
    var x = -8, y = 0;
    function rr(a, b) { return a + r() * (b - a); }
    function pick(list) { return list[r() * list.length | 0]; }
    function ground(len, h) { var g = {x0: x, x1: x + len, y: h, kind: 'ground'}; l.plats.push(g); l.route.push(g); x += len; y = h; return g; }
    function ledge(x0, w, h, kind) { var p = {x0: x0, x1: x0 + w, y: h, kind: kind || 'ledge', look: pick(PAD_KINDS)}; l.plats.push(p); return p; }
    function line(x0, x1, h, step) { for (var k = x0; k <= x1; k += step || 1.7) l.notes.push({x: k, y: h + 1.2}); }
    function arc(x0, x1, h) { for (var k = 0; k <= 4; k++) l.notes.push({x: x0 + (x1 - x0) * k / 4, y: h + 1.4 + Math.sin(k / 4 * Math.PI) * 1.6}); }
    function foe(kind, px, h, x0, x1) { l.foes.push({kind: kind, x: px, y: h, x0: x0, x1: x1}); }
    function walker() { return pick(index < 1 ? ['imp', 'imp', 'hopper'] : index < 2 ? ['imp', 'hopper', 'puffer'] : ['imp', 'hopper', 'puffer', 'ghost']); }
    function fan(px, h) { l.fans.push({x: px, y: h}); }
    var chunks = {
      flat: function () { var len = rr(11, 17), g = ground(len, y), n = 1 + (r() < 0.4 + index * 0.1 ? 1 : 0); for (var i = 0; i < n; i++) foe(walker(), g.x0 + len * (0.45 + i * 0.3), y, g.x0 + 2, g.x1 - 1); line(g.x0 + 2, g.x0 + 7, y); },
      gap: function () { var a = x, w = rr(2.4, 3.9); x += w; arc(a, x, y); var g = ground(rr(7, 11), y); if (r() < 0.5) foe(walker(), (g.x0 + g.x1) / 2 + 1, y, g.x0 + 2.5, g.x1 - 1); },
      up: function () { var n = 1 + (r() * 2 | 0); for (var i = 0; i < n && y < 3; i++) { var g = ground(rr(4.5, 7), y + 1.5); line(g.x0 + 1, g.x0 + 3, y); } ground(rr(6, 9), y); },
      down: function () { var n = 1 + (r() * 2 | 0); for (var i = 0; i < n && y > 0; i++) ground(rr(4.5, 7), y - 1.5); var g = ground(rr(6, 10), y); line(g.x0 + 1, g.x0 + 5, y); },
      // the way round the top: ledges to climb, with a trapped fan or a ring of stars up there
      ledges: function () {
        var len = rr(22, 30), g = ground(len, y), a = g.x0 + 2.5;
        var p1 = ledge(a, rr(3.5, 5), y + 2.4), p2 = ledge(p1.x1 + rr(1, 2.5), rr(3.5, 5), y + (r() < 0.5 ? 4.6 : 2.4));
        var p3 = ledge(p2.x1 + rr(1, 2.4), rr(3.5, 4.5), p2.y + (p2.y - y < 3 ? 2.2 : 0));
        line(p1.x0 + 0.8, p1.x1 - 0.8, p1.y); line(p2.x0 + 0.8, p2.x1 - 0.8, p2.y);
        if (r() < 0.75) fan(p3.x0 + 2, p3.y); else line(p3.x0 + 0.6, p3.x1 - 0.6, p3.y, 1);
        foe(walker(), g.x0 + len * 0.6, y, g.x0 + 4, g.x1 - 1);
        if (r() < 0.5) foe('ghost', p2.x1 + 1, p2.y + 1.5, p1.x0, g.x1);
      },
      // a springy drum that throws you up to somewhere you could not jump
      bounce: function () {
        var len = rr(18, 24), g = ground(len, y), bx = g.x0 + rr(4, 6);
        ledge(bx, 2.4, y + 0.5, 'bounce');
        var top = ledge(bx + rr(3, 4.5), rr(5, 7), y + 5.4); line(top.x0 + 0.8, top.x1 - 0.8, top.y, 1.2);
        if (r() < 0.6) fan(top.x1 - 1.2, top.y);
        for (var k = 1; k <= 3; k++) l.notes.push({x: bx + 1.2, y: y + 1.5 + k * 1.4});
        foe(walker(), g.x0 + len * 0.7, y, bx + 4, g.x1 - 1);
      },
      // stepping pillars over a long drop
      pillars: function () {
        var h = y, n = 3 + (r() * 2 | 0);
        for (var i = 0; i < n; i++) { var from = x, next = Math.max(0, Math.min(3, h + pick([-1.4, 0, 0, 1.4]))); x += rr(2, 2.8); arc(from, x, Math.max(h, next)); ground(rr(4.8, 6), next); h = next; }
        x += rr(2, 2.8); ground(rr(8, 11), h);
      },
      // a wide gap with a speaker stack riding back and forth across it
      mover: function () {
        var a = x, w = rr(7.5, 10), m = {x0: a + 0.3, x1: a + 4.9, y: y, kind: 'move', look: 'speaker', from: a + 0.3, span: w - 5.2, w: 4.6, speed: rr(0.9, 1.3), phase: rr(0, 6)};
        x += w; l.plats.push(m); l.route.push(m); line(a + 2, x - 2, y + 1.2, 1.5); var g = ground(rr(10, 13), y); foe(walker(), g.x0 + 7, y, g.x0 + 4, g.x1 - 1);
      },
      hall: function () { var len = rr(18, 24), g = ground(len, y); for (var i = 0; i < 2 + (index > 2 ? 1 : 0); i++) foe(walker(), g.x0 + 5 + i * 5, y, g.x0 + 2, g.x1 - 2); var p = ledge(g.x0 + len / 2 - 3, 6, y + 2.5); line(p.x0 + 1, p.x1 - 1, p.y); }
    };
    var start = ground(16, 0); line(start.x0 + 10, start.x1 - 1, 0);
    var length = finale ? 220 : flood ? 430 : 440 + index * 20, last = '';
    if (flood) {
      // flat ground that will flood, with an unbroken run of ledges high enough to stay dry
      var from = x;
      while (x < length) {
        var len = rr(14, 22), g = ground(len, 0);
        if (r() < 0.65) foe(walker(), g.x0 + len * 0.5, 0, g.x0 + 2, g.x1 - 1);
        line(g.x0 + 3, g.x0 + 8, 0);
        if (x < length && r() < 0.5) x += rr(2.2, 3.2);
      }
      var hx = from + 2, hy = 2.4;
      while (hx < x + 9) {
        var w = rr(4.5, 7), p = ledge(hx, w, hy); l.high.push(p); line(p.x0 + 1, p.x1 - 1, p.y, 2);
        if (r() < 0.16) fan(p.x0 + w / 2, p.y); else if (r() < 0.25) foe(r() < 0.5 ? 'imp' : 'ghost', p.x0 + w / 2, p.y, p.x0 + 0.6, p.x1 - 0.6);
        if (r() < 0.14 && hy === 2.4) { var top = ledge(p.x0 + 1, w - 1.5, 5); line(top.x0 + 0.6, top.x1 - 0.6, top.y, 1.1); }
        hx = p.x1 + rr(1.4, 3); hy = hy === 2.4 && r() < 0.3 ? 3.8 : 2.4;
      }
    } else {
      while (x < length) {
        var bag = ['flat', 'gap', 'gap', 'ledges', 'ledges', 'bounce', 'pillars', 'mover', 'hall'];
        if (y < 2) bag.push('up', 'up'); if (y > 0) bag.push('down', 'down');
        var name = pick(bag); if (name === last) name = 'flat'; last = name; chunks[name]();
        if (name === 'pillars' || name === 'mover') { ground(rr(6, 9), y); last = 'flat'; }
      }
    }
    if (finale) {
      var arena = ground(40, y); l.arena = {x0: arena.x0 + 4, x1: arena.x1 - 1, y: y};
      ledge(arena.x0 + 7, 4.5, y + 2.6); ledge(arena.x1 - 12, 4.5, y + 2.6); l.end = arena.x1 - 2;
    } else { var e = ground(18, y); l.end = e.x1 - 6; line(e.x0 + 2, e.x0 + 8, y); }
    l.length = x;
    // every level has somebody to rescue, whatever the chunks gave
    if (!l.fans.length && !finale) { var q = l.route.filter(function (s) { return s.kind === 'ground'; }), mid = q[q.length >> 1]; fan(mid.x0 + 2, mid.y); }
    return l;
  }

  // ---------- scenery ----------
  function inRows(a, b, step, fn) { for (var x = a; x < b; x += step) fn(x); }
  function farPaint(bag, key, x0, x1) {
    var m = textured('far-' + key, 2048, 256, DISTANCE[key], {fog: false, color: '#808080'});
    m.map.wrapS = T.RepeatWrapping;
    bag.add(m, G.plane, '#ffffff', (x0 + x1) / 2, 5, -44, x1 - x0, 30, 1, {uv: [(x1 - x0) / 150, 1], off: [x0 / 150, 0]});
  }
  function indoors(bag, x0, x1, v) {
    var m = textured('run-wall-' + v.name, 256, 128, v.wall, {lit: true, color: '#454550'});
    m.map.wrapS = m.map.wrapT = T.RepeatWrapping;
    bag.add(m, G.plane, '#ffffff', (x0 + x1) / 2, 4, -10, x1 - x0, 20, 1, {uv: [(x1 - x0) / 20, 2]});
  }
  // what stands behind the way through, one stretch at a time
  var LOOKS = {
    'Rooftop': function (bag, x0, x1) {
      city(bag, [[x0, x1, -34, 3, 11], [x0, x1, -62, 6, 18]], -40);
      bag.add(signMat(any(['서울의 밤', '음악', '별빛', '노래방']), any(NEON)), G.plane, '#ffffff', x0 + rnd(10, 40), rnd(-1, 4), -22, 11, 4.1, 1);
      inRows(x0, x1, 20, function (x) { crateStack(bag, x + rnd(0, 8), -4, -8); bag.add('lit', G.box, '#2a3050', x, -14, -10, 14, 20, 5); });
    },
    'Night Market': function (bag, x0, x1) {
      farPaint(bag, 'market', x0, x1);
      inRows(x0, x1, 12, function (x) {
        var col = any(NEON); bag.add('lit', G.box, '#8a5a3a', x, -0.2, -9, 6, 1.6, 2); [-3, 3].forEach(function (d) { bag.add('lit', G.cyl, '#5a3a28', x + d, 2.2, -8.2, 0.12, 5, 0.12); });
        for (var k = 0; k < 7; k++) bag.add('lit', G.box, k % 2 ? '#fff0e0' : col, x - 2.7 + k * 0.9, 4.6, -8.8, 0.9, 0.25, 2.6, {rx: 0.35});
        for (var f = 0; f < 8; f++) bag.add('glow', G.ball, any(['#ff7a45', '#ffd23f', '#e0303c', '#7bdc4a']), x - 2.4 + f * 0.7, 0.9, -8, 0.3);
        bag.add(signMat(any(['떡볶이', '라면', '호떡', '김밥', '만두']), col), G.plane, '#ffffff', x, 6, -8, 4, 1.5, 1);
        person(bag, x + rnd(-2, 2), -1, -11, 1.3, rnd(0, 6));
      });
      inRows(x0, x1, 2.4, function (x) { bag.add('glow', G.ball, x % 5 > 2 ? '#ff6a3d' : '#ffd23f', x, 8 - Math.cos(x / 5) * 0.8, -10, 0.4, 0.5, 0.4, {move: [0.25, 0, 0, x]}); });
    },
    'Subway': function (bag, x0, x1) {
      var wall = textured('run-subway', 256, 128, function (g, w, h) { R(g, 0, 0, w, h, '#d8e4e8'); for (var y = 0; y < h; y += 10) for (var k = -1; k < 14; k++) R(g, k * 20 + (y / 10 % 2) * 10, y + 1, 18, 8, shade('#d8e4e8', ((k + y) % 4) * 0.04 - 0.08)); R(g, 0, 36, w, 16, '#12b5a8'); }, {color: '#4a515e'});
      wall.map.wrapS = wall.map.wrapT = T.RepeatWrapping;
      bag.add(wall, G.plane, '#ffffff', (x0 + x1) / 2, 4, -19, x1 - x0, 22, 1, {uv: [(x1 - x0) / 11, 2]});
      inRows(x0, x1, 15, function (x) {
        bag.add('lit', G.cyl, '#8a93b0', x, 3, -12, 0.5, 16, 0.5); bag.add('glow', G.box, '#dffcff', x + 7, 9, -14, 7, 0.25, 0.3);
        var s = any([['홍대입구', '#12b5a8'], ['콘서트!', '#ff3f98'], ['강남', '#ffd23f'], ['치킨', '#b54cff']]); bag.add(signMat(s[0], s[1]), G.plane, '#ffffff', x + 7, 4.5, -18.7, 7, 2.6, 1);
        bench(bag, x + 5, -9, '#c8864a'); person(bag, x + 9, -0.5, -9.5, 1.3, x, 'phone');
      });
    },
    'Neon Dojo': function (bag, x0, x1) {
      farPaint(bag, 'garden', x0, x1);
      inRows(x0, x1, 11, function (x) {
        bamboo(bag, x + rnd(-2, 2), -11);
        bag.add('lit', G.cyl, '#5a3a30', x + 5, 0.5, -15, 0.45, 6, 0.45); for (var j = 0; j < 7; j++) bag.add('lit', G.ball, j % 3 ? '#ff9fd0' : '#ffc4e4', x + 5 + rnd(-2, 2), rnd(3, 5.4), -15 + rnd(-1, 1), rnd(1, 1.7));
      });
      inRows(x0, x1, 30, function (x) { [-3, 3].forEach(function (d) { bag.add('lit', G.cyl, '#b8303c', x + d, 2, -9, 0.45, 10, 0.45); }); bag.add('lit', G.box, '#b8303c', x, 6.4, -9, 9, 0.6, 0.8); bag.add('lit', G.box, '#20104a', x, 7.3, -9, 10.5, 0.5, 1.4); });
      inRows(x0, x1, 2, function (x) { bag.add('glow', G.gem, '#ffc4e4', x, rnd(0, 9), rnd(-12, -4), 0.14, 0.05, 0.1, {move: [0.8, 0, 0, x]}); });
    },
    'Backstage': function (bag, x0, x1, room, v) {
      indoors(bag, x0, x1, v);
      inRows(x0, x1, 13, function (x) {
        bag.add('lit', G.cyl, '#c9d2f0', x, 3.4, -9, 0.08, 7, 0.08, {rz: Math.PI / 2}); for (var k = 0; k < 9; k++) bag.add('lit', G.cone, NEON[k % 6], x - 3 + k * 0.75, 2, -9, 0.5, 2.6, 0.2);
        crateStack(bag, x + 6, -1, -8.5); bag.add(signMat(any(['대기실', 'KIDS POP', '★ 파이팅', '리허설']), any(NEON)), G.plane, '#ffffff', x + 6, 5.5, -9.6, 4.4, 1.65, 1);
      });
    },
    'River Bridge': function (bag, x0, x1) {
      city(bag, [[x0, x1, -66, 2, 14]], -16);
      bag.add('lit', G.box, '#101a48', (x0 + x1) / 2, -15, -32, x1 - x0, 1, 70);
      for (var i = 0; i < 24; i++) bag.add('glow', G.box, any(['#ff9fd0', '#7fe4ff', '#ffe9a8']), rnd(x0, x1), -14.4, rnd(-58, -8), rnd(0.8, 2.5), 0.05, 0.25, {move: [1.2, 0, 0, i]});
      inRows(x0, x1, 20, function (x) {
        bag.add('lit', G.box, '#2c3054', x, -9, -7, 2.4, 14, 3); bag.add('lit', G.cyl, '#8a92b8', x + 8, 3, -7, 0.14, 8, 0.14); bag.add('glow', G.ball, '#ffd9a0', x + 8, 7, -7, 0.5);
        for (var s = 0; s <= 12; s++) { var a = s / 12 * Math.PI; bag.add('glow', G.gem, NEON[s % 6], x - Math.cos(a) * 9, -6 + Math.sin(a) * 8, -30, 0.55); }
      });
    },
    'Lantern Palace': function (bag, x0, x1) {
      farPaint(bag, 'palace', x0, x1);
      inRows(x0, x1, 8, function (x) { bag.add('lit', G.box, '#c9b8a0', x, 0, -14, 8, 4, 1); bag.add('lit', G.box, '#1e2c40', x, 2.4, -14, 8.6, 0.7, 2); });
      inRows(x0, x1, 22, function (x) { bag.add('lit', G.box, '#a83238', x + 5, 3.5, -17, 10, 4, 3); for (var c2 = -3; c2 <= 3; c2 += 2) bag.add('glow', G.box, '#ffd98a', x + 5 + c2, 3.4, -15.4, 1.1, 2.2, 0.06); bag.add('lit', G.box, '#1e2c40', x + 5, 6, -17, 14, 0.7, 5); bag.add('lit', G.box, '#24344c', x + 5, 6.9, -17, 11, 1.2, 3); });
      inRows(x0, x1, 3.5, function (x) { bag.add('glow', G.box, any(['#ffb347', '#ff6a3d', '#ffd23f', '#ff8fc7']), x, rnd(4, 11), rnd(-28, -10), 0.5, 0.7, 0.5, {move: [0.3, rnd(0.8, 2), 0, x]}); });
    },
    'Pixel Arcade': function (bag, x0, x1, room, v) {
      indoors(bag, x0, x1, v);
      inRows(x0, x1, 4.2, function (x) {
        var col = any(NEON); bag.add('lit', G.box, col, x, 0.6, -8.8, 2.4, 4, 1.2); bag.add('glow', G.box, '#0a0620', x, 1.5, -8.17, 1.9, 1.4, 0.05);
        bag.add('glow', G.box, any(NEON), x + rnd(-0.6, 0.6), 1.5, -8.12, 0.3, 0.3, 0.04, {move: [0, 0.4, 0, x]}); bag.add('glow', G.box, '#ffffff', x, 2.9, -8.8, 2.4, 0.35, 1.2);
      });
      inRows(x0, x1, 18, function (x) { bag.add(signMat(any(['오락실', 'HIGH SCORE', 'DANCE!']), any(NEON)), G.plane, '#ffffff', x + 6, 5.5, -9.6, 6, 2.2, 1); });
    },
    'Star Park': function (bag, x0, x1, room) {
      farPaint(bag, 'fair', x0, x1);
      spinner(room, function (b) { b.add('glow', G.ring, '#ff3f98', 0, 0, 0, 10); b.add('glow', G.ring, '#46d6f5', 0, 0, 0, 7); for (var i = 0; i < 12; i++) { var a = i / 12 * TAU; b.add('lit', G.box, '#c9d2f0', Math.cos(a) * 5, Math.sin(a) * 5, 0, 10, 0.18, 0.18, {rz: a}); b.add('glow', G.ball, NEON[i % 6], Math.cos(a) * 10.4, Math.sin(a) * 10.4, 0.5, 1.1); } }, x0 + 28, 7, -30, 0.22);
      inRows(x0, x1, 15, function (x) {
        var col = any(NEON); bag.add('lit', G.cyl, '#fff0e0', x, -0.5, -13, 3, 3.4, 3); bag.add('lit', G.cone, col, x, 2.6, -13, 3.6, 2.8, 3.6); bag.add('glow', G.box, '#ffd98a', x, -0.6, -10, 1.3, 1.8, 0.1);
        for (var n = 0; n < 5; n++) bag.add('glow', G.ball, NEON[n], x + 7 + rnd(-0.7, 0.7), rnd(2.5, 4), -9, 0.45, 0.55, 0.45, {move: [0.15, 0.25, 0, n]}); person(bag, x + 7, -2, -9, 1.3, x, 'stick');
      });
    },
    'Aquarium': function (bag, x0, x1, room) {
      farPaint(bag, 'deep', x0, x1);
      inRows(x0, x1, 1.8, function (x) { var h = rnd(2, 8); bag.add('lit', G.cone, any(['#2fae6a', '#1f8a5a', '#7bdc4a']), x, -6 + h / 2, rnd(-22, -8), 0.4, h, 0.4, {move: [0.6, 0, 0, x]}); });
      inRows(x0, x1, 2.6, function (x) { bag.add('glow', G.ball, '#bfefff', x, rnd(-4, 9), rnd(-16, -6), 0.14, 0.14, 0.14, {move: [0.2, 1.4, 0, x]}); bag.add('glow', G.ball, any(['#ff6a8a', '#ff9a4a', '#c86aff']), x, -5.4, rnd(-18, -8), rnd(0.5, 1.4)); });
      [[3, 5, -14], [-2.4, 1, -10]].forEach(function (s, n) { var col = NEON[(n * 2 + 1) % 6], dir = s[0] > 0 ? 1 : -1; slider(room, function (bg) { for (var i = 0; i < 8; i++) { var x = rnd(-4, 4), y = rnd(-1.2, 1.2); bg.add('glow', G.ball, col, x, y, 0, 0.6, 0.3, 0.15, {move: [0, 0.4, 0, i]}); bg.add('glow', G.cone, col, x - dir * 0.75, y, 0, 0.28, 0.4, 0.08, {rz: -dir * Math.PI / 2, move: [0, 0.4, 0, i]}); } }, s[0], x0, x1, s[1], s[2]); });
    },
    'Snow Festival': function (bag, x0, x1) {
      farPaint(bag, 'aurora', x0, x1);
      inRows(x0, x1, 4.5, function (x) { var z = rnd(-18, -9); bag.add('lit', G.cyl, '#5a3a30', x, -0.4, z, 0.25, 2, 0.25); [0, 1, 2].forEach(function (k) { bag.add('lit', G.cone, '#2a7a68', x, 1.2 + k * 0.9, z, 1.6 - k * 0.4, 1.4, 1.6 - k * 0.4); }); bag.add('glow', G.gem, any(NEON), x, rnd(1, 2.8), z + 1.2, 0.2); });
      inRows(x0, x1, 20, function (x) { bag.add('lit', G.box, '#8a5a48', x + 8, 0, -13, 5, 3.6, 4); bag.add('lit', G.cone, '#f0f6ff', x + 8, 3, -13, 4.2, 2.4, 3.6); [-1.3, 1.3].forEach(function (d) { bag.add('glow', G.box, '#ffd98a', x + 8 + d, 0.4, -10.9, 1, 1, 0.08); }); });
      inRows(x0, x1, 2, function (x) { bag.add('glow', G.gem, '#ffffff', x, rnd(-1, 10), rnd(-12, -3), 0.09, 0.09, 0.09, {move: [0.6, 0, 0, x]}); });
    },
    'Grand Stage': function (bag, x0, x1, room) {
      inRows(x0, x1, 13, function (x) {
        bag.add('lit', G.box, '#14101f', x, 3, -11, 7, 8, 0.4); for (var i = 0; i < 30; i++) bag.add('glow', G.box, NEON[(i % 5 + (i / 5 | 0) * 2) % 3], x - 2.6 + (i % 5) * 1.3, 0.2 + (i / 5 | 0) * 1.1, -10.7, 1.15, 0.8, 0.04, {move: [0, 0.14, 0, i]});
        bag.add('lit', G.cyl, '#c9d2f0', x + 6.5, 4, -10, 0.2, 14, 0.2);
      });
      var spots = [];
      for (var row = 0; row < 3; row++) { var z = -15 - row * 3.6, yy = -1 + row * 2.1; bag.add('lit', G.box, '#0e0820', (x0 + x1) / 2, yy - 3, z, x1 - x0, 6, 3); inRows(x0, x1, 2.1, function (x) { var k = Math.random(); person(bag, x + rnd(-0.3, 0.3), yy, z, 1.4, rnd(0, 6.3), k < 0.45 ? 'stick' : k < 0.75 ? 'phone' : null, 0.6); spots.push([x, yy, z]); }); }
      flashes(room, spots, 8);
    }
  };

  // the ground and ledges themselves: brighter paint and a glowing lip, so the eye finds them at once
  function at(bag, dy) { return {add: function (k, geo, col, x, y, z, sx, sy, sz, o) { bag.add(k === 'lit' ? 'padLit' : k === 'glow' ? 'padGlow' : k, geo, col, x, y + dy, z, sx, sy, sz, o); }}; }
  function drawPlat(bag, p, v) {
    var w = p.x1 - p.x0, cx = (p.x0 + p.x1) / 2, b = at(bag, 0);
    if (p.kind === 'ground') {
      b.add('lit', G.box, shade(v.f, -0.5), cx, p.y - 8, -0.3, w, 15.2, 3.4);
      b.add('lit', G.box, shade(v.f, 0.18), cx, p.y - 0.2, -0.3, w, 0.4, 3.6);
      b.add('glow', G.box, v.trim, cx, p.y - 0.12, 1.53, w, 0.24, 0.08);
      for (var x = p.x0 + 1.6; x < p.x1 - 0.8; x += 2.4) { b.add('lit', G.box, shade(v.f, -0.3), x, p.y - 1.4, 1.42, 1.6, 1.2, 0.06); b.add('glow', G.gem, v.trim, x, p.y - 3, 1.46, 0.16, 0.16, 0.06); }
      [p.x0 + 0.08, p.x1 - 0.08].forEach(function (x) { b.add('glow', G.box, '#ffffff', x, p.y - 1.5, 1.52, 0.14, 2.8, 0.08); });
    } else if (p.kind === 'bounce') {
      b.add('lit', G.cyl, '#ff3f98', cx, p.y - 0.3, 0, w / 2, 0.5, 1.3); b.add('glow', G.cyl, '#ffd23f', cx, p.y - 0.02, 0, w / 2 - 0.2, 0.08, 1.1);
      b.add('glow', G.cone, '#ffffff', cx, p.y + 0.9, 0, 0.35, 0.7, 0.35, {move: [0, 0.4, 0, p.x0]});
    } else {
      drawPad(at(bag, p.y), {x: cx, z: 0, w: w, d: 2.4, kind: p.look});
      b.add('glow', G.box, '#ffffff', cx, p.y - 0.07, 1.26, w, 0.14, 0.08);
    }
  }

  function dispose() {
    if (L && L.owned) L.owned.forEach(function (g) { g.dispose(); });
    sc.traverse(function (o) { if (o.geometry) o.geometry.dispose(); });
  }
  function buildLevel() {
    dispose();
    var v = VENUES[themes[level]], seed = (seed0 + level * 7919) >>> 0;
    L = generate(seed, level, level === lavaLevel); L.v = v; L.owned = [];
    sc = new T.Scene(); scene = sc; bits = []; banner = null;
    sc.background = new T.Color(v.sky); sc.fog = new T.Fog(v.sky, 50, 125); lights(sc, v.amb);
    // built in stretches, so only the ones on screen are drawn
    L.stretches = [];
    for (var a = -40; a < L.length + 40; a += CHUNK) {
      var g = new T.Group(), bag = new Bag(), room = {group: g, ticks: [], owned: L.owned}, b1 = Math.min(L.length + 40, a + CHUNK);
      LOOKS[v.name](bag, a, b1, room, v);
      L.plats.forEach(function (p) { var mid = (p.x0 + p.x1) / 2; if (p.kind !== 'move' && mid >= a && mid < a + CHUNK) drawPlat(bag, p, v); });
      bag.build(g, L.owned); sc.add(g); L.stretches.push({g: g, x0: a, x1: a + CHUNK, ticks: room.ticks});
    }
    L.plats.forEach(function (p) {
      if (p.kind !== 'move') return;
      var g = new T.Group(), bag = new Bag(); drawPad(at(bag, 0), {x: 0, z: 0, w: p.w, d: 2.4, kind: p.look}); at(bag, 0).add('glow', G.box, '#7ff0ff', 0, -0.08, 1.26, p.w, 0.16, 0.08); bag.build(g, L.owned); sc.add(g); p.m = g; movePlat(p);
    });
    // stars: all in one draw
    var gem = new T.OctahedronGeometry(1);
    notes = new T.InstancedMesh(gem, glow('#ffe14f'), Math.max(1, L.notes.length)); notes.frustumCulled = false; sc.add(notes); L.owned.push(gem);
    L.notes.forEach(function (n, i) { n.i = i; n.got = false; setNote(n, 0); });
    if (!L.finale) {
      var gb = new Bag(), gg = new T.Group(), ey = L.route[L.route.length - 1].y;
      [-1.9, 1.9].forEach(function (d) { gb.add('padLit', G.cyl, v.trim, d, 2.6, -0.8, 0.28, 5.2, 0.28); gb.add('padGlow', G.gem, '#ffffff', d, 5.6, -0.8, 0.45, 0.6, 0.45); });
      gb.add('padLit', G.box, v.trim, 0, 5, -0.8, 4.4, 0.4, 0.4); gb.add('padGlow', G.plane, '#7bff6a', 0, 2.4, -1.2, 3.4, 4.6, 1); gb.add('padGlow', G.cone, '#ffffff', 0, 6.4, -0.8, 0.6, 1, 0.6, {rx: Math.PI, move: [0, 0.5, 0, 0]});
      gb.build(gg, L.owned); gg.position.set(L.end + 1, ey, 0); sc.add(gg);
    }
    pals = L.fans.map(function (f, i) { var m = buildFan(i + level); m.position.set(f.x, f.y, 0); sc.add(m); return {x: f.x, y: f.y, m: m, freed: 0}; });
    foes = L.foes.map(function (f, i) { return makeFoe(f.kind, f.x, f.y, f.x0, f.x1, i); });
    shots = []; boss = null; doneAt = 0;
    lava = {state: L.flood ? 'wait' : 'done', at: L.length * (0.25 + Math.random() * 0.25), left: 10, said: 99, y: -12};
    var geo = new T.BoxGeometry(80, 10, 5); L.owned.push(geo);
    lava.mesh = new T.Mesh(geo, lavaSheet().material); lava.mesh.visible = false; sc.add(lava.mesh);
    var lip = new T.BoxGeometry(1, 0.018, 0.02); L.owned.push(lip); add(lava.mesh, lip, glow('#fff3a0'), 0, 5, 2.52, 80, 10, 1);
    players.forEach(function (p, i) { dress(p); put(p, 1 - i * 2.2, 0); });
    camX = players[0].x + 4; camY = 0; camV = 0; camD = 20; camLead = 2;
    fadeAt = t; cheer(v.name + '  ' + (level + 1) + ' / ' + LEVELS, level === LEVELS - 1 ? 'The last one! The Grand Stage!' : v.name + '! Run!');
    animate(0.001);
  }
  function setNote(n, spin) {
    var s = n.got ? 0 : 0.34;
    noteMat4.makeRotationY(spin); noteMat4.scale(noteSize.set(s, s * 1.35, s)); noteMat4.setPosition(n.x, n.y + Math.sin(spin + n.x) * 0.12, 0); notes.setMatrixAt(n.i, noteMat4);
  }
  function makeFoe(kind, x, y, x0, x1, i) {
    var m = buildDemon(kind); m.scale.setScalar(0.95); m.add(footing('#ff3048', 0.95)); sc.add(m);
    return {kind: kind, x: x, y: y, by: y, x0: x0, x1: x1, dir: i % 2 ? 1 : -1, hp: kind === 'puffer' ? 3 : 2, hit: -9, cool: 1.5 + (i % 3), seed: i * 1.7, m: m, kx: 0};
  }

  // ---------- players ----------
  function dress(p) {
    p.model = buildSinger(p.who, p.outfit); p.model.scale.setScalar(1.02); sc.add(p.model); makeTrail(p);
    p.mark = footing(SINGERS[p.who].main, 1); sc.add(p.mark);
    p.bubbleMesh = add(sc, new T.IcosahedronGeometry(1, 1), glow('#bdf3ff', 0.3), 0, 0, 0, 1.9);
    p.gift = p.gift || {}; p.shield = false; p.pets = []; p.input = p.input || {x: 0, y: 0};  // demons.js expects pets when a player leaves
  }
  function put(p, x, y) {
    p.x = x; p.y = y; p.z = 0; p.vx = p.vy = 0; p.ground = null; p.coyote = 0; p.buffer = 0; p.jumps = 1; p.dashes = 1; p.dashT = 0; p.dashCool = 0; p.pound = false; p.drop = null; p.flip = 0;
    p.swing = null; p.comboAt = 0; p.combo = 0; p.cool = 0; p.spinReady = 0; p.safe = 1.5; p.bub = null; p.bubble = 0; p.face = 1; p.yaw = 1.2; p.squash = 0; p.zipAfter = 0;
    p.safeSpot = {x: x, y: y};
  }
  function speedOf(p) { return p.easy ? 8.2 : SPEED; }
  function movePlat(p) {
    var k = 0.5 - Math.cos(t * p.speed + p.phase) * 0.5, nx = p.from + p.span * k;
    p.dx = nx - p.x0; p.x0 = nx; p.x1 = nx + p.w;
    if (p.m) p.m.position.set(nx + p.w / 2, p.y, 0);
  }
  function lavaUp() { return lava.state === 'hot' ? lava.y : -99; }
  // the platform to stand on at or behind x (never one that is under the lava)
  function behind(x) {
    var best = null, first = null;
    L.plats.forEach(function (q) {
      if (q.kind === 'move' || q.kind === 'bounce' || q.y <= lavaUp() + 0.2) return;
      if (!first || q.x0 < first.x0) first = q;
      if (q.x0 + 0.5 > x) return;
      var over = q.x1 >= x, bo = best && best.x1 >= x;
      if (!best || (over && !bo) || (over === !!bo && (over ? q.y < best.y : q.x1 > best.x1))) best = q;
    });
    return best || first;
  }
  function drySpot(s, x) {
    if (s.y > lavaUp() + 0.2) return {x: s.x, y: s.y};
    var q = behind(x); return {x: clamp(x, q.x0 + 0.8, q.x1 - 0.8), y: q.y};
  }
  function startBubble(p) {
    var dry = drySpot(p.safeSpot, p.x);
    p.bub = {phase: 'float', k: 0, x0: p.x, y0: Math.max(p.y, dry.y - 5), to: dry, wait: WAIT};
    p.bubble = 1; p.vx = p.vy = 0; p.ground = null; p.swing = null; p.pound = false; p.dashT = 0;
    if (players.length === 1) say('Pop the bubble!');
  }
  // left behind: zip up to the leader, no button needed
  function catchUp(p, lead) {
    startBubble(p); p.bub.phase = 'zip'; p.bub.lead = lead; p.bub.y0 = p.y; sfx('free');
  }
  function fall(p, sound) { if (p.bub) return; sfx(sound || 'ouch'); burst(p.x, Math.max(p.y, lavaUp()) + 0.4, 0, lava.state === 'hot' ? '#ff8a1c' : '#bdf3ff', 12); startBubble(p); }
  function friendOf(p) { for (var i = 0; i < players.length; i++) if (players[i] !== p && !players[i].bub) return players[i]; return null; }
  function pop(p, by) {
    var b = p.bub; if (!b || (b.phase === 'float' && b.k < 0.7)) return;
    var q = null;
    L.plats.forEach(function (s) { if (s.kind !== 'move' && s.kind !== 'bounce' && s.y > lavaUp() + 0.2 && p.x > s.x0 + 0.2 && p.x < s.x1 - 0.2 && s.y <= p.y + 1 && (!q || s.y > q.y)) q = s; });
    if (!q) { q = behind(p.x); p.x = clamp(p.x, q.x0 + 0.8, q.x1 - 0.8); }
    p.y = Math.max(p.y, q.y + 0.3); p.bub = null; p.bubble = 0; p.safe = 2; p.vx = p.vy = 0; p.jumps = 1; p.dashes = 1; p.safeSpot = {x: p.x, y: q.y};
    if (p.hp <= 0 || by) p.hp = by ? maxHearts(p) : Math.ceil(maxHearts(p) / 2);
    burst(p.x, p.y + 1.4, 0, '#bdf3ff', 20); sfx('free'); if (by) cheer('Great rescue!');
  }
  function float_(p, dt) {
    var b = p.bub, friend = friendOf(p), e;
    if (b.phase === 'zip') {
      if (players.indexOf(b.lead) < 0 || b.lead.bub) { b.phase = 'wait'; b.to = drySpot(b.to, b.to.x); return; }
      b.k = Math.min(1, b.k + dt / 0.9); e = b.k * b.k * (3 - 2 * b.k);
      var to = drySpot(b.lead.safeSpot, b.lead.x);
      p.x = b.x0 + (to.x - b.x0) * e; p.y = b.y0 + (to.y + 1.2 - b.y0) * e + Math.sin(e * Math.PI) * 4;
      if (b.k >= 1) { p.x = to.x; p.y = to.y + 0.3; pop(p); p.zipAfter = t + 0.3; }
    } else if (b.phase === 'float') {
      b.k = Math.min(1, b.k + dt / 1.1);
      e = b.k * b.k * (3 - 2 * b.k); var over = Math.max(b.y0, b.to.y) + 3;
      p.x = b.x0 + (b.to.x - b.x0) * e; p.y = e < 0.5 ? b.y0 + (over - b.y0) * e * 2 : over + (b.to.y + 1.4 - over) * (e * 2 - 1);
      if (b.k >= 1) b.phase = 'wait';
    } else if (friend) {  // with a friend about, the bubble goes to them
      var dx = friend.x - p.x, dy = friend.y + 0.3 - p.y, d = Math.hypot(dx, dy) || 1, sp = d > 12 ? d * 1.5 : 5;
      b.wait -= dt; if (b.wait < WAIT - 1.5 || d > 14) { p.x += dx / d * Math.min(d, sp * dt); p.y += dy / d * Math.min(d, sp * dt); }
      if (d < 1.8) pop(p, friend);
    } else if (b.phase === 'wait') {
      b.wait -= dt; p.y = Math.max(b.to.y + 1.4, lavaUp() + 1.5) + Math.sin(t * 4) * 0.2;
      if (b.wait <= 0) { b.phase = 'home'; b.x0 = p.x; b.k = 0; b.time = clamp(p.x / 22, 3, 14); say('Floating back!'); }
    } else {  // drifting back towards the start, slowly enough to pop wherever you like
      b.k = Math.min(1, b.k + dt / b.time); p.x = b.x0 * (1 - b.k);
      p.y += (behind(p.x).y + 3 + Math.sin(t * 4) * 0.25 - p.y) * Math.min(1, 3 * dt);
      if (b.k >= 1) pop(p);
    }
  }

  // ---------- moves ----------
  function jump(p, v, again) {
    p.vy = v; p.ground = null; p.coyote = 0; p.buffer = 0; p.squash = 0.18; p.cut = !again; p.pound = false;
    sfx('jump'); if (again) { p.flip = t; burst(p.x, p.y + 0.3, 0, SINGERS[p.who].blade, 7); }
  }
  function dash(p) {
    if (p.bub || p.dashCool > 0 || p.dashes < 1) return;
    var i = p.input.x; if (Math.abs(i) > 0.35) p.face = i > 0 ? 1 : -1;
    p.dashT = 0.18; p.dashCool = 0.45; p.safe = Math.max(p.safe, 0.3); if (!p.ground) p.dashes--; p.pound = false; sfx('slash'); burst(p.x - p.face * 0.6, p.y + 1.2, 0, SINGERS[p.who].main, 8);
  }
  function swing(p) {
    if (p.bub || p.cool > 0) return;
    p.combo = t - p.comboAt < 0.4 ? (p.combo + 1) % 3 : 0;
    var dur = p.combo === 2 ? 0.34 : 0.22; p.swing = {at: t, dur: dur, kind: p.combo, hit: []}; p.cool = dur + (p.combo === 2 ? 0.14 : 0.02); p.comboAt = t + p.cool; sfx(p.combo === 2 ? 'spin' : 'slash');
  }
  function ring(x, y, color, size) { var m = add(sc, RING, glow(color), x, y, 0, 0.5); m.rotation.x = -Math.PI / 2; bits.push({m: m, ring: size, life: 0.35, max: 0.35}); }
  function special(p) {
    if (p.bub) return;
    if (meter >= 1) { golden_(); return; }
    if (!p.ground && p.coyote <= 0) { p.pound = true; p.vy = -30; p.vx = 0; p.dashT = 0; sfx('spin'); return; }
    if (t < p.spinReady) return;
    p.spinReady = t + 1.2; p.safe = Math.max(p.safe, 0.6); p.swing = {at: t, dur: 0.45, kind: 2, hit: [], wide: true}; p.cool = 0.5; sfx('spin'); ring(p.x, p.y + 0.6, SINGERS[p.who].blade, 4);
    shots.forEach(function (s) { if (Math.hypot(s.x - p.x, s.y - p.y - 1) < 4) s.life = 0; });
  }
  function golden_() {
    meter = 0; chorusAt = t; sfx('chorus'); cheer('★ GOLDEN SONG ★', 'Golden song!');
    shots.forEach(function (s) { s.life = 0; });
    foes.slice().forEach(function (d) { if (Math.abs(d.x - camX) < 22) damage_(d, 9); });
    if (boss) damage_(boss, boss.max * 0.2);
    players.forEach(function (p) { if (p.bub) { if (p.bub.phase !== 'zip') { p.bub.k = 1; p.bub.phase = 'wait'; pop(p, p); } } else p.hp = maxHearts(p); });
  }
  function damage_(d, n) {
    d.hp -= n; d.hit = t;
    if (d.hp > 0) return;
    if (d === boss) { burst(d.x, d.y + 2.5, 0, null, 90); sc.remove(d.m); boss = null; sfx('chorus'); shots.forEach(function (s) { s.life = 0; }); foes.forEach(function (e) { burst(e.x, e.y + 1, 0, null, 5); sc.remove(e.m); }); foes = []; doneAt = t; cheer('YOU SAVED THE SHOW!'); return; }
    var i = foes.indexOf(d); if (i < 0) return;
    foes.splice(i, 1); sc.remove(d.m); burst(d.x, d.y + 1, 0, null, 14); sfx('pop');
    var before = meter; meter = Math.min(1, meter + 0.08);
    if (meter === 1 && before < 1) cheer('GOLDEN SONG READY!', 'Golden song ready! Press B!');
  }
  function targets_() { return boss ? foes.concat([boss]) : foes; }
  function free_(f) {
    f.freed = t; f.m.userData.bubble.visible = false; burst(f.x, f.y + 1, 0, '#bdf3ff', 14); sfx('free'); meter = Math.min(1, meter + 0.1); cheer('Fan saved!', '');
    players.forEach(function (p) { if (p.hp < maxHearts(p) && !p.bub) p.hp++; });
  }
  function ouch(p, from) {
    hurt(p); p.vx = from * 8; p.vy = 7;
    if (p.hp <= 0 && !p.bub) startBubble(p);
  }

  function movePlayer(p, dt) {
    var i = p.input;
    var x = i.x || 0; x = Math.abs(x) < 0.3 ? 0 : p.easy ? Math.sign(x) : clamp(x * 1.15, -1, 1);
    var down = i.y > 0.6;
    if (p.ground && p.ground.kind === 'move') p.x += p.ground.dx;
    if (p.dashT > 0) { p.dashT -= dt; p.vx = p.face * 22; p.vy = 0; }
    else if (p.pound) { p.vx = 0; p.vy = -30; }
    else {
      var goal = x * speedOf(p), acc = (p.ground ? 90 : 60) * dt;
      p.vx += clamp(goal - p.vx, -acc, acc);
      if (x) p.face = x > 0 ? 1 : -1;
      // letting go of A early makes a smaller hop (Easy Step always gets the full jump)
      if (p.cut && !p.easy && !i.a && p.vy > 6) { p.vy *= 0.55; p.cut = false; }
      p.vy -= (p.vy > 0 ? GRAV : FALL) * dt; p.vy = Math.max(p.vy, -24);
    }
    p.coyote -= dt; p.buffer -= dt; p.dashCool -= dt;
    if (p.buffer > 0 && (p.ground || p.coyote > 0)) {
      if (down && p.ground && p.ground.kind === 'ledge') { p.drop = p.ground; p.ground = null; p.buffer = 0; p.coyote = 0; }  // down and A drops through a ledge
      else jump(p, JUMP);
    }
    var ox = p.x, oy = p.y;
    p.x = clamp(p.x + p.vx * dt, -6, L.finale ? L.arena.x1 : L.length - 1);
    p.y += p.vy * dt;
    // the sides of the ground are walls; a near miss is pulled up on top
    var grab = p.easy ? 1.1 : 0.7;
    L.plats.forEach(function (q) {
      if (q.kind !== 'ground' || p.x < q.x0 - 0.35 || p.x > q.x1 + 0.35 || p.y >= q.y - 0.02) return;
      if (p.y > q.y - grab && p.vy <= 2) { p.y = q.y; p.vy = 0; }
      else if (ox <= q.x0 - 0.3) { p.x = q.x0 - 0.36; p.vx = 0; } else if (ox >= q.x1 + 0.3) { p.x = q.x1 + 0.36; p.vx = 0; }
    });
    var was = p.ground; p.ground = null;
    if (p.vy <= 0) {
      var land = null;
      L.plats.forEach(function (q) {
        var lip = q.kind === 'ground' ? 0.35 : p.easy ? 0.6 : 0.4;
        if (q === p.drop || p.x < q.x0 - lip || p.x > q.x1 + lip) return;
        var slack = q.kind === 'move' ? 0.12 : 0.02;
        if (oy >= q.y - slack && p.y <= q.y + 0.001 && (!land || q.y > land.y)) land = q;
      });
      if (land) {
        p.y = land.y;
        if (land.kind === 'bounce') { p.vy = 22; p.cut = false; p.jumps = 1; p.dashes = 1; p.pound = false; sfx('gift'); burst(p.x, p.y, 0, '#ffd23f', 8); }
        else {
          if (!was) { p.squash = 0.14; if (p.vy < -14) burst(p.x, p.y + 0.1, 0, '#ffffff', 4); }
          if (p.pound) { p.pound = false; ring(p.x, p.y + 0.3, SINGERS[p.who].blade, 3.4); sfx('hit'); targets_().slice().forEach(function (d) { if (Math.abs(d.x - p.x) < 3.4 && Math.abs(d.y - p.y) < 2) damage_(d, 3); }); }
          p.vy = 0; p.ground = land; p.jumps = 1; p.dashes = 1; p.drop = null;
          if (land.kind !== 'move' && p.x > land.x0 + 0.6 && p.x < land.x1 - 0.6 && land.y > lavaUp() + 0.2) p.safeSpot = {x: p.x, y: land.y};
        }
      }
    }
    if (was && !p.ground && p.vy <= 0 && !p.drop) p.coyote = p.easy ? 0.22 : 0.12;
    if (p.drop && p.y < p.drop.y - 0.5) p.drop = null;
    if (p.y < PIT) return fall(p, 'ouch');
    if (lava.state === 'hot' && p.y < lava.y - 0.25) return fall(p, 'ouch');

    // swords
    if (p.easy && p.cool <= 0) {
      var near = null; targets_().forEach(function (d) { if (Math.abs(d.x - p.x) < (d === boss ? 3.6 : 2.4) && d.y - p.y < 2 && p.y - d.y < 1.5) near = d; });
      if (near) { if (!x) p.face = near.x > p.x ? 1 : -1; swing(p); }
    }
    if (i.swing) swing(p);
    p.cool -= dt;
    var s = p.swing;
    if (s) {
      var k = (t - s.at) / s.dur;
      if (k > 0.15 && k < 0.85) {
        targets_().slice().forEach(function (d) {
          var dx = d.x - p.x, reach = (s.wide ? 3.6 : 2.6) + (d === boss ? 1.4 : 0);
          if (s.hit.indexOf(d) >= 0 || Math.abs(dx) > reach || d.y - p.y > 2.6 || p.y - d.y > (d === boss ? 4 : 2)) return;
          if (!s.wide && !p.easy && dx * p.face < -0.7) return;
          s.hit.push(d); burst(d.x - Math.sign(dx) * 0.4, d.y + 1.2, 0.5, SINGERS[p.who].blade, 5); sfx('hit'); if (d !== boss) d.kx = Math.sign(dx || p.face) * 7;
          damage_(d, s.kind === 2 ? 2 : 1);
        });
        shots.forEach(function (q) { if (q.life > 0 && Math.abs(q.x - p.x) < 2.6 && Math.abs(q.y - p.y - 1.2) < 1.8) { q.life = 0; burst(q.x, q.y, 0, '#ffffff', 4); } });
        pals.forEach(function (f) { if (!f.freed && Math.abs(f.x - p.x) < 2.8 && Math.abs(f.y - p.y) < 2) free_(f); });
      }
      if (k >= 1) p.swing = null;
    }
    // stars and friends
    L.notes.forEach(function (n) { if (!n.got && Math.abs(n.x - p.x) < 1.1 && n.y > p.y - 0.6 && n.y < p.y + 3) { n.got = true; got++; meter = Math.min(1, meter + 0.008); sfx('move'); setNote(n, 0); notes.instanceMatrix.needsUpdate = true; } });
    pals.forEach(function (f) { if (!f.freed && Math.abs(f.x - p.x) < 1.3 && Math.abs(f.y - p.y) < 1.6) free_(f); });
    // bumping into demons, or landing on their heads
    targets_().slice().forEach(function (d) {
      var wide = d === boss ? 2 : 1.05, tall = d === boss ? 4 : 1.8, dx = p.x - d.x;
      if (p.bub || Math.abs(dx) > wide || p.y > d.y + tall || p.y + 2.2 < d.y + 0.2) return;
      if ((p.vy < -2 || p.pound) && p.y > d.y + tall * 0.45) { damage_(d, p.pound ? 3 : 2); if (!p.pound) { p.vy = 12; p.cut = false; p.jumps = 1; p.dashes = 1; } sfx('hit'); }
      else if (p.dashT > 0) { if (d.hit < t - 0.3) damage_(d, 2); }
      else if (p.safe <= 0 && t - d.hit > 0.3) ouch(p, Math.sign(dx || 1));
    });
  }

  function moveFoe(d, dt) {
    var near = null, best = 20;
    players.forEach(function (p) { if (!p.bub) { var k = Math.abs(p.x - d.x); if (k < best) { best = k; near = p; } } });
    var easy = players.every(function (p) { return p.easy; }), sp = (easy ? 1.6 : 2.4) + level * 0.12, still = t - d.hit < 0.25;
    if (d.kind === 'ghost') {
      if (near && !still) { d.x += clamp(near.x - d.x, -1, 1) * sp * 0.8 * dt; d.by += clamp(near.y + 0.4 - d.by, -1, 1) * sp * 0.6 * dt; }
      d.y = d.by + Math.sin(t * 2.4 + d.seed) * 0.5;
    } else {
      if (d.kind === 'puffer') {
        sp = near && best < 11 ? 0 : sp * 0.6; d.cool -= dt;
        if (d.cool <= 0 && near && best < 11 && Math.abs(near.y - d.y) < 4) { shoot(d.x, d.y + 1.1, near.x > d.x ? 1 : -1, 0, easy ? 5 : 7, '#ff7a45'); d.cool = 3.2; }
        if (near) d.dir = near.x > d.x ? 1 : -1;
      }
      if (d.kind === 'hopper') { var h = (t * 1.1 + d.seed) % 1.6; d.y = d.by + (h < 0.7 ? Math.sin(h / 0.7 * Math.PI) * 1.4 : 0); sp = h < 0.7 ? sp * 1.5 : 0; } else d.y = d.by;
      if (!still) d.x += d.dir * sp * dt;
      if (d.x < d.x0) { d.x = d.x0; d.dir = 1; } if (d.x > d.x1) { d.x = d.x1; d.dir = -1; }
      // under the lava they bob along the top of it
      if (lava.state === 'hot') d.y = Math.max(d.y, lava.y);
    }
    d.x += d.kx * dt; d.kx *= Math.max(0, 1 - dt * 7); if (d.kind !== 'ghost') d.x = clamp(d.x, d.x0, d.x1);
  }
  function shoot(x, y, dx, dy, speed, color) {
    var m = add(sc, GEM, glow(color), x, y, 0, 0.36); add(m, GEM, glow('#ffffff'), 0, 0, 0, 0.55);
    shots.push({m: m, x: x, y: y, vx: dx * speed, vy: dy * speed, life: 5});
  }
  function startBoss() {
    var a = L.arena, kind = (tour - 1) % 3, hp = 34 * (players.length > 1 ? 1.5 : 1) * (1 + Math.min(tour - 1, 4) * 0.15);
    boss = {kind: kind, x: a.x1 - 8, y: a.y, by: a.y, hp: hp, max: hp, hit: -9, cool: 2.5, turn: 0, m: buildBoss(kind), kx: 0};
    boss.m.scale.setScalar(0.85); boss.m.add(footing('#ff3048', 2.2)); sc.add(boss.m);
    cheer(BOSSES[kind].name + '!', 'Uh oh! It is ' + BOSSES[kind].name + '! Sing together!');
  }
  function moveBoss(dt) {
    var a = L.arena, b = boss, easy = players.every(function (p) { return p.easy; });
    b.x = (a.x0 + a.x1) / 2 + 7 + Math.sin(t * 0.55) * 7;
    b.y = a.y + ((t % 7) < 1 ? Math.sin((t % 7) * Math.PI) * 3.5 : 0);
    b.cool -= dt;
    if (b.cool <= 0) {
      var who = players[b.turn % players.length], dir = who.x > b.x ? 1 : -1, col = BOSSES[b.kind].shot, sp = easy ? 5 : 6.5;
      if (b.turn % 3 === 2 && foes.length < 2) foes.push(makeFoe(b.kind === 2 ? 'ghost' : 'hopper', b.x - 4, a.y, a.x0, a.x1, b.turn));
      else if (b.turn % 3 === 1) { shoot(b.x, a.y + 0.8, dir, 0, sp, col); shoot(b.x + dir * 4, a.y + 0.8, dir, 0, sp, col); }
      else [-0.12, 0.12, 0.36].forEach(function (k) { shoot(b.x, a.y + 2.4, dir, k, sp, col); });
      b.turn++; b.cool = easy ? 3 : 2.4;
    }
  }

  function lavaStep(dt) {
    var lead = Math.max.apply(null, players.map(function (p) { return p.bub ? 0 : p.x; }));
    if (lava.state === 'wait') {
      if (lead >= lava.at) { lava.state = 'count'; lava.left = 10; lava.clock = 0; lava.said = 99; lava.song = hasSong('lava'); if (lava.song) restartSong('lava'); else say('Uh oh! Get up high!'); }
    } else if (lava.state === 'count') {
      lava.clock += dt;
      var at_ = lava.song ? songTime('lava') : 0;
      lava.left = lava.clock > 13 ? 0 : 10 - (at_ > 0 ? at_ : lava.clock);
      var n = Math.ceil(lava.left);
      if (!lava.song && n >= 1 && n <= 5 && n < lava.said) { lava.said = n; say(String(n)); sfx('alarm'); }
      if (lava.left <= 0) { lava.state = 'hot'; lava.left = 20; lava.y = -6; lava.mesh.visible = true; sfx('lava'); cheer('THE FLOOR IS LAVA!', 'The floor is lava! Climb!'); }
    } else if (lava.state === 'hot') {
      lava.left -= dt;
      lava.y = lava.left > 0 ? Math.min(LAVA_Y, lava.y + dt * 10) : lava.y - dt * 5;
      if (lava.y < -8) { lava.state = 'done'; lava.mesh.visible = false; cheer('Phew! All clear!'); sfx('gift'); }
    }
  }

  function update(dt) {
    if (!L) return;
    L.plats.forEach(function (p) { if (p.kind === 'move') movePlat(p); });
    if (!doneAt) players.forEach(function (p) {
      p.safe -= dt; p.squash -= dt;
      if (p.bubble && !p.bub) startBubble(p);
      if (p.bub) float_(p, dt); else movePlayer(p, dt);
    });
    // one screen for two: whoever is left far behind zips up to the leader
    if (!doneAt && players.length > 1 && !players[0].bub && !players[1].bub) {
      var a = players[0], b = players[1];
      if (Math.abs(a.x - b.x) > 20 || Math.abs(a.y - b.y) > 12) {
        var last = a.x < b.x ? a : b, lead = last === a ? b : a;
        if (t >= last.zipAfter) catchUp(last, lead);
      }
    }
    foes.forEach(function (d) { if (Math.abs(d.x - camX) < 26) moveFoe(d, dt); });
    if (L.arena && !boss && !doneAt && players.some(function (p) { return !p.bub && p.x > L.arena.x0 + 4; })) startBoss();
    if (boss) moveBoss(dt);
    shots.forEach(function (s) {
      s.life -= dt; s.x += s.vx * dt; s.y += s.vy * dt;
      players.forEach(function (p) { if (s.life > 0 && !p.bub && p.safe <= 0 && Math.abs(p.x - s.x) < 0.7 && s.y > p.y + 0.1 && s.y < p.y + 2.4) { ouch(p, Math.sign(s.vx || 1)); s.life = 0; } });
    });
    shots = shots.filter(function (s) { if (s.life > 0) return true; sc.remove(s.m); return false; });
    if (L.flood && !doneAt) lavaStep(dt);
    // the gate: anyone through it finishes the level for the band
    if (!L.finale && !doneAt && players.some(function (p) { return !p.bub && p.x >= L.end; })) {
      doneAt = t; shots.forEach(function (s) { s.life = 0; }); sfx('gift'); cheer('You made it!', level === LEVELS - 2 ? 'You made it! One more!' : 'You made it!');
      if (lava.state === 'count' || lava.state === 'hot') { lava.state = 'done'; lava.mesh.visible = false; }
    }
    if (doneAt && t - doneAt > 2.4) {
      if (L.finale) { saved.tours++; keep(); screen = 'win'; screenAt = t; sfx('chorus'); say('You did it! The tour is saved!' + (saved.tours < OUTFITS.length ? ' You won a new jacket!' : '')); }
      else { level++; players.forEach(function (p) { p.hp = Math.max(p.hp, maxHearts(p) - 1); }); buildLevel(); }
    }
  }

  function groundUnder(x, y) { var best = null; L.plats.forEach(function (q) { if (x >= q.x0 - 0.3 && x <= q.x1 + 0.3 && q.y <= y + 0.1 && (best === null || q.y > best)) best = q.y; }); return best; }
  // one camera for both: it pulls back with speed, eases in when things slow down, and widens to hold them both
  function aimRun(dt) {
    var live = players.filter(function (p) { return !p.bub; }); if (!live.length) live = players;
    var mx = 0, my = 0, fast = 0, spreadX = 0, spreadY = 0;
    live.forEach(function (p) { mx += p.x / live.length; my += (p.bub ? p.bub.to.y : clamp(p.y, p.safeSpot.y - 1, p.safeSpot.y + 4)) / live.length; if (!p.bub) fast = Math.max(fast, Math.min(SPEED, Math.abs(p.vx))); });
    if (live.length > 1) { spreadX = Math.abs(live[0].x - live[1].x); spreadY = Math.abs(live[0].y - live[1].y); }
    camV += (fast - camV) * Math.min(1, dt * (fast > camV ? 1.5 : 0.7));
    var want = 16.5 + 6.5 * camV / SPEED;
    if (live.length > 1) want = Math.max(want, (spreadX / 2 + 4.5) / 0.647, 20 + Math.max(0, spreadY - 4) * 1.3);
    if (boss) want = Math.max(want, 24);
    camD += clamp((clamp(want, 16.5, 31) - camD) * Math.min(1, dt * (want > camD ? 3 : 1.4)), -8 * dt, 9 * dt);
    camLead += ((live.length === 1 && !live[0].bub ? live[0].face * 2.5 : 1.5) - camLead) * Math.min(1, dt * 2);
    var goal = mx + camLead;
    if (Math.abs(goal - camX) > 45) camX = goal;
    camX += (goal - camX) * Math.min(1, dt * 6); camY += (Math.max(-1, my) - camY) * Math.min(1, dt * 4);
    if (camera.fov !== 40) { camera.fov = 40; camera.updateProjectionMatrix(); }
    camera.position.set(camX, camY + 2.2 + camD * 0.19, camD); camera.lookAt(camX, camY + 2.2, 0);
  }
  function animate(dt) {
    if (!L) return;
    CLOCK.value = t;
    aimRun(dt);
    L.stretches.forEach(function (s) { s.g.visible = s.x1 > camX - 55 && s.x0 < camX + 55; if (s.g.visible) s.ticks.forEach(function (f) { f(t); }); });
    L.notes.forEach(function (n) { if (!n.got && Math.abs(n.x - camX) < 28) setNote(n, t * 3); }); notes.instanceMatrix.needsUpdate = true;
    if (lava.mesh.visible) lava.mesh.position.set(camX, lava.y - 5, -0.3);
    players.forEach(function (p) {
      var m = p.model, b = !!p.bub, run = !b && p.ground && Math.abs(p.vx) > 1 && !p.swing;
      m.position.set(p.x, p.y + (b ? Math.sin(t * 3) * 0.15 : 0), 0);
      var want = p.face > 0 ? 1.2 : -1.2; p.yaw += (want - p.yaw) * Math.min(1, dt * 18); m.rotation.y = p.yaw;
      pose(p, run, p.swing ? (t - p.swing.at) / p.swing.dur : 0);
      var u = m.userData;
      if (!p.ground && !b && !p.swing) u.legs.forEach(function (l, i) { l.thigh.rotation.x = i ? 0.35 : -1; l.shin.rotation.x = i ? 0.5 : 1.3; });
      if (p.flip && t - p.flip < 0.36 && !p.swing) u.body.rotation.y = (t - p.flip) / 0.36 * TAU;
      if (p.dashT > 0) u.torso.rotation.x = 0.7;
      if (p.pound) u.body.rotation.y = t * 22;
      var sq = p.squash > 0 ? p.squash * 1.2 : 0; m.scale.set(1.02 * (1 + sq * 0.6), 1.02 * (1 - sq), 1.02 * (1 + sq * 0.6));
      trail(p, dt, run);
      m.visible = b || p.safe <= 0 || !!p.swing || (t * 14 | 0) % 2 === 0;
      var gy = b ? null : groundUnder(p.x, p.y); p.mark.visible = gy !== null; if (gy !== null) p.mark.position.set(p.x, gy, 0);
      p.bubbleMesh.visible = b; p.bubbleMesh.position.set(p.x, p.y + 1.6, 0); p.bubbleMesh.rotation.y = t * 0.7;
    });
    targets_().forEach(function (d) {
      d.m.visible = Math.abs(d.x - camX) < 28; if (!d.m.visible) return;
      var u = d.m.userData, hurtNow = t - d.hit < 0.15, w = Math.sin(t * 9 + (d.seed || 0));
      d.m.position.set(d.x, d.y, 0);
      if (d === boss) { d.m.rotation.y = -0.9; u.body.scale.setScalar(hurtNow ? 1.07 : 1); u.arms[0].rotation.x = -0.5 - Math.sin(t * 6) * 0.7; u.arms[1].rotation.x = -0.5 + Math.sin(t * 6) * 0.7; return; }
      d.m.rotation.y = d.dir * 0.9;
      u.body.scale.set(hurtNow ? 1.2 : 1, hurtNow ? 0.82 : 1, hurtNow ? 1.2 : 1);
      if (u.legs) { u.legs[0].rotation.x = w * 0.7; u.legs[1].rotation.x = -w * 0.7; u.arms[0].rotation.x = -0.7 - w * 0.5; u.arms[1].rotation.x = -0.7 + w * 0.5; }
      else if (d.kind !== 'hopper') u.body.position.y = Math.sin(t * 3 + d.seed) * 0.15;
    });
    pals.forEach(function (f) { f.m.visible = Math.abs(f.x - camX) < 28; f.m.position.set(f.x, f.y + (f.freed ? Math.abs(Math.sin((t - f.freed) * 7)) * 0.6 : 0.3 + Math.sin(t * 2 + f.x) * 0.2), 0); });
    shots.forEach(function (s) { s.m.position.set(s.x, s.y, 0); s.m.rotation.y += dt * 6; });
    if (screen === 'win' && t >= nextPop) { nextPop = t + 0.3; burst(camX + rnd(-12, 12), camY + rnd(4, 9), -3, any(NEON), 14); }
    bits.forEach(function (b) {
      b.life -= dt;
      if (b.ring) b.m.scale.setScalar(0.5 + (1 - b.life / b.max) * b.ring);
      else { b.vy -= 20 * dt; b.m.position.x += b.vx * dt; b.m.position.y += b.vy * dt; b.m.position.z += b.vz * dt * 0.5; b.m.rotation.x += dt * 9; }
    });
    bits = bits.filter(function (b) { if (b.life > 0) return true; sc.remove(b.m); return false; });
  }

  function draw() {
    if (!L) return;
    players.forEach(function (p, i) {
      var x = i ? W - 30 : 30, al = i ? 'right' : 'left', h = '';
      text(SINGERS[p.who].name, x, 34, 32, '#fff', al);
      for (var k = 0; k < maxHearts(p); k++) h += k < p.hp ? '♥' : '♡';
      text(h, x, 74, 38, '#ff4fa3', al);
      if (p.bub && p.bub.phase !== 'zip' && (p.bub.phase !== 'float' || p.bub.k > 0.7)) {
        var bx = players.length > 1 ? (i ? 960 : 320) : W / 2;
        text('Press A to pop!', bx, 190 + Math.sin(t * 6) * 4, 44);
        if (p.bub.phase !== 'home') { c.beginPath(); c.arc(bx, 250, 28, -1.571, -1.571 + 6.283 * Math.max(0, p.bub.wait / WAIT)); c.lineWidth = 11; c.strokeStyle = '#7fd8ff'; c.stroke(); }
      }
    });
    box(W / 2 - 200, 20, 400, 30, '#1a0b3b', '#fff');
    if (meter > 0.06) box(W / 2 - 196, 24, 392 * meter, 22, meter >= 1 ? ['#ffd23f', '#fff3a0'][(t * 6 | 0) % 2] : '#ffb000');
    text(meter >= 1 ? 'PRESS B!' : '★ ' + got, W / 2, 74, 28, '#ffd23f');
    text((level + 1) + ' / ' + LEVELS, W / 2 - 260, 36, 28, '#7ff0ff');
    if (boss) { box(340, 660, 600, 30, '#1a0b3b', '#fff'); if (boss.hp / boss.max > 0.04) box(344, 664, 592 * boss.hp / boss.max, 22, '#ff4fa3'); text(BOSSES[boss.kind].name, W / 2, 638, 28); }
    else if (!L.finale) { box(440, 686, 400, 14, '#1a0b3b'); players.forEach(function (p) { c.fillStyle = SINGERS[p.who].main; c.beginPath(); c.arc(446 + 388 * clamp(p.x / L.end, 0, 1), 693, 13, 0, 6.3); c.fill(); }); text('🏁', 866, 690, 30); }
    if (lava.state === 'count' && lava.left <= 10) {
      var left = Math.max(1, Math.ceil(lava.left)), r0 = 62 + Math.sin(t * 12) * 7;
      if (left <= 3) { c.fillStyle = 'rgba(224,48,60,' + (0.1 + 0.1 * Math.abs(Math.sin(t * 8))) + ')'; c.fillRect(0, 0, W, H); }
      c.beginPath(); for (var sp = 0; sp < 32; sp++) { var ang = sp / 32 * Math.PI * 2 + t, rr = sp % 2 ? r0 : r0 + 24; c.lineTo(W - 120 + Math.cos(ang) * rr, 220 + Math.sin(ang) * rr); }
      c.closePath(); c.fillStyle = left <= 3 ? '#e0303c' : '#ff8a1c'; c.fill(); c.lineWidth = 7; c.strokeStyle = '#1a0b3b'; c.stroke();
      text(String(left), W - 120, 223, 70);
    }
    if (banner && t - banner.at < 2.4) text(banner.text, W / 2, 130, 50, '#ffd23f');
    if (t - chorusAt < 1) { c.fillStyle = 'rgba(255,214,63,' + (1 - (t - chorusAt)) * 0.45 + ')'; c.fillRect(0, 0, W, H); }
    if (level === 0 && players[0].x < 14) text('A jump (twice!)    X slash    Y dash    B spin / stomp', W / 2, 640, 28, '#fff');
  }

  // six places: five off the deck (the ones not seen lately first), then the Grand Stage
  function pickThemes() {
    var stageAt = roomNamed('Grand Stage'), list = [];
    var deck = (saved.runDeck || []).filter(function (n) { var i = roomNamed(n); return i >= 0 && i !== stageAt; });
    while (list.length < LEVELS - 1) {
      if (!deck.length) deck = shuffle(VENUES.map(function (v) { return v.name; }).filter(function (n) { var i = roomNamed(n); return i !== stageAt && list.indexOf(i) < 0; }));
      var next = roomNamed(deck.shift()); if (list.indexOf(next) < 0) list.push(next);
    }
    saved.runDeck = deck; keep(); list.push(stageAt); return list;
  }
  function start() {
    screen = 'run'; screenAt = t; level = 0; got = 0; meter = 0; seed0 = (Math.random() * 4294967296) >>> 0;
    themes = pickThemes(); lavaLevel = 1 + (Math.random() * (LEVELS - 2) | 0);  // never the first, never the boss
    players.forEach(function (p) { p.gift = {}; p.hp = maxHearts(p); });
    buildLevel();
  }
  return {
    start: start, update: update, animate: animate, draw: draw,
    scene: function () { return sc; },
    press: function (p, k) {
      if (doneAt || !p.model) return;
      if (p.bub) { if (k === 'a' && p.bub.phase !== 'zip') pop(p); return; }
      if (k === 'a') {
        if (p.ground || p.coyote > 0) p.buffer = 0.14;
        else if (p.jumps > 0) { p.jumps--; p.pound = false; jump(p, DOUBLE, true); }
        else p.buffer = 0.14;
      } else if (k === 'swing') swing(p);
      else if (k === 'b') special(p);
      else if (k === 'y' || k === 'r') dash(p);
    },
    join: function (p) {
      var o = players[0];
      p.gift = {}; p.hp = maxHearts(p); dress(p); put(p, o.x, o.safeSpot.y); p.safeSpot = {x: o.safeSpot.x, y: o.safeSpot.y}; catchUp(p, o);
    },
    leave: function (p) { [p.model, p.mark, p.bubbleMesh, p.trail && p.trail.mesh].forEach(function (m) { if (m) sc.remove(m); }); },
    song: function () {
      if (lava.state === 'count' || lava.state === 'hot') return 'lava';
      if (doneAt || screen !== 'run') return 'calm';
      return boss && hasSong('boss') ? 'boss' : 'action';
    },
    // for the tests
    debug: {generate: generate, level: function () { return L; }, state: function () { return {level: level, lavaLevel: lavaLevel, lava: lava, foes: foes, boss: boss, themes: themes, done: doneAt, camD: camD, camX: camX}; },
      go: function (i, theme, flood) { level = i; themes[i] = theme; lavaLevel = flood ? i : -1; buildLevel(); }}
  };
})();
