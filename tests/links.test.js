const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), L = require('../js/links.js');

const PACK = fs.readFileSync(path.join(__dirname, '..', 'baglantilar.json'), 'utf8');
const json = (o, surum = 1) => JSON.stringify({ surum, baglantilar: o });
const store = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) }; };
const DAY = 86400000, NOW = 1800000000000;

test('the packaged file has the four addresses and matches the built-in ones', () => {
  assert.deepEqual(Object.keys(L.FALLBACK), ['bynogame', 'youtube', 'discord', 'instagram']);
  assert.deepEqual(L.read(PACK, {}), L.FALLBACK);
});

test('only plain https pages are accepted, never a download', () => {
  for (const u of ['https://example.org/sayfa', 'https://baska.site/@ad?x=1']) assert.ok(L.valid(u), u);
  for (const u of ['http://a.com/x', 'javascript:alert(1)', 'file:///c:/x', 'https://ad@a.com/', 'https://a.com:8080/', 'https://a.com/a b', 'https://a.com/"x', "https://a.com/'x", 'https://a.com\\x', ' https://a.com/', 'https://localhost/',
    'https://a.com/kur.exe', 'https://a.com/kur.EXE?x=1', 'https://a.com/kur%2Eexe', 'https://a.com/kur.msi/', 'https://a.com/x.zip', 'https://a.com/x.bat#a', 'https://a.com/x.ps1', 'https://a.com/x.scr.', 'https://a.com/' + 'a'.repeat(300), 5, null]) assert.equal(L.valid(u), '', String(u));
});

test('a broken or missing entry keeps the old address, unknown keys are ignored', () => {
  const out = L.read(json({ youtube: 'https://www.youtube.com/@yeni', discord: 'https://a.com/x.exe', baska: 'https://a.com/' }), L.FALLBACK);
  assert.equal(out.youtube, 'https://www.youtube.com/@yeni');
  assert.equal(out.discord, L.FALLBACK.discord);
  assert.equal(out.instagram, L.FALLBACK.instagram);
  assert.equal(out.baska, undefined);
  assert.equal(L.read('\ufeff' + json({ youtube: 'https://a.com/y' }), L.FALLBACK).youtube, 'https://a.com/y');
  for (const bad of ['', 'x{', '[]', 'null', '{"surum":1}', json({}), json({ youtube: 'yok' }), json({ youtube: 'https://a.com/' }, 2), json({ youtube: 'https://a.com/' }) + ' '.repeat(5000)]) assert.equal(L.read(bad, L.FALLBACK), null, bad.slice(0, 30));
});

test('the second source is used when the first fails; the result is remembered', async () => {
  const s = store(), asked = [];
  const get = async (u) => { asked.push(u); if (asked.length === 1) throw new Error('yok'); return json({ youtube: 'https://a.com/yeni' }); };
  const out = await L.refresh({ get, store: s, now: NOW, base: L.FALLBACK });
  assert.equal(out.youtube, 'https://a.com/yeni');
  assert.deepEqual(asked, L.SOURCES);
  assert.equal(L.current(s, PACK).youtube, 'https://a.com/yeni');
  assert.equal(L.current(s, PACK).discord, L.FALLBACK.discord);
});

test('at most once a day; when both sources fail the last known list stays', async () => {
  const s = store();
  await L.refresh({ get: async () => json({ youtube: 'https://a.com/yeni' }), store: s, now: NOW, base: L.FALLBACK });
  let n = 0;
  const down = async () => { n++; throw new Error('yok'); };
  assert.equal(await L.refresh({ get: down, store: s, now: NOW + DAY - 1, base: L.FALLBACK }), null);
  assert.equal(n, 0);
  assert.equal(await L.refresh({ get: down, store: s, now: NOW + DAY + 1, base: L.FALLBACK }), null);
  assert.equal(n, 2);
  assert.equal(L.current(s, PACK).youtube, 'https://a.com/yeni');
  assert.equal(await L.refresh({ get: async () => '<html>', store: s, now: NOW + 3 * DAY, base: L.FALLBACK }), null);
  assert.equal(L.current(s, PACK).youtube, 'https://a.com/yeni');
});

test('a broken store or package still gives the built-in addresses', () => {
  const s = store(); s.setItem('ac_links', '{bozuk');
  assert.deepEqual(L.current(s, 'bozuk'), L.FALLBACK);
  assert.deepEqual(L.current(null, ''), L.FALLBACK);
  s.setItem('ac_links', JSON.stringify({ at: NOW, surum: 1, baglantilar: { youtube: 'https://a.com/x.exe' } }));
  assert.equal(L.current(s, PACK).youtube, L.FALLBACK.youtube);
});

test('panel buttons take their address from the shared list', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  assert.equal(html.includes('data-url='), false);
  assert.equal([...html.matchAll(/class="clink" data-link="(\w+)"/g)].map((m) => m[1]).join(), 'bynogame,youtube,discord,instagram,bynogame,youtube,discord,instagram');
  assert.ok(html.indexOf('js/links.js') > 0 && html.indexOf('js/links.js') < html.indexOf('js/credits.js'));
});

test('an old maker address inside the saved description template is renewed, others stay', () => {
  const L = require('../js/links.js'), now = Object.assign({}, L.FALLBACK, { discord: 'https://discord.gg/yeni', instagram: 'https://www.instagram.com/yeniad' });
  const old = { discord: ['https://discord.gg/ara'] };
  const text = 'Discord: https://discord.gg/eXbFM9CPW8\nIG: https://www.instagram.com/imcoliez\nBaşka: https://discord.gg/ara https://instagram.com/imcoliez2 https://discord.gg/baskasi';
  const out = L.renew(text, now, old);
  assert.strictEqual(out, 'Discord: https://discord.gg/yeni\nIG: https://www.instagram.com/yeniad\nBaşka: https://discord.gg/yeni https://instagram.com/imcoliez2 https://discord.gg/baskasi');
  assert.strictEqual(L.renew(out, now, old), out);
});
