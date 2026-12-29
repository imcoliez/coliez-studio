// Zoom araclari: eklenen zoom temizlenince klip eski haline doner, zoomsuz klibe dokunulmaz (jsx/tools.jsx taklit Premiere ile)
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), vm = require('vm'), path = require('path');
const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const X = require('../js/tools-core.js');

function prop(v) {
  return { v, keys: null,
    isTimeVarying() { return !!this.keys; }, getValue() { return this.v; }, setValue(x) { this.v = x; },
    setTimeVarying(on) { this.keys = on ? [] : null; }, at(t) { return this.keys.find((k) => Math.abs(k.seconds - t.seconds) < 1e-6); },
    addKey(t) { if (!this.at(t)) { this.keys.push({ seconds: t.seconds, x: this.v }); this.keys.sort((a, b) => a.seconds - b.seconds); } },
    getKeys() { return this.keys.map((k) => ({ seconds: k.seconds })); }, getValueAtKey(t) { return this.at(t).x; }, setValueAtKey(t, x) { this.at(t).x = x; },
    getValueAtTime(t) { return this.keys.filter((k) => k.seconds <= t.seconds + 1e-6).concat(this.keys[0]).slice(0, 99)[0].x; }, setInterpolationTypeAtKey() {} };
}
function clip(name, s, e, scale, at) {
  const pos = prop(at || [0.5, 0.5]), sc = prop(scale), props = Object.assign([pos, sc], { numItems: 2 });
  return { name, components: Object.assign([{ matchName: 'AE.ADBE Motion', properties: props }], { numItems: 1 }), start: { seconds: s }, end: { seconds: e }, inPoint: { seconds: s }, pos, sc };
}
function host(clips, locked) {
  const tr = { clips: Object.assign(clips.slice(), { numItems: clips.length }), isLocked: () => !!locked };
  const seq = { sequenceID: 's', name: 'v', frameSizeHorizontal: 1920, frameSizeVertical: 1080, videoTracks: Object.assign([tr], { numTracks: 1 }), end: 254016000000 * 20, timebase: 4233600000,
    setInPoint() {}, setOutPoint() {}, getInPointAsTime: () => ({ seconds: 0 }), getOutPointAsTime: () => ({ seconds: 20 }), getSettings: () => ({}), setSettings() {}, createSubsequence: () => seq };
  const sb = { app: { project: { activeSequence: seq, openSequence() {} } }, $: { sleep() {} }, Time: function () { this.seconds = 0; }, File: function () {} };
  vm.createContext(sb);
  vm.runInContext(read('jsx/host.jsx'), sb); vm.runInContext(read('jsx/tools.jsx'), sb);
  return sb;
}
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.01, `${a} / ${b}`);
const KEYS = { seqId: 's', track: 0, zoom: 115, inDur: 0.12, outDur: 0.7 }, ALL = { seqId: 's', track: 0, a: 0, b: 30 };

test('temizlemek zoomlu klibi eski olcegine dondurur, zoomsuz klibe dokunmaz', () => {
  const a = clip('a', 0, 20, 50), b = clip('b', 20, 30, 50, [0.2, 0.3]), h = host([a, b]);
  assert.equal(h.toolZoomKeys({ ...KEYS, moments: [{ s: 5, e: 6 }, { s: 12, e: 13 }], fx: 0.3, fy: 0.4 }), 'OK|2|0');
  assert.equal(a.pos.keys.length, 8);
  near(a.pos.keys[1].x[0], 0.3 + 0.2 * 1.15); near(a.pos.keys[1].x[1], 0.4 + 0.1 * 1.15); near(a.pos.keys[3].x[0], 0.5);
  assert.equal(h.toolZoomClear(ALL), 'OK|1');
  near(a.sc.v, 50); assert.deepEqual([...a.pos.v], [0.5, 0.5]); assert.equal(a.pos.keys, null);
  near(b.sc.v, 50); assert.deepEqual([...b.pos.v], [0.2, 0.3]);
});

test('ortaya zoomda konum anahtari yazilmaz; kisinin kendi konum hareketi korunur', () => {
  const a = clip('a', 0, 20, 100), b = clip('b', 20, 30, 100);
  b.pos.setTimeVarying(true); b.pos.addKey({ seconds: 21.3 });
  const h = host([a, b]);
  h.toolZoomKeys({ ...KEYS, moments: [{ s: 5, e: 6 }, { s: 25, e: 26 }], fx: 0.5, fy: 0.5 });
  assert.equal(a.pos.keys, null);
  h.toolZoomKeys({ ...KEYS, moments: [{ s: 28, e: 28.5 }], fx: 0.3, fy: 0.4 });
  assert.equal(b.pos.keys.length, 1);
  h.toolZoomClear(ALL);
  assert.equal(b.pos.keys.length, 1); near(b.sc.v, 100);
});

test('atlamali zoom ikinci basista ust uste binmez ve temizlenince geri doner', () => {
  const a = clip('a|1', 0, 5, 100), b = clip('ü|"2"', 5, 10, 50, [0.4, 0.5]), h = host([a, b]);
  let known = {};
  for (const zoom of [115, 115, 120]) known = { ...known, ...JSON.parse(h.toolZoomJump({ ...ALL, zoom, fx: 0.3, fy: 0.4, known }).split('|').slice(3).join('|')) };
  near(b.sc.v, 60); near(b.pos.v[0], 0.3 + 0.1 * 1.2);
  assert.equal(h.toolZoomClear({ ...ALL, known }), 'OK|1');
  near(b.sc.v, 50); near(b.pos.v[0], 0.4); near(a.sc.v, 100);
  b.sc.v = 77;   // kisi sonradan elle degistirdi
  assert.equal(h.toolZoomClear({ ...ALL, known }), 'OK|0'); near(b.sc.v, 77);
});

test('kilitli track temizlenmez; dikey kopyada zoomlu klip de kareyi doldurur', () => {
  assert.match(host([clip('a', 0, 5, 100)], true).toolZoomClear(ALL), /^ERR\|/);
  const a = clip('a', 0, 10, 100), b = clip('b', 10, 20, 100), h = host([a, b]);
  h.toolZoomKeys({ ...KEYS, moments: [{ s: 5, e: 6 }], fx: 0.5, fy: 0.5 });
  h.toolShorts({ seqId: 's', w: 1080, h: 1920, fx: 0.5, name: 'd' });
  near(b.sc.v, 177.78); near(a.sc.keys[0].x, 177.78); near(a.sc.keys[1].x, 177.78 * 1.15);
});

test('araya giren kisa sesler uzun konusani ekrandan silmez, iki saatlik kayitta da hizlidir', () => {
  const step = 0.1, n = 800, A = [], B = [];
  for (let i = 0; i < n; i++) { const t = i * step, blip = t >= 10 && t < 70 && t % 2.3 < 0.3, a = t < 10 || t >= 70 || blip; A.push(a ? -10 : -60); B.push(a ? -60 : -10); }
  const p = X.cameraPlan([A, B], step, {});
  assert.deepEqual(p.map((g) => g.cam), [0, 1, 0]);
  assert.ok(p.every((g) => g.e - g.s >= 2.5 - 1e-6)); near(p[0].s, 0); near(p[2].e, 80);
  const long = Array.from({ length: 72000 }, (_, i) => (i % 6 < 3 ? -10 : -60)), t0 = Date.now();
  X.cameraPlan([long, long.map((v) => -70 - v)], step, {});
  assert.ok(Date.now() - t0 < 4000, `${Date.now() - t0} ms`);
});

// Premiere: kronometre acik ama anahtar yoksa getKeys() undefined doner
const bare = (p) => { p.keys = []; p.getKeys = function () { return this.keys && this.keys.length ? this.keys : undefined; }; return p; };

test('anahtarsiz animasyon zoom sayilmaz: temizlemek olcegi 100 yapmaz', () => {
  const a = clip('a', 0, 10, 178), h = host([a]);
  bare(a.sc);
  assert.equal(h.toolZoomClear(ALL), 'OK|0');
  near(a.sc.v, 178);
});

test('anahtarsiz animasyon dikey kopyayi yarida birakmaz', () => {
  const a = clip('a', 0, 10, 100), b = clip('b', 10, 20, 100), h = host([a, b]);
  bare(a.sc); bare(b.pos);
  assert.match(h.toolShorts({ seqId: 's', w: 1080, h: 1920, fx: 0.3, name: 'd' }), /^OK\|.*\|2$/);
  near(a.sc.v, 177.78); near(b.sc.v, 177.78);
  assert.ok(b.pos.v[0] > 0.5, String(b.pos.v[0]));
});

test('anahtarsiz konum animasyonunda zoom odak noktasina yine kayar', () => {
  const a = clip('a', 0, 20, 100), h = host([a]);
  bare(a.pos);
  h.toolZoomKeys({ ...KEYS, moments: [{ s: 5, e: 6 }], fx: 0.3, fy: 0.4 });
  assert.equal(a.pos.keys.length, 4);
  near(a.pos.keys[1].x[0], 0.3 + 0.2 * 1.15);
});
