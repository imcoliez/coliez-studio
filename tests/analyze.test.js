'use strict';
// Analiz adimi: Durdur ve bozuk onbellek (gercek panel kodu sahte Premiere'de calisir, flow-kit.test.js).
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const { panel } = require('./flow-kit.test.js');
const once = (act) => { let done = false; return (...a) => { if (!done) { done = true; act(...a); } }; };
const PLAIN = { cens: false, subs: false };

const probing = (r) => r.kind === 'ffmpeg' && r.args.length < 6 && r.args.includes('-hide_banner');
const photos = (k) => k.W.seqs.map((q) => k.W.photo(q));

test('Durdur during an analysis that needs no listening (already measured): nothing is cut', async (t) => {
  for (const method of ['qe', 'fast']) {
    const k = await panel(t, { set: Object.assign({ method }, PLAIN) });
    await k.$('analyze').onclick();   // olcum bellekte
    const press = once(() => k.$('stop').onclick());
    k.W.onCall = (c) => { if (/^getClipsPage/.test(c)) press(); };
    const before = photos(k);
    await k.$('oneclick').onclick();
    k.W.onCall = null;
    assert.deepStrictEqual(photos(k), before, method);
    assert.strictEqual(k.$('apply').disabled, true, 'plan kalmaz');
    await k.$('oneclick').onclick();   // sonraki basis normal calisir
    assert.notDeepStrictEqual(photos(k), before, k.log().slice(-900));
  }
});

test('Durdur while a file is being examined: the next run still finds its audio', async (t) => {
  let armed = false;
  const k = await panel(t, { set: PLAIN, onSpawn: (r, kit) => { if (armed && probing(r)) { armed = false; kit.$('stop').onclick(); } } });
  armed = true;
  await k.win.ACF.preflight();
  assert.strictEqual(armed, false);
  k.win.ACF.resetCancel();
  const pf = await k.win.ACF.preflight();
  assert.strictEqual(pf.ok, true, pf.msg);
});

test('a cut-off analysis cache file is not used as the whole recording', async (t) => {
  const k = await panel(t, { set: PLAIN });
  await k.$('analyze').onclick();
  const found = k.$('c_cuts').textContent;
  const dir = path.join(k.dir, 'Documents', 'Coliez Studio', 'cache'), files = fs.readdirSync(dir).filter((n) => n.endsWith('.acf'));
  assert.strictEqual(files.length, 1, dir);
  const f = path.join(dir, files[0]), len = fs.statSync(f).size, head = fs.readFileSync(f).readUInt32LE(0) + 4;
  fs.truncateSync(f, head + Math.floor((len - head) / 8) * 4);   // yarisi (4'un kati: okuma hata vermez)
  const fresh = await panel(t, { set: PLAIN });   // yeni acilan panel: bellekte olcum yok
  const to = path.join(fresh.dir, 'Documents', 'Coliez Studio', 'cache');
  fs.mkdirSync(to, { recursive: true });
  const st = fs.statSync(k.mains[0]);
  fs.utimesSync(fresh.mains[0], st.atime, st.mtime);
  const crypto = require('crypto'), m = fresh.mains[0], ms = fs.statSync(m);
  const name = crypto.createHash('sha1').update(`${m}|${ms.size}|${Math.round(ms.mtimeMs)}|1|v4`).digest('hex') + '.acf';
  fs.copyFileSync(f, path.join(to, name));
  await fresh.$('analyze').onclick();
  assert.strictEqual(fresh.$('c_cuts').textContent, found, fresh.log().slice(-600));
});
test('the recording was saved again and another tool read it: moving a slider asks for a new analysis instead of failing', async (t) => {
  const k = await panel(t, { set: PLAIN });
  await k.$('analyze').onclick();
  const later = new Date(Date.now() + 60000);
  fs.utimesSync(k.mains[0], later, later);
  await k.win.ACF.preflight();       // baska bir arac klipleri okur: eski olcum silinir
  k.$('mind').dispatchEvent(new k.win.Event('input'));
  await new Promise((r) => setTimeout(r, 400));   // eskiden burada cokuyordu
  assert.strictEqual(k.$('apply').disabled, true, 'eski olcumle kesilmez');
  await k.$('analyze').onclick();
  assert.strictEqual(k.$('apply').disabled, false, k.log().slice(-600));
});
test('a transcript that is used again counts as fresh for the cleanup, like the sound measurement', () => {
  const src = fs.readFileSync(path.join(__dirname, '../js/main.js'), 'utf8'), at = src.indexOf('Transkript önbellekten yüklendi');
  assert.match(src.slice(at - 200, at + 300), /utimesSync\(cf/);
});
test('chapters that cannot be saved say why', () => {
  const src = fs.readFileSync(path.join(__dirname, '../js/tools.js'), 'utf8'), at = src.indexOf("$('ch_save').onclick");
  assert.match(src.slice(at, at + 500), /catch \(e\) \{ log\('⚠ ' \+ e\.message\)/);
});
