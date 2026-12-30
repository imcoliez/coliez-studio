// Shorts ve kapak sayisi 1'den 10'a kadar tek tek secilir; eskiden secilmis 15, 10 olur
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm');
const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
test('Shorts and thumbnail counts: every number from 1 to 10', () => {
  const h = read('index.html'), all = Array.from({ length: 10 }, (_, i) => String(i + 1));
  for (const id of ['vr_n', 'th_n']) assert.deepEqual([...h.split(`<select id="${id}">`)[1].split('</select>')[0].matchAll(/value="(\d+)"/g)].map((m) => m[1]), all, id);
  assert.ok(!/withCount\('\w+', parseInt\(v, 10\), (?!10,)/.test(read('js/bot-acts.js')) && !/arg: 'adet', n: (?!10\b)/.test(read('js/bot-acts.js')));
});
test('a saved count that left the list becomes the closest one', () => {
  const src = read('js/tools.js').match(/const nearest = [^\n]*/)[0], f = vm.runInNewContext(src + ';nearest');
  assert.equal(f(['1', '5', '10'], '15'), '10'); assert.equal(f(['1', '5', '10'], 4), '5');
  for (const [l, v] of [[['tek', 'cift'], '3'], [['1', '2'], 'tek'], [['1', '2'], ''], [[], '3']]) assert.equal(f(l, v), '');
});
