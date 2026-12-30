const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), os = require('os'), path = require('path');
const C = require('../js/cleanup.js');

const HOUR = 3600 * 1000;
function sandbox() { return fs.mkdtempSync(path.join(os.tmpdir(), 'coliez-test-')); }
function put(root, rel, text) {
  const f = path.join(root, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, text || 'x');
  return f;
}

test('only our own temp names match, and only when old enough', () => {
  assert.ok(C.tempMatch('coliez-r-AbC123', 7 * HOUR));
  assert.ok(C.tempMatch('coliez-s-AbC123', 7 * HOUR)); // yazi-ses uyumu olcumu
  assert.ok(C.tempMatch('ColiezStudioSetup-7036', 25 * HOUR));
  assert.ok(!C.tempMatch('coliez-r-AbC123', HOUR));
  assert.ok(!C.tempMatch('ColiezStudioSetup-7036', 7 * HOUR));
  for (const n of ['coliez-videolarim', 'Coliez Studio', 'coliez_dinle_1.mp4', 'videom.mp4', 'coliez-test-AbC123']) assert.ok(!C.tempMatch(n, 999 * HOUR), n);
});

test('cleanAll keeps everything the timeline uses', () => {
  const root = sandbox();
  try {
    const tmp = path.join(root, 'tmp'), voice = path.join(root, 'voice');
    put(tmp, 'coliez-AbC123/a.wav'); put(tmp, 'kullanici.wav');
    put(voice, 'giris/20261222_094021/seslendirme.wav'); put(voice, 'giris/20261222_094021/oyun_sesi.wav');
    put(voice, 'giris/20261222_094021/abone_paneli.mov'); put(voice, 'giris/20261222_094021/satir/line_000.wav');
    put(voice, 'giris/20261222_120000/satir/line_000.wav');        // yarim is: birlesik ses yok
    put(voice, 'anlatim/20261222_094021/satir/line_000.wav');
    put(voice, 'calisma/ckpt/latest/model.bin'); put(voice, 'calisma/wav/v.wav');
    put(voice, 'calisma/learn_state.json', JSON.stringify({ biten: ['egitim', 'profil'] }));
    put(voice, 'profil/lora/lora_weights.safetensors');
    const has = (r) => fs.existsSync(path.join(root, r));
    assert.ok(C.cleanAll(fs, path, { tmp, voice, now: Date.now() + 48 * HOUR }) > 0);
    for (const r of ['tmp/coliez-AbC123', 'voice/giris/20261222_094021/satir', 'voice/calisma']) assert.ok(!has(r), r);
    for (const r of ['tmp/kullanici.wav', 'voice/giris/20261222_094021/seslendirme.wav', 'voice/giris/20261222_094021/oyun_sesi.wav',
      'voice/giris/20261222_094021/abone_paneli.mov', 'voice/giris/20261222_120000/satir/line_000.wav',
      'voice/anlatim/20261222_094021/satir/line_000.wav', 'voice/profil/lora/lora_weights.safetensors']) assert.ok(has(r), r);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('cleanPanels: only week-old Shorts panels go', () => {
  const fs = require('fs'), path = require('path'), d = fs.mkdtempSync(path.join(require('os').tmpdir(), 'cp-')), day = 86400;
  const now = Date.now() / 1000, mk = (n, age) => { fs.writeFileSync(path.join(d, n), 'x'); fs.utimesSync(path.join(d, n), now - age * day, now - age * day); };
  mk('abone_paneli_0123456789ab.mov', 8); mk('abone_paneli_0123456789ac.mov', 1); mk('baska.mov', 30);
  require('../js/cleanup.js').cleanPanels(fs, path, d, Date.now());
  assert.deepStrictEqual(fs.readdirSync(d).sort(), ['abone_paneli_0123456789ac.mov', 'baska.mov']);
  fs.rmSync(d, { recursive: true });
});

test('cleanWork removes old working files and never subtitle clips used on the timeline', () => {
  const root = sandbox();
  try {
    const names = ['bot/soru_my0be9d6.json', 'bot/hazir.json', 'sequence_20261101_024521.xml', 'altyazi_vurgulu_20261207_101346.ass', 'altyazi_vurgulu_20261207_101346.mov', 'altyazi_20261207.srt', 'rapor_20261101.csv', 'cache/abc123.acf', 'log.txt'];
    names.forEach((n) => put(root, n));
    const left = () => names.filter((n) => fs.existsSync(path.join(root, n)));
    C.cleanWork(fs, path, root, Date.now());
    assert.deepStrictEqual(left(), names);                       // yeni dosyalar durur
    C.cleanWork(fs, path, root, Date.now(), 'bot');
    assert.ok(!left().includes('bot/soru_my0be9d6.json') && left().includes('bot/hazir.json') && left().includes('sequence_20261101_024521.xml'));
    C.cleanWork(fs, path, root, Date.now() + 90 * 24 * HOUR);
    assert.deepStrictEqual(left(), ['bot/hazir.json', 'altyazi_vurgulu_20261207_101346.mov', 'altyazi_20261207.srt', 'log.txt']);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});
test('leftover speech sentences go after a day, the model files stay', () => {
  const os = require('os'), fs2 = require('fs'), p2 = require('path'), d = fs2.mkdtempSync(p2.join(os.tmpdir(), 'tts-'));
  const { cleanSpeech } = require('../js/cleanup.js'), now = Date.now(), old = new Date(now - 26 * 3600000);
  for (const f of ['sabc1', 'syeni', 'baska.gguf']) fs2.mkdirSync(p2.join(d, f));
  fs2.writeFileSync(p2.join(d, 'sabc1', 'c0.wav'), 'x');
  fs2.utimesSync(p2.join(d, 'sabc1'), old, old); fs2.utimesSync(p2.join(d, 'baska.gguf'), old, old);
  cleanSpeech(fs2, p2, d, now);
  assert.deepEqual(fs2.readdirSync(d).sort(), ['baska.gguf', 'syeni']);
  fs2.rmSync(d, { recursive: true });
});

test('cleanProgram: only files of old versions go, own files and the development folder stay', () => {
  const root = sandbox();
  try {
    const all = ['CSXS/manifest.xml', 'js/main.js', 'js/sonekran.js', 'js/sonmuzik.js', 'music/youtube-parca-listesi.txt', 'scripts/ai/locks/cpu.txt', 'scripts/ai/core.json', 'scripts/ai/locks/benim.txt', 'js/benim.js'];
    all.forEach((f) => put(root, f));
    const has = (f) => fs.existsSync(path.join(root, f));
    put(root, '.git/x'); assert.strictEqual(C.cleanProgram(fs, path, root), 0); assert.ok(all.every(has));
    fs.rmSync(path.join(root, '.git'), { recursive: true });
    assert.ok(C.cleanProgram(fs, path, root) > 0);
    assert.deepStrictEqual(all.filter(has), ['CSXS/manifest.xml', 'js/main.js', 'scripts/ai/core.json', 'scripts/ai/locks/benim.txt', 'js/benim.js']);
    assert.ok(!has('music')); assert.strictEqual(C.cleanProgram(fs, path, root), 0);
    fs.rmSync(path.join(root, 'CSXS'), { recursive: true }); put(root, 'js/sonekran.js'); C.cleanProgram(fs, path, root); assert.ok(has('js/sonekran.js'), 'eklenti klasoru degilse dokunulmaz');
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('GONE matches the repository: nothing in use is listed, every removed program file is listed', () => {
  const root = path.join(__dirname, '..');
  C.GONE.forEach((f) => assert.ok(!fs.existsSync(path.join(root, f)), f + ' hâlâ kullanılıyor'));
  let out = '';
  try { out = require('child_process').execFileSync('git', ['log', '--diff-filter=D', '--name-only', '--format=', '--', '.'], { cwd: root, encoding: 'utf8' }); } catch (e) { return; }   // git yok
  const skip = /^(\.|tests\/|tools\/|dist\/|docs\/|whisper\/|installer\/|ses-denemesi\/|(README|CLAUDE|AGENTS|SHARED_WORK)[^/]*\.md$)/;
  const miss = [...new Set(out.split('\n'))].filter((f) => f && !skip.test(f) && !f.startsWith('"') && !fs.existsSync(path.join(root, f)) && !C.GONE.includes(f));
  assert.deepStrictEqual(miss, [], 'js/cleanup.js GONE listesine ekle');
});

test('cleanParts: removed features go, active programs, models, unfinished downloads and links stay', async () => {
  const root = sandbox(), out = sandbox();
  try {
    const keep = ['env-1/Scripts/python.exe', 'llm/models/m.gguf', 'tts/model.bin', 'downloads/llama.zip', 'cache/python/x', 'models/large/model.bin', 'paint/models/y.part', 'cuda-env/python.exe', 'ext-backup/2.1.2/a.js'];
    const drop = ['ai-env/a/b.dll', 'node/node.exe', 'cache/uv/x', 'models/ecapa/m.bin', 'voice_python.txt'];
    keep.concat(drop).forEach((f) => put(root, f));
    put(root, 'python.txt', path.join(root, 'cuda-env', 'python.exe'));   // etkin yol icindeyse durur
    put(root, 'voice_python.txt', path.join(root, 'ai-env', 'python.exe'));
    put(out, 'benim.txt'); fs.symlinkSync(out, path.join(root, 'tts-env'), 'junction');
    assert.strictEqual(await C.cleanParts(fs, path, root), 5);
    keep.forEach((f) => assert.ok(fs.existsSync(path.join(root, f)), f)); drop.forEach((f) => assert.ok(!fs.existsSync(path.join(root, f)), f));
    assert.ok(fs.existsSync(path.join(out, 'benim.txt'))); assert.strictEqual(await C.cleanParts(fs, path, root), 0);
  } finally { fs.rmSync(root, { recursive: true, force: true }); fs.rmSync(out, { recursive: true, force: true }); }
});

test('OLD_PARTS stays the same as the list in setup-ai.ps1', () => {
  const ps = fs.readFileSync(path.join(__dirname, '../scripts/setup-ai.ps1'), 'utf8'), m = /function Remove-OldParts \{\s*foreach \(\$d in @\(([^)]*)\)/.exec(ps);
  assert.deepStrictEqual(C.OLD_PARTS, m[1].split(',').map((x) => x.trim().replace(/'/g, '').replace(/\\/g, '/')));
});

test('end screen videos go after a week, subscribe panels on the timeline stay', () => {
  const root = sandbox();
  try {
    const f = ['panel/son_ekran_0123456789ab.mov', 'panel/abone_paneli_0123456789ab.mov', 'panel/son_ekran_benim.mov'].map((x) => put(root, x)), o = { tmp: path.join(root, 'yok'), voice: path.join(root, 'yok'), panels: path.join(root, 'panel', 'shorts') };
    C.cleanAll(fs, path, Object.assign({ now: Date.now() + 24 * HOUR }, o)); assert.ok(f.every((x) => fs.existsSync(x)));
    C.cleanAll(fs, path, Object.assign({ now: Date.now() + 400 * 24 * HOUR }, o)); assert.deepStrictEqual(f.map((x) => fs.existsSync(x)), [false, true, true]);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});
