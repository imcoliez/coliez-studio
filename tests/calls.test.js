// node --test tests/calls.test.js - "abone olun / begenin / yorum yapin" isteklerini duyma ve panelleri yerlestirme
const test = require('node:test'), assert = require('node:assert');
const C = require('../js/studio-core.js'), P = require('../js/subpanel.js');
const said = (line, s0) => line.split(' ').map((text, i) => ({ text, s: (s0 || 0) + i * 0.4, e: (s0 || 0) + i * 0.4 + 0.3 }));
const kinds = (t) => Array.from(new Set(C.findCalls(said(t)).map((c) => c.kind))).sort().join(' ');
const ASKED = {
  sub: ['abone olun', 'Abone ol!', 'kanala abone olmayı unutmayın', 'abone olmayı da unutma', 'abone olursanız çok sevinirim', 'abone olur musunuz', 'abone olabilirsiniz arkadaşlar', 'abone olmadıysanız olun artık',
    'a bone olun', 'abo ne olun', 'aboneyi olun', "abone'yi olun", 'habone olun', 'abona olun', 'aboneolun', 'abone olum lütfen', 'abone olsanıza ya', 'hadi abone olalım', 'abone olmanızı rica ediyorum',
    'abone butonuna basın', 'abone tuşuna basmayı unutmayın', 'abone kalın', 'abone olmak ister misiniz', 'olun abone', 'bir abone olun ya', 'hâlâ abone değilseniz abone olun', 'kanala abone oldunuz mu',
    'zile basın', 'zile basmayı unutmayın', 'zili açın', 'bildirimleri açın', 'bildirimleri açmayı unutmayın', 'kanalı takip edin', 'takip etmeyi unutmayın', 'arkadaşlar takip edin', 'takipte kalın', 'takibe alın',
    'kanalı destekleyin', 'kanala katılın', 'kanala destek olun', 'abone olmayanlar abone olsun', 'abone olun diye söylüyorum hep', 'abone bekliyorum sizden', 'kanala yeni gelenler abone olursa sevinirim', 'eğer abone değilsen abone ol',
    'subscribe to the channel', 'consider subscribing', 'dont forget to subscribe', 'hit the bell', 'turn on notifications', 'follow for more', 'make sure you are subscribed'],
  like: ['beğenin', 'videoyu beğenin', 'videoyu beğenmeyi unutmayın', 'beğenmeyi unutmayın', 'beyenmeyi unutmayın', 'videoyu beğenirseniz sevinirim', 'videoyu beğenir misiniz', 'beğenseniz ne güzel olur', 'be ğenin videoyu', 'like atın', 'layk atın', 'bir like atın',
    'like at kanka', 'like atar mısınız', 'like atmayı unutmayın', "like'layın", 'layklayın', "like'ı patlatın", 'like tuşuna basın', 'beğeni atın', 'beğeni bırakın', "beğeninizi esirgemeyin", 'like bekliyorum', 'like gelsin', 'videoyu beğendiyseniz like atın',
    'videoyu hâlâ beğenmediyseniz ne bekliyorsunuz', 'atın like', 'like atıyoruz hemen', 'like this video', 'smash the like button', 'drop a like', 'give it a thumbs up'],
  comment: ['yorum yapın', 'yorum yapmayı unutmayın', 'yorum yazın', 'yorum atın', 'yorumlara yazın', 'yorumlarda buluşalım', 'yorumlarda görüşürüz', 'yorumlarda belirtin', 'yorumlarda görüşelim', 'yorumlarınızı bekliyorum', 'yorumlarınızı bırakın', 'yorum yaparsanız okurum',
    'yorum lara yazın', 'yazın yorumlara', 'yorum yapar mısınız', 'düşüncelerinizi yazın', 'fikirlerinizi yorumlarda paylaşın', 'aşağıya yazın', 'yorumlara alalım sizi', 'yorumları doldurun', 'yorum yapabilirsiniz',
    'comment down below', 'leave a comment', 'let me know in the comments', 'tell me in the comments what you think'],
  'like sub': ['beğenin abone', 'beğenin abone demiş ama', 'like ve abone unutmayın', 'abone olun beğenin', 'like atıp abone olun', 'abone like gelsin', 'beğenmeyi ve abone olmayı unutmayın', 'like and subscribe', 'videoyu beğenip kanala abone olmayı unutmayın'],
  'comment like sub': ['beğenin abone olun yorum yapın', 'like abone yorum unutmayın', 'abone olmayı beğenmeyi ve yorum yapmayı unutmayın', 'like abone ve yorum atın', 'like comment and subscribe'],
  'comment like': ['like atın yorum yapın', 'beğeni ve yorum bekliyorum', 'videoyu beğenin ve yorum yazın'],
  'comment sub': ['abone olun yorumlarda buluşalım']
};
const TOLD = ['bin abone olduk', 'yorumları okudum', 'yüz bin abone olduk arkadaşlar', '10 bin abone olalım dedik oldu', 'abone sayısı arttı', 'abone olan herkese teşekkürler', 'yeni abone olanlar hoş geldi', 'abone olmayı unutmuşum', 'abone olmayın sakın',
  'abone olun dedi adam', 'abone olup gitmiş adam', 'abone geldi', 'abonelerim çok iyi', 'aboneliğim bitmiş', 'abone olmanıza gerek yok', 'spora abone oldum', 'bone taktı kafasına', 'kanalı takip ediyorum abi', 'beni takip et', 'beni takip edin çabuk',
  'adamı takip edin', 'kapının ziline basın', 'zile bas', 'bana destek olun arkamdan', 'ben bunu beğendim', 'bu kılıcı beğenin', 'onu beğenmedi', 'çok beğeniyorum bu oyunu', 'bu silahı beğenen var mı', 'videoyu beğenmişler', 'videoyu beğenmediyseniz de canınız sağ olsun',
  'like atmış biri', 'like geldi', 'bin like gelmiş', 'like atmayın', 'laik bir ülkede yaşıyoruz', 'yorum yapmışlar', 'yorum yapan arkadaş haklı', 'yorumlarda yazmışsınız', 'yorumları gidene kadar cevaplarım', 'yorumlara bakıyorum', 'yorum yapmayın', 'yorumları okuyorum at geliyor',
  'bildirim geldi telefona', 'kapıyı açın', 'aşağıya inin', 'aşağıda düşman var ateş at', 'ok atın', 'şunu yapın', 'köyü yağmala at bas', 'buraya yazın adını', 'yerine geçin', 'videoyu çekiyorum artık', 'kanal boş kaldı', 'kapıyı açın zil çalıyor', 'yorum yapıyorsunuz sağ olun', 'yorumlarda yazdığınız gibi yapıyorum', 'bu adamın kanalına abone olmuştum',
  'I like the way', 'I like this video game', 'it looks like the channel is dead', 'people subscribe to him', 'he left a mark in the comments', 'follow me quick', 'I read the comments', 'the bell is ringing', 'they like and subscribe', ''];

for (const want of Object.keys(ASKED)) test(`heard as ${want}`, () => { for (const t of ASKED[want]) assert.strictEqual(kinds(t), want, t); });
test('things merely told, reported or refused are not calls', () => { for (const t of TOLD) assert.deepStrictEqual(C.findCalls(said(t)), [], t); });

test('odd recogniser output: one long text, joined marks, missing end', () => {
  assert.deepStrictEqual(C.findCalls([{ text: 'Videoyu beğenin, abone olun!', s: 10, e: 14 }]).map((c) => [c.kind, c.s]), [['like', 11], ['sub', 12]]);
  assert.deepStrictEqual(C.findCalls([{ text: 'abone', s: 1 }, { text: 'olun.', s: 1.4 }]), [{ s: 1, kind: 'sub' }]);
  assert.strictEqual(C.findCalls([{ text: 'Beg\u0306enin', s: 0, e: 1 }]).length, 1);
  assert.deepStrictEqual(C.findCalls([]), []);
});
test('the word itself sets the moment, not "video" said long before it', () => {
  assert.deepStrictEqual(C.findCalls(said('bu videonun sonuna geldik şimdi videoyu beğenmeyi unutmayın', 100)), [{ s: 102.4, kind: 'like' }]);
});

// Gercek kayit: videonun son saniyeleri, iki tur istek
const REAL = [[1880.13, 'videonun'], [1880.6, 'sonuna'], [1880.9, 'gelelim'], [1881.3, 'şimdi'], [1881.55, 'videoyu'], [1881.85, 'beğenmeyi'], [1882.25, 've'], [1882.35, 'kanala'], [1882.74, 'abone'], [1883.1, 'olmayı'], [1883.4, 'unutmayın'], [1884, 'görüşmek'],
  [1884.53, 'üzere'], [1884.8, 'serinin'], [1885, 'devamını'], [1885.3, 'istiyorsanız'], [1885.85, 'da'], [1885.95, 'beğenin'], [1886.22, 'abone'], [1886.43, 'demiş'], [1886.7, 'ama'], [1887, 'başka']].map(([s, text]) => ({ s, e: s + 0.25, text }));
const place = (calls, end, taken) => { const miss = []; return Object.assign(C.panelSpots(C.groupCalls(calls), { taken: taken || [], end, plan: P.plan, onMiss: (c) => miss.push(c) }), { miss }); };
const clicksOf = (spots) => [].concat(...spots.map((s) => s.clicks.map((c) => ({ kind: c.kind, t: s.at + c.at }))));
function sound(calls, spots, end, late) {
  const cl = clicksOf(spots);
  assert.strictEqual(cl.length + spots.miss.length, calls.length);
  spots.forEach((s, i) => {
    assert.ok(s.at >= 0 && s.at + s.dur <= end + 0.001, 'inside the video');
    if (i) assert.ok(s.at >= spots[i - 1].at + spots[i - 1].dur, 'no overlap');
    assert.deepStrictEqual(P.plan(s.clicks), { clicks: s.clicks, out: P.plan(s.clicks).out, dur: s.dur }, 'the drawn panel is the planned panel');
  });
  if (late !== undefined) cl.forEach((c, i) => assert.ok(c.kind === calls[i].kind && c.t - calls[i].s >= 0 && c.t - calls[i].s <= late, `${c.kind} ${c.t - calls[i].s}`));
}
test('real case: both rounds are answered by one panel, each click as the word is said', () => {
  const calls = C.findCalls(REAL), spots = place(calls, 1891.367);
  assert.deepStrictEqual(calls.map((c) => c.kind), ['like', 'sub', 'like', 'sub']);
  assert.strictEqual(spots.length, 1);
  sound(calls, spots, 1891.367, 0.65);
});
test('at the very end the panel gets shorter, clicks stay on time and the video does not grow', () => {
  for (const end of [1888.6, 1887.6, 1887.4]) { const calls = C.findCalls(REAL), s = place(calls, end); sound(calls, s, end, 0.65); assert.strictEqual(s.miss.length, 0); }
  const s = place([{ s: 599.7, kind: 'sub' }], 600); sound([{ s: 599.7, kind: 'sub' }], s, 600); assert.strictEqual(s.length, 1);
  assert.strictEqual(place([{ s: 0.2, kind: 'sub' }], 1).miss.length, 1);
});
test('repeated and scattered calls: nobody is dropped, nothing overlaps', () => {
  let seed = 5; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let n = 0; n < 300; n++) {
    let t = rnd() * 5; const calls = [];
    for (let i = 0; i < 12; i++) { t += 0.3 + rnd() * rnd() * 20; calls.push({ s: +t.toFixed(3), kind: P.ORDER[Math.floor(rnd() * 3)] }); }
    const s = place(calls, t + 4); sound(calls, s, t + 4); assert.strictEqual(s.miss.length, 0);
  }
});
test('running it again adds nothing; an older panel leaves room for the calls it did not answer', () => {
  const calls = C.findCalls(REAL), first = place(calls, 1891.367), again = first.map((x) => ({ s: x.at, e: x.at + x.dur }));
  assert.strictEqual(place(calls, 1891.367, again).length, 0);
  const s = place(calls, 1891.367, [{ s: 1879.677, e: 1884.477 }]);
  assert.deepStrictEqual(clicksOf(s).map((c) => c.kind), ['like', 'sub']);
  assert.ok(s[0].at >= 1884.477);
});
test('a button asked twice stays on and is pressed again', () => {
  const p = P.plan([{ kind: 'like', at: 1 }, { kind: 'sub', at: 2 }, { kind: 'like', at: 5 }]);
  assert.deepStrictEqual(P.pressed(p, 'like', 0.5), { on: false, dt: -1 });
  assert.deepStrictEqual(P.pressed(p, 'like', 4), { on: true, dt: 3 });
  assert.deepStrictEqual(P.pressed(p, 'like', 5), { on: true, dt: 0 });
  assert.ok(!P.pressed(p, 'comment', 6).on);
});
test('Shorts: a call after the closing text still gets the usual panel', () => {
  const o = { dur: 30, after: 3, before: 27.5, plan: P.plan };
  assert.strictEqual(C.shortPanelSpot(said('abone olun', 28.5), o).at, 12);
  const s = C.shortPanelSpot(said('videoyu beğenin abone olun', 25.5), o);
  assert.ok(s.at + s.dur <= 27.5 && s.clicks.length === 2);
});

test('a quiet call inside the talk is kept, the same words alone in silence are dropped', () => {
  const S = require('../js/speech.js'), seg = (s, e, t, p) => ({ s, e, t, words: t.split(' ').map((w, i) => ({ s: s + i * 0.3, e: s + i * 0.3 + 0.25, w, p })) });
  const quiet = seg(10, 13, 'abone olmayı unutmayın', 0.4);
  assert.ok(S.flattenWords([seg(6, 9, 'görüşmek üzere arkadaşlar', 0.9), quiet], 0, 'tr').some((w) => /abone/.test(w.text)));
  assert.equal(S.flattenWords([seg(1, 3, 'bir şey söyledim', 0.9), quiet], 0, 'tr').filter((w) => /abone/.test(w.text)).length, 0);
});

// ---------- hic istenmese de heyecanli anlardan sonra panel ----------
const hype = (moments, o) => C.hypePanelSpots(moments, Object.assign({ taken: [], end: 600, plan: P.plan, min: 3 }, o));
const clear = (spots, end, taken) => {
  const all = (taken || []).concat(spots.map((s) => ({ s: s.at, e: s.at + s.dur }))).sort((a, b) => a.s - b.s);
  all.forEach((x, i) => { if (i) assert.ok(x.s >= all[i - 1].e, 'no overlap'); });
  spots.forEach((s) => assert.ok(s.at >= 0 && s.at + s.dur <= end + 0.001, 'inside the video'));
};
test('hype panels: the most exciting moments win, the panel comes right after the peak', () => {
  const r = hype([{ e: 100, score: 9 }, { e: 110, score: 8 }, { e: 300, score: 5 }, { e: 450, score: 7 }, { e: 520, score: 1 }]);
  assert.deepStrictEqual(r.map((x) => x.at), [100.4, 300.4, 450.4]);
  assert.deepStrictEqual(r.map((x) => x.clicks.map((c) => c.kind)), [['like', 'sub'], ['sub'], ['like', 'sub', 'comment']]);
  r.forEach((x) => assert.deepStrictEqual(P.plan(x.clicks), { clicks: x.clicks, out: P.plan(x.clicks).out, dur: x.dur }));
  clear(r, 600);
});
test('hype panels: never in the opening or the last 20 seconds; missing ones are spread out', () => {
  const r = hype([{ e: 5, score: 9 }, { e: 590, score: 9 }]);
  assert.strictEqual(r.length, 3);
  r.forEach((x) => assert.ok(x.at >= 36 && x.at + x.dur <= 580, String(x.at)));
  r.forEach((x, i) => { if (i) assert.ok(x.at - r[i - 1].at >= 90, 'spread'); });
  assert.strictEqual(hype(null, { min: 5 }).length, 5);
});
test('hype panels: panels already there count toward the minimum and keep their distance', () => {
  const taken = [{ s: 100, e: 105 }, { s: 300, e: 305 }];
  const r = hype([{ e: 101, score: 9 }, { e: 130, score: 8 }, { e: 480, score: 2 }], { taken });
  assert.deepStrictEqual(r.map((x) => x.at), [480.4]);
  clear(r, 600, taken);
  assert.deepStrictEqual(hype([{ e: 200, score: 1 }], { taken: [50, 200, 400] }), []);
  assert.deepStrictEqual(hype([{ e: 200, score: 1 }], { min: 0 }), []);
});
test('hype panels: a short video gets as many as fit', () => {
  for (const end of [3, 8, 20, 45, 59, 90]) { const r = hype([{ e: end / 2, score: 1 }], { end, min: 5 }); assert.ok(r.length <= 5); clear(r, end); }
  assert.strictEqual(hype([], { end: 3 }).length, 0);
  assert.strictEqual(hype([], { end: 59 }).length, 3);
});
test('hype moments: shouting, short reactions and loud sound beat calm talk', () => {
  const calm = said('sonra buradan yavaşça ilerleyip kapıyı açacağız', 10), wild = said('oha vay be kaçtı!', 100);
  const top = (list) => list.slice().sort((a, b) => b.score - a.score)[0];
  assert.strictEqual(top(C.hypeMoments(calm.concat(wild))).e, wild[wild.length - 1].e);
  const loud = (t0) => (t0 >= 10 && t0 < 20 ? 1 : 0);
  assert.ok(top(C.hypeMoments(calm, loud)).e < 20);
  assert.deepStrictEqual(C.hypeMoments([]), []);
  assert.deepStrictEqual(C.hypeMoments(null), []);
});
test('a panel by hand needs a free place that fits', () => {
  const spans = [{ s: 100, e: 105 }];
  assert.strictEqual(C.panelFits(50, 4, spans, 600), '');
  assert.strictEqual(C.panelFits(102, 4, spans, 600), 'taken');
  assert.strictEqual(C.panelFits(97, 4, spans, 600), 'taken');
  assert.strictEqual(C.panelFits(598, 4, spans, 600), 'end');
  assert.strictEqual(C.panelFits(-1, 4, spans, 600), 'end');
});

// ---------- panel adimi (js/calls.js) ----------
const vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
function job(o) {
  const placed = [], els = { s_min: { value: String(o.min === undefined ? 3 : o.min) }, s_calls: {}, s_here: {}, info: {} };
  let run;
  const A = { $: (id) => els[id], T: (x) => x, log() {}, fmt: String, isCancelled: () => false, holdSeq: async () => {},
    timelineWords: async () => ({ words: o.words || [] }), sourceJob: (fn) => { run = fn({ clips: [] }); },
    evalJSX: async (c) => (/^toolPanelTimes/.test(c) ? JSON.stringify({ seqId: 'V', end: 600, at: (o.spans || []).map((x) => x.s) }) : /^getPlayheadSec/.test(c) ? String(o.playhead)
      : JSON.stringify((o.spans || []).map((x) => [x.s, x.e]))),
    evalJSXTimeout: async (c) => { placed.push(JSON.parse(c.slice(10, -1))); return 'OK|V2'; } };
  const win = { ACF: A, ACSUBPANEL: P, ACSTUDIOCORE: C, ACSTUDIO: { subSettings: () => ({ name: o.name === undefined ? 'Kanal' : o.name }), makePanel: async (k) => ({ path: 'p', dur: P.plan(k).dur }) } };
  const sb = { window: win, JSON };
  vm.createContext(sb); vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', 'calls.js'), 'utf8'), sb);
  return { placed, run: () => win.ACCALLS.addCallPanels({ clips: [] }), here: async () => { els.s_here.onclick(); return run; } };
}
test('no call at all: three panels are still put in; turned off, none', async () => {
  const a = job({});
  assert.strictEqual(await a.run(), '3 abone paneli');
  assert.strictEqual(a.placed.length, 3);
  const b = job({ min: 0 });
  assert.strictEqual(await b.run(), 'Konuşmada çağrı bulunamadı.');
  assert.strictEqual(b.placed.length, 0);
});
test('a spoken call keeps its moment and counts toward the three', async () => {
  const a = job({ words: said('abone olun', 200) });
  assert.strictEqual(await a.run(), '3 abone paneli');
  assert.ok(a.placed.some((x) => Math.abs(x.at - 200) < 1.5));
});
test('enough panels already, or no channel name: a plain sentence and nothing placed', async () => {
  const full = job({ spans: [{ s: 100, e: 105 }, { s: 250, e: 255 }, { s: 400, e: 405 }] });
  assert.strictEqual(await full.run(), 'Videoda yeterince abone paneli var.');
  const anon = job({ name: '' });
  assert.match(await anon.run(), /kanal adı yok/);
  assert.strictEqual(full.placed.length + anon.placed.length, 0);
});
test('by hand: one panel with all three buttons where the playhead is', async () => {
  const a = job({ playhead: 42 });
  await a.here();
  assert.strictEqual(a.placed.length, 1);
  assert.strictEqual(a.placed[0].at, 42);
  await assert.rejects(job({ playhead: 101, spans: [{ s: 100, e: 105 }] }).here(), /zaten bir abone paneli/);
  await assert.rejects(job({ playhead: 599 }).here(), /sığmıyor/);
  await assert.rejects(job({ playhead: 5, name: '' }).here(), /kanalını bağla/);
});
