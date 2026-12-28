const { test } = require('node:test');
const assert = require('node:assert');
const N = require('../js/friends.js');
const words = (t, p = 0.8) => t.split(' ').map((w, i) => ({ w, p, s: i * 0.4 }));

test('a name heard clearly twice is known, once is not', () => {
  assert.deepStrictEqual(N.friendsIn(words("Samet gel Samet'e bak Mehmet dur")), ['samet']);
  assert.deepStrictEqual(N.friendsIn(words('Samet gel Samet dur', 0.3)), []);
  assert.deepStrictEqual(N.friendsIn(words('emin misin emin ol bu zafer büyük zafer')), []);
});
test('misheard spellings of a known name are recognised with their endings', () => {
  const as = (w) => N.asName(w, ['samet']);
  assert.strictEqual(as('Sabit'), 'Samet');
  assert.strictEqual(as('sabitle'), "Samet'le");
  assert.strictEqual(as('sanet'), 'Samet');
  assert.strictEqual(as('samedi'), "Samet'i");
  assert.strictEqual(as("samit'in,"), "Samet'in,");
});
test('ordinary words that only look similar never become a name', () => {
  for (const w of ['bırak', 'bırakın', 'bura', 'burada', 'artı']) assert.strictEqual(N.asName(w, ['burak', 'bora', 'arda']), null, w);
  for (const w of ['gördüm', 'görsem', 'saatte', 'sayede', 'sanat', 'elinde', 'evine', 'sepet', 'sabitliyorum', 'zannet', 'Mehmet']) assert.strictEqual(N.asName(w, ['samet', 'görkem', 'emin']), null, w);
});
test('the same word repeated in one breath follows the approved one, a distant one does not', () => {
  const list = [{ from: 'Sabit', t: 10 }, { from: 'Sabit.', t: 12 }, { from: 'sabit', t: 300 }];
  assert.deepStrictEqual(N.agreed(list, ['a', 'b', 'a']).map((x) => x.t), [10, 12]);
});
test('a correctly heard name is not replaced by the second listening', () => {
  const C = require('../js/subcheck.js'), first = [{ text: 'yanıyorum', p: 0.78, ms: 1, me: 2 }, { text: 'Samet', p: 0.45, ms: 2, me: 3 }], d = { i: 1, n: 1, b: [{ w: 'Sabit', p: 0.9, s: 2, e: 3 }] };
  assert.strictEqual(C.askable(first, d, () => false, ['samet']), false);
  assert.strictEqual(C.askable(first, d, () => false, []), true);
});
test('after a pause the first subtitle word starts with the voice, whispers keep their time', () => {
  const S = require('../js/speech.js'), w = (s, e) => ({ s, e, ms: s, me: e, text: 'x' });
  const out = S.tighten([w(1.0, 2.0), w(2.0, 2.3), w(5.0, 5.4)], [[1.6, 2.4]]);
  assert.deepStrictEqual(out.map((x) => [x.s, x.e, x.ms]), [[1.6, 2.0, 1.6], [2.0, 2.3, 2.0], [5.0, 5.4, 5.0]]);
});
