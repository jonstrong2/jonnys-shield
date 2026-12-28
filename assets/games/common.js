// Shared by every game: a canvas that fills the TV, remote keys, score and best score.
var W = 960, H = 540;
var canvas = document.createElement('canvas'), c = canvas.getContext('2d');
canvas.width = W; canvas.height = H;
document.documentElement.style.cssText = 'background:#0b1020;height:100%';
document.body.style.cssText = 'margin:0;height:100%;display:flex;align-items:center;justify-content:center;overflow:hidden';
canvas.style.cssText = 'width:100vw;height:56.25vw;max-height:100vh;max-width:177.78vh';
document.body.appendChild(canvas);
var game, score, state;  // state: 'ready', 'play' or 'over'
function best() { try { return +localStorage.getItem('best-' + game.id) || 0 } catch (e) { return 0 } }
function better(a, b) { return !b || (game.lowWins ? a < b : a > b) }
function finish(message) {
  state = 'over'; game.message = message;
  if (score && (!game.lowWins || message === 'You win!') && better(score, best())) {
    try { localStorage.setItem('best-' + game.id, score) } catch (e) {}
  }
}
function box(x, y, w, h, color, r) {
  r = r === undefined ? 8 : r; c.fillStyle = color; c.beginPath();
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.fill();
}
function words(t, x, y, size, color) {
  c.fillStyle = color || '#fff'; c.font = 'bold ' + size + 'px sans-serif';
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, x, y);
}
// Called by the TV with up, down, left, right or ok.
function key(k, repeat) {
  if (state !== 'play') {
    if (k === 'ok' && !repeat) { if (state === 'over') reset(); state = 'play'; }
    return;
  }
  game.key(k, repeat || 0);
}
document.addEventListener('keydown', function (e) {  // for keyboards
  var k = {ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Enter: 'ok', ' ': 'ok'}[e.key];
  if (k) { e.preventDefault(); key(k, e.repeat ? 1 : 0); }
});
function reset() { score = 0; state = 'ready'; game.reset(); }
function start(g) {
  game = g; reset();
  var last = 0;
  requestAnimationFrame(function frame(t) {
    var dt = Math.min(0.05, (t - last) / 1000 || 0); last = t;
    if (state === 'play' && game.update) game.update(dt);
    c.fillStyle = '#0b1020'; c.fillRect(0, 0, W, H);
    game.draw();
    words(game.title, 110, 40, 26, '#76b900');
    words('Score ' + score, 110, 90, 22);
    words('Best ' + (best() || '-'), 110, 122, 18, '#9aa4c4');
    words('Hold Back to leave', 110, H - 24, 14, '#9aa4c4');
    if (state !== 'play') {
      box(W / 2 - 250, H / 2 - 80, 500, 160, 'rgba(0,0,0,.85)', 20);
      words(state === 'over' ? game.message : game.title, W / 2, H / 2 - 36, 34, '#76b900');
      words(game.help, W / 2, H / 2 + 10, 18);
      words(state === 'over' ? 'Press select to play again' : 'Press select to start', W / 2, H / 2 + 46, 18, '#9aa4c4');
    }
    requestAnimationFrame(frame);
  });
}
