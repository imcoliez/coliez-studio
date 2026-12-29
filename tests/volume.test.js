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
