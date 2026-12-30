const test = require('node:test'), assert = require('node:assert/strict'), { drive, figure } = require('../js/mascotfps.js');
const anim = (iterations, playState = 'running') => ({ playState, currentTime: 100, effect: { getTiming: () => ({ iterations }) }, pause() { this.playState = 'paused'; } });
test('endless figure movements are stepped by hand, one-off ones keep their own speed', () => {
  const loop = anim(Infinity), once = anim(1), held = anim(Infinity, 'paused'), mine = new WeakSet();
  assert.equal(drive([loop, once, held], mine, 40), 1); assert.equal(drive([loop, once, held], mine, 40), 1);
  assert.equal(loop.currentTime, 180); assert.equal(loop.playState, 'paused');
  assert.equal(once.currentTime, 100); assert.equal(once.playState, 'running'); assert.equal(held.currentTime, 100);
});
// oyun masasinin susleri kendi hizlandiricisinda (js/oyun-vitrin.js pace): ikisi birden yurutunce iki kat hizli donuyordu
test('the game table is left to its own stepper, so nothing there runs twice as fast', () => {
  const at = (inside) => ({ effect: { target: { closest: (q) => (inside.includes(q) ? {} : null) } } });
  assert.equal(figure(at(['svg'])), true);
  assert.equal(figure(at(['svg', '.oyun'])), false);
  assert.equal(figure(at([])), false);
  assert.match(require('node:fs').readFileSync(require('node:path').join(__dirname, '../js/oyun-vitrin.js'), 'utf8'), /busy\(\) \|\| !doc\.hasFocus\(\) \? FPS_BUSY/, 'Premiere onde iken yavaslar');
});
