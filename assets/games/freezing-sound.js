// Freezing: sound effects, a song for every land, and the talking.
var ac, song = null, songKey = '', quietUntil = 0, lastTalk = -9, TRACKS = {};
function tone(n, delay, len, type, vol, slide) {
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume();
    var o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + (delay || 0), f = 262 * Math.pow(2, n / 12);
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, s); if (slide) o.frequency.exponentialRampToValueAtTime(f * slide, s + len);
    g.gain.setValueAtTime(vol || 0.12, s); g.gain.exponentialRampToValueAtTime(0.001, s + len); o.connect(g); g.connect(ac.destination); o.start(s); o.stop(s + len);
  } catch (e) {}
}
function jingle(ns) { ns.forEach(function (n, i) { tone(n, i * 0.09, 0.4, 'triangle', 0.14); }); }
// big news is always said; chatter waits its turn
function say(s) {
  lastTalk = t; quietUntil = t + 0.6 + s.length * 0.065;
  if (window.TV) TV.say(s); else if (window.speechSynthesis) { speechSynthesis.cancel(); speechSynthesis.speak(new SpeechSynthesisUtterance(s)); }
}
function talk(s) { if (t - lastTalk > 4 && t > quietUntil) say(s); }
// the title and the village share a song; each land has its own
function music() {
  var key = screen === 'title' || screen === 'pick' ? 'village' : th ? th.id : 'village';
  if (key !== songKey) {
    if (song) song.pause();
    songKey = key; song = TRACKS[key] || (TRACKS[key] = new Audio('freezing-music/' + key + '.mp3'));
    song.loop = true; song.currentTime = 0; song.volume = 0.5; unlockMusic();
  }
  if (!song) return;
  var want = paused ? 0.12 : t < quietUntil ? 0.22 : 0.55;
  song.volume += (want - song.volume) * 0.08;
}
// a web browser only lets a song start after a button or a touch
function unlockMusic() { if (song && song.paused) { var p = song.play(); if (p && p.catch) p.catch(function () {}); } }
function stopMusic() { if (song) song.pause(); }
