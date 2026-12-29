'use strict';
// Sansur yarida kalip yeniden baslatilinca ordek sesi ve isaret ikinci kez konmaz, kufrun sesi yine bastan kisilir
const test = require('node:test'), assert = require('node:assert');
const { panel } = require('./flow-kit.test.js');

test('yarıda kalan sansür kaldığı yerden sürer: ördek ve işaret iki kez konmaz, ses yine kısılır', async (t) => {
  const say = {}; for (let i = 0; i < 46; i++) say[i] = 'ya siktir git buradan hemen şimdi çabuk';
  let fail = true, n = 0;
  const seen = [], k = await panel(t, { say, set: { censmute: true, censduck: true, censmark: true }, failCall: (c) => { if (!/^censorChunk/.test(c)) return false; n++; if (fail && n === 2) return 'ERR|deneme hatası'; seen.push(JSON.parse(c.slice(12, -1))); return false; } });
  const wait = async (f) => { for (let i = 0; i < 600 && !f(); i++) await new Promise((r) => setTimeout(r, 10)); assert.ok(f(), k.log().slice(-900)); };
  await k.$('censfind').onclick(); await wait(() => !k.$('censapply').disabled);
  await k.$('censapply').onclick();
  assert.equal(seen.length, 1); fail = false;
  await k.$('censapply').onclick();
  const all = seen.slice(1), redo = all.filter((x) => !x.ducks), rest = all.filter((x) => x.ducks), key = (x) => JSON.stringify(x.ranges);
  assert.ok(rest.length >= 1); assert.equal(redo.length, 1); assert.equal(key(redo[0]), key(seen[0]));
  assert.ok(redo[0].mute && !redo[0].mark); assert.ok(rest.every((x) => x.mark && key(x) !== key(seen[0])));
  await wait(() => /Sansür bitti|sesi kısılamadı/.test(k.log()));
});
