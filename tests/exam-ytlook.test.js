// "Her şeyi dene" listesi ve kapagin YouTube'daki gorunumu
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const X = require('../js/exam.js'), Y = require('../js/ytlook.js'), read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
test('deneme listesi: exam.py ile aynı işler, kayıtlı sonuç okunur, bozuk olan ayrılır', () => {
  const py = [...read('scripts/exam.py').match(/TESTS = \{([\s\S]*?)\n\}/)[1].matchAll(/^ {4}'(\w+)':/gm)].map((m) => m[1]);
  assert.deepEqual(Object.keys(X.NAMES), py);
  const ps = [...read('scripts/setup-ai.ps1').matchAll(/^ {2}@\('(\w+)', '/gm)].map((m) => m[1]);
  assert.deepEqual(ps, py, 'kurulum da aynı işleri dener');
  assert.deepEqual(X.rows(null), []);
  const r = X.rows({ isler: { kesim: { sonuc: 'tamam', sn: 1.2 }, ses: { sonuc: 'yok' }, yazi: { sonuc: 'bozuk', neden: 'x' } } });
  assert.deepEqual(r.map((x) => x.st), ['tamam', 'bozuk', 'yok']); assert.deepEqual(X.broken(r), ['yazi']);
});
test('denerken başka model açılmaz: sınav yazı modelinin sırasına girer, açık modeli kapatır', () => {
  const s = read('js/studio.js'), body = s.slice(s.indexOf('if (isExam) {'), s.indexOf('if (isPaint) {'));
  assert.match(s, /isLlm \|\| isPaint \|\| isExam \? 'llm'/); assert.match(body, /await host\.close\(\)/); assert.match(body, /painting = /);
});
test('YouTube görünümü: kapak ikinci sırada, komşu yoksa boş kutu; izlenme kısa yazılır', () => {
  const c = Y.cards([{ title: 'a' }, { title: 'b' }], 5);
  assert.deepEqual(c.map((x) => (x.mine ? 'ben' : x.video ? x.video.title : '-')), ['a', 'ben', 'b', '-', '-']);
  assert.deepEqual([Y.short(950), Y.short(1290), Y.short(45600), Y.short(1290, true), Y.short(2500000)], ['950', '1,2 B', '45 B', '1.2K', '2,5 Mn']);
});
