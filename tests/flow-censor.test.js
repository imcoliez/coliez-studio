'use strict';
// Sansur yarida kalip yeniden baslatilinca ordek sesi ve isaret ikinci kez konmaz, kufrun sesi yine bastan kisilir
const test = require('node:test'), assert = require('node:assert');
const { panel } = require('./flow-kit.test.js');

const setup = async (t) => {
  const say = {}; for (let i = 0; i < 46; i++) say[i] = 'ya siktir git buradan hemen şimdi çabuk';
  let n = 0;
  const seen = [], k = await panel(t, { say, set: { censmute: true, censduck: true, censmark: true }, failCall: (c) => { if (!/^censorChunk/.test(c)) return false; n++; if (n === 2) return 'ERR|deneme hatası'; seen.push(JSON.parse(c.slice(12, -1))); return false; } });
  const wait = async (f) => { for (let i = 0; i < 600 && !f(); i++) await new Promise((r) => setTimeout(r, 10)); assert.ok(f(), k.log().slice(-900)); };
  await k.$('censfind').onclick(); await wait(() => !k.$('censapply').disabled);
  await k.$('censapply').onclick(); assert.equal(seen.length, 1);
  return { k, seen, again: async () => { await k.$('censapply').onclick(); await wait(() => /Sansür bitti|sesi kısılamadı/.test(k.log())); } };
};
const twice = (seen, on) => { const l = seen.filter(on).flatMap((x) => x.ranges.map(String)); return l.length - new Set(l).size; };

test('yarıda kalan sansür kaldığı yerden sürer: ördek ve işaret iki kez konmaz, ses yine kısılır', async (t) => {
  const { seen, again } = await setup(t); await again();
  assert.equal(twice(seen, (x) => x.ducks), 0); assert.equal(twice(seen, (x) => x.mark), 0);
  const all = seen.slice(1).flatMap((x) => x.ranges.map(String));
  assert.ok(seen.slice(1).every((x) => x.mute)); assert.equal(new Set(all).size, 46);
  assert.equal(new Set(seen.filter((x) => x.ducks).flatMap((x) => x.ranges.map(String))).size, 46);
});
test('iki deneme arasında kelime ya da seçenek değişse de aynı yere ikinci ördek ve işaret konmaz', async (t) => {
  const { k, seen, again } = await setup(t);
  k.set({ censmark: false }); k.$('censlist').querySelectorAll('input').forEach((x, i) => { if (i === 30) { x.checked = false; if (x.onchange) x.onchange(); } });
  await again();
  assert.equal(twice(seen, (x) => x.ducks), 0); assert.ok(seen.slice(1).every((x) => !x.mark && x.mute));
});
