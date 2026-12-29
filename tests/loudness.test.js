// node --test tests/loudness.test.js
const test = require('node:test'), assert = require('node:assert/strict');
const L = require('../js/loudness.js'), { makePremiere } = require('./flow-premiere.test.js');
const STEP = 0.01, fill = (lv, a, b, v) => { for (let i = Math.round(a / STEP); i < Math.round(b / STEP); i++) lv[i] = v; };
const track = (dur, v) => new Float32Array(Math.round(dur / STEP)).fill(v);

test('quiet speech is raised, silence between words is not raised more than the speech', () => {
  const lv = track(60, -70), sp = [];
  for (let t = 1; t < 58; t += 4) { fill(lv, t, t + 3, -34); sp.push([t, t + 3]); }
  const p = L.plan(lv, STEP, sp);
  assert.ok(Math.abs(p.gain - 10) < 0.1, String(p.gain));
  assert.ok(p.points.every((x) => x[1] <= 10.01 && x[1] > 8), JSON.stringify(p.points));
});
test('a whispered passage is raised more and a shouted passage less than normal speech', () => {
  const lv = track(90, -24), sp = [[0, 90]];
  fill(lv, 30, 40, -34); fill(lv, 60, 70, -15);
  const words = []; for (let t = 0; t < 90; t += 1) words.push([t, t + 0.9]);
  const p = L.plan(lv, STEP, words), at = (t) => L.valueAt(p.points, t);
  assert.ok(at(35) > at(15) + 3, `${at(35)} ${at(15)}`);
  assert.ok(at(65) < at(15) - 3, `${at(65)} ${at(15)}`);
  assert.ok(-34 + at(35) < -24 + at(15), 'fısıltı normal konuşmadan yüksek olmaz');
  assert.equal(sp.length, 1);
});
test('a sudden burst is pulled down exactly where it is, the speech around it keeps its level', () => {
  const lv = track(30, -24);
  fill(lv, 15, 15.4, -4);
  const p = L.plan(lv, STEP, null), at = (t) => L.valueAt(p.points, t);
  assert.equal(p.bursts.length, 1);
  assert.ok(-4 + at(15.2) <= -8.9, String(at(15.2)));
  assert.ok(Math.abs(at(14) - at(10)) < 1 && Math.abs(at(16.5) - at(10)) < 1);
});
test('without balancing only bursts change; silent video is left alone', () => {
  const lv = track(30, -24); fill(lv, 15, 15.4, -4);
  const p = L.plan(lv, STEP, null, false);
  assert.ok(Math.abs(L.valueAt(p.points, 5)) < 0.01 && L.valueAt(p.points, 15.2) < -4);
  assert.equal(L.plan(track(10, -90), STEP, null), null);
});
test('clips: small change is one value, unchanged clips are skipped', () => {
  const r = L.perClip([[0, 3], [10, 3.2], [20, 0], [40, 0]], [{ start: 0, end: 8 }, { start: 8, end: 20 }, { start: 21, end: 39 }]);
  assert.equal(r.length, 2);
  assert.ok(r[0].one > 3 && r[1].keys.length === 3, JSON.stringify(r));
});

const fake = () => { const W = makePremiere({ durOf: () => 30 }), q = W.newSeq('v', 'C:\\k\\v.mp4'); return { W, q, run: (fn, p) => String(W.eval(`${fn}(${JSON.stringify(p)})`)), vol: q.audioTracks[0].clips[0].comps[0][1][1] }; };
test('Premiere side: censored places stay fully silent and at the same time after balancing', () => {
  const k = fake(), media = ['C:/k/v.mp4'], U = 0.17782794, z = (t) => k.vol.getValueAtTime({ seconds: t });
  k.vol.keys = [[0, U], [9.988, U], [10, 0], [10.5, 0], [10.512, U]];
  assert.equal(k.run('toolLevels', { seqId: k.q.sequenceID, media, clips: [{ s: 0, e: 30, keys: [[0, 6], [10.2, 0], [30, 6]] }] }), 'OK|1|0');
  for (const t of [10, 10.1, 10.2, 10.35, 10.5]) assert.ok(z(t) < 1e-9);
  assert.ok(Math.abs(z(0) - U * 1.99526) < 1e-3 && Math.abs(z(30) - U * 1.99526) < 1e-3);
  assert.ok(Math.abs(z(9.988) - U * L.db2lin(6 * (1 - 9.988 / 10.2))) < 1e-3);
});
test('Premiere side: a plain clip gets one value, other media and locked tracks are untouched', () => {
  const k = fake(), p = { seqId: k.q.sequenceID, media: ['C:/k/v.mp4'], clips: [{ s: 0, e: 30, one: 6 }] };
  assert.equal(k.run('toolLevels', p), 'OK|1|0');
  assert.ok(Math.abs(k.vol.v - 0.3548) < 1e-3 && !k.vol.keys);
  assert.equal(k.run('toolLevels', { ...p, media: ['C:/k/baska.mp4'] }), 'OK|0|1');
  k.q.audioTracks[0].locked = true;
  assert.equal(k.run('toolLevels', p), 'OK|0|1');
});
// hizli kesimle (XML) gelen kliplerde Premiere "noktali" der ama getKeys() bos doner: 585 klibin 579'u boyleydi, dengeleme cokuyordu
test('Premiere side: clips from the fast cut say they have key points but have none, balancing still works', () => {
  for (const clip of [{ s: 0, e: 30, one: 6 }, { s: 0, e: 30, keys: [[0, 6], [15, 0], [30, 6]] }]) {
    const k = fake(), sig = () => k.run('toolLevelSig', { seqId: k.q.sequenceID });
    k.vol.keys = [];
    const was = sig(); assert.match(was, /^OK\|/);
    assert.equal(k.run('toolLevels', { seqId: k.q.sequenceID, media: ['C:/k/v.mp4'], clips: [clip] }), 'OK|1|0');
    const z = (t) => (k.vol.isTimeVarying() ? k.vol.getValueAtTime({ seconds: t }) : k.vol.getValue());
    assert.ok(Math.abs(z(0) - 0.3548) < 1e-3, String(z(0)));
    if (clip.keys) assert.ok(Math.abs(z(15) - 0.1778) < 1e-3, String(z(15)));
    assert.notEqual(sig(), was);
  }
});
test('Premiere side: the summary tells balanced and undone apart even when the person had set the volume by hand', () => {
  const k = fake(), sig = () => k.run('toolLevelSig', { seqId: k.q.sequenceID }), p = { seqId: k.q.sequenceID, media: ['C:/k/v.mp4'], clips: [{ s: 0, e: 30, one: 6 }] };
  k.vol.v = 0.0891;   // -6 dB: dengelenince tam varsayilan degere gelir
  const was = sig();
  k.run('toolLevels', p);
  assert.notEqual(sig(), was);
  k.vol.v = 0.0891;   // Ctrl+Z
  assert.equal(sig(), was);
});

test('loudness: bursts already cut before: balancing does not cut them a second time', () => {
  const lv = new Array(6000).fill(-24); for (let i = 3000; i < 3020; i++) lv[i] = -2;
  const low = (p) => Math.min(...p.points.map((x) => x[1]));
  assert.ok(low(L.plan(lv, 0.01, null)) < low(L.plan(lv, 0.01, null, true, true)) - 3);
});
// gercek panel kodu: "yayin oncesi kontrol" yalnizca patlamayi kisarsa ses dengeleme sonradan yapilabilir
test('loudness: only bursts done -> balancing is still allowed, afterwards both count as done', async () => {
  const fs = require('fs'), path = require('path'), vm = require('vm'), store = {}; let sig = 1, wrote = 0;
  const lv = new Array(6000).fill(-34); for (let i = 3000; i < 3020; i++) lv[i] = -2;
  const win = { ACF: { T: (x) => x, log() {}, WIN: 0.01, isCancelled: () => false }, ACTOOLS_UI: { seqInfo: async () => ({ end: 60 }), timelineLevels: async () => lv, jsx: async (f) => { if (f === 'toolLevelSig') return [String(sig)]; sig++; wrote++; return ['1', '0']; } } };
  const sb = { window: win, document: {}, localStorage: { getItem: (k) => store[k] || null, setItem: (k, v) => { store[k] = v; } }, console };
  vm.createContext(sb); vm.runInContext(fs.readFileSync(path.join(__dirname, '../js/loudness.js'), 'utf8'), sb);
  const f = { info: { seqId: 'S' }, clips: [{ start: 0, end: 60, media: 'a' }] };
  await win.ACLOUD.apply(f, { even: false });
  assert.deepEqual([await win.ACLOUD.isDone('S', false), await win.ACLOUD.isDone('S')], [true, false]);
  assert.match(await win.ACLOUD.apply(f, {}), /^Ses dengelendi/);
  assert.equal(await win.ACLOUD.isDone('S'), true);
  const n = wrote; await win.ACLOUD.apply(f, {}); assert.equal(wrote, n);
});
