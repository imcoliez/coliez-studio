'use strict';
// Fare kalabaligi: yalnizca edit surerken acilir, bitince / panel kapaninca kapanir, acilamazsa israr etmez
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), { EventEmitter } = require('events');
const F = require('../js/fareler.js');
function world() {
  const w = { going: false, on: true, all: [] };
  w.c = F.make({ on: () => w.on, going: () => w.going, labels: () => F.TR, start: () => { const p = Object.assign(new EventEmitter(), { sent: '', over: false }); p.stdin = { on() {}, write: (s) => { p.sent += s; }, end: () => { p.over = true; } }; w.all.push(p); return p; } });
  return w;
}
test('kisa iste acilmaz, uzun iste bir kez acilir, is bitince kapanir', () => {
  const w = world(); w.going = true; w.c.tick(0); w.going = false; w.c.tick(1); assert.equal(w.all.length, 0);
  w.going = true; [2, 3, 4, 5].forEach(w.c.tick); assert.equal(w.all.length, 1);
  const job = JSON.parse(w.all[0].sent); assert.equal(job.sayi, 50); assert.ok(w.all[0].sent.endsWith('\n') && job.etiketler.length > 20);
  w.going = false; w.c.tick(6); assert.ok(w.all[0].over && !w.c.isOpen());
  w.all[0].emit('close', 0); w.going = true; w.c.tick(7); w.c.tick(8); assert.equal(w.all.length, 2);
  w.on = false; w.c.tick(9); assert.ok(w.all[1].over, 'ayardan kapatinca hemen gider');
});
test('Goster on saniye surer; acilamayan surec surekli denenmez', () => {
  const w = world(); w.on = false; w.c.show(1000); assert.ok(w.c.isOpen()); w.c.tick(10900); assert.ok(w.c.isOpen()); w.c.tick(11001); assert.ok(!w.c.isOpen());
  const b = world(); b.going = true; for (let i = 0; i < 20; i++) { b.c.tick(i); if (b.c.isOpen()) b.all[b.all.length - 1].emit('close', 1); }
  assert.equal(b.all.length, 2);
});
test('kapali gelir, yalnizca kullanici isaretlerse acilir', () => {
  [null, undefined, '', '0'].forEach((v) => assert.equal(F.isOn(v), false)); assert.equal(F.isOn('1'), true);
  assert.ok(!/id="fr_on"[^>]*checked/.test(fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8')));
});
test('iki dilde ayni sayida, kisa ve ayri etiket var; panele bagli', () => {
  assert.equal(F.TR.length, F.EN.length); [F.TR, F.EN].forEach((l) => { assert.equal(new Set(l).size, l.length); l.forEach((x) => assert.ok(x.length <= 20, x)); });
  const h = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
  assert.ok(h.indexOf('js/fareler.js') > h.indexOf('js/oyun-is.js') && /id="fr_on"/.test(h) && /id="fr_show"/.test(h));
});
