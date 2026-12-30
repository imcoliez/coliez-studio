'use strict';
// Tek dosyalik yedek: baska bilgisayarda eksiksiz geri gelir, bu bilgisayara ait olan tasinmaz, bozuk ya da yabanci dosya hicbir sey bozmaz
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), os = require('os'), path = require('path');
const Y = require('../js/yedek.js'), { SKIP } = require('../js/ayar.js');
function depo(o, max) { const m = new Map(Object.entries(o || {})); return { get length() { return m.size; }, key: (i) => [...m.keys()][i], getItem: (k) => (m.has(k) ? m.get(k) : null),
  setItem: (k, v) => { if (max && String(v).length > max) throw new Error('QuotaExceeded'); m.set(k, String(v)); }, removeItem: (k) => m.delete(k), all: () => Object.fromEntries(m) }; }
const ev = () => fs.mkdtempSync(path.join(os.tmpdir(), 'yedek ş '));
const yaz = (h, n, v) => { const f = path.join(h, 'kanal', n); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, v); };
const oku = (h, n) => fs.readFileSync(path.join(h, 'kanal', n));

test('yeni bilgisayarda her sey geri gelir, resim yollari oraya gore duzelir', () => {
  const eski = ev(), yeni = ev(), av = path.join(eski, 'kanal', 'avatar.jpg');
  const ls = depo({ coliez_meta_tpl: 'şablonum\n@@', ac_oyun: '{"kayit":"{\\"kedi\\":\\"Pamuk\\"}","muhur":"ab"}', coliez_channel_info: JSON.stringify({ ad: 'Coliez', resim: av }), coliezautocut_py: 'C:/py', coliezautocut_backups: '["x"]', baska: '1' });
  yaz(eski, 'avatar.jpg', Buffer.from([255, 216, 0, 10])); yaz(eski, 'k_ab1/avatar.png', 'p'); yaz(eski, 'ara/avatar.jpg', 'x'); yaz(eski, 'cok_1.jpg', 'x');
  yaz(eski, 'profiller/ab1.json', JSON.stringify({ ayar: { coliez_sub: JSON.stringify({ avatar: path.join(eski, 'kanal', 'k_ab1', 'avatar.png') }) } }));
  const f = Y.make(ls, fs, path, eski).save(eski, '2.2.0');
  assert.ok(!fs.readFileSync(f, 'utf8').includes(path.basename(eski)), 'eski bilgisayarin yolu dosyada kalmaz');
  const l2 = depo({ coliez_meta_tpl: 'başka', coliez_fazla: '1', coliezautocut_py: 'D:/py' }), y2 = Y.make(l2, fs, path, yeni), r = y2.read(f);
  assert.equal(r.info.channel, 'Coliez');
  y2.plan(r.data, '2.2.0');
  assert.equal(l2.getItem('coliez_meta_tpl'), 'başka', 'panel yeniden acilana kadar degismez');
  assert.deepEqual(Y.make(l2, fs, path, yeni).boot(), { ok: true, moved: true });
  const a = l2.all();
  assert.equal(a.coliez_meta_tpl, 'şablonum\n@@'); assert.equal(a.ac_oyun, ls.getItem('ac_oyun'));
  assert.equal(JSON.parse(a.coliez_channel_info).resim, path.join(yeni, 'kanal', 'avatar.jpg'));
  assert.deepEqual([a.coliezautocut_py, a.coliez_fazla, a.coliezautocut_backups, a.baska], ['D:/py', undefined, undefined, undefined]);
  assert.deepEqual([...oku(yeni, 'avatar.jpg')], [255, 216, 0, 10]);
  assert.equal(JSON.parse(JSON.parse(oku(yeni, 'profiller/ab1.json')).ayar.coliez_sub).avatar, path.join(yeni, 'kanal', 'k_ab1', 'avatar.png'));
  assert.equal(fs.existsSync(path.join(yeni, 'kanal', 'cok_1.jpg')), false);
  assert.deepEqual(Y.make(l2, fs, path, yeni).boot(), { ok: true }, 'ikinci acilista tekrar yuklenmez');
  // vazgecti: yuklemeden onceki hali
  const y3 = Y.make(l2, fs, path, yeni);
  y3.plan(y3.undoable(), ''); y3.boot();
  assert.equal(l2.getItem('coliez_meta_tpl'), 'başka'); assert.equal(l2.getItem('coliez_fazla'), '1'); assert.equal(fs.existsSync(path.join(yeni, 'kanal', 'avatar.jpg')), false);
});
test('ayni gun ikinci yedek ilkini ezmez', () => {
  const h = ev(), y = Y.make(depo({ coliezautocut: '1' }), fs, path, h), a = y.save(h, ''), b = y.save(h, '');
  assert.notEqual(a, b); assert.match(path.basename(a), /^Coliez Studio yedek \d{4}-\d\d-\d\d\.json$/);
});
test('yabanci, bozuk, yeni surum dosyasi ve klasor disina cikan ad kabul edilmez', () => {
  const h = ev(), y = Y.make(depo({ coliezautocut: 'benim' }), fs, path, h), put = (d) => { const f = path.join(h, 'd.json'); fs.writeFileSync(f, typeof d === 'string' ? d : JSON.stringify(d)); return y.read(f); };
  const ok = { tur: 'coliez-studio-yedek', bicim: 1, ayar: { coliezautocut: 'x' } };
  assert.equal(put('{yarım').error, 'baska'); assert.equal(put({ ayar: { a: '1' } }).error, 'baska'); assert.equal(put({ ...ok, bicim: 9 }).error, 'yeni'); assert.equal(put({ ...ok, ayar: { tuhaf: '1' } }).error, 'baska');
  assert.equal(y.read(path.join(h, 'yok.json')).error, 'okunamadi');
  const r = put({ ...ok, ayar: { coliezautocut: 'x', coliezautocut_py: 'C:/kotu.exe', coliez_n: 5 }, dosya: { '../../kotu.js': { yazi: 'x' }, 'k_a/../../x.json': { yazi: 'x' }, 'profiller/a.exe': { veri: '' }, 'avatar.jpg': { veri: 'AAA=' } } });
  assert.deepEqual([Object.keys(r.data.ayar), Object.keys(r.data.dosya)], [['coliezautocut'], ['avatar.jpg']]);
});
test('depo dolarsa eski ayarlar geri konur; burada olmayan klasor alinmaz', () => {
  const h = ev(), ls = depo({ coliezautocut: 'benim' }, 50), y = Y.make(ls, fs, path, h);
  y.plan({ tur: 'coliez-studio-yedek', bicim: 1, ayar: { coliez_a: 'k', coliezautocut: 'u'.repeat(80) }, dosya: {} }, '');
  const r = y.boot(); assert.equal(r.ok, false); assert.deepEqual(ls.all(), { coliezautocut: 'benim' });
  y.plan({ tur: 'coliez-studio-yedek', bicim: 1, ayar: { coliez_a: 'k', coliezautocut_libdir: 'Q:/yok/klasor' }, dosya: {} }, ''); y.boot();
  assert.deepEqual(ls.all(), { coliez_a: 'k' });
});
test('ayar kopyasinin disladigi her kayit yedekte de dislanir; yukleme kanallardan once yapilir', () => {
  assert.deepEqual(SKIP.filter((k) => !Y.LOCAL.includes(k)), []);
  const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8'), at = ['js/ayar.js', 'js/yedek.js', 'js/channels.js', 'js/main.js'].map((x) => html.indexOf(`src="${x}"`));
  assert.ok(at.every((x) => x > 0)); assert.deepEqual(at, at.slice().sort((a, b) => a - b));
});
