// Eleanor's Crib Life Adventure. No timer. A missed jump floats you back; run out of hearts and you flop and start the world again.
var view = document.getElementById('gl'), hud = document.getElementById('hud'), c = hud.getContext('2d'), W = 1280, H = 720;
hud.width = W; hud.height = H;
var renderer = new T.WebGLRenderer({canvas: view, antialias: true, powerPreference: 'high-performance'});
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
var camera = new T.PerspectiveCamera(60, W / H, 0.5, 800);
var GRAVITY = 32, SPEED = 10, JUMPS = [0, 12.6, 15, 18];

var pads = {}, scene, level, hero, shadow, t = 0, screen = 'title', paused = false, row = 0, inviteImage = null;
var foes = [], darts = [], bits = [], stars = [], doors = [], stands = [], friends = [], cage = null, portal = null, boss = null;
var me, safe = [], camAngle = Math.PI, banner = null, subtitle = null, fps = 60, frames = 0, fpsAt = 0, wonAt = 0;
var LINES = {
  welcome: 'The Claw Machine took your friends! Walk into a golden door.', locked: 'Save a doll to open this door!', upstairs: 'You need 11 stars to go upstairs!', upstairsopen: 'The upstairs door is open!', closet: 'Choose your clothes! Collect stars for more outfits.', flush: 'Flushhh!', allbop: 'All the toys! A bonus star appeared!',
  cage: 'There is the cage! Shoot the lock!', saved: 'You saved your friend!', door: 'A new door is open!', outfit: 'New outfit unlocked! Find it in the closet.',
  claw1: 'Grabby grabby! You can’t catch me!', claw2: 'Hey! My button!', claw3: 'Oh no. My batteries.', win: 'You did it! Every doll is free!',
  jumpTip: 'Press A to jump. Jump again right when you land to go higher!', shootTip: 'Press B to shoot darts.',
  l1: 'Find the stars and save Pip!', l2: 'Ride the ducks and save Mimi!', l3: 'Bounce on the jelly and save Juniper!', l4: 'Climb to the top and save Coco!', l5: 'When the claw gets stuck, shoot the glowing button!',
  pip: 'Thank you! I’m Pip.', mimi: 'You saved me! I’m Mimi.', juni: 'I’m Juniper! I knew you would come!', coco: 'I’m Coco. You’re so brave!',
  hub: 'Welcome back to the dollhouse!',
  l6: 'Ride the ladybug and save Nova!', l7: 'Swim in the fish tank and save Bibi!', l8: 'Slide on the ice and save Luna!', l9: 'Big floaty jumps! Save Zuzu!', l10: 'Spooky! Save Dot!',
  nova: 'I’m Nova! The flowers told me you were coming.', bibi: 'Bibi says thank you!', luna: 'Brr! I’m Luna. You warmed my heart.', zuzu: 'Zuzu! You jumped all the way here!', dot: 'I’m Dot. You were very brave.',
  ask_duck: 'Hi! I lost my three ducks. Can you find them?', ask_soap: 'Ribbit! Find my three soaps, please!', ask_cookie: 'Squeak! Can you find my three cookies?', ask_sock: 'Meow. My three socks ran away!', ask_gear: 'Beep! I dropped three gears.',
  ask_carrot: 'Can you find my three carrots?', ask_fish: 'Purr. Find my three fish toys!', ask_mitten: 'I lost three mittens in the snow!', ask_moon: 'Beep! Three little moons floated off.', ask_key: 'Boo! Can you find my three keys?',
  thing1: 'You found one!', thing2: 'Two! One more!', jobdone: 'You found them all! Thank you, friend!', gift: 'A secret present! You found a sticker!', ride: 'All aboard!', swim: 'Press A to swim up!'
};

// ---------- saving ----------
var save = {stars: {l1: [], l2: [], l3: [], l4: [], l5: []}, saved: {}, outfit: 'kungfu', vol: {music: 2, voice: 3, sound: 2}, turn: 1};
try { var old = JSON.parse(localStorage.getItem('eleanor-save-2')); if (old && old.stars) save = old; } catch (e) {}
function fillSave() { ORDER.forEach(function (i) { if (!save.stars[i]) save.stars[i] = []; }); save.jobs = save.jobs || {}; save.gifts = save.gifts || {}; }
fillSave();
function keep() { try { localStorage.setItem('eleanor-save-2', JSON.stringify(save)); } catch (e) {} }
['music', 'voice', 'sound'].forEach(function (k) { Audio3.set(k, save.vol[k]); });
function starCount(id) { if (id) return (save.stars[id] || []).filter(Boolean).length; return ORDER.reduce(function (n, i) { return n + starCount(i); }, 0); }
// the first five open one after another; the five new worlds all open once Pip is safe
function isOpen() { return true; }
function outfit() { return OUTFITS.filter(function (o) { return o.id === save.outfit; })[0] || OUTFITS[0]; }

function say(key, now) { Audio3.say(key, now); if (LINES[key]) subtitle = {text: LINES[key], at: t}; }
function title(text) { banner = {text: text, at: t}; }

// ---------- building a place ----------
function sky(theme) {
  return new T.Mesh(new T.SphereGeometry(400, 20, 12), new T.ShaderMaterial({side: T.BackSide, depthWrite: false, fog: false,
    uniforms: {top: {value: new T.Color(theme.top)}, low: {value: new T.Color(theme.low)}},
    vertexShader: 'varying vec3 v; void main(){ v=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform vec3 top,low; varying vec3 v; void main(){ gl_FragColor=vec4(mix(low,top,pow(clamp(v.y+.08,0.,1.),.65)),1.); }'}));
}

function addFoe(e) {
  var def = ENEMIES[e.type], g = group(); def.make(g); bake(g); scene.add(g);
  var y = level.h(e.x, e.z);
  foes.push({type: e.type, def: def, g: g, x: e.x, z: e.z, y: y === VOID ? 0 : y, home: {x: e.x, z: e.z, r: e.r}, hp: def.hp, dead: 0, flash: 0, a: Math.random() * 6, turn: 0});
}

function makeCage(x, y, z, who) {
  var g = group(scene, x, y, z), bars = group(g), i;
  for (i = 0; i < 12; i++) part(bars, CYL, '#ffd23f', Math.cos(i * 0.5236) * 2, 2.3, Math.sin(i * 0.5236) * 2, 0.11, 4.6, 0.11, 90);
  part(bars, new T.TorusGeometry(2, 0.2, 8, 32), '#ff9f1c', 0, 4.6, 0, 1, 1, 1, 90).rotation.x = Math.PI / 2;
  part(bars, CONE, '#ff595e', 0, 5.3, 0, 2.2, 1.4, 2.2);
  var lockg = group(g, 0, 1.6, 2.25);
  part(lockg, BOX, '#4cc9f0', 0, 0, 0, 0.9, 0.8, 0.35, 90); part(lockg, new T.TorusGeometry(0.3, 0.1, 8, 18, Math.PI), '#c7cde0', 0, 0.4, 0, 1, 1, 1, 90); ball(lockg, '#222a55', 0, 0, 0.2, 0.14);
  var doll = makeDoll(who, OUTFITS[1 + ORDER.indexOf(level.id) % 3]); doll.position.y = 0.05; doll.scale.setScalar(0.85); g.add(doll);
  cage = {g: g, bars: bars, lock: lockg, doll: doll, x: x, y: y, z: z, who: who, open: 0, told: false};
}

function makePortal(x, y, z, color, label) {
  var g = group(scene, x, y, z);
  part(g, new T.TorusGeometry(2.2, 0.35, 10, 36, Math.PI), color, 0, 2.2, 0, 1, 1.1, 1, 60);
  [-2.2, 2.2].forEach(function (px) { part(g, CYL, color, px, 1.1, 0, 0.35, 2.2, 0.35, 60); });
  var glow = new T.Mesh(DISC, new T.MeshBasicMaterial({color: label ? '#fff6b0' : '#555a75', transparent: true, opacity: label ? 0.8 : 0.85, side: T.DoubleSide}));
  glow.position.y = 2; glow.scale.set(1.9, 2.1, 1); g.add(glow);
  return {g: g, glow: glow, x: x, y: y, z: z};
}

function numberSign(n, locked, parent) {
  var cv = document.createElement('canvas'); cv.width = cv.height = 128;
  var g = cv.getContext('2d'); g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill();
  g.fillStyle = '#2b2a6b'; g.font = '900 ' + (locked ? 62 : 82) + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(locked ? '🔒' : n, 64, 68);
  var s = new T.Sprite(new T.SpriteMaterial({map: new T.CanvasTexture(cv)})); s.scale.set(2, 2, 1); s.position.y = 6; parent.add(s);
}

function go(id) {
  if (two.cur) use(0);
  if (scene) scene.traverse(function (o) { if (o.geometry && [BOX, BALL, LOW, CYL, CONE, DISC, STAR_GEO].indexOf(o.geometry) < 0) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } });
  level = LEVELS[id]().build(); var th = level.theme;
  scene = new T.Scene(); scene.fog = new T.Fog(th.low, 80, 230);
  scene.add(sky(th));
  scene.add(new T.HemisphereLight('#ffffff', '#a58fb0', 0.72));
  var sun = new T.DirectionalLight('#fff3d6', 0.5); sun.position.set(20, 40, 25); scene.add(sun);
  var l = new Lump();
  var big = !!level.scenery;
  level.solids.forEach(function (s, i) {
    s.bx = s.x; s.by = s.y; s.bz = s.z; s.dx = s.dy = s.dz = 0;
    if (s.move) { var one = new Lump(); if (s.ride) rideShape(one, s); else platformShape(one, s, th, 0, 0, 0, i); s.mesh = one.mesh(); s.mesh.position.set(s.x, s.y, s.z); scene.add(s.mesh); }
    else if (!big && !s.skin) platformShape(l, s, th, s.x, s.y, s.z, i);
  });
  roofs = []; flakes = null;
  if (big) buildBigWorld(scene, level);
  else if (level.room) buildHouse(scene);
  else { decorate(l, level); scene.add(l.mesh()); scene.add(groundMesh(level)); }
  if (th.water && level.water !== undefined) { var water = new T.Mesh(new T.PlaneGeometry(big ? 208 : 420, big ? 208 : 420), new T.MeshPhongMaterial({color: th.water, transparent: true, opacity: 0.82, shininess: 80})); water.rotation.x = -Math.PI / 2; water.position.y = level.water === undefined ? -30 : level.water; scene.add(water); }

  foes = []; darts = []; bits = []; stars = []; doors = []; stands = []; friends = []; cage = portal = boss = null; wonAt = 0; subtitle = null;
  job = null; gift = null;
  level.enemies.forEach(addFoe);
  level.total = level.enemies.length;
  level.stars.forEach(function (p, i) { placeStar(i, p); });
  if (level.cage) {
    if (level.boss) makeBoss(level.boss);
    else makeCage(level.cage[0], level.cage[1], level.cage[2], level.doll);
  }
  hero = makeDoll('hero', outfit()); var gun = makeGun(); gun.position.set(0.46, -0.52, 0.12); hero.userData.arms[1].add(gun); scene.add(hero);
  health = MAX_HALF; healers = []; healWait = 0; holdNew = -1;
  shadow = new T.Mesh(DISC, new T.MeshBasicMaterial({color: '#1b1038', transparent: true, opacity: 0.38, depthWrite: false})); shadow.rotation.x = -Math.PI / 2; scene.add(shadow);
  me = {x: level.spawn[0], y: level.spawn[1], z: level.spawn[2], vx: 0, vz: 0, vy: 0, face: Math.PI, ground: TERRAIN, stage: 0, landed: -9, lastGround: 0, buffer: 0, flip: 0, shot: 0, safe: 0, stomp: 0, bubble: null};
  safe = [{x: me.x, y: me.y, z: me.z}]; camAngle = Math.PI;
  camera.position.set(me.x, me.y + 8, me.z + 14);

  if (id === 'hub') {
    fillHouse(scene);
  }
  addJobs();
  makeDartPool(); layCoins();
  if (id !== 'hub' && !level.noLife) addLife(level, scene); else { critters = []; blooms = []; }
  if (level.swim) { var tank = new T.Mesh(new T.PlaneGeometry(level.swim.hx * 2, level.swim.hz * 2), new T.MeshPhongMaterial({color: '#35b6e8', transparent: true, opacity: 0.45, side: T.DoubleSide, depthWrite: false})); tank.rotation.x = -Math.PI / 2; tank.position.set(level.swim.x, level.swim.top, level.swim.z); scene.add(tank); }
  Audio3.music(th.tune); Audio3.ambient(id);
  title(TITLES[id]); since = t;
  if (two.active) addPartner();
}

function placeStar(i, p) {
  var found = level.id !== 'hub' && save.stars[level.id][i], m = makeStar(found);
  m.position.set(p[0], p[1], p[2]); scene.add(m); stars.push({g: m, i: i, x: p[0], y: p[1], z: p[2], found: found});
}

// ---------- friends' jobs, secret presents and little lives ----------
var since = 0, job = null, gift = null, stepAt = 0, BIG = ['l1', 'l8', 'l4', 'l2', 'l3', 'l10'], SIDE = ['l5', 'l6', 'l7', 'l9'];
function topAt(x, z) {
  var y = level.h(x, z);
  level.solids.forEach(function (o) { if (!o.move && over(o, x, z, 0) && o.y > y) y = o.y; });
  return y;
}
function addJobs() {
  var f = FRIENDS[level.id]; if (!f) return;
  var g = makeFriend(f.who); g.position.set(f.at[0], topAt(f.at[0], f.at[1]), f.at[1]); scene.add(g);
  job = {def: f, g: g, x: f.at[0], z: f.at[1], things: [], got: 0, told: -99, done: !!save.jobs[level.id]};
  if (!job.done) f.things.forEach(function (p) { var m = makeThing(f.item), y = topAt(p[0], p[1]) + 1.2; m.position.set(p[0], y, p[1]); scene.add(m); job.things.push({g: m, x: p[0], y: y, z: p[1]}); });
  if (!save.gifts[level.id]) { var p = f.present, box = makePresent(), py = topAt(p[0], p[1]); box.position.set(p[0], py, p[1]); scene.add(box); gift = {g: box, x: p[0], y: py, z: p[1], hp: 3, shake: 0}; }
}
function hitGift() {
  gift.shake = 0.3; Audio3.play('bump');
  if (--gift.hp > 0) return;
  burst(gift.x, gift.y + 1, gift.z, 50); freeDarts(gift.g); spillCoins(gift.x, gift.y, gift.z, 10); scene.remove(gift.g); gift = null;
  save.gifts[level.id] = true; keep(); Audio3.play('open'); say('gift', true); title('Secret sticker!');
}
function doJobs(dt) {
  if (job) {
    var near = Math.hypot(job.x - me.x, job.z - me.z);
    job.g.rotation.y = Math.atan2(me.x - job.x, me.z - job.z);
    job.g.position.y = topAt(job.x, job.z) + (job.done || near < 6 ? Math.abs(Math.sin(t * 5)) * 0.35 : 0);
    if (near < 5.5 && !job.done && t - job.told > 25) { job.told = t; say('ask_' + job.def.item); }
    for (var i = job.things.length - 1; i >= 0; i--) {
      var o = job.things[i]; o.g.rotation.y += dt * 2; o.g.position.y = o.y + Math.sin(t * 3 + i) * 0.2;
      if (!me.bubble && Math.hypot(o.x - me.x, o.z - me.z) < 1.9 && Math.abs(o.y - me.y - 1) < 3) {
        burst(o.x, o.y, o.z, 18); Audio3.play('star'); scene.remove(o.g); job.things.splice(i, 1); job.got++;
        if (job.got === 3) { job.done = true; save.jobs[level.id] = true; keep(); say('jobdone', true); title('Job done!'); burst(job.x, job.g.position.y + 2, job.z, 40); }
        else say('thing' + job.got, true);
      }
    }
  }
  if (gift) { gift.shake = Math.max(0, gift.shake - dt); gift.g.rotation.z = Math.sin(t * 40) * gift.shake * 0.5; }
}
function liveWorld(dt) {
  var speed = Math.hypot(me.vx, me.vz);
  critters.forEach(function (b) {
    b.g.visible = Math.hypot(b.g.position.x - me.x, b.g.position.z - me.z) < 55; if (!b.g.visible) return;
    if (Math.hypot(b.g.position.x - me.x, b.g.position.z - me.z) < 5) b.flee = 3;
    b.flee = Math.max(0, b.flee - dt); b.phase += dt;
    var away = b.flee > 0 ? 1 : 0, tx = b.hx + Math.sin(b.phase * 0.7) * 3 + away * (b.hx - me.x) * 1.2, tz = b.hz + Math.cos(b.phase * 0.9) * 3 + away * (b.hz - me.z) * 1.2;
    b.g.position.x += (tx - b.g.position.x) * Math.min(1, dt * 1.5); b.g.position.z += (tz - b.g.position.z) * Math.min(1, dt * 1.5);
    b.g.position.y = b.y + 1.4 + Math.sin(b.phase * 3) * 0.4 + b.flee;
    b.w[0].rotation.z = Math.sin(b.phase * 18) * 0.9; b.w[1].rotation.z = -b.w[0].rotation.z;
  });
  blooms.forEach(function (f) {
    f.g.visible = Math.hypot(f.x - me.x, f.z - me.z) < 55;
    if (speed > 1 && Math.abs(f.y - me.y) < 1 && Math.hypot(f.x - me.x, f.z - me.z) < 1.2) { if (f.wob <= 0) Audio3.play('flower'); f.wob = 0.6; }
    if (f.wob > 0) { f.wob -= dt; var k = Math.max(0, f.wob); f.g.scale.set(1 + k * 0.6, 1 + Math.sin(k * 25) * k, 1 + k * 0.6); }
  });
  if (me.ground && speed > 3 && t > stepAt) {  // footsteps and little puffs
    stepAt = t + 0.27; Audio3.play(me.wet ? 'bubble' : 'step');
    var puff = new T.Mesh(LOW, new T.MeshBasicMaterial({color: '#ffffff', transparent: true, opacity: 0.7}));
    puff.scale.setScalar(0.18); puff.position.set(me.x, me.y + 0.2, me.z); scene.add(puff);
    bits.push({g: puff, vx: 0, vy: 2, vz: 0, life: 0.35});
  }
  if (me.ground && me.ground.ride && me.rode !== me.ground) { me.rode = me.ground; say('ride'); }
}

// ---------- the claw machine ----------
function makeBoss(b) {
  var g = group(scene), claw = group(g), i;
  part(claw, CYL, '#c7cde0', 0, 12, 0, 0.35, 16, 0.35, 90);
  ball(claw, '#ff595e', 0, 3.8, 0, 2, 1.6, 2, 60);
  [-1, 1].forEach(function (s) { ball(claw, '#fff', s * 0.7, 4.3, 1.7, 0.5); ball(claw, '#1b1430', s * 0.7, 4.2, 2.14, 0.24); part(claw, BOX, '#1b1430', s * 0.7, 4.95, 1.9, 0.9, 0.18, 0.2).rotation.z = s * 0.35; });
  for (i = 0; i < 3; i++) { var arm = group(claw, 0, 2.9, 0); arm.rotation.y = i * 2.094; part(arm, BOX, '#c7cde0', 1.7, -0.6, 0, 0.45, 2, 0.45, 90).rotation.z = 0.75; part(arm, BOX, '#c7cde0', 2.2, -2, 0, 0.4, 1.6, 0.4, 90).rotation.z = -0.35; }
  var button = ball(claw, '#39ff88', 0, 2.3, 1.55, 0.75); button.material = new T.MeshBasicMaterial({color: '#39ff88'});
  var mark = new T.Mesh(new T.RingGeometry(2.4, 3.2, 32), new T.MeshBasicMaterial({color: '#ff3355', transparent: true, opacity: 0.75, side: T.DoubleSide})); mark.rotation.x = -Math.PI / 2; mark.position.y = 0.06; g.add(mark);
  boss = {g: g, claw: claw, button: button, mark: mark, x: b.x, z: b.z, line: b.line, y: 9, state: 'hover', time: 3, hp: 3, hits: 0, spoke: false};
}

function moveBoss(dt) {
  var b = boss;
  b.time -= dt;
  if (b.state === 'dead') { b.claw.rotation.z = Math.min(1.45, b.claw.rotation.z + dt); b.claw.position.y = Math.max(-0.5, b.claw.position.y - dt * 4); return; }
  var near = me.z < b.line;
  if (near && !b.spoke) { b.spoke = true; say('claw1'); }
  if (b.state === 'hover') {
    b.y += (9 - b.y) * Math.min(1, 3 * dt);
    if (near) { b.x += Math.max(-5 * dt, Math.min(5 * dt, me.x - b.x)); b.z += Math.max(-5 * dt, Math.min(5 * dt, me.z - b.z)); }
    if (b.time <= 0 && near) { b.state = 'aim'; b.time = 1.4; }
  } else if (b.state === 'aim') {  // the red ring holds still: step out of it
    if (b.time <= 0) { b.state = 'drop'; Audio3.play('claw'); }
  } else if (b.state === 'drop') {
    b.y -= 20 * dt;
    if (b.y <= 0) { b.y = 0; b.state = 'stuck'; b.time = 4.5; b.hits = 0; Audio3.play('bump'); if (!me.bubble && Math.hypot(me.x - b.x, me.z - b.z) < 3 && me.y < 3) caught(b); }
  } else if (b.state === 'stuck') { if (b.time <= 0) { b.state = 'hover'; b.time = 3.5; } }
  b.claw.position.set(b.x, b.y, b.z);
  if (b.state === 'stuck') b.claw.rotation.y = Math.atan2(me.x - b.x, me.z - b.z); else b.claw.rotation.y += dt;
  b.button.visible = b.state === 'stuck';
  b.button.scale.setScalar(0.75 + Math.sin(t * 8) * 0.08);
  b.mark.visible = b.state === 'aim' || b.state === 'drop' || (b.state === 'hover' && near);
  b.mark.position.set(b.x, 0.06, b.z); b.mark.material.opacity = b.state === 'hover' ? 0.25 : 0.8;
}

function hurtBoss() {
  var b = boss;
  burst(b.x, b.y + 2.5, b.z, 16); Audio3.play('bop');
  if (++b.hits < 3) return;
  b.hp--; b.state = 'hover'; b.time = 4;
  if (b.hp === 2) say('claw2', true);
  if (b.hp === 1) say('claw2', true);
  if (b.hp === 0) {
    b.state = 'dead'; b.mark.visible = false; b.button.visible = false; b.claw.position.set(b.x, b.y = 6, b.z);
    say('claw3', true); say('win'); save.saved.l5 = true; keep(); wonAt = t; Audio3.play('open');
    ['pip', 'mimi', 'juni', 'coco'].forEach(function (who, i) { var f = makeDoll(who, OUTFITS[i]); f.position.set(-6 + i * 4, 0, -48); scene.add(f); friends.push(f); });
    portal = makePortal(0, 0, -55, '#ffd23f', true);
  }
}

// ---------- controls ----------
function padFor(id) { return pads[id] || (pads[id] = {x: 0, y: 0, cx: 0, a: 0, b: 0, l: 0, r: 0, start: 0, gas: 0}); }
function input(id, control, value) {
  Audio3.init();
  var p = padFor(id), was = p[control];
  p[control] = value;
  if (twoInput(id, control, value, was)) return;
  if (screen === 'title') { if (value && !was && (control === 'a' || control === 'start' || control === 'b')) begin(); return; }
  if (control === 'start') { if (value && !was) setPause(!paused); return; }
  if (paused) {
    if (control === 'x' || control === 'y') {
      var dir = value > 0.55 ? 1 : value < -0.55 ? -1 : 0, key = control + 'Dir';
      if (dir && p[key] !== dir) menuMove(control, dir);
      p[key] = dir;
    } else if (value && !was && control === 'a') menuPick(); else if (value && !was && control === 'b') setPause(false);
    return;
  }
  use(playerOf(id));
  if (value && !was && !me.dead) press(control);
  use(0);
}
function press(control) {
  if (control === 'a') { if (me.bubble) popBubble(); else me.buffer = 0.18; }
  if (control === 'b') {
    // only stomp when there is floor underneath: over a gap, B just shoots
    var under = floorAt(me.x, me.z, me.y);
    if (!me.ground && !me.bubble && under > -900 && me.y - under > 1.6) stomp(); else me.shot = Math.min(me.shot, 0);
  }
}
function leave(id) { delete pads[id]; if (two.active && id === two.id) dropPartner(); }
function begin() { screen = 'play'; go('hub'); say(starCount() || save.saved.l1 ? 'hub' : 'welcome', true); }
function setPause(on) { paused = on; row = 0; Audio3.play('tick'); }
var MENU = ['Keep playing', 'Music', 'Voices', 'Sounds', 'Camera turning', 'Split screen', 'Dollhouse', 'New game', 'Quit game'];
function menuMove(control, dir) {
  if (control === 'y') row = (row + dir + MENU.length) % MENU.length;
  else if (row >= 1 && row <= 3) { var k = ['music', 'voice', 'sound'][row - 1]; save.vol[k] = Math.max(0, Math.min(3, save.vol[k] + dir)); Audio3.set(k, save.vol[k]); keep(); }
  else if (row === 5) setTwo(!two.on);
  else if (row === 4) { save.turn = Math.max(0, Math.min(2, save.turn + dir)); keep(); }
  Audio3.play('tick');
}
function menuPick() {
  if (row === 0) setPause(false);
  else if (row === 5) { setTwo(!two.on); if (two.on) { setPause(false); title('Player 2: press A'); } Audio3.play('tick'); }
  else if (row === 6) { setPause(false); if (level.id !== 'hub') { go('hub'); say('hub', true); } }
  else if (row === 7) holdNew = 0;
  else if (row === 8) { if (window.TV && TV.quit) TV.quit(); }
  else if (row < 4) menuMove('x', save.vol[['music', 'voice', 'sound'][row - 1]] === 3 ? -3 : 1);
  else menuMove('x', save.turn === 2 ? -2 : 1);
}
function freeze() { if (screen === 'play') paused = true; Audio3.pause(true); }
function thaw() { Audio3.pause(false); }
function back() { if (screen === 'play') setPause(!paused); return 'stay'; }  // hold Back to leave
function invite(picture) { var img = new Image(); img.onload = function () { inviteImage = img; }; img.src = picture; }

function stick() {
  var x = 0, y = 0, cam = 0, fire = false;
  for (var id in pads) {
    if (playerOf(id) !== two.cur) continue;
    var p = pads[id];
    if (Math.abs(p.x) > Math.abs(x)) x = p.x;
    if (Math.abs(p.y) > Math.abs(y)) y = p.y;
    cam += (p.cx || 0) + (p.r ? 1 : 0) - (p.l ? 1 : 0);
    if (p.b || p.gas > 0) fire = true;
  }
  return {x: x, y: y, cam: Math.max(-1, Math.min(1, cam)), fire: fire};
}

// ---------- moving about ----------
function over(s, x, z, pad) {
  if (s.round) return Math.hypot(x - s.x, z - s.z) <= s.w / 2 + pad;
  return Math.abs(x - s.x) <= s.w / 2 + pad && Math.abs(z - s.z) <= s.d / 2 + pad;
}
var TERRAIN = {dx: 0, dy: 0, dz: 0, terrain: true};
function floorAt(x, z, y) {
  var g = level.h(x, z), best = g <= y + 0.75 ? g : VOID;
  level.solids.forEach(function (s) { if (s.y <= y + 0.5 && s.y > best && over(s, x, z, 0.25)) best = s.y; });
  return best;
}
// higher ground is a wall until your feet are about level with it
function fits(x, z, y, tol) {
  var b = level.bounds;
  if (x < b.x0 || x > b.x1 || z < b.z0 || z > b.z1) return false;
  return Math.max(level.h(x, z), level.h(x + 0.45, z), level.h(x - 0.45, z), level.h(x, z + 0.45), level.h(x, z - 0.45)) <= y + tol;
}
function walk(o, nx, nz, tol) {
  if (fits(nx, nz, o.y, tol)) { o.x = nx; o.z = nz; }
  else if (fits(nx, o.z, o.y, tol)) o.x = nx;
  else if (fits(o.x, nz, o.y, tol)) o.z = nz;
}
// pushes a body out of the sides of platforms
function walls(o, r, h) {
  level.solids.forEach(function (s) {
    if (o.y >= s.y - 0.55 || o.y + h <= s.y - s.h || !over(s, o.x, o.z, r)) return;
    // jumping into something from underneath bumps your head, it never shoves you sideways
    if (o === me && !me.ground && me.vy > 0 && o.y + h - s.y + s.h < me.vy * 0.05 + 0.1) { o.y = s.y - s.h - h; me.vy = 0; return; }
    var dx = o.x - s.x, dz = o.z - s.z;
    if (s.round) { var d = Math.hypot(dx, dz) || 0.01; o.x = s.x + dx / d * (s.w / 2 + r + 0.001); o.z = s.z + dz / d * (s.w / 2 + r + 0.001); }
    else if (s.w / 2 + r - Math.abs(dx) < s.d / 2 + r - Math.abs(dz)) o.x = s.x + (dx < 0 ? -1 : 1) * (s.w / 2 + r + 0.001);
    else o.z = s.z + (dz < 0 ? -1 : 1) * (s.d / 2 + r + 0.001);
  });
}
function slideAt(x, z) {
  for (var i = 0; i < level.slides.length; i++) { var s = level.slides[i]; if (segDist(x, z, [s.x0, s.z0], [s.x1, s.z1]) < s.w / 2) return s; }
  return null;
}

function movePlatforms(dt) {
  level.solids.forEach(function (s) {
    var m = s.move; if (!m) return;
    if (s.route) return moveRide(s, dt);
    var k = Math.sin(t * 6.283 / m.t), lift = m.up ? Math.max(0, Math.min(1, k * 1.5 + 0.5)) : k;
    var nx = s.bx + (m.x || 0) * k, ny = s.by + (m.y || 0) * lift, nz = s.bz + (m.z || 0) * k;
    s.dx = nx - s.x; s.dy = ny - s.y; s.dz = nz - s.z; s.x = nx; s.y = ny; s.z = nz;
    s.mesh.position.set(nx, ny, nz);
  });
}

function moveRide(s, dt) {
  var px = s.x, py = s.y, pz = s.z, spin = 0;
  if (s.ride === 'record') spin = 0.9 * dt;
  else if (s.wait > 0) s.wait -= dt;
  else {
    var a = s.route[s.leg], b = s.route[(s.leg + 1) % s.route.length], len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1;
    s.along = Math.min(1, s.along + s.speed * dt / len);
    s.x = a[0] + (b[0] - a[0]) * s.along; s.y = a[1] + (b[1] - a[1]) * s.along; s.z = a[2] + (b[2] - a[2]) * s.along;
    s.y = Math.max(s.y, level.h(s.x, s.z) + 1);  // ride over hills, not through them
    if (s.along === 1) { s.along = 0; s.leg = (s.leg + 1) % s.route.length; if (s.leg === 0 || s.route.length === 2) s.wait = 3.5; }
  }
  s.dx = s.x - px; s.dy = s.y - py; s.dz = s.z - pz;
  if (spin && me.ground === s) {  // the record carries you round
    var ox = me.x - s.x, oz = me.z - s.z, cs = Math.cos(spin), sn = Math.sin(spin);
    me.x = s.x + ox * cs + oz * sn; me.z = s.z - ox * sn + oz * cs; me.face += spin;
  }
  s.mesh.position.set(s.x, s.y, s.z); s.mesh.rotation.y = spin ? s.mesh.rotation.y + spin : s.ride === 'wheel' ? 0 : Math.abs(s.dx) + Math.abs(s.dz) > 0.001 ? Math.atan2(-s.dz, s.dx) : s.mesh.rotation.y;
}

function jump() {
  var again = t - me.landed < 0.45 && me.stage < 3 && Math.hypot(me.vx, me.vz) > 2;
  me.stage = again ? me.stage + 1 : 1;
  me.vy = JUMPS[me.stage]; me.ground = null; me.lastGround = -9; me.buffer = 0;
  if (me.stage === 3) me.flip = 0.001;
  Audio3.play('jump', me.stage); Audio3.yell('jump' + me.stage);
}
function stomp() { me.stomp = 0.18; me.vy = 0; me.vx = me.vz = 0; Audio3.yell('stomp'); }

function land(s) {
  var hard = me.vy < -6;
  me.y = s.y; me.vy = 0;
  if (s.bounce) { me.vy = 23; me.ground = null; me.stage = 1; me.stomp = 0; me.flip = 0.001; Audio3.play('boing'); Audio3.yell('jump3'); aimBounce(); return; }
  me.aim = null; me.ground = s; me.landed = t; me.flip = 0;
  if (me.stomp) {
    me.stomp = 0; burst(me.x, me.y + 0.3, me.z, 18); Audio3.play('bop');
    foes.forEach(function (f) { if (!f.dead && Math.hypot(f.x - me.x, f.z - me.z) < 4.5 && Math.abs(f.y - me.y) < 3) hit(f, 2); });
    if (boss && boss.state === 'stuck' && Math.hypot(boss.x - me.x, boss.z - me.z) < 5) hurtBoss();
  } else if (hard) Audio3.play('land');
}

// somewhere it is fine to be put back: not beside a drop or the water
function solidGround(x, z, y) {
  return [[1.3, 0], [-1.3, 0], [0, 1.3], [0, -1.3]].every(function (d) { var h = level.h(x + d[0], z + d[1]); return h > y - 0.9 && (level.water === undefined || h > level.water); });
}

// Missed a jump: a bubble picks you up and carries you back a little way.
function caught(from) {
  if (hurt(2)) return;
  var last = safe[safe.length - 1], to = safe[0];
  for (var i = safe.length - 1; i >= 0; i--) {
    var p = safe[i];
    if (Math.hypot(p.x - last.x, p.z - last.z) >= 4.5 && (!from || Math.hypot(p.x - from.x, p.z - from.z) > 5)) { to = p; break; }
  }
  me.bubble = {x0: me.x, y0: me.y, z0: me.z, to: to, k: 0, told: false};
  me.ground = null; me.vy = me.vx = me.vz = 0; me.stomp = me.flip = 0;
  var b = me.bubble.mesh = ball(hero, '#bff4ff', 0, 1.7, 0, 2.3); b.material = new T.MeshPhongMaterial({color: '#bff4ff', transparent: true, opacity: 0.34, shininess: 120, depthWrite: false});
  Audio3.play('bubble'); Audio3.yell('fall');
}
function popBubble(force) {
  var b = me.bubble;
  if (!force && (b.k < 0.6 || floorAt(me.x, me.z, me.y) < b.to.y - 0.6)) return;  // only over safe ground
  hero.remove(b.mesh); b.mesh.material.dispose(); me.bubble = null; me.safe = 1.5; me.stage = 0;
  if (force) { me.x = b.to.x; me.z = b.to.z; me.y = b.to.y + 2; }
  me.y = Math.max(me.y, level.h(me.x, me.z));
  safe.length = Math.max(1, safe.indexOf(b.to) + 1);
  burst(me.x, me.y + 1.5, me.z, 16); Audio3.play('pop'); Audio3.yell('pop');
}

// invisible handrails: walking never takes her off somewhere high, or off a step into water.
// Jumping still does.
function drops(x, z) {
  var f = floorAt(x, z, me.y);
  return me.y - f > 2.25 || (level.water !== undefined && f < level.water);
}
function rail(x, z) {
  if (!drops(me.x, me.z) || drops(x, z)) return;
  var mx = me.x - x, mz = me.z - z, turns = [0.7, -0.7, 1.3, -1.3];
  for (var i = 0; i < turns.length; i++) {  // slide along the rail
    var c = Math.cos(turns[i]), s = Math.sin(turns[i]), k = Math.cos(turns[i]), nx = x + (mx * c - mz * s) * k, nz = z + (mx * s + mz * c) * k;
    if (!drops(nx, nz) && fits(nx, nz, me.y, 0.75)) { me.x = nx; me.z = nz; return; }
  }
  me.x = x; me.z = z;
}
// a trampoline sends her to the nearest star it can reach
function aimBounce() {
  var best = null, far = 24;
  stars.forEach(function (st) {
    var d = Math.hypot(st.x - me.x, st.z - me.z), up = st.y - me.y;
    if (!st.found && d < far && up > 0 && up < 24) { far = d; best = st; }
  });
  me.aim = best;
  if (best) me.vy = Math.max(23, Math.sqrt(2 * (level.gravity || GRAVITY) * (best.y - me.y + 4)));
}
function steer(dt) {
  var st = me.aim;
  if (stars.indexOf(st) < 0 || me.bubble) { me.aim = null; return; }
  if (me.y < st.y - 1.5 && me.vy > 0) { me.vx *= 0.8; me.vz *= 0.8; return; }  // up first, then across
  var dx = st.x - me.x, dz = st.z - me.z, d = Math.hypot(dx, dz), sp = Math.min(30, d * 6);
  me.vx = d ? dx / d * sp : 0; me.vz = d ? dz / d * sp : 0;
}

function walkAbout(dt, s) {
  if (me.bubble) {
    var b = me.bubble; b.k = Math.min(1, b.k + dt / 2.8);
    var e = b.k * b.k * (3 - 2 * b.k), top = Math.max(b.y0, b.to.y) + 6;
    me.x = b.x0 + (b.to.x - b.x0) * e; me.z = b.z0 + (b.to.z - b.z0) * e;
    me.y = e < 0.5 ? b.y0 + (top - b.y0) * (e * 2) : top + (b.to.y + 2.5 - top) * (e * 2 - 1);
    if (!b.told && b.k > 0.6) { b.told = true; subtitle = {text: 'Press A to pop!', at: t}; if (!walkAbout.told) { walkAbout.told = true; say('bubble'); } }
    if (b.k >= 1) popBubble(true);
    return;
  }
  var mag = Math.min(1, Math.hypot(s.x, s.y)), want = 0, moving = mag > 0.2;
  if (moving) {
    want = camAngle + Math.atan2(-s.x, -s.y);
    var turn = Math.atan2(Math.sin(want - me.face), Math.cos(want - me.face));
    me.face += turn * Math.min(1, 14 * dt);
  }
  var onIce = me.ground === TERRAIN && level.ice && level.ice.some(function (i) { return Math.hypot(me.x - i.x, me.z - i.z) < i.r; });
  var sw = level.swim, inWater = sw && Math.abs(me.x - sw.x) < sw.hx && Math.abs(me.z - sw.z) < sw.hz && me.y < sw.top;
  if (inWater && !me.wet) { Audio3.play('splash'); if (!walkAbout.swum) { walkAbout.swum = true; say('swim', true); } }
  me.wet = inWater;
  var grip = Math.min(1, (onIce ? 2 : me.ground ? 12 : 7) * dt);
  me.vx += ((moving ? Math.sin(want) * SPEED * mag : 0) - me.vx) * grip;
  me.vz += ((moving ? Math.cos(want) * SPEED * mag : 0) - me.vz) * grip;
  if (me.stomp > 0.001) { me.stomp = Math.max(0.001, me.stomp - dt); me.vx = me.vz = 0; }
  // ride the platform you stand on
  if (me.ground) { me.x += me.ground.dx; me.z += me.ground.dz; if (!me.ground.terrain) me.y = me.ground.y; }
  var slide = me.ground === TERRAIN && slideAt(me.x, me.z);
  if (slide) {
    var sx = slide.x1 - slide.x0, sz = slide.z1 - slide.z0, sl = Math.hypot(sx, sz);
    me.slideV = Math.min(18, (me.slideV || 6) + 30 * dt);
    me.vx = sx / sl * me.slideV + me.vx * 0.3; me.vz = sz / sl * me.slideV + me.vz * 0.3;
    me.face = Math.atan2(sx, sz);
    if (!me.sliding) Audio3.yell('jump3');
  }
  me.sliding = !!slide; if (!slide && me.ground) me.slideV = 0;
  var fromX = me.x, fromZ = me.z;
  walk(me, me.x + me.vx * dt, me.z + me.vz * dt, me.ground ? 0.75 : 0.45);
  walls(me, 0.6, 3);
  if (me.ground && me.ground !== TERRAIN && !me.ground.bounce && !me.stomp) rail(fromX, fromZ);
  if (me.ground) {
    var under = null, g = level.h(me.x, me.z);
    if (me.ground !== TERRAIN && over(me.ground, me.x, me.z, 0.35)) under = me.ground;
    level.solids.forEach(function (o) { if (over(o, me.x, me.z, under ? 0.1 : 0.35) && o.y - me.y < 0.55 && o.y - me.y > (under ? 0.01 : -0.55)) under = o; });
    if (!under && g - me.y > -0.85 && g - me.y < 0.8) under = TERRAIN;
    // walking down stairs: step straight onto the one below
    if (!under && me.ground !== TERRAIN) level.solids.forEach(function (o) { if (!o.bounce && me.y - o.y > 0 && me.y - o.y <= 2.2 && (!under || o.y > under.y) && over(o, me.x, me.z, 0.3)) under = o; });
    if (under && under.bounce && under !== me.ground) { me.vy = -1; land(under); }
    else { me.ground = under; if (under) me.y = under === TERRAIN ? g : under.y; }
  }
  if (me.ground) { me.lastGround = t; me.vy = 0; }
  me.buffer -= dt;
  if (inWater && me.buffer > 0) { me.buffer = 0; me.vy = 8.5; me.ground = null; me.stage = 0; Audio3.play('bubble'); }
  else if (me.buffer > 0 && (me.ground || t - me.lastGround < 0.16)) jump();
  if (!me.ground) {
    if (me.stomp > 0.01) return;  // hang for a moment before stomping down
    if (me.aim) steer(dt);
    me.vy = me.stomp ? -30 : inWater ? Math.max(-3.5, me.vy - 9 * dt) : Math.max(-26, me.vy - (level.gravity || GRAVITY) * dt);
    var ny = me.y + me.vy * dt;
    if (me.vy <= 0) {
      var best = null, gh = level.h(me.x, me.z);
      level.solids.forEach(function (o) { if (me.y >= o.y - 0.5 && ny <= o.y && over(o, me.x, me.z, 0.35) && (!best || o.y > best.y)) best = o; });
      if (gh !== VOID && ny <= gh && me.y >= gh - 0.8 && (!best || gh > best.y)) { TERRAIN.y = gh; return land(TERRAIN); }
      if (best) return land(best);
    } else level.solids.forEach(function (o) { var under = o.y - o.h; if (me.y + 3 <= under && ny + 3 > under && over(o, me.x, me.z, 0.2)) { me.vy = 0; ny = me.y; } });
    me.y = ny;
    var last = safe[safe.length - 1];
    var wet = level.water !== undefined && me.y < level.water - 0.3;
    if (wet || me.y < level.kill || (me.vy < 0 && me.y < last.y - 6 && floorAt(me.x, me.z, me.y) < -900)) { if (wet) Audio3.play('splash'); caught(); }
  } else if (level.water !== undefined && me.y < level.water - 0.3) { Audio3.play('splash'); caught(); }
  else if (!me.ground.move && !me.ground.bounce && !me.sliding && (me.ground === TERRAIN ? solidGround(me.x, me.z, me.y) : over(me.ground, me.x, me.z, -0.9))) {
    var prev = safe[safe.length - 1];
    if (Math.hypot(me.x - prev.x, me.z - prev.z) > 1.5 || Math.abs(me.y - prev.y) > 0.5) { safe.push({x: me.x, y: me.y, z: me.z}); if (safe.length > 60) safe.shift(); }
  }
}

// ---------- darts and toys ----------
function targets() {
  var list = [];
  foes.forEach(function (f) { if (!f.dead) list.push({x: f.x, y: f.y + 0.9, z: f.z, r: f.def.r + 0.5, f: f}); });
  if (cage && !cage.open) list.push({x: cage.x, y: cage.y + 1.6, z: cage.z + 2.25, r: 1.3, cage: true});
  if (gift) list.push({x: gift.x, y: gift.y + 0.9, z: gift.z, r: 1.5, gift: true});
  if (boss && boss.state === 'stuck') list.push({x: boss.x + Math.sin(boss.claw.rotation.y) * 1.55, y: boss.y + 2.3, z: boss.z + Math.cos(boss.claw.rotation.y) * 1.55, r: 2.2, boss: true});
  return list;
}
function shoot() {
  me.shot = 0.3;
  var from = new V3(me.x, me.y + 1.1, me.z), aim = null, best = 24;
  targets().forEach(function (o) {
    var d = Math.hypot(o.x - me.x, o.z - me.z), off = Math.atan2(o.x - me.x, o.z - me.z) - me.face;
    off = Math.abs(Math.atan2(Math.sin(off), Math.cos(off)));
    if (d < best && (off < 1.25 || d < 4) && Math.abs(o.y - from.y) < 9) { best = d; aim = o; }
  });
  var dir;
  if (aim) { dir = new V3(aim.x - from.x, aim.y - from.y, aim.z - from.z).normalize(); me.face = Math.atan2(dir.x, dir.z); }
  else dir = new V3(Math.sin(me.face), 0, Math.cos(me.face));
  fireDart(from, dir);
  Audio3.play('dart');
}

function hit(f, power) {
  f.hp -= power || 1; f.flash = 0.25;
  if (f.hp > 0) { Audio3.play('bump'); return; }
  f.dead = 0.001; f.g.userData.open.visible = false; f.g.userData.shut.visible = true;
  burst(f.x, f.y + 1, f.z, 10); Audio3.play('bop'); spillCoins(f.x, f.y, f.z, 5);
  if (level.id !== 'hub' && foes.every(function (o) { return o.dead; }) && stars.every(function (s) { return s.i !== 4; })) {
    placeStar(4, [level.spawn[0], level.spawn[1] + 1.8, level.spawn[2] - 5]); say('allbop'); Audio3.play('star');
  }
}

function moveFoes(dt) {
  for (var i = foes.length - 1; i >= 0; i--) {
    var f = foes[i], h = f.home, def = f.def;
    if (two.active) use(nearestPlayer(f.x, f.z));
    var away = Math.hypot(me.x - f.x, me.z - f.z) > 70;  // too far to see: rest
    f.g.visible = !away; if (away && !f.dead) continue;
    if (f.dead) {  // flops over with crosses for eyes, then fades away
      f.dead += dt;
      f.g.rotation.z = Math.min(1.5, f.dead * 5);
      f.g.position.set(f.x, f.y + Math.min(0.5, f.dead * 2), f.z);
      if (f.dead > 1.2) {
        var left = Math.max(0, 1 - (f.dead - 1.2) / 0.9);
        f.g.traverse(function (m) { if (m.material) { m.material.transparent = true; m.material.opacity = left; } });
        if (left === 0) { freeDarts(f.g); scene.remove(f.g); foes.splice(i, 1); }
      }
      continue;
    }
    if (def.rises && !(f.up >= 1)) {
      var near = Math.hypot(me.x - f.x, me.z - f.z) < 13;
      f.up = (f.up || 0) + (near || f.up > 0 ? dt * 1.2 : 0);
      f.g.position.set(f.x, f.y - 2.9 * (1 - Math.min(1, f.up)), f.z); f.g.visible = f.up > 0; continue;
    }
    var dx = me.x - f.x, dz = me.z - f.z, d = Math.hypot(dx, dz), chase = d < 12 && Math.abs(me.y - f.y) < 4 && !me.bubble && !me.dead && me.safe <= 0;
    f.turn -= dt;
    if (chase) f.a = Math.atan2(dx, dz); else if (f.turn <= 0) { f.turn = 1.5 + Math.random() * 2; f.a += (Math.random() - 0.5) * 3; }
    var sp = def.speed * (chase ? 1 : 0.5), nx = f.x + Math.sin(f.a) * sp * dt, nz = f.z + Math.cos(f.a) * sp * dt;
    var ng = level.h(nx + Math.sin(f.a) * def.r, nz + Math.cos(f.a) * def.r);
    if (Math.abs(ng - f.y) > 1.1 || Math.hypot(nx - h.x, nz - h.z) > h.r || (level.water !== undefined && ng < level.water + 0.2)) f.a = Math.atan2(h.x - f.x, h.z - f.z) + (Math.random() - 0.5);
    else { f.x = nx; f.z = nz; }
    var here = level.h(f.x, f.z); if (here !== VOID) f.y = here;
    var lift = def.hop ? Math.abs(Math.sin(t * 5 + i)) * def.hop : 0;
    f.g.position.set(f.x, f.y + lift, f.z); f.g.rotation.y = def.speed ? f.a : Math.atan2(dx, dz);
    f.flash = Math.max(0, f.flash - dt); f.g.scale.setScalar(1 + f.flash);
    var u = f.g.userData;
    if (u.jaw) u.jaw.rotation.x = -Math.abs(Math.sin(t * 9)) * 0.5;
    if (u.segs) u.segs.forEach(function (s, k) { s.position.x = Math.sin(t * 7 - k) * 0.28; });
    if (u.pop) u.pop.position.y = 0.6 + Math.max(0, Math.sin(t * 2.5 + i)) * 0.9;
    if (!me.bubble && !me.dead && d < def.r + 0.6 && me.y - f.y < 2.2 && me.y - f.y > -1.5) {
      if (me.vy < -3 && me.y - f.y > 0.5) { hit(f, 2); me.vy = 12; me.stage = 1; Audio3.play('jump', 2); }  // jumped on its head
      else if (me.safe <= 0) {  // a gentle bump backwards
        if (hurt(def.speed > 3.5 || f.type === 'jack' ? 2 : 1)) continue;
        me.safe = 2.5; me.vx = dx / d * 8 || 0; me.vz = dz / d * 8 || 0; me.vy = 6; me.ground = null; me.stage = 0; me.stomp = 0;
        Audio3.play('bump'); Audio3.yell('ouch');
      }
    }
  }
  use(0);
}

function burst(x, y, z, n) {
  var cols = ['#ffd23f', '#ff6fb5', '#4cc9f0', '#8ac926', '#b07cff'];
  for (var i = 0; i < n && bits.length < 160; i++) {
    var m = new T.Mesh(BOX, new T.MeshBasicMaterial({color: cols[i % 5]}));
    m.scale.setScalar(0.16 + Math.random() * 0.16); m.position.set(x, y, z); scene.add(m);
    bits.push({g: m, vx: (Math.random() - 0.5) * 9, vy: 3 + Math.random() * 8, vz: (Math.random() - 0.5) * 9, life: 0.8 + Math.random() * 0.7});
  }
}

function collectStar(s) {
  Audio3.play('star'); burst(s.x, s.y, s.z, 20); scene.remove(s.g); stars.splice(stars.indexOf(s), 1);
  if (s.found) return;
  var before = starCount(); save.stars[level.id][s.i] = true; keep();
  say('star' + starCount(level.id), true); Audio3.yell('got');
  title('Star ' + starCount(level.id) + ' of 5');
  if (before < UPSTAIRS && starCount() >= UPSTAIRS) { say('upstairsopen'); title('Upstairs is open!'); }
  if (OUTFITS.some(function (o) { return o.stars > before && o.stars <= starCount(); })) say('outfit');
}

function openCage() {
  cage.open = 0.001; Audio3.play('open'); burst(cage.x, cage.y + 3, cage.z, 40);
  var first = !save.saved[level.id]; save.saved[level.id] = true; keep();
  say('saved', true); say(cage.who); if (first) say('door');
  title('You saved ' + DOLL_NAMES[cage.who] + '!');
  portal = makePortal(cage.x - 4.5, cage.y, cage.z, '#ffd23f', true);
}
function update(dt) {
  if (screen === 'title') { t += dt; hero.position.set(0, 0, 14); hero.rotation.y = Math.sin(t * 0.8) * 0.35; hero.userData.arms[0].rotation.z = -0.9 - Math.sin(t * 6) * 0.3; stands.forEach(function (st) { st.doll.visible = false; }); camera.position.set(0, 8, 40); camera.lookAt(0, 7, 4); shadow.position.set(0, 0.06, 14); shadow.scale.setScalar(0.9); return; }
  watchNewGame(dt);
  if (paused) return;
  t += dt;
  var i;
  movePlatforms(dt);
  each(function () {
    if (me.dead) { flopping(dt); return; }
    me.shot -= dt; me.safe = Math.max(0, me.safe - dt);
    var s = stick();
    walkAbout(dt, s);
    if (s.fire && me.shot <= 0 && !me.bubble && !me.stomp) shoot();
  });
  moveFoes(dt);
  liveWorld(dt); liveBigWorld(dt); moveCoins(dt);
  if (boss) { if (two.active) use(nearestPlayer(boss.x, boss.z)); moveBoss(dt); use(0); }
  stars.forEach(function (st) { st.g.rotation.y += dt * 2.2; st.g.position.y = st.y + Math.sin(t * 2.5 + st.i) * 0.25; });
  each(function () {
    if (me.dead) return;
    doJobs(dt); rescueHearts(dt); pose(dt);
    for (var k = stars.length - 1; k >= 0; k--) {
      var st = stars[k];
      if (!me.bubble && Math.hypot(st.x - me.x, st.z - me.z) < 2 && st.y - me.y > -1.6 && st.y - me.y < 3.6) collectStar(st);
    }
    liveHouse(); liveFun();
  });
  moveDarts(dt);
  for (i = bits.length - 1; i >= 0; i--) {
    var b = bits[i]; b.life -= dt; b.vy -= 18 * dt;
    b.g.position.x += b.vx * dt; b.g.position.y += b.vy * dt; b.g.position.z += b.vz * dt; b.g.rotation.x += dt * 7; b.g.rotation.z += dt * 5;
    if (b.life <= 0) { scene.remove(b.g); b.g.material.dispose(); bits.splice(i, 1); }
  }

  if (cage) {
    if (!cage.open) each(function () {
      var near = Math.hypot(cage.x - me.x, cage.z - me.z);
      if (near < 14 && Math.abs(me.y - cage.y) < 4 && !cage.told) { cage.told = true; say('cage'); }
      if (!cage.open && near < 3.2 && Math.abs(me.y - cage.y) < 3) openCage();
    });
    cage.doll.position.y = cage.open ? Math.abs(Math.sin(t * 6)) * 0.9 : 0;
    cage.doll.rotation.y = Math.atan2(me.x - cage.x, me.z - cage.z);
    cage.lock.visible = !cage.open;
    if (cage.open) { cage.open += dt; cage.bars.position.y = cage.open * cage.open * 9; cage.bars.visible = cage.open < 3; }
    else cage.lock.rotation.z = Math.sin(t * 4) * 0.12;
  }
  friends.forEach(function (f, k) { f.position.y = level.id === 'hub' ? Math.max(0, Math.sin(t * 3 + k * 1.7)) * 0.5 : Math.abs(Math.sin(t * 6 + k)) * 0.8; });
  // either player can lead the way through a door
  var next = null;
  if (portal) portal.glow.material.opacity = 0.6 + Math.sin(t * 5) * 0.2;
  stands.forEach(function (st) { st.doll.rotation.y += dt * 0.8; });
  each(function (who) {
    if (me.dead || next) return;
    if (portal && Math.hypot(portal.x - me.x, portal.z - me.z) < 1.8 && Math.abs(me.y - portal.y) < 2) next = 'hub';
    doors.forEach(function (d) {
      var close = Math.hypot(d.x - me.x, d.z - me.z) < 1.9 && Math.abs(d.y - me.y) < 3;
      if (close && d.open) next = d.id;
      if (close && !d.open && t - (d.told || -9) > 6) { d.told = t; say('locked', true); }
    });
    stands.forEach(function (st) {
      var mine = who ? (two.look || OUTFITS[2]).id : save.outfit;
      if (me.y < 3 && Math.hypot(st.x - me.x, st.z - me.z) < 1.7 && st.open && mine !== st.o.id) wear(st, who);
    });
  });
  if (next) { go(next); say(next, true); if (next === 'l1' && !save.saved.l1) { say('jumpTip'); say('shootTip'); } if (next !== 'hub') Audio3.yell('letsgo'); return; }
  keepTogether();
  if (wonAt && Math.random() < dt * 6) burst(me.x + (Math.random() - 0.5) * 18, me.y + 7 + Math.random() * 6, me.z + (Math.random() - 0.5) * 18, 8);

  each(function () { if (!me.dead) moveCamera(dt, stick()); });
}

function wear(st, who) {
  var next, gun;
  if (who) { two.look = st.o; next = lookDoll(st.o); }
  else { save.outfit = st.o.id; keep(); next = makeDoll('hero', st.o); gun = makeGun(); gun.position.set(0.46, -0.52, 0.12); next.userData.arms[1].add(gun); }
  say('wear', true); burst(st.x, 2, st.z, 30); title(st.o.name);
  scene.remove(hero); hero = next; if (two.active) ring(hero, who ? '#4cc9f0' : '#ff6fb5'); scene.add(hero);
}
// how the doll stands, runs and flips
function pose(dt) {
  var s = stick(), u = hero.userData;
  // the doll
  var speed = Math.hypot(me.vx, me.vz), run = me.ground && speed > 1.5 ? Math.sin(t * 13) : 0;
  var party = t - partyAt < 2.2 && me.ground && speed < 2;
  if (party) { me.face += dt * 9; run = Math.sin(t * 16); if (Math.random() < dt * 5) burst(me.x, me.y + 5, me.z, 6); }
  hero.position.set(me.x, me.y + Math.abs(run) * (party ? 0.7 : 0.12), me.z); hero.rotation.set(0, me.face, 0);
  hero.visible = me.safe <= 0 || !!me.bubble || Math.floor(t * 8) % 3 > 0;
  if (me.flip) { me.flip += dt * 9; if (me.flip >= 6.283) me.flip = 0; }
  u.body.rotation.x = me.flip; u.body.position.set(0, me.flip ? 1.6 - Math.cos(me.flip) * 1.6 : 0, me.flip ? -Math.sin(me.flip) * 1.6 : 0);
  u.legs[0].rotation.x = me.ground ? run * 0.8 : -0.5; u.legs[1].rotation.x = me.ground ? -run * 0.8 : 0.4;
  u.arms[0].rotation.x = -run * 0.7; u.arms[0].rotation.z = me.ground ? 0 : -1.5;
  u.arms[1].rotation.x = s.fire ? -0.5 : run * 0.5; u.arms[1].rotation.z = me.ground || s.fire ? 0 : 1.5;
  u.tails.forEach(function (tl, k) { tl.rotation.x = -0.5 + Math.min(1, speed / 9) * 0.7 + Math.sin(t * 9 + k * 2) * 0.16; });
  u.eyes.forEach(function (e) { e.scale.y = (t % 3.7) < 0.12 ? 0.12 : 1; });
  // the shadow shows where you will land
  var fl = floorAt(me.x, me.z, me.y);
  shadow.visible = fl > -900; shadow.position.set(me.x, fl + 0.07, me.z); shadow.scale.setScalar(Math.max(0.45, 0.95 - (me.y - fl) * 0.05));
}

function moveCamera(dt, s) {
  if (inStage()) return dollCam(dt, s);
  var speed = Math.hypot(me.vx, me.vz);
  if (speed > 3 && !me.bubble) {
    var behind = Math.atan2(Math.sin(me.face - camAngle), Math.cos(me.face - camAngle));
    if (Math.abs(behind) < 2.3) camAngle += behind * Math.min(1, 1.1 * dt);
  }
  camAngle -= s.cam * [1.3, 2.1, 3][save.turn] * dt;
  var far = 14, high = 7.5, cx = me.x - Math.sin(camAngle) * far, cz = me.z - Math.cos(camAngle) * far;
  // look over the top of anything in the way
  for (var tries = 0; tries < 3; tries++) {
    var blocked = level.solids.some(function (o) {
      for (var k = 0.25; k < 1; k += 0.15) {
        var x = me.x + (cx - me.x) * k, z = me.z + (cz - me.z) * k, y = me.y + 2.5 + (high - 2.5) * k;
        if (y < o.y && y > o.y - o.h && over(o, x, z, 0.4)) return true;
      }
      return false;
    }) || [0.3, 0.5, 0.7, 0.9, 1].some(function (k) { return level.h(me.x + (cx - me.x) * k, me.z + (cz - me.z) * k) > me.y + 2.5 + (high - 2.5) * k - 0.8; });
    if (!blocked) break;
    high += 5; cx = me.x - (me.x - cx) * 0.75; cz = me.z - (me.z - cz) * 0.75;
  }
  var floorY = me.bubble || me.wet ? me.y : Math.max(me.y, safe[safe.length - 1].y - 3);
  camera.position.lerp(new V3(cx, floorY + high, cz), Math.min(1, 4 * dt));
  camera.lookAt(me.x, floorY + 2, me.z);
}

// ---------- words and pictures on top ----------
function text(s, x, y, size, color, align) {
  c.font = '900 ' + size + 'px sans-serif'; c.textAlign = align || 'center'; c.textBaseline = 'middle';
  c.lineJoin = 'round'; c.lineWidth = Math.max(3, size / 6); c.strokeStyle = '#2b2a6b'; c.strokeText(s, x, y);
  c.fillStyle = color || '#fff'; c.fillText(s, x, y);
}
function card(x, y, w, h, color, r) { c.fillStyle = color; c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.fill(); }

var ITEM_ICON = {duck: '🦆', soap: '🧼', cookie: '🍪', sock: '🧦', gear: '⚙', carrot: '🥕', fish: '🐟', mitten: '🧤', moon: '🌙', key: '🔑'};
function face(who, x, y, r) {  // a little picture of the doll
  var d = who ? DOLLS[who] : null;
  if (!d) { c.font = (r * 1.4) + 'px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('🕹', x, y); return; }
  function dot(dx, dy, rr, col) { c.fillStyle = col; c.beginPath(); c.arc(x + dx * r, y + dy * r, rr * r, 0, 7); c.fill(); }
  dot(0, -0.05, 1, d.hair); dot(-0.75, -0.7, 0.35, d.hair); dot(0.75, -0.7, 0.35, d.hair); dot(0, 0.14, 0.82, d.skin);
  [-0.34, 0.34].forEach(function (e) { dot(e, 0.1, 0.27, '#fff'); dot(e, 0.12, 0.19, d.eye); dot(e, 0.12, 0.1, '#160f1e'); dot(e + 0.07, 0.04, 0.06, '#fff'); });
  dot(0, 0.58, 0.13, '#e8677d');
}

function goal() {
  if (level.id === 'hub') { var next = null; doors.forEach(function (d) { if (d.open && Math.abs(d.y - me.y) < 4 && (!next || !save.saved[d.id])) if (!next || save.saved[next.id]) next = d; }); return next; }
  if (portal) return portal;
  if (boss && boss.state !== 'dead') return boss;
  return cage;
}

function drawHud() {
  c.clearRect(0, 0, W, H);
  if (screen === 'title') {
    text('Eleanor’s', W / 2, 74, 62, '#ff8ac4'); text('Crib Life Adventure', W / 2, 152, 84, '#ffe135');
    text('Press A to play!', W / 2, 636 + Math.sin(t * 4) * 5, 46);
    text('Stick: move    A: jump    B: darts    B in the air: stomp', W / 2, 692, 22);
    if (inviteImage) { card(W - 160, H - 180, 136, 136, '#fff', 12); c.drawImage(inviteImage, W - 152, H - 172, 120, 120); text('Phone controller', W - 92, H - 24, 16); }
    return;
  }
  if (level.id !== 'hub') {
    // who you are saving, big stars, the friend's job, and one line saying what to do
    var who = level.doll, saved = save.saved[level.id];
    if (!splitNow) drawHearts(true);
    c.save(); c.translate(W / 2, 0); c.scale(0.62, 0.62); c.translate(-W / 2 + 120, 0);
    card(18, 14, 118, 118, saved ? '#ffe135' : '#ffffffee', 28); face(who, 77, 76, 46);
    if (!saved) text('🔒', 118, 112, 34);
    card(150, 14, 390, 74, '#ffffffdd', 26);
    for (var i = 0; i < 5; i++) text('★', 192 + i * 76, 53, 64, save.stars[level.id][i] ? '#ffd521' : '#c5c8de');
    if (job) { card(150, 96, 230, 50, '#ffffffdd', 18); text(job.done ? '✅ Job done' : ITEM_ICON[job.def.item] + ' ' + job.got + ' / 3', 265, 122, 30, '#fff'); }
    if (save.gifts[level.id]) { card(390, 96, 60, 50, '#ffffffdd', 18); text('🎁', 420, 122, 30); }
    c.restore();
    var todo = level.boss ? (save.saved.l5 ? 'You beat the claw!' : 'Shoot the green button!') : saved ? 'Saved! Find stars or go in the gold door' : 'Climb to the cage and save ' + DOLL_NAMES[who];
    // what to do shows for a few seconds, then gets out of the way
    if (t - since < 7) { c.font = '900 22px sans-serif'; var tw = c.measureText(todo).width + 36; card(W / 2 - tw / 2, 96, tw, 36, '#1b1f5acc', 16); text(todo, W / 2, 115, 22); }
  } else { c.save(); c.scale(0.62, 0.62); card(18, 14, 320, 90, '#ffffffdd', 28); text('★ ' + starCount() + ' / 50', 178, 60, 54, '#ffd521'); if (!upstairsOpen()) { card(18, 112, 320, 46, '#1b1f5acc', 18); text(UPSTAIRS - starCount() + ' more to go upstairs', 178, 136, 24); } c.restore(); }
  var g = goal();
  if (splitNow) drawSplitHud(); else if (g && Math.hypot(g.x - me.x, g.z - me.z) > 9) {
    var a = Math.atan2(g.x - me.x, g.z - me.z) - camAngle;
    c.save(); c.translate(W - 46, 42); c.scale(0.62, 0.62); c.rotate(Math.atan2(-Math.cos(a), -Math.sin(a)));
    c.beginPath(); c.moveTo(34, 0); c.lineTo(-16, -24); c.lineTo(-5, 0); c.lineTo(-16, 24); c.closePath();
    c.lineWidth = 7; c.strokeStyle = '#2b2a6b'; c.stroke(); c.fillStyle = '#ffe135'; c.fill(); c.restore();
  }
  if (banner && t - banner.at < 2.8) text('✨ ' + banner.text + ' ✨', W / 2, 200, 22 + 20 * Math.min(1, (t - banner.at) * 4), '#ffe135');
  if (subtitle && t - subtitle.at < 4.5) { c.font = '900 22px sans-serif'; var w = c.measureText(subtitle.text).width + 36; card(W / 2 - w / 2, H - 54, w, 38, '#1b1f5ab8', 18); text(subtitle.text, W / 2, H - 34, 22); }
  if (paused) drawMenu();
  text(fps + ' fps', W - 8, H - 10, 13, '#fff', 'right');
}

function drawMenu() {
  c.fillStyle = '#1b1f5ad8'; c.fillRect(0, 0, W, H);
  text('Paused', 420, 80, 62);
  MENU.forEach(function (m, i) {
    var y = 112 + i * 55, on = row === i;
    card(160, y, 520, 49, on ? '#ffe135' : '#ffffff22', 26);
    var label = m;
    if (i >= 1 && i <= 3) { var v = save.vol[['music', 'voice', 'sound'][i - 1]]; label += '   ' + (v ? '●●●'.slice(0, v) + '○○○'.slice(v) : 'off'); }
    if (i === 4) label += '   ' + ['slow', 'normal', 'fast'][save.turn];
    if (i === 5) label += '   ' + (two.on ? (two.active ? '2 players' : 'waiting for P2') : 'off');
    text(label, 420, y + 26, 30, on ? '#fff' : '#cfd4ff');
  });
  // a picture list of what to do here
  card(740, 140, 420, 440, '#ffffff', 30);
  c.fillStyle = '#2b2a6b'; c.font = '900 30px sans-serif'; c.textAlign = 'left'; c.textBaseline = 'middle';
  c.fillText(TITLES[level.id], 770, 180);
  var list = level.id === 'hub'
    ? [['🚪', 'Walk into a door'], ['👗', 'Try on an outfit'], ['⭐', starCount() + ' of 50 stars']]
    : [[save.saved[level.id] ? '✅' : '🔒', level.boss ? 'Beat the claw' : 'Save the doll'], [starCount(level.id) === 5 ? '✅' : '⭐', starCount(level.id) + ' of 5 stars'],
      [foes.every(function (f) { return f.dead; }) ? '✅' : '🎯', 'Bop all the toys'],
      [save.jobs[level.id] ? '✅' : '🤝', 'Help the friend'], [save.gifts[level.id] ? '✅' : '🎁', 'Find the present']];
  list.forEach(function (row, i) { c.font = '46px sans-serif'; c.fillText(row[0], 770, 250 + i * 68); c.font = '900 28px sans-serif'; c.fillText(row[1], 844, 250 + i * 68); });
  text('Stick: choose    A: pick    Start: play', W / 2, 636, 24);
  text(holdNew >= 0 ? 'Keep holding A to erase everything… ' + Math.ceil(3 - holdNew) : row === 7 ? 'Grown-ups: HOLD A for 3 seconds to erase all progress' : 'Grown-ups: hold Back to leave', W / 2, 682, holdNew >= 0 ? 32 : 22);
}

document.addEventListener('keydown', function (e) { if (!e.repeat) keys(e, 1); });
document.addEventListener('keyup', function (e) { keys(e, 0); });
function keys(e, v) {
  var k = {ArrowLeft: ['x', -1], ArrowRight: ['x', 1], ArrowUp: ['y', -1], ArrowDown: ['y', 1], ' ': ['a', 1], Enter: ['a', 1], b: ['b', 1], p: ['start', 1], q: ['l', 1], e: ['r', 1]}[e.key];
  if (k) input('keys', k[0], v ? k[1] : 0);
}

go('hub'); banner = null;
Audio3.init(); Audio3.say('title');
var before = 0;
requestAnimationFrame(function frame(now) {
  var dt = Math.min(0.04, (now - before) / 1000 || 0); before = now;
  update(dt); drawWorld(); drawHud();
  frames++; if (now - fpsAt > 1000) { fps = Math.round(frames * 1000 / (now - fpsAt)); frames = 0; fpsAt = now; }
  requestAnimationFrame(frame);
});
