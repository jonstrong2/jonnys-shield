// The main hub: a two-storey dollhouse, cut away at the front, standing on a table in a real bedroom.
var UPSTAIRS = 11;  // stars needed to go up (the six downstairs worlds hold 30)
var DOWN = ['l1', 'l8', 'l4', 'l2', 'l3', 'l10'], UP = ['l6', 'l7', 'l9', 'l5'];
var houseDoor = null, closet = null, peek = 0;

LEVELS.hub = function () {
  var L = new Level('hub');
  L.base = 0; L.bounds = {x0: -44.5, x1: 57.5, z0: -17, z1: 18}; L.spawn = [-5, 0, 11]; L.room = true;
  function solid(x, y, z, w, d, h) { var s = L.box(x, y, z, w, d); s.h = h; s.skin = true; return s; }
  solid(-0.75, 10, -1, 89.5, 30, 0.6);             // the upstairs floor
  solid(-1, 9.4, -14, 91, 1.6, 9.4);               // back walls, down and up
  solid(-1, 20, -14, 91, 1.6, 10);
  solid(0, 9.4, -8.5, 1, 10, 9.4);                 // between living room and kitchen
  solid(45, 10, -1, 1, 30, 10);                    // beside the stairs
  solid(-45.5, 22, -1, 1, 30, 22);
  for (var i = 0; i < 20; i++) solid(51.5, (i + 1) * 0.5, 11 - i * 1.2, 12, 1.7, (i + 1) * 0.5 + 0.1);
  solid(51, 10, -14.5, 14, 8, 0.6);                // the top landing
  if (!upstairsOpen()) solid(51.5, 9, 13, 13, 1.2, 9).door = true;
  return L;
};
function upstairsOpen() { return starCount() >= UPSTAIRS; }

function buildHouse(scene) {
  var d = new Lump(), i, k;
  function B(c, x, y, z, sx, sy, sz, ry, rz) { d.add(BOX, c, x, y, z, sx, sy, sz, ry, rz); }
  function S(c, x, y, z, sx, sy, sz) { d.add(LOW, c, x, y, z, sx, sy || sx, sz || sx); }
  function C(c, x, y, z, r, h) { d.add(CYL, c, x, y, z, r, h, r); }
  // ---- the real bedroom all around (you can look, but not go) ----
  B('#8a6248', 0, -17.5, 0, 280, 1, 260);
  for (i = -130; i <= 130; i += 14) B('#7c563e', i, -16.95, 0, 0.6, 0.1, 260);
  C('#4f6fb0', -20, -16.9, 80, 34, 0.2); C('#f0d060', -20, -16.8, 80, 20, 0.2);
  [[0, -120, 280, 2], [0, 130, 280, 2], [-140, 0, 2, 260], [140, 0, 2, 260]].forEach(function (w) { B('#a9c4e8', w[0], 34, w[1], w[2], 104, w[3]); B('#ffffff', w[0] * 0.99, -13, w[1] * 0.99, w[2] > 4 ? w[2] : 1, 6, w[3] > 4 ? w[3] : 1); });
  // a window with the night outside, curtains, a poster, a bed and toys
  B('#1c2a66', -60, 40, -118.6, 44, 36, 0.6); S('#fff3b0', -70, 50, -118, 6, 6, 0.5); for (i = 0; i < 20; i++) S('#ffffff', -80 + (i * 13) % 40, 26 + (i * 7) % 28, -118, 0.5);
  [[-60, 40, 46, 1.6], [-60, 40, 1.6, 38]].forEach(function (w) { B('#ffffff', w[0], w[1], -118, w[2], w[3], 0.4); }); [-86, -34].forEach(function (x) { B('#ff8fc7', x, 38, -117, 10, 46, 2); });
  B('#ffffff', 40, 36, -118.6, 30, 40, 0.6); S('#ff6fb5', 40, 42, -118, 9, 9, 0.5); S('#ffd23f', 34, 28, -118, 5, 5, 0.5); S('#4cc9f0', 47, 27, -118, 6, 6, 0.5);
  B('#9b5de5', 98, -8, -62, 62, 12, 74); B('#ffffff', 98, 1, -88, 56, 6, 16); B('#b07cff', 98, -0.5, -52, 64, 3, 52); B('#6b3f9e', 98, 6, -101, 66, 34, 4);
  [[-100, -40, '#ff595e'], [-112, 4, '#ffca3a'], [-96, 30, '#8ac926'], [108, 40, '#4cc9f0']].forEach(function (t) { B(t[2], t[0], -10, t[1], 13, 13, 13, 0.5); });
  S('#b9844f', -100, 4, -40, 9, 10, 8); S('#b9844f', -100, 18, -40, 7); [-5, 5].forEach(function (s) { S('#b9844f', -100 + s, 24, -40, 2.6); S('#201828', -100 + s * 0.5, 19, -33.5, 1); });
  // the table the dollhouse stands on
  B('#b9783f', 6, -2.2, 0, 114, 2.4, 40); [[-46, -16], [58, -16], [-46, 16], [58, 16]].forEach(function (p) { C('#9a5f2c', p[0], -10, p[1], 2.2, 14); });
  // ---- the house ----
  B('#f2c9a0', -23, -0.5, 2, 45, 1, 32); B('#f7f1e6', 22.5, -0.5, 2, 45, 1, 32); B('#d99a6c', 52, -0.5, 1, 14, 1, 34);
  for (i = 0; i < 44; i += 5) for (k = -13; k < 17; k += 5) if ((i + k + 13) % 2 === 0) B('#bfe0e8', 2.5 + i, 0.03, k + 2.5, 5, 0.06, 5);
  B('#ffd9a0', -23, 9, -13.4, 45, 19, 0.3); B('#bfeacb', 22.5, 9, -13.4, 45, 19, 0.3); B('#d9c6ff', -0.75, 15.4, -13.2, 89.5, 10.8, 0.3);
  for (i = -42; i < 44; i += 6) B('#cbb4f7', i, 15.4, -13, 1.2, 10.8, 0.2);
  B('#c9874f', -0.75, 9.7, -1, 89.5, 0.7, 30); B('#ffffff', -0.75, 9.7, 14.1, 89.7, 0.8, 0.3); B('#ff8fc7', -0.75, 10.04, -1, 70, 0.08, 14);
  B('#ffd9a0', 0, 4.7, -8.5, 1, 9.4, 10); B('#e8a860', 45, 5, -1, 1, 10, 30);
  // side walls stop half way so the bedroom shows
  B('#ff9ecb', -45.5, 11, -8, 1, 22, 13); B('#ff9ecb', -45.5, 0.6, 6, 1, 1.4, 16); B('#ff9ecb', 58.4, 11, -12, 1, 22, 8);
  // roof
  B('#e8485a', -16, 27, -2, 66, 1.6, 32, 0, 0.2); B('#e8485a', 30, 27, -2, 66, 1.6, 32, 0, -0.2); B('#b93346', 26, 33, -6, 6, 10, 6); B('#ffffff', 26, 38.4, -6, 7, 1, 7);
  B('#ffffff', -0.75, 21.2, -1, 90, 0.8, 30.5);
  // living room: sofa, television, lamp
  B('#9b5de5', -16.5, 1.2, -9.5, 7, 2.4, 3.4); B('#8a4cd4', -16.5, 3, -11.6, 7, 4, 1.2); S('#ffca3a', -18, 3, -9.5, 1.3, 1, 1); S('#4cc9f0', -15, 3, -9.5, 1.3, 1, 1);
  B('#3a3a52', -3.5, 2.2, -11.5, 4.4, 3.2, 1); B('#8fd8ff', -3.5, 2.3, -10.9, 3.8, 2.6, 0.2);
  C('#7ee0c3', -23, 0.05, 1, 9, 0.08); C('#fff0b8', -23, 0.09, 1, 5.5, 0.08);
  // kitchen: fridge, stove, table
  B('#eaf3ff', 3.5, 3.6, -11.6, 4.4, 7.2, 2.6); B('#9fb8d0', 4.9, 4.4, -10.2, 0.3, 2.4, 0.2);
  B('#ffffff', 16.5, 1.7, -11.6, 6, 3.4, 2.8); [15, 18].forEach(function (x) { C('#3a3a52', x, 3.45, -11.4, 1, 0.12); }); C('#ff595e', 15, 4.2, -11.4, 0.9, 1.4);
  C('#c9874f', 29.5, 2.4, -8, 3, 0.4); C('#9a5f2c', 29.5, 1.1, -8, 0.5, 2.2); S('#ff9ecb', 29.5, 3.2, -8, 1.2, 0.8, 1.2); S('#ff4d6d', 29.5, 4, -8, 0.4);
  // upstairs: a little bed and picture frames
  B('#ff6fb5', -41, 11, -8, 6, 1.6, 9); B('#ffffff', -41, 12, -11.4, 5, 0.8, 2.2); [-20, 0, 20].forEach(function (x, n) { B('#ffd23f', x, 17, -12.8, 4.6, 3.6, 0.3); B(['#4cc9f0', '#8ac926', '#ff8fc7'][n], x, 17, -12.5, 3.8, 2.8, 0.2); });
  // the closet corner: wardrobe and coat rack
  B('#c9874f', -42.4, 4.4, -9, 5.4, 8.8, 4); [-1.3, 1.3].forEach(function (s) { B('#e0a868', -42.4 + s, 4.4, -6.9, 2.4, 8, 0.2); S('#ffd23f', -42.4 + s * 0.2, 4.4, -6.6, 0.3); });
  C('#9a5f2c', -43, 3.8, 7, 0.25, 7.6); C('#9a5f2c', -43, 0.2, 7, 1.4, 0.4); [['#e8334a', -1, 6.4], ['#7b52d6', 1, 5.4], ['#8fbf6a', -1, 4.4]].forEach(function (h) { B('#9a5f2c', -43 + h[1] * 0.6, h[2] + 0.9, 7, 1.4, 0.2, 0.2); d.add(CONE, h[0], -43 + h[1] * 1.2, h[2], 7, 0.9, 1.8, 0.6); });
  // the stairs and their rail
  for (i = 0; i < 20; i++) B(i % 2 ? '#ffd23f' : '#ffb03a', 51.5, (i + 1) * 0.25, 11 - i * 1.2, 12, (i + 1) * 0.5, 1.21);
  B('#d99a6c', 51, 9.7, -14.5, 14, 0.7, 8);
  scene.add(d.mesh());

  // the cartoon door with a big friendly padlock
  var open = upstairsOpen(), g = group(scene, 51.5, 0, 13), leaf = group(g, -6.5, 0, 0);
  part(leaf, BOX, '#c0392b', 6.5, 4.5, 0, 13, 9, 0.7); [2.5, 6.5, 10.5].forEach(function (x) { part(leaf, BOX, '#e8594a', x, 4.5, 0.4, 3, 8, 0.2); });
  part(leaf, CYL, '#c0392b', 6.5, 9, 0, 6.5, 0.7, 2.2).rotation.x = Math.PI / 2;
  if (open) leaf.rotation.y = -1.9;
  else {
    part(leaf, BOX, '#ffc21a', 6.5, 4, 0.9, 4, 3.4, 1); part(leaf, new T.TorusGeometry(1.3, 0.35, 8, 18, Math.PI), '#d8dde8', 6.5, 5.7, 0.9, 1, 1.2, 1);
    [-0.8, 0.8].forEach(function (s) { ball(leaf, '#ffffff', 6.5 + s, 4.6, 1.45, 0.55); ball(leaf, '#1b1430', 6.5 + s, 4.5, 1.9, 0.26); });
    part(leaf, new T.TorusGeometry(0.7, 0.14, 6, 14, Math.PI), '#1b1430', 6.5, 3.3, 1.5, 1, 1, 1).rotation.z = Math.PI;
    goldSign(g, '🔒 ' + UPSTAIRS + ' stars to go upstairs', 11.4, 12);
  }
  houseDoor = {open: open, told: -99};
  closet = {x: -36, z: 3, told: -99};
  var sign = group(scene, -40, 0, -2); goldSign(sign, 'Choose your clothes!', 8, 7);
}

function dollsSaved() { return Object.keys(save.saved).filter(function (k) { return save.saved[k]; }).length; }
function doorOpen(i) { return i < 3 || dollsSaved() >= i - 2; }

// the doors to the worlds, and the outfits by the closet
function fillHouse(scene) {
  DOWN.concat(UP).forEach(function (lid, i) {
    var up = i >= DOWN.length;
    var x = up ? -30 + (i - DOWN.length) * 20 : [-32, -21, -9, 10, 22.5, 37][i], y = up ? 10 : 0;
    var open = doorOpen(i), p = makePortal(x, y, -10.8, open ? '#ffc21a' : '#8b8fa8', open); p.id = lid; p.open = open; doors.push(p);
    p.g.scale.setScalar(1.05);
    goldSign(p.g, (open ? '' : '🔒 ') + (i + 1) + '. ' + TITLES[lid], 6.4, 9.6);
    var who = DOLL_OF[lid];
    if (who && save.saved[lid]) { var n = friends.length, f = makeDoll(who, OUTFITS[1 + n % 3]); f.position.set(5 + (n % 9) * 4.2, 0, 5); f.scale.setScalar(0.9); scene.add(f); friends.push(f); }
  });
  OUTFITS.forEach(function (o, i) {
    var x = -40 + i * 4, z = 2, ok = starCount() >= o.stars;
    part(scene, CYL, ok ? '#fff' : '#8b8fa8', x, 0.2, z, 1.2, 0.4, 1.2);
    var doll = makeDoll('hero', o); doll.position.set(x, 0.4, z); doll.scale.setScalar(0.7); scene.add(doll);
    if (!ok) doll.traverse(function (m) { if (m.material) { m.material = new T.MeshLambertMaterial({color: '#6d718c'}); } });
    stands.push({x: x, z: z, o: o, open: ok, doll: doll});
  });
}

function liveHouse() {
  if (level.id !== 'hub') return;
  if (me.y < 3 && me.x < -24 && me.z < 14 && t - closet.told > 40) { closet.told = t; say('closet'); title('Choose your clothes!'); }
  if (!houseDoor.open && me.x > 42 && me.z > 9 && me.y < 4 && t - houseDoor.told > 9) {
    houseDoor.told = t; say('upstairs', true);
    subtitle = {text: 'You need ' + UPSTAIRS + ' stars to go upstairs! You have ' + starCount() + '.', at: t};
    title(starCount() + ' of ' + UPSTAIRS + ' stars');
  }
}

// ---------- looking into a dollhouse: always from the open side ----------
function inStage() { var z = level.stage; return level.room || (z && me.x > z.x0 && me.x < z.x1 && me.z > z.z0 && me.z < z.z1); }
function dollCam(dt, s) {
  peek = Math.max(-1.3, Math.min(1.3, peek - s.cam * 1.8 * dt));
  if (!s.cam && Math.hypot(me.vx, me.vz) > 3) peek *= 1 - Math.min(1, 1.5 * dt);
  camAngle += Math.atan2(Math.sin(Math.PI + peek - camAngle), Math.cos(Math.PI + peek - camAngle)) * Math.min(1, 4 * dt);
  var far = level.room ? 20 : 17, x = level.room ? Math.max(-34, Math.min(48, me.x)) : me.x;
  camera.position.lerp(new V3(x - Math.sin(camAngle) * far, me.y + (level.room ? 7 : 6), me.z - Math.cos(camAngle) * far), Math.min(1, 4 * dt));
  camera.lookAt(x + Math.sin(camAngle) * 3, me.y + 3, me.z + Math.cos(camAngle) * 3);
}
