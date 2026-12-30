// Sesli arama (js/botcall.js): metinler, hazir sesler ve arama dongusu (sahte panel)
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..'), C = require('../js/botcall.js'), TEL = path.join(ROOT, 'sounds', 'tel');
const tick = (ms) => new Promise((r) => setTimeout(r, ms || 5));

test('arama yazıyla da açılır; panel komutları ve sohbet araması sayılmaz', () => {
  for (const q of ['seni arayayım', 'Telefonla konuşalım!', 'ara beni', 'aga seni arıyorum', 'sesli konuşalım', 'call me']) assert.ok(C.wants(q), q);
  for (const q of ['ara', 'videoda boşluk ara', 'bana telefon öner', 'telefonla çekilen videoyu kes']) assert.ok(!C.wants(q), q);
  for (const q of ['telefonu kapat', 'hadi görüşürüz', 'kapatıyorum aga']) assert.ok(C.wantsEnd(q), q);
  for (const q of ['kapat', 'altyazıyı kapat', 'projeyi kapat']) assert.ok(!C.wantsEnd(q), q);
});

test('yazılan bütün cümleler okunur; yalnızca durmak bilmeyen cevap 400 harfte biter', () => {
  assert.equal(C.clip('Bir. İki! Üç?'), 'Bir. İki! Üç?');
  const long = C.clip('Bu çok uzun bir cümle, '.repeat(20));
  assert.ok(long.length <= 401 && long.endsWith('.'), long);
  assert.equal(C.clip('Bak https://ornek.test/a şuna.'), 'Bak şuna.');
});

test('her hazır sözün sesi paketle gelir (metin değişirse tools/telefon_sesleri.py yeniden çalıştırılır)', () => {
  const list = JSON.parse(fs.readFileSync(path.join(TEL, 'liste.json'), 'utf8')), all = C.prepared();
  assert.deepEqual(all.filter((t) => !list[t]), []);
  assert.deepEqual(Object.keys(list).filter((t) => !all.includes(t)), []);
  for (const t of ['Yok.', 'yok', 'Evet aga.', 'Hayır!']) assert.ok(C.find(list, t), t + ': tek sözcük canlı okunmaz');
  let size = 0;
  for (const f of fs.readdirSync(TEL)) size += fs.statSync(path.join(TEL, f)).size;
  for (const f of Object.values(list)) assert.ok(/^[0-9a-f]{12}\.mp3$/.test(f) && fs.statSync(path.join(TEL, f)).size > 2000, f);
  assert.ok(size < 4e6, `${size} bayt`);
});

test('serbest cevap cümle cümle okunur; çok kısa ilk cümle ikinciyle birleşir', () => {
  assert.deepEqual(C.pieces('Bugün render iyi gidiyor. Sen de bir çay koy.'), ['Bugün render iyi gidiyor.', 'Sen de bir çay koy.']);
  assert.deepEqual(C.pieces('Olur aga. Hemen bakalım şuna.'), ['Olur aga. Hemen bakalım şuna.']);
  assert.deepEqual(C.pieces(''), []);
  assert.equal(C.pieces('Birinci cümle burada. Ikinci cümle de burada. Üçüncü cümle de burada. Dördüncü burada.').length, 2);   // az parça: ses cümleden cümleye değişmez
  assert.deepEqual(C.pieces('Serinin 2. bölümünü bugün çekelim, örn. akşam olur... sonra bakarız. Kapağı da ben yaparım.'), ['Serinin 2. bölümünü bugün çekelim, örn. akşam olur... sonra bakarız.', 'Kapağı da ben yaparım.']);
  assert.deepEqual(C.pieces('- Birinci fikir burada\n- İkinci fikir burada'), ['Birinci fikir burada', 'İkinci fikir burada']);
  const full = 'Olur aga. Hemen bakalım şuna. Kes sekmesini aç. Tamam. Sonra gerisini birlikte yaparız.', all = C.pieces(full);
  for (let i = 1; i <= full.length; i++) { const e = C.early(full.slice(0, i)); assert.deepEqual(e, all.slice(0, e.length), full.slice(0, i)); }   // okunan parca sonradan degismez
});

test('araya girince duyulan yazıdan kendi sesinin yankısı atılır, kişinin sözü kalır', () => {
  const told = 'Bugün render iyi gidiyor. Sen de bir çay koy, birazdan bakarız.';
  assert.equal(C.fresh('render iyi gidiyor sen de', told), '');
  assert.equal(C.fresh('Bir çay', told), '');
  assert.equal(C.fresh('dur', told), 'dur');
  assert.equal(C.fresh('Aga bana yeni bir başlık yaz', told), 'Aga bana yeni bir başlık yaz');
  assert.equal(C.fresh('render iyi gidiyor sen dur bir şey soracağım sana şimdi', told), 'dur bir şey soracağım sana şimdi');
});

test('hitap eklenmiş hazır cevap da aynı sesle bulunur', () => {
  const list = { 'Selam! Nasılsın?': 'a.mp3' };
  assert.equal(C.find(list, 'Selam aga! Nasılsın?'), 'a.mp3');
  assert.equal(C.find(list, 'Selam! Nasılsın?'), 'a.mp3');
  assert.equal(C.find(list, 'Başka bir söz.'), '');
});

// ---------- arama dongusu ----------
class El {
  constructor() { this.kids = []; this.style = {}; this.textContent = ''; const c = new Set(); this.classList = { add: (x) => c.add(x), remove: (x) => c.delete(x), contains: (x) => c.has(x), toggle: (x, on) => { if (on) c.add(x); else c.delete(x); } }; }
  get firstChild() { return this.kids[0] || null; }
  appendChild(k) { this.kids.push(k); return k; }
  focus() {}
}
function panel(o = {}) {
  const ids = {}, $ = (id) => ids[id] || (ids[id] = new El()), played = [], listens = [], asked = [], logs = [], rooms = [], ears = [], dir = fs.mkdtempSync(path.join(os.tmpdir(), 'coliez-ses-'));
  for (const f of ['voxcpm2-q8.gguf', 'voxcpm2-ses.gguf']) fs.writeFileSync(path.join(dir, f), 'x');
  process.on('exit', () => fs.rmSync(dir, { recursive: true, force: true }));
  const w = { warmed: 0 }, need = (m) => (m === 'child_process' ? { spawn: o.child } : require(m));
  const window = { ACF: { $, T: (s) => s, log: (s) => logs.push(s), isBusy: () => false, outDir: () => os.tmpdir(), extDir: () => ROOT, fileUrlOf: (f) => f }, ACI18N: { lang: 'tr' }, ACECHO: require('../js/callecho.js'), ACQUICK: require('../js/botquick.js'), ACBOTACTS: require('../js/bot-acts.js'), ACBOTCORE: require('../js/bot-core.js'), addEventListener() {},
    ACSTUDIO: { P: o.child ? { mainPy: () => 'py', llama: () => 'l', tts: () => dir, script: (n) => n } : { mainPy: () => '', llama: () => '', tts: () => '' }, isRunning: () => false, room: () => rooms.push(1), cool() {} },
    Buffer, AudioContext: class { constructor() { this.t0 = Date.now(); this.state = 'running'; } get currentTime() { return (Date.now() - this.t0) / 1000; } close() {} createBuffer(a, n) { return { getChannelData: () => new Float32Array(n) }; }
      createBufferSource() { return { connect() {}, stop() {}, start() { played.push('akis'); } }; } },
    Audio: class { constructor(f) { this.f = f; } play() { played.push(path.basename(this.f)); if (!o.hold) setTimeout(() => this.onended(), 5); } pause() { (w.paused || (w.paused = [])).push(path.basename(this.f)); } },
    ACBOTCORE: require('../js/bot-core.js'), ACBOT: { show() {}, warm() { w.warmed++; }, hush() { const l = listens[listens.length - 1]; if (l) l({ said: '' }); }, running: () => !!(o.busy || (o.running && w.going)), halt: () => { w.halted = (w.halted || 0) + 1; }, ask: (t) => { w.going = true; asked.push(t); },
      listen: (phone, opened, ear) => { ears.push(ear); assert.equal(phone, true); opened(); return new Promise((r) => listens.push(r)); } } };
  window.document = { getElementById: $, createElement: () => new El(), createElementNS: () => new El() };
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'js', 'botcall.js'), 'utf8'), { window, require: need, process, Buffer, setTimeout, clearTimeout, setInterval, clearInterval, module: undefined, Date: o.Date || Date });
  if (o.game) window.ACOYUN = { isOpen: () => true };
  return Object.assign(w, { call: window.ACCALL, $, played, listens, asked, logs, rooms, ears });
}
const LIST = () => JSON.parse(fs.readFileSync(path.join(TEL, 'liste.json'), 'utf8'));
const kindOf = (file) => { const t = Object.entries(LIST()).find(([, f]) => f === file)[0]; return Object.keys(C.SAY).find((k) => C.SAY[k].includes(t)) || 'quick'; };
async function until(f) { for (let i = 0; i < 400 && !f(); i++) await tick(10); assert.ok(f(), 'beklenen olmadı'); }

test('açılış sözü, dinleme, soru, cevabı söyleme ve yeniden dinleme; kapatınca süre ve ekran kapanır', async () => {
  const w = panel();
  w.call.open();
  await until(() => w.listens.length === 1);
  assert.deepEqual(w.played.map(kindOf), ['open']); assert.equal(w.$('call').style.display, 'flex'); assert.equal(w.$('call_state').textContent, 'Konuş');
  w.listens[0]({ said: 'selam', spoke: true });
  await until(() => w.asked.length === 1);
  assert.equal(w.listens.length, 1, 'cevap söylenmeden mikrofon açılmaz');
  w.call.heard({ role: 'assistant', content: C.SAY.job[1] }, true);
  await until(() => w.listens.length === 2);
  assert.deepEqual(w.played.map(kindOf), ['open', 'job']);
  w.call.hang();
  assert.equal(w.call.on(), false); assert.equal(w.$('call').style.display, 'none');
});

test('cevap geciktiğinde bekleme sözü çalar; konuşup anlaşılmayınca "duyamadım" der', async () => {
  const w = panel({ running: true });
  w.call.open();
  await until(() => w.listens.length === 1);
  w.listens[0]({ said: 'bana bir şey anlat', spoke: true });
  await until(() => w.played.length === 2);
  assert.equal(kindOf(w.played[1]), 'wait');
  w.call.hang();
  const v = panel();
  v.call.open();
  await until(() => v.listens.length === 1);
  v.listens[0]({ said: '', spoke: true });
  await until(() => v.played.length === 2);
  assert.equal(kindOf(v.played[1]), 'deaf');
  v.call.hang();
});

test('ses modeli yoksa arama düşmez, cevap yazıyla görünür; dokununca susup dinler', async () => {
  const w = panel();
  w.call.open();
  await until(() => w.listens.length === 1);
  w.listens[0]({ said: 'uzun bir şey', spoke: true });
  w.call.heard({ role: 'assistant', content: 'Bu hazır seslerde olmayan bir cevap.' }, true);
  await until(() => w.$('call_text').textContent === 'Bu hazır seslerde olmayan bir cevap.');
  assert.equal(w.call.on(), true);
  w.call.hang();
  const v = panel({ hold: true });
  v.call.open();
  await until(() => v.played.length === 1);
  await tick(60); assert.equal(v.listens.length, 0);
  v.call.interrupt();
  await until(() => v.listens.length === 1);
  v.call.hang();
});

// Sahte okuyucu: her cumle icin iki kisa parca
function reader(sent, o = {}) {
  const make = () => {
    const p = { killed: false, on() {}, kill() { p.killed = true; }, stderr: { on() {} }, stdout: { setEncoding() {}, on: (e, f) => { p.out = f; } }, stdin: { on() {}, end() {}, write: (s) => {
      const job = JSON.parse(s), tell = (ev) => p.out(`PROGRESS ${JSON.stringify(ev)}\n`);
      sent.push(job.metin);
      setTimeout(() => {
        if (!job.metin) { tell({ asama: 'tel_yer', dar: !!o.tight }); setTimeout(() => tell({ asama: 'tel_hazir' }), o.slow || 5); return; }
        if (o.fail) return tell({ asama: 'tel_yok', id: job.id });
        const ses = Buffer.alloc(960).toString('base64');
        tell({ asama: 'tel_parca', id: job.id, ses }); tell({ asama: 'tel_parca', id: job.id, ses }); tell({ asama: 'tel_ses', id: job.id });
      }, 10);
    } } };
    make.procs.push(p);
    return p;
  };
  make.procs = [];
  return make;
}

test('cevap yazılırken biten cümle hemen okunur, bitince yalnızca kalanı okutulur; kapatınca süreç kapanır', async () => {
  const sent = [], child = reader(sent), w = panel({ child, running: true });
  w.call.open();
  await until(() => w.listens.length === 1);
  assert.deepEqual(sent, ['']);
  w.listens[0]({ said: 'nasıl gidiyor bakalım', spoke: true });
  await until(() => w.asked.length === 1);
  w.call.partial('Bugün render iyi');
  assert.equal(sent.length, 1, 'bitmemiş cümle okunmaz');
  w.call.partial('Bugün render iyi gidiyor. Sen');
  assert.deepEqual(sent.slice(1), ['Bugün render iyi gidiyor.']);
  await until(() => w.played.includes('akis'));
  w.call.heard({ role: 'assistant', content: 'Bugün render iyi gidiyor. Sen de bir çay koy.' }, true);
  await until(() => w.listens.length === 2);
  assert.deepEqual(sent.slice(1), ['Bugün render iyi gidiyor.', 'Sen de bir çay koy.']);
  assert.equal(w.played.filter((f) => f === 'akis').length, 4);
  w.call.hang();
  assert.equal(child.procs[0].killed, true);
});

test('dar kartta yazı modeli yer açar; ses modeli yerleşmeden soru sorulmaz, yerleşince ısıtılır', async () => {
  const w = panel({ child: reader([], { tight: true, slow: 300 }) });
  w.call.open();
  assert.equal(w.call.loading(), true);
  await until(() => w.listens.length === 1);
  assert.equal(w.rooms.length, 1);
  w.listens[0]({ said: 'bana bir şey anlat', spoke: true });
  await tick(100);
  assert.equal(w.asked.length, 0);
  await until(() => w.asked.length === 1);
  assert.equal(w.warmed, 1); assert.equal(w.call.loading(), false);
  w.call.hang();
});

test('okunamayan cevap yazıyla görünür; kesilen cevabın devamı okunmaz', async () => {
  const w = panel({ child: reader([], { fail: true }) });
  w.call.open();
  await until(() => w.listens.length === 1);
  w.listens[0]({ said: 'bana bir şey anlat', spoke: true });
  w.call.heard({ role: 'assistant', content: 'Bu cevap okunamayacak kadar garip.' }, true);
  await until(() => w.$('call_text').textContent === 'Bu cevap okunamayacak kadar garip.');
  w.call.hang();
  const sent = [], v = panel({ child: reader(sent), running: true });
  v.call.open();
  await until(() => v.listens.length === 1);
  v.listens[0]({ said: 'bana bir şey anlat', spoke: true });
  await until(() => v.asked.length === 1);
  v.call.partial('Bugün render iyi gidiyor. Sen');
  await until(() => v.played.includes('akis'));
  v.call.interrupt();
  v.call.partial('Bugün render iyi gidiyor. Sen de bir çay koy. Hadi');
  await until(() => v.listens.length === 2);
  assert.ok(!sent.includes('Sen de bir çay koy.'));
  v.call.hang();
});

test('panel kancaları: cevaplar tek yerden aramaya gider, telefonda kısa cevap istenir, mikrofon düğmesi eskisi gibi', () => {
  const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8'), bot = read('js/bot.js');
  assert.match(bot, /m\.role === 'assistant' && window\.ACCALL\) window\.ACCALL\.heard\(m, own\)/);
  assert.match(bot, /\$\('bot_mic'\)\.onclick = listen;/);
  assert.match(bot, /const quiet = phone === true;/);   // dugme olay nesnesi verir: arama sayilmaz
  assert.match(bot, /\{ phone: true \}/);
  assert.match(read('scripts/bot.py'), /job\.get\('phone'\)/);
  assert.match(read('index.html'), /id="bot_call"[^>]*title="Sesli ara"/);
});

const E = require('../js/callecho.js');
// 0,1 sn'lik kareler: hoparlor sesi konusma gibi dalgalanir, mikrofona "gain" kadar kisik doner
function scene(gain, person, o = {}) {
  const w = E.watcher(); let hit = -1;
  for (let i = 0; i < 150; i++) {
    const played = i % 17 > 13 ? -60 : -22 + 7 * Math.sin(i * 1.7), echo = played + gain, me = i >= 80 && i < 80 + (o.len || 99) && person ? person + 4 * Math.sin(i) : -100;
    const mic = Math.max(-62 + Math.sin(i * 3), echo - 3 * Math.abs(Math.sin(i * 2.3)), me);
    if (w(mic, Math.max(played, -30), o.speech === undefined ? true : o.speech) && hit < 0) hit = i;
  }
  return hit;
}
test('laf kesme: kendi yankısı kişi sanılmaz; kişi konuşunca yarım saniyede anlaşılır', () => {
  for (const gain of [-60, -40, -25, -12]) assert.equal(scene(gain, 0), -1, 'yankı ' + gain);
  for (const gain of [-60, -40, -30]) { const at = scene(gain, -22); assert.ok(at > 80 && at <= 88, gain + ': ' + at); }
  assert.equal(scene(-60, -22, { speech: false }), -1, 'klavye sesi laf kesmez');
});
test('laf kesme: tek başına söylenen kısa "dur" da duyulur; tek vuruş, kısık mırıltı ve konuşma olmayan ses kesmez', () => {
  for (const gain of [-60, -40, -30]) { const at = scene(gain, -20, { len: 3 }); assert.ok(at >= 81 && at <= 84, gain + ': ' + at); }
  assert.equal(scene(-60, -20, { len: 1 }), -1, 'tek vuruş');
  assert.equal(scene(-60, -44, { len: 3 }), -1, 'kısık mırıltı');
  assert.equal(scene(-60, -20, { len: 3, speech: false }), -1, 'klavye');
});
test('laf kesme: ses bittikten hemen sonra odada kalan yankı kişi sanılmaz', () => {
  const s = E.speaker(), w = E.watcher();
  s.play(0, new Array(30).fill(-20));
  let hit = false;
  for (let t = 0; t < 4000; t += 100) hit = w(t < 3600 ? -32 : -60, s.level(t), true) || hit;
  assert.equal(hit, false);
});
test('laf kesme: çalınan sesin zaman çizelgesi', () => {
  const s = E.speaker(), x = new Float32Array(4800).fill(0.1);
  assert.ok(Math.abs(E.envelope(x, 48000)[0] + 20) < 0.01);
  s.play(1000, [-20, -10]); assert.deepEqual([s.level(900), s.level(1000), s.level(1300), s.level(3000)], [-100, -20, -10, -100]);
});
test('arama: kişi araya girince susar, aynı kayıt dinlemeye döner; kesilmezse mikrofon beklemesi kapanır', async () => {
  const lines = [], ears = [];
  const child = (py, args) => {
    const isEar = args.some((a) => /dictate/.test(a));
    if (!isEar) return reader([])(py, args);
    const p = { on() {}, kill() {}, stderr: { on() {} }, stdout: { setEncoding() {}, on: (e, f) => { p.out = f; } }, stdin: { on() {}, end() {}, write: (s) => { lines.push(s.trim()); } } };
    p.tell = (ev) => p.out(`PROGRESS ${JSON.stringify(ev)}\n`); ears.push(p); return p;
  };
  const w = panel({ child, hold: true });
  w.call.open();
  await until(() => w.played.length === 1);
  w.call.interrupt();
  await until(() => w.listens.length === 1);
  const first = w.ears[0]('C:/dur1', () => {});            // dinleme sureci acilir
  await until(() => lines.length === 1);
  ears[0].tell({ asama: 'tamam', metin: 'selam' }); assert.equal((await first).metin, 'selam');
  w.listens[0]({ said: 'selam', spoke: true });
  await until(() => w.asked.length === 1);
  w.call.heard({ role: 'assistant', content: C.SAY.job[1] }, true);
  await until(() => lines.length === 2);
  assert.match(lines[1], /^BEKLE /);
  const flag = lines[1].slice(6);
  for (let i = 0; i < 12; i++) ears[0].tell({ asama: 'bekliyor', db: -60, konusma: false });
  assert.equal(w.listens.length, 1);
  for (let i = 0; i < 5; i++) ears[0].tell({ asama: 'bekliyor', db: -20, konusma: true });
  await until(() => w.listens.length === 2);
  const second = w.ears[1]('C:/dur2', () => {});
  assert.equal(fs.readFileSync(flag, 'utf8'), 'C:/dur2'); assert.equal(lines.length, 2, 'mikrofon yeniden açılmaz');
  ears[0].tell({ asama: 'tamam', metin: 'dur bir şey diyeceğim' });
  assert.equal((await second).metin, 'dur bir şey diyeceğim'); assert.equal(fs.existsSync(flag), false);
  w.call.hang();
});

// Dinleme sureci elde: laf kesme olaylari sinamadan verilir
async function talking(text, o) {
  const lines = [], ears = [], sent = [];
  const child = (py, args) => {
    if (!args.some((a) => /dictate/.test(a))) return reader(sent)(py, args);
    const p = { on() {}, kill() {}, stderr: { on() {} }, stdout: { setEncoding() {}, on: (e, f) => { p.out = f; } }, stdin: { on() {}, end() {}, write: (s) => { lines.push(s.trim()); } } };
    p.tell = (ev) => p.out(`PROGRESS ${JSON.stringify(ev)}\n`); ears.push(p); return p;
  };
  const w = panel(Object.assign({ child, hold: true }, o));
  w.call.open();
  await until(() => w.played.length === 1);
  w.call.interrupt();
  await until(() => w.listens.length === 1);
  const first = w.ears[0]('C:/dur1', () => {});
  await until(() => lines.length === 1);
  ears[0].tell({ asama: 'tamam', metin: 'selam' }); await first;
  w.listens[0]({ said: 'selam', spoke: true });
  await until(() => w.asked.length === 1);
  if (text) w.call.heard({ role: 'assistant', content: text }, true);
  await until(() => lines.length === 2 && (!text || w.$('call').classList.contains('talk')));   // metin yoksa daha dusunuyor
  const barge = async (k = 1) => {
    for (let i = 0; i < 12; i++) ears[0].tell({ asama: 'bekliyor', db: -60, konusma: false });
    for (let i = 0; i < 5; i++) ears[0].tell({ asama: 'bekliyor', db: -5, konusma: true });
    await until(() => w.listens.length === k + 1);
    const second = w.ears[k]('C:/dur2', () => {});
    return (metin) => { ears[0].tell({ asama: 'tamam', metin }); return second.then(() => w.listens[k]({ said: metin, spoke: !!metin })); };
  };
  return { w, sent, barge, ear: ears[0], lines };
}
test('yanlış alarmda susar ama cevabı atmaz: kimse konuşmadıysa ya da kendi yankısıysa kaldığı yerden sürer', async () => {
  for (const heard of ['', 'hemen yapıyorum']) {
    const { w, barge } = await talking(C.SAY.job[0]), n = w.played.length;
    await (await barge())(heard);
    await until(() => w.played.length === n + 1);
    assert.equal(kindOf(w.played[n]), 'job'); assert.equal(w.asked.length, 1); assert.equal(w.halted || 0, 0);
    w.call.hang();
  }
});
test('kişi gerçekten araya girdiyse eski söz bırakılır, yenisi sorulur; "dur" yalnızca konuşmayı susturur', async () => {
  const { w, barge } = await talking(C.SAY.job[0]), n = w.played.length;
  await (await barge())('bana yeni bir başlık yaz');
  await until(() => w.asked.length === 2);
  assert.equal(w.asked[1], 'bana yeni bir başlık yaz'); assert.equal(w.played.length, n);
  w.call.hang();
  const d = await talking(C.SAY.job[0]);
  await (await d.barge())('dur');
  await until(() => d.w.listens.length === 3);
  assert.equal(d.w.asked.length, 1);
  d.w.call.hang();
});
test('cevap okunurken biten işin sonucu cevabı bozmaz; baştan yazılan cevabın okunmamış eski parçaları atılır; hata aramayı kilitlemez', async () => {
  const sent = [], w = panel({ child: reader(sent), running: true });
  w.call.open();
  await until(() => w.listens.length === 1);
  w.listens[0]({ said: 'bana bir şey anlat', spoke: true });
  await until(() => w.asked.length === 1);
  w.call.partial('Bugün render iyi gidiyor. Bu cümle silinecek birazdan. Sen');
  w.call.heard({ role: 'assistant', content: 'Kapakların hazır, istediğini seç.' });
  w.call.heard({ role: 'assistant', content: 'Bugün render iyi gidiyor. Sen de bir çay koy.' }, true);
  await until(() => w.listens.length === 2);
  assert.deepEqual(sent.filter(Boolean).slice(-2), ['Sen de bir çay koy.', 'Kapakların hazır, istediğini seç.']);
  w.going = false; w.listens[1]({ said: 'bir şey daha anlat', spoke: true });
  await until(() => w.asked.length === 2);
  w.call.partial('Yarım kalacak uzun cümle burada. Son');
  w.call.lost();
  await until(() => w.listens.length === 3);
  w.call.hang();
});
test('hiç konuşulmadıysa "duyamadım" denmez', async () => {
  const w = panel();
  w.call.open();
  await until(() => w.listens.length === 1);
  w.listens[0]({ said: '', spoke: true, silent: true });
  await until(() => w.listens.length === 2);
  assert.equal(w.played.length, 1);
  w.call.hang();
});

test('yazılı bir soru cevaplanırken söylenen söz kaybolmaz, cevap bitince sorulur; susturmak için söylenen beklemez', async () => {
  const o = {}, w = panel(o);
  w.call.open(); await until(() => w.listens.length === 1);
  o.busy = true; w.listens[0]({ said: 'bana yeni bir başlık yaz', spoke: true }); await tick(120);
  assert.deepEqual(w.asked, []);
  o.busy = false; await until(() => w.asked.length === 1);
  assert.equal(w.asked[0], 'bana yeni bir başlık yaz');
  w.call.hang();
});
test('düşünürken söylenen söz duyulur: ilk soruyla birlikte yeniden sorulur', async () => {
  const { w, barge } = await talking('', { running: true });
  await (await barge())('ama kırmızı olsun bu sefer');
  await until(() => w.asked.length === 2 || (w.halted && (w.going = false)));
  await until(() => w.asked.length === 2);
  assert.equal(w.asked[1], 'selam\nama kırmızı olsun bu sefer');
  w.call.hang();
});
test('düşünürken verilen iş ilk soruyla karıştırılmaz: cevap bitince tek başına yapılır', async () => {
  const { w, barge } = await talking('', { running: true });
  await (await barge())('bir de sessizlikleri kes');
  await tick(80);
  assert.equal(w.halted || 0, 0); assert.equal(w.asked.length, 1);
  w.going = false;
  w.call.heard({ role: 'assistant', content: C.SAY.job[0] }, true);
  await until(() => w.$('call').classList.contains('talk')); w.call.interrupt();
  await until(() => w.asked.length === 2);
  assert.equal(w.asked[1], 'bir de sessizlikleri kes');
  w.call.hang();
});
test('düşünürken gürültü duyulursa ya da dokunulursa soru iptal olmaz; cevap gelince söylenir', async () => {
  const { w, barge } = await talking(''), n = w.played.length, end = await barge();
  w.call.interrupt(); await end('');
  await tick(60);
  assert.equal(w.halted || 0, 0); assert.equal(w.asked.length, 1);
  w.call.heard({ role: 'assistant', content: C.SAY.job[0] }, true);
  await until(() => w.played.length === n + 1);
  assert.equal(kindOf(w.played[n]), 'job');
  w.call.hang();
});
test('düşünürken "dur" denirse cevap bırakılır, yeni soru sorulmaz', async () => {
  const { w, barge } = await talking('', { running: true });
  await (await barge())('dur');
  await until(() => w.halted === 1);
  await tick(60);
  assert.equal(w.asked.length, 1);
  w.call.hang();
});
test('kişi daha önce duyduğu bir sözü sonradan kullanırsa yankı sanılmaz', async () => {
  const { w, barge, ear, lines } = await talking(C.SAY.job[0]);
  w.call.interrupt();
  await tick(30); ear.tell({ asama: 'tamam', metin: '' });
  await until(() => w.listens.length === 2);
  w.listens[1]({ said: 'peki', spoke: true });
  await until(() => w.asked.length === 2);
  w.call.heard({ role: 'assistant', content: C.SAY.job[1] }, true);
  await until(() => lines.length === 3 && w.$('call').classList.contains('talk'));
  await (await barge(2))('hemen yapıyorum');
  await until(() => w.asked.length === 3);
  assert.equal(w.asked[2], 'hemen yapıyorum');
  w.call.hang();
});
test('laf kesme şüphesiyle sustuğunda dokunulursa eski cevaba geri dönmez', async () => {
  const { w, barge } = await talking(C.SAY.job[0]), n = w.played.length, end = await barge();
  w.call.interrupt(); await end('');
  await until(() => w.listens.length === 3);
  assert.equal(w.played.length, n);
  w.call.hang();
});

test('yazılı soru cevaplanırken "dur" denirse o cevap durur; dokunmak sırada bekleyen sözü kaybettirmez', async () => {
  const o = {}, w = panel(o);
  w.call.open(); await until(() => w.listens.length === 1);
  o.busy = true; w.listens[0]({ said: 'dur', spoke: true });
  await until(() => w.halted === 1); assert.deepEqual(w.asked, []); o.busy = false; w.call.hang();
  const o2 = {}, v = panel(o2);
  v.call.open(); await until(() => v.listens.length === 1);
  o2.busy = true; v.listens[0]({ said: 'bana yeni bir başlık yaz', spoke: true }); await tick(80);
  v.call.heard({ role: 'assistant', content: 'Yazılı sorunun cevabı.' }); v.call.interrupt();
  assert.equal(v.halted || 0, 0); o2.busy = false;
  await until(() => v.asked.length === 1); assert.equal(v.asked[0], 'bana yeni bir başlık yaz');
  v.call.hang();
});

test('hemen yeniden aranınca veda sözü susar: iki ses üst üste binmez', async () => {
  const w = panel({ hold: true });
  w.call.open(); await until(() => w.played.length === 1);
  w.call.hang(true); await until(() => w.played.length === 2);
  w.call.open();
  assert.ok((w.paused || []).includes(w.played[1]), 'veda sözü susturulmadı');
  w.call.hang();
});

test('yanlış alarmda yarıda kesilen cümle atlanmaz: kalanı yeniden çalınır', async () => {
  const { w, barge } = await talking('Bugün render iyi gidiyor bakalım.');
  await until(() => w.played.includes('akis'));
  const n = w.played.length;
  await (await barge())('');
  await until(() => w.played.length > n);
  w.call.hang();
});

test('henüz sorulamamış söz, araya giren yeni sözle ya da işin onay cümlesiyle kaybolmaz', async () => {
  const o = {}, w = panel(o);
  w.call.open(); await until(() => w.listens.length === 1);
  o.busy = true; w.listens[0]({ said: 'bana yeni bir başlık yaz', spoke: true }); await tick(80);
  w.call.working(C.SAY.job[0]);                       // bir iş başladı: arama yeniden dinler
  await until(() => w.listens.length === 2);
  w.listens[1]({ said: 'bir de kapak öner', spoke: true }); await tick(80);
  o.busy = false; await until(() => w.asked.length === 1);
  assert.equal(w.asked[0], 'bana yeni bir başlık yaz\nbir de kapak öner');
  w.call.hang();
});

test('bekleme sözüne dokunmak yalnızca onu susturur, yazılmakta olan cevap iptal edilmez', async () => {
  const o = { running: true }, w = panel(o);
  w.call.open(); await until(() => w.listens.length === 1);
  o.hold = true;
  w.listens[0]({ said: 'bana bir şey anlat', spoke: true });
  for (let i = 0; i < 700 && w.played.length < 2; i++) await tick(10);
  assert.equal(kindOf(w.played[1]), 'wait');
  w.call.interrupt();
  assert.ok(w.paused.includes(w.played[1])); assert.equal(w.halted || 0, 0);
  w.call.hang();
});

test('oyun oynanırken susmak gitmek sayılmaz: arama kapanmaz', async () => {
  let skip = 0;
  class Later extends Date { static now() { return Date.now() + skip; } }
  const w = panel({ game: true, Date: Later });
  w.call.open(); await until(() => w.listens.length === 1);
  for (let i = 1; i <= 3; i++) { skip += 60000; w.listens[w.listens.length - 1]({ said: '', spoke: false }); await until(() => w.listens.length === i + 1); }
  assert.equal(w.call.on(), true); assert.equal(w.played.length, 1);
  w.call.hang();
});

test('geri dönüşü olmayan iş: "evet" sesle onaylamaz, "hayır" vazgeçirir', async () => {
  const w = panel(), got = [];
  w.call.open(); await until(() => w.listens.length === 1);
  w.call.confirm(() => got.push('yes'), () => got.push('no'));
  w.listens[0]({ said: '', spoke: false });
  await until(() => w.listens.length === 2);
  w.listens[1]({ said: 'evet', spoke: true });
  await until(() => w.listens.length === 3);
  assert.deepEqual(got, []); assert.deepEqual(w.asked, []);
  w.listens[2]({ said: 'Hayır, vazgeç.', spoke: true });
  await until(() => got.length === 1);
  assert.deepEqual(got, ['no']); assert.deepEqual(w.asked, []);
  w.call.hang();
});

test('biten işin söylenmeyi bekleyen sonucu, cevap dokunularak kesilince atılmaz', async () => {
  const o = { hold: true }, w = panel(o);
  w.call.open(); await until(() => w.played.length === 1);
  w.call.heard({ role: 'assistant', content: C.SAY.job[1], acts: [] });
  o.hold = false;
  w.call.interrupt();
  await until(() => w.played.length === 2);
  assert.equal(kindOf(w.played[1]), 'job');
  w.call.hang();
});

test('dinleyici açılır açılmaz ölüyorsa art arda yeniden başlatılmaz', async () => {
  let spawned = 0;
  const child = (py, args) => {
    if (!args.some((a) => /dictate/.test(a))) return reader([])(py, args);
    spawned++;
    const h = {}, p = { on: (e, f) => { h[e] = f; }, kill() {}, stderr: { on() {} }, stdout: { setEncoding() {}, on() {} }, stdin: { on() {}, end() {}, write: () => { setTimeout(() => h.close(), 5); } } };
    return p;
  };
  const w = panel({ child });
  w.call.open(); await until(() => w.listens.length === 1);
  const die = () => w.ears[w.ears.length - 1]('C:/dur', () => {}).catch(() => w.listens[w.listens.length - 1]({ said: '', spoke: false, silent: false, error: '' }));
  const from = Date.now();
  while (Date.now() - from < 1000) { const n = w.listens.length; die(); for (let i = 0; i < 100 && w.listens.length === n; i++) await tick(10); }
  assert.ok(spawned <= 3, `${spawned} kez`);
  w.call.hang();
});

test('yazıyla gösterilen cevapta dokununca beklemeden dinlemeye döner', async () => {
  const w = panel();
  w.call.open(); await until(() => w.listens.length === 1);
  w.listens[0]({ said: 'uzun bir şey', spoke: true });
  await until(() => w.asked.length === 1);
  const long = 'Bu hazır seslerde olmayan, ekranda uzun süre kalacak kadar uzun bir cevap, sesli okunmuyor.';
  w.call.heard({ role: 'assistant', content: long }, true);
  await until(() => w.$('call_text').textContent === long);
  const at = Date.now();
  w.call.interrupt(); await until(() => w.listens.length === 2);
  assert.ok(Date.now() - at < 1500, `${Date.now() - at} ms`);
  w.call.hang();
});

test('cevap biter bitmez sessize alınırsa mikrofon dinlemeye geçmez', async () => {
  const lines = [], ears = [];
  const child = (py, args) => {
    if (!args.some((a) => /dictate/.test(a))) return reader([])(py, args);
    const p = { on() {}, kill() {}, stderr: { on() {} }, stdout: { setEncoding() {}, on: (e, f) => { p.out = f; } }, stdin: { on() {}, end() {}, write: (s) => { lines.push(s.trim()); } } };
    p.tell = (ev) => p.out(`PROGRESS ${JSON.stringify(ev)}\n`); ears.push(p); return p;
  };
  const w = panel({ child, hold: true });
  w.call.open(); await until(() => w.played.length === 1);
  w.call.interrupt(); await until(() => w.listens.length === 1);
  const first = w.ears[0]('C:/dur1', () => {});
  await until(() => lines.length === 1);
  ears[0].tell({ asama: 'tamam', metin: 'selam' }); await first;
  w.listens[0]({ said: 'selam', spoke: true });
  await until(() => w.asked.length === 1);
  w.call.heard({ role: 'assistant', content: C.SAY.job[1] }, true);
  await until(() => lines.length === 2);             // BEKLE: söz söyleniyor
  await tick(10);
  w.$('call').onclick({ target: {} });               // susturur, mikrofon beklemesinin bitmesi beklenir
  await tick(60);
  w.call.mute();
  ears[0].tell({ asama: 'tamam', metin: '' });
  await tick(100);
  assert.equal(w.listens.length, 1);
  w.call.hang();
});
