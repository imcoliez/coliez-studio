'use strict';
// En iyi anlar listesi: oyun adi duzeltilince yanlis adla yazilmis liste yeniden kullanilmaz, ayni adla model bir kez calisir
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path'), vm = require('vm');
const SRC = fs.readFileSync(path.join(__dirname, '../js/moments.js'), 'utf8');

test('moments are made again only when they were written for another game', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'anlar_')), games = [];
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const P = { llama: () => 'l', llm: () => 'm', mainPy: () => 'p', script: (x) => x };
  const win = { ACF: { T: (x) => x, log() {}, outDir: () => dir }, ACTOOLS: { momentLines: () => [{ s: 0, e: 2 }, { s: 3, e: 5 }, { s: 6, e: 8 }] },
    ACSTUDIO: { P, run: async (py, a) => { games.push(JSON.parse(fs.readFileSync(a[2], 'utf8')).game); fs.writeFileSync(a[4], JSON.stringify({ items: [{ ilk: 0, vurus: 1, son: 2, puan: 90, olay: 'o', tur: 't' }] })); } } };
  const sb = { window: win, document: { getElementById: () => null }, require };
  vm.createContext(sb); vm.runInContext(SRC, sb);
  const find = (game) => win.ACMOMENTS.find({ words: [{ s: 0, e: 1, text: 'bir' }], clips: [{ media: 'v', start: 0, end: 20, inPoint: 0 }], game });
  await find('Warband'); await find('Warband');
  assert.deepStrictEqual(games, ['Warband']);
  await find('Moon Sweepers');
  assert.deepStrictEqual(games, ['Warband', 'Moon Sweepers']);
  await find('');
  await find('Moon Sweepers');   // adsiz liste kimseyi yanlis anlatmaz: yeniden kullanilir
  assert.deepStrictEqual(games, ['Warband', 'Moon Sweepers', '']);
});
test('a crash of the text model is remembered as failed until a search works again', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'anlar_'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  let crash = true;
  const win = { ACF: { T: (x) => x, log() {}, outDir: () => dir }, ACTOOLS: { momentLines: () => [{ s: 0, e: 2 }] },
    ACSTUDIO: { P: { llama: () => 'l', llm: () => 'm', mainPy: () => 'p', script: (x) => x }, run: async (py, a) => { if (crash) throw new Error('çöktü'); fs.writeFileSync(a[4], JSON.stringify({ items: [{ ilk: 0, vurus: 0, son: 0, puan: 90, olay: 'o', tur: 't' }] })); } } };
  const sb = { window: win, document: { getElementById: () => null }, require };
  vm.createContext(sb); vm.runInContext(SRC, sb);
  const find = () => win.ACMOMENTS.find({ words: [{ s: 0, e: 1, text: 'bir' }], clips: [{ media: 'v', start: 0, end: 20, inPoint: 0 }], game: '' });
  assert.strictEqual(await find(), null);
  assert.strictEqual(win.ACMOMENTS.failed(), true);
  crash = false;
  assert.strictEqual((await find()).length, 1);
  assert.strictEqual(win.ACMOMENTS.failed(), false);
});

// 2026-12-28: basa fragman konunca butun video yapay zekaya ikinci kez okutuluyordu (10 dk) ve fragmana giren anlar Shorts'tan dusuyordu
test('after the teaser the same moments are completed, not searched again, and point into the video itself', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'anlar_')), asked = [];
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const win = { ACF: { T: (x) => x, log() {}, outDir: () => dir, S: { resolveLang: () => 'tr' } }, ACTOOLS: { momentLines: (ws) => ws.map((w) => ({ s: w.s, e: w.e, t: w.text })) },
    ACSTUDIO: { P: { llama: () => 'l', llm: () => 'm', mainPy: () => 'p', script: (x) => x }, run: async (py, a) => {
      const q = JSON.parse(fs.readFileSync(a[2], 'utf8')); asked.push(q);
      const items = q.items || [{ ilk: 1, vurus: 2, son: 3, puan: 90, olay: 'o', tur: 'komik', giris: 80 }];
      fs.writeFileSync(a[4], JSON.stringify({ items: items.map((m) => (q.neden ? Object.assign({}, m, { neden: 'iyi' }) : m)), acilis: q.giris ? 30 : undefined }));
    } } };
  const sb = { window: win, document: { getElementById: () => null }, require };
  vm.createContext(sb); vm.runInContext(SRC, sb);
  const word = (i, off) => ({ s: i * 10 + off, e: i * 10 + 5 + off, text: 'k' + i, ms: i * 10, media: 'v' });
  const base = [0, 1, 2, 3, 4].map((i) => word(i, 0));
  const one = await win.ACMOMENTS.find({ words: base, clips: [{ media: 'v', start: 0, end: 60, inPoint: 0 }], quick: true, whys: 5 });
  assert.deepStrictEqual([one[0].s, one[0].hit, one[0].open, win.ACMOMENTS.opening(), asked[0].neden, asked[0].covers], [10, 20, 80, 30, 0, 0]);
  // vurucu soz (20-25) basa kondu: videonun tamami 5 sn kaydi
  const clips = [{ media: 'v', start: 0, end: 5, inPoint: 20 }, { media: 'v', start: 5, end: 65, inPoint: 0 }];
  const two = await win.ACMOMENTS.find({ words: [Object.assign(word(2, 0), { s: 0, e: 5 })].concat([0, 1, 2, 3, 4].map((i) => word(i, 5))), clips, whys: 5 });
  assert.strictEqual(asked.length, 2);
  assert.deepStrictEqual(asked[1].items.map((x) => x.vurus), [2]);
  assert.deepStrictEqual([two[0].s, two[0].hit, two[0].e, two[0].why], [15, 25, 40, 'iyi']);
  await win.ACMOMENTS.find({ words: base, clips, whys: 5 });
  assert.strictEqual(asked.length, 2);
});
