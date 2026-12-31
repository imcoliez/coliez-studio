// Sohbet ekrani ve is sirasi (js/bot.js, js/studio.js): sahte panelde calistirilir
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..', 'js'), tick = (ms) => new Promise((r) => setTimeout(r, ms || 40));   // yogun bilgisayarda 5 ms yetmiyor

class El {
  constructor(tag) { this.tagName = tag; this.kids = []; this.style = {}; this.dataset = {}; this.value = ''; this.own = ''; const c = new Set(); this.classList = { add: (...x) => x.forEach((y) => c.add(y)), remove: (...x) => x.forEach((y) => c.delete(y)), contains: (x) => c.has(x), toggle: (x, on) => { if (on === undefined ? !c.has(x) : on) c.add(x); else c.delete(x); } }; }
  set textContent(t) { this.kids.forEach((k) => { k.parent = null; }); this.kids = []; this.own = String(t); }
  get textContent() { return this.own + this.kids.map((k) => k.textContent).join(''); }
  get innerText() { return this.textContent; }
  appendChild(k) { k.parent = this; this.kids.push(k); return k; }
  append(...ks) { ks.forEach((k) => this.appendChild(k)); }
  remove() { if (this.parent) this.parent.kids = this.parent.kids.filter((k) => k !== this); this.parent = null; }
  get isConnected() { let x = this; while (x.parent) x = x.parent; return !!x.root; }
  setAttribute() {} addEventListener() {} focus() {} select() {} replaceWith() {} closest() { return null; } querySelector() { return null; } querySelectorAll() { return []; }
}
function world() {
  const ids = {}, store = {}, dir = fs.mkdtempSync(path.join(os.tmpdir(), 'coliez-test-'));
  process.on('exit', () => fs.rmSync(dir, { recursive: true, force: true }));
  const $ = (id) => ids[id] || (ids[id] = Object.assign(new El('div'), { root: true }));
  const document = { getElementById: $, createElement: (t) => new El(t), createElementNS: (n, t) => new El(t), querySelector: () => new El('x'), querySelectorAll: () => [], documentElement: new El('html') };
  const localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
  const window = { document, localStorage, addEventListener() {}, matchMedia: () => ({ matches: true }), ACF: { $, T: (s) => s, log() {}, isBusy: () => false, outDir: () => dir, extDir: () => dir, setProgress() {} } };
  const load = (f, more) => vm.runInNewContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), Object.assign({ window, document, localStorage, require, process, console, setTimeout, clearTimeout, setInterval: (f, ms) => setInterval(f, ms).unref(), clearInterval, navigator: { onLine: true }, performance, Image: class {} }, more));
  return { window, $, dir, store, load };
}
function chat() {
  const w = world(), talks = [], W = w.window;
  Object.assign(W, { ACSTYLE: require('../js/botstyle.js'), ACBOTPIC: { bind() {}, take: () => '', file: () => '', image: () => null, has: () => false }, ACBOTCORE: require('../js/bot-core.js'), ACBOTACTS: Object.assign({}, require('../js/bot-acts.js'), { collect: () => [], prepare: (j) => j.map((x) => ({ id: x.id, name: x.id, deger: '' })), runOne: () => new Promise((r) => { w.jobDone = () => r({ ok: true, text: '' }); }) }), ACQUICK: { reply: () => '', about: () => null },
    ACTYPE: { make: () => ({ stop() {}, end: (t, f) => f(), to() {} }) }, ACCLEAN: { chats: () => { w.wiped = (w.wiped || 0) + 1; } }, ACPRE: { state: () => new Promise((r) => { w.seen = () => r(null); }), answer: () => '', text: () => '' },
    ACSTUDIO: { P: { mainPy: () => 'py', script: (n) => n, llama: () => 'l', llm: () => 'm' }, channelInfo: () => null, chatting() {}, isRunning: () => true, hasModel: () => true, run: (py, a) => new Promise((res) => talks.push({ a, res })) } });
  w.load('bot.js');
  return Object.assign(w, { talks, bot: W.ACBOT, saved: () => JSON.parse(w.store.coliez_bot_sohbetler || '[]') });
}

test('cevap yazılırken bütün sohbetler silinince silinen sohbet geri gelmez, dur işareti betik kapanınca temizlenir', async () => {
  const w = chat(); w.bot.show(true); w.bot.ask('bana uzun bir hikaye anlat'); w.seen(); await tick();
  assert.equal(w.talks.length, 1); assert.equal(w.saved().length, 1);
  w.$('bot_wipe').onclick();
  assert.deepEqual(w.saved(), []); assert.equal(w.wiped, undefined);
  w.talks[0].res(null); await tick();
  assert.deepEqual(w.saved(), []); assert.equal(w.wiped, 1);
});
test("Premiere'e bakılırken gelen ikinci mesaj ikinci cevabı başlatmaz; sohbet değişirse cevap yanlış sohbete yazılmaz", async () => {
  const w = chat(); w.bot.show(true); w.bot.ask('bana uzun bir hikaye anlat'); const first = w.seen; w.bot.ask('bir de fıkra anlat'); first(); await tick();
  assert.equal(w.talks.length, 1);
  const v = chat(); v.bot.show(true); v.bot.ask('bana uzun bir hikaye anlat'); v.$('bot_new').onclick(); v.seen(); await tick();
  assert.equal(v.talks.length, 0); assert.equal(v.bot.running(), false);
});
test('durdur ve gönder ayrı düğmelerdir: boş gönder de yeni soru da cevabı kesmez, yeni soru sırasını bekler', async () => {
  const w = chat(); w.bot.show(true); w.bot.ask('bana uzun bir hikaye anlat'); w.seen(); await tick();
  w.$('bot_text').value = ''; w.$('bot_send').onclick(); assert.equal(w.bot.running(), true);
  w.$('bot_text').value = 'bir de fıkra anlat'; w.$('bot_send').onclick(); await tick();
  assert.equal(w.talks.length, 1); assert.equal(w.bot.running(), true); assert.equal(w.$('bot_text').value, '');
  assert.match(w.$('bot_list').textContent, /bir de fıkra anlat/);
  w.talks[0].res({ asama: 'tamam', metin: 'Hikaye bitti.' });
  for (let n = 0; n < 60 && w.talks.length < 2; n++) { await tick(); w.seen(); }
  assert.equal(w.talks.length, 2); assert.equal(w.bot.running(), true);
  assert.deepEqual(w.saved()[0].msgs.map((m) => m.content), ['bana uzun bir hikaye anlat', 'Hikaye bitti.', 'bir de fıkra anlat']);
  w.$('bot_text').value = 'dur'; w.$('bot_send').onclick(); assert.equal(w.bot.running(), false);   // susturur, ise dokunmaz
});
test('cevap yazılırken hata olursa yazılan kısım kaybolmaz; sohbet değişince sıradaki soru yanlış sohbete sorulmaz', async () => {
  const w = chat(); w.window.ACSTUDIO.run = (py, a, x, y, on) => new Promise((res, rej) => w.talks.push({ a, on, rej, res }));
  w.bot.show(true); w.bot.ask('bana uzun bir hikaye anlat'); w.seen(); await tick();
  w.talks[0].on({ asama: 'bot', metin: 'Bir varmış, **bir yokmuş' }); w.talks[0].rej(new Error('koptu')); await tick();
  const m = w.saved()[0].msgs[1];
  assert.match(m.content, /Bir varmış/); assert.equal(m.broke, true); assert.equal(w.bot.running(), false);
  const v = chat(); v.bot.show(true); v.bot.ask('bana uzun bir hikaye anlat'); v.seen(); await tick();
  v.$('bot_text').value = 'bir de fıkra anlat'; v.$('bot_send').onclick(); v.$('bot_new').onclick(); await tick(20);
  assert.equal(v.talks.length, 1); assert.equal(v.bot.running(), false);
});
test('iş sürerken panel kapatılıp sohbet değiştirilse de sonuç kartı görünür', async () => {
  const w = chat(); w.bot.show(true); w.bot.ask('10 kapak yap'); await tick();
  w.$('bot_list').textContent = '';   // sohbetten cikilip donuldu
  w.jobDone(); await tick();
  assert.match(w.$('bot_list').textContent, /hallettim/);
});

test('kapak çizimi başlarken sırada soru varsa çizim hemen ara verir', async () => {
  const w = world(), W = w.window, EV = require('events'), procs = [];
  fs.mkdirSync(path.join(w.dir, 'work', 'k1'), { recursive: true });
  const spawn = (exe, args) => { const p = Object.assign(new EV(), { args, stdout: new EV(), stderr: new EV(), kill() {} }); if (!/taskkill/.test(exe)) procs.push(p); return p; };
  for (const f of ['python.txt', 'llama.txt', 'llm_model.txt']) { fs.mkdirSync(path.join(w.dir, 'ColiezAutoCut', 'runtime'), { recursive: true }); fs.writeFileSync(path.join(w.dir, 'ColiezAutoCut', 'runtime', f), __filename); }
  W.ACSTUDIOCORE = require('../js/studio-core.js');
  w.load('studio.js', { process: { env: { LOCALAPPDATA: w.dir }, pid: 1 }, setTimeout: () => 0, require: (m) => (m === 'child_process' ? { spawn } : require(m)) });
  const run = W.ACSTUDIO.run, end = (i) => { procs[i].emit('close', 0); return tick(); }, ara = path.join(w.dir, 'work', 'k1', 'ara');
  run('py', ['video_meta.py']); run('py', ['paint.py', '--root', w.dir, '--work', 'work/k1']); run('py', ['bot.py']); await tick();
  assert.equal(procs.length, 1); assert.ok(!fs.existsSync(ara));
  await end(0); assert.match(procs[1].args.join(' '), /paint\.py/); assert.ok(fs.existsSync(ara));
  await end(1); assert.match(procs[2].args.join(' '), /bot\.py/);
  await end(2); fs.unlinkSync(ara);
  run('py', ['paint.py', '--root', w.dir, '--work', 'work/k1']); await tick(); assert.ok(!fs.existsSync(ara), 'bekleyen soru yokken ara verilmez');
});

test('yazılan cevap bitmeden yazı modeli kapatılmaz: arama açılınca, kapanınca ya da başka iş başlayınca', async () => {
  const make = () => {
    const w = world(), W = w.window, EV = require('events'), procs = [], killed = [], rt = path.join(w.dir, 'ColiezAutoCut', 'runtime');
    fs.mkdirSync(path.join(rt, 'llm', 'telefon'), { recursive: true });
    for (const f of ['python.txt', 'llama.txt', 'llm_model.txt']) fs.writeFileSync(path.join(rt, f), __filename);
    fs.writeFileSync(path.join(rt, 'llm', 'telefon', 'gemma-4-E4B-it-Q4_0.gguf'), 'x');
    const spawn = (exe, args) => {
      const p = Object.assign(new EV(), { args, pid: procs.length + 100, stdout: new EV(), stderr: new EV(), stdin: Object.assign(new EV(), { write() {}, end() {} }), kill() {} });
      if (/taskkill/.test(exe)) { killed.push(args[1]); const v = procs.find((q) => String(q.pid) === args[1]); if (v) setTimeout(() => v.emit('close', 1), 1); return p; }
      procs.push(p);
      if (args.includes('--serve')) setTimeout(() => p.stdout.emit('data', Buffer.from('PORT 5001\n')), 1);
      return p;
    };
    W.ACSTUDIOCORE = require('../js/studio-core.js'); W.ACWARM = require('../js/warm.js');
    w.load('studio.js', { process: { env: { LOCALAPPDATA: w.dir }, pid: 1 }, require: (m) => (m === 'child_process' ? { spawn } : m === 'os' ? Object.assign({}, os, { totalmem: () => 32e9 }) : require(m)) });
    return { st: W.ACSTUDIO, killed, chat: () => procs.find((p) => p.args.some((a) => /bot\.py/.test(a))) };
  };
  for (const act of [(s) => s.phone(), (s) => s.room(), (s) => s.stop()]) {
    const k = make(), answer = k.st.run('py', ['bot.py']);
    for (let i = 0; i < 200 && !k.chat(); i++) await tick(15);   // yogun bilgisayarda gec baslayabilir
    assert.ok(k.chat()); act(k.st); await tick(30);
    assert.deepEqual(k.killed, []);
    k.chat().emit('close', 0); await answer;
  }
});

test('sohbet temizlenince sırada bekleyen mesaj sorulmaz', async () => {
  const w = chat(); w.bot.show(true); w.bot.ask('bana uzun bir hikaye anlat'); w.seen(); await tick();
  w.$('bot_text').value = 'bir de fıkra anlat'; w.$('bot_send').onclick();
  const src = fs.readFileSync(path.join(ROOT, 'bot.js'), 'utf8');
  assert.match(src, /function clearChat\(c\) \{\s*if \(c === chat\) queue\.length = 0;/);
  w.talks[0].res({ asama: 'tamam', metin: 'Bitti.' }); await tick();
});
test('sırada birden çok görselli mesaj varsa hepsi sırayla sorulur, hiçbiri kaybolmaz', async () => {
  const w = chat(); w.bot.show(true); w.bot.ask('bana uzun bir hikaye anlat'); w.seen(); await tick();
  const pics = ['a.png', 'b.png'];
  for (const t of ['bu kapak nasıl', 'peki bu nasıl']) { w.window.ACBOTPIC.take = () => pics.shift() || ''; w.$('bot_text').value = t; w.$('bot_send').onclick(); }
  w.window.ACBOTPIC.take = () => '';
  w.talks[0].res({ asama: 'tamam', metin: 'Bitti.' }); await tick(20);
  assert.match(w.$('bot_list').textContent, /peki bu nasıl/);
  for (let i = 1; i < 3; i++) { for (let n = 0; n < 40 && w.talks.length <= i; n++) { w.seen(); await tick(); } assert.equal(w.talks.length, i + 1, `${i}. soru`); w.talks[i].res({ asama: 'tamam', metin: `Cevap ${i}` }); await tick(20); }
  assert.deepEqual(w.saved()[0].msgs.filter((m) => m.role === 'user').map((m) => m.content), ['bana uzun bir hikaye anlat', 'bu kapak nasıl', 'peki bu nasıl']);
});

test('mikrofon dinlerken yazılı soru sorulduysa söylenen söz kaybolmaz, sırasını bekler', async () => {
  const w = chat(), run = w.window.ACSTUDIO.run;
  let heard;
  w.window.ACSTUDIO.run = (py, a, ...more) => (a[0] === 'dictate.py' ? new Promise((r) => { heard = r; }) : run(py, a, ...more));
  w.bot.show(true); w.bot.listen();
  w.$('bot_text').value = 'bana uzun bir hikaye anlat'; w.$('bot_send').onclick(); w.seen(); await tick();
  heard({ asama: 'tamam', metin: 'bir de fıkra anlat' }); await tick();
  assert.match(w.$('bot_list').textContent, /bir de fıkra anlat/);
  w.talks[0].res({ asama: 'tamam', metin: 'Hikaye bitti.' });
  for (let n = 0; n < 60 && w.talks.length < 2; n++) { await tick(); w.seen(); }
  assert.equal(w.talks.length, 2);
  assert.deepEqual(w.saved()[0].msgs.map((m) => m.content), ['bana uzun bir hikaye anlat', 'Hikaye bitti.', 'bir de fıkra anlat']);
});
test('onay bekleyen sohbet silinince iş "sürüyor" diye kalmaz (kendiliğinden mesajlar susmasın)', async () => {
  for (const wipe of [(w) => w.$('bot_wipe').onclick(), (w) => w.bot.rightClick({ closest: (s) => (s === '.botchat' ? { dataset: { id: w.saved()[0].id } } : null) }).find((x) => x.del).f()]) {
    const w = chat();
    w.window.ACBOTACTS.prepare = () => [{ id: 'x', name: 'x', deger: '', risky: true }];
    w.bot.show(true); w.bot.ask('10 kapak yap'); await tick();
    assert.equal(w.bot.acting(), true);
    wipe(w); await tick();
    assert.equal(w.bot.acting(), false);
    assert.deepEqual(w.saved(), []);
    assert.doesNotMatch(w.$('bot_list').textContent, /dokunmadım/);
  }
});
