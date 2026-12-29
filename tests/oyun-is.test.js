// Oyun ekranindaki is takibi (js/oyun-is.js)
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const { view } = require('../js/oyun-is.js'), read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('iş yokken şerit çıkmaz', () => assert.equal(view({ busy: false, pct: 40 }), null));

test('tek işte panelin yüzdesi aynen görünür; yüzdesi olmayan işte sayı uydurulmaz', () => {
  const v = view({ busy: true, pct: 42.7, title: 'Altyazı', step: 'Konuşma dinleniyor' });
  assert.deepEqual([v.pct, v.count, v.title, v.step], [42, '', 'Altyazı', 'Konuşma dinleniyor']);
  for (const pct of [0, 100]) assert.equal(view({ busy: true, pct, title: 'x' }).pct, null);
});

test('"Hepsini yap"ta yüzde bütün işlerin toplamıdır, geri gitmez ve bitmeden 100 olmaz', () => {
  const at = (done, now, pct, top) => view({ busy: true, pct, top, chain: { all: 10, done, now, name: 'Kapak' } });
  assert.deepEqual([at(4, 1, 50).pct, at(4, 1, 50).count, at(4, 1, 50).title], [45, '5 / 10', 'Kapak']);
  assert.equal(at(0, 3, 50).pct, 15);          // kesim, sansur ve altyazi tek adimda birlikte yapilir
  assert.equal(at(4, 1, 0, 45).pct, 45);
  assert.equal(at(10, 0, 0).pct, 99);
  assert.equal(view({ busy: false, pct: 0, chain: { all: 10, done: 5, now: 0, name: 'Zoom' } }).pct, 50, 'iki adım arasında şerit kaybolmaz');
});

test('toplu işte kaçıncı videoda olduğu ve bütün videoların yüzdesi görünür', () => {
  const v = view({ busy: true, pct: 0, chain: { all: 4, done: 2, now: 0, name: 'Shorts' }, batch: { i: 1, n: 5 } });
  assert.deepEqual([v.pct, v.count, v.video], [30, '2 / 5', true]);
});

test('şerit oyun ekranına bağlı; adımlar arasında "İş bitti" denmez', () => {
  const m = read('js/oyun-masa.js'), h = read('index.html');
  assert.match(m, /ui\.close\), ui\.job\.box, ui\.strip/); assert.match(m, /busy = IS\.going\(\)/); assert.match(m, /if \(ticker\) \{ clearInterval\(ticker\)/);
  assert.ok(h.indexOf('js/oyun-is.js') > 0 && h.indexOf('js/oyun-is.js') < h.indexOf('js/oyun-masa.js'));
  assert.match(read('js/batch.js'), /place: \(\) => at/);
  for (const k of ['jobOn', 'jobPaused', 'jobSteps', 'jobVideos', 'jobLook']) for (const l of ['tr', 'en']) assert.notEqual(require('../js/oyun-laf.js').t(k, l), k);
});
