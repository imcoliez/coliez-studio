const test = require('node:test'), assert = require('node:assert');
const Y = require('../js/botstyle.js');
const after = (list, st) => list.reduce((s, t) => Y.learn(s, t), st || null);

test('it slowly picks up how the person speaks', () => {
  assert.deepStrictEqual(Y.lines(after(['aga naber'])), []);
  const some = after(['aga naber', 'nasıl gidiyo', 'şunu yap agam']);
  assert.match(Y.lines(some)[0], /arada bir "aga"/);
  const often = after(Array(8).fill('aga bu niye oluyo'));
  assert.match(Y.lines(often)[0], /çoğu cevabında bir kez "aga"/);
  assert.ok(Y.lines(often)[1]);
});
test('a new habit replaces the old one', () => {
  const st = after(Array(200).fill('kanka naber'), after(Array(50).fill('aga naber')));
  assert.strictEqual(Y.call(st).word, 'kanka');
});
test('formal people, swear words and look-alikes teach nothing', () => {
  const st = after(['Merhaba, nasılsınız?', 'ağaç nerede', 'salak mısın', 'lan', 'abiye elbise', 'usulca']);
  assert.deepStrictEqual([Y.lines(st), Y.call(st)], [[], null]);
  assert.strictEqual(Y.dress('Selam! Ne var?', st, 0), 'Selam! Ne var?');
});
test('ready answers use the same word once, at a natural place', () => {
  const st = after(Array(8).fill('aga naber'));
  assert.strictEqual(Y.dress('Selam! Ne var?', st, 0), 'Selam aga! Ne var?');
  assert.strictEqual(Y.dress('Selam aga! Ne var?', st, 0), 'Selam aga! Ne var?');
  assert.strictEqual(Y.dress('Ne var ne yok?', st, 0), 'Ne var ne yok?');
  assert.strictEqual(Y.dress('Selam! Ne var?', st, 0.99), 'Selam! Ne var?');
});
test('broken saved data is ignored', () => {
  for (const bad of [null, [], 'x', { n: 'a', calls: { __proto__: 3, küfür: 9 } }]) assert.deepStrictEqual(Y.lines(bad), []);
});
