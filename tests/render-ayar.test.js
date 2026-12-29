'use strict';
// Disa aktarma: kalite / fps secimi Premiere'in hazir ayarina dogru yazilir, secim yoksa videonun kendi boyu ve fps'i korunur
const test = require('node:test'), assert = require('node:assert');
const R = require('../js/render.js');
const hd = { w: 1920, h: 1080, fps: 60 };
test('plan: nothing chosen keeps the video as it is', () => {
  const p = R.plan(hd, 0, 0);
  assert.deepEqual([p.w, p.h, p.fps, p.sized, p.timed, p.mbit], [1920, 1080, 60, false, false, 20]);
});
test('plan: size follows the short side, also for vertical video, and stays even', () => {
  assert.deepEqual([R.plan(hd, 1440, 0).w, R.plan(hd, 1440, 0).h], [2560, 1440]);
  assert.deepEqual([R.plan({ w: 1080, h: 1920, fps: 30 }, 720, 0).w, R.plan({ w: 1080, h: 1920, fps: 30 }, 720, 0).h], [720, 1280]);
  for (const side of R.SIDES) for (const [w, h] of [[1918, 1078], [2560, 1080], [1000, 1000]]) { const p = R.plan({ w, h, fps: 30 }, side, 30); assert.ok(p.w % 2 === 0 && p.h % 2 === 0); }
});
test('plan: 59.94 already counts as 60; unknown values are ignored', () => {
  assert.equal(R.plan({ w: 1920, h: 1080, fps: 59.94 }, 0, 60).timed, false);
  const p = R.plan(hd, 999, 25); assert.deepEqual([p.sized, p.timed], [false, false]);
});
const par = (name, val, arb) => `<ExporterParam ObjectID="1"><ParamIsDisabled>true</ParamIsDisabled><ParamValue>${val}</ParamValue>${arb ? `<ParamArbData Encoding="base64" Checksum="546147725">${arb}</ParamArbData>` : ''}<ParamIdentifier>${name}</ParamIdentifier></ExporterParam>`;
const b64 = (n) => { const b = Buffer.alloc(4); b.writeInt32LE(n, 0); return b.toString('base64'); };
const epr = '<x> ' + par('ADBEVideoTargetBitrate', '10.') + par('ADBEVideoMaxBitrate', '12.') + par('ADBEVideoMatchSource', '0', b64(0x7f)) + par('ADBEVideoWidth', 1) + par('ADBEVideoHeight', 2) + par('ADBEVideoFPS', 3) + par('ADBEVideoMPEGProfileLevel', 41) + '</x>';
const read = (xml, name, tag) => xml.split('</ExporterParam>').find((x) => x.includes(`>${name}<`)).match(new RegExp(`<${tag}[^>]*>([^<]*)<`))[1];
test('patch: size and fps are written and only their "same as source" boxes are cleared', () => {
  const x = R.patch(epr, R.plan(hd, 720, 30));
  assert.deepEqual(['ADBEVideoWidth', 'ADBEVideoHeight', 'ADBEVideoFPS'].map((n) => read(x, n, 'ParamValue')), ['1280', '720', String(254016000000 / 30)]);
  assert.equal(Buffer.from(read(x, 'ADBEVideoMatchSource', 'ParamArbData'), 'base64').readInt32LE(0), 0x7f & ~5);
  assert.equal(read(x, 'ADBEVideoWidth', 'ParamIsDisabled'), 'false');
});
test('checksum: same numbers as in the presets that ship with Premiere, and it is rewritten with the boxes', () => {
  for (const [b, n] of [[[0x7f, 0, 0, 0], 546147725], [[0x7f, 1, 0, 0], 538676621], [[0x5f, 0x10, 0, 0], 3907620237], [[0x6e, 0, 0, 0], 3532492173], [[0, 0, 0, 0], 2374864269]]) assert.equal(R.checksum(b), n);
  const x = R.patch(epr, R.plan(hd, 720, 30)), sum = +x.match(/Checksum="(\d+)"/)[1];
  assert.equal(sum, R.checksum(Buffer.from(read(x, 'ADBEVideoMatchSource', 'ParamArbData'), 'base64')));
});
test('asked: a video that came out in another size or fps is noticed', () => {
  const p = R.plan(hd, 720, 30);
  assert.ok(R.asked({ w: 1280, h: 720, fps: 30 }, p)); assert.ok(R.asked({ w: 1280, h: 720, fps: 0 }, p)); assert.ok(R.asked({ w: 1920, h: 1080, fps: 59.94 }, R.plan(hd, 0, 0)));
  assert.ok(!R.asked({ w: 1920, h: 1080, fps: 30 }, p)); assert.ok(!R.asked({ w: 1280, h: 720, fps: 60 }, p));
});
test('patch: nothing chosen changes only the bitrate; an unknown preset gives nothing', () => {
  const x = R.patch(epr, R.plan(hd, 0, 0));
  assert.equal(read(x, 'ADBEVideoMatchSource', 'ParamArbData'), b64(0x7f)); assert.equal(read(x, 'ADBEVideoWidth', 'ParamValue'), '1');
  assert.equal(R.patch('<x/>', R.plan(hd, 720, 30)), '');
});
