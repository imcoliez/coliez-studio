'use strict';
const test = require('node:test'), assert = require('node:assert');
const C = require('../js/shortscore.js'), R = require('../js/remind.js');
const vs = { parts: { hook: 25, energy: 10, react: 10, pace: 15, flow: 10, length: 10 }, good: [], bad: [{ t: 'Sesi sakin' }] };

test('bars: AI notes give clarity, peak and shareability; every value stays in 0..100', () => {
  const b = C.bars({ vs, notes: { ilgi: 8, net: 7, vurus: 9, paylas: 6 } });
  assert.deepStrictEqual(b.map((x) => [x.name, x.value]), [['Kanca', 80], ['Anlaşılırlık', 70], ['Doruk', 90], ['Paylaşılma', 60], ['Enerji', 50], ['Tempo', 100]]);
  for (const x of C.bars({ vs: { parts: { hook: 99 } }, notes: { ilgi: 99 } })) assert.ok(x.value >= 0 && x.value <= 100);
});
test('bars: without the AI only measured parts are shown', () => {
  assert.deepStrictEqual(C.bars({ vs }).map((x) => x.name), ['Kanca', 'Enerji', 'Tempo']);
  assert.ok(C.bars({ vs, notes: { ilgi: 5, net: 5, vurus: 5 } }).every((x) => x.name !== 'Paylaşılma'));
});
test('tip: AI advice first, otherwise a fix for the first known weakness', () => {
  assert.strictEqual(C.fixOf({ vs, tip: 'X' }), 'X');
  assert.strictEqual(C.fixOf({ vs }), C.FIXES['Sesi sakin']);
  assert.strictEqual(C.fixOf({ vs: { bad: [] } }), '');
});
test('opening: first sentence inside the clip, long speech is shortened', () => {
  const w = (t, s) => ({ text: t, s, e: s + 0.5 });
  assert.strictEqual(C.opening([w('önce', 0), w('Kaleyi', 5), w('ele', 6), w('geçirdik!', 7), w('sonra', 8)], 5, 20), 'Kaleyi ele geçirdik!');
  assert.match(C.opening(Array.from({ length: 60 }, (_, i) => w('kelime', i)), 0, 60), /\.\.\.$/);
  assert.strictEqual(C.opening([], 0, 5), '');
});
test('reminder: disappears only when both a Short and a saved cover exist', () => {
  assert.strictEqual(R.plan({ shorts: ['a.mp4'], covers: ['kapak_3.png'] }, false), null);
  const none = R.plan({ shorts: ['a.tmp.mp4'], covers: ['_kare_1.jpg'] }, false);
  assert.ok(none.shorts && none.cover && !none.pick);
  const drafts = R.plan({ shorts: ['a.mp4'], covers: [] }, true);
  assert.ok(!drafts.shorts && drafts.cover && drafts.pick);
  assert.ok(!R.plan({ shorts: [], covers: ['kapak_1.jpg'] }, true).cover);
});

const N = require('../js/shortscore.js');
test('Shorts title: Turkish capitals, one closing mark, no hashtag', () => {
  assert.strictEqual(N.titleOf('ayağımın altında kapsülün ne işi var', true), 'AYAĞIMIN ALTINDA KAPSÜLÜN NE İŞİ VAR!');
  assert.strictEqual(N.titleOf('ısı bitti mi', true), 'ISI BİTTİ Mİ?');
  assert.strictEqual(N.titleOf('bak bak!!! #shorts', true), 'BAK BAK!');
  assert.strictEqual(N.titleOf('...', true), '');
});
test('Shorts file base: valid on Windows, short enough in deep folders', () => {
  for (const raw of ['CON', 'A: B/C\\D|E*F?"<>', '...NOKTA', '%50 MI?', 'X'.repeat(300), 'UZUN KELİMELER '.repeat(20)]) for (const dir of ['C:\\a', 'C:\\' + 'k'.repeat(190)]) {
    const b = N.fileBase(raw, dir);
    assert.ok(/ #shorts$/.test(b) && !/[<>:"/\\|?*%\u0000-\u001f]/.test(b) && !/^\./.test(b), b);
    assert.ok((dir + '\\' + b + '_kapak_kare.jpg').length < 260, String(b.length));
    assert.ok(!/^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(b));
  }
});
test('Shorts title: the line plus only the game tag', () => {
  assert.strictEqual(N.fileBase('BU ÇOK BÜYÜK LAN!', 'C:\\a', 1, '#gta5'), 'BU ÇOK BÜYÜK LAN! #gta5');
  assert.deepStrictEqual(N.tagsOf('Grand Theft Auto V', '#gta5'), ['#gta5']);
  assert.deepStrictEqual(N.tagsOf('Minecraft', ''), ['#minecraft']);
  for (const [g, t] of [['1984', '#1984oyunu'], ['S.T.A.L.K.E.R. 2: Heart of Chornobyl', '#stalker2'], ['Tom Clancy’s Rainbow Six® Siege', '#tomclancysrainbowsixsiege'], ['Warhammer 40,000: Space Marine 2', '#warhammer40000'], ['', '#shorts']]) assert.deepStrictEqual(N.tagsOf(g, ''), [t]);
});
test('names and tags of an English video are English', () => {
  assert.deepStrictEqual(N.tagsOf('', ''), ['#shorts']);
  assert.strictEqual(N.nameAll([{ cands: [] }], [], () => false, '', '', false)[0].title, 'BEST MOMENT!');
  assert.strictEqual(N.nameAll([{ cands: [] }], [], () => false, '')[0].title, 'EN İYİ AN!');
});

test('a sentence that lost an unsure word is not a title', () => {
  const W = (l) => l.map(([text, s, e, p, seg]) => ({ text, s, e, p, seg }));
  const heard = W([['Şu', 0, 0.8, 0.088, 1], ['an', 1.7, 1.8, 0.99, 1], ['gerçekten', 1.8, 2.2, 0.99, 1], ['o', 2.2, 2.5, 0.99, 1], ['durumda', 2.5, 2.8, 0.99, 1], ['mıyız', 2.8, 3.3, 0.98, 1],
    ['Bence', 4.8, 5.6, 0.86, 2], ['o', 5.6, 5.8, 1, 2], ['durumda', 5.8, 6.2, 1, 2], ['değiliz', 6.2, 6.7, 1, 2]]);
  assert.deepStrictEqual(C.bestSentence(heard.slice(1), () => false, heard), ['Bence o durumda değiliz']);
  assert.equal(C.bestSentence(heard.slice(1), () => false).length, 2);           // onceki sozler bilinmiyorsa eskisi gibi
  assert.equal(C.bestSentence(heard, () => false, heard).length, 2);             // hicbir soz atilmadiysa ikisi de olur
});

test('a missing word after punctuation only invalidates its own sentence', () => {
  const heard = ['Kapıyı', 'hemen', 'kapat!', 'Sonra', 'buradan', 'hızla', 'uzaklaş'].map(
    (text, i) => ({ text, s: i / 5, e: (i + 1) / 5, seg: 1 }));
  assert.deepStrictEqual(C.bestSentence(heard.filter((_, i) => i !== 3), () => false, heard), ['Kapıyı hemen kapat!']);
});

test('a retained zero-duration word survives copying', () => {
  const words = ['Kapıyı', 'hemen', 'kapat!'].map((text, i) => ({ text, s: i / 5, e: i === 1 ? .2 : (i + 1) / 5 }));
  assert.deepStrictEqual(C.bestSentence(words, () => false, words.map(w => ({ ...w }))), ['Kapıyı hemen kapat!']);
  assert.deepStrictEqual(C.bestSentence(words, () => false, [...words, { text: 'ya', s: .3, e: .3 }]), []);
});
