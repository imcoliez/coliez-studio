'use strict';
const test = require('node:test'), assert = require('node:assert'), http = require('http'), crypto = require('crypto'), fs = require('fs'), os = require('os'), path = require('path');
const G = require('../js/google.js'), P = require('../js/paket.js'), H = require('../js/hesap.js'), Y = require('../js/ayar.js');
const KIMLIK = '123-abc.apps.googleusercontent.com';
// Sahte Google: kod -> anahtar (PKCE denetler), Drive klasoru, YouTube kanali
function google(o = {}) {
  const files = new Map(), seen = [];
  let n = 0, challenge = '';
  const send = async (method, url, headers, body) => {
    const u = new URL(url), R = (x, status = 200) => ({ status, text: typeof x === 'string' ? x : JSON.stringify(x) });
    seen.push(method + ' ' + u.pathname);
    if (u.pathname === '/token') {
      const f = new URLSearchParams(body);
      if (f.get('grant_type') === 'refresh_token') return o.bitti ? R({ error: 'invalid_grant' }, 400) : R({ access_token: 'A2', expires_in: 3600, scope: G.DRIVE });
      const got = crypto.createHash('sha256').update(f.get('code_verifier')).digest('base64url');
      if (o.gizli) assert.equal(f.get('client_secret'), o.gizli); else assert.equal(f.get('client_secret'), null);
      return got === challenge && f.get('code') === 'KOD' ? R({ access_token: 'A1', refresh_token: 'R1', expires_in: 3600, scope: `${G.DRIVE} ${G.YOUTUBE}` }) : R({ error: 'invalid_grant' }, 400);
    }
    if (headers.Authorization !== 'Bearer A1') return R({ error: { errors: [{ reason: 'authError' }] } }, 401);
    if (u.pathname === '/youtube/v3/channels') return R({ items: o.kanal ? [o.kanal] : [] });
    if (u.pathname === '/drive/v3/files') return R({ files: [...files].map(([id, t]) => ({ id, md5Checksum: crypto.createHash('md5').update(t).digest('hex') })) });
    const id = u.pathname.split('/').pop();
    if (method === 'GET') return R(files.get(id));
    if (method === 'DELETE') { files.delete(id); return R('', 204); }
    if (o.dolu) return R({ error: { errors: [{ reason: 'storageQuotaExceeded' }] } }, 403);
    const cut = /boundary=(\S+)/.exec(headers['Content-Type'])[1], parts = body.split('--' + cut), text = parts[2].split('\r\n\r\n').slice(1).join('\r\n\r\n').replace(/\r\n$/, '');
    if (method === 'POST') assert.deepEqual(JSON.parse(parts[1].split('\r\n\r\n')[1]).parents, ['appDataFolder']);
    const fid = method === 'POST' ? 'f' + ++n : id; files.set(fid, text);
    return R({ id: fid, md5Checksum: crypto.createHash('md5').update(text).digest('hex') });
  };
  const visit = (to) => new Promise((ok, no) => http.get(to, { agent: false }, (r) => { r.resume(); r.on('end', () => ok(r.statusCode)); }).on('error', no));
  const open = (url) => { const u = new URL(url), q = u.searchParams; challenge = q.get('code_challenge'); const back = q.get('redirect_uri'); assert.match(back, /^http:\/\/127\.0\.0\.1:\d+$/); (o.visit || (async () => { await visit(`${back}/?code=KOD&state=${q.get('state')}`); }))(back, q, visit); };
  return { files, seen, g: G.make({ id: KIMLIK, gizli: o.gizli, send, open, http, crypto, page: () => 'tamam', wait: o.wait }) };
}
test('giris: kod bu bilgisayara doner, kanal okunur, dosya yazilir, okunur, degisir, silinir', async () => {
  const { g, files } = google({ gizli: 'GOCSPX-sahte', kanal: { id: 'UC' + 'a'.repeat(22), snippet: { title: 'Kanal', customUrl: '@kanal' }, statistics: { subscriberCount: '120' } } }), t = await g.login([G.DRIVE, G.YOUTUBE]);
  assert.equal(t.refresh, 'R1');
  assert.deepEqual(await g.channel(t.access), { id: 'UC' + 'a'.repeat(22), ad: 'Kanal', kulp: '@kanal', abone: 120, resim: '' });
  assert.equal(await g.find(t.access), null);
  const w = await g.write(t.access, '', '{"ş":"a\\r\\n\\r\\nb"}'), f = await g.find(t.access);
  assert.deepEqual([f.id, f.md5], [w.id, w.md5]); assert.equal(await g.read(t.access, f.id), '{"ş":"a\\r\\n\\r\\nb"}');
  await g.write(t.access, f.id, '{}'); assert.equal(files.size, 1);
  await g.erase(t.access, f.id); assert.equal(await g.find(t.access), null);
});
test('giris: yanlis durum degeriyle gelen istek kabul edilmez, vazgecme ve gecikme anlasilir', async () => {
  const codes = [], a = google({ visit: async (back, q, visit) => { codes.push(await visit(`${back}/?code=KOTU&state=yanlis`), await visit(`${back}/favicon.ico`)); await visit(`${back}/?error=access_denied&state=${q.get('state')}`); } });
  await assert.rejects(a.g.login([G.DRIVE]), (e) => e.code === 'vazgecti'); assert.deepEqual(codes, [404, 404]);
  await assert.rejects(google({ wait: 60, visit: () => {} }).g.login([G.DRIVE]), (e) => e.code === 'gecikti');
  const b = google({ visit: () => {} }), p = b.g.login([G.DRIVE]); setTimeout(() => b.g.cancel(), 40); await assert.rejects(p, (e) => e.code === 'vazgecti');
});
test('giris sona erince, Drive dolunca ve kanal yokken ne oldugu bilinir', async () => {
  await assert.rejects(google({ bitti: true }).g.refresh('R'), (e) => e.code === 'bitti');
  await assert.rejects(google({ dolu: true }).g.write('A1', '', '{}'), (e) => e.code === 'dolu');
  assert.equal(await google().g.channel('A1'), null);
  await assert.rejects(google().g.find('eski'), (e) => e.code === 'yetki');
  await assert.rejects(G.sender({})('GET', 'https://baska.site/x', {}), (e) => e.code === 'google');
});
test('paket: baska bilgisayarda klasor yolu yenilenir, bilgisayara ozel ayar gitmez', () => {
  const A = { YEREL: 'C:\\Users\\Ali\\AppData\\Local', EV: 'C:\\Users\\Ali' }, B = { YEREL: 'D:\\K\\Veli\\Local', EV: 'D:\\K\\Veli' };
  const ayar = { coliez_channel_info: JSON.stringify({ resim: A.YEREL + '\\ColiezAutoCut\\kanal\\avatar.jpg' }), coliezautocut: JSON.stringify({ a: 'C:/Users/Ali/x', b: 'C:\\Users\\Alican\\y' }), coliez_meta_tpl: 'C:\\Users\\Ali', coliez_power: 'tam', baska: 'x' };
  const text = P.build(ayar, { k1: { coliez_channel: '@iki', coliezautocut_exportdir: 'E:\\' }, '../kotu': { coliez_a: '1' } }, A);
  assert.ok(!/Users\\+Ali\\/.test(text) && !/coliez_power|exportdir|kotu/.test(text));
  const d = P.open(text, B);
  assert.equal(JSON.parse(d.ayar.coliez_channel_info).resim, B.YEREL + '\\ColiezAutoCut\\kanal\\avatar.jpg');
  assert.deepEqual(JSON.parse(d.ayar.coliezautocut), { a: 'D:/K/Veli/x', b: 'C:\\Users\\Alican\\y' });
  assert.equal(d.ayar.coliez_meta_tpl, B.EV); assert.deepEqual(d.profil, { k1: { coliez_channel: '@iki' } }); assert.equal(d.ayar.baska, undefined);
  assert.deepEqual(P.open(P.build({ coliez_a: '$& %1' }, {}, A), A).ayar, { coliez_a: '$& %1' });
  for (const kotu of ['', '{', '[]', '{"surum":1}', '{"surum":1,"ayar":{}}']) assert.equal(P.open(kotu, B), null, kotu);
  assert.deepEqual(P.open('{"surum":2,"ayar":{}}', B), { yeni: true });
});
test('esleme karari: iki tarafta da degisiklik varsa kisiye sorulur, hicbir ayar sessizce ezilmez', () => {
  const k = (file, seen, late) => ({ file, seen, late: !!late }), D = (copies, o) => P.decide(Object.assign({ copies, now: '1', sent: '1' }, o));
  assert.equal(D([k('x', 'x')]), 'ayni'); assert.equal(D([k('x', 'x')], { now: '2' }), 'yukle'); assert.equal(D([k('y', 'x')]), 'al'); assert.equal(D([k('y', 'x')], { now: '2' }), 'sor');
  assert.equal(D([k('', '')]), 'yukle'); assert.equal(D([k('', 'x')]), 'silindi'); assert.equal(D([k('x', '')], { first: true, isFresh: true }), 'al'); assert.equal(D([k('x', '')], { first: true }), 'sor');
  assert.equal(D([k('x', 'x'), k('', '')]), 'yukle', 'yeni ek hesaba da yazilir'); assert.equal(D([k('x', 'x'), k('x', 'x', true)]), 'yukle');
  assert.equal(D([k('x', 'x'), k('y', 'x')]), 'al', 'oteki bilgisayar ek hesaba yazmis'); assert.equal(D([k('x', 'x'), k('eski', '')]), 'sor'); assert.equal(D([k('y', 'x'), k('z', 'x')]), 'sor');
  assert.equal(P.core({ coliez_a: '1', coliez_figur_gun: 'x', coliez_sure: '{}' }, {}), P.core({ coliez_a: '1', coliez_figur_gun: 'y' }, {}));
  assert.notEqual(P.core({ coliez_a: '1' }, {}), P.core({ coliez_a: '2' }, {}));
});
const depo = (o) => { const m = new Map(Object.entries(o || {})); return { get length() { return m.size; }, key: (i) => [...m.keys()][i], getItem: (k) => (m.has(k) ? m.get(k) : null), setItem(k, v) { if (this.dolu && k === this.dolu) throw new Error('dolu'); m.set(k, String(v)); }, removeItem: (k) => m.delete(k) }; };
function yer(d) { const k = fs.mkdtempSync(path.join(os.tmpdir(), 'hesap ş ')), a = path.join(k, 'ayar'); fs.mkdirSync(a); fs.writeFileSync(path.join(a, 'google.gelen.json'), JSON.stringify(d)); return [k, a]; }
test('gelen ayarlar panel acilirken yerine konur; bilgisayara ozel olan ve eski ayar kaybolmaz', () => {
  const [k, a] = yer({ ayar: { coliez_x: 'yeni' }, profil: { k2: { coliez_channel: '@iki' } }, kalan: ['coliez_power'] }), store = path.join(k, 'kanal', 'profiller');
  fs.mkdirSync(store, { recursive: true }); fs.writeFileSync(path.join(store, 'k9.json'), '{"ayar":{}}');
  const ls = depo({ coliez_x: 'eski', coliez_y: 'eski', coliez_power: 'tam' }), m = Y.make(ls, fs, path, a);
  assert.equal(m.arrive(), 1);
  assert.deepEqual([ls.getItem('coliez_x'), ls.getItem('coliez_y'), ls.getItem('coliez_power')], ['yeni', null, 'tam']);
  assert.equal(JSON.parse(fs.readFileSync(path.join(a, 'ayarlar.eski.json'), 'utf8')).ayar.coliez_y, 'eski');
  assert.deepEqual(fs.readdirSync(store).sort(), ['k2.json', 'k9.json.eski']);
  assert.equal(m.arrive(), 0, 'ikinci acilista yeniden uygulanmaz');
});
test('iki Premiere ayni anda acikken: birinin yazdigini oburu ezmez, ikisinin degisikligi birlesir', () => {
  const a = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'iki ş ')), 'ayar'), l1 = depo({ coliez_s: 'ilk', coliez_t: 'ilk' }), l2 = depo(), m1 = Y.make(l1, fs, path, a), m2 = Y.make(l2, fs, path, a), oku = () => JSON.parse(fs.readFileSync(path.join(a, 'ayarlar.json'), 'utf8')).ayar;
  m1.restore(); m1.save(); m2.restore(); m2.save(); m1.restore();
  l1.setItem('coliez_s', 'yeni sohbet'); m1.save(); l2.setItem('coliez_sure', '60'); m2.save();
  assert.equal(oku().coliez_s, 'yeni sohbet', 'bos duran pencere ezmez');
  l2.setItem('coliez_t', 'ikinci'); m2.save(); assert.deepEqual([oku().coliez_s, oku().coliez_t], ['yeni sohbet', 'ikinci']);
  l1.setItem('coliez_s', 'daha yeni'); m1.save(); assert.deepEqual([oku().coliez_s, oku().coliez_t], ['daha yeni', 'ikinci']);
  assert.ok(Y.make(l1, fs, path, a).restore()); assert.equal(l1.getItem('coliez_t'), 'ikinci');
});
test('gelen ayarlar yarida kalirsa eskiler geri konur', () => {
  const [, a] = yer({ ayar: { coliez_x: 'yeni', coliez_z: 'cok buyuk' }, profil: {}, kalan: [] }), ls = depo({ coliez_x: 'eski' }); ls.dolu = 'coliez_z';
  assert.throws(() => Y.make(ls, fs, path, a).arrive()); assert.equal(ls.getItem('coliez_x'), 'eski');
});
test('kapi: yalnizca giris acikken ve zorunluyken kapanir; giris yapan bir daha takilmaz', () => {
  const C = (x) => H.config(JSON.stringify(x), G.ID);
  assert.equal(C({ surum: 1, kimlik: 'kotu', zorunlu: true }), null); assert.equal(H.config('{', G.ID), null);
  assert.equal(H.locked(C({ surum: 1, kimlik: '', zorunlu: true }), {}), false, 'Google girisi yokken kimse disarida kalmaz');
  assert.equal(H.locked(C({ surum: 1, kimlik: KIMLIK, zorunlu: false }), {}), false);
  assert.equal(H.locked(C({ surum: 1, kimlik: KIMLIK, zorunlu: true }), {}), true); assert.equal(H.locked(C({ surum: 1, kimlik: KIMLIK, zorunlu: true }), { giris: true, jeton: '' }), false);
  assert.ok(H.config(fs.readFileSync(path.join(__dirname, '..', 'google-giris.json'), 'utf8'), G.ID));
});
