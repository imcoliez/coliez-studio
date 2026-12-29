// Iki level (js/seviye.js) ve cuzdana eklenen puanlar
const test = require('node:test'), assert = require('node:assert');
const LV = require('../js/seviye.js'), W = require('../js/oyun-cuzdan.js');

test('level puani: sinirlar, 10.000 tavani ve toplamla level birbirini tutar', () => {
  assert.equal(LV.info(0).level, 1); assert.equal(LV.info(NaN).level, 1); assert.equal(LV.info(-5).level, 1);
  let sum = 0;
  for (let l = 1; l <= 300; l++) { assert.equal(LV.total(l), sum, 'level ' + l); assert.equal(LV.info(sum).level, l); if (sum) assert.equal(LV.info(sum - 1).level, l - 1); sum += LV.cost(l); }
  assert.equal(LV.info(LV.FULL).level, 10000); assert.equal(LV.info(1e18).level, 10000); assert.equal(LV.info(LV.FULL).part, 1);
});
test('level atlayinca cay gelir; tur karismaz; kotu puan bir sey degistirmez', () => {
  const w = W.load(), r = LV.gain(w, 'is', LV.total(10));
  assert.equal(r.up.to, 10); assert.equal(r.w.tea, w.tea + 9 * 5 + 50); assert.equal(r.w.xp.oyun, 0); assert.equal(w.xp.is, 0);
  for (const bad of [0, -1, NaN, undefined]) assert.equal(LV.gain(w, 'is', bad).w, w);
  assert.equal(LV.gain(w, 'yokboyle', 50).w, w);
  assert.equal(LV.gain(r.w, 'is', 1e18).w.xp.is, LV.FULL);
});
test('is puani videonun uzunluguyla artar ama sinirli', () => {
  assert.equal(LV.job(0), 60); assert.equal(LV.job(30), 1260); assert.equal(LV.job(1e9), LV.job(180)); assert.equal(LV.job('x'), 60);
});
test('mac kazaninca oyun leveli artar, kaybedince de az artar; eski kayit bos baslamaz', () => {
  const s = { score: [101, 3], goal: 101 }, a = W.after(W.load(), 'pisti', ['matchLost'], s, s, 1).w, b = W.after(W.load(), 'pisti', ['matchWon'], s, s, 0).w;
  assert.ok(a.xp.oyun > b.xp.oyun && b.xp.oyun > 0); assert.equal(a.xp.is, 0);
  const old = W.load({ tea: 5, stat: { pisti: { win: 10 } }, got: ['p1'] });
  assert.equal(old.xp.oyun, 1300); assert.equal(W.load({ xp: { oyun: 'x', is: -3 } }).xp.oyun, 0);
  assert.deepEqual(W.load(JSON.parse(JSON.stringify(a))).xp, a.xp);
});
