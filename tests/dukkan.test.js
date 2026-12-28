// Cay dukkani: alma, takma, ismarlama ve bozuk kayit (js/oyun-dukkan.js, js/oyun-cuzdan.js)
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const S = require('../js/oyun-dukkan.js'), W = require('../js/oyun-cuzdan.js'), L = require('../js/oyun-laf.js');
const read = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');
const rich = () => Object.assign(W.load(), { tea: 5000 });

test('her rafta alti urun var, ilki bedava, fiyatlar artar, iki dilde adi var', () => {
  for (const s of S.SLOTS) {
    const l = S.list(s);
    assert.equal(l.length, 6, s);
    assert.equal(l[0].price, 0);
    l.slice(1).forEach((x, i) => assert.ok(x.price > l[i].price, s + ':' + x.id));
    l.forEach((x) => assert.ok(x.name[0] && x.name[1]));
    assert.equal(new Set(l.map((x) => x.id)).size, 6);
  }
  assert.deepEqual([].concat(...Object.values(S.BOLUM)).sort(), S.SLOTS.slice().sort());
});
test('satin alinca cay duser, urun takilir; ikinci kez para gitmez', () => {
  const w = rich(), a = S.buy(w, 'sapka', 'tac');
  assert.equal(a.tea, 3500); assert.equal(S.worn(a, 'sapka'), 'tac');
  assert.equal(w.tea, 5000); assert.equal(S.worn(w, 'sapka'), 'yok');   // eski cuzdan degismez
  assert.equal(S.buy(a, 'sapka', 'tac'), null);
  const b = S.use(a, 'sapka', 'yok');
  assert.equal(S.worn(b, 'sapka'), 'yok'); assert.equal(b.tea, 3500); assert.equal(S.worn(S.use(b, 'sapka', 'tac'), 'sapka'), 'tac');
});
test('cay yetmezse ya da urun yoksa hicbir sey olmaz', () => {
  const w = Object.assign(W.load(), { tea: 9 });
  assert.equal(S.buy(w, 'zar', 'gece'), null); assert.equal(S.treat(w, 'cay'), null);
  assert.equal(S.buy(rich(), 'zar', 'yokboyle'), null); assert.equal(S.buy(rich(), '__proto__', 'x'), null); assert.equal(S.treat(rich(), 'constructor'), null);
  assert.equal(S.use(w, 'zar', 'altin'), null);
});
test('ismarlama sayilir', () => {
  const w = S.treat(S.treat(rich(), 'cay'), 'doner');
  assert.equal(w.tea, 5000 - 70); assert.deepEqual(w.ikram, { cay: 1, doner: 1 });
});
test('alinanlar kayittan geri gelir ve oyun oynaninca kaybolmaz', () => {
  const a = S.buy(rich(), 'masa', 'yesil'), b = W.load(JSON.parse(JSON.stringify(a)));
  assert.equal(S.worn(b, 'masa'), 'yesil'); assert.equal(S.count(b).n, 1); assert.equal(S.count(b).all, 50);
  const c = W.after(b, 'pisti', ['youPisti'], {}, { score: [0, 0] }, 0).w;
  assert.equal(S.worn(c, 'masa'), 'yesil');
});
test('bozuk kayit ve alinmamis urun: ilk urune donulur', () => {
  for (const x of [{ own: 5, on: 'x', ikram: null }, { own: [null, {}, 'sapka:yokboyle'], on: { sapka: 'tac', masa: 7, zar: '__proto__' } }]) {
    const w = W.load(x);
    S.SLOTS.forEach((s) => assert.equal(S.worn(w, s), S.list(s)[0].id));
    assert.equal(S.count(w).n, 0);
  }
});
test('her urunun rengi ya da cizimi, her yazinin iki dili var', () => {
  const css = read('css/oyun-dukkan.css'), v = read('js/oyun-vitrin.js');
  for (const s of ['masa', 'kart', 'tas', 'zar', 'cerceve']) S.list(s).forEach((x) => assert.ok(css.includes(`.sk-${s}-${x.id}{`), s + x.id));
  for (const s of ['sapka', 'gozluk', 'kiyafet', 'bardak']) S.list(s).forEach((x) => x.id === 'yok' || assert.ok(new RegExp(`\\n\\s+${x.id}: ['\`]<`).test(v), s + x.id));
  for (const k of ['shop', 'shopNote', 'inUse', 'useIt', 'buyIt', 'collection', 'treat_cay', 'treat_doner', 'treated'].concat(S.SLOTS.map((s) => 'raf_' + s), Object.keys(S.BOLUM).map((b) => 'shop_' + b))) assert.ok(L.TEXT[k] && L.TEXT[k][0] && L.TEXT[k][1], k);
  for (const e of ['dukkan', 'aldin', 'giydi', 'yetmez', 'ikram_cay', 'ikram_doner']) assert.ok(L.lines('', e).length >= 3, e);
});
test('temada kullanilan her renk degiskeni butun takimlarda tanimli', () => {
  const css = read('css/oyun-dukkan.css'), used = read('css/oyun-tema.css') + read('css/oyun.css');
  const names = (cls) => new Set(css.split('\n').find((l) => l.startsWith(cls + '{')).match(/--[a-z0-9-]+(?=:)/g));
  for (const s of ['masa', 'kart', 'tas', 'zar', 'cerceve']) {
    const want = names(`.sk-${s}-${S.list(s)[0].id}`);
    S.list(s).forEach((x) => assert.deepEqual(names(`.sk-${s}-${x.id}`), want, x.id));
  }
  const all = new Set([].concat(...['masa', 'kart', 'tas', 'zar', 'cerceve'].map((s) => [...names(`.sk-${s}-${S.list(s)[0].id}`)])));
  const own = new Set((used + css).match(/--[a-z0-9-]+(?=:)/g)), panel = read('index.html');
  for (const m of used.match(/var\((--[a-z0-9-]+)/g)) { const n = m.slice(4); assert.ok(all.has(n) || own.has(n) || panel.includes(n + ':'), n); }
});
test('panel dukkan dosyalarini masadan once yukler, figurde kiyafet yerleri var', () => {
  const h = read('index.html');
  assert.ok(h.indexOf('js/oyun-dukkan.js') < h.indexOf('js/oyun-vitrin.js') && h.indexOf('js/oyun-vitrin.js') < h.indexOf('js/oyun-masa.js') && h.indexOf('js/oyun-dukkan.js') > 0);
  assert.ok(h.includes('css/oyun-dukkan.css'));
  for (const s of ['kiyafet', 'gozluk', 'sapka']) assert.ok(h.includes(`class="mk-gy g-${s}"`));
});
