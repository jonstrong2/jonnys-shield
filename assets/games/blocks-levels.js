// Six short levels. Each is laid out left to right: x is along, y is up.
// ground(length, top) is solid earth, gap(length) is a drop, ledge(x, y, width) can be jumped up through.
function makeLevel(n) {
  var L = {ground: [], ledges: [], rafts: [], jellies: [], blocks: [], bugs: [], crates: [], x: -8, end: 0};
  function ground(len, y) { L.ground.push({x0: L.x, x1: L.x + len, y: y || 0}); L.x += len; return L.x - len; }
  function gap(len) { L.x += len; return L.x - len; }
  function ledge(x, y, w) { L.ledges.push({x0: x - w / 2, x1: x + w / 2, y: y}); }
  function block(x, y) { L.blocks.push({x: x, y: (y || 0) + 1}); }
  function bug(x, y, range) { L.bugs.push({x: x, y: y || 0, range: range || 3}); }
  function crate(x, y, need) { L.crates.push({x: x, y: y || 0, need: need}); }
  // a raft slides across a gap, touching both sides; a lift rides up and down
  function raft(len, y, w) { var a = gap(len); L.rafts.push({w: w || 4, x0: a + (w || 4) / 2, x1: a + len - (w || 4) / 2, y0: y, y1: y, speed: 0.55}); }
  function lift(y0, y1, w) { var a = gap(w); L.rafts.push({w: w, x0: a + w / 2, x1: a + w / 2, y0: y0, y1: y1, speed: 0.7}); }
  // a jelly throws her to (tx, ty) all by itself
  function jelly(x, y, tx, ty) { L.jellies.push({x: x, y: y || 0, tx: tx, ty: ty}); }
  var a;
  if (n === 1) {  // meadow: walking, then small hops
    a = ground(30); block(10); ledge(19, 2, 5);
    gap(2.5); ground(18); bug(a + 42);
    gap(2.5); a = ground(14, 1); block(a + 7, 1);
    gap(3); ground(24);
  } else if (n === 2) {  // candy hills: jellies
    a = ground(20); block(a + 12);
    a = ground(10); jelly(a + 7, 0, a + 20, 4); gap(7); a = ground(16, 4); bug(a + 9, 4);
    gap(3); a = ground(16, 2); block(a + 8, 2);
    ground(10, 1); gap(3); a = ground(22); bug(a + 10);
  } else if (n === 3) {  // bubble beach: rafts
    a = ground(20); block(a + 12);
    raft(12, 0); a = ground(14); bug(a + 8); crate(a + 12, 0, 6);
    gap(3); a = ground(12); block(a + 6);
    raft(16, 0); a = ground(14); bug(a + 8);
    gap(3); ground(18);
  } else if (n === 4) {  // treetops: lifts and ledges
    a = ground(20); block(a + 12);
    lift(0, 5, 5); a = ground(16, 5); bug(a + 9, 5);
    gap(3); a = ground(12, 5); crate(a + 9, 5, 8); block(a + 4, 5);
    raft(12, 5); ground(12, 5); ground(5, 4); ground(5, 3); ground(5, 2); a = ground(20, 2); bug(a + 10, 2); ledge(a + 6, 4.2, 5);
  } else if (n === 5) {  // snowy peak: slippery
    L.ice = true;
    a = ground(20); block(a + 12);
    ground(8, 1); ground(8, 2); a = ground(12, 3); bug(a + 6, 3);
    gap(3.5); a = ground(14, 3); block(a + 7, 3);
    gap(3.5); ground(10, 2); ground(8, 1); a = ground(14); bug(a + 7); crate(a + 11, 0, 10);
    raft(12, 0); ground(20);
  } else {  // rainbow castle: a bit of everything, and the last block
    a = ground(18); bug(a + 12);
    a = ground(10); jelly(a + 7, 0, a + 20, 4); gap(7); a = ground(12, 4); crate(a + 8, 4, 11);
    raft(12, 4); a = ground(12, 4); bug(a + 7, 4);
    gap(3); ground(10, 3); ground(8, 2); a = ground(26, 2); block(a + 14, 2);
  }
  L.end = L.x - 5; L.endY = L.ground[L.ground.length - 1].y;
  return L;
}
var THEMES = [
  {name: 'Sunny Meadow', sky: '#7cc8ff', top: '#63d14f', side: '#b97a45', hill: '#8fdc7a', tree: '#2fae5a', extra: '#ff8fc7'},
  {name: 'Candy Hills', sky: '#ffc4e1', top: '#ff8fc7', side: '#c9874f', hill: '#ffa9d4', tree: '#ff595e', extra: '#ffffff'},
  {name: 'Bubble Beach', sky: '#8fe6ff', top: '#ffe08a', side: '#d9a55a', hill: '#4cc9f0', tree: '#2ec4b6', extra: '#ffffff', sea: '#2f9bff'},
  {name: 'Treetop Town', sky: '#a7dcff', top: '#8ac926', side: '#8a5a34', hill: '#4f9d4f', tree: '#3f8f3f', extra: '#ffd23f'},
  {name: 'Snowy Peak', sky: '#b9d4ff', top: '#ffffff', side: '#9fb8e8', hill: '#e6f0ff', tree: '#3f8f6f', extra: '#4cc9f0'},
  {name: 'Rainbow Castle', sky: '#c9b4ff', top: '#ffd23f', side: '#8d6fd8', hill: '#b79cff', tree: '#ff6fb5', extra: '#7ee0c3'}
];
