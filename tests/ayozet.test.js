const test = require('node:test'), assert = require('node:assert');
const A = require('../js/ayozet.js'), W = require('../js/oyun-cuzdan.js');
const D = (s) => new Date(s + 'T12:00:00');
test('aylik ozet: ayni cikti ayni ayda bir kez sayilir, dakika da bir kez eklenir', () => {
  let w = W.load(null);
  w = A.add(w, 'video', ['600.0'], { dk: 10, kes: 90.6 }, D('2026-12-05')); w = A.add(w, 'video', ['600.0'], { dk: 10, kes: 90.6 }, D('2026-12-06'));
  w = A.add(w, 'shorts', ['a', 'b', 'a'], null, D('2026-12-06')); w = A.add(w, 'render', ['r'], { rsn: 61 }, D('2026-12-07')); w = A.add(w, 'bilinmeyen', ['x'], { dk: 5 }, D('2026-12-06'));
  assert.deepStrictEqual(A.summary(w, '2026-12'), { key: '2026-12', video: 1, shorts: 2, kapak: 0, render: 1, dk: 10, kes: 90, rsn: 61, win: 0, any: true });
  assert.strictEqual(A.summary(A.add(w, 'video', ['600.0'], { dk: 10, kes: 90.6 }, D('2027-01-01')), '2027-01').video, 1);
});
test('aylik ozet: yil basinda onceki ay aralik olur; bos ay sifirdir', () => {
  assert.strictEqual(A.before('2027-01'), '2026-12'); assert.strictEqual(A.before('2026-10'), '2026-09');
  assert.strictEqual(A.summary({}, '2026-12').any, false);
});
test('aylik ozet: kayittan bozuk deger gecmez, en cok 13 ay saklanir', () => {
  const ay = { kotu: {}, '2026-99': { win: 4 }, '2026-05': { video: 'x', shorts: [1, 1, 'z', null], dk: -4, win: 2.7 } };
  assert.deepStrictEqual(A.load(ay), { '2026-05': { video: [], shorts: [1], kapak: [], render: [], dk: 0, kes: 0, rsn: 0, win: 2 } });
  const many = {}; for (let y = 2025; y < 2027; y++) for (let m = 1; m < 13; m++) many[`${y}-${String(m).padStart(2, '0')}`] = { win: 1 };
  assert.strictEqual(Object.keys(A.load(many)).length, 13); assert.ok(A.load(many)['2026-12']);
  assert.deepStrictEqual(W.load(null).ay, {}); assert.deepStrictEqual(W.load({ ay }).ay, A.load(ay));
});
test('aylik ozet: galibiyet islere sayilmaz, cayi ve leveli degistirmez', () => {
  const w = W.load(null), n = A.won(w, D('2026-12-05'));
  assert.strictEqual(A.summary(n, '2026-12').win, 1); assert.strictEqual(A.summary(n, '2026-12').any, false);
  assert.strictEqual(n.tea, w.tea); assert.deepStrictEqual(n.xp, w.xp);
});
test('aylik ozet sohbetten acilir', () => {
  const { wants } = require('../js/oyun-laf.js');
  for (const s of ['Aylık özetimi aç', 'aylık özet', 'open my monthly summary']) assert.strictEqual(wants(s), 'ozet', s);
  assert.notStrictEqual(wants('videonun özetini yaz'), 'ozet');
});
