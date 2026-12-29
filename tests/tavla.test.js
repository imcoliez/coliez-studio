// Tavla kurallari, ortak cay parasi, seriler ve basarimlar
const test = require('node:test'), assert = require('node:assert/strict');
const T = require('../js/oyun-tavla.js'), W = require('../js/oyun-cuzdan.js'), B = require('../js/oyun-21.js'), L = require('../js/oyun-laf.js'), D = require('../js/oyun-dama.js');

const pts = (o) => Array.from({ length: 26 }, (_, i) => o[i] || 0);
const pos = (me, op, left, extra) => Object.assign(T.create(1), { pts: [pts(me), pts(op)], turn: 0, phase: 'oyna', dice: left.slice(0, 2), left, open: null }, extra);
const key = (l) => l.map((m) => `${m.from}-${m.d}`).sort();

test('tavla: opening position, higher opening die starts, dice are fair and fixed by the seed', () => {
  const n = [0, 0, 0, 0, 0, 0];
  for (let i = 0; i < 3000; i++) { const s = T.create(i), r = T.act(s, s.turn, { t: 'roll' }).state; assert.equal(s.turn, s.open[0] > s.open[1] ? 0 : 1); r.dice.forEach((d) => n[d - 1]++); }
  for (const c of n) assert.ok(c > 850 && c < 1150, n.join());
  const s = T.create(5); assert.ok(T.valid(s)); assert.equal(T.pips(s.pts[0]), 167);
  assert.deepEqual(T.act(s, s.turn, { t: 'roll' }), T.act(s, s.turn, { t: 'roll' }));
});
test('tavla: a blocked point cannot be entered, a lone checker is hit and waits on the bar', () => {
  const s = pos({ 10: 1, 6: 14 }, { 19: 2, 20: 1, 1: 12 }, [4, 5]);      // rakibin 19'u bende 6, 20'si bende 5
  const r = T.act(s, 0, { t: 'move', from: 10, d: 5 }).state;
  assert.deepEqual([r.pts[0][5], r.pts[1][20], r.pts[1][25]], [1, 0, 1]);
  assert.equal(T.act(pos({ 10: 1, 7: 14 }, { 20: 2, 1: 13 }, [5, 1]), 0, { t: 'move', from: 10, d: 5 }), null);
});
test('tavla: checkers on the bar must enter first; all doors closed means pass', () => {
  const s = pos({ 25: 1, 6: 14 }, { 1: 5, 6: 10 }, [3, 6]);
  assert.deepEqual(key(T.moves(s)), ['25-3']);
  assert.equal(T.moves(pos({ 25: 1, 6: 14 }, { 1: 3, 2: 3, 3: 3, 4: 2, 5: 2, 6: 2 }, [3, 6])).length, 0);
});
test('tavla: both dice must be used when possible; if only one can be, the larger', () => {
  // 1 oynanirsa 6 da oynanir; once 6 oynanirsa 1 kapali kalir: yalnizca iki zari da kullandiran yol acik
  const a = pos({ 12: 1, 8: 1, 0: 13 }, { 24: 2, 22: 2, 1: 11 }, [6, 5]);
  assert.deepEqual(key(T.moves(a)), ['12-5', '8-6']);
  const b = pos({ 20: 1, 0: 14 }, { 16: 2, 1: 13 }, [6, 5]);             // 11 uzaktaki 9 kapali: tek zar oynanir, buyuk olan
  assert.deepEqual(key(T.moves(b)), ['20-6']);
});
test('tavla: bearing off exact, from the highest with a larger die, never with a checker outside', () => {
  assert.deepEqual(key(T.moves(pos({ 4: 1, 2: 1, 0: 13 }, { 1: 15 }, [6]))), ['4-6']);
  assert.ok(!key(T.moves(pos({ 7: 1, 2: 1, 0: 13 }, { 1: 15 }, [2]))).includes('2-2'));
  const won = T.act(pos({ 1: 1, 0: 14 }, { 6: 15 }, [1], { goal: 3 }), 0, { t: 'move', from: 1, d: 1 });
  assert.deepEqual([won.state.score, won.state.phase, won.state.result.mars, won.ev.includes('youMars')], [[2, 0], 'hand', true, true]);
  assert.deepEqual(T.act(won.state, 0, { t: 'next' }).state.turn, 0);
});
test('tavla: doubles give four moves, undo gives everything back until the turn is ended', () => {
  let s = pos({ 24: 2, 13: 5, 8: 3, 6: 5 }, { 24: 2, 13: 5, 8: 3, 6: 5 }, [2, 2, 2, 2]); const first = s.pts;
  for (let i = 0; i < 4; i++) { const m = T.moves(s)[0]; s = T.act(s, 0, { t: 'move', from: m.from, d: m.d }).state; }
  assert.equal(s.phase, 'tamam');
  let u = s; for (let i = 0; i < 4; i++) u = T.act(u, 0, { t: 'undo' }).state;
  assert.deepEqual([u.pts, u.left, u.phase], [first, [2, 2, 2, 2], 'oyna']);
  assert.equal(T.act(s, 0, { t: 'done' }).state.turn, 1);
});
test('tavla: whole matches are played with legal moves only, the opponent is quick and beats random play', () => {
  let wins = 0, slow = 0;
  for (let g = 0; g < 6; g++) {
    let s = T.create(g * 71 + 9, 3), n = 0;
    while (s.phase !== 'match') {
      assert.ok(++n < 9000); const who = T.turn(s); let a = { t: 'next' };
      if (who === 1) { const t0 = Date.now(); a = T.bot(T.view(s, 1), Math.random); slow = Math.max(slow, Date.now() - t0); }
      else if (who === 0) { const m = T.moves(s); a = s.phase === 'at' ? { t: 'roll' } : s.phase === 'pas' ? { t: 'pass' } : s.phase === 'tamam' ? { t: 'done' } : { t: 'move', from: m[n % m.length].from, d: m[n % m.length].d }; }
      const r = T.act(s, who === null ? 0 : who, a); assert.ok(r, JSON.stringify(a)); s = r.state; assert.ok(T.valid(s));
    }
    wins += s.result.winner;
  }
  assert.ok(wins >= 5); assert.ok(slow < 250, slow + ' ms');
});

const match = (g, ev, now) => (w) => W.after(w, g, ev, { phase: 'play' }, Object.assign({ phase: 'match', score: [101, 90], goal: 101 }, now), 0);
test('tea: one purse for all games, a win pays, streaks add a bonus and end with a loss', () => {
  const win = match('pisti', ['matchLost']), lose = match('pisti', ['matchWon']);
  let r = win(W.load()); assert.deepEqual([r.gain, r.bonus, r.run], [101, 0, 1]);
  r = win(r.w); assert.deepEqual([r.bonus, r.run], [10, 2]);
  r = win(r.w); assert.deepEqual([r.run, r.got.map((a) => a.id)], [3, ['g1']]);
  const best = r.w.best.pisti; r = lose(r.w);
  assert.deepEqual([r.w.streak.pisti, r.w.best.pisti, r.run], [0, best, 0]);
  assert.ok(r.w.tea > 200);
});
test('tea: 21 bets come out of and go back into the same purse', () => {
  let w = Object.assign(W.load(), { tea: 340, xp: { oyun: 0, is: 0 } }), s = Object.assign(B.create(3), { chips: 340 });
  for (let i = 0; i < 200 && w.tea >= 10; i++) {
    const a = s.phase === 'bet' || s.phase === 'done' ? { t: 'bet', v: 10 } : s.phase === 'sigorta' ? { t: 'insure', v: false } : s.phase === 'dealer' ? { t: 'dealer' } : { t: 'stand' };
    const r = B.act(s, B.turn(s), a), p = W.after(w, 'b21', r.ev, s, r.state, B.turn(s)), prizes = p.got.reduce((n, x) => n + x.prize, 0);
    assert.equal(p.w.tea, r.state.chips + prizes + p.gain + (p.up ? p.up.tea : 0));   // gain: biten elin kucuk cayi
    w = p.w; s = Object.assign({}, r.state, { chips: w.tea });
  }
  assert.ok(w.stat.b21.win > 0);
});
test('achievements: every game has its own, each is given once, texts exist in both languages', () => {
  for (const g of W.GAMES) assert.ok(W.LIST.filter((a) => a.game === g).length >= 6, g);
  assert.equal(new Set(W.LIST.map((a) => a.id)).size, W.LIST.length);
  for (const a of W.LIST) assert.ok(a.name.every(Boolean) && a.text.every(Boolean) && a.n > 0);
  const zor = match('satranc', ['matchLost'], { level: 'zor', me: 'b', past: new Array(30).fill(0) }), r = zor(W.load());
  assert.deepEqual(r.got.map((a) => a.id).sort(), ['s3', 's4', 's5']);
  assert.deepEqual(zor(r.w).got.filter((a) => a.game), []);
});
test('purse: a broken or old record is repaired', () => {
  assert.equal(W.load(null, 480).tea, 480);
  const w = W.load({ tea: 'x', got: ['p1', 'yok'], stat: { pisti: { win: -3 } }, streak: 7 });
  assert.deepEqual([w.tea, w.got, w.stat.pisti.win, w.stat.tavla], [200, ['p1'], 0, {}]);
});
test('21: hint splits small pairs, a split result is told by its total, a bust is told as a bust', () => {
  const hand = (c, up) => Object.assign(B.create(1), { phase: 'play', dealer: [up, 's9'], active: 0, hands: [{ c, bet: 10 }] });
  assert.deepEqual([B.hint(hand(['h2', 's2'], 'd3')), B.hint(hand(['h3', 's3'], 'd2')), B.hint(hand(['h4', 's4'], 'd6')), B.hint(hand(['h4', 's4'], 'd9'))], ['split', 'split', 'split', 'hit']);
  const s = Object.assign(B.create(1), { phase: 'dealer', dealer: ['s10', 'h8'], active: 2, hands: [{ c: ['h10', 'd10'], bet: 40, done: true, split: true }, { c: ['d9', 'c8'], bet: 20, done: true, split: true }] });
  assert.ok(B.act(s, 1, { t: 'dealer' }).ev.includes('youWin'));
  const b = Object.assign(B.create(1), { phase: 'play', shoe: ['d10'].concat(B.create(1).shoe), dealer: ['s7', 'h8'], hands: [{ c: ['h10', 'c6'], bet: 10 }] });
  assert.deepEqual(B.act(b, 0, { t: 'hit' }).ev, ['youBust']);
});
test('lines fit the game: no card talk in tavla, no "no undo" in chess; requests are understood', () => {
  for (const [g, bad] of [['tavla', /kart|ctrl/i], ['satranc', /kart|ctrl/i], ['okey', /kart/i]]) for (const ev of ['idle', 'win', 'gir', 'matchWon', 'matchLost']) for (let i = 0; i < 40; i++) assert.doesNotMatch(L.say({ game: g, ev, lang: 'tr', busy: i % 2 === 0, pct: '5', r: () => (i % 2 ? i / 40 : i / 200) }), bad);
  assert.deepEqual(['tavla oynayalım', 'bir el pişti atalım', 'play 21', 'let’s play pişti', 'play backgammon', 'tavla'].map(L.wants), ['tavla', 'pisti', 'b21', 'pisti', 'tavla', 'tavla']);
  for (const x of ['bir oyun videosu yap', 'elim ağrıyor', 'tavla videomu kes']) assert.equal(L.wants(x), '');
});

const bd = (o) => Array.from({ length: 64 }, (_, i) => o[i] || '.').join('');
test('dama: forward and sideways only, capture is a must and the longest one, no U-turn for a king', () => {
  assert.equal(D.moves(D.create(1).board, 0).length, 8);
  const at = (o) => D.moves(bd(o), 0).map((m) => `${m.from}>${m.to}x${m.caps.length}`).sort();
  assert.deepEqual(at({ 36: 'w', 0: 'b' }), ['36>28x0', '36>35x0', '36>37x0']);
  assert.deepEqual(at({ 36: 'w', 44: 'b', 0: 'b' }), ['36>28x0', '36>35x0', '36>37x0'], 'geriye yenmez');
  assert.deepEqual(at({ 36: 'w', 28: 'b', 19: 'b', 56: 'w', 57: 'b' }), ['36>18x2']);
  assert.ok(at({ 32: 'W', 34: 'b', 39: 'b' }).every((x) => /x1$/.test(x)));
});
test('dama: a man crowned on the far row, a player without moves loses, undo returns to own turn', () => {
  const s = Object.assign(D.create(1), { board: bd({ 8: 'w', 40: 'b', 63: 'b' }) }), r = D.act(s, 0, { t: 'move', from: 8, to: 0 });
  assert.equal(r.state.board[0], 'W'); assert.ok(r.ev.includes('youDama'));
  const e = D.act(Object.assign(D.create(1), { board: bd({ 36: 'w', 28: 'b' }) }), 0, { t: 'move', from: 36, to: 20 });
  assert.deepEqual([e.state.phase, e.state.winner, e.ev.includes('matchLost')], ['done', 0, true]);
  assert.equal(D.act(r.state, 0, { t: 'undo' }).state.board, s.board);
});
test('dama: whole games end, the opponent keeps the panel responsive and beats random play', () => {
  let wins = 0, slow = 0;
  for (let g = 0; g < 4; g++) {
    let s = D.create(g, 'orta', g % 2), n = 0;
    while (s.phase === 'play') {
      assert.ok(++n < 600); let a;
      if (s.side === 1) { const q = D.search(D.view(s), Math.random, { budget: 60 }); for (;;) { const t0 = Date.now(), end = q.step(12); slow = Math.max(slow, Date.now() - t0); if (end) break; } a = q.action(); }
      else { const l = D.legal(s); a = Object.assign({ t: 'move' }, l[(n * 7 + g) % l.length]); }
      const r = D.act(s, s.side, a); assert.ok(r); s = r.state; assert.ok(D.valid(s));
    }
    if (s.winner === 1) wins++;
  }
  assert.ok(wins >= 3, String(wins)); assert.ok(slow < 120, slow + ' ms');
});
test('how to play: every game has the same four short parts in both languages', () => {
  const Y = require('../js/oyun-yardim.js');
  assert.deepEqual(Y.GAMES.slice().sort(), W.GAMES.slice().sort());
  for (const g of Y.GAMES) for (const l of ['tr', 'en']) { const s = Y.steps(g, l); assert.equal(s.length, 4); for (const x of s) assert.ok(x.head && x.text.length > 30 && x.text.length < 340, g + ' ' + x.text.length); }
});

test('basarimlar: vale pistisi pisti, ciftten ya da okey atarak bitis de bitis sayilir', () => {
  const after = { score: [0, 0], goal: 101 }, stat = (g, ev) => W.after(W.load(null), g, ev, after, after, 0).w.stat[g];
  assert.strictEqual(stat('pisti', ['youValePisti']).youPisti, 1);
  assert.strictEqual(stat('pisti', ['youPisti', 'youValePisti']).youPisti, 1);
  const first = W.LIST.find((a) => a.id === 'o1').key;
  for (const e of ['youFinish', 'youPairs', 'youOkeyFinish']) assert.strictEqual(stat('okey', [e])[first], 1, e);
  const M = require('fs').readFileSync(require('path').join(__dirname, '../js/oyun-masa.js'), 'utf8');
  assert.match(M.slice(M.indexOf('function fresh1'), M.indexOf('function help')), /syncTea\(\)/, 'bastan baslayinca 21 masasi ortak keseyi gosterir');
});

test('dama: ayni kareye giden iki yolun hangi tasi yiyecegi secilir', () => {
  const G = require('../js/oyun-dama.js'), b = '.'.repeat(64).split('');
  b[51] = 'w'; b[43] = 'b'; b[34] = 'b'; b[36] = 'b'; b[25] = 'b'; b[29] = 'b'; b[0] = 'B';
  const s = Object.assign(G.create(1), { board: b.join('') }), all = G.legal(s), a = { from: 1, to: 9, caps: [2, 3] }, c = { from: 1, to: 9, caps: [2, 4] }, d = { from: 1, to: 9, caps: [3, 2] };
  assert.ok(all.length);
  assert.strictEqual(G.routes([a, c, d]).length, 2);
  assert.deepStrictEqual(G.differ([a, c]).sort(), [3, 4]);
  for (const m of all) assert.deepStrictEqual(G.act(s, 0, { t: 'move', from: m.from, to: m.to, path: m.path }).state.last.caps, m.caps);
});
test('satranc: zor seviye tek adimda ekrani dondurmaz', () => {
  const C = require('../js/oyun-satranc.js'), pos = C.fromFen('r2q1rk1/pp2bppp/2n1bn2/3p4/3P4/2NBBN2/PP2QPPP/R4RK1 w - - 0 1');
  const q = C.search({ board: pos.b.join ? pos.b.join('') : pos.b, side: pos.side, castle: pos.castle, ep: pos.ep, half: 0, keys: [], level: 'zor' }, () => 0.5);
  const cut = []; let end = false; while (!end) { const t0 = performance.now(); end = q.step(1); cut.push(performance.now() - t0); }
  cut.sort((x, y) => y - x); assert.ok(cut[5] < 60, 'adimlar kisa: ' + cut.slice(0, 6).map(Math.round));
});
test('geri alınıp yeniden kırılan pul başarımda bir kez sayılır, yeni turda sayım sürer', () => {
  const W = require('../js/oyun-cuzdan.js'), un = {};
  const at = (n, phase) => ({ phase: phase || 'oyna', past: Array(n).fill(0) }), go = (b, a, ev) => W.counted(un, 'tavla', 0, b, { state: a, ev });
  assert.deepEqual(go(at(0), at(1), ['youHit']), ['youHit']);
  for (let i = 0; i < 5; i++) { assert.deepEqual(go(at(1), at(0), ['undo']), []); assert.deepEqual(go(at(0), at(1), ['youHit']), []); }
  assert.deepEqual(go(at(1), at(0, 'at'), []), []);
  assert.deepEqual(go(at(0, 'at'), at(0), ['roll']), ['roll']); assert.deepEqual(go(at(0), at(1), ['youHit']), ['youHit']);
  let s = T.act(T.create(3), T.create(3).turn, { t: 'roll' }).state;
  for (let i = 0; i < 40 && !(s.turn === 0 && s.phase === 'oyna'); i++) { const a = s.phase === 'at' ? { t: 'roll' } : T.bot(s.turn ? T.view(s, 1) : s, () => 0.5), r = T.act(s, s.turn, a); if (!r) break; s = r.state; }
  const m = T.moves(s)[0], next = T.act(s, 0, { t: 'move', from: m.from, d: m.d }).state;
  assert.deepEqual(T.act(next, 0, { t: 'undo' }).ev, ['undo']);
});
test('satrançta oyun içinden "Yeni oyun" seriyi sıfırlayan yolu kullanır', () => {
  const M = require('fs').readFileSync(require('path').join(__dirname, '../js/oyun-masa.js'), 'utf8');
  assert.match(M, /fresh1\(\); react\(\['start'\]\);[^\n]*'again'\)/);
});
