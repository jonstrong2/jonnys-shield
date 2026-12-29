// Voices (recorded clips), music and effects. Each has its own volume, 0 to 3.
var Audio3 = (function () {
  var ac, out = {}, cache = {}, speaking = null, waiting = [], tune = 0, step = 0, nextAt = 0, noise, vol = {music: 2, voice: 3, sound: 2};
  var LEVEL = {music: 0.09, voice: 0.36, sound: 0.2};
  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    var A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    ac = new A();
    ['music', 'voice', 'sound'].forEach(function (k) { out[k] = ac.createGain(); out[k].connect(ac.destination); set(k, vol[k]); });
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    var d = noise.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    setInterval(schedule, 40);
  }
  function set(k, v) { vol[k] = v; if (out[k]) out[k].gain.value = LEVEL[k] * v; }
  function hz(n) { return 440 * Math.pow(2, (n - 69) / 12); }
  function tone(f, at, len, type, v, bus, slide) {
    var o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, at); if (slide) o.frequency.exponentialRampToValueAtTime(slide, at + len);
    g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(v, at + 0.012); g.gain.exponentialRampToValueAtTime(0.001, at + len);
    o.connect(g); g.connect(bus || out.sound); o.start(at); o.stop(at + len + 0.02);
  }
  function hiss(at, len, v, f, bus) {
    var s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noise; b.type = 'bandpass'; b.frequency.value = f;
    g.gain.setValueAtTime(v, at); g.gain.exponentialRampToValueAtTime(0.001, at + len);
    s.connect(b); b.connect(g); g.connect(bus || out.sound); s.start(at); s.stop(at + len);
  }
  // a music box band: every place has its own tune
  var SONGS = [
    {bpm: 96, root: 60, tune: [0, 4, 7, 9, 7, 4, 2, -1, 5, 9, 12, 9, 7, -1, 4, -1]},
    {bpm: 116, root: 62, tune: [7, -1, 7, 9, 12, -1, 9, 7, 4, -1, 7, 4, 2, 4, 0, -1]},
    {bpm: 104, root: 65, tune: [0, -1, 7, -1, 9, 7, 12, -1, 9, -1, 7, 4, 2, -1, 4, -1]},
    {bpm: 126, root: 67, tune: [12, 9, 7, 9, 4, 7, 9, -1, 14, 12, 9, 7, 4, 2, 0, -1]},
    {bpm: 90, root: 57, tune: [0, -1, 3, 7, -1, 10, 7, -1, 5, -1, 8, 12, -1, 7, 3, -1]},
    {bpm: 112, root: 58, tune: [0, 3, 0, 7, 0, 3, 8, 7, 0, 3, 0, 10, 8, 7, 3, -1]}
  ];
  var place = 'hub', ambientAt = 0;
  // the sound of each place: drips, crickets, birds, wind
  function ambience() {
    if (ac.currentTime < ambientAt) return;
    var t = ac.currentTime + 0.05, i;
    ambientAt = t + 1.5 + Math.random() * 3;
    if (place === 'l2') tone(900 + Math.random() * 300, t, 0.09, 'sine', 0.22, null, 500);
    else if (place === 'l4' || place === 'l10') { if (place === 'l4') for (i = 0; i < 4; i++) tone(4200, t + i * 0.07, 0.04, 'sine', 0.08); else { tone(420, t, 0.35, 'sine', 0.14, null, 360); tone(420, t + 0.45, 0.5, 'sine', 0.14, null, 330); } }
    else if (place === 'l1' || place === 'l6' || place === 'l7') for (i = 0; i < 3; i++) tone(2200 + Math.random() * 1400, t + i * 0.11, 0.09, 'sine', 0.09, null, 2600 + Math.random() * 1200);
    else if (place === 'l8') hiss(t, 1.6, 0.06, 400);
    else if (place === 'l9') tone(1400 + Math.random() * 900, t, 0.5, 'sine', 0.07);
  }
  function schedule() {
    if (!ac || ac.state !== 'running') return;
    ambience();
    var s = SONGS[tune], beat = 60 / s.bpm / 2;
    if (nextAt < ac.currentTime) nextAt = ac.currentTime + 0.05;
    while (nextAt < ac.currentTime + 0.25) {
      var i = step % 16, bar = Math.floor(step / 16) % 4, up = [0, 5, 7, 0][bar], n = s.tune[i];
      if (n >= 0 && !(bar === 3 && i > 11)) { tone(hz(s.root + 12 + n + (bar === 2 ? 2 : up === 5 ? 5 : 0)), nextAt, beat * 2.4, 'sine', 0.8, out.music); tone(hz(s.root + 24 + n), nextAt, beat, 'triangle', 0.12, out.music); }
      if (i % 4 === 0) tone(hz(s.root - 24 + up), nextAt, beat * 3, 'triangle', 0.9, out.music);
      if (i % 4 === 2) { tone(hz(s.root + up), nextAt, beat, 'triangle', 0.25, out.music); tone(hz(s.root + 4 + up), nextAt, beat, 'triangle', 0.18, out.music); }
      if (i % 2 === 1) hiss(nextAt, 0.04, 0.12, 7000, out.music);
      nextAt += beat; step++;
    }
  }
  function clip(key, done) {
    if (cache[key]) return done(cache[key]);
    if (!CLIPS[key]) return;
    var raw = atob(CLIPS[key]), bytes = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
    ac.decodeAudioData(bytes.buffer, function (b) { cache[key] = b; done(b); }, function () {});
  }
  function start(buffer) { var s = ac.createBufferSource(); s.buffer = buffer; s.connect(out.voice); s.start(); return s; }
  function nextLine() {
    if (speaking || !waiting.length) return;
    var key = waiting.shift(), mine = speaking = {};
    clip(key, function (b) { if (speaking !== mine) return; mine.node = start(b); mine.node.onended = function () { if (speaking === mine) { speaking = null; nextLine(); } }; });
  }
  return {
    init: init, set: set, vol: vol,
    ambient: function (where) { place = where; },
    music: function (which) { if (which !== tune) { tune = which; step = 0; } },
    // lines wait their turn; now cuts in
    say: function (key, now) {
      if (!ac) return;
      if (now) { waiting = []; if (speaking && speaking.node) speaking.node.onended = null, speaking.node.stop(); speaking = null; }
      if (waiting.length < 3) waiting.push(key);
      nextLine();
    },
    // the hero's little shouts play over the top
    yell: function (key) {
      var same = [key, key + 'b', key + 'c'].filter(function (k) { return CLIPS[k]; });
      if (ac && !speaking && same.length) clip(same[Math.floor(Math.random() * same.length)], start);
    },
    play: function (name, n) {
      if (!ac) return;
      var t = ac.currentTime;
      if (name === 'jump') tone(hz(62 + (n - 1) * 5), t, 0.22, 'square', 0.25, null, hz(74 + (n - 1) * 6));
      if (name === 'land') hiss(t, 0.08, 0.25, 500);
      if (name === 'dart') { tone(900, t, 0.1, 'square', 0.18, null, 300); hiss(t, 0.07, 0.3, 3000); }
      if (name === 'bop') { tone(300, t, 0.18, 'sine', 0.9, null, 90); hiss(t, 0.12, 0.4, 1200); tone(1200, t + 0.08, 0.12, 'sine', 0.3); }
      if (name === 'star') [72, 76, 79, 84, 88].forEach(function (m, i) { tone(hz(m), t + i * 0.08, 0.35, 'triangle', 0.6); });
      if (name === 'bubble') for (var i = 0; i < 4; i++) tone(400 + i * 130, t + i * 0.07, 0.12, 'sine', 0.5, null, 700 + i * 130);
      if (name === 'pop') { hiss(t, 0.1, 0.9, 2000); tone(700, t, 0.1, 'sine', 0.5, null, 1400); }
      if (name === 'splash') hiss(t, 0.5, 0.7, 700);
      if (name === 'boing') tone(160, t, 0.45, 'sine', 0.9, null, 700);
      if (name === 'plop') { tone(520, t, 0.09, 'sine', 0.9, null, 130); hiss(t, 0.05, 0.3, 700); }
      if (name === 'coin') { tone(hz(79 + (n || 0)), t, 0.09, 'square', 0.16); tone(hz(86 + (n || 0)), t + 0.05, 0.18, 'triangle', 0.45); }
      if (name === 'bump') tone(220, t, 0.25, 'sine', 0.7, null, 110);
      if (name === 'open') [60, 64, 67, 72, 76, 79].forEach(function (m, i) { tone(hz(m), t + i * 0.1, 0.4, 'square', 0.25); });
      if (name === 'claw') tone(90, t, 0.7, 'sawtooth', 0.35, null, 60);
      if (name === 'tick') tone(800, t, 0.05, 'square', 0.3);
      if (name === 'step') hiss(t, 0.05, 0.12, 900);
      if (name === 'flower') tone(1100 + Math.random() * 700, t, 0.12, 'sine', 0.25, null, 1900);
    },
    pause: function (on) { if (ac) ac[on ? 'suspend' : 'resume'](); }
  };
})();
