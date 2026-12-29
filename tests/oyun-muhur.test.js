const test = require('node:test'), assert = require('node:assert');
const M = require('../js/oyun-muhur.js'), S = require('../js/oyun-dukkan.js');
const price = (k) => { const i = S.item(k.split(':')[0], k.split(':')[1]); return i && !i.lock ? i.price : 0; };
const depo = (o) => { const m = Object.assign({}, o); return { m, getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); } }; };
const game = (tea) => ({ games: {}, wins: {}, purse: { tea, xp: { oyun: 500, is: 20 }, own: ['masa:yesil'] } });

test('mühürlü kayıt olduğu gibi geri gelir', () => {
  const d = depo(); M.save(d, 'k', game(120), 1e6);
  assert.deepEqual(M.load(d, 'k', price), { data: game(120), back: false });
});
test('dosyada sayı değiştirilirse kabul edilmez, son sağlam kayda dönülür', () => {
  const d = depo(); M.save(d, 'k', game(120), 2e6);
  d.m.k = d.m.k.replace('120', '999999');
  const r = M.load(d, 'k', price);
  assert.equal(r.data.purse.tea, 120); assert.equal(r.back, true);
  d.m.k_yedek = d.m.k;                                    // yedek de değiştirilmiş
  assert.deepEqual(M.load(d, 'k', price), { data: null, back: true });
});
test('mühür silinip düz kayıt yazılırsa: yedek varken yok sayılır, yokken en çok 3000 çaylık mal kalır, level sıfırdır', () => {
  const d = depo(); M.save(d, 'k', game(50), 3e6);
  d.m.k = JSON.stringify(game(1e9));
  assert.equal(M.load(d, 'k', price).data.purse.tea, 50);
  const x = M.load(depo({ k: JSON.stringify({ purse: { tea: 1e9, xp: { oyun: 1e9, is: 1e9 }, own: ['cerceve:pembe', 'masa:gun', 'cerceve:isik', 'masa:yesil'] } }) }), 'k', price).data.purse;
  assert.deepEqual(x.own, ['masa:gun']); assert.equal(x.tea, 0); assert.deepEqual(x.xp, { oyun: 0, is: 0 });
});
test('eski sürümün kaydı (mühürsüz) kaybolmaz; boş ya da bozuk kayıt temiz başlar', () => {
  const old = { games: {}, purse: { tea: 195, got: ['p1'], own: [], stat: { pisti: { win: 1 } } } }, p = M.load(depo({ k: JSON.stringify(old) }), 'k', price).data.purse;
  assert.equal(p.tea, 195); assert.deepEqual(p.got, ['p1']); assert.deepEqual(p.stat, { pisti: { win: 1 } });
  assert.deepEqual(M.load(depo(), 'k', price), { data: null, back: false });
  assert.deepEqual(M.load(depo({ k: '{bozuk' }), 'k', price), { data: null, back: true });
});
