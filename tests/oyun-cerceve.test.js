'use strict';
// Hareketli urunler: her cercevenin cizimi var ve bozuk sayi icermez, her pahali urunun hareketi tanimli, islemciyi yormaz
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const rd = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), css = rd('css/oyun-canli.css');
const C = require('../js/oyun-cerceve.js'), D = require('../js/oyun-dukkan.js');
test('every frame in the shop has its own moving drawing without broken numbers', () => {
  const list = D.list('cerceve'); assert.ok(list.length >= 12);
  for (const x of list) { assert.ok(C.FRAMES.includes(x.id), x.id); const s = C.draw(x.id); assert.ok(s.length > 80 && !/NaN|undefined|Infinity/.test(s), x.id); }
});
test('every animation name used in the stylesheet is defined', () => {
  const all = css + rd('css/oyun-dukkan.css') + rd('index.html') + fs.readdirSync(path.join(__dirname, '../css')).map((f) => rd('css/' + f)).join('');
  const have = new Set([...all.matchAll(/@keyframes\s+([\w-]+)/g)].map((m) => m[1]));
  for (const m of css.matchAll(/animation:([^;}]+)/g)) for (const one of m[1].split(/,(?![^(]*\))/)) {
    const names = one.trim().split(/\s+/).filter((w) => /^[a-z]{2,}-[\w-]+$/.test(w) && !/^(ease|step|alternate|cubic)/.test(w));
    for (const n of names) assert.ok(have.has(n), n);
  }
});
test('every item that has a look also moves', () => {
  for (const s of ['masa', 'kart', 'tas', 'zar']) for (const x of D.list(s)) assert.ok(new RegExp(`\\.sk-${s}-${x.id}[ {]`).test(css), s + x.id);
  for (const x of D.list('unvan')) assert.ok(x.id === 'yok' || css.includes(`.un-${x.id}{`), x.id);
  const src = rd('js/oyun-cerceve.js').split('const EXTRA = {')[1];
  for (const s of ['sapka', 'gozluk', 'kiyafet']) for (const x of D.list(s).slice(9, 16)) assert.ok(new RegExp(`[ {]${x.id}: `).test(src), x.id);
});
test('reduced motion is respected', () => assert.match(css, /prefers-reduced-motion/));
test('the face of the player is a new node every time: the frame shelf shows it in every box', () => {
  const node = () => ({ style: {}, setAttribute() {}, append() {}, appendChild() {} }), w = { document: { createElement: node, createElementNS: node } };
  w.window = w; require('vm').runInNewContext(rd('js/oyun-cizim.js'), w);
  assert.notStrictEqual(w.ACOCIZIM.face('you'), w.ACOCIZIM.face('you'));
});
