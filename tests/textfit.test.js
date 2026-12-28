'use strict';
// Shorts yazisi kenardan tasmaz: uzun kelime, buyuk yazi boyu, uzun bitis yazisi (2026-12-28 'yazi yarim kaliyor')
const test = require('node:test'), assert = require('node:assert');
const F = require('../js/textfit.js'), S = require('../js/speech.js'), X = require('../js/tools-core.js');
const sizes = (ass) => ass.split(/\r?\n/).filter((l) => /^Dialogue/.test(l)).map((l) => +(l.match(/\\fs(\d+)/) || [])[1] || 0);
const line = (text) => ({ s: 0, e: 1, text, words: text.split(' ').map((t, i, a) => ({ s: i / a.length, e: (i + 1) / a.length, text: t })) });
const LONG = 'gerçekleştiremeyeceklerimizdenmişsiniz';

test('a text that fits keeps its size', () => {
  assert.strictEqual(F.fit(['evet', 'aga'], { size: 100, width: 900 }), 100);
});
test('a long word is made small enough for the screen, with room for the growing word', () => {
  for (const grow of [1, 1.18]) {
    const s = F.fit([LONG], { size: 200, width: 840, pad: 20, grow });
    assert.ok(F.guess(LONG) * s * grow <= 820 && s > 10, String(s));
  }
});
test('too many rows make the text smaller', () => {
  const ws = Array(12).fill('muhtemelen'), o = { size: 120, width: 840 };
  assert.ok(F.fit(ws, Object.assign({ lines: 3 }, o)) < F.fit(ws, o));
});
test('every subtitle style shrinks only the line that does not fit', () => {
  for (const preset of Object.keys(S.ASS_PRESETS)) {
    const got = (t) => sizes(S.buildAss([line(t)], { w: 1080, h: 1920, preset, size: 1.3, lang: 'tr' }));
    assert.ok(got(LONG).every((x) => x > 0), preset);
    assert.ok(got('bak').every((x) => x === 0), preset);
  }
});
test('the heading, the channel text and the closing text stay inside', () => {
  const o = { w: 1080, h: 1920, dur: 5, endSize: 160 };
  assert.ok(sizes(X.overlayAss(Object.assign({ hook: LONG, wm: LONG + ' ' + LONG + ' ' + LONG, end: LONG }, o))).every((x) => x > 0));
  assert.ok(sizes(X.overlayAss(Object.assign({ hook: 'VAY BE!', wm: 'kanal', end: 'Abone ol' }, o))).every((x) => x === 0));
});
