// Chat Coliez ile oyun: kurallar, puan, deste butunlugu, rakibin yalnizca gordugunu kullanmasi, laflar.
const test = require('node:test');
const assert = require('node:assert');
const K = require('../js/oyun-kart.js');
const P = require('../js/oyun-pisti.js');
const B = require('../js/oyun-21.js');
const O = require('../js/oyun-okey.js');
const C = require('../js/oyun-satranc.js');
const L = require('../js/oyun-laf.js');

const pist = (over) => Object.assign(P.create(1), { turn: 0, table: [], hands: [['h5', 'h6'], ['d7', 'd8']], won: [[], []], pisti: [0, 0] }, over);
const play = (s, c) => P.act(s, s.turn, { t: 'play', c });

test('deste: 52 farkli kart, tohum ayni ise sira ayni', () => {
  assert.strictEqual(new Set(K.deck()).size, 52);
  assert.deepStrictEqual(K.shuffle(K.deck(), 7), K.shuffle(K.deck(), 7));
  assert.notDeepStrictEqual(K.shuffle(K.deck(), 7), K.shuffle(K.deck(), 8));
});

test('pisti: dagitim, alma, pisti 10, vale pistisi 20, vale her seyi alir', () => {
  const s = P.create(3);
  assert.deepStrictEqual([s.hands[0].length, s.hands[1].length, s.table.length, s.deck.length], [4, 4, 4, 40]);
  assert.notStrictEqual(K.rank(s.table[3]), 11);
  let r = play(pist({ table: ['s5'] }), 'h5');
  assert.deepStrictEqual([r.state.pisti[0], r.state.won[0].length, r.state.table.length], [10, 2, 0]);
  r = play(pist({ table: ['s11'], hands: [['h11', 'h6'], ['d7']] }), 'h11');
  assert.strictEqual(r.state.pisti[0], 20);
  r = play(pist({ table: ['s9'], hands: [['h11', 'h6'], ['d7']] }), 'h11');
  assert.deepStrictEqual([r.state.pisti[0], r.state.won[0].length], [0, 2], 'vale ile tek kart alinir, pisti sayilmaz');
  r = play(pist({ table: ['s2', 's9'] }), 'h5');
  assert.strictEqual(r.state.table.length, 3);
});

test('pisti: puanlar ve son alan yerdekileri toplar', () => {
  assert.deepStrictEqual(['c2', 'd10', 'h1', 's11', 's7'].map(P.value), [2, 3, 1, 1, 0]);
  const r = play(pist({ deck: [], table: ['c2', 'd10'], hands: [['h5'], []], won: [['h1'], ['s7', 's8', 's9']], last: 1 }), 'h5');
  assert.strictEqual(r.state.phase, 'hand');
  assert.deepStrictEqual(r.state.result.rows.map((x) => [x.cards, x.most, x.total]), [[1, 0, 1], [5, 3, 8]]);
});

test('21: kurpiyer 17de durur, as 1/11, blackjack 3:2, ikiye katla, ayir, bedava yeniden baslama', () => {
  assert.deepStrictEqual([B.total(['s1', 'h6']).n, B.total(['s1', 'h6', 'd9']).n, B.total(['s1', 'h1', 'd9']).n], [17, 16, 21]);
  const base = (shoe, over) => Object.assign(B.create(1), { shoe }, over);
  let s = B.act(base(['s1', 'h9', 's13', 'h7']), 0, { t: 'bet', v: 20 }).state;
  assert.deepStrictEqual([s.phase, s.hands[0].res, s.chips], ['done', 'bj', 230]);
  s = B.act(base(['s9', 'h10', 's8', 'h7', 'd5']), 0, { t: 'bet', v: 10 }).state;
  s = B.act(s, 0, { t: 'stand' }).state;
  const d = B.act(s, 1, { t: 'dealer' });
  assert.deepStrictEqual([d.state.dealer.length, d.state.phase, d.state.hands[0].res], [2, 'done', 'push'], '17de cekmez');
  s = B.act(base(['s5', 'h10', 's6', 'h7', 'd10']), 0, { t: 'bet', v: 20 }).state;
  s = B.act(s, 0, { t: 'double' }).state;
  s = B.act(s, 1, { t: 'dealer' }).state;
  assert.deepStrictEqual([s.hands[0].bet, s.chips], [40, 240]);
  s = B.act(base(['s8', 'h10', 'h8', 'h7', 'd10', 'c3']), 0, { t: 'bet', v: 10 }).state;
  s = B.act(s, 0, { t: 'split' }).state;
  assert.deepStrictEqual([s.hands.length, s.chips, B.can(s).split], [2, 180, false]);
  s = base(['s2'], { chips: 0, phase: 'done' });
  assert.strictEqual(B.act(s, 0, { t: 'bet', v: 10 }), null);
  assert.strictEqual(B.act(s, 0, { t: 'restart' }).state.chips, B.START);
});

test('21: kapali kart gorunmez, kurpiyerin secimi yok', () => {
  const s = B.act(Object.assign(B.create(1), { shoe: ['s9', 'h10', 's8', 'h7'] }), 0, { t: 'bet', v: 10 }).state;
  assert.strictEqual(B.view(s).dealer[1], '??');
  assert.deepStrictEqual(B.bot(), { t: 'dealer' });
});

test('okey: 106 tas, gosterge, sahte okey, dagitim', () => {
  assert.strictEqual(new Set(O.tiles()).size, 106);
  assert.deepStrictEqual(O.okeyOf('r13_0'), { c: 'r', n: 1 });
  assert.deepStrictEqual(O.info('*_0', 'k4_0'), { c: 'k', n: 5, wild: false, fake: true });
  assert.strictEqual(O.info('k5_1', 'k4_0').wild, true);
  const s = O.create(5);
  assert.deepStrictEqual([s.hands.map((h) => h.length), s.stock.length, s.ind[0] !== '*', s.points], [[15, 14, 14, 14], 48, true, [20, 20, 20, 20]]);
  assert.ok(!O.valid(Object.assign({}, s, { hands: s.hands.slice(0, 2) })), 'iki kisilik eski kayit acilmaz');
  assert.ok(O.valid(s));
});

test('okey: per kurallari, 12-13-1 gecerli, 13-1-2 gecersiz, cift ve okey', () => {
  const ind = 's6_0';   // okey: sari 7
  const win = (h) => O.complete(h, ind);
  const rest = ['r3_0', 'r4_0', 'r5_0', 'r6_0', 'k9_0', 'm9_0', 's9_0', 'm1_0', 'm2_0', 'm3_0', 'm4_0'];
  assert.strictEqual(win(rest.concat('k12_0', 'k13_0', 'k1_0')), 'per');
  assert.strictEqual(win(rest.concat('k13_0', 'k1_0', 'k2_0')), '');
  assert.strictEqual(win(rest.concat('k12_0', 's7_0', 'k1_0')), 'per', 'okey eksik tasin yerine gecer');
  assert.strictEqual(win(rest.concat('r9_0', 'r9_1', 'k1_0')), '', 'ayni renk iki tas grup olmaz');
  const pairs = [].concat(...['r1', 'r3', 'k5', 'm8', 's2', 'k11'].map((x) => [x + '_0', x + '_1']));
  assert.strictEqual(win(pairs.concat('m13_0', 's7_1')), 'cift');
});

test('okey: bitis kuralla denetlenir, okey atarak bitme daha cok puan goturur, yandan alma', () => {
  const s = O.create(9), ind = 's6_0';
  const good = ['r3_0', 'r4_0', 'r5_0', 'r6_0', 'k9_0', 'm9_0', 's9_0', 'm1_0', 'm2_0', 'm3_0', 'm4_0', 'k10_0', 'k11_0', 'k12_0'];
  const mk = (extra) => Object.assign({}, s, { ind, turn: 0, hands: [good.concat(extra), s.hands[1]] });
  assert.strictEqual(O.act(mk('r13_0'), 0, { t: 'finish', x: 'r3_0' }), null);
  assert.strictEqual(O.act(mk('r13_0'), 0, { t: 'finish', x: 'r13_0' }).state.points[1], 18);
  assert.strictEqual(O.act(mk('s7_0'), 0, { t: 'finish', x: 's7_0' }).state.points[1], 16);
  let t = O.act(mk('r13_0'), 0, { t: 'discard', x: 'r13_0' }).state;
  t = O.act(t, 1, { t: 'take' }).state;
  assert.ok(t.hands[1].includes('r13_0'));
  assert.strictEqual(t.piles[0].length, 0);
});

test('okey: sira saga doner, yalnizca soldakinin son tasi alinir, puan herkesten gider', () => {
  let s = O.create(9);
  const draw = (who) => { s = O.act(s, who, { t: 'draw' }).state; }, drop = (who) => { const x = s.hands[who].find((t) => !O.info(t, s.ind).wild); s = O.act(s, who, { t: 'discard', x }).state; return x; };
  const first = drop(0);
  assert.strictEqual(O.turn(s), 1);
  assert.strictEqual(O.act(s, 2, { t: 'draw' }), null, 'sirasi gelmeyen oynayamaz');
  draw(1); drop(1);
  assert.notStrictEqual(O.view(s, 2).oppTop, first);
  assert.ok(s.piles[0].includes(first), 'ikinci kisi ilk atilani alamaz');
  draw(2); drop(2); draw(3);
  const last = drop(3);
  assert.strictEqual(O.view(s, 0).oppTop, last);
  assert.ok(O.act(s, 0, { t: 'take' }).state.hands[0].includes(last));
  const good = ['r3_0', 'r4_0', 'r5_0', 'r6_0', 'k9_0', 'm9_0', 's9_0', 'm1_0', 'm2_0', 'm3_0', 'm4_0', 'k10_0', 'k11_0', 'k12_0'];
  const end = (who, points) => O.act(Object.assign({}, s, { ind: 's6_0', turn: who, points, hands: s.hands.map((h, p) => (p === who ? good.concat('r13_0') : h)) }), who, { t: 'finish', x: 'r13_0' });
  assert.deepStrictEqual(end(2, [20, 20, 20, 20]).state.points, [18, 18, 20, 18]);
  const over = end(2, [9, 2, 5, 9]);
  assert.strictEqual(over.state.phase, 'match');
  assert.ok(over.ev.includes('matchLost'), 'en cok puan kullanicida: Chat Coliez kaybetti');
  assert.ok(end(2, [5, 2, 9, 5]).ev.includes('matchOther') && end(2, [5, 12, 4, 2]).ev.includes('matchWon'));
});

test('kazanana kazandin, kaybedene kaybettin denir', () => {
  assert.strictEqual(L.lines('pisti', 'matchLost'), L.BANKS.win);
  assert.strictEqual(L.lines('satranc', 'matchWon'), L.BANKS.lose);
});

test('okey: "Diz" hicbir tasi kaybetmez', () => {
  for (let seed = 1; seed <= 25; seed++) {
    const s = O.create(seed), a = O.arrange(s.hands[0], s.ind);
    assert.deepStrictEqual([].concat(...a.sets, a.rest).sort(), s.hands[0].slice().sort());
  }
});

test('okey: Seri Diz ve Cift Diz her peri ayri birakir, iki sirayi da kullanir, tas kaybetmez', () => {
  for (let seed = 1; seed <= 60; seed++) for (const kind of ['per', 'cift']) {
    const s = O.create(seed), a = O.arrange(s.hands[0], s.ind, kind), r = O.lay(a.sets, a.rest, s.ind, 12);
    assert.strictEqual(r.length, 24);
    assert.deepStrictEqual(r.filter(Boolean).sort(), s.hands[0].slice().sort());
    assert.ok(r.slice(0, 12).some(Boolean) && r.slice(12).some(Boolean));
    a.sets.forEach((g) => {
      const at = r.indexOf(g[0]), end = at + g.length;
      assert.deepStrictEqual(r.slice(at, end), g);
      assert.ok(at % 12 === 0 || r[at - 1] === null, `per bitisik: ${seed} ${kind}`);
      assert.ok(end % 12 === 0 || r[end] === null, `per bitisik: ${seed} ${kind}`);
    });
  }
});

test('okey: tas iki tasin arasina girer, otekiler kayar, yer degistirmez', () => {
  const R = (s) => s.split('').map((x) => (x === '.' ? null : x)), J = (r) => r.map((x) => x || '.').join(''), go = (s, f, t, after) => J(O.insert(R(s), f, t, after, 6).rack);
  assert.strictEqual(go('abc..d......', 5, 1, false), 'adbc........');
  assert.strictEqual(go('abc..d......', 5, 1, true), 'abdc........');
  assert.strictEqual(go('abcd........', 0, 2, true), 'bcad........', 'ayni sirada kendi bos yeri kapanir');
  assert.strictEqual(go('abc.........', 0, 4, false), '.bc.a.......');
  assert.strictEqual(go('abcdefg.....', 6, 2, false), 'abgcdef.....'.slice(0, 12), 'dolu sirada sondaki tas oteki siraya gecer');
  assert.strictEqual(go('abcdefg.....', 6, 5, true), 'bcdefga.....');
  for (let f = 0; f < 12; f++) for (let t = 0; t < 12; t++) for (const a of [true, false]) assert.strictEqual(go('abcdefg.hi..', f, t, a).split('').sort().join(''), '...abcdefghi');
});

test('200 tohumlu tam el donmadan biter, kart ve tas kaybolmaz', () => {
  for (const [name, G, n] of [['pisti', P, 100], ['okey', O, 30]]) {
    for (let seed = 1; seed <= n; seed++) {
      let s = G.create(seed), steps = 0;
      const r = K.rng(seed);
      while (s.phase === 'play') {
        const who = G.turn(s), res = G.act(s, who, G.bot(G.view(s, who), r));
        assert.ok(res, `${name} ${seed}: gecersiz hamle`);
        s = res.state;
        assert.ok(++steps < 700, `${name} ${seed}: bitmiyor`);
        assert.ok(G.valid(s), `${name} ${seed}: butunluk`);
      }
    }
  }
  for (let seed = 1; seed <= 70; seed++) {
    let s = B.create(seed), steps = 0;
    const r = K.rng(seed);
    while (steps++ < 300) {
      let who = 0, a;
      if (s.phase === 'dealer') { who = 1; a = B.bot(); }
      else if (s.phase === 'play') { const c = B.can(s); a = { t: c.split ? 'split' : c.double && r() < 0.2 ? 'double' : r() < 0.5 ? 'hit' : 'stand' }; }
      else if (s.phase === 'sigorta') a = { t: 'insure', v: r() < 0.5 };
      else a = s.chips < 10 ? { t: 'restart' } : { t: 'bet', v: 10 };
      const res = B.act(s, who, a);
      assert.ok(res, `21 ${seed}: ${a.t}`);
      s = res.state;
      assert.ok(B.valid(s), `21 ${seed}: butunluk`);
    }
  }
});

test('rakip gizli bilgiyi kullanmaz: gorunmeyen kartlar degisse de ayni karar', () => {
  for (let seed = 1; seed <= 40; seed++) {
    const s = P.create(seed), hidden = K.shuffle(s.hands[0].concat(s.deck), seed + 1);
    const other = Object.assign({}, s, { hands: [hidden.slice(0, 4), s.hands[1]], deck: hidden.slice(4), table: s.table.slice(0, 3).reverse().concat(s.table[3]) });
    assert.deepStrictEqual(P.view(other, 1), P.view(s, 1));
    assert.deepStrictEqual(P.bot(P.view(other, 1), K.rng(1)), P.bot(P.view(s, 1), K.rng(1)));
    const o = O.create(seed), mix = K.shuffle(o.hands[0].concat(o.stock), seed + 2);
    const o2 = Object.assign({}, o, { hands: [mix.slice(0, 15), ...o.hands.slice(1)], stock: mix.slice(15) });
    assert.deepStrictEqual(O.view(o2, 1), O.view(o, 1));
    assert.ok(!('hands' in O.view(o, 1)) && !('stock' in P.view(s, 1).hand));
  }
});

test('satranc: perft (baslangic ve Kiwipete)', () => {
  const start = C.posOf(C.create(1));
  assert.deepStrictEqual([1, 2, 3, 4].map((d) => C.perft(start, d)), [20, 400, 8902, 197281]);
  const kiwi = C.fromFen('r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1');
  assert.deepStrictEqual([1, 2, 3].map((d) => C.perft(kiwi, d)), [48, 2039, 97862]);
});

const sq = (name) => (8 - +name[1]) * 8 + 'abcdefgh'.indexOf(name[0]);
const moveAll = (list) => list.split(' ').reduce((s, m) => C.act(s, C.turn(s), { t: 'move', from: sq(m.slice(0, 2)), to: sq(m.slice(2, 4)), promo: m[4] }).state, C.create(1));
const from = (fen) => { const p = C.fromFen(fen); return Object.assign(C.create(1), { board: p.b.join(''), side: p.side, castle: p.castle, ep: p.ep, half: p.half, keys: [C.keyOf(p)] }); };

test('satranc: mat, pat, uc tekrar, 50 hamle, yetersiz tas, terfi, gecerken alma, geri al', () => {
  assert.strictEqual(moveAll('f2f3 e7e5 g2g4 d8h4').status, 'mate');
  assert.strictEqual(C.act(from('7k/8/5K2/8/8/8/8/6Q1 w - - 0 1'), 0, { t: 'move', from: sq('g1'), to: sq('g6') }).state.status, 'stalemate');
  assert.strictEqual(moveAll('g1f3 g8f6 f3g1 f6g8 g1f3 g8f6 f3g1 f6g8').status, 'repeat');
  assert.strictEqual(C.act(from('7k/8/5K2/8/8/8/8/R7 w - - 99 80'), 0, { t: 'move', from: sq('a1'), to: sq('a2') }).state.status, 'fifty');
  assert.strictEqual(C.act(from('7k/8/8/8/8/8/1q6/K7 w - - 0 1'), 0, { t: 'move', from: sq('a1'), to: sq('b2') }).state.status, 'material');
  const up = C.act(from('8/P6k/8/8/8/8/7K/8 w - - 0 1'), 0, { t: 'move', from: sq('a7'), to: sq('a8'), promo: 'n' });
  assert.strictEqual(up.state.board[sq('a8')], 'N');
  const ep = moveAll('e2e4 a7a6 e4e5 d7d5 e5d6');
  assert.strictEqual(ep.board[sq('d5')], '.');
  const back = C.act(moveAll('e2e4 e7e5'), 0, { t: 'undo' }).state;
  assert.deepStrictEqual([back.board, back.side, back.keys.length], [C.START, 'w', 1]);
});

test('satranc: rakip her seviyede kurala uygun oynar, bir hamlelik mati gorur, sure asmaz', () => {
  for (const level of C.LEVELS) {
    let s = C.create(2, level);
    const r = K.rng(4);
    for (let i = 0; i < (level === 'zor' ? 4 : 12) && s.phase === 'play'; i++) {
      const res = C.act(s, C.turn(s), C.bot(C.view(s), r, { budget: 200 }));
      assert.ok(res, level + ' gecersiz hamle');
      s = res.state;
    }
    assert.ok(C.valid(s));
  }
  for (const level of ['orta', 'zor']) {
    const s = Object.assign(moveAll('f2f3 e7e5 g2g4'), { level });
    assert.strictEqual(C.act(s, 1, C.bot(C.view(s), K.rng(1))).state.status, 'mate');
  }
});

test('laf: her oyunda en az 25, TR ve EN tam, ust uste ayni laf yok', () => {
  for (const game of ['pisti', 'b21', 'okey', 'satranc']) {
    const all = Object.values(L.BANKS[game]).flat().concat(L.BANKS.common, L.BANKS.long);
    assert.ok(Object.values(L.BANKS[game]).flat().length >= 25, `${game}: ${Object.values(L.BANKS[game]).flat().length}`);
    assert.ok(all.every((x) => x[0] && x[1]));
    for (const ev of ['idle', 'long', 'start', 'matchWon'].concat(Object.keys(L.BANKS[game]))) {
      let last = '';
      const r = K.rng(8);
      for (let i = 0; i < 40; i++) {
        const line = L.say({ game, ev, lang: 'tr', last, r });
        if ((L.lines(game, ev) || []).length > 1) assert.notStrictEqual(line, last);
        if (line) last = line;
        assert.ok(!/render/i.test(line), 'is yokken render yok: ' + line);
      }
    }
  }
  for (const key of Object.keys(L.TEXT)) assert.ok(L.TEXT[key][0] && L.TEXT[key][1], key);
});

test('laf: is surerken render lafi, yuzde bilinmiyorsa bos kalmaz', () => {
  const r = K.rng(3), seen = [];
  for (let i = 0; i < 200; i++) seen.push(L.say({ game: 'pisti', ev: 'idle', lang: 'tr', busy: true, pct: i % 2 ? '42' : '', r }));
  assert.ok(seen.some((x) => /render/i.test(x)) && seen.some((x) => x.includes('42')));
  assert.ok(seen.every((x) => x && !x.includes('{p}')));
});

test('sohbetten oyun istegi: yalnizca mesajin tamami oyunsa', () => {
  const got = ['pişti oynayalım', 'Aga okey atalım mı?', 'blackjack', 'satranç oynayalım', 'oyun oynayalım', 'hadi bir pişti', "let's play chess", '21 oynayalım'].map(L.wants);
  assert.deepStrictEqual(got, ['pisti', 'okey', 'b21', 'satranc', 'menu', 'pisti', 'satranc', 'b21']);
  for (const no of ['okey', 'aga okey', 'tamam', 'oyun', 'oyun adı Warband', 'bu oyun için başlık yaz', '21 shorts yap', 'satranç videosuna kapak yap']) assert.strictEqual(L.wants(no), '', no);
});

test('21: sigorta bahsin yarisi, 2:1 oder; ipucu temel stratejiye uyar ve hep gecerli bir hamledir', () => {
  const base = (shoe, over) => Object.assign(B.create(1), { shoe }, over), bet = (shoe, v = 20) => B.act(base(shoe), 0, { t: 'bet', v }).state;
  let s = bet(['s9', 'h1', 's8', 'h13']);
  assert.deepStrictEqual([s.phase, s.chips, B.view(s).dealer], ['sigorta', 180, ['h1', '??']]);
  assert.strictEqual(B.act(s, 0, { t: 'hit' }), null, 'once sigorta sorusu');
  assert.equal(B.act(Object.assign(JSON.parse(JSON.stringify(s)), { chips: s.bet / 2 - 1 }), 0, { t: 'insure', v: true }), null);   // cayi yetmeyen sigorta alamaz
  const yes = B.act(s, 0, { t: 'insure', v: true }).state, no = B.act(s, 0, { t: 'insure', v: false }).state;
  assert.deepStrictEqual([yes.phase, yes.chips, no.phase, no.chips], ['done', 200, 'done', 180]);
  s = B.act(bet(['s9', 'h1', 's8', 'h7']), 0, { t: 'insure', v: true }).state;
  assert.deepStrictEqual([s.phase, s.chips], ['play', 170]);
  const tip = (a, b, up) => B.hint(Object.assign(bet([a, 's2', b, 'h3']), { phase: 'play', dealer: [up, 'h3'] }));
  assert.deepStrictEqual([tip('s8', 'h8', 'd10'), tip('s6', 'h5', 'd6'), tip('s10', 'h6', 'd10'), tip('s10', 'h6', 'd6'), tip('s10', 'h2', 'd3'), tip('s1', 'h7', 'd9'), tip('s10', 'h10', 'd6'), tip('s5', 'h5', 'd1')],
    ['split', 'double', 'hit', 'stand', 'hit', 'hit', 'stand', 'hit']);
  for (let seed = 1; seed <= 200; seed++) {
    let x = B.act(B.create(seed), 0, { t: 'bet', v: 10 }).state;
    if (x.phase === 'sigorta') x = B.act(x, 0, { t: 'insure', v: false }).state;
    for (let i = 0; x.phase === 'play'; i++) { const r = B.act(x, 0, { t: B.hint(x) }); assert.ok(r && i < 30, `ipucu ${seed}`); x = r.state; }
  }
});
test('pisti: kagit saymayan siradan oyuncu maclarin yaklasik yarisini kazanir', () => {
  const plain = (v, r) => {
    const m = v.hand.find((c) => v.top && K.rank(c) === K.rank(v.top)), J = v.hand.find((c) => K.rank(c) === 11), soft = v.hand.filter((c) => K.rank(c) !== 11), pool = soft.length ? soft : v.hand;
    return m || (J && v.size >= 3 ? J : pool[Math.floor(r() * pool.length)]);
  };
  for (const goal of [51, 101]) {
    let won = 0; const N = 800;
    for (let g = 0; g < N; g++) {
      const r = K.rng(g * 7 + 3); let s = P.create(g * 1013 + 17, goal);
      while (s.phase !== 'match') {
        const w = P.turn(s);
        s = (s.phase === 'hand' ? P.act(s, 0, { t: 'next' }) : P.act(s, w, w === 0 ? { t: 'play', c: plain(P.view(s, 0), r) } : P.bot(P.view(s, 1), r))).state;
      }
      if (s.result.winner === 0) won++;
    }
    assert.ok(won / N > 0.43 && won / N < 0.57, `${goal}: %${(100 * won / N).toFixed(1)}`);
  }
});
test('pisti: bitis puani 51 / 101 / 151 yalnizca mac basinda secilir, sonraki el ve macta korunur', () => {
  const P = require('../js/oyun-pisti.js');
  let s = P.act(P.create(3), 0, { t: 'goal', v: 51 }).state;
  assert.strictEqual(P.goal(s), 51);
  assert.strictEqual(P.act(s, 0, { t: 'goal', v: 7 }), null);
  const r = K.rng(5);
  for (let i = 0; s.phase !== 'match' && i < 3000; i++) {
    const w = P.turn(s);
    s = s.phase === 'hand' ? P.act(s, 0, { t: 'next' }).state : P.act(s, w, P.bot(P.view(s, w), r)).state;
    if (s.score[0] + s.score[1]) assert.strictEqual(s.phase === 'match' || P.act(s, 0, { t: 'goal', v: 151 }) === null, true);
  }
  assert.ok(s.phase === 'match' && Math.max(...s.score) >= 51 && Math.max(...s.score) < 101);
  assert.strictEqual(P.goal(P.act(s, 0, { t: 'new' }).state), 51);
  const old = P.create(1); delete old.goal;
  assert.strictEqual(P.goal(old), 101);
});
test('satranc: siyahla da oynanir; rakip baslar, geri al ve kazanan dogru taraftadir, baslamis oyun yanmaz', () => {
  const S = require('../js/oyun-satranc.js');
  let s = S.act(S.create(1, 'kolay'), 0, { t: 'swap' }).state;
  assert.deepStrictEqual([S.mine(s), S.turn(s), s.level], ['b', 1, 'kolay']);
  const go = (who, from, to) => { const r = S.act(s, who, { t: 'move', from, to }); assert.ok(r, `${from}-${to}`); s = r.state; return r.ev; };
  go(1, 53, 45);                         // f3
  assert.strictEqual(S.canSwap(s), true);
  go(0, 12, 28);                         // e5
  assert.strictEqual(S.act(s, 0, { t: 'swap' }), null);
  go(1, 54, 38);                         // g4
  const undone = S.act(s, 0, { t: 'undo' });
  assert.deepStrictEqual([S.turn(undone.state), undone.state.past.length], [0, 1], 'kendi son hamlesinden onceye doner');
  assert.ok(go(0, 3, 39).indexOf('matchLost') >= 0);      // Vh4 mat: kullanici kazanir
  assert.deepStrictEqual([s.phase, S.turn(s), S.mine(S.act(s, 0, { t: 'new' }).state)], ['done', null, 'b']);
  const old = S.create(1); delete old.me;
  assert.deepStrictEqual([S.mine(old), S.turn(old)], ['w', 0]);
});

// masa acikken sesle / sohbetle baska oyun istenince eski rakip beklemesi kaliyor, Chat Coliez giris ekraninin arkasinda oynuyordu
test('opening a game drops the rival move that was still waiting', () => {
  const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '../js/oyun-masa.js'), 'utf8');
  assert.match(src.match(/function start\(k\) \{[\s\S]*?\n  \}/)[0], /clearTimeout\(timer\); clearTimeout\(nag\);/);
});
