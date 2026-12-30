'use strict';
// Hangi baslik tuttu: gercek fark bulunur, tesaduf ve eski / sevilen oyunun payi ortak yan sanilmaz
const test = require('node:test'), assert = require('node:assert/strict');
const { study, forWriter, TRAITS } = require('../js/baslik.js');
const DAY = 86400, NOW = 3000 * DAY;
const list = (n, f) => Array.from({ length: n }, (_, i) => Object.assign({ id: 'v' + i, t: NOW - (i + 10) * DAY }, f(i)));
const has = (t) => TRAITS.filter((x) => x[1](t)).map((x) => x[0]);

test('basligin yazilisindaki ozellikler dogru taninir', () => {
  assert.deepEqual(has('Köyü yağmaladık! - Warband #4'), ['kisa', 'unlem', 'ben', 'bolum']);
  assert.deepEqual(has('KRALI ÖLDÜRMEK Mİ? | Mount & Blade: Warband Viking Conquest'), ['soru', 'buyuk']);
  assert.ok(!has("GTA 5'te araba").includes('sayi')); assert.ok(has("GTA 5'te 10.000 dolara yat").includes('sayi'));
  assert.ok(has('Evi yaktım (tek başıma)').includes('parantez')); assert.ok(!has('Bana yardım edin').includes('ben'));
});
test('soru soran basliklar iki kat izlenmisse bulunur', () => {
  const s = study(list(60, (i) => ({ baslik: i % 3 ? 'Köyde gezinti ' + i : 'Bu köy kimin ' + i + '?', izlenme: (i % 3 ? 100 : 210) + (i * 7) % 20 })), NOW);
  const q = s.good.find((x) => x.key === 'soru');
  assert.ok(q && q.pct > 70 && q.pct < 130, JSON.stringify(s.good)); assert.equal(q.n, 20);
  assert.ok(s.best.length === 6 && s.best.every((x) => x.v.baslik.includes('?')));
  assert.ok(forWriter(s).ipucu.some((x) => /soru/.test(x)));
});
test('sevilen bir oyunun butun videolari unlemliyse pay unleme yazilmaz', () => {
  const s = study(list(80, (i) => ({ baslik: i < 40 ? 'Kale aldık! ' + i : 'Kale aldık ' + i, izlenme: (i < 40 ? 1000 : 100) + (i * 13) % 30 })), NOW);
  assert.deepEqual(s.good.filter((x) => x.pct > 40), []);
});
test('rastgele sayilardan ortak yan uydurulmaz', () => {
  let x = 7, wrong = 0; const r = () => (x = (x * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 200; k++) { const s = study(list(60, () => ({ baslik: `Gün ${r() < 0.5 ? 'bitti' : 'aldık'}${r() < 0.5 ? '!' : ''}${r() < 0.3 ? '?' : ''}`, izlenme: Math.round(Math.exp(4 + 1.2 * (r() + r() + r() - 1.5))) })), NOW); wrong += s.good.length + s.bad.length ? 1 : 0; }
  assert.ok(wrong <= 24, `${wrong} / 200`);
});
test('az video, sayisi gizli ya da cok yeni video, bos kanal', () => {
  assert.equal(study(list(19, () => ({ baslik: 'a', izlenme: 5 })), NOW).enough, false);
  assert.equal(study(list(30, (i) => ({ baslik: 'a', izlenme: i < 15 ? null : 5 })), NOW).n, 15);
  assert.equal(study(Array.from({ length: 30 }, () => ({ baslik: 'a', izlenme: 5, t: NOW - DAY })), NOW).n, 0);
  assert.equal(study(undefined, NOW).n, 0);
  const flat = study(list(30, () => ({ baslik: 'aynı', izlenme: 0 })), NOW); assert.deepEqual([flat.good, flat.bad, flat.best], [[], [], []]);
});
