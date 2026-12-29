'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path');
const { make } = require('../js/ayar.js');
function depo(o) { const m = new Map(Object.entries(o || {})); return { get length() { return m.size; }, key: (i) => [...m.keys()][i], getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; }
const yer = () => path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'ayar ş ')), 'ayar');

test('silip yeniden kurunca ayarlar geri gelir, kuruluma ait olanlar gelmez', () => {
  const d = yer();
  make(depo({ coliezautocut: '{"esik":3}', coliez_meta_tpl: 'şablonum', coliezautocut_py: 'C:/eski', coliezautocut_boot: '{}' }), fs, path, d).save();
  const yeni = depo({ coliezautocut_boot: '{"n":1}' });
  assert.equal(make(yeni, fs, path, d).restore(), 2);
  assert.equal(yeni.getItem('coliez_meta_tpl'), 'şablonum');
  assert.equal(yeni.getItem('coliezautocut_py'), null);
});
test('iki Premiere surumu: hangisi acilirsa acilsin en son degisen ayarlar gelir', () => {
  const d = yer(), p25 = depo({ a: '1', yalniz25: 'x' }), p26 = depo();
  make(p25, fs, path, d).save();
  const m26 = make(p26, fs, path, d); assert.equal(m26.restore(), 2);
  p26.setItem('a', '2'); p26.removeItem('yalniz25'); m26.save();
  assert.equal(make(p25, fs, path, d).restore(), 1);
  assert.equal(p25.getItem('a'), '2'); assert.equal(p25.getItem('yalniz25'), null);
  assert.equal(JSON.parse(fs.readFileSync(path.join(d, 'ayarlar.eski.json'), 'utf8')).ayar.a, '1');
});
test('ayni surum yeniden acilinca kendi son degisikligi kalir, bos depo kopyayi silmez', () => {
  const d = yer(), ls = depo({ a: 'eski' });
  make(ls, fs, path, d).save();
  ls.setItem('a', 'yeni');   // dosyaya yazilmadan kapandi
  assert.equal(make(ls, fs, path, d).restore(), 0);
  assert.equal(ls.getItem('a'), 'yeni');
  assert.equal(make(depo(), fs, path, d).save(), false);
  const bos = depo(); make(bos, fs, path, d).restore();
  assert.equal(bos.getItem('a'), 'eski');
});
test('dosya bozulursa onceki saglam kopya kullanilir', () => {
  const d = yer();
  make(depo({ a: '1' }), fs, path, d).save();
  const m = make(depo({ a: '2' }), fs, path, d); m.save();
  fs.writeFileSync(m.file, '{yarim');
  const bos = depo(); make(bos, fs, path, d).restore();
  assert.equal(bos.getItem('a'), '1');
});
test('ayarlar her modulden once yuklenir; kaldirma ayarlari ve kanali silmez', () => {
  const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
  assert.match(html, /js\/boot\.js"><\/script>\s*<script src="js\/ayar\.js"><\/script>/);
  const ps = fs.readFileSync(path.join(__dirname, '../scripts/uninstall.ps1'), 'utf8');
  const keep = ps.match(/\$keep = @\(([^)]*)\)/)[1];
  for (const n of ['panel', 'ayar', 'kanal', 'logos']) assert.ok(keep.includes(`'${n}'`), n);
  assert.match(ps, /\$RemoveSettings/);
});
test('iki Premiere ayni anda acikken: birinin yazdigini oburu ezmez, ikisinin degisikligi birlesir', () => {
  const a = yer(), l1 = depo({ coliez_s: 'ilk', coliez_t: 'ilk' }), l2 = depo(), m1 = make(l1, fs, path, a), m2 = make(l2, fs, path, a), oku = () => JSON.parse(fs.readFileSync(path.join(a, 'ayarlar.json'), 'utf8')).ayar;
  m1.restore(); m1.save(); m2.restore(); m2.save(); m1.restore();
  l1.setItem('coliez_s', 'yeni sohbet'); m1.save(); l2.setItem('coliez_sure', '60'); m2.save();
  assert.equal(oku().coliez_s, 'yeni sohbet', 'bos duran pencere ezmez');
  l2.setItem('coliez_t', 'ikinci'); m2.save(); assert.deepEqual([oku().coliez_s, oku().coliez_t], ['yeni sohbet', 'ikinci']);
  l1.setItem('coliez_s', 'daha yeni'); m1.save(); assert.deepEqual([oku().coliez_s, oku().coliez_t], ['daha yeni', 'ikinci']);
  assert.ok(make(l1, fs, path, a).restore()); assert.equal(l1.getItem('coliez_t'), 'ikinci');
});
