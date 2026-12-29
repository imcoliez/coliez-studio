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
  const player = () => { const ev = {}, a = { playing: false, addEventListener: (n, f) => { ev[n] = f; }, play() { a.playing = true; ev.play(); }, pause() { a.playing = false; ev.pause(); } }; return a; };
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
