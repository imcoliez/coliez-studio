// Cay dukkani: alma, takma, ismarlama ve bozuk kayit (js/oyun-dukkan.js, js/oyun-cuzdan.js)
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const S = require('../js/oyun-dukkan.js'), W = require('../js/oyun-cuzdan.js'), L = require('../js/oyun-laf.js'), SES = require('../js/oyun-ses.js'), LV = require('../js/seviye.js');
const read = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');
const rich = () => Object.assign(W.load(), { tea: 5000 });

test('her rafta yirmi urun (2, 4 ve 5 sutunda tam sira, butun raflar esit): ilki bedava, on besi artan fiyatli, son dordu yalnizca levelle', () => {
  for (const s of S.SLOTS) {
    const l = S.list(s);
    assert.equal(l.length, 20, s);
    assert.equal(l[0].price, 0);
    l.slice(16).forEach((x) => { assert.equal(x.price, 0); assert.ok(x.lock && x.lock.level >= 5 && x.lock.level <= 10000, s + x.id); });
    l.slice(0, 16).forEach((x) => assert.equal(x.lock, null));
    l.slice(1, 16).forEach((x, i) => assert.ok(x.price > l[i].price, s + ':' + x.id));
    l.forEach((x) => assert.ok(x.name[0] && x.name[1]));
    assert.equal(new Set(l.map((x) => x.id)).size, 20);
  }
  Object.values(S.BOLUM).forEach((b) => assert.equal(b.length, 4));
  assert.deepEqual(Object.values(S.IKRAM_YER).map((l) => l.length), [4, 4]);   // iki ikram bolumu de esit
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
  assert.equal(S.worn(b, 'masa'), 'yesil'); assert.equal(S.count(b).n, 1); assert.equal(S.count(b).all, 304);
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
  S.list('kutlama').forEach((x) => assert.ok(new RegExp(`\\n    ${x.id}: \\[`).test(v), x.id));
  S.list('ses').forEach((x) => assert.ok(Object.prototype.hasOwnProperty.call(SES.SETS, x.id) && v.includes(` ${x.id}: '#`), x.id));
  for (const k of ['shop', 'shopNote', 'inUse', 'useIt', 'buyIt', 'collection', 'levels', 'lv_oyun', 'lv_is', 'lvOyunNote', 'lvIsNote', 'lvNote', 'lvLeft', 'lvTop', 'unlocked', 'lvUp', 'soundOn', 'soundOff', 'treat_cay', 'treat_doner', 'treat_simit', 'treat_baklava', 'treat_mama', 'treat_balik', 'treat_sut', 'treat_tavuk', 'catNote', 'treated'].concat(S.SLOTS.map((s) => 'raf_' + s), Object.keys(S.BOLUM).map((b) => 'shop_' + b))) assert.ok(L.TEXT[k] && L.TEXT[k][0] && L.TEXT[k][1], k);
  for (const e of ['dukkan', 'aldin', 'giydi', 'yetmez', 'ikram_cay', 'ikram_doner', 'ikram_simit', 'ikram_baklava', 'ikram_mama', 'ikram_balik', 'ikram_sut', 'ikram_tavuk', 'kedi', 'level', 'kilitli']) assert.ok(L.lines('', e).length >= 3, e);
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
test('levelle acilan urun parayla alinmaz; level gelince kendiliginden acilir, kaydedilip geri gelir', () => {
  const w = rich(), x = S.item('masa', 'sampiyon');
  assert.equal(S.buy(w, 'masa', 'sampiyon'), null); assert.equal(S.use(w, 'masa', 'sampiyon'), null);
  const up = LV.gain(w, 'oyun', LV.total(x.lock.level)), y = W.load(JSON.parse(JSON.stringify(S.use(up.w, 'masa', 'sampiyon'))));
  assert.equal(S.worn(y, 'masa'), 'sampiyon'); assert.equal(up.up.to, x.lock.level);
  assert.deepEqual(S.between('oyun', 1, x.lock.level).map((z) => z.id), ['sampiyon']);
  assert.equal(S.rewards('oyun').length, 32); assert.equal(S.rewards('is').length, 32);   // iki yol esit
  assert.equal(S.rewards('is')[31].lock.level, 10000);
});

test('menu, dukkan ve basarimlar her panel genisliginde ayni hizada: tek genislik, ortada, siralar tam', () => {
  const css = read('css/oyun-canli.css'), masa = read('js/oyun-masa.js');
  assert.match(css, /\.oy-ust,\.oy-menu,\.oy-basarim\{width:100%;max-width:var\(--oy-en,860px\);margin-left:auto;margin-right:auto\}\.oy-ust \.oy-ikili\{max-width:none\}/);
  assert.match(css, /min-width:700px\)\{\.oy-ust \.oy-ikili,\.oy-menu\{grid-template-columns:repeat\(3,/);
  for (const k of S.SLOTS) for (const n of [2, 4, 5]) assert.equal(S.list(k).length % n, 0, k);
  assert.match(read('css/oyun-dukkan.css'), /\.dk-raf\{display:grid;grid-template-columns:repeat\(4,.*max-width:480px\)\{\.dk-raf\{grid-template-columns:repeat\(2,/);
  const games = Object.keys(L.TEXT).filter((k) => masa.includes(`${k}Sub`) || L.TEXT[k + 'Sub']);
  assert.equal(games.length % 3, 0); assert.equal(games.length % 2, 0);
});
