// Neon Drift: menus, players and the race itself.
var COLORS = ['#76b900', '#38bdf8', '#ff5f8f', '#ffd23f', '#b07cff', '#ff8a3d'];
var pads = {}, players = [], screen = 'menu', row = 0, mode = 0, pick = 0, track, racers = [], things = [];
var clock = 0, countdown = 0, paused = false, pauseRow = 0, menuTurn = 0, invitePicture = null, inviteUrl = '';
var fps = 60, frames = 0, fpsAt = 0, ghost = null, lapTrace = [], traceAt = 0, newRecord = false, healAt = 0;
var MODES = ['Grand race', 'Time trial'];

function store(key, value) {
  try { if (value === undefined) return JSON.parse(localStorage.getItem(key)); localStorage.setItem(key, JSON.stringify(value)); } catch (e) { return null; }
}

// ---------- controllers ----------
function padFor(id) {
  if (!pads[id]) pads[id] = {id: id, x: 0, y: 0, a: 0, b: 0, l: 0, r: 0, start: 0, gas: 0};
  return pads[id];
}

// Every controller ends up here: the remote, a gamepad or a phone.
function input(id, control, value) {
  Sound.init();
  var p = padFor(id), was = p[control];
  p[control] = value;
  var pressed = value && !was;
  if (control === 'x' || control === 'y') {  // sticks also act as menu arrows
    var dir = value > 0.55 ? 1 : value < -0.55 ? -1 : 0, key = control + 'Dir';
    if (dir && p[key] !== dir) navigate(id, control === 'x' ? (dir < 0 ? 'left' : 'right') : (dir < 0 ? 'up' : 'down'));
    p[key] = dir;
  } else if (pressed && (control === 'a' || control === 'start' || control === 'b')) navigate(id, control);
}

function leave(id) {
  delete pads[id];
  if (screen === 'menu') players = players.filter(function (p) { return p !== id; });
  else if (players.indexOf(id) >= 0 && !paused) paused = true;
}

function join(id) {
  if (players.indexOf(id) >= 0) return false;
  if (players.length >= (mode === 1 ? 1 : 2)) return false;
  players.push(id); Sound.play('lap');
  return true;
}

function navigate(id, what) {
  if (screen === 'menu') {
    if (what === 'up' || what === 'down') { row = (row + (what === 'up' ? 2 : 1)) % 3; Sound.play('tick'); }
    else if (what === 'left' || what === 'right') {
      var d = what === 'left' ? -1 : 1;
      if (row === 0) { mode = (mode + 1) % 2; if (mode === 1) players = players.slice(0, 1); }
      if (row === 1) { pick = (pick + TRACKS.length + d) % TRACKS.length; choose(); }
      Sound.play('tick');
    } else if (what === 'a' || what === 'start') {
      if (join(id)) return;
      if (players.indexOf(id) < 0) return;
      if (row === 2 || what === 'start') begin(); else row++;
    }
  } else if (screen === 'race') {
    if (!paused) { if (what === 'start') { paused = true; pauseRow = 0; Sound.pause(true); } return; }
    if (what === 'up' || what === 'down') pauseRow = (pauseRow + (what === 'up' ? 2 : 1)) % 3;
    if (what === 'a' || what === 'start') {
      paused = false; Sound.pause(false);
      if (what === 'a' && pauseRow === 1) begin();
      if (what === 'a' && pauseRow === 2) menu();
    }
  } else if (screen === 'results' && (what === 'a' || what === 'start') && clock > 1) menu();
}

// The TV's Back button: pause first, leave from the menu or the pause screen.
function back() {
  if (screen === 'race' && !paused) { paused = true; pauseRow = 0; Sound.pause(true); return 'stay'; }
  if (screen === 'results') { menu(); return 'stay'; }
  return 'exit';
}

function freeze() { if (screen === 'race') paused = true; Sound.pause(true); }
function thaw() { if (!paused) Sound.pause(false); }

// ---------- screens ----------
function choose() {
  track = buildTrack(TRACKS[pick]); loadScenery(track); things = scenery(null, null, 0, track, 0);
  Sound.music(true, pick);
}

function menu() {
  screen = 'menu'; paused = false; row = 0; racers = [];
  Sound.engine(0, 0, false, false); Sound.engine(1, 0, false, false); Sound.music(true, pick);
}

function begin() {
  if (!players.length) return;
  screen = 'race'; paused = false; clock = 0; countdown = 3.99; newRecord = false; lapTrace = []; traceAt = 0;
  racers = players.map(function (id, i) { var r = makeRacer(track, i, players.length > 1 ? 'Player ' + (i + 1) : 'You', COLORS[i], true); r.pad_id = id; return r; });
  if (mode === 0) ['Vex', 'Juno', 'Orbit', 'Kite'].forEach(function (n, i) { racers.push(makeRacer(track, racers.length, n, COLORS[2 + i], false)); });
  ghost = mode === 1 ? store('drift-ghost-' + pick) : null;
  Sound.music(true, pick);
}

function controls(r) {
  var p = pads[r.pad_id] || {x: 0, y: 0, a: 0, b: 0, l: 0, r: 0};
  // on the Shield remote, down is the boost button
  return {steer: Math.abs(p.x) < 0.12 ? 0 : p.x, gas: !!(p.a || p.gas), boost: !!(p.b || (r.pad_id === 'remote' && p.y > 0)), lean: (p.r ? 1 : 0) - (p.l ? 1 : 0)};
}

function update(dt) {
  menuTurn += dt;
  if (screen === 'results') { clock += dt; return; }
  if (screen !== 'race' || paused) return;
  if (countdown > 0) {
    var before = Math.ceil(countdown); countdown -= dt;
    if (Math.ceil(countdown) < before) Sound.play(countdown <= 1 ? 'go' : 'beep');
    if (countdown > 1) return;  // the last second shows GO while you drive
  }
  clock += dt;
  racers.forEach(function (r) { drive(track, r, r.human ? controls(r) : null, dt, clock); });
  bump(racers);
  racers.forEach(function (r, i) {
    if (!r.human) return;
    r.events.forEach(Sound.play);
    if (r.healing && clock > healAt) { Sound.play('heal'); healAt = clock + 0.09; }
    Sound.engine(players.indexOf(r.pad_id), r.speed, r.boost || r.pad > 0, !r.out && !r.done);
  });
  if (mode === 1 && racers[0]) record(racers[0]);
  var humans = racers.filter(function (r) { return r.human; });
  if (humans.every(function (r) { return r.done || r.out; })) {
    screen = 'results'; clock = 0;
    Sound.engine(0, 0, false, false); Sound.engine(1, 0, false, false);
  }
}

// Time trial: keep the path of your best lap so you can race against it.
function record(r) {
  var t = clock - r.lapStart;
  if (r.events.indexOf('lap') >= 0) {
    if (lapTrace.length && (!ghost || r.lastLap < ghost.time)) { ghost = {time: r.lastLap, path: lapTrace}; newRecord = true; store('drift-ghost-' + pick, ghost); }
    lapTrace = []; traceAt = 0;
  }
  if (r.lap > 0 && !r.done && t >= traceAt) { lapTrace.push([Math.round(r.x), Math.round(r.y), +r.angle.toFixed(2)]); traceAt += 0.1; }
}

function standings() {
  return racers.slice().sort(function (a, b) {
    if (a.done !== b.done) return a.done ? -1 : 1;
    if (a.done) return a.time - b.time;
    if (a.out !== b.out) return a.out ? 1 : -1;
    return b.progress - a.progress;
  });
}

// ---------- drawing ----------
function text(s, x, y, size, color, align) {
  c.font = 'bold ' + size + 'px sans-serif'; c.textAlign = align || 'center'; c.textBaseline = 'middle';
  c.fillStyle = '#000a'; c.fillText(s, x + 2, y + 2); c.fillStyle = color || '#fff'; c.fillText(s, x, y);
}

function panel(x, y, w, h, line) {
  c.fillStyle = '#080a18dd'; c.fillRect(x, y, w, h);
  c.strokeStyle = line || '#ffffff2a'; c.lineWidth = 2; c.strokeRect(x, y, w, h);
}

function time(t) {
  if (!t) return '--';
  var m = Math.floor(t / 60), s = t - m * 60;
  return m + ':' + (s < 10 ? '0' : '') + s.toFixed(2);
}

function drawView(r, view) {
  var cam = cameraFor(r), shake = r.hurt > 0 ? Math.round((Math.random() - 0.5) * 12) : 0;
  var horizon = drawFloor(cam, view, track, shake), now = performance.now() / 1000;
  c.save(); c.beginPath(); c.rect(view.x, view.y, W, view.h); c.clip();
  for (var i = 0; i < 5; i++) {  // flying traffic over the city
    var fx = ((i * 260 + now * (40 + i * 13) - cam.angle * 500) % 1400 + 1400) % 1400 - 200, fy = view.y + horizon * (0.18 + i * 0.09);
    c.fillStyle = '#05060f'; c.fillRect(fx, fy, 26, 5); glow(fx - 2, fy + 3, 7, i % 2 ? '#ff4fd8dd' : '#22e0ffdd');
  }
  var list = [];
  things.forEach(function (t) { var q = project(cam, view, horizon, t.x, t.y); if (q && q.dist < 1100 && q.x > -200 && q.x < W + 200) list.push({q: q, t: t}); });
  racers.forEach(function (o) { var q = project(cam, view, horizon, o.x, o.y); if (q && q.dist < 1500) list.push({q: q, o: o}); });
  if (ghost && mode === 1 && r.lap > 0) {
    var g = ghost.path[Math.floor((clock - r.lapStart) * 10)];
    if (g) { var q = project(cam, view, horizon, g[0], g[1]); if (q) list.push({q: q, g: g}); }
  }
  list.sort(function (a, b) { return b.q.dist - a.q.dist; }).forEach(function (e) {
    if (e.t) drawThing(e.t, e.q, track, now);
    else if (e.g) drawShip(e.q.x, e.q.y, e.q.k, '#ffffff', e.g[2] - cam.angle, 0, 0, now, 0.35);
    else if (e.o.out) glow(e.q.x, e.q.y - 8 * e.q.k, (16 + Math.random() * 14) * e.q.k, '#ff7a1fcc');
    else {
      drawShip(e.q.x, e.q.y, e.q.k, e.o.hurt > 0.2 ? '#ffffff' : e.o.color, e.o.angle - cam.angle, e.o.lean, e.o.boost || e.o.pad > 0 ? 2 : 1, now, 1);
      if (e.o !== r && e.q.dist < 600) text(e.o.name, e.q.x, e.q.y - 36 * e.q.k, 13, e.o.color);
      if (e.o === r && e.o.hurt > 0.1) for (var s = 0; s < 9; s++) glow(e.q.x + (Math.random() - 0.5) * 90, e.q.y - Math.random() * 30, 5, '#aef4ffee');
      if (e.o === r && e.o.healing) for (var h = 0; h < 5; h++) text('+', e.q.x - 40 + h * 20, e.q.y - 20 - (now * 60 + h * 17) % 40, 16, '#ff8fc4');
    }
  });
  if (r.boost || r.pad > 0) {  // speed lines
    c.strokeStyle = '#ffffff66'; c.lineWidth = 2;
    for (var n = 0; n < 16; n++) {
      var a = Math.random() * 6.283, d = 260 + Math.random() * 200, cx = W / 2, cy = view.y + horizon + 20;
      c.beginPath(); c.moveTo(cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.5); c.lineTo(cx + Math.cos(a) * (d + 90), cy + Math.sin(a) * (d + 90) * 0.5); c.stroke();
    }
  }
  hudFor(r, view);
  c.restore();
}

function hudFor(r, view) {
  var y = view.y + 26, order = standings();
  panel(16, view.y + 12, 250, 56, r.color);
  text('ENERGY', 28, y - 2, 13, '#cfe', 'left');
  c.fillStyle = '#ffffff22'; c.fillRect(28, y + 12, 226, 18);
  c.fillStyle = r.energy < 25 ? (Math.sin(clock * 12) > 0 ? '#ff3b4e' : '#ff9aa4') : r.energy < 55 ? '#ffd23f' : '#76ff5c';
  c.fillRect(28, y + 12, 226 * r.energy / 100, 18);
  text(Math.round(r.speed * 1.9) + ' km/h', W - 20, y + 4, 30, r.boost || r.pad > 0 ? '#ffe45c' : '#fff', 'right');
  text('LAP ' + Math.max(1, Math.min(LAPS, r.lap)) + '/' + LAPS, W / 2, y, 24);
  text(time(r.done ? r.time : clock), W / 2, y + 26, 16, '#bcd');
  if (mode === 0) text((order.indexOf(r) + 1) + ' / ' + racers.length, W - 20, y + 38, 22, r.color, 'right');
  else text('Best ' + time(ghost && ghost.time), W - 20, y + 38, 16, '#bcd', 'right');
  if (players.length > 1) text(r.name, 28 + 230, y - 2, 13, r.color, 'right');
  var mid = view.y + view.h * 0.3;
  if (screen !== 'race') mid = -100;  // the results panel takes over
  if (r.healing) text('RECHARGING', W / 2, view.y + view.h - 18, 16, '#ff8fc4');
  else if (r.energy < 25 && !r.out) text('LOW ENERGY', W / 2, view.y + view.h - 18, 16, '#ff5c6c');
  if (r.out) text('OUT OF ENERGY', W / 2, mid, 44, '#ff5c6c');
  else if (r.done) text('FINISHED', W / 2, mid, 44, r.color);
  else if (r.lap > 1 && clock - r.lapStart < 2) text(r.lap === LAPS ? 'FINAL LAP' : 'Lap ' + time(r.lastLap), W / 2, mid, 34, '#ffe45c');
  // small map
  var mx = 20, my = view.y + view.h - 96, s = 84 / WORLD;
  c.strokeStyle = '#ffffff88'; c.lineWidth = 3; c.beginPath();
  for (var i = 0; i <= track.n; i += 3) { var p = track.pts[i % track.n]; c[i ? 'lineTo' : 'moveTo'](mx + p.x * s, my + p.y * s); }
  c.closePath(); c.stroke();
  racers.forEach(function (o) { c.fillStyle = o.color; c.beginPath(); c.arc(mx + o.x * s, my + o.y * s, o === r ? 4 : 2.5, 0, 7); c.fill(); });
}

function drawMenu() {
  var fake = track.pts[Math.floor(menuTurn * 14) % track.n];  // the camera tours the track behind the menu
  drawFloor(cameraFor({x: fake.x, y: fake.y, angle: fake.angle}), {x: 0, y: 0, w: W, h: H}, track, 0);
  c.fillStyle = '#05061488'; c.fillRect(0, 0, W, H);
  c.save(); c.shadowColor = '#22e0ff'; c.shadowBlur = 24; text('NEON DRIFT', W / 2, 76, 72, '#fff'); c.restore();
  var rows = [['Mode', MODES[mode]], ['Track', TRACKS[pick].name], ['', players.length ? 'START RACE' : 'Press A to join']];
  rows.forEach(function (v, i) {
    var y = 160 + i * 62, on = row === i;
    panel(250, y, 460, 50, on ? '#76b900' : null);
    if (v[0]) { text(v[0], 272, y + 25, 18, '#9fb', 'left'); text((on ? '‹  ' : '') + v[1] + (on ? '  ›' : ''), 690, y + 25, 22, '#fff', 'right'); }
    else text(v[1], W / 2, y + 25, 24, on ? '#76b900' : '#fff');
  });
  var slots = mode === 1 ? 1 : 2;
  for (var i = 0; i < slots; i++) {
    var x = slots === 1 ? 380 : 270 + i * 220, id = players[i];
    panel(x, 362, 200, 62, COLORS[i]);
    text('Player ' + (i + 1), x + 100, 382, 18, COLORS[i]);
    text(!id ? 'Press A to join' : id === 'remote' ? 'Shield remote' : id.indexOf('ph') === 0 ? 'Phone' : 'Gamepad', x + 100, 406, 15);
  }
  if (invitePicture) {
    c.fillStyle = '#fff'; c.fillRect(826, 392, 116, 116); c.drawImage(invitePicture, 828, 394, 112, 112);
    text('Phone controller', 884, 522, 13, '#bcd');
  }
  text('Stick: steer   A: gas   B: boost (uses energy)   L / R: sharp turns   Start: pause', 420, 462, 15, '#cde');
  text('Remote: hold select for gas, down to boost. Pink lane heals. Rails hurt!', 420, 486, 15, '#cde');
}

function draw() {
  c.clearRect(0, 0, W, H);
  if (screen === 'menu') { drawMenu(); return; }
  var humans = racers.filter(function (r) { return r.human; }), h = Math.floor(H / humans.length);
  humans.forEach(function (r, i) { drawView(r, {x: 0, y: i * h, w: W, h: h}); });
  if (humans.length > 1) { c.fillStyle = '#fff'; c.fillRect(0, h - 1, W, 3); }
  if (countdown > 0 && screen === 'race') text(countdown > 1 ? String(Math.ceil(countdown - 1)) : 'GO!', W / 2, H / 2, 110, countdown > 1 ? '#fff' : '#76ff5c');
  if (screen === 'results') {
    panel(220, 90, 520, 360, '#76b900');
    var solo = mode === 1;
    text(solo ? (humans[0].out ? 'Out of energy' : newRecord ? 'New record!' : 'Finished') : 'Results', W / 2, 130, 36, '#76b900');
    if (solo) {
      text('Race time  ' + time(humans[0].time), W / 2, 220, 26);
      text('Best lap  ' + time(humans[0].bestLap), W / 2, 260, 22, '#bcd');
      text('Record lap  ' + time(ghost && ghost.time), W / 2, 296, 22, '#bcd');
    } else standings().forEach(function (r, i) {
      var y = 182 + i * 38;
      text((i + 1) + '.  ' + r.name, 270, y, 22, r.color, 'left');
      text(r.out ? 'Out' : r.done ? time(r.time) : 'Still racing', 690, y, 20, '#fff', 'right');
    });
    text('Press A to continue', W / 2, 424, 17, '#9ab');
  }
  if (paused) {
    c.fillStyle = '#000a'; c.fillRect(0, 0, W, H);
    text('PAUSED', W / 2, 160, 48);
    ['Resume', 'Restart', 'Quit to menu'].forEach(function (v, i) {
      panel(350, 220 + i * 62, 260, 48, pauseRow === i ? '#76b900' : null);
      text(v, W / 2, 244 + i * 62, 22, pauseRow === i ? '#76b900' : '#fff');
    });
  }
}

function invite(picture, url) {
  var img = new Image(); img.onload = function () { invitePicture = img; }; img.src = picture; inviteUrl = url;
}

// keyboard, for testing on a computer
function keys(e, value) {
  var k = {ArrowLeft: ['x', -1], ArrowRight: ['x', 1], ArrowUp: ['y', -1], ArrowDown: ['y', 1], z: ['a', 1], Enter: ['a', 1], x: ['b', 1], p: ['start', 1]}[e.key];
  if (k) input('remote', k[0], value ? k[1] : 0);
}
document.addEventListener('keydown', function (e) { if (!e.repeat) keys(e, true); });
document.addEventListener('keyup', function (e) { keys(e, false); });

try {
  initGl(); choose(); menu();
  var last = 0;
  requestAnimationFrame(function frame(t) {
    var dt = Math.min(0.05, (t - last) / 1000 || 0); last = t;
    update(dt); draw();
    frames++; if (t - fpsAt > 1000) { fps = Math.round(frames * 1000 / (t - fpsAt)); frames = 0; fpsAt = t; }
    text(fps + ' fps', W - 8, H - 10, 11, '#7a86a8', 'right');
    requestAnimationFrame(frame);
  });
} catch (e) {
  c.fillStyle = '#fff'; c.font = '20px sans-serif'; c.fillText('This Shield could not start the graphics: ' + e.message, 30, 60);
}
