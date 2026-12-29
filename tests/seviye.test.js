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

test('iki level de oyun kazancını ölçülü artırır: ilk levelde yok, birlikte en çok yarısı kadar', () => {
  const at = (a, b) => Object.assign(W.load(), { xp: { oyun: LV.total(a), is: LV.total(b) } }), end = { score: [51, 10], goal: 51 };
  const got = (w) => W.after(w, 'pisti', ['matchLost'], end, end, 0);
  assert.deepEqual([LV.raise(at(1, 1)), LV.raise(at(10, 1)), LV.raise(at(1, 10)), LV.raise(at(100, 100)), LV.raise(at(LV.MAX, LV.MAX))], [0, 8, 8, 32, 50]);
  let was = 0;
  for (let l = 1; l <= 2000; l++) { const n = LV.share(at(l, 1), 'oyun'); assert.ok(n >= was && n <= LV.SHARE_MAX); was = n; }
  assert.deepEqual([got(at(1, 1)).extra, got(at(100, 100)).extra, got(at(LV.MAX, LV.MAX)).extra], [0, 33, 51]);   // kazanilan elde iki kat
  const lost = (w) => W.after(w, 'pisti', ['matchWon'], { score: [10, 51], goal: 51 }, { score: [10, 51], goal: 51 }, 0), l = lost(at(100, 100));
  assert.equal(l.extra, Math.round((l.gain - l.extra) * 0.32));   // kaybedilen elde tek kat
  const b = { phase: 'play', chips: 0, bet: 50, hands: [] }, win = (w, r) => W.after(w, 'b21', [], b, { phase: 'done', chips: r === 'win' ? 100 : 0, bet: 50, hands: [{ c: [], bet: 50, res: r }] }, 0);
  assert.equal(win(at(100, 100), 'win').extra, 9); assert.equal(win(at(100, 100), 'lose').extra, 1);   // biten her 21 eli kucuk bir cay getirir
});

test('biten kurgu isi cay getirir: kisa is az, uzun is olculu', () => {
  assert.deepEqual([LV.pay(0), LV.pay('x'), LV.pay(12), LV.pay(1e9)], [10, 10, 22, 70]);
  let was = 0;
  for (const l of [1, 10, 100, 1000, LV.MAX]) { const w = { xp: { oyun: LV.total(l), is: LV.total(l) } }, n = LV.pay(12, w); assert.ok(n >= was && n <= 33, `${l}: ${n}`); was = n; }
  assert.equal(was, 33);
  const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '../js/oyun-masa.js'), 'utf8');
  assert.ok(/tea: r\.w\.tea \+ pay/.test(src));
});

test('level atladıkça gelen çay ve başarım ödülü levelle büyür', () => {
  const one = (l) => LV.tea(l, l + 1);
  assert.equal(one(1), 5); assert.ok(one(100) > one(1)); assert.ok(one(2000) > one(100)); assert.equal(one(5001), 30);
  const end = { score: [51, 10], goal: 51 }, at = (l) => Object.assign(W.load(), { xp: { oyun: LV.total(l), is: LV.total(l) } });
  const prize = (l) => { const r = W.after(at(l), 'pisti', ['matchLost'], end, end, 0), a = r.got.find((x) => x.id === 'pisti1') || r.got[0]; return a ? a.prize : 0; };
  assert.ok(prize(1) > 0 && prize(LV.MAX) > prize(1), `${prize(1)} ${prize(LV.MAX)}`);
});

test('21: dağıtılır dağıtılmaz biten el de sayılır, aynı el iki kez ödenmez', () => {
  const was = { phase: 'done', chips: 100, bet: 10, hands: [{ c: [], bet: 10, res: 'lose' }] }, now = { phase: 'done', chips: 115, bet: 10, hands: [{ c: [], bet: 10, res: 'bj' }] };
  const a = W.after(W.load(), 'b21', ['deal'], was, now, 0); assert.equal(a.res, 1); assert.ok(a.gain >= 2);
  assert.equal(W.after(W.load(), 'b21', [], now, now, 0).gain, 0);
});
