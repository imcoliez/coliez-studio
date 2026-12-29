'use strict';
// Durdur iki adimin arasina denk gelirse yeni yapay zeka isi baslamaz; sohbet bundan etkilenmez (js/studio.js run)
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '../js/studio.js'), 'utf8'), main = fs.readFileSync(path.join(__dirname, '../js/main.js'), 'utf8');
const from = src.indexOf('  const queues = {'), to = src.indexOf('  // Yazi modeli isler arasinda acik kalir');
function make(state) {
  const ran = [];
  const f = new Function('A', 'T', 'path', 'fs', 'HEAVY', 'LLM_SCRIPTS', 'host', 'start', 'withModel', 'ran', `let stops = 0; ${src.slice(from, to)}; return { run, stop: () => { stops++; } };`);
  const go = async (py, args) => { ran.push(args[0]); return 'bitti'; };
  return { ran, ...f({ isBusy: () => state.busy, isCancelled: () => state.cancel, outDir: () => '' }, (x) => x, path, fs, ['paint.py'], ['sub_check.py', 'bot.py'], null, go, go, ran) };
}
test('stop pressed between two steps: the next model job is refused', async () => {
  const s = { busy: true, cancel: true }, x = make(s);
  await assert.rejects(x.run('py', ['sub_check.py']), (e) => e.cancelled === true);
  await assert.rejects(x.run('py', ['paint.py', '--root', 'a', '--work', 'b']), (e) => e.cancelled === true);
  assert.deepEqual(x.ran, []);
  assert.equal(await x.run('py', ['bot.py']), 'bitti');
});
test('an old stop does not block a new job', async () => {
  const x = make({ busy: false, cancel: true }), y = make({ busy: true, cancel: false });
  assert.equal(await x.run('py', ['sub_check.py']), 'bitti'); assert.equal(await y.run('py', ['sub_check.py']), 'bitti');
});
test('a waiting job is dropped when stop is pressed', async () => {
  const x = make({ busy: false, cancel: false }), p = x.run('py', ['sub_check.py']); x.stop();
  await assert.rejects(p, (e) => e.cancelled === true);
});
test('the stop button of the work window also stops the AI job', () => {
  assert.match(main, /\$\('mstop'\)\.onclick = \(\) => \{[^}]*\$\('stop'\)\.onclick\(\)/);
});
