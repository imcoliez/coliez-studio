'use strict';
// 2.1.2'den kalan video sonu ekrani projeden kendiliginden temizlenir, susturulan ses geri acilir
const test = require('node:test'), assert = require('node:assert/strict'), { makePremiere } = require('./flow-premiere.test.js'), { panel } = require('./flow-kit.test.js');
function old() {
  const W = makePremiere({ durOf: () => 100 }), q = W.newSeq('v', ['C:\\k\\a.mp4']), A = q.audioTracks[0], V = q.videoTracks[0], name = A.clips[0].name;
  W.eval('var b = subBin(libBin(), "Son ekran"); app.project.importFiles(["C:\\\\k\\\\son_ekran_1.mov"], true, b, false)');
  const add = (tr, s, e, n, off) => { const c = tr.clips[0].copyTo(tr, s, e, s); c.name = n; c.disabled = !!off; tr.clips.push(c); return c; };
  A.clips[0].e = 20; add(A, 20, 22, name, true);   // kullanicinin kendi kapattigi parca
  add(A, 22, 85, name); add(A, 85, 100, '[son ekranda sessiz] ' + name, true); add(A, 85, 100, 'son_ekran_1.mov'); add(V, 85, 100, 'son_ekran_1.mov');
  const run = () => String(W.eval('toolCleanEndScreen()')), items = () => Number(W.eval('endItems(app.project.rootItem, []).length'));
  return { W, q, A, V, name, run, items };
}
test('ekran gider, ses geri gelir, kullanicinin kapattigi parca kapali kalir', () => {
  const o = old(); assert.equal(o.items(), 1); assert.equal(o.run(), 'OK|3');
  assert.deepEqual(o.A.clips.map((c) => [c.name, c.s, c.e, c.disabled]), [[o.name, 0, 20, false], [o.name, 20, 22, true], [o.name, 22, 85, false], [o.name, 85, 100, false]]);
  assert.equal(o.V.clips.length, 1); assert.equal(o.items(), 0);
  assert.equal(o.W.eval('app.project.rootItem.children.numItems'), old().W.eval('app.project.rootItem.children.numItems'), 'gecici klasor kalmaz');
  const before = o.W.photo(o.q); assert.equal(o.run(), 'OK|0'); assert.equal(o.W.photo(o.q), before);
});
test('kilitli satira dokunulmaz, kilit acilinca tamamlanir', () => {
  const o = old(); o.A.locked = true; assert.equal(o.run(), 'OK|1'); assert.equal(o.items(), 1); assert.equal(o.A.clips.length, 5);
  o.A.locked = false; assert.equal(o.run(), 'OK|2'); assert.equal(o.items(), 0);
});
test('son ekran hic eklenmemis projede hicbir sey degismez', () => {
  const W = makePremiere({ durOf: () => 100 }), q = W.newSeq('v', ['C:\\k\\a.mp4']), before = W.photo(q);
  assert.equal(String(W.eval('toolCleanEndScreen()')), 'OK|0'); assert.equal(W.photo(q), before);
});
test('panel acilinca kendiliginden temizler, tiklama istemez', async (t) => {
  let voice;
  const k = await panel(t, { seed: (W, q) => {
    W.eval('var b = subBin(libBin(), "Son ekran"); app.project.importFiles(["C:\\\\k\\\\son_ekran_1.mov"], true, b, false)');
    voice = q.audioTracks[0].clips[0]; voice.disabled = true; voice.name = '[son ekranda sessiz] ' + voice.name;
  } });
  for (let i = 0; i < 100 && voice.disabled; i++) await new Promise((r) => setTimeout(r, 20));
  assert.equal(voice.disabled, false); assert.ok(!/sessiz/.test(voice.name)); assert.equal(Number(k.W.eval('endItems(app.project.rootItem, []).length')), 0);
});
