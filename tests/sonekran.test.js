'use strict';
// Video sonu ekrani: YouTube kurallarina uyar, kutular ust uste binmez, videoyu uzatmaz, ikinci kez basilinca ikilenmez
const test = require('node:test'), assert = require('node:assert/strict');
const E = require('../js/sonekran.js'), M = require('../js/sonmuzik.js'), fs = require('fs'), path = require('path'), { makePremiere } = require('./flow-premiere.test.js'), { panel } = require('./flow-kit.test.js');

test('sure 5-15 sn arasi, video sonunda biter, kisa videoda yok', () => {
  assert.deepEqual(E.plan(600, 20, 30), { at: 585, dur: 15 });
  for (const end of [25, 33.37, 61.123, 1801.77]) for (const fps of [23.976, 30, 59.94]) for (const want of [10, 15, 20, NaN]) {
    const p = E.plan(end, want, fps); assert.ok(p.at + p.dur <= end + 1e-6 && end - p.at - p.dur < 0.011 && p.dur >= 5 && p.dur <= 15.03, JSON.stringify([end, fps, want, p]));
  }
  assert.equal(E.plan(24, 20, 30), null); assert.equal(E.plan(NaN, 20, 30), null);
});
test('kutular 16:9, ekranin icinde, ust uste degil; altta altyaziya yer kalir', () => {
  for (const [w, h] of [[1920, 1080], [1280, 720], [2560, 1080], [1440, 1080]]) {
    const { boxes: [a, b], sub } = E.layout(w, h);
    for (const x of [a, b]) { assert.ok(Math.abs(x.w / x.h - 16 / 9) < 0.01); assert.ok(x.x >= w * 0.02 && x.x + x.w <= w * 0.98 && x.y > h * 0.1); }
    assert.ok(b.x - a.x - a.w > w * 0.03 && sub.y - sub.r > a.y + a.h && sub.y + sub.r < h * 0.88, JSON.stringify([w, h, a, sub]));
  }
});
test('Premiere tarafi: eskisi kalkar, videonun sonu eski ekrandan etkilenmez, ses satirina dokunulmaz', () => {
  const W = makePremiere({ durOf: (f) => (/son_ekran/.test(f) ? 20 : 100) }), q = W.newSeq('v', ['C:\\k\\a.mp4']), id = q.sequenceID, run = (f, p) => String(W.eval(`${f}(${JSON.stringify(Object.assign({ seqId: id }, p))})`));
  const c = q.videoTracks[0].clips[0].copyTo(q.videoTracks[1], 80, 130, 0); c.name = 'son_ekran_0123456789ab.mov'; q.videoTracks[1].clips.push(c);
  assert.equal(run('toolContentEnd'), 'OK|100');
  assert.equal(JSON.parse(String(W.eval('toolSpans()'))).tracks.filter((t) => t.k === 'v' && t.c.length).length, 1, 'goruntu sayilmaz');
  q.videoTracks[1].locked = true; assert.match(run('toolRemoveNamed', { name: 'son_ekran_' }), /^ERR\|Kilitli/); q.videoTracks[1].locked = false;
  assert.equal(run('toolRemoveNamed', { name: 'son_ekran_' }), 'OK|1');
  const a = q.audioTracks[0].clips[0].copyTo(q.audioTracks[0], 80, 130, 0); a.name = c.name; q.audioTracks[0].clips.push(a);
  assert.equal(run('toolContentEnd'), 'OK|100'); assert.equal(run('toolRemoveNamed', { name: 'son_ekran_' }), 'OK|1', 'muzigi de kalkar'); assert.equal(q.audioTracks[0].clips.length, 1);
  assert.equal(q.videoTracks[0].clips.length, 1); assert.equal(q.videoTracks[1].clips.length, 0);
});
test('Hepsini yap: kapaliyken eklenmez; acikken bir kez, videonun tam sonuna, abone panelinden once', async (t) => {
  const off = { all_cut: false, all_cens: false, all_zoom: false, all_teaser: false, all_check: false, all_srt: false, all_shorts: false, all_thumb: false, all_shcover: false, all_meta: false, all_fade: false };
  const k = await panel(t, { channel: 'Deniz', set: { ...off, all_son: true, all_calls: true } }), q = k.main, end = Math.max(...q.videoTracks[0].clips.map((c) => c.e));
  await k.run(); await k.run();
  assert.deepEqual(k.report().filter((r) => !r.ok), [], k.log().slice(-900));
  const ours = q.all().flatMap((x) => x.clips).filter((c) => /^son_ekran_/.test(c.name)), mine = ours.filter((c) => c.track.kind === 'v');
  assert.deepEqual([ours.length, mine.length], [2, 1], 'bir goruntu, bir muzik');
  assert.deepEqual(k.W.problems, [], 'muzik anlatimin ustune yazilmaz'); assert.ok(mine[0].track.kind === 'v' && mine[0].s > end - 15.1 && mine[0].s < end - 5, `${mine[0].s} ${end}`);
  const panels = q.all().flatMap((x) => x.clips).filter((c) => /^abone_paneli/.test(c.name));
  assert.deepEqual(panels.filter((c) => c.e > mine[0].s + 0.1), [], 'abone paneli son ekranin ustune binmez');
});
test('muzik kapaliysa ses satirina hicbir sey konmaz', async (t) => {
  const k = await panel(t, { channel: 'Deniz', set: { se_music: 'yok' } });
  await k.$('se_go').onclick();
  const ours = k.main.all().flatMap((x) => x.clips).filter((c) => /^son_ekran_/.test(c.name));
  assert.deepEqual(ours.map((c) => c.track.kind), ['v']);
});
test('konusma yalnizca son ekranda susar; suresi degisince ya da "devam etsin" secilince geri gelir', () => {
  const W = makePremiere({ durOf: () => 100 }), q = W.newSeq('v', ['C:\\k\\a.mp4']), A = q.audioTracks[0], run = (at) => String(W.eval(`toolQuietFrom(${JSON.stringify({ seqId: q.sequenceID, at, fps: q.fps || 30 })})`));
  const heard = (t) => A.clips.some((c) => !c.disabled && c.s <= t && c.e > t), len = () => Math.max(...A.clips.map((c) => c.e)), name = A.clips[0].name;
  const off = A.clips[0].copyTo(A, 20, 22, 0); A.clips[0].e = 20; const tail = A.clips[0].copyTo(A, 22, 100, 22); off.disabled = true; A.clips.push(off, tail);   // kullanicinin kendi kapattigi parca
  for (const at of [80, 90, 80, 85]) {
    assert.match(run(at), /^OK\|/);
    assert.deepEqual([heard(at - 0.5), heard(at + 0.5), heard(99), heard(21), len()], [true, false, false, false, 100], String(at));
  }
  assert.match(run(-1), /^OK/); assert.ok(heard(86) && heard(99) && !heard(21)); assert.ok(A.clips.every((c) => c.name === name), 'adlar eski hâline doner');
  const music = A.clips[0].copyTo(q.audioTracks[1] || A, 80, 100, 0); music.name = 'son_ekran_x.mov'; music.track.clips.push(music); run(80); assert.equal(music.disabled, false, 'ekranin muzigi susmaz');
  const before = W.photo(q); A.locked = true; assert.match(run(70), /^ERR\|Kilitli/); assert.equal(W.photo(q), before);
});
test('panelden: ses susar, "devam etsin" secilince geri gelir, ekran ikilenmez', async (t) => {
  const k = await panel(t, { channel: 'Deniz', set: {} }), q = k.main, end = Math.max(...q.videoTracks[0].clips.map((c) => c.e));
  const voice = () => q.audioTracks.flatMap((x) => x.clips).filter((c) => !/son_ekran_/.test(c.name) && c.e > end - 3), ours = () => q.videoTracks.flatMap((x) => x.clips).filter((c) => /^son_ekran_/.test(c.name));
  await k.$('se_go').onclick(); assert.ok(voice().length && voice().every((c) => c.disabled), k.$('se_stat').textContent);
  k.$('se_voice').value = 'acik'; await k.$('se_go').onclick(); assert.ok(voice().every((c) => !c.disabled)); assert.equal(ours().length, 1);
});
const LEN = 20, all = M.NAMES.map((n) => [n, M.compose(n, LEN, M.SR)]);
test('on cesit muzik: hepsi baska, istenen duzeyde, patlamaz, sonunda susar, her seferinde ayni', () => {
  assert.equal(all.length, 10); assert.equal(new Set(M.NAMES.map((n) => M.SONGS[n].ad)).size, 10);
  for (const [n, raw] of all) for (const db of [M.LEVEL.tek, M.LEVEL.alt]) {
    const [L, R] = M.level(raw, M.SR, db); let sum = 0, top = 0, side = 0;
    for (let i = 0; i < L.length; i++) { sum += L[i] * L[i] + R[i] * R[i]; top = Math.max(top, Math.abs(L[i]), Math.abs(R[i])); side += Math.abs(L[i] - R[i]); }
    const rms = 10 * Math.log10(sum / (2 * L.length));
    assert.ok(rms > db - 3 && rms <= db + 0.5 && top < 0.91 && side > 1, `${n} ${rms} ${top}`); assert.ok(Math.abs(L[0]) < 0.002 && Math.abs(L[L.length - 1]) < 0.002);
  }
  const b = M.wav(M.compose('sakin', 5, M.SR), M.SR); assert.deepEqual([b.toString('latin1', 0, 4), b.readUInt16LE(22), b.readUInt32LE(24), b.length], ['RIFF', 2, 48000, 44 + 5 * 48000 * 4]);
  assert.deepEqual(M.compose('retro', 5, M.SR), M.compose('retro', 5, M.SR));
});
test('notalar uyumlu: olcu basindaki nota akora surtunmez, satirlar tam 16 adim', () => {
  for (const [n, s] of Object.entries(M.SONGS)) {
    for (const row of [s.kick, s.snare, s.hat, s.bass]) assert.match(row, /^[xo.]{16}$/, n);
    const notes = s.bars.flatMap(([b, c, t]) => [b, ...c, ...t.filter(Boolean)]);
    assert.ok(notes.every((m) => m >= 28 && m <= 91) && s.bars.every((x) => 16 % x[2].length === 0), n);
    for (const [, chord, t] of s.bars) { const lead = t.find(Boolean); assert.ok(chord.every((m) => ![1, 11].includes((((lead - m) % 12) + 12) % 12)), `${n}: olcu basindaki nota akora surtunuyor`); }
  }
});
test('ekran muzigin vurusuyla oynar: davul vurunca sicrar, arada soner, sessizlikte durur', () => {
  const m = M.mono(M.level(M.compose('nese', 10, M.SR), M.SR, -19), M.SR), l = M.listen(m.x, m.sr, 30), beat = 60 / M.SONGS.nese.bpm;
  assert.ok(l.beat.length === 300 && l.beat.every((v) => v >= 0 && v <= 1));
  let on = 0, off = 0, n = 0;
  for (let k = 1; k * beat < 8; k++) { on += Math.max(...[0, 1, 2].map((j) => l.beat[Math.round(k * beat * 30) + j])); off += l.beat[Math.round((k + 0.9) * beat * 30)]; n++; }
  assert.ok(on / n > 0.7 && off / n < 0.45, `${on / n} ${off / n}`);
  const none = M.listen(new Float32Array(24000), 12000, 30); assert.ok(none.beat.every((v) => v === 0));
});
test('uzun parcanin en vurucu yeri bulunur: sakin girisin degil, gur acilan bolumun basi', () => {
  const sr = 12000, x = new Float32Array(sr * 90), quiet = M.compose('sakin', 90, sr), loud = M.compose('enerjik', 30, sr);
  for (let i = 0; i < x.length; i++) x[i] = quiet[0][i] * 0.25;
  for (let i = 0; i < 30 * sr; i++) x[i + 40 * sr] += loud[0][i];
  for (const d of [10, 15, 20]) { const at = M.best(x, sr, d); assert.ok(Math.abs(at - 40) < 2.1, `${d}: ${at}`); }
  assert.equal(M.best(x.subarray(0, sr * 12), sr, 20), 0);
});
test('karisik: oyuna uyan cesit, ayni videoda hep ayni, baska videolarda degisir', () => {
  for (let i = 0; i < 40; i++) { assert.ok(['karanlik', 'gerilim'].includes(M.pick('Project Zomboid', 'v' + i))); assert.ok(M.NAMES.includes(M.pick('', 'v' + i))); assert.equal(M.pick('GTA 5', 'v' + i), M.pick('GTA 5', 'v' + i)); }
  assert.ok(new Set(Array.from({ length: 80 }, (_, i) => M.pick('', 'v' + i))).size === 10); assert.ok(M.NAMES.includes(M.pick(undefined, undefined)));
});
test('muzikler koddan gelir, hazir bir kayittan degil', () => {
  assert.doesNotMatch(fs.readFileSync(path.join(__dirname, '../js/sonmuzik.js'), 'utf8'), /https?:|readFile|\.mp3/);
});
