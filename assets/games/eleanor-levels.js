// The playroom and five levels. y is the height of a platform's top. Path runs from the start to the cage.
var THEMES = {
  hub: {top: '#8f7bff', low: '#ffd9ec', ground: '#ffb3c9', side: '#d9668f', accent: ['#ffd23f', '#4cc9f0', '#8ac926'], tune: 0},
  l1: {top: '#3d9bff', low: '#d8f4ff', ground: '#74d957', side: '#c98a4b', accent: ['#ff595e', '#ffca3a', '#4cc9f0', '#9b5de5'], tune: 1},
  l2: {top: '#57c7f5', low: '#f0fdff', ground: '#f2fbff', side: '#8ad7ee', accent: ['#ffd23f', '#ff8fc7', '#7ee0c3'], tune: 2, water: '#35b6e8'},
  l3: {top: '#ff9ecf', low: '#fff1d6', ground: '#f4c27a', side: '#b8733f', accent: ['#ff6fb5', '#7ee0c3', '#fff3b0', '#c9a0ff'], tune: 3},
  l4: {top: '#27336e', low: '#c58fd6', ground: '#ffa8a8', side: '#8d6ab8', accent: ['#ffd23f', '#7ee0c3', '#8ab4ff', '#ff8fc7'], tune: 4},
  l5: {top: '#2a1a55', low: '#ff9a76', ground: '#9d8cf0', side: '#54438f', accent: ['#ffd23f', '#ff595e', '#4cc9f0'], tune: 5}
};

function Level(id) { this.id = id; this.theme = THEMES[id]; this.solids = []; this.path = []; this.stars = []; this.enemies = []; this.decor = []; this.kill = -14; }
// x, top, z, width, depth
Level.prototype.box = function (x, y, z, w, d, o) {
  var s = {x: x, y: y, z: z, w: w, d: d, h: 1.6};
  for (var k in o) s[k] = o[k];
  this.solids.push(s); return s;
};
Level.prototype.step = function (x, y, z, w, d, o) { var s = this.box(x, y, z, w, d, o); this.path.push(s); return s; };
Level.prototype.foe = function (type, s, dx, dz) { this.enemies.push({type: type, x: s.x + dx, z: s.z + dz, home: s}); };

var LEVELS = {
  l1: function () {
    var L = new Level('l1'), a = L.step(0, 0, 0, 24, 24, {h: 3});
    var b = L.step(0, 0, -19, 8, 8); L.step(0, 1.4, -29, 8, 8); L.step(0, 2.8, -38, 7, 7);
    var e = L.step(0, 2.8, -54, 20, 18, {h: 3});
    L.step(16, 3.6, -54, 6, 6); L.step(25, 4.8, -54, 6, 6);
    var goal = L.step(38, 5, -55, 14, 14, {h: 3});
    L.box(-17, 0, 0, 6, 6); var tower = L.box(-17, 4.4, -1.5, 3, 3, {h: 4.4});
    var side = L.box(-15, 2.8, -54, 6, 6);
    L.foe('teeth', a, 6, -5); L.foe('teeth', a, -7, 3); L.foe('bunny', e, -5, -3); L.foe('teeth', e, 5, 2); L.foe('sock', goal, -3, 3);
    L.stars = [[0, 4.6, -29], [side.x, 4.6, side.z], [tower.x, 6.2, tower.z], [25, 9.2, -54]];
    L.spawn = [0, 0, 7]; L.cage = [42, 5, -57]; L.doll = 'pip';
    return L;
  },
  l2: function () {
    var L = new Level('l2'), a = L.step(0, 0, 0, 18, 16, {h: 2});
    L.kill = -3;
    L.step(0, 0, -14, 6, 6, {duck: true, move: {x: 4, t: 7}});
    var b = L.step(0, 0.5, -24, 8, 8);
    L.step(0, 0.5, -34, 6, 6, {duck: true, move: {z: 1.4, t: 6}});
    var d = L.step(0, 1, -46, 16, 14, {h: 3});
    L.step(0, 1, -57.4, 8.4, 8.4, {bubble: true, move: {y: 5, t: 10, up: true}});
    var e = L.step(0, 6, -68, 10, 10, {h: 8});
    L.step(-11.5, 6, -68, 6, 6, {h: 8});
    var goal = L.step(-25, 6, -68, 14, 14, {h: 8});
    var side = L.box(14, 1, -46, 6, 6, {duck: true, move: {z: 3, t: 8}});
    var tower = L.box(-6, 4.4, 4, 3, 3, {h: 4.4});
    L.foe('sock', a, 5, -3); L.foe('bunny', d, -4, -2); L.foe('sock', d, 4, 2); L.foe('bunny', e, 2, -2); L.foe('teeth', goal, 3, 3);
    L.stars = [[0, 2.4, -24], [14, 3, -46], [tower.x, 6.2, tower.z], [-11.5, 10, -68]];
    L.spawn = [0, 0, 5]; L.cage = [-29, 6, -70]; L.doll = 'mimi';
    return L;
  },
  l3: function () {
    var L = new Level('l3'), a = L.step(0, 0, 0, 22, 18, {h: 3});
    L.step(0, 0.8, -14.5, 7, 7, {round: true}); L.step(0, 1.8, -23, 6, 6, {round: true});
    var b = L.step(0, 2, -36, 14, 13, {h: 4});
    L.step(0, 2.5, -39.5, 4.5, 4.5, {bounce: true, round: true, h: 0.5});
    var c = L.step(0, 8, -49, 10, 10, {h: 10});
    L.step(11, 8.8, -49, 5, 5, {round: true}); L.step(19.5, 9.8, -49, 5, 5, {round: true});
    var goal = L.step(32.5, 10, -49, 14, 14, {h: 12});
    L.box(-14, 0, -2, 4, 4, {bounce: true, round: true, h: 1}); var shelf = L.box(-20, 6, -2, 5, 5);
    var side = L.box(-12, 2.8, -36, 5, 5, {round: true});
    L.foe('teeth', a, 6, -4); L.foe('bunny', a, -6, -3); L.foe('vac', b, -3, 2); L.foe('jack', c, 3, -2); L.foe('sock', goal, -3, 3); L.foe('teeth', goal, 2, -4);
    L.stars = [[0, 3.6, -23], [-12, 4.6, -36], [shelf.x, 7.8, shelf.z], [19.5, 14, -49]];
    L.spawn = [0, 0, 5]; L.cage = [36, 10, -51]; L.doll = 'juni';
    return L;
  },
  l4: function () {
    var L = new Level('l4'), a = L.step(0, 0, 0, 22, 22, {h: 3}), i, cz = -30, steps = [];
    for (i = 0; i < 9; i++) {  // pillows spiralling up the fort
      var an = Math.PI / 2 - i * 0.7;
      steps.push(L.step(Math.cos(an) * 13, 1.3 * (i + 1), cz + Math.sin(an) * 13, 6, 6, {round: i % 2 === 1, pillow: true}));
    }
    var goal = L.step(0, 12.6, cz, 13, 13, {h: 15, round: true});
    var mid = steps[3], out = 1 + 11 / 13;
    var isle = L.box(mid.x * out, mid.y, cz + (mid.z - cz) * out, 7, 7);
    L.box((mid.x + isle.x) / 2, mid.y, (mid.z + isle.z) / 2, 3, 3, {h: 0.6});
    var tower = L.box(8, 4.4, 6, 3, 3, {h: 4.4});
    L.foe('bunny', a, 6, -4); L.foe('jack', a, -6, -6); L.foe('teeth', isle, 0, 0); L.foe('bunny', goal, 3, 3); L.foe('vac', goal, -3, 1);
    L.stars = [[steps[1].x, steps[1].y + 1.8, steps[1].z], [isle.x, isle.y + 1.8, isle.z - 2], [tower.x, 6.2, tower.z], [steps[6].x, steps[6].y + 4.4, steps[6].z]];
    L.spawn = [0, 0, 7]; L.cage = [0, 12.6, cz - 3]; L.doll = 'coco';
    return L;
  },
  l5: function () {
    var L = new Level('l5');
    L.step(0, 0, 29, 12, 12, {h: 3});
    var arena = L.step(0, 0, 0, 40, 40, {h: 4});
    [[-14, -12], [14, -12], [-14, 8], [14, 8]].forEach(function (p, i) { L.box(p[0], 1.8, p[1], 5, 5, {h: 1.8}); if (i < 2) L.box(p[0], 4.4, p[1] - 1, 2.6, 2.6, {h: 4.4}); });
    L.foe('teeth', arena, -9, 10); L.foe('teeth', arena, 9, 10); L.foe('jack', arena, 0, -16);
    L.stars = [[0, 2, 29], [-14, 6.4, -13], [14, 6.4, -13], [14, 3.8, 8]];
    L.spawn = [0, 0, 32]; L.cage = [0, 0, -13]; L.boss = {x: 0, z: -2};
    return L;
  },
  hub: function () {
    var L = new Level('hub');
    L.step(0, 0, 0, 44, 36, {h: 3});
    L.spawn = [0, 0, 9];
    return L;
  }
};
var ORDER = ['l1', 'l2', 'l3', 'l4', 'l5'];
var TITLES = {hub: 'The Playroom', l1: 'Toy Box Gardens', l2: 'Bathtub Bay', l3: 'Candy Kitchen', l4: 'Blanket Fort Mountain', l5: 'Claw Machine Castle'};
