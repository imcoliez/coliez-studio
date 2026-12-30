// Hic edit bilmeyen biri icin: sayfalardaki yazilarda meslek dili olmaz, az kullanilan ayarlar kapali durur, her yazinin Ingilizcesi vardir.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const html = read('index.html');
const body = html.slice(html.indexOf('<div class="tabpane"'), html.indexOf('<div class="dock">')).replace(/<script[\s\S]*?<\/script>|<svg[\s\S]*?<\/svg>|<!--[\s\S]*?-->/g, '');
const texts = [...body.matchAll(/>([^<>]+)</g)].map((m) => m[1].trim()).filter(Boolean);

test('sayfalarda meslek dili yok', () => {
  const bad = texts.filter((t) => /\b(track|marker|sequence|ripple|crossfade|LUFS|dB|whisper|render|timeline|eşik|manuel|önbellek|motor|oynatma kafası)/i.test(t) && t !== '-40 dB' && !/^Motor: /.test(t));
  assert.deepEqual(bad, []);
});

test('panelin eski tarayicisinda calismayan :has() kullanilmaz', () => { for (const f of ['index.html', ...fs.readdirSync(path.join(__dirname, '../css')).map((x) => 'css/' + x)]) assert.ok(!read(f).includes(':has('), f); });

test('ince ayarlar kapali acilir, calisirken cay sayaci yazmaz', () => {
  for (const m of html.matchAll(/<details([^>]*)><summary>(Daha fazla ayar|Uzman ayarları|Görünüm)<\/summary>/g)) assert.ok(!/\bopen\b/.test(m[1]), m[0]);
  assert.equal(/btiryaki/.test(html + read('js/mascotlife.js')), false);
});

test('yeni yazilarin Ingilizcesi var', () => {
  const { EN } = require('../js/i18n.js');
  const miss = texts.filter((t) => /[a-zçğıöşü]{3}/i.test(t) && !EN[t] && !EN[t.replace(/&amp;/g, "&")]);
  assert.deepEqual(miss.filter((t) => /(Daha fazla ayar|Nasıl|Hangi|Kesilecek|satır)/.test(t)), []);
  assert.ok(miss.length < 60, miss.join(' | '));
});

test('Shorts kapagi anahtari Shorts cikar adiminin hemen altinda, adim listesinin icindedir', () => {
  const steps = html.split('id="all_steps"')[1].split('</details>\n      <div class="adim">'.replace('\n', html.includes('\r\n') ? '\r\n' : '\n'))[0];
  assert.match(steps, /id="all_shorts"[^\n]*\n\s*<div id="all_shortsopts"[^\n]*id="all_shcover"/);
});

test('is surerken ve ilk adimlarda teknik soz gecmez, dar panelde level sayisi kirpilmaz', () => {
  const warn = [...html.matchAll(/class="lockwarn">([^<]*)</g)].map((m) => m[1]);
  assert.equal(warn.length, 2); warn.forEach((w) => assert.ok(!/sequence|timeline/i.test(w), w));
  assert.ok(!/(?:Bu sequence zaten|Önce videonun sequence)/.test(read('js/allinone.js') + read('js/main.js') + read('js/home.js')));
  assert.match(html, /\.chcard \.chvit-lv b\{white-space:normal;overflow:visible\}/);
});
