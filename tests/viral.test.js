'use strict';
// Shorts cikarma: bosluklu timeline'da altyazi kaymaz, silinen altyazi geri gelmez, bir Shorts'un hatasi digerlerini durdurmaz
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path'), vm = require('vm');
const X = require('../js/tools-core.js'), S = require('../js/speech.js');
const SRC = fs.readFileSync(path.join(__dirname, '../js/viral.js'), 'utf8');

function panel(t, opt) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'viral_test_'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const els = {}, btns = [], runs = [], logs = [], st = { cancel: false, status: null };
  const mk = () => ({ checked: false, value: '0', textContent: '', className: '', style: {}, src: '', options: [], classList: { add() {}, remove() {}, toggle() {} }, appendChild() {}, append() {}, pause() {}, load() {}, removeAttribute(a) { this[a] = ''; }, play: async () => {}, scrollIntoView() {} });
  const $ = (id) => els[id] || (els[id] = mk());
  Object.assign($('vr_style'), { value: 'klasik' }); $('vr_subsize').value = '100'; $('vr_subpos').value = 'alt'; $('vr_subcol').value = '#FFFFFF'; $('vr_bg').value = 'crop'; $('vr_zoom').value = '100';
  $('vr_fps').value = '30'; $('vr_bar').value = 'none'; $('vr_q').value = 'normal'; $('vr_speed').value = '1'; $('vr_len').value = '20'; $('vr_n').value = String(opt.moments.length); $('sublang').value = 'tr';
  Object.assign($, opt.set && opt.set($));
  const T = (x) => x;
  const A = { $, T, log: (m) => logs.push(m), fmt: String, ytTime: String, S, WIN: 0.01, curseRules: () => opt.rules || [], num: (id, d) => d, keptCurses: () => opt.kept || [], clearedCurses: () => opt.cleared || [], duckVariants: async () => [{ path: 'C:\\ordek.wav', dur: 2 }], isBusy: () => false, isCancelled: () => st.cancel, setProgress() {}, fileUrlOf: (f) => 'file:///' + f.replace(/\\/g, '/'),
    timelineWords: async () => ({ words: opt.words, lang: 'tr' }), probeMedia: async () => ({ video: { w: 1920, h: 1080 } }), ffmpegPath: () => 'ffmpeg', videoDir: () => dir, evalJSX: async () => '',
    sourceJob: async (fn) => { try { st.status = await fn({ clips: opt.clips, info: { seqId: 'S' } }); } catch (e) { st.status = e; } },
    runProc: async (cmd, args) => {
      if (args[0] === 'query' || args.includes('lavfi')) return { code: 1, text: '' };
      const out = args[args.length - 1], ass = fs.readdirSync(dir).filter((f) => /\.ass$/.test(f)).map((f) => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n');
      const len = args.reduce((a, x) => a + x.length + 3, 0), g = args.indexOf('-/filter_complex');
      runs.push({ out, ass, len, graph: g < 0 ? args[args.indexOf('-filter_complex') + 1] : fs.readFileSync(args[g + 1], 'utf8') });
      if (opt.fail && opt.fail(out)) return { code: 1, text: 'bozuk' };
      if (out !== '-') fs.writeFileSync(out, 'yeni');
      return { code: 0, text: '' };
    } };
  const el = () => mk();
  const U = { bindPrefs() {}, showVal() {}, jsx: async () => [], seqInfo: async () => ({ seqId: 'S', name: 'v', end: opt.end || 200, fps: 30 }), el, btn: (label, fn) => { btns.push({ label, fn }); return mk(); }, timeCell: el, focusName: String,
    timelineLevels: async () => new Array((opt.end || 200) * 100).fill(-30), percentile: () => -20 };
  const win = Object.assign({ ACGIZLI: require('../js/gizli.js').make(fs, path, (a, ok) => ok(), 1), ACF: A, ACTOOLS: X, ACTOOLS_UI: U, ACMOMENTS: { find: async () => opt.moments.map((m) => Object.assign({ hit: m.s, hitEnd: m.s + 1, event: 'olay' }, m)) },
    ACSHORTSCORE: require('../js/shortscore.js'), ACTRUST: require('../js/subtrust.js') }, opt.win);
  const sb = { window: win, document: { createElement: el, createTextNode: () => ({}) }, localStorage: { getItem: () => null, setItem() {} }, Event: function () {}, require, process, console, setTimeout, Date };
  vm.createContext(sb); vm.runInContext(SRC, sb);
  return { $, U, A, st, runs, logs, btns, dir, win, find: () => U.findVr({ clips: opt.clips, info: { seqId: 'S' } }) };
}
const M = 'C:\\v.mp4';
const clip = (start, end, inPoint) => ({ media: M, stream: 1, start, end, inPoint });
const word = (s, text) => ({ s, e: s + 0.5, ms: s, me: s + 0.5, text, p: 0.9, media: M, stream: 1 });
const at = (ass, text) => { const l = ass.split('\n').find((x) => /^Dialogue/.test(x) && x.toLocaleLowerCase('tr').includes(text)); const m = l && l.match(/,(\d+):(\d+):([\d.]+),/); return m ? +m[1] * 3600 + +m[2] * 60 + +m[3] : null; };

test('timeMap: gaps in the timeline are skipped', () => {
  const m = X.timeMap([clip(0, 10, 0), clip(15, 30, 40)], 5, 25);
  assert.strictEqual(m.dur, 15);
  assert.deepStrictEqual([5, 7, 10, 12, 15, 20, 25, 99].map(m.at), [0, 2, 5, 5, 5, 10, 15, 15]);
});
test('a gap left by the cut does not shift the subtitles of the Short', async (t) => {
  const p = panel(t, { clips: [clip(0, 10, 0), clip(15, 40, 40)], words: [word(2, 'merhaba'), word(20, 'patladı')], moments: [{ s: 0, e: 22, score: 90 }] });
  await p.U.exportList(await p.find());
  assert.ok(Math.abs(at(p.runs[0].ass, 'patladı') - 15) < 0.1, String(at(p.runs[0].ass, 'patladı')));
});
test('subtitles deleted by the user stay deleted', async (t) => {
  const p = panel(t, { clips: [clip(0, 200, 0)], words: [word(2, 'merhaba'), word(8, 'dostlar')], moments: [{ s: 0, e: 20, score: 90 }], win: { ACEDITWORDS: async () => [[]] } });
  await p.U.exportList(await p.find(), true);
  assert.ok(!/merhaba/i.test(p.runs[0].ass));
});
const three = { clips: [clip(0, 200, 0)], words: [word(2, 'bir'), word(52, 'iki'), word(102, 'üç')], moments: [{ s: 0, e: 20, score: 90 }, { s: 50, e: 70, score: 80 }, { s: 100, e: 120, score: 70 }] };
// uzun videonun aciklamasi (6-7 dakika) dikeyinkinden once siraya girince Shorts adimi onu bekliyordu
test('the vertical description is queued before the long one, written once, and rewritten only when a Short failed', async (t) => {
  for (const [llama, fail, want] of [['C:\\llm\\bin\\x.exe', false, ['dikey 3', 'uzun']], ['C:\\llm\\cpu\\x.exe', false, ['uzun', 'dikey 3']], ['C:\\llm\\bin\\x.exe', true, ['dikey 3', 'uzun', 'dikey 2']]]) {
    const order = [], p = panel(t, Object.assign({ fail: (o) => fail && /viral_1\./.test(o), win: { ACSTUDIO: { P: { llama: () => llama }, subSettings: () => ({ name: 'x' }) },
      ACMETA: { shortsDesc: async (l) => { order.push('dikey ' + l.length); } } } }, three));
    const run = p.U.exportList(await p.find(), undefined, { ready: () => order.push('uzun') });
    if (fail) await assert.rejects(run, /2\/3/); else await run;
    assert.deepStrictEqual(order, want);
  }
});
test('one failing Short does not stop the others, and the result says so', async (t) => {
  let painted = 0;
  const p = panel(t, Object.assign({ fail: (o) => /viral_1\./.test(o), set: ($) => { $('vr_cover').checked = true; },
    win: { ACSHCOVER: { reset() {}, setLogo() {}, make: async () => null, paintAll: async () => { painted++; } } } }, three));
  await assert.rejects(p.U.exportList(await p.find()), /2\/3.*Shorts 1: .*bozuk/);
  assert.strictEqual(fs.readdirSync(p.dir).filter((f) => / #shorts\.mp4$/.test(f)).length, 2);
  assert.strictEqual(painted, 1);
});
test('covers switched off: videos come out and no cover work is done at all', async (t) => {
  const did = [], hit = (n) => async () => { did.push(n); return null; };
  const p = panel(t, Object.assign({ set: ($) => { $('vr_cover').checked = false; },
    win: { ACSHCOVER: { reset() {}, setLogo() { did.push('logo'); }, make: hit('make'), paintAll: hit('paint') }, ACTHUMB: { gameOf: () => '', logoFor: hit('logo') }, ACCOVERTEXT: { write: hit('text'), badWords: () => [] } } }, three));
  await p.U.exportList(await p.find());
  assert.strictEqual(fs.readdirSync(p.dir).filter((f) => / #shorts\.mp4$/.test(f)).length, 3);
  assert.deepStrictEqual(did, []);
});
test('when nothing works the export stops early', async (t) => {
  const items = Array.from({ length: 8 }, (x, i) => ({ s: i * 25, e: i * 25 + 20, score: 90 }));
  const p = panel(t, { clips: [clip(0, 200, 0)], words: items.map((m) => word(m.s + 2, 'söz')), moments: items, fail: () => true, set: ($) => { $('vr_n').value = '8'; } });
  await assert.rejects(p.U.exportList(await p.find()), /bozuk/);
  assert.ok(p.runs.length < 5, String(p.runs.length));
});
test('stop during the export ends it at once', async (t) => {
  const p = panel(t, Object.assign({ fail: () => { p.st.cancel = true; return true; } }, three));
  await assert.rejects(p.U.exportList(await p.find()), /İptal edildi/);
  assert.strictEqual(p.runs.length, 1);
});
test('the MP4 button works on a moment that is not ticked', async (t) => {
  const p = panel(t, three), items = await p.find();
  items[2].on = false;
  await p.btns.filter((b) => b.label === 'MP4').slice(-1)[0].fn();
  assert.strictEqual(p.runs.length, 1);
  assert.match(String(p.st.status), /^1 /);
});
test('a Short made of very many pieces still fits the Windows command line', async (t) => {
  const long = 'C:\\' + 'kayitlar\\'.repeat(12) + 'v.mp4';
  const clips = Array.from({ length: 120 }, (x, i) => ({ media: long, stream: 1, start: i * 0.8, end: (i + 1) * 0.8, inPoint: i * 2 }));
  const p = panel(t, { clips, end: 96, words: [word(2, 'söz')], moments: [{ s: 0, e: 96, score: 90 }], set: ($) => { $('vr_len').value = '90'; $('vr_norm').checked = true; } });
  await p.U.exportList(await p.find());
  assert.ok(p.runs.every((r) => r.len < 32000 && /concat=n=1\d\d/.test(r.graph)), p.runs.map((r) => r.len).join());
  assert.deepStrictEqual(fs.readdirSync(p.dir).filter((f) => !/\.mp4$/.test(f)).sort(), ['Shorts başlıkları.txt', 'shorts.json']);
});
test('the player showing the old Short lets go of it before the new one takes its place', async (t) => {
  const p = panel(t, three), items = await p.find();
  await p.U.exportList(items.slice(0, 1));
  let free = false;
  const v = p.$('vr_prev');
  v.src = p.A.fileUrlOf(items[0].file) + '?1';
  v.load = () => { free = !v.src; };
  await p.U.exportList(items.slice(0, 1));
  assert.ok(free);
});
test('no logo for this game: the logo of the previous video does not stay on the Shorts covers', async (t) => {
  let now = 'eski logo';
  const C = { reset() {}, make: async () => {}, paintAll: async () => {}, setLogo: (img, g) => { now = [img, g]; } };
  const p = panel(t, { clips: [clip(0, 200, 0)], words: [word(2, 'bir')], moments: [{ s: 0, e: 20, score: 90 }], set: ($) => { $('vr_cover').checked = true; },
    win: { ACSHCOVER: C, ACTHUMB: { gameOf: () => 'Rust', logoFor: async () => { throw new Error('internet yok'); } } } });
  await p.U.exportList(await p.find());
  assert.deepStrictEqual(now, [null, 'Rust']);
});
const exported = (p) => fs.readdirSync(p.dir).filter((f) => /\.mp4$/.test(f)).sort();
const titled = Object.assign({}, three, { moments: three.moments.map((m, i) => Object.assign({ titles: [['burası çok büyük lan!'], ['aya güneş vurmuyor mu?'], ['burası çok büyük lan!']][i] }, m)) });
test('Shorts file name is a real title ending in #shorts and valid on Windows', async (t) => {
  const p = panel(t, titled);
  await p.U.exportList(await p.find());
  const files = exported(p);
  assert.deepStrictEqual(files, ['AYA GÜNEŞ VURMUYOR MU! #shorts.mp4', 'BURASI ÇOK BÜYÜK LAN! #shorts.mp4', 'BURASI ÇOK BÜYÜK LAN! 2 #shorts.mp4']);
  assert.ok(files.every((f) => !/[<>:"/\\|?*\u0000-\u001f]/.test(f) && !/viral/.test(f)));
  const txt = fs.readFileSync(path.join(p.dir, 'Shorts başlıkları.txt'), 'utf8');
  assert.match(txt, /AYA GÜNEŞ VURMUYOR MU\? #shorts\r?\n/);
});
test('re-export of the same moment replaces its own file and never another Short', async (t) => {
  const p = panel(t, titled), items = await p.find();
  await p.U.exportList(items);
  const before = exported(p);
  items[0].titles = ['bambaşka bir başlık oldu!'];
  await p.U.exportList(items.slice(0, 1));
  assert.deepStrictEqual(exported(p), before);
  fs.writeFileSync(path.join(p.dir, 'KENDİ DOSYAM! #shorts.mp4'), 'kullanici');
  items[1].titles = ['kendi dosyam!'];
  fs.unlinkSync(items[1].file);
  await p.U.exportList(items.slice(1, 2));
  assert.strictEqual(fs.readFileSync(path.join(p.dir, 'KENDİ DOSYAM! #shorts.mp4'), 'utf8'), 'kullanici');
});
test('no title from the text model: the moment\'s own clean sentence is the name, never a curse', async (t) => {
  const say = (s, text) => text.split(' ').map((w, i) => Object.assign(word(s + i * 0.5, w), { seg: s }));
  const p = panel(t, { clips: [clip(0, 200, 0)], words: say(2, 'Vay siktir lan bu ne?').concat(say(8, 'Kapsül nasıl uçuyor böyle?')), moments: [{ s: 0, e: 20, score: 90 }] });
  p.A.curseRules = () => S.parseRules ? S.parseRules('siktir') : ['siktir'];
  await p.U.exportList(await p.find());
  assert.deepStrictEqual(exported(p), ['KAPSÜL NASIL UÇUYOR BÖYLE! #shorts.mp4']);
});
const second = require('../js/subcheck.js');
test('Shorts are heard a second time even when the first pass used the same model; timing stays', async (t) => {
  const asked = [];
  const p = panel(t, { clips: [clip(0, 200, 0)], words: [word(2, 'merhaba'), Object.assign(word(6, 'n下來rian'), { p: 0.02 }), word(9, 'dostlar')], moments: [{ s: 0, e: 20, score: 90 }], set: ($) => { $('vr_relisten').checked = true; } });
  p.$('vr_relisten').checked = true;
  p.A.transcriptModel = () => p.$('submodel').value;
  p.A.relisten = async (wins) => { asked.push(...wins); return Object.assign(wins.map(() => [{ w: 'Merhaba', s: 2, e: 2.5, p: 0.9 }, { w: 'roket', s: 6, e: 6.5, p: 0.9 }, { w: 'dostlar', s: 9.2, e: 9.7, p: 0.9 }]), { lang: 'tr' }); };
  p.win.ACSUBCHECK = { latinOnly: second.latinOnly, broken: second.broken, second: async (groups) => groups.map((g) => second.mergeSecond(g.first, second.differences(g.first, g.second).filter((d) => second.takeSecond(g.first, d, '')))) };
  await p.U.exportList(await p.find());
  assert.strictEqual(asked.length, 1);
  assert.ok(Math.abs(at(p.runs[0].ass, 'roket') - 6) < 0.1);
  assert.ok(!/下/.test(p.runs[0].ass));
});
test('foreign letters never reach the subtitles even without the second hearing', async (t) => {
  const p = panel(t, { clips: [clip(0, 200, 0)], words: [word(2, 'merhaba'), word(3, 'guligעל'), word(4, 'dostlar')], moments: [{ s: 0, e: 20, score: 90 }] });
  p.win.ACSUBCHECK = { latinOnly: second.latinOnly, broken: second.broken };
  await p.U.exportList(await p.find());
  assert.ok(!/[\u0590-\u05ff\u4e00-\u9fff]|gulig/i.test(p.runs[0].ass));
  assert.ok(/merhaba/i.test(p.runs[0].ass) && /dostlar/i.test(p.runs[0].ass));
});
test('English video: hook and Shorts title use English capitals', async (t) => {
  const p = panel(t, { clips: [clip(0, 200, 0)], words: 'This is insane, look!'.split(' ').map((w, i) => word(2 + i * 0.5, w)), moments: [{ s: 0, e: 20, score: 90 }], set: ($) => { $('sublang').value = 'en'; $('vr_hook').checked = true; $('vr_hooktxt').value = ''; $('vr_hookdur').value = '3'; $('vr_hooktxt').value = ''; } });
  await p.U.exportList(await p.find());
  assert.match(p.runs[0].ass, /THIS IS INSANE/);
  assert.ok(!/THİS|İNSANE/.test(p.runs[0].ass + exported(p).join()));
});
test('text model crashed while picking moments: the Shorts result says so, and only then', async (t) => {
  for (const failed of [true, false]) {
    const p = panel(t, { clips: [clip(0, 200, 0)], words: Array.from({ length: 60 }, (x, i) => word(i * 3, 'söz' + i)), moments: [{ s: 0, e: 20, score: 90 }] });
    if (failed) p.win.ACMOMENTS = { find: async () => null, failed: () => true };
    const msg = await p.U.exportList((await p.find()).slice(0, 1));
    assert.strictEqual(/⚠ Yapay zekâ anları seçemedi/.test(msg), failed, msg);
  }
});
// Kufur: sansur acikken Shorts'un sesinde de duyulmaz; kisinin bilerek acik biraktigi soz susturulmaz
const curse = { rules: S.parseRules('siktir'), clips: [clip(0, 200, 0)], words: [word(2, 'merhaba'), word(5, 'siktir'), word(9, 'dostlar')], moments: [{ s: 0, e: 20, score: 90 }] };
const censOn = ($) => { for (const id of ['cens', 'censmute', 'censduck']) $(id).checked = true; };
const sound = async (t, extra) => { const p = panel(t, Object.assign({}, curse, { set: censOn }, extra)); await p.U.exportList(await p.find()); return p.runs[0].graph; };
test('censoring on: the curse is muted in the sound of the Short and the duck is laid over it', async (t) => {
  const g = await sound(t), m = g.match(/volume=0:enable='between\(t,([\d.]+),([\d.]+)\)'/);
  assert.ok(m && +m[1] < 5 && +m[1] > 4.8 && +m[2] > 5.5 && +m[2] < 5.7, g);
  assert.equal((g.match(/volume=0:/g) || []).length, 1);
  assert.match(g, /adelay=4940:all=1\[dq0\]/);
  assert.match(g, /amix=inputs=2:duration=first:normalize=0\[oa\]$/);
});
test('censoring off, or a word the user left open on purpose: nothing is muted', async (t) => {
  assert.doesNotMatch(await sound(t, { set: () => {} }), /volume=0/);
  assert.doesNotMatch(await sound(t, { cleared: [{ key: word(5, 'siktir').key, ms: 5 }] }), /volume=0/);
  assert.match(await sound(t, { kept: ['siktir'] }), /volume=0/, 'ayni kufurun baska yeri kapali kalir');
});
test('the duck sound could not be made: the curse is muted instead of staying audible', async (t) => {
  const p = panel(t, Object.assign({}, curse, { set: ($) => { for (const id of ['cens', 'censduck']) $(id).checked = true; } })); p.A.duckVariants = async () => null;
  await p.U.exportList(await p.find()); assert.match(p.runs[0].graph, /volume=0/);
});
test('mute ranges: neighbours join, nothing runs past the end', (t) => {
  const p = panel(t, curse), r = p.U._muteRanges([{ s: 1, e: 1.3 }, { s: 1.4, e: 1.8 }, { s: 9.9, e: 10.4 }], 0.06, 10).map((x) => Array.from(x, (v) => +v.toFixed(2)));
  assert.deepEqual(r, [[0.94, 1.86], [9.84, 10]]);
});
// Emin olunmayan soz (hic soylenmemis "Allah", anlasilmayan "(?)") yazida, dosya adinda ve kapakta da cikmaz
const low = (s, text, p) => Object.assign(word(s, text), { p });
const unsure = (ws) => ({ clips: [clip(0, 200, 0)], words: ws, moments: [{ s: 0, e: 20, score: 90 }], set: ($) => { $('vr_hook').checked = true; $('vr_cover').checked = true; $('vr_hookdur').value = '3'; $('vr_hooktxt').value = ''; } });
for (const [name, bad] of [['a sacred word that was not said', low(2.5, 'Allah', 0.12)], ['an unreadable word', low(2.5, '(?)', 0)]]) {
  test(`${name} stays out of the hook, the file name, the cover and the description`, async (t) => {
    const seen = [], desc = [];
    const p = panel(t, Object.assign(unsure([low(2, 'Oha', 0.9), bad, low(3, 'geldi!', 0.9)]), { win: {
      ACSHCOVER: { CW: 1080, CH: 1920, reset() {}, setLogo() {}, make: async (f, text) => { seen.push(text); return null; }, paintAll: async () => {} }, ACMETA: { shortsDesc: async (l) => { desc.push(...l.map((x) => x.text)); } } } }));
    await p.U.exportList(await p.find());
    const text = [p.runs[0].ass, ...fs.readdirSync(p.dir), ...seen, ...desc].join('\n');
    assert.doesNotMatch(text, /allah|\(\?\)|\(!\)/i);
    assert.match(p.runs[0].ass, /OHA GELDİ/); assert.match(seen[0], /OHA GELDİ/); assert.equal(desc[0], 'Oha geldi!');
  });
}
test('a title with the word "constructor" does not break the export', async (t) => {
  const p = panel(t, { clips: [clip(0, 200, 0)], words: [word(2, 'merhaba')], moments: [{ s: 0, e: 20, score: 90, titles: ['The Constructor Fight'] }] });
  const items = await p.find(); items.forEach((i) => { i.titles = ['The Constructor constructor Fight']; });
  await p.U.exportList(items);
  assert.match(fs.readdirSync(p.dir).filter((f) => /\.mp4$/.test(f))[0], /CONSTRUCTOR CONSTRUCTOR F/i);
});
test('Stop leaves no working files behind, and old ones are cleaned at the next start', async (t) => {
  const p = panel(t, { clips: [clip(0, 200, 0)], words: [word(2, 'merhaba'), word(4, 'dostlar')], moments: [{ s: 0, e: 20, score: 90 }], set: ($) => { $('vr_hook').checked = true; $('vr_panel').checked = true; } });
  const items = await p.find();
  let saw = 0;
  Object.assign(p.win, { ACSUBPANEL: {}, ACSTUDIO: { subSettings: () => ({ name: 'x' }) }, ACSTUDIOCORE: { shortPanelSpot: () => { saw = fs.readdirSync(p.dir).filter((f) => /\.ass$/.test(f)).length; p.st.cancel = true; throw new Error('dur'); } } });
  for (const f of ['viral_9.ass', 'viral_9_kare0_s.jpg', 'viral_9.tmp.mp4', 'benim.jpg']) fs.writeFileSync(path.join(p.dir, f), 'x');
  await assert.rejects(p.U.exportList(items));
  assert.equal(saw, 2); assert.deepEqual(fs.readdirSync(p.dir).filter((f) => /^viral_/.test(f)), []);
  assert.ok(fs.existsSync(path.join(p.dir, 'benim.jpg')));
});
for (const stop of [false, true]) test(`cover frames: ${stop ? 'after Stop no new ffmpeg starts' : 'one bad frame leaves no probe files'}`, async (t) => {
  let grabs = 0;
  const p = panel(t, { clips: [clip(0, 200, 0)], words: [word(2, 'merhaba')], moments: [{ s: 0, e: 20, score: 90 }], set: ($) => { $('vr_cover').checked = true; },
    win: { ACSHCOVER: { CW: 1080, CH: 1920, reset() {}, setLogo() {}, make: async () => null, paintAll: async () => {} } } });
  const run = p.A.runProc;
  p.A.runProc = async (cmd, args) => {
    const probes = args.filter((a) => /_kare\d+(_s)?\.jpg$/.test(a));
    if (!probes.length) return run(cmd, args);
    grabs++; probes.forEach((f) => fs.writeFileSync(f, 'x')); if (stop) p.st.cancel = true;
    return { code: probes.length > 1 ? 1 : 0, text: '' };
  };
  const job = p.U.exportList(await p.find());
  if (stop) { await assert.rejects(job); assert.equal(grabs, 1); } else await job;
  assert.deepEqual(fs.readdirSync(p.dir).filter((f) => /_kare/.test(f)), []);
});
// tek Shorts yeniden cikarilinca ortak aciklama oteki Shorts'lari unutmamali
test('exporting one Short again keeps the other Shorts in the common vertical description', async (t) => {
  const seen = [], p = panel(t, Object.assign({ win: { ACSTUDIO: { P: { llama: () => 'C:\\llm\\bin\\x.exe' }, subSettings: () => ({ name: 'x' }) }, ACMETA: { shortsDesc: async (l) => { seen.push(l.length); } } } }, three));
  const items = await p.find();
  await p.U.exportList(items);
  await p.U.exportList(items.slice(1, 2));
  assert.deepStrictEqual(seen, [3, 3]);
});
test('the export does not end while the vertical description is still being written', async (t) => {
  let done = false;
  const p = panel(t, Object.assign({ fail: () => true, win: { ACSTUDIO: { P: { llama: () => 'C:\\llm\\bin\\x.exe' }, subSettings: () => ({ name: 'x' }) },
    ACMETA: { shortsDesc: () => new Promise((r) => setTimeout(() => { done = true; r(); }, 150)) } } }, three));
  await assert.rejects(p.U.exportList(await p.find()), /bozuk/);
  assert.ok(done);
});
// gercek ffmpeg 9.1: tek resimde -ss kare vermez, RGB resim mjpeg'e "Non full-range YUV" diye yazilamaz -> kapaksiz Shorts
test('cover frames from a still picture on the video track are looped and written full range', async (t) => {
  const grabs = [], p = panel(t, { clips: [{ media: 'C:\\resim.png', stream: 1, start: 0, end: 200, inPoint: 0 }], words: [word(2, 'merhaba')], moments: [{ s: 0, e: 20, score: 90 }], set: ($) => { $('vr_cover').checked = true; },
    win: { ACSHCOVER: { CW: 1080, CH: 1920, reset() {}, setLogo() {}, make: async (f) => { await f.length; return null; }, paintAll: async () => {} } } });
  const run = p.A.runProc;
  p.A.runProc = async (cmd, args) => {
    const out = args.filter((a) => /_kare\d+(_s)?\.jpg$/.test(a));
    if (!out.length) return run(cmd, args);
    grabs.push(args); out.forEach((f) => fs.writeFileSync(f, 'x'));
    return { code: 0, text: '' };
  };
  await p.U.exportList(await p.find());
  const a = grabs[0], graph = a[a.indexOf('-filter_complex') + 1];
  a.forEach((x, i) => { if (x === '-i') assert.strictEqual(a.slice(i - 2, i).join(' '), '-loop 1'); });
  assert.strictEqual(graph.split(';').filter((c) => /format=yuvj420p/.test(c)).length, a.filter((x) => x === '-frames:v').length);
});
