// Ses duzeyleri: yuzdeler saklanir, oyun sesleri tur tur ayarlanir, eski ac/kapa kaybolmaz (js/volume.js)
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const V = require('../js/volume.js'), S = require('../js/oyun-ses.js'), read = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');
const store = new Map();
globalThis.localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)) };

test('yuzdeler sinirda kalir ve saklanir, bozuk kayit bastaki degere doner', () => {
  assert.equal(V.get('rakip'), 60); assert.equal(V.get('oyun'), 100);
  V.set('oyun', 250); assert.equal(V.get('oyun'), 100); V.set('oyun', -5); assert.equal(V.get('oyun'), 0);
  V.set('oyun', '35'); assert.equal(V.level('oyun'), 0.35); assert.equal(JSON.parse(store.get('ac_ses_duzey')).oyun, 35);
  store.set('ac_ses_duzey', '{bozuk'); assert.equal(V.get('oyun'), 100); store.clear();
  assert.equal(V.tune({}, 'dinle').volume, 1);
});
test('oyun sesinin duzeyi: genel x tur x rakip', () => {
  store.clear(); V.set('oyun', 50); V.set('tas', 40); V.set('rakip', 50);
  assert.ok(Math.abs(S.loud('zar') - 0.2) < 1e-9); assert.ok(Math.abs(S.loud('zar', true) - 0.1) < 1e-9);
  assert.equal(S.loud('kazan'), 0.5); assert.equal(S.loud('kasa'), 0.5);
  V.set('oyun', 0); assert.equal(S.loud('kazan'), 0); store.clear();
  for (const n of S.NAMES) assert.ok(['tas', 'sonuc', 'dukkan'].includes(S.kindOf(n)), n);
});
test('ayar yeri iki yerde de var ve her yazinin Ingilizcesi var', () => {
  const dict = read('js/i18n.js'), html = read('index.html');
  assert.match(html, /id="ses_ayar"/); assert.ok(html.indexOf('js/volume.js') > 0 && html.indexOf('js/volume.js') < html.indexOf('js/oyun-ses.js'));
  for (const k of Object.keys(V.KINDS)) assert.ok(dict.includes(`'${V.KINDS[k][0].replace(/'/g, "\\'")}':`), k);
  assert.match(read('js/oyun-masa.js'), /X\.rows\(x, X\.GAME/); assert.match(read('js/oyun-masa.js'), /ACVOL\.set\('oyun', 0\)/);
});
// kisi Shorts'u / kesimi panelde dinleyip timeline'i oynatinca kendi sesi altta calmaya devam ediyordu
test('a sound heard in the panel stops when Premiere is clicked or the timeline plays, and never starts behind it', async (t) => {
  const vm = require('vm'), on = {}; let tick = null, head = 5;
  const root = { addEventListener: (n, f) => { on[n] = f; }, ACF: { evalJSX: async () => String(head) } };
  const sb = { window: root, WeakSet, Set, setInterval: (f) => { tick = f; return 1; }, clearInterval: () => { tick = null; } };
  vm.createContext(sb); vm.runInContext(read('js/volume.js'), sb);
  const player = () => { const ev = {}, a = { playing: false, addEventListener: (n, f) => { ev[n] = f; }, play() { a.playing = true; ev.play(); }, pause() { a.playing = false; ev.pause(); }, getClientRects: () => (a.offsetParent === null ? [] : [{}]) }; return a; };
  const a = root.ACVOL.tune(player(), 'dinle'), v = root.ACVOL.watch(player());
  a.play(); await tick(); await tick(); assert.ok(a.playing, 'timeline dururken calar');
  head = 5.5; await tick(); assert.ok(!a.playing, 'timeline oynayinca susar');
  v.play(); on.blur(); assert.ok(!v.playing, 'timeline tiklaninca susar');
  a.play(); assert.ok(!a.playing, 'gec hazirlanan ses arkada baslamaz');
  on.pointerdown(); a.play(); assert.ok(a.playing);
  Object.assign(v, { isConnected: true, offsetParent: null }); v.play(); await tick(); assert.ok(!v.playing && a.playing, 'gizli sekmedeki oynatici calmaz');
  assert.match(read('js/viral.js'), /ACVOL\.watch\(v\)/);
});
test('sound balancing is gone everywhere: no step changes the sound level of the clips', () => {
  for (const f of ['index.html', 'js/allinone.js', 'js/finalcheck.js', 'js/i18n.js', 'jsx/tools.jsx', 'README.md']) assert.doesNotMatch(read(f), /all_even|fc_even|ACLOUD|loudness\.js|toolLevel|Sesi dengele|Ses dengeleme'/, f);
  assert.ok(!fs.existsSync(path.join(__dirname, '../js/loudness.js')));
});
// Premiere'e gecince susturulan ses, cagiran tarafta "Ses calinamadi: play() was interrupted by pause()" hatasi yazdiriyordu
test('a hushed sound never makes play() fail for the caller', async () => {
  const vm = require('vm'), on = {};
  const root = { addEventListener: (n, f) => { on[n] = f; } };
  const sb = { window: root, WeakSet, Set, setInterval: () => 1, clearInterval: () => {} };
  vm.createContext(sb); vm.runInContext(read('js/volume.js'), sb);
  // tarayici gibi: ses yuklenirken pause() gelirse bekleyen play() AbortError ile reddedilir
  const player = () => { const ev = {}; let fail = null; const a = { started: 0, addEventListener: (n, f) => { ev[n] = f; }, play() { a.started++; const p = new Promise((res, rej) => { fail = rej; }); ev.play(); return p; }, pause() { if (fail) { fail(Object.assign(new Error('interrupted by pause()'), { name: 'AbortError' })); fail = null; } } }; return a; };
  on.blur();
  const late = root.ACVOL.watch(player());
  await late.play();
  assert.equal(late.started, 0, 'kisi Premiere\'deyken hic baslamaz');
  on.pointerdown();
  const loading = root.ACVOL.watch(player()), p = loading.play();
  on.blur();
  await p;
  const broken = root.ACVOL.watch({ addEventListener: () => {}, play: () => Promise.reject(Object.assign(new Error('bozuk dosya'), { name: 'NotSupportedError' })), pause: () => {} });
  on.pointerdown();
  await assert.rejects(broken.play(), /bozuk dosya/, 'gercek hata yine soylenir');
});
test('a video opened full screen keeps playing (it has no offset parent there), a hidden one stops', async () => {
  const vm = require('vm'); let tick = null;
  const root = { addEventListener() {}, ACF: { evalJSX: async () => '5' } };
  vm.runInNewContext(read('js/volume.js'), { window: root, setInterval: (f) => { tick = f; return 1; }, clearInterval() {}, console });
  const make = (rects) => { const on = {}, a = { paused: false, isConnected: true, offsetParent: null, getClientRects: () => rects, addEventListener: (n, f) => { on[n] = f; }, pause() { a.paused = true; on.pause(); }, on }; root.ACVOL.watch(a); on.play(); return a; };
  const full = make([{}]), hidden = make([]);
  await tick();
  assert.deepEqual([full.paused, hidden.paused], [false, true]);
});
