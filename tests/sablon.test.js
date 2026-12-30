// js/sablon.js: aciklama ayari dugmelerle yapilir; elle yazilmis sablon hicbir zaman bozulmaz
const test = require('node:test'), assert = require('node:assert/strict');
const X = require('../js/sablon.js');
const L = '-------------------------------------', head = (t) => [L, t, L];
const BASE = ['{ACIKLAMA}', ...head('BÖLÜMLER'), '{BOLUMLER}', ...head('ETİKETLER'), '{ETIKETLER}'].join('\n');
const FULL = ['{ACIKLAMA}', ...head('BÖLÜMLER'), '{BOLUMLER}', ...head('SİSTEM BİLGİLERİM'), 'EKRAN KART: Kart 1', 'RAM: 16 GB', ...head('İLETİŞİM BİLGİLERİM'),
  'İnstagram: https://www.instagram.com/deniz', 'Donate: https://ornek.com/deniz', 'Sponsorluk, reklam ve işbirliği için: a@ornek.com', 'www.site.com', ...head('VİDEO ETİKETLERİM'), '{ETIKETLER}'].join('\n');

test('parse + build: text comes back exactly, unknown layouts are refused instead of damaged', () => {
  for (const t of [BASE, FULL, 'Ben Deniz! {ACIKLAMA}\n\nAbone ol!\n' + BASE.split('\n').slice(1).join('\n'), '{ACIKLAMA}', BASE + '\n' + head('KURALLAR').join('\n') + '\nKüfür yok\n\nSaygı: var'])
    assert.equal(X.build(X.parse(t)), t);
  assert.equal(X.build(X.parse(FULL.replace(/\n/g, '\r\n'))), FULL);
  for (const t of ['', 'Merhaba -', '-\nBÖLÜMLER\n-', '{Açıklama}', '{ACIKLAMA}\n{BOLUMLER}\n{ETIKETLER}', '{ACIKLAMA} {ACIKLAMA}', FULL + '\n' + head('BÖLÜM 2').join('\n') + '\n{BOLUMLER}']) assert.equal(X.parse(t), null, t);
});
test('switches: a part goes away and comes back in its usual place, the rest is untouched', () => {
  const d = X.parse(FULL);
  X.drop(d, 'bolum'); assert.ok(!/BÖLÜMLER|BOLUMLER/.test(X.build(d))); X.add(d, 'bolum'); assert.equal(X.build(d), FULL);
  const e = X.parse(BASE); X.add(e, 'pc', X.pcRows({ gpu: 'K', cpu: 'C', ram: '' }));
  assert.deepEqual(X.build(e).split('\n').slice(5, 10), [L, 'SİSTEM BİLGİLERİM', L, 'EKRAN KARTI: K', 'İŞLEMCİ: C']);
  X.drop(e, 'pc'); assert.equal(X.build(e), BASE);
});
test('links: a username becomes a full address, empty boxes write nothing, own rows keep their names', () => {
  const d = X.parse(BASE), r = X.linkRows(d);
  assert.deepEqual(r.map((q) => q.name), ['Instagram', 'TikTok', 'Discord', 'Bağış', 'İş birliği için']);
  X.setLink(d, r[0], X.tidyLink('Instagram', '@deniz')); assert.match(X.build(d), /İLETİŞİM BİLGİLERİM\n-+\nInstagram: https:\/\/www\.instagram\.com\/deniz\n-/);
  X.setLink(d, r[0], ''); assert.equal(X.build(d), BASE);
  assert.equal(X.tidyLink('TikTok', 'deniz'), 'https://www.tiktok.com/@deniz');
  for (const v of ['instagram.com', 'instagram.com/a', 'https://instagram.com/a', '']) assert.equal(X.tidyLink('Instagram', v), v);
  assert.equal(X.tidyLink('Discord', 'deniz'), 'deniz');
  assert.deepEqual(X.linkRows(X.parse(FULL)).map((q) => q.name), ['İnstagram', 'Donate', 'Sponsorluk, reklam ve işbirliği için', '', 'TikTok', 'Discord']);
  const f = X.parse(FULL), rows = X.linkRows(f); X.setLink(f, rows[1], 'https://yeni.com'); assert.equal(X.build(f), FULL.replace('https://ornek.com/deniz', 'https://yeni.com'));
});
test('preview: no code word is left on screen', () => { assert.ok(!/[{}]/.test(X.preview(FULL + ' {BASLIK}'))); });
test('lines off: rules go, order and text stay, handwritten templates are not touched', () => {
  assert.equal(X.plain(BASE), '{ACIKLAMA}\n\nBÖLÜMLER\n{BOLUMLER}\n\nETİKETLER\n{ETIKETLER}');
  const p = X.plain(FULL), words = (s) => s.split('\n').filter((l) => l && l !== L);
  assert.ok(!/---/.test(p)); assert.deepEqual(words(p), words(FULL));
  assert.equal(X.plain('Merhaba -\n---\nYazım\n---'), 'Merhaba -\n---\nYazım\n---');
});
test('order: a new user who turns everything on gets text, chapters, system, contact, tags; own headings survive off and on', () => {
  const d = X.parse(BASE); X.setLink(d, X.linkRows(d)[0], 'https://a.com/x'); X.add(d, 'pc', ['RAM: 1']); X.drop(d, 'etiket'); X.drop(d, 'bolum'); X.add(d, 'etiket'); X.add(d, 'bolum');
  assert.deepEqual(X.parse(X.build(d)).parts.map((p) => p.title), ['BÖLÜMLER', 'SİSTEM BİLGİLERİM', 'İLETİŞİM BİLGİLERİM', 'ETİKETLER']);
  assert.equal(X.build(d).split('\n')[0], '{ACIKLAMA}');
  for (const k of ['etiket', 'pc', 'bolum']) { const e = X.parse(FULL), old = JSON.parse(JSON.stringify(X.part(e, k))); X.drop(e, k); X.add(e, k, null, old); assert.equal(X.build(e), FULL, k); }
});
