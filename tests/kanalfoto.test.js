'use strict';
// YouTube'da kanal fotografi degisince: panel acilinca / yenilenince her yerde yenisi gorunur, abone paneli de yenisiyle cizilir
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm');
const { panel } = require('./flow-kit.test.js');
const DAY_OLD = Date.now() - 60000;   // bilgi bir dakikalik bile olsa acilista yeniden bakilir
function world(o = {}) {
  const w = { calls: [], pic: 'YENI', down: false };
  w.py = (name, args, val) => {
    if (!/^channel_/.test(name)) return null;
    const out = val(args, '--out'), ch = val(args, '--channel');
    w.calls.push(name + ' ' + ch);
    if (w.down) return { asama: 'hata', mesaj: 'internet yok' };
    if (name !== 'channel_info.py') return { asama: 'tamam' };
    const f = path.join(out, 'avatar.jpg'), had = fs.existsSync(f) && fs.readFileSync(f, 'utf8');
    fs.mkdirSync(out, { recursive: true });
    if (had !== w.pic + ch) { fs.writeFileSync(f, w.pic + ch); fs.utimesSync(f, 2000 + w.calls.length, 2000 + w.calls.length); }
    return { asama: 'tamam', id: 'UC' + ch, ad: ch.slice(1).toUpperCase(), kulp: ch, abone: 7, resim: f, son: 'son' };
  };
  return w;
}
async function open(t, w, sub) {
  const k = await panel(t, { py: w.py, channel: 'Bir', dur: 20 }), dir = k.win.ACSTUDIO.channelDir, f = path.join(dir, 'avatar.jpg');
  fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(f, 'ESKI'); fs.utimesSync(f, 1000, 1000);
  k.store.set('coliez_channel_info', JSON.stringify({ id: 'UC@bir', ad: 'BIR', kulp: '@bir', resim: f, t: DAY_OLD }));
  new vm.Script(fs.readFileSync(path.join(__dirname, '..', 'js', 'chstats.js'), 'utf8')).runInContext(k.win);   // kit yalnizca is akisini yukler
  k.$('s_name').value = 'BIR'; k.$('s_avatar').value = sub || f;
  return Object.assign(k, { f, info: () => JSON.parse(k.store.get('coliez_channel_info')) });
}
test('acilista bilgi yeni olsa da kanal, istatistik ve oteki kanallar yeniden okunur', async (t) => {
  const w = world(), k = await open(t, w), C = k.win.ACCHANNELS, id = C.add({ id: 'UC@iki', ad: 'Eski ad', kulp: '@iki', resim: '' }, '@iki');
  await k.win.ACSTUDIO.scan();
  assert.deepEqual(w.calls, ['channel_info.py @bir', 'channel_stats.py @bir', 'channel_info.py @iki']);
  assert.equal(fs.readFileSync(k.f, 'utf8'), 'YENI@bir');
  assert.match(k.$('ch2_card').querySelector('img').src, /avatar\.jpg\?2001000$/, 'kart eski resmi hafizadan gostermez');
  await new Promise((r) => setTimeout(r, 60));   // kayit yazilari toplu basilir
  assert.match(k.log(), /yeni fotoğrafı alındı/);
  const two = C.list().find((x) => x.id === id).info;
  assert.equal(two.ad, 'IKI'); assert.equal(fs.readFileSync(two.resim, 'utf8'), 'YENI@iki'); assert.equal(C.active(), 'ana');
});
test('panel acilinca tarama kendiliginden baslar', async (t) => {
  const w = world(), k = await open(t, w);
  for (let i = 0; i < 60 && w.calls.length < 2; i++) await new Promise((r) => setTimeout(r, 50));
  assert.deepEqual(w.calls.slice(0, 2), ['channel_info.py @bir', 'channel_stats.py @bir']); assert.ok(k.info().t > DAY_OLD);
});
test('abone paneli yeni fotografla yeniden cizilir, resim degismezse hazir panel kullanilir', async (t) => {
  const w = world(), k = await open(t, w), st = k.win.ACSTUDIO, panels = () => k.runs.filter((r) => r.kind === 'panel').length;
  const now = st.scan(), a = await st.makePanel(['like']); await now;   // tarama surerken istenen panel yeni resmi bekler
  assert.equal(fs.readFileSync(k.f, 'utf8'), 'YENI@bir');
  assert.equal((await st.makePanel(['like'])).path, a.path); await st.scan(); assert.equal((await st.makePanel(['like'])).path, a.path); assert.equal(panels(), 1);
  w.pic = 'DAHA YENI'; await st.scan();
  assert.notEqual((await st.makePanel(['like'])).path, a.path); assert.equal(panels(), 2);
});
test('elle secilen resim ve ad durur; internet yoksa eski bilgi kalir, hata yazilmaz', async (t) => {
  const w = world(), mine = path.join(__dirname, '..', 'index.html'), k = await open(t, w, mine);
  k.$('s_name').value = 'Benim adım';
  await k.win.ACSTUDIO.scan();
  assert.equal(k.$('s_avatar').value, mine); assert.equal(k.$('s_name').value, 'Benim adım');
  w.down = true; const was = k.store.get('coliez_channel_info');
  await k.win.ACSTUDIO.scan();
  assert.equal(k.store.get('coliez_channel_info'), was);
});
test('tarama surerken kanal degistirilebilir', async (t) => {
  const w = world(), k = await open(t, w), p = k.win.ACSTUDIO.scan();
  await new Promise((r) => setImmediate(r));
  assert.equal(k.win.ACSTUDIO.isRunning(), false); await p;
});
