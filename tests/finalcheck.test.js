// node --test tests/finalcheck.test.js
const test = require('node:test'), assert = require('node:assert/strict');
const F = require('../js/finalcheck.js'), R = require('../js/render.js'), B = require('../js/batch.js'), { makePremiere } = require('./flow-premiere.test.js');

test('gaps: empty stretches and stretches with sound but no picture are told apart', () => {
  const g = F.gaps([{ k: 'v', c: [[0, 5], [7, 10], [12, 20]] }, { k: 'a', c: [[0, 5], [7, 20]] }], 30);
  assert.deepEqual(g, { empty: [[5, 7]], dark: [[10, 12]] });
  assert.deepEqual(F.gaps([{ k: 'v', c: [[0, 5], [5.01, 9]] }, { k: 'a', c: [[0, 9]] }], 30), { empty: [], dark: [] });
  assert.deepEqual(F.gaps([{ k: 'a', c: [[0, 5]] }], 30), { empty: [], dark: [] });
  assert.deepEqual(F.gaps([{ k: 'v', c: [[0, 4], [9, 12]] }, { k: 'a', c: [[0, 6], [9, 12]] }], 30), { empty: [[6, 9]], dark: [[4, 6]] });
});
test('Premiere side: closing gaps keeps clip lengths, picture and sound together, markers follow', () => {
  const W = makePremiere({ durOf: () => 10 }), q = W.newSeq('v', ['C:\\k\\a.mp4', 'C:\\k\\b.mp4', 'C:\\k\\c.mp4']);
  for (const t of [q.videoTracks[0], q.audioTracks[0]]) { t.clips[1].s += 2; t.clips[1].e += 2; t.clips[2].s += 5; t.clips[2].e += 5; }
  q.marks.push({ s: 13, e: 14 }, { s: 5 });
  assert.equal(String(W.eval(`toolCloseGaps(${JSON.stringify({ seqId: q.sequenceID, gaps: [[10, 12], [22, 25]] })})`)), 'OK|2|4');
  for (const t of [q.videoTracks[0], q.audioTracks[0]]) assert.deepEqual(t.clips.map((c) => [c.s, c.e].map((v) => +v.toFixed(6))), [[0, 10], [10, 20], [20, 30]]);
  assert.deepEqual(q.marks.map((m) => m.s).sort((a, b) => a - b), [5, 11]);
  assert.deepEqual(JSON.parse(String(W.eval('toolSpans()'))).tracks[0].c, [[0, 10], [10, 20], [20, 30]]);
  q.videoTracks[0].locked = true;
  assert.match(String(W.eval(`toolCloseGaps(${JSON.stringify({ seqId: q.sequenceID, gaps: [[1, 2]] })})`)), /^ERR\|Kilitli/);
});
test('Premiere side: a very short missing picture is filled, muted words are not heard', () => {
  const W = makePremiere({ durOf: () => 10 }), q = W.newSeq('v', ['C:\\k\\a.mp4', 'C:\\k\\b.mp4']), v = q.videoTracks[0];
  v.clips[0].e = 9.8;
  assert.equal(String(W.eval(`toolFillDark(${JSON.stringify({ seqId: q.sequenceID, gaps: [[9.8, 10]] })})`)), 'OK|1');
  assert.equal(v.clips[0].e, 10);
  q.audioTracks[0].clips[0].comps[0][1][1].keys = [[2, 0.17], [2.01, 0], [2.5, 0], [2.51, 0.17]];
  assert.equal(String(W.eval(`toolHeard(${JSON.stringify({ seqId: q.sequenceID, media: ['C:/k/a.mp4', 'C:/k/b.mp4'], at: [2.2, 3, 12] })})`)), 'OK|0,1,1');
});
test('render: the best ready made H.264 preset is chosen in any language folder', () => {
  const join = (a, b) => a + '/' + b;
  assert.equal(R.choosePreset([{ dir: '4D4F4F56_41', files: ['01 - Match Source - High bitrate.epr'] }, { dir: '4E49434B_48323634', files: ['00 - Match Source - High bitrate.epr', '01 - Match Source - High bitrate.epr'] }], join), '4E49434B_48323634/01 - Match Source - High bitrate.epr');
  assert.equal(R.choosePreset([{ dir: 'X_48323634', files: ['YouTube 1080p HD.epr'] }], join), 'X_48323634/YouTube 1080p HD.epr');
  assert.equal(R.choosePreset([], join), '');
});
test('render check: loudness json and black parts (fades at both ends are fine)', () => {
  assert.equal(R.parseLoud('x\n{\n"input_i" : "-20.10",\n"input_tp" : "-3.0"\n}\n').input_i, '-20.10');
  assert.equal(R.parseLoud('{"input_i" : "-inf"}'), null);
  assert.equal(R.parseLoud('yok'), null);
  const b = R.parseBlack('black_start:0 black_end:1.5 black_duration:1.5\nblack_start:50 black_end:53 x\nblack_start:98.4 black_end:100');
  assert.deepEqual(R.badBlack(b, 100), [[50, 53]]);
});
test('batch: a video is rendered unless it was stopped or could not be processed', () => {
  assert.equal(B.canRender({ stopped: false, fatal: false, bad: 1 }), true);
  assert.equal(B.canRender({ stopped: true, fatal: true }), false);
  assert.equal(B.canRender(null), false);
  assert.equal(B.summary([{ ok: true }, { ok: false }], (x) => x), '1 / 2 video tamam');
});
test('Premiere side: linked sound that already moved with the picture is not moved twice; a disabled clip is not a gap', () => {
  const make = () => {
    const W = makePremiere({ durOf: () => 10 }), q = W.newSeq('v', ['C:\\k\\a.mp4', 'C:\\k\\b.mp4']), v = q.videoTracks[0].clips, a = q.audioTracks[0].clips;
    for (const c of [v[1], a[1]]) { c.s += 2; c.e += 2; }
    return { v, a, W, close: () => String(W.eval(`toolCloseGaps(${JSON.stringify({ seqId: q.sequenceID, gaps: [[10, 12]] })})`)) };
  };
  const x = make(), move = x.v[1].move;
  x.v[1].move = function (t) { move.call(this, t); x.a[1].s += t.seconds; x.a[1].e += t.seconds; };
  x.close();
  assert.deepEqual([x.v[1].s, x.a[1].s, x.a[1].e], [10, 10, 20]);
  const y = make();
  y.a[0].e = 12; y.a[0].disabled = true;
  assert.equal(y.close(), 'OK|0|0');
  assert.deepEqual([y.v[1].s, y.a[1].s], [12, 12]);
});

test('gap check: a full length highlighted subtitle layer does not hide a hole; an unclosed gap is not called closed', () => {
  const W = makePremiere({ durOf: (m) => (/altyazi/.test(m) ? 22 : 10) }), q = W.newSeq('v', ['C:\\k\\a.mp4', 'C:\\k\\b.mp4']);
  for (const t of [q.videoTracks[0], q.audioTracks[0]]) { t.clips[1].s += 2; t.clips[1].e += 2; }
  const c = q.videoTracks[0].clips[0].copyTo(q.videoTracks[1], 0, 22, 0); c.name = 'altyazi_vurgulu_20261228_101010.mov'; q.videoTracks[1].clips.push(c);
  assert.deepEqual(F.gaps(JSON.parse(String(W.eval('toolSpans()'))).tracks, 30).empty, [[10, 12]]);
  assert.match(String(W.eval(`toolCloseGaps(${JSON.stringify({ seqId: q.sequenceID, gaps: [[10, 12]] })})`)), /^OK\|0\|/);
  const src = require('fs').readFileSync(require('path').join(__dirname, '../js/finalcheck.js'), 'utf8');
  assert.match(src, /closed = [^\n]*toolCloseGaps[^\n]*\[0\]/);
});
test('render: the file is measured again even when the same name was rendered before', () => {
  const src = require('fs').readFileSync(require('path').join(__dirname, '../js/render.js'), 'utf8');
  assert.match(src, /probeAgain\(out\);[^\n]*\n\s*const got = await A\.probeMedia\(out\)/);
  assert.match(src, /probeAgain\(tmp\);\s*const okLen/);
});
test('batch: Stop pressed between a finished video and its render does not start the render', async () => {
  const vm = require('vm'), fs = require('fs'), path = require('path'), els = {}, rendered = [];
  const el = () => ({ style: {}, addEventListener() {}, appendChild() {}, checked: false });
  const $ = (id) => els[id] || (els[id] = el());
  let busy = false;
  const A = { $, T: (x) => x, log() {}, fmt: String, isBusy: () => busy, isCancelled: () => false, resetCancel() {}, ensureSeq: async () => {}, playDone() {}, sourceJob: async (fn) => { await fn(); } };
  const window = {
    ACF: A, ACTOOLS_UI: { bindPrefs() {}, el, jsx: async () => [] },
    ACRENDER: { render: async () => { rendered.push(1); return { file: 'x.mp4' }; } },
    ACALL: { isRunning: () => false, runAll: async () => { busy = true; setTimeout(() => { $('ba_stop').onclick(); busy = false; }, 20); return { seqId: 's', bad: 0 }; } }
  };
  A.evalJSX = async () => JSON.stringify({ list: [{ id: 's', name: 'v', len: 5, open: true }] });
  $('ba_render').checked = true;
  $('stop').onclick = () => {};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js/batch.js'), 'utf8'), { window, require, setTimeout, document: { createElement: el } });
  await window.ACBATCH.scan();
  await window.ACBATCH.run();
  assert.equal(rendered.length, 0);
});
