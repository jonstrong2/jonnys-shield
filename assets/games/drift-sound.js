// Original synth music and effects, made on the fly. Nothing to download.
var Sound = (function () {
  var ac, master, music, engines = [], noise, step = 0, nextAt = 0, playing = false, tune = 0;
  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    var A = window.AudioContext || window.webkitAudioContext;
    if (!A) return;
    ac = new A(); master = ac.createGain(); master.gain.value = 0.55; master.connect(ac.destination);
    music = ac.createGain(); music.gain.value = 0.35; music.connect(master);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    var d = noise.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    setInterval(schedule, 40);
  }
  function tone(freq, at, len, type, vol, out, slide) {
    var o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, at);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, at + len);
    g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(0.001, at + len);
    o.connect(g); g.connect(out || master); o.start(at); o.stop(at + len + 0.02);
  }
  function hiss(at, len, vol, freq, out) {
    var s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noise; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.8;
    g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(0.001, at + len);
    s.connect(f); f.connect(g); g.connect(out || master); s.start(at); s.stop(at + len);
  }
  function schedule() {
    if (!playing || !ac) return;
    var beat = 60 / [138, 146, 154][tune] / 4;
    if (nextAt < ac.currentTime) nextAt = ac.currentTime + 0.05;
    while (nextAt < ac.currentTime + 0.2) {
      var roots = [[45, 41, 43, 40], [47, 50, 43, 45], [38, 38, 41, 36]][tune];
      var root = roots[Math.floor(step / 32) % 4], hz = function (n) { return 440 * Math.pow(2, (n - 69) / 12); };
      if (step % 2 === 0) tone(hz(root + (step % 8 === 6 ? 12 : 0)), nextAt, beat * 1.7, 'sawtooth', 0.22, music);
      tone(hz(root + 24 + [0, 7, 12, 15, 19, 15, 12, 7][(step + (step >> 4)) % 8]), nextAt, beat * 0.9, 'square', 0.07, music);
      if (step % 64 >= 32 && step % 4 === 0) tone(hz(root + 36 + [0, 3, 7, 10, 12, 10, 7, 3][(step >> 2) % 8]), nextAt, beat * 3.6, 'triangle', 0.16, music);
      if (step % 4 === 0) tone(150, nextAt, 0.16, 'sine', 0.8, music, 40);
      if (step % 8 === 4) hiss(nextAt, 0.14, 0.45, 1800, music);
      if (step % 2 === 1) hiss(nextAt, 0.04, 0.18, 8000, music);
      nextAt += beat; step++;
    }
  }
  return {
    init: init,
    music: function (on, which) { if (which !== undefined && which !== tune) { tune = which; step = 0; } playing = on; },
    engine: function (i, speed, boost, on) {
      if (!ac) return;
      var e = engines[i];
      if (!e) {
        var o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain();
        o.type = 'sawtooth'; f.type = 'lowpass'; g.gain.value = 0; o.connect(f); f.connect(g); g.connect(master); o.start();
        e = engines[i] = {o: o, f: f, g: g};
      }
      var t = ac.currentTime;
      e.o.frequency.setTargetAtTime(48 + speed * 0.22 + i * 7 + (boost ? 30 : 0), t, 0.05);
      e.f.frequency.setTargetAtTime(300 + speed * 2 + (boost ? 900 : 0), t, 0.05);
      e.g.gain.setTargetAtTime(on ? 0.05 + speed / 9000 : 0, t, 0.08);
    },
    play: function (name) {
      if (!ac) return;
      var t = ac.currentTime;
      if (name === 'rail') { hiss(t, 0.2, 0.7, 3000); tone(120, t, 0.18, 'square', 0.3, null, 60); }
      if (name === 'boost') { hiss(t, 0.6, 0.45, 700); tone(180, t, 0.5, 'sawtooth', 0.16, null, 640); }
      if (name === 'pad') { tone(330, t, 0.35, 'square', 0.22, null, 1320); hiss(t, 0.4, 0.3, 2500); }
      if (name === 'lap') [660, 880, 1320].forEach(function (f, i) { tone(f, t + i * 0.09, 0.16, 'square', 0.2); });
      if (name === 'finish') [523, 659, 784, 1047, 784, 1047].forEach(function (f, i) { tone(f, t + i * 0.13, 0.25, 'square', 0.25); });
      if (name === 'boom') { hiss(t, 1.2, 1, 250); tone(160, t, 1, 'sawtooth', 0.5, null, 30); }
      if (name === 'beep') tone(440, t, 0.18, 'square', 0.3);
      if (name === 'go') tone(880, t, 0.55, 'square', 0.3);
      if (name === 'tick') tone(700, t, 0.05, 'square', 0.15);
      if (name === 'heal') tone(900 + Math.random() * 500, t, 0.08, 'sine', 0.16);
    },
    pause: function (on) { if (ac) ac[on ? 'suspend' : 'resume'](); }
  };
})();
