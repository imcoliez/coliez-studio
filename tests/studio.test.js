const test = require('node:test');
const assert = require('node:assert');
const C = require('../js/studio-core.js');

test('progress ignores JSON values that are not event objects', () => {
  const r = C.parseProgress('', 'PROGRESS null\nPROGRESS 42\nPROGRESS []\nPROGRESS {}\nPROGRESS {"asama":"tamam"}\n');
  assert.deepStrictEqual(r.events, [{ asama: 'tamam' }]);
  assert.strictEqual(C.describe(null), null);
});

test('withPcInfo updates existing rows and inserts missing ones once', () => {
  const info = { gpu: 'New GPU', cpu: 'New CPU', ram: '32 GB $1' };
  const out = C.withPcInfo('SİSTEM BİLGİLERİM\n---\nEKRAN KARTI: Old GPU\n---\nETİKETLER\n{ETIKETLER}', info);
  assert.match(out, /EKRAN KARTI: New GPU/);
  assert.match(out, /İŞLEMCİ: New CPU/);
  assert.match(out, /RAM: 32 GB \$1/);
  assert.ok(out.indexOf('RAM:') < out.indexOf('ETİKETLER'));
  assert.strictEqual(C.withPcInfo(out, info), out);
});

test('Short panels stay between the title and end text even for early calls', () => {
  const plan = require('../js/subpanel.js').plan;
  const words = [{ text: 'subscribe', s: 0, e: 0.3 }];
  const spot = C.shortPanelSpot(words, { dur: 30, after: 3, before: 27.5, plan });
  assert.ok(spot.at >= 3.3);
  assert.ok(spot.at + spot.dur <= 27.2);
  assert.strictEqual(C.shortPanelSpot([], { dur: 4, after: 3, before: 1.5, plan }), null);
});

test('parseProgress handles split chunks and noise', () => {
  let r = C.parseProgress('', 'log satiri\nPROGRESS {"asama":"okunuyor","satir":0,"toplam":2}\nPROGRESS {"asa');
  assert.deepStrictEqual(r.events, [{ asama: 'okunuyor', satir: 0, toplam: 2 }]);
  r = C.parseProgress(r.rest, 'ma":"tamam"}\r\n');
  assert.deepStrictEqual(r.events, [{ asama: 'tamam' }]);
  assert.strictEqual(r.rest, '');
  assert.deepStrictEqual(C.parseProgress('', 'PROGRESS {bozuk\n').events, []);
});

const said = (line, s0) => line.split(' ').map((text, i) => ({ text, s: (s0 || 0) + i * 0.4, e: (s0 || 0) + i * 0.4 + 0.3 }));

test('findCalls hears the calls people really say, with the right kind', () => {
  const cases = { 'O yüzden abone olup like atın': 'like sub', 'Öyle işte yani abone olun.': 'sub', 'Kanala abone olmayı ve videoyu beğenmeyi unutmayın': 'like sub',
    'videoyu beğenin': 'like', 'like atmayı unutmayın': 'like', "videoyu like'layın": 'like', 'sizce kim kazanır yorumlara yazın': 'comment', 'O yüzden yorumlarda belirtin': 'comment',
    'yazın yorumlara': 'comment', 'beğenin abone olun yorum atın': 'comment like sub', 'abone olum lütfen': 'sub', 'beyenip abone olursanız sevinirim': 'like sub',
    'bildirimleri açmayı unutmayın': 'sub', 'düşüncelerinizi yorum olarak yazın': 'comment', 'kanalıma abone olabilirsiniz': 'sub', 'aşağıya yazın bakalım': 'comment',
    'hit the like button': 'like', 'leave a comment below': 'comment', 'please subscribe': 'sub' };
  for (const t of Object.keys(cases)) assert.strictEqual(Array.from(new Set(C.findCalls(said(t)).map((c) => c.kind))).sort().join(' '), cases[t], t);
  assert.deepStrictEqual(C.findCalls(said('Tamam abone olun', 10)), [{ s: 10.4, kind: 'sub' }]);
});

test('findCalls ignores talk that is not a call', () => {
  for (const t of ['bin abone olduk çok şükür', 'abone sayısı arttı', 'kanaldaki yorumları gidene kadar okudum', 'ben bunu beğendim abi',
    'videoyu çekiyorum artık', 'adama ok atın', 'bir yorum yazmış adam', 'abone olan herkese teşekkürler', 'bu silahı beğenen var mı', 'kapıyı açın',
    'köyü yağmala at bas', 'I like the way', '']) assert.deepStrictEqual(C.findCalls(said(t)), [], t);
  assert.deepStrictEqual(C.findCalls(null), []);
});

test('groupCalls + panelSpots: one panel per moment, each button clicked when it is said', () => {
  const plan = require('../js/subpanel.js').plan;
  const g = C.groupCalls([{ s: 50, kind: 'sub' }, { s: 53, kind: 'like' }, { s: 54, kind: 'sub' }, { s: 90, kind: 'comment' }]);
  assert.deepStrictEqual(g.map((x) => x.items.map((i) => i.kind)), [['sub', 'like', 'sub'], ['comment']]);
  const r = C.panelSpots(g, { taken: [], end: 600, plan });
  assert.strictEqual(r.length, 2);
  assert.ok(Math.abs(r[0].at + r[0].clicks[1].at - 53.35) < 0.1);
  assert.deepStrictEqual(C.panelSpots(g, { taken: [48, 88], end: 600, plan }), []);
  const last = C.panelSpots([{ s: 599, items: [{ s: 599, kind: 'like' }] }], { taken: [], end: 600, plan })[0];
  assert.ok(last.at + last.dur <= 600.001);
  assert.deepStrictEqual(C.panelSpots(g, { taken: [], end: 1, plan }), []);
});

test('subpanel: slides in, clicks only what was asked, leaves; sound is a valid wav', () => {
  const P = require('../js/subpanel.js'), p = P.plan(['comment']);
  assert.deepStrictEqual(p.clicks.map((c) => c.kind), ['comment']);
  assert.strictEqual(P.plan().clicks.length, 3);
  assert.ok(P.slide(0, p) === 0 && P.slide(1, p) === 1 && P.slide(p.dur, p) === 0);
  const pos = { comment: { x: 500, y: 80 } };
  assert.deepStrictEqual(P.cursorAt(p.clicks[0].at + 0.1, p, pos), pos.comment);
  const w = P.soundWav(p, 48000);
  assert.strictEqual(w.length, 44 + Math.round(p.dur * 48000) * 2);
  assert.strictEqual(w.toString('latin1', 0, 4), 'RIFF');
});

test('describe maps events to user text', () => {
  assert.strictEqual(C.describe({ asama: 'olaylar', sira: 2, toplam: 6 }).text, 'Videodaki olaylar çıkarılıyor (2/6)');
  assert.ok(C.describe({ asama: 'hata', mesaj: 'x' }).error);
  assert.strictEqual(C.describe({ asama: 'bilinmeyen' }), null);
});

test('normalizeChannel accepts handles and youtube links only', () => {
  assert.strictEqual(C.normalizeChannel('imcoliez'), '@imcoliez');
  assert.strictEqual(C.normalizeChannel('@imcoliez'), '@imcoliez');
  assert.strictEqual(C.normalizeChannel('https://www.youtube.com/@imcoliez'), 'https://www.youtube.com/@imcoliez');
  assert.strictEqual(C.normalizeChannel('https://example.com/x'), '');
  assert.strictEqual(C.normalizeChannel('https://youtube.com.evil.site/@x'), '');
  assert.strictEqual(C.normalizeChannel('https://evil.site/?q=youtube.com'), '');
  assert.strictEqual(C.normalizeChannel('http://www.youtube.com/@x'), '');
  assert.strictEqual(C.normalizeChannel('https://user@www.youtube.com/@x'), '');
  assert.strictEqual(C.normalizeChannel('javascript:alert(1)//youtube.com'), '');
  assert.strictEqual(C.normalizeChannel('https://WWW.YouTube.com/channel/UCabc?x=1#frag'), 'https://www.youtube.com/channel/UCabc?x=1');
  assert.strictEqual(C.normalizeChannel('https://youtu.be/dQw4w9WgXcQ'), 'https://youtu.be/dQw4w9WgXcQ');
  assert.strictEqual(C.normalizeChannel('a b'), '');
  assert.strictEqual(C.normalizeChannel('@çağrıİş'), '@çağrıİş');
  assert.strictEqual(C.normalizeChannel('çağrı/../x'), '');
});

test('panel kaydi: CEP gibi module tanimliyken de global ACSTUDIOCORE yazilir', () => {
  // CEP panelinde Node acik oldugu icin module de vardir; yalnizca module.exports'a yazmak paneli bozuyordu
  assert.ok(globalThis.ACSTUDIOCORE && typeof globalThis.ACSTUDIOCORE.parseProgress === 'function');
});

test('errorText: tqdm ilerleme cubuklari ve PROGRESS satirlari hata metnine girmez', () => {
  const tail = '\r  0%|          | 0/226 [00:00<?, ?it/s]\r  1%|  | 2/226 [00:04<08:21,  2.24s/it]\nPROGRESS {"asama":"aday"}\n';
  assert.strictEqual(C.errorText(tail, 1), 'İşlem yarıda kesildi (kod 1).');
  assert.strictEqual(C.errorText(tail + 'RuntimeError: HIP out of memory\n', 1), 'RuntimeError: HIP out of memory');
});

test('creatorName: kanal adindan hikayedeki isim, kulp/link isim sayilmaz', () => {
  assert.strictEqual(C.creatorName('Ben Coliez!'), 'Coliez');
  assert.strictEqual(C.creatorName('  ben  Coliez ! '), 'Coliez');
  assert.strictEqual(C.creatorName('Ahmet Oyunda'), 'Ahmet Oyunda');
  assert.strictEqual(C.creatorName('@imcoliez'), '');
  assert.strictEqual(C.creatorName('https://www.youtube.com/@x'), '');
  assert.strictEqual(C.creatorName(null), '');
});

test('creatorName: emoji, tirnak, ayrac temizlenir; Python creator_name ile ayni', () => {
  assert.strictEqual(C.creatorName('Coliez \u{1F3AE}\u{1F525}'), 'Coliez');
  assert.strictEqual(C.creatorName('"Coliez" (Oyun)'), 'Coliez Oyun');
  assert.strictEqual(C.creatorName('[TR] Coliez {resmi}'), 'TR Coliez resmi');
  assert.strictEqual(C.creatorName('Coliez | Oyun Kanalı'), 'Coliez');
  assert.strictEqual(C.creatorName('Ben Coliez! \u{1F3AE} "resmi"'), 'Coliez');
  assert.strictEqual(C.creatorName('Ben 10 Oyunda'), 'Ben 10 Oyunda');
  assert.strictEqual(C.creatorName('Ben Ben Coliez'), 'Coliez');
  assert.strictEqual(C.creatorName('Ben !'), '');
  assert.strictEqual(C.creatorName('kanal www.site.com'), '');
  assert.strictEqual(C.creatorName('Çok Uzun Bir Kanal Adı Burada Devam Ediyor'), 'Çok Uzun Bir Kanal Adı');
  assert.strictEqual(C.creatorName('A'.repeat(40)).length, 24);
});

test('isModelMissing: Hugging Face internetsiz/onbellekte yok hatalari taninir', () => {
  assert.ok(C.isModelMissing('huggingface_hub.errors.LocalEntryNotFoundError: Cannot find an appropriate cached snapshot folder'));
  assert.ok(C.isModelMissing("We couldn't connect to 'https://huggingface.co' to load this file"));
  assert.ok(!C.isModelMissing('RuntimeError: HIP out of memory'));
});

test('withPcInfo inserts the block before tags and updates existing lines', () => {
  const info = { gpu: 'AMD Radeon RX 7600', board: 'MSI A520M', cpu: 'Ryzen 5', ram: '32 GB $1' };
  const out = C.withPcInfo('{ACIKLAMA}\n---\nETİKETLER\n---\n{ETIKETLER}', info).split('\n');
  assert.ok(out.indexOf('SİSTEM BİLGİLERİM') > 0 && out.indexOf('RAM: 32 GB $1') < out.indexOf('ETİKETLER'));
  const twice = C.withPcInfo(out.join('\n'), { ...info, gpu: 'RTX 4060' });
  assert.equal(twice.match(/EKRAN KARTI/g).length, 1);
  assert.ok(twice.includes('EKRAN KARTI: RTX 4060'));
  assert.equal(C.withPcInfo('x', null), 'x');
  assert.ok(C.withPcInfo('Merhaba', info).endsWith('RAM: 32 GB $1'));
});

test('shortPanelSpot: no Short from 8 to 59 seconds is left without a panel, and the closing text stays clear', () => {
  const plan = require('../js/subpanel.js').plan;
  for (const dur of [8, 10, 12, 15, 25, 40, 59]) for (const after of [0, 3, 5]) for (const end of [0.4, 2, 2.5, 3, 4]) {
    const name = `${dur} ${after} ${end}`, s = C.shortPanelSpot([], { dur, after, before: dur - end, plan });
    if (dur - end < 1.7) { assert.strictEqual(s, null, name); continue; }
    assert.ok(s && s.at >= 0 && s.at + s.dur <= dur - end + 0.001, name);
    assert.deepStrictEqual(plan(s.clicks).dur, s.dur, name);
  }
});

test('shortPanelSpot: every Short gets a panel, at the call if there is one, never over the end text', () => {
  const plan = require('../js/subpanel.js').plan, o = (dur) => ({ dur, after: 3, before: dur - 2.5, plan });
  const none = C.shortPanelSpot([], o(30));
  assert.strictEqual(none.at, 12);
  assert.deepStrictEqual(none.clicks.map((c) => c.kind), ['like', 'sub', 'comment']);
  const w = ['kanala', 'abone', 'olun'].map((text, i) => ({ s: 20 + i * 0.4, e: 20.3 + i * 0.4, text }));
  const said = C.shortPanelSpot(w, o(30));
  assert.ok(Math.abs(said.at - 19.95) < 0.5);
  assert.deepStrictEqual(said.clicks.map((c) => c.kind), ['sub']);
  // 8 sn: baslik ile bitis yazisi arasina kisa panel; 6 sn: baslik (ustte) surerken, yine bitis yazisindan once
  const eight = C.shortPanelSpot([], o(8));
  assert.ok(eight.at >= 3 && eight.at + eight.dur <= 5.5);
  const six = C.shortPanelSpot([], o(6));
  assert.ok(six.at >= 0 && six.at + six.dur <= 3.5);
  for (const d of [15, 90]) { const s = C.shortPanelSpot([], o(d)); assert.ok(s.at >= 3.3 && s.at + s.dur <= d - 2.5, String(d)); }
  assert.strictEqual(C.shortPanelSpot([], o(4)), null);
});

// studio.js panelin kendisinde calisir: sahte panel, sahte surecler (hicbir program acilmaz)
function fakePanel() {
  const vm = require('vm'), fs = require('fs'), path = require('path'), EventEmitter = require('events');
  const spawned = [];
  const spawn = (exe, args) => {
    const p = new EventEmitter();
    p.pid = 100 + spawned.length; p.args = args; p.stdout = new EventEmitter(); p.stderr = new EventEmitter(); p.stdin = Object.assign(new EventEmitter(), { write() {} });
    spawned.push(p);
    return p;
  };
  const el = () => ({ style: {}, value: '', addEventListener() {}, classList: { add() {}, remove() {} } });
  const els = {};
  const window = { ACSTUDIOCORE: C, ACWARM: require('../js/warm.js'), addEventListener() {},
    ACF: { $: (id) => els[id] || (els[id] = el()), T: (s) => s, log() {}, isBusy: () => false, isCancelled: () => false, extDir: () => 'X', outDir: () => 'X', setProgress() {} } };
  const os = require('os');
  const fakes = { child_process: { spawn }, fs: Object.assign({}, fs, { existsSync: () => true, readFileSync: () => 'C:\\x.exe', writeFileSync() {}, unlinkSync() {} }), os: Object.assign({}, os, { totalmem: () => 32e9 }) };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'js', 'studio.js'), 'utf8'), { window, document: { getElementById: el }, localStorage: { getItem: () => null, setItem() {} },
    require: (n) => fakes[n] || require(n), process, console, setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, Promise, Date, JSON, Math, Object, Set, Error, Array, String });
  const script = (p) => p.args.map((a) => path.basename(String(a))).find((a) => /\.py$/.test(a));
  const killed = () => spawned.filter((p) => /taskkill/.test(String(p.args[0])) || p.args[0] === '/PID').map((p) => +p.args[1]);
  return { st: window.ACSTUDIO, spawned, script, killed, tick: () => new Promise((r) => setImmediate(r)) };
}

test('Stop kills every running job, not only the one started last on the shared slot', async () => {
  const f = fakePanel();
  f.st.run('py', ['exam.py'], null, null).catch(() => {});
  await f.tick(); await f.tick();
  f.st.run('py', ['channel_info.py'], null, null).catch(() => {});   // gunluk kanal yenilemesi deneme surerken gelir
  await f.tick(); await f.tick();
  const jobs = f.spawned.filter((p) => f.script(p));
  assert.deepStrictEqual(jobs.map(f.script), ['exam.py', 'channel_info.py']);
  assert.strictEqual(f.st.isRunning(), true);
  f.st.stop();
  assert.deepStrictEqual(f.killed().sort(), jobs.map((p) => p.pid).sort());
});

test('a voice call does not open a second model while every feature is being tried or repaired', async () => {
  const f = fakePanel();
  f.st.run('py', ['exam.py'], null, null).catch(() => {});
  await f.tick(); await f.tick();
  assert.strictEqual(await f.st.phone(0), false);
  assert.strictEqual(f.spawned.filter((p) => f.script(p) === 'llm.py').length, 0);
  const g = fakePanel();
  let done;
  g.st.alone(() => new Promise((r) => { done = r; }));
  await g.tick(); await g.tick(); await g.tick();
  assert.strictEqual(await g.st.phone(0), false);
  assert.strictEqual(g.spawned.length, 0);
  done();
});
