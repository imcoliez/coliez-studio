const test = require('node:test'), assert = require('node:assert');
const S = require('../js/speech.js'), C = require('../js/cursefix.js');
const rules = S.parseRules(S.DEFAULT_LIST + '\n' + S.INSULT_LIST);
const seg = (list) => ({ s: 0, e: list.length, words: list.map(([w, p], i) => ({ w, p, s: i * 0.4, e: i * 0.4 + 0.35 })) });
const one = (word, p) => C.suspects([seg([['oğlum', 1], [word, p], ['gel', 1]])], rules)[0];

test('starred curses become the full word that fits the audio', () => {
  const x = one('s**erim,', 0.4);
  assert.deepStrictEqual([x.star, x.to.includes('sikerim')], [true, true]);
  const scores = x.to.map((t) => (t === 'sikerim' ? -3 : -12));
  assert.strictEqual(C.choose(x, scores, rules).text, 'sikerim,');
});
test('a starred word stays starred when two different curses fit equally well', () => {
  const x = one('p***', 0.3);
  if (x) assert.strictEqual(C.choose(x, x.to.map(() => -5), rules), null);
});
test('a new curse is written only when the audio clearly prefers it', () => {
  const x = one('sıktir', 0.4);
  assert.ok(x.to.includes('siktir'));
  const weak = [-5].concat(x.to.map(() => -4)), strong = [-9].concat(x.to.map((t) => (t === 'siktir' ? -3 : -12)));
  assert.strictEqual(C.choose(x, weak, rules), null);
  assert.strictEqual(C.choose(x, strong, rules).text, 'siktir');
});
test('words that do not exist are only a misspelt curse: fixed without asking the audio', async () => {
  const r = await C.run([seg([['Orospi', 0.7], ['çocuğu', 1], ['amınakoyim.', 0.9]])], 'a', 0, rules, async () => { throw new Error('sorulmamalı'); });
  assert.strictEqual(r.segs[0].t, 'Orospu çocuğu amına koyim.');
});
test('certain and everyday words are never questioned', () => {
  assert.strictEqual(one('sıkıntı', 0.95), undefined);
  assert.strictEqual(one('Bak', 0.3), undefined);
  assert.strictEqual(one('amına', 0.9), undefined);
});
test('scattered "amına koyayım" is joined, word times stay inside the old ones', () => {
  const segs = [seg([['Ama', 0.38], ['ne', 0.9], ['koyup', 0.6], ['nereye', 0.9]])], x = C.suspects(segs, rules)[0];
  assert.strictEqual(x.n, 3);
  assert.strictEqual(C.line(segs, x).texts[1], 'Amına koyayım nereye');
  const ws = C.apply(segs, [C.choose(x, [-12, -3, -5, -6], rules)])[0].words;
  assert.deepStrictEqual(ws.map((w) => w.w), ['Amına', 'koyayım', 'nereye']);
  assert.ok(ws[0].s === 0 && ws[0].e <= ws[1].s + 1e-9 && Math.abs(ws[1].e - 1.15) < 1e-9 && ws[2].s > 1.15);
});
test('run: nothing changes when the audio cannot be compared', async () => {
  const segs = [seg([['s**k', 0.4]])];
  assert.strictEqual(await C.run(segs, 'a', 0, rules, async () => null), null);
  assert.strictEqual((await C.run([seg([['merhaba', 0.9]])], 'a', 0, rules, async () => { throw new Error('x'); })).picks.length, 0);
});
test('"mal" meaning goods is not an insult', () => {
  const f = (t) => S.findProfane(t.split(' ').map((w, i) => ({ text: w, s: i * 0.3, e: i * 0.3 + 0.25 })), rules);
  assert.ok(!f('çok mal var lan')[1] && !f('bu malı mal satmak lazım').some(Boolean));
  assert.ok(f('ne mal adamsın')[1]);
});
