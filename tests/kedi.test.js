// Chat Coliez'in kedisi (js/kedi.js): her urunun cizimi, sozlerin iki dili ve paneldeki yeri
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const K = require('../js/kedi.js'), S = require('../js/oyun-dukkan.js'), W = require('../js/oyun-cuzdan.js');
const read = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');

test('dukkandaki her tuy, tasma ve minderin kendi cizimi var; hicbiri otekine benzemez', () => {
  for (const [slot, from] of [['tuy', K.TUY], ['tasma', K.TASMA], ['minder', K.MINDER]]) {
    assert.deepEqual(S.list(slot).map((x) => x.id).sort(), Object.keys(from).sort());
    const all = S.list(slot).map((x) => K.art({ [slot]: x.id }));
    assert.equal(new Set(all).size, 12, slot);
    all.forEach((x) => { assert.ok(!/undefined|NaN/.test(x)); assert.equal((x.match(/<g[ >]/g) || []).length, (x.match(/<\/g>/g) || []).length); });
  }
  const hats = read('js/oyun-vitrin.js').split('    gozluk: {')[0];
  S.list('kedisapka').forEach((x) => x.id === 'yok' || assert.ok(hats.includes(`\n      ${x.id}: '<`), x.id));
});
test('bozuk kayitta kedi ilk haliyle cizilir', () => {
  assert.equal(K.art({ tuy: '__proto__', tasma: 'constructor', minder: 'x' }), K.art({ tuy: 'sarman', tasma: 'yok', minder: 'mavi' }));
});
test('mama cayla alinir ve sayilir; kediye alinan Chat Coliez\'e gecmez', () => {
  const w = S.treat(Object.assign(W.load(), { tea: 500 }), 'mama');
  assert.equal(w.tea, 485); assert.deepEqual(w.ikram, { mama: 1 });
  const h = S.buy(w, 'kedisapka', 'bere');
  assert.equal(S.worn(h, 'kedisapka'), 'bere'); assert.equal(S.worn(h, 'sapka'), 'yok');
  assert.deepEqual([].concat(...Object.values(S.IKRAM_YER)).sort(), Object.keys(S.IKRAM).sort());
});
test('kedinin sozleri cevrili, dosyalari panelde dukkandan once yuklenir', () => {
  const dict = read('js/i18n.js'), h = read('index.html');
  [].concat(...Object.values(K.SAY)).forEach((x) => assert.ok(dict.includes(`"${x}": "`), x));
  assert.ok(h.indexOf('js/kedi.js') > h.indexOf('js/mascotplay.js') && h.indexOf('js/kedi.js') < h.indexOf('js/oyun-dukkan.js') && h.includes('css/kedi.css'));
});
