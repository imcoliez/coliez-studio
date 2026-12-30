'use strict';
// Ayni adla yeniden cikarilan Shorts'un onizlemesi eski videoyu gostermez; dosya istenince birakilir
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const os = require('os');
function make(t, src, bad) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'coliez-test-')), vids = [], file = path.join(dir, 'a.mp4');
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  fs.writeFileSync(file, 'x');
  const mk = (tag) => { const o = { tag, src: '', poster: '', classList: { add() {}, remove() {} }, append() {}, pause() {}, load() {}, removeAttribute(a) { this[a] = ''; }, play: async () => {} }; if (tag === 'video') vids.push(o); return o; };
  const win = { ACF: { T: (x) => x, fileUrlOf: (f) => 'file:///' + f, isBusy: () => false, outDir: () => dir, ffmpegPath: () => 'ffmpeg', runProc: async (c, a) => { if (bad) return { code: 1, text: 'olmadi' }; fs.writeFileSync(a[a.length - 1], 'x'); return { code: 0, text: '' }; } } };
  const sb = { window: win, document: { createElement: mk }, require, setTimeout, clearTimeout, console };
  vm.createContext(sb); vm.runInContext(fs.readFileSync(path.join(__dirname, '../js/hoverplay.js'), 'utf8'), sb);
  return { b: win.ACHOVER.box(() => Object.assign({ file }, src()), () => {}), v: vids[0] };
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
test('a Short exported again to the same file is loaded again', async (t) => {
  const o = { v: 1 }, { b, v } = make(t, () => ({ ...o }));
  await b.load(); const first = v.poster;
  assert.match(first, /\.jpg$/);
  o.v = 2; await b.load();
  assert.notStrictEqual(v.poster, first);
  b.onmouseenter(); await wait(230);
  assert.match(v.src, /a\.mp4\?2/);
});
test('release lets go of the file and the next look opens it again', async (t) => {
  const { b, v } = make(t, () => ({ v: 1 }));
  await b.load(); b.release();
  assert.strictEqual(v.src + v.poster, '');
  await b.load();
  assert.match(v.poster, /\.jpg$/);
});
test('previews at rest are pictures: the video is open only under the mouse', async (t) => {
  const { b, v } = make(t, () => ({ v: 1 }));
  await b.load();
  assert.strictEqual(v.src, '');
  b.onmouseenter(); await wait(230);
  assert.match(v.src, /a\.mp4/);
  b.onmouseleave();
  assert.strictEqual(v.src, '');
  const q = make(t, () => ({ v: 1 }), true);   // resim cikarilamadi: eski gibi videonun ilk karesi
  await q.b.load();
  assert.match(q.v.src, /a\.mp4/);
});
