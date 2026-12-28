// Neon Drift: tracks, their pictures, and the racing rules. No drawing of the screen here.
var WORLD = 2048, HALF = 96, LAPS = 3;

var TRACKS = [
  {name: 'Neon Harbor', sky: ['#070a24', '#5b1d6e', '#ff5f8f'], rail: '#22e0ff', road: '#23243a', ground: '#0a0b1c', grid: '#2a1c55',
   points: [[330, 1500], [330, 620], [520, 330], [950, 300], [1250, 560], [1650, 420], [1800, 760], [1500, 1050], [1780, 1420], [1560, 1740], [1050, 1600], [620, 1800]]},
  {name: 'Sky District', sky: ['#03142b', '#0f5b77', '#7ff6d2'], rail: '#ffd23f', road: '#1f2c3d', ground: '#061522', grid: '#12405c',
   points: [[300, 1300], [330, 500], [800, 300], [1000, 750], [1350, 760], [1450, 320], [1800, 450], [1750, 1150], [1350, 1250], [1400, 1650], [1000, 1780], [850, 1300], [550, 1720]]},
  {name: 'Ember Core', sky: ['#160303', '#6b1408', '#ffb02e'], rail: '#ff4fd8', road: '#2b2024', ground: '#120708', grid: '#4a1410',
   points: [[260, 1650], [280, 900], [650, 850], [620, 420], [1000, 250], [1780, 300], [1760, 700], [1150, 800], [1100, 1100], [1750, 1150], [1800, 1650], [1300, 1780], [1150, 1450], [800, 1750]]}
];

// Turns the control points into evenly spaced points along a smooth closed loop.
function buildTrack(def) {
  var p = def.points, n = p.length, dense = [];
  for (var i = 0; i < n; i++) {
    var a = p[(i + n - 1) % n], b = p[i], c = p[(i + 1) % n], d = p[(i + 2) % n];
    for (var k = 0; k < 40; k++) {
      var t = k / 40, t2 = t * t, t3 = t2 * t;
      dense.push([0, 1].map(function (j) {
        return 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3);
      }));
    }
  }
  var lengths = [0];
  for (i = 1; i <= dense.length; i++) {
    var u = dense[i - 1], v = dense[i % dense.length];
    lengths.push(lengths[i - 1] + Math.hypot(v[0] - u[0], v[1] - u[1]));
  }
  var total = lengths[dense.length], count = Math.round(total / 12), pts = [], at = 0;
  for (i = 0; i < count; i++) {
    var want = i * total / count;
    while (lengths[at + 1] < want) at++;
    var f = (want - lengths[at]) / (lengths[at + 1] - lengths[at] || 1), q = dense[at], r = dense[(at + 1) % dense.length];
    pts.push({x: q[0] + (r[0] - q[0]) * f, y: q[1] + (r[1] - q[1]) * f});
  }
  for (i = 0; i < count; i++) {
    var prev = pts[(i + count - 1) % count], next = pts[(i + 1) % count];
    var dx = next.x - prev.x, dy = next.y - prev.y, l = Math.hypot(dx, dy);
    pts[i].dx = dx / l; pts[i].dy = dy / l; pts[i].angle = Math.atan2(dy, dx);
  }
  var track = {def: def, pts: pts, n: count, step: total / count};
  track.pads = [0.18, 0.43, 0.67, 0.86].map(function (f, i) { return {i: Math.floor(f * count), side: [0, 40, -40, 0][i]}; });
  // the heal lane runs beside the start line, on the right hand side
  track.heal = {from: 3, to: Math.min(count - 1, 3 + Math.round(520 / (total / count))), min: 16, max: HALF - 8};
  return track;
}

// A point beside the centre line: side is positive to the driver's right.
function beside(track, i, side) {
  var p = track.pts[((i % track.n) + track.n) % track.n];
  return {x: p.x - p.dy * side, y: p.y + p.dx * side, angle: p.angle};
}

// Paints the flat ground that the 3D floor is made from.
function paintTrack(track) {
  var cv = document.createElement('canvas'); cv.width = cv.height = WORLD;
  var g = cv.getContext('2d'), def = track.def;
  g.fillStyle = def.ground; g.fillRect(0, 0, WORLD, WORLD);
  g.strokeStyle = def.grid; g.lineWidth = 3;
  for (var i = 0; i <= WORLD; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, WORLD); g.moveTo(0, i); g.lineTo(WORLD, i); g.stroke(); }
  var seed = 7;
  function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  for (i = 0; i < 260; i++) {  // rooftops far below, with lit windows
    var x = Math.floor(rnd() * 31) * 64 + 8, y = Math.floor(rnd() * 31) * 64 + 8;
    g.fillStyle = '#00000088'; g.fillRect(x, y, 48, 48);
    g.fillStyle = ['#ffd23f', '#22e0ff', '#ff4fd8'][i % 3];
    for (var k = 0; k < 6; k++) g.fillRect(x + 6 + rnd() * 34, y + 6 + rnd() * 34, 4, 4);
  }
  function loop(width, color, dash) {
    g.strokeStyle = color; g.lineWidth = width; g.lineJoin = g.lineCap = 'round'; g.setLineDash(dash || []);
    g.beginPath(); track.pts.forEach(function (p, i) { g[i ? 'lineTo' : 'moveTo'](p.x, p.y); }); g.closePath(); g.stroke(); g.setLineDash([]);
  }
  loop(HALF * 2 + 46, def.rail + '33'); loop(HALF * 2 + 22, def.rail); loop(HALF * 2 + 6, '#ffffff'); loop(HALF * 2 - 4, def.road);
  loop(HALF * 2 - 30, '#ffffff14', [24, 24]); loop(HALF * 2 - 34, def.road); loop(5, '#ffffff66', [34, 40]);
  for (i = track.heal.from; i < track.heal.to; i++) {
    var a = beside(track, i, (track.heal.min + track.heal.max) / 2), b = beside(track, i + 1, (track.heal.min + track.heal.max) / 2);
    g.strokeStyle = i % 3 ? '#ff5fa8' : '#ffd1e6'; g.lineWidth = track.heal.max - track.heal.min;
    g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
  }
  track.pads.forEach(function (pad) {
    var c = beside(track, pad.i, pad.side);
    g.save(); g.translate(c.x, c.y); g.rotate(c.angle);
    g.fillStyle = '#0ff6'; g.fillRect(-42, -30, 84, 60);
    g.strokeStyle = '#eaffff'; g.lineWidth = 9;
    for (var k = -1; k <= 1; k++) { g.beginPath(); g.moveTo(k * 24 - 10, -20); g.lineTo(k * 24 + 10, 0); g.lineTo(k * 24 - 10, 20); g.stroke(); }
    g.restore();
  });
  var s = track.pts[0];
  g.save(); g.translate(s.x, s.y); g.rotate(s.angle);
  for (i = 0; i < 2; i++) for (k = 0; k < 12; k++) { g.fillStyle = (i + k) % 2 ? '#fff' : '#000'; g.fillRect(i * 13 - 13, -HALF + k * 13, 13, 13); }
  g.restore();
  return cv;
}

function makeRacer(track, slot, name, color, human) {
  var i = (track.n - 6 - Math.floor(slot / 2) * 6) % track.n, at = beside(track, i, slot % 2 ? 34 : -34);
  return {x: at.x, y: at.y, angle: at.angle, vx: 0, vy: 0, speed: 0, energy: 100, index: i, progress: i - track.n, lap: 0, human: human, name: name, color: color,
    boost: 0, pad: 0, hurt: 0, lean: 0, healing: false, out: false, done: false, time: 0, lapStart: 0, lastLap: 0, bestLap: 0, events: [],
    lane: (slot % 3 - 1) * 34, skill: 0.86 + (slot % 5) * 0.028};
}

function damage(r, amount) {
  if (r.done || r.out) return;
  r.hurt = 0.3;
  if (!r.human) return;  // rivals only bounce
  r.energy -= amount;
  if (r.energy <= 0) { r.energy = 0; r.out = true; r.events.push('boom'); }
}

// Moves one racer forward by dt seconds. ctl: steer -1..1, gas, boost, lean -1..1.
function drive(track, r, ctl, dt, clock) {
  r.events.length = 0;
  if (r.out) { r.speed *= 0.94; r.vx *= 0.94; r.vy *= 0.94; return; }
  if (!r.human || r.done) ctl = autopilot(track, r);
  r.hurt = Math.max(0, r.hurt - dt); r.pad = Math.max(0, r.pad - dt);
  var boosting = ctl.boost && ctl.gas && r.energy > 6 && !r.done;
  if (boosting && !r.boost) r.events.push('boost');
  r.boost = boosting ? 1 : 0;
  if (boosting && r.human) r.energy = Math.max(5, r.energy - 9 * dt);
  var top = (r.human ? 410 : 410 * r.skill) + (boosting ? 180 : 0);
  if (r.pad > 0) top = 700;
  if (ctl.gas || r.pad > 0) r.speed += (top - r.speed) * Math.min(1, (r.speed > top ? 1.2 : 0.9 + (boosting ? 1 : 0)) * dt);
  else r.speed = Math.max(0, r.speed - 190 * dt);
  var steer = Math.max(-1, Math.min(1, ctl.steer)), lean = ctl.lean || 0;
  r.lean += (steer + lean * 0.8 - r.lean) * Math.min(1, 8 * dt);
  r.angle += (steer * 2.3 + lean * 1.1) * Math.min(1, r.speed / 120) * dt;
  // hovercraft slide a little: velocity chases the nose
  var grip = Math.min(1, (lean ? 10 : 7) * dt);
  r.vx += (Math.cos(r.angle) * r.speed - r.vx) * grip;
  r.vy += (Math.sin(r.angle) * r.speed - r.vy) * grip;
  r.x += r.vx * dt; r.y += r.vy * dt;

  var best = r.index, bestD = 1e12;
  for (var k = -8; k <= 8; k++) {
    var j = (r.index + k + track.n) % track.n, p = track.pts[j], d = (p.x - r.x) * (p.x - r.x) + (p.y - r.y) * (p.y - r.y);
    if (d < bestD) { bestD = d; best = j; }
  }
  var moved = best - r.index;
  if (moved > track.n / 2) moved -= track.n;
  if (moved < -track.n / 2) moved += track.n;
  r.index = best; r.progress += moved;
  var c = track.pts[best], side = (r.x - c.x) * -c.dy + (r.y - c.y) * c.dx;
  if (Math.abs(side) > HALF - 13) {  // the electric rail: bounce off and lose energy
    var s = side > 0 ? 1 : -1, nx = -c.dy * s, ny = c.dx * s, into = r.vx * nx + r.vy * ny, over = Math.abs(side) - (HALF - 13);
    r.x -= nx * over; r.y -= ny * over;
    if (into > 0) {
      r.vx -= nx * into * 1.7; r.vy -= ny * into * 1.7;
      if (into > 25 && r.hurt <= 0) { damage(r, 2 + into * 0.025); r.speed *= 0.86; r.events.push('rail'); }
      var turn = Math.atan2(Math.sin(c.angle - r.angle), Math.cos(c.angle - r.angle));
      r.angle += turn * 0.3;
    }
  }
  r.healing = best >= track.heal.from && best < track.heal.to && side > track.heal.min && side < track.heal.max && r.energy < 100;
  if (r.healing) r.energy = Math.min(100, r.energy + 42 * dt);
  track.pads.forEach(function (pad) {
    if (Math.abs(best - pad.i) <= 2 && Math.abs(side - pad.side) < 40 && r.pad <= 0) { r.pad = 0.9; r.speed = Math.max(r.speed, 620); r.events.push('pad'); }
  });
  if (!r.done && r.progress >= r.lap * track.n) {
    if (r.lap > 0) {
      r.lastLap = clock - r.lapStart;
      if (!r.bestLap || r.lastLap < r.bestLap) r.bestLap = r.lastLap;
      r.events.push('lap');
    }
    r.lapStart = clock; r.lap++;
    if (r.lap > LAPS) { r.done = true; r.time = clock; r.events.push('finish'); }
  }
}

function autopilot(track, r) {
  var ahead = beside(track, r.index + 4 + Math.floor(r.speed / 100), r.lane * 0.8);
  var turn = Math.atan2(ahead.y - r.y, ahead.x - r.x) - r.angle;
  turn = Math.atan2(Math.sin(turn), Math.cos(turn));
  return {steer: turn * 3.2, gas: true, boost: false, lean: Math.abs(turn) > 0.6 ? (turn > 0 ? 1 : -1) : 0};
}

function bump(list) {
  for (var i = 0; i < list.length; i++) for (var j = i + 1; j < list.length; j++) {
    var a = list[i], b = list[j];
    if (a.out || b.out || a.done || b.done) continue;
    var dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
    if (d >= 24 || d === 0) continue;
    var push = (24 - d) / 2, nx = dx / d, ny = dy / d;
    a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
    a.vx -= nx * 45; a.vy -= ny * 45; b.vx += nx * 45; b.vy += ny * 45;
    if (a.human && a.hurt <= 0) { damage(a, 1); a.events.push('rail'); }
    if (b.human && b.hurt <= 0) { damage(b, 1); b.events.push('rail'); }
  }
}
