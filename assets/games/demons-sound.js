// Original songs, made on the spot: drums, bass and a bright lead. Nothing is sampled.
var ac = null, master = null, noiseBuf = null, nextStep = 0, step = 0, muted = false;
function audio() {
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = 0.7; master.connect(ac.destination);
      noiseBuf = ac.createBuffer(1, ac.sampleRate * 0.3, ac.sampleRate);
      var d = noiseBuf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state === 'suspended') ac.resume();
  } catch (e) {}
  return ac;
}
function tone(n, at, len, type, vol, slide) {
  if (!audio()) return;
  var o = ac.createOscillator(), g = ac.createGain(), s = Math.max(at || ac.currentTime, ac.currentTime), f = 262 * Math.pow(2, n / 12);
  o.type = type || 'triangle'; o.frequency.setValueAtTime(f, s); if (slide) o.frequency.exponentialRampToValueAtTime(f * slide, s + len);
  g.gain.setValueAtTime(vol, s); g.gain.exponentialRampToValueAtTime(0.001, s + len); o.connect(g); g.connect(master); o.start(s); o.stop(s + len + 0.02);
}
function hiss(at, len, vol, hz) {
  var src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  src.buffer = noiseBuf; f.type = 'highpass'; f.frequency.value = hz;
  g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(0.001, at + len); src.connect(f); f.connect(g); g.connect(master); src.start(at); src.stop(at + len);
}
function sfx(name) {
  if (!audio()) return;
  var n = ac.currentTime;
  if (name === 'alarm') { tone(16, n, 0.14, 'square', 0.09); tone(11, n + 0.16, 0.14, 'square', 0.09); }
  else if (name === 'lava') { tone(-17, n, 0.9, 'sawtooth', 0.14, 2.5); hiss(n, 0.8, 0.2, 500); }
  else if (name === 'dash') { hiss(n, 0.16, 0.16, 1400); tone(7, n, 0.14, 'sawtooth', 0.05, 2.5); }
  else if (name === 'jump') tone(3, n, 0.16, 'triangle', 0.1, 2.2);
  else if (name === 'sing') tone([12, 16, 19, 24][Math.random() * 4 | 0], n, 0.12, 'sine', 0.08);
  else if (name === 'slash') { hiss(n, 0.14, 0.13, 2200); tone([19, 21, 23][Math.random() * 3 | 0], n, 0.1, 'triangle', 0.05, 0.5); }
  else if (name === 'hit') { tone(-5, n, 0.1, 'square', 0.08, 0.4); hiss(n, 0.06, 0.14, 900); }
  else if (name === 'pop') { tone(7, n, 0.15, 'square', 0.07, 2.5); hiss(n, 0.1, 0.12, 3000); }
  else if (name === 'ouch') tone(2, n, 0.25, 'triangle', 0.16, 0.5);
  else if (name === 'spin') tone(0, n, 0.3, 'sawtooth', 0.07, 4);
  else if (name === 'free') [12, 16, 19, 24].forEach(function (k, i) { tone(k, n + i * 0.07, 0.25, 'triangle', 0.14); });
  else if (name === 'gift') [0, 4, 7, 12, 16].forEach(function (k, i) { tone(k, n + i * 0.08, 0.35, 'triangle', 0.15); });
  else if (name === 'move') tone(14, n, 0.08, 'square', 0.05);
  else if (name === 'chorus') [0, 4, 7, 12, 7, 12, 16, 19, 24].forEach(function (k, i) { tone(k, n + i * 0.09, 0.5, 'sawtooth', 0.07); tone(k - 12, n + i * 0.09, 0.5, 'sine', 0.14); });
}
// chords are semitone offsets; each melody is 32 eighth notes, null is a rest
var _ = null, SONGS = [
  {bpm: 118, chords: [0, 7, 9, 5], lead: [12, _, 16, 19, _, 19, 16, _, 14, _, 14, 19, _, 14, 11, _, 12, 12, 16, _, 21, _, 19, 16, 17, _, 16, 14, _, 12, _, _]},
  {bpm: 124, chords: [9, 5, 0, 7], lead: [21, 21, _, 19, 16, _, 12, _, 17, _, 21, _, 19, 17, 16, _, 16, _, 12, 16, 19, _, 24, _, 23, _, 19, _, 14, 16, 19, _]},
  {bpm: 112, chords: [5, 7, 4, 9], lead: [17, _, 21, _, 24, 21, _, 17, 19, _, 23, _, 19, _, 14, _, 16, 19, _, 23, _, 19, 16, _, 21, _, 16, _, 12, _, _, _]},
  {bpm: 138, chords: [9, 9, 5, 7], lead: [9, 12, 16, 12, 9, _, 21, _, 9, 12, 16, 12, 19, 16, 12, _, 5, 9, 12, 9, 17, _, 12, _, 7, 11, 14, 11, 19, 17, 16, 14]}];
function music(song) {
  if (!audio() || ac.state !== 'running') return;
  var s = SONGS[song], beat = 30 / s.bpm, now = ac.currentTime;
  if (nextStep < now) nextStep = now + 0.05;
  while (nextStep < now + 0.2) {
    var i = step % 32, root = s.chords[(i / 8) | 0], at = nextStep;
    if (i % 4 === 0) tone(-24, at, 0.18, 'sine', 0.3, 0.4);            // kick
    if (i % 4 === 2) hiss(at, 0.14, 0.12, 1500);                       // clap
    hiss(at, 0.04, i % 2 ? 0.06 : 0.03, 7000);                         // hat
    tone(root - 24 + (i % 2 ? 12 : 0), at, beat * 0.9, 'triangle', 0.11);
    if (i % 8 === 2 || i % 8 === 5) [0, root % 12 === 9 || root % 12 === 4 ? 3 : 4, 7].forEach(function (k) { tone(root + k, at, 0.14, 'square', 0.018); });
    var verse = (step / 32 | 0) % 4;
    if (s.lead[i] !== null && verse !== 2) { tone(s.lead[i], at, beat * 1.4, 'square', 0.035); tone(s.lead[i], at, beat * 1.4, 'sine', 0.06); }
    else if (verse === 2) tone(root + [12, 19, 16, 19][i % 4], at, beat, 'sine', 0.05);
    nextStep += beat; step++;
  }
}

// ---------- your own songs ----------
// The start of a file's name in the songs folder says where it plays: action, calm, lava or boss.
// Each kind keeps its own player, so the action song can stop when a room is cleared and carry on after.
var LEVEL = {action: 0.6, calm: 0.5, lava: 0.85, boss: 0.65}, tracks = {};
function songsFor(kind) { return (window.TUNES || []).filter(function (n) { return n.toLowerCase().indexOf(kind) === 0; }); }
Object.keys(LEVEL).forEach(function (kind) {
  var list = songsFor(kind);
  if (!list.length) return;
  list.sort(function () { return Math.random() - 0.5; });
  var el = new Audio(), tr = tracks[kind] = {el: el, list: list, at: 0, broken: false};
  el.preload = 'auto'; el.volume = 0; el.loop = kind === 'calm' || kind === 'boss' || (kind === 'action' && list.length === 1);
  el.addEventListener('error', function () { tr.broken = true; });
  el.addEventListener('ended', function () { if (kind !== 'action') return; tr.at = (tr.at + 1) % list.length; el.src = 'songs/' + encodeURIComponent(list[tr.at]); });
  el.src = 'songs/' + encodeURIComponent(list[0]);
});
function hasSong(kind) { return !!tracks[kind] && !tracks[kind].broken; }
function songsReady() { return Object.keys(tracks).every(function (k) { return tracks[k].broken || tracks[k].el.readyState >= 3; }); }
function songName(kind) { return tracks[kind] ? tracks[kind].list[tracks[kind].at] : ''; }
// called on the very first press, which some browsers insist on before they will play anything
function unlockSongs() {
  audio();
  Object.keys(tracks).forEach(function (k) { var el = tracks[k].el, q = el.play(); if (q && q.then) q.then(function () { if (el.volume === 0) { el.pause(); el.currentTime = 0; } }, function () {}); });
}
function restartSong(kind) { var tr = tracks[kind]; if (!tr) return; try { tr.el.currentTime = 0; } catch (e) {} tr.el.volume = LEVEL[kind]; }
function songTime(kind) { return tracks[kind] ? tracks[kind].el.currentTime : 0; }
// fades toward the one that should be playing; returns false if there is no song for it
function mixSongs(want, dt, quieter) {
  Object.keys(tracks).forEach(function (kind) {
    var el = tracks[kind].el, on = kind === want, goal = on ? LEVEL[kind] * (quieter ? 0.6 : 1) : 0, step = dt * 1.4;
    el.volume = Math.max(0, Math.min(1, el.volume + Math.max(-step, Math.min(step, goal - el.volume))));
    if (on && el.paused && !el.ended) { var q = el.play(); if (q && q.catch) q.catch(function () {}); }
    else if (on && el.ended && kind === 'action') { var r = el.play(); if (r && r.catch) r.catch(function () {}); }
    else if (!on && el.volume < 0.01 && !el.paused) el.pause();
  });
  return hasSong(want);
}
function songHold() { Object.keys(tracks).forEach(function (k) { if (!tracks[k].el.paused) tracks[k].el.pause(); }); }
