// Chat Coliez'in kedisi (js/kedi.js): her urunun cizimi, sozlerin iki dili ve paneldeki yeri
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const K = require('../js/kedi.js'), S = require('../js/oyun-dukkan.js'), W = require('../js/oyun-cuzdan.js');
const read = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');

test('dukkandaki her tuy, tasma ve minderin kendi cizimi var; hicbiri otekine benzemez', () => {
  for (const [slot, from] of [['tuy', K.TUY], ['tasma', K.TASMA], ['minder', K.MINDER]]) {
    assert.deepEqual(S.list(slot).map((x) => x.id).sort(), Object.keys(from).sort());
    const all = S.list(slot).map((x) => K.art({ [slot]: x.id }));
    assert.equal(new Set(all).size, 20, slot);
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

test('kediye isim verilir: temizlenir, kayitta kalir, alisveriste silinmez; bossa Demlik', () => {
  assert.equal(W.petName('  Pamuk\n  Şeker '), 'Pamuk Şeker'); assert.equal(W.petName('<b>{KEDI}</b>'), 'b KEDI /b');
  assert.equal(Array.from(W.petName('ı'.repeat(40))).length, 16); assert.equal(W.petName('\u202e\u200b '), ''); assert.equal(W.petName(7), '');
  const w = W.load({ kedi: 'Boncuk', tea: 500 });
  assert.equal(S.treat(w, 'mama').kedi, 'Boncuk'); assert.equal(S.buy(w, 'kedisapka', 'bere').kedi, 'Boncuk'); assert.equal(W.load(JSON.parse(JSON.stringify(w))).kedi, 'Boncuk'); assert.equal(W.load().kedi, '');
  const v = read('js/oyun-vitrin.js'), laf = read('js/oyun-laf.js');
  assert.ok(v.includes('root.ACOCUZDAN.petName(i.value)') && v.includes('}, w.kedi);'));
  assert.ok(!/['"]Demlik (?:aynaya|mamayı|artık|looked|heard|now)/.test(laf) && /kediad: \[/.test(laf));
  assert.ok(!read('js/mascotevents.js').includes("'Demlik,") && read('js/mascotplay.js').includes('replace(/\\{KEDI\\}/g') && read('js/oyun-masa.js').includes('replace(/\\{KEDI\\}/g'));
});
test('kedi Chat Coliez neredeyse orada: masada hemen yaninda, sohbette, aramada, ust cubukta, her sayfanin sonunda', () => {
  const k = read('js/kedi.js');
  assert.ok(k.includes("['ch2_card', 58]") && k.includes("['more', 'cut', 'subs', 'shorts', 'chan', 'pub', 'tools', 'set']") && k.includes("['.serit .logo', 34], ['.bothead svg.mk', 28]") && k.includes('two.append(root.ACMASCOT.make(72)); two.append(api.make(62))'));
  assert.match(read('js/oyun-masa.js'), /row\('oy-foe', ui\.face, window\.ACKEDI \? window\.ACKEDI\.make\(54\)/);
  assert.ok(read('js/bot.js').includes('ACKEDI.make(58)') && read('js/botcall.js').includes('ACKEDI.make(72)'));
  // ayni ekranda tek Chat Coliez: profil kartinda ve Sohbet dugmesinde figur yok, is ekrani acikken seritteki gizli
  const h = read('index.html'), card = h.split('id="kisi"')[1].split('</section>')[0], bar = h.split('class="serit"')[1].split('id="updbar"')[0];
  assert.ok(!card.includes('#maskot') && !bar.includes('#maskot') && !k.includes("['kisi',"));
  assert.ok(h.includes('body.is-acik .serit .logo,body.is-acik .serit>.kedi{display:none}')); assert.equal(read('js/main.js').split("'is-acik'").length, 4);
});
test('en ustte yalnizca ad ve surum var; Chat Coliez, kedi ve dugmeler alttaki seritte', () => {
  const h = read('index.html');
  assert.match(h, /<h1>Coliez Studio <small>v[\d.]+<\/small><\/h1>\s*<div class="serit"><img class="logo"/);
  assert.match(h, /h1\{[^}]*justify-content:center\}/); assert.ok(h.includes('.serit .badge:not(.bad){display:none}'), 'acilis etiketi adin yerini daraltmaz'); assert.ok(!/h1 small\{display:none/.test(h));
  for (const id of ['powermode', 'badge_ff', 'bot_open', 'updcheck']) assert.ok(h.split('class="serit"')[1].split('id="updbar"')[0].includes(`id="${id}"`), id);
  assert.match(read('js/mascotplay.js'), /const hush = [^\n]*classList\.remove\('laf'\)/);
  assert.ok(!/['"]h1 (img|svg|\.logo)/.test(read('js/mascotlife.js') + read('js/mascotplay.js') + read('js/kedi.js')));
});
test('oyunda Chat Coliez ziplamaz: mola hareketleri masada kapali, soz kutusunun boyu sabit', () => {
  const c = read('css/oyun.css');
  assert.match(c, /\.oyun \.oy-face \.mk\.play:not\(\.hop\):not\(\.fly\):not\(\.land\),\.oyun \.oy-face \.mk\.play:not\(\.fly\) \.mk-body\{animation:none!important\}/);
  assert.match(c, /\.oy-say\{display:flex;align-items:center;height:64px/);
});

test('kedinin en az on bes numarasi var: hepsinin hareketi, suresi ve iki dilde lafi var, sonsuza kadar donmez', () => {
  const N = K.NUMARA, css = read('css/kedi.css'), en = read('js/i18n.js');
  assert.ok(Object.keys(N).length >= 15);
  assert.ok(Object.values(N).filter((n) => n[3]).length >= 5, 'kendiliginden yaptigi sakin numaralar');
  for (const [id, [ms, art, line]] of Object.entries(N)) {
    const rules = css.split('\n').filter((l) => l.startsWith(`.kt-${id} `) && l.includes('animation:')).join('\n');
    assert.ok(rules, id); assert.ok(!/infinite/.test(rules), id);
    for (const [, name, sec, n] of rules.matchAll(/animation:([\w-]+) ([\d.]+)s [\w-]+(?: (\d+))?/g)) { assert.ok(css.includes(`@keyframes ${name}{`), `${id} ${name}`); assert.ok(sec * 1000 * (n || 1) <= ms + 200, `${id} ${name} suresi`); }
    assert.equal((art.match(/<g[ >]/g) || []).length, (art.match(/<\/g>/g) || []).length, id);
    assert.ok(en.includes(`"${line}":`), line);
  }
  K.DOST.forEach((l) => assert.ok(en.includes(`"${l}":`), l));
  assert.match(read('js/kedi.js'), /strokes\(s\)/); assert.match(css, /prefers-reduced-motion/);
});
test('kedinin adi oldugu gibi yazilir: cevrilmez, icindeki $ isaretleri sozu bozmaz', () => {
  for (const f of ['js/oyun-masa.js', 'js/mascotplay.js']) assert.match(read(f), /replace\(\/\\\{KEDI\\\}\/g, \(\) =>/, f);
  assert.match(read('js/kedi.js'), /setAttribute\('data-ham', ''\)/);
});
