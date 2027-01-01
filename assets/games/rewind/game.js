// Be Kind, Rewind: the TV runs the whole game; phones are buzzers.
var TVB = window.TVB || {send: function () {}, say: function () {}, quit: function () {}};
var $ = function (i) { return document.getElementById(i); };
var COLORS = ['#35e0d0', '#ff4fa3', '#ffd93d', '#a78bfa', '#7bdc4a', '#ff9f43', '#5aa9ff', '#ff6b6b'];
var TYPES = {
  song: {name: 'Name That Song', line: 'Buzz when you know the title.', music: true},
  who: {name: 'Who Is This?', line: 'Buzz when you know the artist.', music: true},
  year: {name: 'What Year?', line: 'Everybody picks. Closest wins.', music: true, all: true},
  trivia: {name: 'Straight Trivia', line: 'Everybody answers.', all: true},
  headlines: {name: 'Headlines', line: 'It was on the news. Everybody answers.', all: true},
  bad: {name: 'Bad Description', line: 'Explained terribly. Name the movie.'},
  emoji: {name: 'Emoji Charades', line: 'Name the movie from the pictures.'},
  first: {name: 'Which Came First?', line: 'Pick the older one.', all: true},
  fake: {name: 'Real or Fake?', line: 'Did this actually happen?', all: true},
  price: {name: 'Price Check', line: 'Closest wins.', all: true}
};
var ROASTS = [
  'Wrong! You buzzed with the confidence of someone who has never been right.', 'Nope. Were you even alive for this, or just taking up space?',
  'Oh honey, no. Put the phone down and think about what you have done.', 'So wrong, Blockbuster just charged you a late fee.',
  'Incorrect, dumbass.', 'Holy shit. Not even close. Not even the same decade.', 'Your Tamagotchi died for this?',
  'Somebody peaked in dial-up, and it was not you.', 'What the fuck was that?', 'That answer belongs in the clearance bin at Sam Goody.',
  'Wrong. Your parents wasted that cable bill.', 'Bless your stupid little heart.', 'Absolutely the fuck not.', 'Did you learn that from a Snapple cap?',
  'You absolute walnut.', 'Confidently full of shit. Love that for you.', 'Even Clippy is embarrassed for you.', 'Nah. Go blow in your cartridge and try again.',
  'That was dogshit and you know it.', 'Wrong as frosted tips.', 'Jesus Christ. Read a TV Guide.', 'Your brain is still buffering.',
  'Loud, proud, and completely fucking wrong.', 'Somewhere, your high school is taking back your diploma.', 'You suck, and I mean that with love. Mostly.',
  'Swing and a miss, jackass.', 'That guess smelled like a Bath and Body Works exploded on a bad idea.', 'Not it, chief. Not even a little bit.',
  'Were you raised by wolves with no MTV?', 'Wow. Just wow. Shit tier.'];
// the ones that make sense when nobody had to buzz
var QUIET_ROASTS = ROASTS.filter(function (r) { return !/buzz/i.test(r); });
var CHEERS = ['Look who finally did something useful.', 'Correct, you smug bastard.', 'Nailed it.', 'Okay, show off.', 'Hell yes.', 'Right. Nerd.', 'Damn, that was fast.', 'Correct. Do not let it go to your head.'];
var STEALS = ['Stolen! Right out from under your sorry ass.', 'Yoink.', 'Thanks for the free points, sucker.', 'That is some cold blooded shit.'];
var NOBODY = ['Nobody? Not one of you? Jesus. What a waste of electricity.', 'Crickets. Useless, all of you.', 'Wow. A whole room of dumbasses.', 'Not a single one of you? Embarrassing.'];
// a piece of the past for each player: drawn here so there are no pictures to load
var AVATARS = [
  ['Cassette', '<rect x="2" y="16" width="96" height="66" rx="8" fill="C"/><rect x="12" y="25" width="76" height="34" rx="4" fill="#fff6e9"/><circle cx="32" cy="42" r="9" fill="#120b2e"/><circle cx="68" cy="42" r="9" fill="#120b2e"/><path d="M24 82l7-17h38l7 17z" fill="#120b2e"/>'],
  ['Tamagotchi', '<ellipse cx="50" cy="52" rx="42" ry="46" fill="C"/><rect x="27" y="28" width="46" height="38" rx="6" fill="#cfe8c0"/><path d="M36 40h7v7h-7zM57 40h7v7h-7zM40 53h20v5H40z" fill="#120b2e"/><circle cx="32" cy="80" r="5" fill="#fff6e9"/><circle cx="50" cy="85" r="5" fill="#fff6e9"/><circle cx="68" cy="80" r="5" fill="#fff6e9"/>'],
  ['Flip phone', '<rect x="24" y="2" width="52" height="46" rx="10" fill="C"/><rect x="32" y="10" width="36" height="28" rx="3" fill="#120b2e"/><rect x="24" y="52" width="52" height="46" rx="10" fill="C"/><path d="M33 61h7v6h-7zM47 61h7v6h-7zM61 61h7v6h-7zM33 73h7v6h-7zM47 73h7v6h-7zM61 73h7v6h-7zM33 85h7v6h-7zM47 85h7v6h-7zM61 85h7v6h-7z" fill="#fff6e9"/>'],
  ['Pager', '<rect x="4" y="22" width="92" height="58" rx="10" fill="C"/><rect x="14" y="31" width="72" height="24" rx="3" fill="#cfe8c0"/><path d="M21 37h9v12h-9zM36 37h9v12h-9zM51 37h9v12h-9z" fill="#120b2e"/><circle cx="30" cy="68" r="6" fill="#fff6e9"/><circle cx="55" cy="68" r="6" fill="#fff6e9"/>'],
  ['Floppy', '<path d="M8 6h72l12 12v76H8z" fill="C"/><rect x="26" y="6" width="44" height="30" fill="#fff6e9"/><rect x="54" y="10" width="10" height="22" fill="#120b2e"/><rect x="20" y="52" width="60" height="42" fill="#fff6e9"/><path d="M27 62h46M27 72h46M27 82h30" stroke="#120b2e" stroke-width="4"/>'],
  ['Handheld', '<rect x="16" y="2" width="68" height="96" rx="12" fill="C"/><rect x="24" y="11" width="52" height="40" rx="4" fill="#cfe8c0"/><path d="M28 66h8v-8h9v8h8v9h-8v8h-9v-8h-8z" fill="#120b2e"/><circle cx="68" cy="65" r="7" fill="#120b2e"/><circle cx="60" cy="80" r="7" fill="#120b2e"/>']
];
function avatar(i, color, size) { return '<svg viewBox="0 0 100 100" width="' + size + '" height="' + size + '" aria-hidden="true">' + AVATARS[i % AVATARS.length][1].replace(/"C"/g, '"' + color + '"') + '</svg>'; }
var MODE_ROUNDS = 6, PER = 6;

var players = [], conns = {}, S = {scr: 'lobby'}, rounds = [], ri = 0, qi = 0, Q = null, ytState = '', musicDead = false, quitAt = 0;
var saved = JSON.parse(localStorage.getItem('rewind') || '{}');
saved.used = saved.used || {}; saved.dead = saved.dead || {}; saved.banned = saved.banned || {};
function keep() { localStorage.setItem('rewind', JSON.stringify(saved)); }
function rand(n) { return Math.floor(Math.random() * n); }
function pick(a) { return a[rand(a.length)]; }
function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = rand(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
var decks = {};
function line(a) { var k = a[0]; if (!decks[k] || !decks[k].length) decks[k] = shuffle(a.slice()); return decks[k].pop(); }
function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
function say(s) { TVB.say(s); duck(s.length * 70); }

// ---- the question pool: unused first, never a thrown-out one ----
// drawn for this game but not necessarily seen yet; only what reaches the screen counts as used
var held = {};
function seen(q) { saved.used[q.key] = 1; keep(); }
function draw(kind, n) {
  var list = kind === 'songs' ? PACK.songs : PACK[kind], keyOf = function (x) { return kind + ':' + (kind === 'songs' ? x[4] : x[0]); };
  var ok = list.filter(function (x) { var k = keyOf(x); return !held[k] && !saved.banned[k] && !(kind === 'songs' && saved.dead[x[4]]); });
  var fresh = ok.filter(function (x) { return !saved.used[keyOf(x)]; });
  if (fresh.length < n) { ok.forEach(function (x) { delete saved.used[keyOf(x)]; }); fresh = ok; }
  var got = shuffle(fresh.slice()).slice(0, n);
  got.forEach(function (x) { held[keyOf(x)] = 1; }); keep();
  return got;
}
function others(answer, pool, n) {
  var seen = {}, out = []; seen[answer] = 1;
  shuffle(pool.slice()).forEach(function (v) { if (out.length < n && !seen[v]) { seen[v] = 1; out.push(v); } });
  return out;
}
function four(answer, wrong) { var a = shuffle([answer].concat(wrong)); return {choices: a, right: a.indexOf(answer)}; }
function near(value, steps) {
  var out = [], tries = 0;
  while (out.length < 3 && tries++ < 200) { var v = value + pick(steps); if (v > 0 && v !== value && out.indexOf(v) < 0) out.push(v); }
  var a = [value].concat(out).sort(function (x, y) { return x - y; });
  return {choices: a.map(String), nums: a, right: a.indexOf(value), value: value};
}
function make(type, item) {
  var q = {type: type}, f;
  if (TYPES[type].music) {
    q.song = item; q.key = 'songs:' + item[4];
    var same = PACK.songs.filter(function (s) { return s[3] === item[3] && Math.abs(s[2] - item[2]) <= 8; });
    if (same.length < 8) same = PACK.songs;
    if (type === 'song') { f = four(item[1], others(item[1], same.map(function (s) { return s[1]; }), 3)); q.text = 'Name that song'; }
    else if (type === 'who') { f = four(item[0], others(item[0], same.map(function (s) { return s[0]; }), 3)); q.text = 'Who is this?'; }
    else { f = near(item[2], [-6, -4, -3, -2, -1, 1, 2, 3, 4, 6]); if (f.nums.some(function (v) { return v > 2010; })) f = near(item[2], [-7, -5, -4, -3, -2, -1]); q.text = 'What year did this come out?'; }
  } else if (type === 'trivia' || type === 'headlines') { q.text = item[0]; q.key = type + ':' + item[0]; f = four(item[1], item.slice(2)); }
  else if (type === 'bad' || type === 'emoji') { q.text = item[0]; q.key = type + ':' + item[0]; f = four(item[1], others(item[1], PACK.bad.concat(PACK.emoji).map(function (x) { return x[1]; }), 3)); }
  else if (type === 'fake') { q.text = item[0]; q.key = 'fake:' + item[0]; f = {choices: ['REAL', 'FAKE'], right: item[1] === '1' ? 0 : 1}; }
  else if (type === 'price') { var v = +item[1]; q.text = item[0]; q.key = 'price:' + item[0]; f = near(v, [-.5, -.35, -.2, .25, .5, .8].map(function (m) { return Math.round(v * m) || (m < 0 ? -2 : 2); })); }
  else if (type === 'first') {
    var pool = PACK.first.filter(function (x) { return x[1] !== item[1] && Math.abs(x[1] - item[1]) <= 6; }), b = pick(pool.length ? pool : PACK.first.filter(function (x) { return x[1] !== item[1]; }));
    var two = shuffle([item, b]); q.text = 'Which came first?'; q.key = 'first:' + item[0];
    f = {choices: [two[0][0], two[1][0]], right: +two[0][1] < +two[1][1] ? 0 : 1, note: two[0][1] + '  vs  ' + two[1][1]};
  }
  for (var k in f) q[k] = f[k];
  return q;
}
function buildRounds() {
  held = {};
  var music = shuffle(['song', 'who', 'year']).slice(0, musicDead ? 0 : 2 + rand(2));
  var text = shuffle(['trivia', 'headlines', 'bad', 'emoji', 'first', 'fake', 'price']).slice(0, MODE_ROUNDS - music.length);
  var all = shuffle(music.concat(text));
  rounds = all.map(function (type) { var kind = TYPES[type].music ? 'songs' : type; return {type: type, items: draw(kind, PER)}; });
}

// ---- YouTube: one hidden player, a random 30 seconds ----
var yt = null, ytReady = false, clip = null;
function loadYT() {
  if (window.YT && window.YT.Player) return makeYT();
  if ($('ytapi')) return;
  window.onYouTubeIframeAPIReady = makeYT;
  var s = document.createElement('script'); s.id = 'ytapi'; s.src = 'https://www.youtube.com/iframe_api';
  s.onerror = function () { ytState = 'YouTube could not be reached'; s.remove(); render(); };
  document.head.appendChild(s);
}
function makeYT() {
  if (yt) return;
  yt = new YT.Player('yt', {width: '100%', height: '100%', playerVars: {controls: 0, disablekb: 1, fs: 0, playsinline: 1, rel: 0, modestbranding: 1, iv_load_policy: 3, origin: location.origin},
    events: {onReady: function () { ytReady = true; if (clip && !clip.asked) start(); }, onStateChange: ytChange, onError: function (e) { clipFailed(e.data); }}});
}
// play a song; done(true) once the random part is sounding, done(false) if it will not play
function playClip(id, done) {
  clip = {id: id, done: done, since: Date.now(), asked: false, ready: false, elapsed: 0, sought: false};
  loadYT(); if (ytReady) start();
}
function start() { clip.asked = true; clip.since = Date.now(); try { yt.mute(); yt.loadVideoById(clip.id); } catch (e) { clipFailed('player'); } }
function ytChange(e) {
  if (!clip || clip.ready || e.data !== 1) return;
  var d = yt.getDuration();
  if (d < 70) return;  // an advert, most likely: wait for the song
  if (!clip.sought) { clip.sought = true; clip.from = Math.floor(d * 0.12 + Math.random() * Math.max(1, d * 0.72 - 32)); yt.seekTo(clip.from, true); return; }
  ready();
}
function ready() { if (!clip || clip.ready) return; clip.ready = true; yt.unMute(); yt.setVolume(100); var d = clip.done; clip.done = null; if (d) d(true); }
function clipFailed(code) {
  if (!clip || clip.ready) return;
  // 100: gone or private, 101/150: not allowed in apps, 2: bad id. Anything else may be the network.
  if ([2, 100, 101, 150].indexOf(code) >= 0) { saved.dead[clip.id] = 1; keep(); }
  ytState = 'YouTube error ' + code;
  var d = clip.done; clip = null; if (d) d(false);
}
function stopClip() { clip = null; try { if (yt) yt.stopVideo(); } catch (e) {} $('vid').className = ''; }
function pauseClip() { try { yt.pauseVideo(); } catch (e) {} }
function resumeClip() { try { yt.playVideo(); } catch (e) {} }

// ---- peppy loop for the menus and text rounds ----
var ac = null, gain = null, sfx = null, beat = 0, nextAt = 0, duckUntil = 0;
function duck(ms) { duckUntil = Math.max(duckUntil, Date.now() + ms); }
function note(freq, at, len, type, vol, out) {
  var o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(0.001, at + len); o.connect(g); g.connect(out || gain); o.start(at); o.stop(at + len + 0.02);
}
function band() {
  try { if (!ac) { ac = new AudioContext(); gain = ac.createGain(); gain.connect(ac.destination); sfx = ac.createGain(); sfx.gain.value = 0.7; sfx.connect(ac.destination); nextAt = ac.currentTime; } } catch (e) { return; }
  var quiet = !!clip || S.scr === 'paused';
  gain.gain.setTargetAtTime(quiet ? 0 : Date.now() < duckUntil ? 0.15 : 0.55, ac.currentTime, 0.08);
  if (nextAt < ac.currentTime) nextAt = ac.currentTime;
  var roots = [0, 5, 7, 5], step = 60 / 124 / 2;
  while (nextAt < ac.currentTime + 0.3) {
    var bar = Math.floor(beat / 8) % 4, i = beat % 8, r = 110 * Math.pow(2, roots[bar] / 12);
    if (i % 2 === 0) note(i % 4 === 0 ? r : r * 1.5, nextAt, 0.18, 'triangle', 0.22);
    if (i % 4 === 2) note(r * 4, nextAt, 0.09, 'square', 0.04), note(r * 5, nextAt, 0.09, 'square', 0.04), note(r * 6, nextAt, 0.09, 'square', 0.04);
    if (i % 2 === 1) note(6000, nextAt, 0.025, 'square', 0.015);
    if ((i === 0 || i === 3 || i === 6) && bar % 2) note(r * [8, 10, 12][i / 3], nextAt, 0.16, 'square', 0.035);
    nextAt += step; beat++;
  }
}
function ding(ok) { if (!ac) return; var t = ac.currentTime; (ok ? [523, 659, 784, 1046] : [220, 165]).forEach(function (f, i) { note(f, t + i * 0.09, 0.2, ok ? 'square' : 'sawtooth', 0.15, sfx); }); }
var hissBuf = null;
function hiss(at, len, freq, vol, sweep) {
  if (!hissBuf) { hissBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); var d = hissBuf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  var s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = hissBuf; f.type = 'bandpass'; f.Q.value = 1.4; f.frequency.setValueAtTime(freq, at);
  if (sweep) f.frequency.exponentialRampToValueAtTime(sweep, at + len);
  g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(0.001, at + len); s.connect(f); f.connect(g); g.connect(sfx); s.start(at, 0, len);
}
function sound(name) {
  if (!ac) return; var t = ac.currentTime, i;
  if (name === 'rewind') { hiss(t, 0.45, 600, 0.5, 5000); note(180, t + 0.45, 0.07, 'square', 0.25, sfx); note(90, t + 0.52, 0.12, 'square', 0.3, sfx); }
  else if (name === 'drum') { for (i = 0; i < 22; i++) hiss(t + i * 0.05, 0.06, 220, 0.15 + i * 0.02); hiss(t + 1.15, 0.7, 5000, 0.5); note(523, t + 1.15, 0.5, 'square', 0.12, sfx); note(784, t + 1.15, 0.5, 'square', 0.1, sfx); }
  else if (name === 'horn') { [0, 0.2, 0.4].forEach(function (d, n) { [466, 470, 587].forEach(function (f) { note(f, t + d, n < 2 ? 0.16 : 0.7, 'sawtooth', 0.09, sfx); }); }); }
}

// ---- players and their phones ----
function byConn(c) { return conns[c]; }
function ph(c, text) {
  var w = String(text).split('|'), p = byConn(c);
  if (w[0] === 'h') { if (!p) TVB.send(c, JSON.stringify({scr: 'name'})); else tell(p); return; }
  if (w[0] === 'j') {
    var av = (+w[3] || 0) % AVATARS.length;
    var token = w[1], name = ((w[2] || '').trim() || 'Player').slice(0, 12);
    var old = players.filter(function (x) { return x.token === token; })[0] || players.filter(function (x) { return !x.conn && x.name.toLowerCase() === name.toLowerCase(); })[0];
    if (!old) {
      if (players.length >= 8) { TVB.send(c, JSON.stringify({scr: 'wait', title: 'The game is full'})); return; }
      old = {token: token, name: name, score: 0, color: COLORS[players.length], steals: 0, fastest: 0};
      players.push(old);
    }
    old.token = token; old.av = av; old.name = name; old.conn = c; conns[c] = old; ding(true); sync(); return;
  }
  if (!p) return;
  if (w[0] === 'b') buzz(p);
  else if (w[0] === 'p') choose(p, +w[1]);
  else if (w[0] === 'bet') bet(p, +w[1]);
  else if (w[0] === 'next') next(p);
  else if (w[0] === 'bad') report(p);
  else if (w[0] === 'test') testSong();
}
function phGone(c) { var p = conns[c]; delete conns[c]; if (p && p.conn === c) { p.conn = null; sync(); settle(); } }
function here() { return players.filter(function (p) { return p.conn; }); }
function host() { return here()[0]; }
// what one phone should be showing
function view(p) {
  var v = {name: p.name, score: p.score, color: p.color, host: p === host()};
  if (S.scr === 'lobby') { v.scr = 'lobby'; v.title = 'You are in'; v.msg = v.host ? 'Start when everyone has joined.' : 'Waiting for ' + (host() || p).name + ' to start.'; }
  else if (S.scr === 'intro') { v.scr = 'wait'; v.title = S.title; v.msg = 'Get ready'; }
  else if (S.scr === 'ask') {
    if (Q.final && !S.betsIn) { if (p.bet === null) { v.scr = 'bet'; v.title = Q.topic; v.have = Math.max(0, p.score); } else { v.scr = 'wait'; v.title = 'Bet locked in'; } }
    else if (Q.all || Q.final) { if (p.pick === null) { v.scr = 'pick'; v.choices = Q.choices; v.title = Q.final ? Q.text : ''; } else { v.scr = 'wait'; v.title = 'Locked in'; } }
    else if (S.buzzer === p) { v.scr = 'pick'; v.choices = Q.choices; v.title = 'Pick one. Quick!'; }
    else if (p.out) { v.scr = 'wait'; v.title = 'Locked out'; v.msg = p.roast; }
    else if (S.buzzer) { v.scr = 'wait'; v.title = S.buzzer.name + ' buzzed'; }
    else if (S.open) { v.scr = 'buzz'; }
    else { v.scr = 'wait'; v.title = 'Loading...'; }
  } else if (S.scr === 'reveal') { v.scr = 'reveal'; v.title = p.delta > 0 ? 'YES! +' + p.delta : p.delta < 0 ? 'NOPE ' + p.delta : 'Answer is on the TV'; v.msg = p.roast || ''; v.flagged = !!(S.flags && S.flags[p.token]); v.canFlag = !Q.thrown; }
  else if (S.scr === 'standings') { var place = ranked().indexOf(p); v.scr = 'reveal'; v.title = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'][place] + ' place'; v.msg = place ? 'Step it up.' : 'Gloat responsibly.'; v.canFlag = false; }
  else if (S.scr === 'end') { v.scr = 'end'; v.title = S.winner === p.name ? 'YOU WIN' : S.winner + ' wins'; }
  else { v.scr = 'wait'; v.title = 'Paused'; }
  return v;
}
function tell(p) { if (p.conn) TVB.send(p.conn, JSON.stringify(view(p))); }
function sync() { players.forEach(tell); render(); }

// ---- the show ----
var timers = [];
function later(ms, f) { var t = {left: ms, f: f}; timers.push(t); return t; }
function clearTimers() { timers = []; }
function startGame() {
  if (!here().length) return;
  players.forEach(function (p) { p.score = 0; p.steals = 0; p.fastest = 0; });
  stopClip(); clearTimers(); buildRounds(); ri = 0; intro();
}
function intro() {
  clearTimers(); stopClip(); qi = 0;
  sound('rewind'); players.forEach(function (p) { p.before = p.score; });
  var t = TYPES[rounds[ri].type];
  S = {scr: 'intro', title: t.name, line: t.line}; say('Round ' + (ri + 1) + '. ' + t.name + '. ' + t.line); sync(); later(5200, ask);
}
function ask(tries) {
  clearTimers(); stopClip();
  var R = rounds[ri];
  Q = make(R.type, R.items[qi]); Q.all = !!TYPES[R.type].all;
  players.forEach(function (p) { p.out = false; p.pick = null; p.delta = 0; p.roast = ''; p.pickAt = 0; });
  sound('rewind');
  var secs = Q.all ? 30 : 25;
  S = {scr: 'ask', open: false, buzzer: null, time: secs, left: secs, flags: {}};
  if (!Q.song) { open(); say(Q.type === 'emoji' ? 'Name this movie.' : Q.type === 'first' ? 'Which came first? ' + Q.choices.join(', or ') : Q.type === 'price' ? 'What did it cost? ' + Q.text.replace(/\(.*?\)/g, '') : Q.text); return; }
  sync();
  var mine = Q;
  playClip(Q.song[4], function (ok) {
    if (Q !== mine || S.scr !== 'ask') return;
    if (ok) { ytState = 'ok'; S.fails = 0; S.time = S.left = 38; open(); return; }
    // swap in another song; after three duds in a row, drop the music rounds
    tries = (tries || 0) + 1;
    var swap = draw('songs', 1)[0];
    if (tries < 3 && swap) { R.items[qi] = swap; ask(tries); return; }
    dropMusic();
  });
  later(14000, function () { if (Q === mine && S.scr === 'ask' && !S.open) clipFailed('timeout'); });
}
function dropMusic() {
  musicDead = true; stopClip();
  var taken = rounds.map(function (r) { return r.type; });
  var spare = shuffle(['trivia', 'headlines', 'bad', 'emoji', 'first', 'fake', 'price'].filter(function (t) { return taken.indexOf(t) < 0; }));
  for (var i = ri; i < rounds.length; i++) if (TYPES[rounds[i].type].music) { var t = spare.pop() || 'trivia'; rounds[i] = {type: t, items: draw(t, PER)}; }
  clearTimers(); S = {scr: 'intro', title: 'No music today', line: ytState}; say('The music is broken. Moving on.'); sync(); later(5000, intro);
}
function open() { seen(Q); S.open = true; S.openAt = Date.now(); sync(); }
function buzz(p) {
  if (S.scr !== 'ask' || !S.open || Q.all || Q.final || S.buzzer || p.out) return;
  S.buzzer = p; S.pickLeft = 10; S.fast = Date.now() - S.openAt < 8000; if (Q.song) pauseClip();
  ding(true); say(p.name); sync();
}
function choose(p, i) {
  if (S.scr !== 'ask' || !(i >= 0 && i < Q.choices.length)) return;
  if (Q.all || Q.final) { if (p.pick !== null || (Q.final && !S.betsIn)) return; p.pick = i; p.pickAt = Date.now(); sync(); settle(); return; }
  if (S.buzzer !== p) return;
  S.buzzer = null;
  if (i === Q.right) {
    var gain_ = 10 + (S.fast ? 5 : 0), stolen = players.some(function (x) { return x.out; });
    p.score += gain_; p.delta = gain_; if (S.fast) p.fastest++; if (stolen) p.steals++;
    p.roast = line(stolen ? STEALS : CHEERS); reveal(p.name + '. ' + p.roast);
  } else miss(p);
}
function miss(p) {
  S.buzzer = null; p.out = true; p.score -= 5; p.delta = -5; p.roast = line(ROASTS); ding(false); say(p.name + '. ' + p.roast);
  if (here().every(function (x) { return x.out; })) { reveal(); return; }
  S.left = Math.max(S.left, 12); S.openAt = Date.now() - 8000; if (Q.song && clip && !clip.stopped) resumeClip(); S.flash = p.name + ': ' + p.roast; sync();
}
function bet(p, n) {
  if (S.scr !== 'ask' || !Q.final || S.betsIn || p.bet !== null) return;
  p.bet = Math.max(0, Math.min(Math.max(10, p.score), n | 0)); sync(); settle();
}
// closes a question once everybody still here has answered
function settle() {
  if (S.scr !== 'ask' || !Q || !here().length) return;
  if (Q.final && !S.betsIn) { if (here().every(function (p) { return p.bet !== null; })) showFinal(); return; }
  if ((Q.all || Q.final) && here().every(function (p) { return p.pick !== null; })) reveal();
  else if (!Q.all && !Q.final && !S.buzzer && S.open && here().every(function (p) { return p.out; })) reveal();
}
function reveal(spoken) {
  if (S.scr !== 'ask') return;
  var was = S;
  if (Q.all) {
    var best = 1e9;
    if (Q.nums) players.forEach(function (p) { if (p.pick !== null) best = Math.min(best, Math.abs(Q.nums[p.pick] - Q.value)); });
    players.forEach(function (p) {
      if (p.pick === null) return;
      if (p.pick === Q.right) p.delta = 10;
      else if (Q.nums) p.delta = best > 0 && Math.abs(Q.nums[p.pick] - Q.value) === best ? 5 : -5;
      else p.delta = -5;
      p.score += p.delta; p.roast = p.delta > 0 ? line(CHEERS) : line(QUIET_ROASTS);
    });
  }
  if (Q.final) players.forEach(function (p) { if (p.pick === null && !p.bet) return; p.delta = p.pick === Q.right ? p.bet : -p.bet; p.score += p.delta; p.roast = p.pick === Q.right ? line(CHEERS) : line(QUIET_ROASTS); });
  var right = players.filter(function (p) { return p.delta > 0; }), wrong = players.filter(function (p) { return p.delta < 0; });
  if (!spoken) spoken = right.length ? (Q.all || Q.final ? right.map(function (p) { return p.name; }).join(' and ') + '. ' + line(CHEERS) : '') : wrong.length ? line(Q.all || Q.final ? QUIET_ROASTS : ROASTS) : line(NOBODY);
  clearTimers();
  S = {scr: 'reveal', flags: was.flags || {}, shout: spoken, left: Q.song ? 14 : 8};
  if (Q.song && clip) { resumeClip(); $('vid').className = 'show'; }
  var words = (Q.song ? '' : 'It is ' + Q.choices[Q.right] + '. ') + spoken, stolen = !Q.all && !Q.final && right.length && wrong.length;
  if (Q.song) { if (stolen) sound('horn'); say(words); }
  else { sound('drum'); later(1300, function () { if (stolen) sound('horn'); say(words); }); }
  if (right.length) confetti(Q.song ? 0 : 1.15);
  sync();
}
function report(p) {
  if (S.scr !== 'reveal' || Q.thrown) return;
  S.flags[p.token] = 1;
  var n = Object.keys(S.flags).length, need = Math.min(2, here().length);
  if (n >= need) { Q.thrown = true; saved.banned[Q.key] = 1; keep(); players.forEach(function (x) { x.score -= x.delta; x.delta = 0; x.roast = ''; }); say('Fine. That one is thrown out.'); }
  S.left = Math.max(S.left, 6); sync();
}
function next(p) {
  if (S.scr === 'lobby' && p === host()) startGame();
  else if (S.scr === 'reveal') advance();
  else if (S.scr === 'standings') intro();
  else if (S.scr === 'end' && p === host()) startGame();
}
function advance() {
  clearTimers(); stopClip();
  if (Q.final) return finish();
  if (++qi < rounds[ri].items.length) return ask();
  if (++ri < rounds.length) return standings();
  finalRound();
}
function finalRound() {
  var item = draw('final', 1)[0], at = item[0].indexOf(': '), f = four(item[1], item.slice(2));
  Q = {type: 'final', final: true, topic: item[0].slice(0, at), text: item[0].slice(at + 2), key: 'final:' + item[0], choices: f.choices, right: f.right};
  players.forEach(function (p) { p.out = false; p.pick = null; p.bet = null; p.delta = 0; p.roast = ''; });
  S = {scr: 'ask', open: true, betsIn: false, time: 25, left: 25, flags: {}};
  say('Final Mixtape. The topic is ' + Q.topic.toLowerCase() + '. Place your bets.'); sync();
}
function ranked() { return players.slice().sort(function (a, b) { return b.score - a.score; }); }
function standings() {
  clearTimers(); stopClip();
  S = {scr: 'standings', left: 10};
  var r = ranked(); say(r.length > 1 ? r[0].name + ' is winning. ' + r[r.length - 1].name + ', what the hell.' : 'Here is your score.'); sync();
}
function showFinal() { seen(Q); S.betsIn = true; S.left = S.time = 30; players.forEach(function (p) { if (p.bet === null) p.bet = 0; }); say(Q.text); sync(); }
function finish() {
  var best = players.slice().sort(function (a, b) { return b.score - a.score; });
  S = {scr: 'end', winner: best.length ? best[0].name : ''};
  sound('horn'); confetti(0); say(S.winner + ' wins. The rest of you should be ashamed.'); sync();
}
function testSong() {
  if (S.scr !== 'lobby' || clip) return;
  ytState = 'testing...'; render();
  var s = pick(PACK.songs.filter(function (x) { return !saved.dead[x[4]]; }));
  playClip(s[4], function (ok) { if (ok) { ytState = 'ok'; musicDead = false; later(8000, function () { stopClip(); render(); }); } else stopClip(); render(); });
  later(14000, function () { if (clip && !clip.ready) { clipFailed('timeout'); stopClip(); render(); } });
}

// the remote and gamepads: A starts or skips on, Start pauses, Back twice leaves
var paused = null;
function key(k) {
  if (k === 'back') { if (Date.now() - quitAt < 3000) TVB.quit(); quitAt = Date.now(); render(); return; }
  if (k === 'up') return testSong();
  if (k === 'start') return pause(!paused);
  if (k !== 'a') return;
  if (paused) return pause(false);
  if (S.scr === 'lobby' || S.scr === 'end') startGame(); else if (S.scr === 'reveal') advance(); else if (S.scr === 'standings') intro();
}
function pause(on) {
  if (on && !paused) { if (S.scr === 'lobby' || S.scr === 'end') return; paused = S; S = {scr: 'paused'}; if (clip) pauseClip(); }
  else if (!on && paused) { S = paused; paused = null; if (clip && clip.ready && !S.buzzer && !clip.stopped) resumeClip(); }
  sync();
}
function freeze() { pause(true); }
function invite(img, url) { window.qr = img; window.url = url; render(); }

// ---- the clock ----
var last = Date.now(), shown = '';
function tick() {
  var now = Date.now(), dt = Math.min(500, now - last); last = now;
  band(); fit();
  if (clip && clip.sought && !clip.ready && Date.now() - clip.since > 6000) ready();
  if (paused) return;
  var s = dt / 1000;
  if (S.scr === 'ask' && S.open) {
    if (S.buzzer) { S.pickLeft -= s; if (S.pickLeft <= 0) miss(S.buzzer); }
    else {
      S.left -= s;
      // the song stops after thirty seconds of it; there is a little longer to buzz
      if (Q.song && clip && !clip.stopped && (clip.elapsed += s) > 30) { clip.stopped = true; pauseClip(); }
      if (S.left <= 0) { if (Q.final && !S.betsIn) showFinal(); else reveal(); }
    }
  } else if (S.scr === 'reveal') { S.left -= s; if (S.left <= 0) advance(); }
  else if (S.scr === 'standings') { S.left -= s; if (S.left <= 0) intro(); }
  timers.slice().forEach(function (t) { t.left -= dt; if (t.left <= 0 && timers.indexOf(t) >= 0) { timers.splice(timers.indexOf(t), 1); t.f(); } });
  render();
}

// ---- drawing the TV ----
var PAL = ['#35e0d0', '#ff4fa3', '#ffd93d', '#a78bfa'];
function chips() {
  return '<div class="row">' + players.map(function (p) {
    var extra = S.scr === 'reveal' && p.delta ? ' ' + (p.delta > 0 ? '+' : '') + p.delta : S.scr === 'ask' && p.pick !== null && p.pick !== undefined ? ' ✔' : '';
    return '<div class="chip' + (p.conn ? '' : ' off') + (S.buzzer === p ? ' hot' : '') + '" style="border-color:' + p.color + '">' + avatar(p.av, p.color, 40) + '<span><small style="color:' + p.color + '">' + esc(p.name) + extra + '</small><b>' + p.score + '</b></span></div>';
  }).join('') + '</div>';
}
function bar(frac) { return '<div class="bar"><i style="width:' + Math.max(0, Math.min(1, frac)) * 100 + '%"></i></div>'; }
function gap(n) { return '<div style="height:' + n + 'px"></div>'; }
function eq(x) { return '<div class="eq">' + x + '</div>'; }
function boombox(inside) {
  function speaker(cx) { return '<circle cx="' + cx + '" cy="150" r="82" fill="#0b0720"/><circle cx="' + cx + '" cy="150" r="66" fill="#3b3160"/><circle class="thump" style="transform-origin:' + cx + 'px 150px" cx="' + cx + '" cy="150" r="38" fill="#ff4fa3"/><circle cx="' + cx + '" cy="150" r="18" fill="#15102e"/>'; }
  return '<div class="boom pop"><svg viewBox="0 0 900 280" width="900" height="280"><rect x="270" y="4" width="360" height="46" rx="23" fill="none" stroke="#8d82c4" stroke-width="14"/><rect x="6" y="30" width="888" height="244" rx="26" fill="#574b8c" stroke="#fff6e9" stroke-width="4"/>' + speaker(110) + speaker(790) + '<rect x="220" y="52" width="460" height="200" rx="12" fill="#0b0720"/></svg><div class="screen">' + inside + '</div></div>';
}
function card(c, i) { return '<div class="opt o' + i + ' pop" style="animation-delay:' + i * 0.08 + 's">' + (Q.type === 'price' ? priceText(c) : esc(c)) + '</div>'; }
var ICON = {trivia: 'STRAIGHT TRIVIA', headlines: 'HEADLINES', bad: 'NOW SHOWING', emoji: 'EMOJI CHARADES', first: 'WHICH CAME FIRST?', fake: 'REAL OR FAKE?', price: 'PRICE CHECK'};
function askScreen() {
  var h = gap(14) + chips() + gap(10), num = Q.final ? '' : (qi + 1) + ' / ' + rounds[ri].items.length;
  if (Q.final && !S.betsIn) return h + gap(40) + '<div class="banner gold pop">FINAL MIXTAPE</div>' + gap(36) + '<p class="q">The topic is</p>' + gap(14) + '<p class="glitch pop" style="font-size:110px">' + esc(Q.topic) + '</p>' + gap(30) + '<p style="font-size:32px">Bet on your phones</p>';
  if (Q.song) {
    var inside = S.buzzer ? '<p class="teal pop" style="font-size:90px;font-family:Bungee">BUZZ!</p>' : S.open ? eq([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(function (i) { return '<i style="background:' + PAL[i % 3] + ';animation-delay:-' + (i * 137 % 700) + 'ms"></i>'; }).join('')) : '<p class="dim blink" style="font-size:40px">CUEING THE TAPE</p>';
    h += '<p class="yellow mono" style="font-size:34px">' + TYPES[Q.type].name.toUpperCase() + '  ' + num + '</p>' + boombox(inside) + '<p class="q">' + esc(Q.text) + '</p>';
    if (Q.all && S.open) h += gap(10) + Q.choices.map(function (c, i) { return '<div class="opt small o' + i + '">' + esc(c) + '</div>'; }).join('');
    return h;
  }
  var title = Q.final ? 'FINAL MIXTAPE' : ICON[Q.type];
  h += '<div class="banner">' + title + (num ? ' <span>' + num + '</span>' : '') + '</div>' + gap(16);
  h += Q.type === 'emoji' ? '<div class="qbox pop" style="font-size:110px">' + esc(Q.text) + '</div>' : '<div class="qbox pop"><p class="q">' + esc(Q.text) + '</p></div>';
  h += gap(18);
  if (Q.all || Q.final) h += '<div class="opts">' + Q.choices.map(card).join('') + '</div>';
  else if (S.buzzer) h += '<p class="teal pop" style="font-size:90px;font-family:Bungee">BUZZ!</p>';
  if (Q.type === 'headlines' && S.open) {
    var slow = players.filter(function (p) { return p.conn && p.pick === null; })[0];
    h += '<div class="ticker">' + (slow ? 'BREAKING: ' + esc(slow.name.toUpperCase()) + ' STILL HAS NOT ANSWERED' : 'BREAKING: STAY TUNED') + '</div>';
  }
  return h;
}
function revealScreen() {
  var answer = Q.type === 'price' ? priceText(Q.choices[Q.right]) : esc(Q.choices[Q.right]), h = gap(14) + chips() + gap(10);
  if (Q.thrown) h += '<p class="dim" style="font-size:28px">Thrown out. No points either way.</p>';
  if (Q.song) return h + '<div style="position:absolute;left:0;right:0;bottom:36px"><p class="yellow pop" style="font-size:36px;font-family:Bungee">' + esc(Q.song[1]) + ' · ' + esc(Q.song[0]) + ' · ' + Q.song[2] + '</p><p style="font-size:24px;padding:0 60px">' + esc(S.shout) + '</p></div>';
  h += gap(20) + '<p class="q dim" style="font-size:30px">' + esc(Q.type === 'emoji' || Q.type === 'first' ? '' : Q.text) + '</p>' + gap(20) + '<div class="losers">' + Q.choices.map(function (c, i) {
    return i === Q.right ? '' : '<div class="loser" style="animation-delay:' + (0.2 + i * 0.22) + 's">' + (Q.type === 'price' ? priceText(c) : esc(c)) + '</div>';
  }).join('') + '</div>' + gap(26);
  if (Q.type === 'fake') h += '<div class="stamp slam' + (Q.right ? ' no' : '') + '">' + answer + '</div>';
  else h += '<div class="winner slam">' + answer + '</div>';
  return h + (Q.note ? '<p class="mono" style="font-size:30px;margin-top:14px">' + Q.note + '</p>' : '') + gap(30) + '<p class="pink late" style="font-size:34px;font-weight:700;padding:0 90px">' + esc(S.shout) + '</p>';
}
function standingsScreen() {
  var r = ranked(), was = players.slice().sort(function (a, b) { return (b.before || 0) - (a.before || 0); }), top = Math.max(10, r[0] ? r[0].score : 10), row = Math.min(112, 540 / Math.max(1, r.length));
  var h = gap(36) + '<p class="glitch" style="font-size:52px">THE STANDINGS</p>';
  r.forEach(function (p, i) {
    var w = 360 + 500 * Math.max(0, p.score) / top, from = 360 + 500 * Math.max(0, p.before || 0) / top, d = p.score - (p.before || 0), moved = was.indexOf(p) - i;
    h += '<div class="rank" style="top:' + (132 + i * row) + 'px;height:' + (row - 12) + 'px">' + (i === 0 && r.length > 1 ? '<svg class="crown" viewBox="0 0 80 70" width="66" height="58"><path d="M6 60L2 14l22 20L40 4l16 30 22-20-4 46z" fill="#ffd93d"/></svg>' : '') +
      '<div class="rbar grow" style="--from:' + from + 'px;width:' + w + 'px;background:linear-gradient(90deg,' + p.color + ',rgba(35,26,77,.85))">' + avatar(p.av, '#fff6e9', Math.min(64, row - 24)) + '<b>' + esc(p.name) + '</b></div><div class="rscore"><b>' + p.score + '</b><small>' + (d >= 0 ? '+' : '') + d + (moved > 0 ? ', moved up' : moved < 0 ? ', dropped' : '') + '</small></div></div>';
  });
  return h;
}
function html() {
  var h = '';
  if (S.scr === 'lobby') {
    h = gap(34) + '<div style="display:flex;justify-content:center;align-items:center;gap:90px"><div><p class="glitch" style="font-size:90px;color:#ffd93d">BE KIND,</p><p class="glitch" style="font-size:124px">REWIND</p><p class="teal mono" style="font-size:32px">1985 to 2010. Six rounds. No mercy.</p></div>' +
      '<div>' + (window.qr ? '<img class="qr" src="' + window.qr + '">' : '<p class="pink" style="font-size:28px;width:270px">Connect the TV to Wi-Fi to let phones join</p>') + '<p style="font-size:24px">Scan with your phone</p></div></div>' + gap(26) +
      '<div class="row">' + players.map(function (p) { return '<div class="seat pop' + (p.conn ? '' : ' off') + '" style="border-color:' + p.color + '">' + avatar(p.av, p.color, players.length > 6 ? 58 : 78) + '<small style="color:' + p.color + '">' + esc(p.name) + '</small></div>'; }).join('') + '</div>' + gap(18) +
      '<p style="font-size:28px">' + (players.length ? 'Press Start on ' + esc((host() || players[0]).name) + '\'s phone, or A here' : 'Up to 8 players. Same Wi-Fi.') + '</p>' +
      '<p class="dim" style="font-size:20px;margin-top:8px">' + (ytState === 'ok' ? 'Music check: working' : ytState ? 'Music check: ' + esc(ytState) : 'Press Up (or Test music on a phone) to check the music') + '</p>';
  } else if (S.scr === 'intro') {
    h = gap(140) + '<p class="teal mono" style="font-size:44px">ROUND ' + (ri + 1) + ' OF ' + rounds.length + '</p>' + gap(20) + '<div class="banner huge slam">' + esc(S.title) + '</div>' + gap(40) + '<p class="late" style="font-size:36px">' + esc(S.line) + '</p>' + gap(60) + chips();
  } else if (S.scr === 'ask') {
    h = askScreen() + '<div style="position:absolute;left:0;right:0;bottom:46px">';
    if (S.buzzer) h += '<p style="font-size:30px">Choices are on <b style="color:' + S.buzzer.color + '">' + esc(S.buzzer.name) + '\'s phone</b>. No peeking.</p>' + gap(10) + bar(S.pickLeft / 10);
    else { if (S.flash && !Q.all) h += '<p class="pink" style="font-size:26px;padding:0 60px">' + esc(S.flash) + '</p>' + gap(10); if (S.open) h += bar(S.left / S.time); }
    h += '</div>';
  } else if (S.scr === 'reveal') {
    h = revealScreen() + '<p class="dim" style="position:absolute;right:20px;bottom:30px;font-size:18px">' + (here().length > 1 ? 'Two phones can throw a bad one out' : 'Bad question? Flag it on your phone') + '</p>';
  } else if (S.scr === 'standings') h = standingsScreen();
  else if (S.scr === 'end') {
    var order = ranked();
    h = gap(44) + '<p class="glitch slam" style="font-size:84px;color:#ffd93d">THAT IS A WRAP</p>' + gap(40) + '<div class="row" style="align-items:flex-end">' + order.map(function (p, i) {
      return '<div class="seat pop' + (i ? '' : ' champ') + '" style="animation-delay:' + i * 0.12 + 's;border-color:' + (i ? p.color : '#ffd93d') + '">' + avatar(p.av, p.color, i ? 70 : 130) + '<small style="color:' + p.color + '">' + (i ? '' : 'WINNER · ') + esc(p.name) + '</small><b style="font-size:' + (i ? 50 : 80) + 'px">' + p.score + '</b><small class="dim" style="font-size:18px">' + p.steals + ' steals · ' + p.fastest + ' quick</small></div>';
    }).join('') + '</div>' + gap(40) + '<p style="font-size:30px">Rematch from ' + esc((host() || order[0]).name) + '\'s phone, or press A</p>';
  } else if (S.scr === 'paused') h = gap(230) + '<p class="glitch" style="font-size:90px">PAUSED</p>' + gap(30) + '<p style="font-size:30px">A or Start to carry on. Back twice to quit.</p>';
  if (window.qr && (S.scr === 'paused' || S.scr === 'standings')) h += '<div style="position:absolute;right:24px;bottom:60px"><img src="' + window.qr + '" style="width:120px;height:120px;border-radius:8px;image-rendering:pixelated"><p class="dim" style="font-size:16px">Dropped? Scan again</p></div>';
  if (Date.now() - quitAt < 3000) h += '<p style="position:absolute;top:40%;left:0;right:0;font-size:40px;background:#000c;padding:24px">Press Back again to quit</p>';
  return h;
}
// the picture behind changes with the round
function theme() {
  if (S.scr === 'lobby' || S.scr === 'end' || S.scr === 'standings' || !rounds.length) return 'lobby';
  if (Q && Q.final && (S.scr === 'ask' || S.scr === 'reveal')) return 'final';
  var t = rounds[Math.min(ri, rounds.length - 1)].type;
  return TYPES[t].music ? 'music' : t;
}
var TAPE = {ask: 'PLAY ▶', reveal: 'PLAY ▶', intro: '◀◀ REW', standings: 'FF ▶▶', paused: 'PAUSE ❚❚', lobby: 'PLAY ▶', end: 'STOP ■'};
var started = Date.now(), freshTimer = null;
function tape() {
  var s = Math.floor((Date.now() - started) / 1000), two = function (n) { return (n < 10 ? '0' : '') + n; };
  var text = 'SP ' + Math.floor(s / 3600) + ':' + two(Math.floor(s / 60) % 60) + ':' + two(s % 60);
  if ($('count').textContent !== text) $('count').textContent = text;
}
function confetti(delay) {
  var h = '';
  for (var i = 0; i < 70; i++) h += '<i style="left:' + rand(1270) + 'px;background:' + PAL[i % 4] + ';animation-delay:' + (delay + Math.random() * 0.5).toFixed(2) + 's;animation-duration:' + (1.6 + Math.random() * 1.4).toFixed(2) + 's"></i>';
  $('confetti').innerHTML = h;
}
function priceText(c) { var t = Q.text || ''; return /\(cents\)|in cents/.test(t) ? c + '¢' : '$' + c; }
// only touch the page when something changes; entrances play once, when the scene is new
var scene = '';
function render() {
  var h = html(), shape = h.replace(/width:[\d.]+%/g, ''), now = S.scr + ri + '.' + qi + (S.betsIn ? 'b' : '') + (Q && Q.final ? 'f' : '');
  tape();
  var look = theme() + (players.length > 6 ? ' many' : ''); if ($('stage').className !== look) $('stage').className = look;
  if (now !== scene) {
    scene = now; $('label').textContent = TAPE[S.scr] || 'PLAY ▶';
    if (S.scr !== 'reveal' && S.scr !== 'end') $('confetti').innerHTML = '';
    var ui = $('ui'); ui.className = 'fresh'; clearTimeout(freshTimer); freshTimer = setTimeout(function () { ui.className = ''; }, 2600);
    var g = $('glitch'); g.className = ''; void g.offsetWidth; g.className = 'on';
  }
  if (shape !== shown) { shown = shape; $('ui').innerHTML = h; return; }
  var w = h.match(/<i style="width:([\d.]+)%/), el = document.querySelector('.bar i'); if (w && el) el.style.width = w[1] + '%';
}
var size = '';
function fit() {
  var d = document.documentElement, w = Math.min(innerWidth, d.clientWidth) || 1280, h = Math.min(innerHeight, d.clientHeight) || 720, k = Math.min(w / 1280, h / 720);
  if (size !== w + 'x' + h) { size = w + 'x' + h; var s = $('stage').style; s.left = (w - 1280 * k) / 2 + 'px'; s.top = (h - 720 * k) / 2 + 'px'; s.transform = 'scale(' + k + ')'; }
  if (scrollX || scrollY) scrollTo(0, 0);
}
addEventListener('resize', fit); fit();
render(); loadYT(); setInterval(tick, 100);
