// node --test tests/dsp.test.js
const test = require('node:test');
const assert = require('node:assert');
const D = require('../js/dsp.js');

// 8 kHz'de f Hz'lik sinus (Int16)
function tone(f, sec, amp) {
  const n = Math.round(8000 * sec), x = new Int16Array(n);
  for (let i = 0; i < n; i++) x[i] = Math.round(amp * Math.sin((2 * Math.PI * f * i) / 8000));
  return x;
}

test('perde: 200 Hz ses ~40 ornek gecikme ve yuksek seslilik verir', () => {
  const F = D.computeFeatures(tone(200, 1, 8000));
  assert.ok(F.n > 40);
  const mid = Math.floor(F.n / 2);
  assert.ok(Math.abs(F.lag[mid] / 32 - 40) < 1, `lag ${F.lag[mid] / 32}`);
  assert.ok(F.v[mid] > 240, `v ${F.v[mid]}`);
});

test('sessiz karelerde perde aranmaz', () => {
  const F = D.computeFeatures(new Int16Array(8000));
  for (let i = 0; i < F.n; i++) { assert.strictEqual(F.lag[i], 0); assert.strictEqual(F.v[i], 0); }
});

test('akisli cikarici toplu hesapla ayni sonucu verir (parca boyutundan bagimsiz)', () => {
  const x8 = tone(150, 2, 6000);
  // 16 kHz'e cikar (her ornek iki kez): akisli cikarici ikiye indirir
  const x16 = new Int16Array(x8.length * 2);
  for (let i = 0; i < x8.length; i++) { x16[2 * i] = x8[i]; x16[2 * i + 1] = x8[i]; }
  const ref = D.computeFeatures(x8);
  for (const chunk of [1001, 4096, 65536]) {
    const fl = D.makeFeatureStreamer();
    for (let o = 0; o < x16.length; o += chunk) fl.push(x16.subarray(o, o + chunk));
    const F = fl.result();
    assert.strictEqual(F.n, ref.n);
    assert.deepStrictEqual(Array.from(F.lag), Array.from(ref.lag));
    assert.deepStrictEqual(Array.from(F.B), Array.from(ref.B));
  }
});

test('enerji olcer 10 ms basina dB verir', () => {
  const m = D.makeEnergyMeter();
  const a = new Int16Array(16000).fill(16384); // -6 dBFS sabit
  m.push(a);
  const db = m.result();
  assert.strictEqual(db.length, 100);
  assert.ok(Math.abs(db[50] + 6.02) < 0.05, `db ${db[50]}`);
});

test('buildXmeml: farkli dosyalarin parcalari tek video track\'inde, yalnizca ust uste binenler ikinci track\'te', () => {
  const m = (name, pieces) => ({ path: 'C:/v/' + name, name, duration: 100, hasVideo: true, channels: 2, rate: 48000, pieces });
  const tracks = (xml) => (xml.match(/<video>[\s\S]*<\/video>/)[0].match(/<track>/g) || []).length;
  // art arda iki dosya: tek video track, 2 ses kanali track'i
  let xml = D.buildXmeml({ name: 's', fps: 30, width: 1920, height: 1080, media: [
    m('a.mp4', [{ mStart: 0, mEnd: 10, tStart: 0 }]), m('b.mp4', [{ mStart: 5, mEnd: 15, tStart: 10 }])] });
  assert.strictEqual(tracks(xml), 1);
  assert.strictEqual((xml.match(/premiereTrackType="Mono"/g) || []).length, 2);
  assert.match(xml, /<start>300<\/start><end>600<\/end><in>150<\/in>/);
  // iki kanalli ses tek stereo track olarak yazilir (gercek Premiere'de iki mono, sesi 2,3 dB kisip stereoyu bozuyordu)
  const s = (name, streams, t) => Object.assign(m(name, [{ mStart: 0, mEnd: 5, tStart: t, gains: streams.flatMap((n, i) => new Array(n).fill(0.1 * (i + 1))) }]), { streams, channels: streams.reduce((a, b) => a + b, 0) });
  const shape = (x) => (x.match(/<track currentExploded[\s\S]*?<\/track>/g) || []).map((k) => [k.match(/Index="(\d)" totalExplodedTrackCount="(\d)" premiereTrackType="(\w+)"/).slice(1).join(''),
    [...k.matchAll(/<sourcetrack><mediatype>audio<\/mediatype><trackindex>(\d)<[\s\S]*?<value>([\d.]+)</g)].map((q) => q[1] + '@' + q[2]).join(' '), (k.match(/<outputchannelindex>(\d)/) || [])[1]].join('|'));
  assert.deepStrictEqual(shape(D.buildXmeml({ name: 's', fps: 30, width: 1, height: 1, media: [s('a', [2, 2], 0), s('b', [1, 2], 5)] })),
    ['02Stereo|1@0.1 2@0.2|1', '12Stereo|2@0.1 3@0.2|2', '02Stereo|3@0.2|1', '12Stereo|4@0.2|2', '01Mono|1@0.1|']);
  // ayri mikrofon akisi: dosyada iki <audio> yazmazsa Premiere ikinciyi sessiz alir
  const cc = (st) => D.buildXmeml({ name: 's', fps: 30, width: 1, height: 1, media: [s('a', st, 0)] }).match(/<channelcount>\d/g).map((q) => +q.slice(-1));
  assert.deepStrictEqual([cc([2, 2]), cc([1]), cc([2, 1, 2])], [[2, 2], [1], [2, 1, 2]]);
 
  // ust uste binen parca ikinci track'e gider
  xml = D.buildXmeml({ name: 's', fps: 30, width: 1920, height: 1080, media: [
    m('a.mp4', [{ mStart: 0, mEnd: 10, tStart: 0 }]), m('b.mp4', [{ mStart: 0, mEnd: 4, tStart: 3 }])] });
  assert.strictEqual(tracks(xml), 2);
  // her klibin baglantilari kendi track / sira numarasini gosterir
  const links = xml.match(/<link><linkclipref>clipitem-\d+<\/linkclipref><mediatype>video<\/mediatype><trackindex>2<\/trackindex><clipindex>1<\/clipindex>/g) || [];
  assert.ok(links.length >= 1);
});

// taban -75 dB; parcalar: [bas sn, son sn, dB]
function levels(sec, parts) {
  const db = new Float32Array(sec * 100).map((_, i) => -75 + (i % 3));
  for (const [s, e, v] of parts) for (let i = Math.round(s * 100); i < Math.round(e * 100); i++) db[i] = v;
  return db;
}
test('quietSpeech: kesim icindeki uzun kisik ses korunur, tikirti ve kisa nefes korunmaz', () => {
  const db = levels(60, [[10, 11.5, -58], [20, 20.1, -50], [30, 30.5, -60]]);
  const r = D.quietSpeech(db, [[5, 40]]);
  assert.strictEqual(r.length, 1);
  assert.ok(Math.abs(r[0][0] - 10) < 0.06 && Math.abs(r[0][1] - 11.5) < 0.06);
});
test('quietSpeech: kesim disina bakmaz; surekli ses kesimin en cok ceyregini korur', () => {
  assert.deepStrictEqual(D.quietSpeech(levels(60, [[10, 11.5, -58]]), [[20, 40]]), []);
  const many = [];
  for (let t = 5; t < 55; t += 2) many.push([t, t + 1.2, -55]);
  const cuts = [[5, 55]], kept = D.quietSpeech(levels(60, many), cuts).reduce((a, [s, e]) => a + e - s, 0);
  assert.ok(kept > 5 && kept <= 12.5 + 1e-6);
});
test('levelPlan: the volume the person set goes to the right channels, anything unclear is refused', () => {
  const p = (rows, streams = [2]) => D.levelPlan(rows, [{ path: 'v', streams }]);
  assert.strictEqual(p([['v', 0, 0, 9, 1]]).of('v', 1), null);
  assert.deepStrictEqual(p([['v', 0, 0, 5, 0.3], ['v', 0, 5, 9, 1]]).of('v', 4.99), [0.3, 0.3]);
  assert.deepStrictEqual(p([['v', 0, 0, 5, 0.3], ['v', 0, 5, 9, 1]]).of('v', 5), [1, 1]);
  assert.deepStrictEqual(p([['v', 0, 0, 9, 1], ['v', 1, 0, 9, 0.2]], [2, 1]).of('v', 3), [1, 1, 0.2], 'ayri mikrofon akisi');
  assert.deepStrictEqual(p([['v', 0, 0, 9, 0.5], ['v', 1, 0, 9, 0.5]]).of('v', 3), [0.5, 0.5], 'tek akis iki kanalda');
  for (const [rows, s] of [[[['v', 0, 0, 9, -1]]], [[['v', 0, 0, 9, 4.5]]], [[['v', 0, 0, 9, 0.5], ['v', 1, 0, 9, 1]]], [[['v', 0, 0, 9, 0.5], ['v', 0, 4, 6, 1]]]]) assert.strictEqual(p(rows, s).ok, false, JSON.stringify(rows));
});
