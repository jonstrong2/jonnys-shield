// The picture: a WebGL "mode 7" floor and city sky, with ships and the screen text drawn on top.
var W = 960, H = 540, FOCAL = 520, CAMH = 46, BACK = 92;
// split screen uses a wider lens so each ship still fits in its half
function focalFor(view) { return view.h < H ? 270 : FOCAL; }
var glCanvas = document.getElementById('gl'), hud = document.getElementById('hud'), c = hud.getContext('2d');
glCanvas.width = hud.width = W; glCanvas.height = hud.height = H;
var gl = glCanvas.getContext('webgl', {antialias: false, alpha: false, preserveDrawingBuffer: false});
var program, uniforms = {}, floorTex, skyTex;

function shader(type, src) {
  var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
  return s;
}

function initGl() {
  program = gl.createProgram();
  gl.attachShader(program, shader(gl.VERTEX_SHADER, 'attribute vec2 a; void main(){ gl_Position=vec4(a,0.,1.); }'));
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, [
    '#ifdef GL_FRAGMENT_PRECISION_HIGH', 'precision highp float;', '#else', 'precision mediump float;', '#endif',
    'uniform sampler2D floorMap, skyMap; uniform vec4 view; uniform vec2 cam, dir; uniform float horizon, heading, focal;',
    'uniform vec3 fog, ground;',
    'void main(){',
    '  float x = gl_FragCoord.x - view.x - view.z*0.5;',
    '  float y = view.w - (gl_FragCoord.y - view.y);',          // down from the top of this player's view
    '  float below = y - horizon;',
    '  if (below < 1.0) {',
    '    float a = heading + atan(x / focal);',
    '    float up = -below / 210.0;',
    '    vec4 far = texture2D(skyMap, vec2(a/6.28318*3.0, clamp(1.0-up,0.0,1.0)*0.5));',
    '    vec4 near = texture2D(skyMap, vec2(a/6.28318*5.0 + 0.37, 0.5 + clamp(1.0-up*1.35,0.0,1.0)*0.5));',
    '    vec3 col = mix(far.rgb, near.rgb, near.a);',
    '    gl_FragColor = vec4(col, 1.0); return;',
    '  }',
    '  float dist = ' + CAMH + '.0 * focal / below;',
    '  float side = x * dist / focal;',
    '  vec2 w = cam + dir*dist + vec2(-dir.y, dir.x)*side;',
    '  vec3 col = ground;',
    '  if (w.x > 0.0 && w.y > 0.0 && w.x < 2048.0 && w.y < 2048.0) col = texture2D(floorMap, w/2048.0, -0.6).rgb;',
    '  float f = clamp((dist - 350.0)/1500.0, 0.0, 1.0);',
    '  gl_FragColor = vec4(mix(col, fog, f*f*0.9 + f*0.1), 1.0);',
    '}'].join('\n')));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  var a = gl.getAttribLocation(program, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  ['floorMap', 'skyMap', 'view', 'cam', 'dir', 'horizon', 'heading', 'focal', 'fog', 'ground'].forEach(function (n) { uniforms[n] = gl.getUniformLocation(program, n); });
  gl.uniform1i(uniforms.floorMap, 0); gl.uniform1i(uniforms.skyMap, 1);
}

function texture(unit, image, wrapX, old) {
  if (old) gl.deleteTexture(old);
  var t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrapX ? gl.REPEAT : gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return t;
}

// Top half: distant towers on the sunset sky. Bottom half: nearer towers on a clear background.
function paintSky(def) {
  var cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512;
  var g = cv.getContext('2d'), grad = g.createLinearGradient(0, 0, 0, 256), seed = 3;
  function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  grad.addColorStop(0, def.sky[0]); grad.addColorStop(0.65, def.sky[1]); grad.addColorStop(1, def.sky[2]);
  g.fillStyle = grad; g.fillRect(0, 0, 1024, 256);
  g.fillStyle = '#fff'; for (var i = 0; i < 160; i++) g.fillRect(rnd() * 1024, rnd() * 110, 1.5, 1.5);
  var orb = g.createRadialGradient(300, 150, 4, 300, 150, 90); orb.addColorStop(0, '#fff'); orb.addColorStop(0.45, def.sky[2]); orb.addColorStop(1, '#0000');
  g.fillStyle = orb; g.fillRect(200, 60, 200, 180);
  function towers(bottom, count, low, high, body, lights) {
    for (var i = 0; i < count; i++) {
      var w = 24 + rnd() * 46, x = i * 1024 / count + rnd() * 10, h = low + rnd() * (high - low);
      if (x + w > 1024) w = 1024 - x;
      g.fillStyle = body; g.fillRect(x, bottom - h, w, h);
      if (i % 4 === 0) g.fillRect(x + w / 2 - 2, bottom - h - 22, 4, 22);
      g.fillStyle = lights[i % lights.length];
      for (var y = bottom - h + 6; y < bottom - 6; y += 9) for (var wx = x + 4; wx < x + w - 5; wx += 8) if (rnd() < 0.34) g.fillRect(wx, y, 3, 4);
      if (i % 3 === 0) g.fillRect(x, bottom - h, w, 2);
    }
  }
  towers(256, 30, 40, 140, '#15123a', ['#8f7bff', '#5bd6ff']);
  towers(512, 16, 30, 190, '#070716', ['#ffd23f', '#22e0ff', '#ff4fd8']);
  return cv;
}

function loadScenery(track) {
  floorTex = texture(0, paintTrack(track), false, floorTex);
  skyTex = texture(1, paintSky(track.def), true, skyTex);
}

function rgb(hex) { return [1, 3, 5].map(function (i) { return parseInt(hex.substr(i, 2), 16) / 255; }); }

function cameraFor(r) {
  return {x: r.x - Math.cos(r.angle) * BACK, y: r.y - Math.sin(r.angle) * BACK, angle: r.angle, cos: Math.cos(r.angle), sin: Math.sin(r.angle)};
}

function drawFloor(cam, view, track, shake) {
  var horizon = Math.round(view.h * 0.4) + shake;
  gl.viewport(view.x, H - view.y - view.h, W, view.h);
  gl.uniform4f(uniforms.view, 0, H - view.y - view.h, W, view.h);
  gl.uniform2f(uniforms.cam, cam.x, cam.y); gl.uniform2f(uniforms.dir, cam.cos, cam.sin);
  gl.uniform1f(uniforms.focal, focalFor(view));
  gl.uniform1f(uniforms.horizon, horizon); gl.uniform1f(uniforms.heading, cam.angle);
  gl.uniform3fv(uniforms.fog, rgb(track.def.sky[1])); gl.uniform3fv(uniforms.ground, rgb(track.def.ground));
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  return horizon;
}

// Where a point on the track lands in a view. null if it is behind the camera.
function project(cam, view, horizon, x, y) {
  var dx = x - cam.x, dy = y - cam.y, dist = dx * cam.cos + dy * cam.sin, side = -dx * cam.sin + dy * cam.cos;
  if (dist < 24) return null;
  var k = focalFor(view) / dist;
  return {x: W / 2 + side * k, y: view.y + horizon + CAMH * k, k: k, dist: dist};
}

function glow(x, y, r, color) {
  var g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, color); g.addColorStop(1, color.slice(0, 7) + '00');
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
}

function poly(color, pts) {
  c.fillStyle = color; c.beginPath(); c.moveTo(pts[0], pts[1]);
  for (var i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  c.closePath(); c.fill();
}

// A hovercraft seen from behind; yaw is its heading relative to the camera.
function drawShip(x, y, k, color, yaw, lean, thrust, time, alpha) {
  var s = k * 0.34; if (s <= 0.05) return;
  c.save(); c.globalAlpha = alpha; c.translate(x, y); c.scale(s, s);
  c.fillStyle = '#0008'; c.beginPath(); c.ellipse(0, 2, 46, 9, 0, 0, 7); c.fill();
  c.translate(0, -16 + Math.sin(time * 9) * 1.6); c.rotate(lean * 0.16);
  var sway = Math.sin(yaw) * 34, narrow = Math.max(0.55, Math.abs(Math.cos(yaw)));
  c.scale(narrow, 1);
  poly(color, [-52, 8, -18, -10, sway, -34, 18, -10, 52, 8, 22, 12, -22, 12]);
  poly('#ffffff55', [-18, -10, sway, -34, 18, -10, 0, -4]);
  poly('#0d1024', [-12, -10, sway * 0.5, -24, 12, -10]);
  poly(color, [-52, 8, -58, -14, -40, 2]); poly(color, [52, 8, 58, -14, 40, 2]);
  poly('#151833', [-30, 2, 30, 2, 22, 14, -22, 14]);
  c.scale(1 / narrow, 1);
  if (thrust > 0) {
    var flame = thrust > 1 ? 24 : 12;
    glow(-16, 9, flame + Math.random() * 5, thrust > 1 ? '#fff6a0ee' : '#5fe8ffdd');
    glow(16, 9, flame + Math.random() * 5, thrust > 1 ? '#fff6a0ee' : '#5fe8ffdd');
  }
  c.restore();
}

// Posts along both rails and billboards beyond them, far ones first.
function scenery(cam, view, horizon, track, time) {
  var list = [];
  for (var i = 0; i < track.n; i += 4) {
    [-1, 1].forEach(function (s) { var p = beside(track, i, s * (HALF + 14)); list.push({x: p.x, y: p.y, kind: 0, i: i}); });
    if (i % 44 === 0) { var b = beside(track, i + 2, (i % 88 ? 1 : -1) * (HALF + 100)); list.push({x: b.x, y: b.y, kind: 1, i: i}); }
  }
  return list;
}

function drawThing(t, q, track, time) {
  if (t.kind === 0) {
    var h = 16 * q.k;
    c.fillStyle = '#e8f6ff'; c.fillRect(q.x - q.k, q.y - h, Math.max(1, 2 * q.k), h);
    glow(q.x, q.y - h, Math.max(1.5, (3.5 + Math.sin(time * 14 + t.i) * 1.2) * q.k), track.def.rail + 'ee');
  } else {
    var w = 70 * q.k, bh = 38 * q.k, top = q.y - 90 * q.k, n = (t.i / 44) % 4;
    c.fillStyle = '#0a0c1e'; c.fillRect(q.x - 2 * q.k, top, 4 * q.k, 90 * q.k);
    c.fillStyle = '#10142c'; c.fillRect(q.x - w / 2, top, w, bh);
    c.strokeStyle = ['#22e0ff', '#ff4fd8', '#ffd23f', '#7cff5c'][n]; c.lineWidth = Math.max(1, 2.5 * q.k); c.strokeRect(q.x - w / 2, top, w, bh);
    if (q.k > 0.25) {
      c.fillStyle = c.strokeStyle; c.font = 'bold ' + (13 * q.k) + 'px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(['JONNY\'S', 'DRIFT', 'NOVA', 'SHIELD UP'][n], q.x, top + bh / 2);
    }
  }
}
