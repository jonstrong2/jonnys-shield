// Elsie's Number Blocks: builds a fresh town, fields and sky each time.
var T = THREE, seed = 1, colliders = [], WORLD = 110, clouds = [], spinners = [];
function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
function between(a, b) { return a + rnd() * (b - a); }
function choice(list) { return list[Math.floor(rnd() * list.length)]; }

var bumps = [];
// Flat in the town, rolling hills around it.
function height(x, z) {
  var d = Math.hypot(x, z), k = Math.max(0, Math.min(1, (d - 30) / 25)), h = 0;
  for (var i = 0; i < bumps.length; i++) { var b = bumps[i]; h += b.h * Math.sin(x * b.fx + b.px) * Math.cos(z * b.fz + b.pz); }
  return (h + 2.2) * k;
}

var SKIES = [
  {name: 'Sunny morning', top: '#2f8cff', low: '#c9efff', sun: '#fff6c2', grass: '#6fd655', light: 1.0, extra: 'clouds'},
  {name: 'Cotton candy', top: '#8a7bff', low: '#ffc4e6', sun: '#fff0d0', grass: '#72d67a', light: 0.95, extra: 'clouds'},
  {name: 'Golden sunset', top: '#4a6be0', low: '#ffc06a', sun: '#ffe08a', grass: '#8fce4c', light: 0.95, extra: 'clouds'},
  {name: 'Rainbow day', top: '#3fa9ff', low: '#e6fbff', sun: '#fff6c2', grass: '#63d96a', light: 1.0, extra: 'rainbow'},
  {name: 'Starry evening', top: '#1d2670', low: '#7d6fd0', sun: '#f4f6ff', grass: '#4fbf7a', light: 0.85, extra: 'stars'},
  {name: 'Balloon festival', top: '#27a3e8', low: '#d8f7ff', sun: '#fff6c2', grass: '#7ad84e', light: 1.0, extra: 'balloons'}
];

// Glues many shapes into one mesh, so the Shield draws the whole town in one go.
function Lump() { this.p = []; this.n = []; this.c = []; }
Lump.prototype.add = function (geo, color, x, y, z, ry, sx, sy, sz) {
  var g = geo.index ? geo.toNonIndexed() : geo.clone();
  var m = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(0, ry || 0, 0)), new T.Vector3(sx || 1, sy || 1, sz || 1));
  g.applyMatrix4(m);
  var col = new T.Color(color), p = g.attributes.position.array, n = g.attributes.normal.array;
  for (var i = 0; i < p.length; i += 3) { this.p.push(p[i], p[i + 1], p[i + 2]); this.n.push(n[i], n[i + 1], n[i + 2]); this.c.push(col.r, col.g, col.b); }
  g.dispose();
};
Lump.prototype.mesh = function () {
  var g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
  return new T.Mesh(g, new T.MeshLambertMaterial({vertexColors: true}));
};

var BOX = new T.BoxGeometry(1, 1, 1), DOT = new T.SphereGeometry(1, 6, 4), BALL = new T.SphereGeometry(1, 10, 7), CONE = new T.ConeGeometry(1, 1, 8), POLE = new T.CylinderGeometry(1, 1, 1, 8), ROOF = new T.ConeGeometry(1, 1, 4);

function house(l, x, z, face) {
  var w = between(5, 7), h = between(3.6, 5.4), d = between(5, 6.5), y = height(x, z);
  var wall = choice(['#ffe8b0', '#ffb3c7', '#b7e3ff', '#d7c2ff', '#c4f2c0', '#ffd0a0', '#ffffff']);
  var roof = choice(['#ff5e57', '#ff8a3d', '#4f8dff', '#9b5de5', '#e84393', '#00b894']);
  var f = {x: Math.sin(face), z: Math.cos(face)}, r = {x: Math.cos(face), z: -Math.sin(face)};
  function at(side, up, out, sx, sy, sz, color) { l.add(BOX, color, x + r.x * side + f.x * out, y + up, z + r.z * side + f.z * out, face, sx, sy, sz); }
  at(0, h / 2, 0, w, h, d, wall);
  l.add(ROOF, roof, x, y + h + 1.6, z, face + Math.PI / 4, w * 0.82, 3.2, d * 0.82);
  at(0, 1.2, d / 2, 1.4, 2.4, 0.25, '#8a5a3b');
  [-1, 1].forEach(function (s) { at(s * w * 0.3, h * 0.62, d / 2, 1.25, 1.25, 0.2, '#fff'); at(s * w * 0.3, h * 0.62, d / 2 + 0.08, 0.95, 0.95, 0.16, '#7fd4ff'); });
  at(w * 0.28, h + 2, -d * 0.2, 0.8, 2, 0.8, '#c96b5a');
  colliders.push({x: x, z: z, r: Math.max(w, d) * 0.62});
}

function tree(l, x, z) {
  var y = height(x, z), s = between(0.8, 1.5), kind = Math.floor(rnd() * 3);
  var leaf = choice(['#2fbf5b', '#55d44a', '#24a86b', '#ff9ecb', '#ffb648', '#8fe04a']);
  l.add(POLE, '#8a5a3b', x, y + 1.4 * s, z, 0, 0.45 * s, 2.8 * s, 0.45 * s);
  if (kind === 0) { l.add(BALL, leaf, x, y + 3.9 * s, z, 0, 2.1 * s, 2 * s, 2.1 * s); l.add(BALL, leaf, x + s, y + 3 * s, z + 0.6 * s, 0, 1.2 * s, 1.2 * s, 1.2 * s); }
  else if (kind === 1) for (var i = 0; i < 3; i++) l.add(CONE, leaf, x, y + (3 + i * 1.3) * s, z, 0, (2.1 - i * 0.45) * s, 2.2 * s, (2.1 - i * 0.45) * s);
  else { l.add(BALL, leaf, x, y + 3.6 * s, z, 0, 1.7 * s, 2.5 * s, 1.7 * s); for (i = 0; i < 6; i++) l.add(BALL, '#ff4d6d', x + Math.cos(i) * 1.6 * s, y + (3 + i % 3) * s, z + Math.sin(i) * 1.6 * s, 0, 0.25, 0.25, 0.25); }
  colliders.push({x: x, z: z, r: 0.9 * s});
}

function buildSky(scene, sky) {
  var dome = new T.Mesh(new T.SphereGeometry(420, 24, 12), new T.ShaderMaterial({side: T.BackSide, depthWrite: false, fog: false,
    uniforms: {top: {value: new T.Color(sky.top)}, low: {value: new T.Color(sky.low)}, sun: {value: new T.Color(sky.sun)}, dir: {value: new T.Vector3(0.5, 0.45, -0.75).normalize()}},
    vertexShader: 'varying vec3 v; void main(){ v=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform vec3 top,low,sun,dir; varying vec3 v; void main(){ vec3 c=mix(low,top,pow(clamp(v.y,0.,1.),.6)); float s=max(dot(v,dir),0.); c+=sun*(smoothstep(.9975,.9985,s)+pow(s,90.)*.35); gl_FragColor=vec4(c,1.); }'}));
  scene.add(dome);
  clouds = []; spinners = [];
  var i, puff = new T.MeshBasicMaterial({color: sky.extra === 'stars' ? '#9a93e0' : '#ffffff', fog: false, transparent: true, opacity: 0.92});
  for (i = 0; i < (sky.extra === 'stars' ? 4 : 11); i++) {
    var lump = new Lump();
    for (var k = 0; k < 5; k++) lump.add(BALL, '#fff', between(-14, 14), between(-2, 3), between(-4, 4), 0, between(6, 11), between(4, 7), between(5, 8));
    var cloud = lump.mesh(); cloud.material = puff;
    cloud.userData = {a: rnd() * 6.283, r: between(190, 290), y: between(55, 120), speed: between(0.004, 0.012)};
    scene.add(cloud); clouds.push(cloud);
  }
  if (sky.extra === 'rainbow') ['#ff4d4d', '#ff9f1c', '#ffe135', '#4cd964', '#3aa8ff', '#9b5de5'].forEach(function (c, i) {
    var arc = new T.Mesh(new T.TorusGeometry(170 - i * 5, 2.6, 6, 48, Math.PI), new T.MeshBasicMaterial({color: c, fog: false, transparent: true, opacity: 0.75}));
    arc.position.set(0, -12, -240); scene.add(arc);
  });
  if (sky.extra === 'stars') {
    var pts = [];
    for (i = 0; i < 500; i++) { var a = rnd() * 6.283, b = between(0.08, 1.4); pts.push(Math.cos(a) * Math.cos(b) * 390, Math.sin(b) * 390, Math.sin(a) * Math.cos(b) * 390); }
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
    scene.add(new T.Points(g, new T.PointsMaterial({color: '#fff', size: 2.6, sizeAttenuation: false, fog: false})));
  }
  if (sky.extra === 'balloons') for (i = 0; i < 9; i++) {
    var l = new Lump(), col = choice(['#ff4d6d', '#ffca3a', '#4cc9f0', '#9b5de5', '#8ac926', '#ff924c']);
    l.add(BALL, col, 0, 0, 0, 0, 5, 6, 5); l.add(BALL, '#fff', 0, 0, 0, 0, 2, 6.1, 5.1); l.add(BOX, '#8a5a3b', 0, -8.5, 0, 0, 2.4, 1.8, 2.4);
    var bal = l.mesh(); bal.userData = {y: between(28, 60), a: rnd() * 6.283}; var a2 = rnd() * 6.283, d = between(60, 150);
    bal.position.set(Math.cos(a2) * d, bal.userData.y, Math.sin(a2) * d); scene.add(bal); spinners.push(bal);
  }
}

// A whole new place. Returns the scene and which sky it got.
function buildWorld(newSeed, skyIndex) {
  seed = newSeed % 2147483646 + 1; colliders = [];
  for (var w = 0; w < 6; w++) rnd();
  var sky = SKIES[skyIndex], scene = new T.Scene(), i, x, z, a, d;
  bumps = [0, 1, 2].map(function () { return {h: between(0.8, 2.4), fx: between(0.04, 0.09), fz: between(0.04, 0.09), px: between(0, 6), pz: between(0, 6)}; });
  scene.fog = new T.Fog(sky.low, 75, 240);
  scene.add(new T.HemisphereLight('#ffffff', '#86b86a', 0.7 * sky.light));
  var sun = new T.DirectionalLight(sky.sun, 0.46 * sky.light); sun.position.set(40, 60, -30); scene.add(sun);
  buildSky(scene, sky);

  var ground = new T.PlaneGeometry(360, 360, 110, 110); ground.rotateX(-Math.PI / 2);
  var pos = ground.attributes.position, cols = [], grass = new T.Color(sky.grass), c = new T.Color(), stone = new T.Color('#f2dcae'), path = new T.Color('#e8c98c');
  var lanes = [between(0, 1.5), 0, 0, 0].map(function (v, i, all) { return all[0] + i * Math.PI / 2; });
  for (i = 0; i < pos.count; i++) {
    x = pos.getX(i); z = pos.getZ(i); pos.setY(i, height(x, z)); d = Math.hypot(x, z);
    c.copy(grass).offsetHSL(0, 0, Math.sin(x * 0.11) * Math.cos(z * 0.13) * 0.05 + (rnd() - 0.5) * 0.025);
    lanes.forEach(function (t) { if (x * Math.cos(t) + z * Math.sin(t) > 0 && Math.abs(-x * Math.sin(t) + z * Math.cos(t)) < 3 && d < 80) c.copy(path); });
    if (d < 13) c.copy(stone);
    cols.push(c.r, c.g, c.b);
  }
  ground.setAttribute('color', new T.Float32BufferAttribute(cols, 3)); ground.computeVertexNormals();
  scene.add(new T.Mesh(ground, new T.MeshLambertMaterial({vertexColors: true})));

  var l = new Lump();
  // fountain in the middle of town
  l.add(POLE, '#d8dee9', 0, 0.45, 0, 0, 3.4, 0.9, 3.4); l.add(POLE, '#5ad1ff', 0, 0.8, 0, 0, 2.9, 0.35, 2.9);
  l.add(POLE, '#d8dee9', 0, 1.7, 0, 0, 0.5, 2.2, 0.5); l.add(BALL, '#8fe3ff', 0, 3.2, 0, 0, 0.9, 0.9, 0.9);
  colliders.push({x: 0, z: 0, r: 3.7});
  var houses = 7 + Math.floor(rnd() * 3);
  for (i = 0; i < houses; i++) {
    a = i / houses * 6.283 + between(-0.12, 0.12); d = between(19, 28);
    x = Math.cos(a) * d; z = Math.sin(a) * d;
    var onLane = lanes.some(function (t) { return x * Math.cos(t) + z * Math.sin(t) > 0 && Math.abs(-x * Math.sin(t) + z * Math.cos(t)) < 6; });
    if (!onLane) house(l, x, z, Math.atan2(-x, -z));
  }
  function open(x, z, room) { return colliders.every(function (o) { return Math.hypot(o.x - x, o.z - z) > o.r + room; }); }
  for (i = 0; i < 90; i++) { a = rnd() * 6.283; d = between(36, WORLD); x = Math.cos(a) * d; z = Math.sin(a) * d; if (open(x, z, 2)) tree(l, x, z); }
  for (i = 0; i < 420; i++) {  // flowers and mushrooms
    a = rnd() * 6.283; d = between(14, WORLD); x = Math.cos(a) * d; z = Math.sin(a) * d;
    if (!open(x, z, 0.5)) continue;
    var y = height(x, z);
    if (i % 14 === 0) { l.add(POLE, '#fff3e0', x, y + 0.4, z, 0, 0.22, 0.8, 0.22); l.add(BALL, '#ff5252', x, y + 0.85, z, 0, 0.65, 0.4, 0.65); }
    else { l.add(DOT, choice(['#fff', '#ffe135', '#ff7eb6', '#b388ff', '#ff8a5c']), x, y + 0.32, z, 0, 0.24, 0.16, 0.24); l.add(DOT, '#2f9e44', x, y + 0.12, z, 0, 0.08, 0.18, 0.08); }
  }
  for (i = 0; i < 46; i++) {  // a ring of far hills closes the valley
    a = i / 46 * 6.283; d = between(132, 160);
    l.add(BALL, choice(['#53c46b', '#46b58c', '#6bd06a']), Math.cos(a) * d, -3, Math.sin(a) * d, 0, between(16, 26), between(10, 22), between(16, 26));
  }
  scene.add(l.mesh());
  return {scene: scene, sky: sky, lane: lanes[0]};
}

function moveSky(dt, t) {
  clouds.forEach(function (c) { var u = c.userData; u.a += u.speed * dt; c.position.set(Math.cos(u.a) * u.r, u.y, Math.sin(u.a) * u.r); c.lookAt(0, u.y, 0); });
  spinners.forEach(function (b) { b.position.y = b.userData.y + Math.sin(t * 0.5 + b.userData.a) * 2.5; });
}
