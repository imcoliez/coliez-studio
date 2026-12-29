// Oyun sesleri: her ses her takimda duyulur, patlamaz, sonu citlamaz; hamleler dogru sese baglanir (js/oyun-ses.js)
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const S = require('../js/oyun-ses.js'), read = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');

test('butun sesler butun takimlarda saglam: tepe sinirda, bos degil, sessizlikle biter', () => {
  for (const set of Object.keys(S.SETS)) for (const n of S.NAMES) {
    const d = S.render(n, set, 22050); let top = 0; for (const v of d) { assert.ok(Number.isFinite(v)); top = Math.max(top, Math.abs(v)); }
    assert.ok(top > 0.05 && top <= S.PEAK + 1e-6, `${set}/${n} ${top}`);
    assert.ok(Math.abs(d[d.length - 1]) < 0.002 && d.length < 22050 * 2.5, `${set}/${n}`);
  }
});
test('ayni ses her bilgisayarda ayni cikar', () => assert.deepEqual(S.render('zar', 'klasik'), S.render('zar', 'klasik')));
test('hamlelerin sesi', () => {
  const n = (g, ev, who) => S.cues(g, ev, who).map((x) => x[0]);
  assert.deepEqual(n('pisti', [], 0), ['kart']); assert.deepEqual(n('pisti', ['youTake'], 0), ['kart', 'topla']); assert.ok(n('pisti', ['youPisti'], 0).includes('elkazan'));
  assert.ok(n('b21', ['deal'], 0).includes('cip')); assert.deepEqual(n('b21', ['hit'], 0), ['kart']);
  assert.deepEqual(n('okey', ['draw'], 0), ['tascek']); assert.deepEqual(n('okey', ['discard'], 2), ['tas']);
  assert.deepEqual(n('satranc', ['move'], 0), ['figur']); assert.deepEqual(n('satranc', ['move', 'youCapture'], 0), ['figurye']);
  assert.deepEqual(n('tavla', ['roll'], 0), ['zar']); assert.deepEqual(n('tavla', ['move', 'youHit'], 0), ['pulkir']);
  assert.deepEqual(n('dama', ['move', 'youCapture'], 0), ['damaye']);
  for (const g of ['pisti', 'okey', 'satranc', 'tavla', 'dama']) { assert.ok(n(g, ['matchLost'], 1).includes('kazan'), g); assert.ok(n(g, ['matchWon'], 0).includes('kaybet'), g); }
  for (const g of ['pisti', 'b21', 'okey', 'satranc', 'tavla', 'dama']) for (const x of n(g, ['matchLost', 'deal', 'move', 'youFinish'], 0)) assert.ok(S.NAMES.includes(x), x);
});
test('oyunlarin cikardigi her tas/kart/zar olayinin bir sesi var', () => {
  const quiet = /^(start|restart|undo|lowStock|berabere|handEnd|push|broke|dealerBust|botJackLost|youJackLost|idle)$/;
  assert.ok(S.cues('satranc', ['castle'], 0).length === 2 && !quiet.test('castle'));
  const m = read('js/oyun-masa.js');
  assert.ok(m.includes('SES.moved(game, res.ev, who)') && m.includes('SES.rest()') && m.includes("d.ses = x.ses !== false"));
  const h = read('index.html'); assert.ok(h.indexOf('js/seviye.js') < h.indexOf('js/oyun-cuzdan.js') && h.indexOf('js/oyun-ses.js') < h.indexOf('js/oyun-masa.js') && h.indexOf('js/seviye.js') > 0);
});
