'use strict';
const test = require('node:test'), assert = require('node:assert');
const { split, nameFor, command, MAX_CHARS } = require('../js/tts.js');
const texts = (s) => split(s).map((x) => x.t);

test('tts: sentences are split, abbreviations and numbers are not', () => {
  assert.deepEqual(texts('Merhaba arkadaşlar, hoş geldiniz! Bugün Dr. Ali ile 3. bölümü oynuyoruz. Hazır mısınız acaba?'),
    ['Merhaba arkadaşlar, hoş geldiniz! Bugün Dr. Ali ile 3. bölümü oynuyoruz. Hazır mısınız acaba?']);
  assert.deepEqual(texts('Kılıç, kalkan vb. eşyalar 14.30 gibi 1.250 altına satılıyor.'), ['Kılıç, kalkan vb. eşyalar 14.30 gibi 1.250 altına satılıyor.']);
});
test('tts: very short sentences join their neighbour, a paragraph end pauses longer', () => {
  const l = split('Evet. Bugün kaleyi almaya gidiyoruz.\n\nSonra köye dönüyoruz hep birlikte.');
  assert.deepEqual(l.map((x) => x.t), ['Evet. Bugün kaleyi almaya gidiyoruz.', 'Sonra köye dönüyoruz hep birlikte.']);
  assert.ok(l[0].gap > 0.5);
});
test('tts: no word is lost and no piece is too long', () => {
  const long = Array.from({ length: 300 }, (_, i) => 'kelime' + i + (i % 17 === 0 ? ',' : '')).join(' ') + ' ' + 'a'.repeat(700) + '. Son.';
  const l = texts(long);
  assert.ok(l.every((t) => t.length <= 300));
  assert.equal(l.join('').replace(/\s/g, ''), long.replace(/\s/g, ''));
});
test('tts: empty and symbol-only text gives nothing, too long text is limited', () => {
  assert.deepEqual(split(' \n ... \n --- '), []);
  assert.deepEqual(split(null), []);
  assert.ok(texts('Bir cümle daha geldi. '.repeat(3000)).join(' ').length <= MAX_CHARS);
});
test('tts: file names are safe', () => {
  assert.equal(nameFor('Aga: "bugün" ne/oldu? <gel> bak şimdi buraya'), 'Aga bugün ne oldu gel bak');
  assert.equal(nameFor('?!'), 'Seslendirme');
});
test('tts: chat command keeps the text and the voice', () => {
  assert.deepEqual(command('bunu kadın sesiyle oku: Merhaba, 3. bölüm!'), { voice: 'kadin', text: 'Merhaba, 3. bölüm!', tarz: null });
  assert.deepEqual(command('Şu metni erkek sesiyle seslendir:\nBir.\nİki.'), { voice: 'erkek', text: 'Bir.\nİki.', tarz: null });
  assert.deepEqual(command('sese çevir: selam'), { voice: '', text: 'selam', tarz: null });
  for (const s of ['videomu oku', 'oku', 'bunu oku', 'okuma yazma nedir', 'ses neden kısık', 'kapak yap', 'hikaye oku', 'bana bir hikaye anlat', 'hızlı oku']) assert.equal(command(s), null, s);
  assert.deepEqual(command('bunu hikâye gibi erkek sesiyle oku: Hikaye: bir varmış.'), { voice: 'erkek', text: 'Hikaye: bir varmış.', tarz: '_hikaye' });
  assert.deepEqual(command('kadın sesiyle tempolu oku: selam'), { voice: 'kadin', text: 'selam', tarz: '' });
});
test('tts: sentences of one paragraph are read together, story style pauses longer', () => {
  const one = 'Yaşlı adam yavaşça ayağa kalktı ve kapıya baktı. ', l = split(one.repeat(12) + '\n' + one);
  assert.ok(l.length < 13 && l.length > 2 && l.every((x) => x.t.length <= 300 && /\.$/.test(x.t)));
  assert.ok(split(one, true)[0].gap > split(one)[0].gap);
});

// Sahte panel: okuma surerken sohbete soru yazilirsa tts.py 'ara' deyip cikar, kalanlar sonra surmeli
test('tts: model yüklenirken sohbete soru yazılınca okuma vazgeçmez, sonra sürer', async () => {
  const fs = require('fs'), os = require('os'), path = require('path'), vm = require('vm');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'coliez-tts-')), ids = {}, logs = [];
  for (const f of ['voxcpm2-q8.gguf', 'voxcpm2-ses.gguf']) fs.writeFileSync(path.join(dir, f), 'x');
  const el = () => ({ style: {}, value: '', textContent: '', children: [], dataset: {}, classList: { toggle() {} }, addEventListener() {}, querySelector: () => ({ dataset: {} }), querySelectorAll: () => [], appendChild(k) { this.children.push(k); }, replaceChild() {} });
  const $ = (id) => ids[id] || (ids[id] = el());
  let runs = 0, done = null;
  const run = async (py, a, x, y, on) => {
    if (a.includes('--join')) return;
    runs++;
    if (runs <= 2) return on({ asama: 'ara' });      // hicbir cumle okunmadan ara verildi
    const job = JSON.parse(fs.readFileSync(a[a.indexOf('--input') + 1], 'utf8'));
    for (const c of job.cumleler) { on({ asama: 'cumle', i: c.i, sn: 1 }); on({ asama: 'dinlendi', i: c.i, sn: 1, fark: 0 }); }
  };
  const A = { $, T: (s) => s, log: (s) => logs.push(s), isCancelled: () => false, ytTime: (n) => String(n), extDir: () => dir, sourceJob: (fn) => (done = fn()) };
  const window = { ACF: A, document: { getElementById: $, createElement: el }, ACSTUDIOCORE: { describe: () => null }, ACSTUDIO: { P: { tts: () => dir, mainPy: () => 'py', llama: () => 'l', script: (n) => n }, run } };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'js', 'tts.js'), 'utf8'), { window, require, localStorage: { getItem: () => null, setItem() {} }, Audio: class {}, module: undefined });
  $('tts_text').value = 'Bu cümle okunacak.';
  $('tts_go').onclick();
  try { await done; assert.equal(runs, 3); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
