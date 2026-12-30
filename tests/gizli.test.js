'use strict';
// Cikti klasorundeki yardimci dosyalar gizlenir, kisinin ciktilari gorunur kalir; gizli dosyanin ustune yazilabilir
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), os = require('os'), path = require('path'), { execFileSync, execFile } = require('child_process');
const G = require('../js/gizli.js'), WIN = process.platform === 'win32';
const seen = ['A! #oyun.mp4', 'A! #oyun_kapak.jpg', 'Shorts başlıkları.txt', 'YouTube Shorts açıklaması.txt', 'Video altyazi.srt', 'kapak_1.png', 'notlarım.json', 'kapak.json'];
const helper = ['kaynak.json', 'shorts.json', 'A! #oyun_kapak.json', 'A! #oyun_kapak_kare.jpg', 'A! #oyun_kapak_resim.jpg', 'A! #oyun_kapak_kalip.png'];
const root = (t) => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'gizli ş_')); t.after(() => fs.rmSync(d, { recursive: true, force: true })); return d; };
const run = (args, ok) => execFile('attrib.exe', args, { windowsHide: true }, () => ok());
const hidden = (f) => /H/.test(execFileSync('attrib.exe', [f], { encoding: 'latin1' }).slice(0, 12));
test('yalnizca yardimci dosyalar secilir', () => {
  seen.forEach((n) => assert.equal(G.patternOf(n), '', n)); helper.forEach((n) => assert.ok(G.patternOf(n), n));
});
test('eski ciktilar gizlenir, ciktilar gorunur kalir, gereksiz ara dosya silinir', { skip: !WIN }, async (t) => {
  const d = root(t), s = path.join(d, 'Videom ığ', 'Shorts'); fs.mkdirSync(s, { recursive: true });
  seen.concat(helper, 'kisi__kare_1.json').forEach((n) => fs.writeFileSync(path.join(s, n), n));
  await G.make(fs, path, run, 1).sweep(d);
  helper.forEach((n) => assert.ok(hidden(path.join(s, n)), n)); seen.forEach((n) => assert.ok(!hidden(path.join(s, n)), n));
  assert.ok(!fs.existsSync(path.join(s, 'kisi__kare_1.json')));
});
test('gizli dosya yeniden yazilir, kisalinca eski yazi kalmaz, gizli kalir', { skip: !WIN }, async (t) => {
  const d = root(t), g = G.make(fs, path, run, 1), f = path.join(d, 'shorts.json'), pic = path.join(d, 'A_kapak.jpg');
  g.write(f, JSON.stringify({ items: ['uzun ığüşöç yazı'] })); g.write(pic, Buffer.from([1, 2, 3])); await g.flush();
  assert.ok(hidden(f)); assert.ok(!hidden(pic));
  g.write(f, '{"a":"ş"}'); await g.flush(); assert.equal(fs.readFileSync(f, 'utf8'), '{"a":"ş"}'); assert.ok(hidden(f));
  g.write(pic, Buffer.from([9])); assert.deepEqual([...fs.readFileSync(pic)], [9]);
});
