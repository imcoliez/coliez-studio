// 21 (blackjack): Chat Coliez kurpiyer. Yalnizca oyun puani ("cay"): gercek para, odeme ya da satin alma yoktur.
// Kurpiyer butun 17'lerde durur; as 1/11; iki katina cikar; bir kez ayir; blackjack 3:2; as acikken sigorta (bahsin yarisi, 2:1).
(function (root) {
  'use strict';
  const K = root.ACOKART || require('./oyun-kart.js');
  const START = 200, BETS = [10, 20, 50];
  const point = (c) => Math.min(10, K.rank(c));
  function total(cards) {
    let n = cards.reduce((a, c) => a + point(c), 0);
    const soft = cards.some((c) => K.rank(c) === 1) && n + 10 <= 21;
    if (soft) n += 10;
    return { n, soft };
  }
  const natural = (cards) => cards.length === 2 && total(cards).n === 21;
  const create = (seed) => ({ seed: seed >>> 0, mixes: 0, shoe: K.shuffle(K.deck(), seed >>> 0), discard: [], hands: [], dealer: [], active: 0, chips: START, phase: 'bet', bet: BETS[0] });
  const turn = (s) => (s.phase === 'dealer' ? 1 : 0);

  function draw(s) {   // s yerinde guncellenen kopyadir (act icinde)
    if (!s.shoe.length) { s.mixes++; s.shoe = K.shuffle(s.discard, K.mix(s.seed, s.mixes)); s.discard = []; }
    return s.shoe.shift();
  }
  const clone = (s) => Object.assign({}, s, { shoe: s.shoe.slice(), discard: s.discard.slice(), dealer: s.dealer.slice(), hands: s.hands.map((h) => Object.assign({}, h, { c: h.c.slice() })) });
  function resolve(s, ev) {
    const d = total(s.dealer).n, dn = natural(s.dealer);
    s.hands.forEach((h) => {
      const n = total(h.c).n, pn = !h.split && natural(h.c);
      h.res = n > 21 ? 'lose' : pn ? (dn ? 'push' : 'bj') : dn ? 'lose' : d > 21 || n > d ? 'win' : n < d ? 'lose' : 'push';
      s.chips += h.res === 'bj' ? h.bet * 2.5 : h.res === 'win' ? h.bet * 2 : h.res === 'push' ? h.bet : 0;
    });
    const has = (r) => s.hands.some((h) => h.res === r);
    const won = s.hands.reduce((n, h) => n + (h.res === 'win' ? h.bet : h.res === 'lose' ? -h.bet : 0), 0);   // ayrilmis ellerin toplami
    if (!s.hands.every((h) => total(h.c).n > 21)) ev.push(has('bj') ? 'blackjack' : d > 21 && won > 0 ? 'dealerBust' : won > 0 ? 'youWin' : won < 0 ? (dn ? 'dealerNatural' : 'youLose') : 'push');   // hepsi yandiysa 'youBust' zaten soylendi
    if (s.chips < BETS[0]) ev.push('broke');
    s.phase = 'done';
  }
  function advance(s, ev) {
    while (s.active < s.hands.length && s.hands[s.active].done) s.active++;
    if (s.active < s.hands.length) return;
    if (s.hands.every((h) => total(h.c).n > 21)) resolve(s, ev);
    else s.phase = 'dealer';
  }
  // kurpiyer as ya da onluk gosteriyorsa kapali karta bakar: iki katina cikilmadan el biter
  function peek(s, ev) { if (natural(s.hands[0].c) || natural(s.dealer)) resolve(s, ev); }
  // Ipucu: temel strateji (kurpiyer butun 17'lerde durur). Yalnizca acik kartlara bakar
  function hint(s) {
    const h = s.hands[s.active], up = K.rank(s.dealer[0]) === 1 ? 11 : point(s.dealer[0]), ok = can(s), x = total(h.c), between = (a, b) => up >= a && up <= b;
    if (ok.split) {
      const r = K.rank(h.c[0]);
      if (r === 1 || r === 8 || (r === 9 && up !== 7 && up < 10) || (r === 7 && up <= 7) || (r === 6 && up <= 6) || ((r === 2 || r === 3) && up <= 7) || (r === 4 && between(5, 6))) return 'split';
    }
    if (x.soft) {
      if (ok.double && ((x.n >= 13 && x.n <= 14 && between(5, 6)) || (x.n >= 15 && x.n <= 16 && between(4, 6)) || (x.n >= 17 && x.n <= 18 && between(3, 6)))) return 'double';
      return x.n >= 19 || (x.n === 18 && up <= 8) ? 'stand' : 'hit';
    }
    if (ok.double && ((x.n === 11 && up !== 11) || (x.n === 10 && up <= 9) || (x.n === 9 && between(3, 6)))) return 'double';
    return x.n >= 17 || (x.n >= 13 && up <= 6) || (x.n === 12 && between(4, 6)) ? 'stand' : 'hit';
  }
  function act(state, who, a) {
    const s = clone(state), ev = [];
    if (a.t === 'restart') {
      if (s.chips >= BETS[0] || (s.phase !== 'done' && s.phase !== 'bet')) return null;
      return { state: create(K.mix(s.seed, 99 + s.mixes)), ev: ['restart'] };
    }
    if (a.t === 'bet') {
      if (who !== 0 || (s.phase !== 'bet' && s.phase !== 'done') || BETS.indexOf(a.v) < 0 || a.v > s.chips) return null;
      s.discard = s.discard.concat(s.dealer, ...s.hands.map((h) => h.c));
      s.chips -= a.v; s.bet = a.v; s.active = 0; s.dealer = [];
      s.hands = [{ c: [], bet: a.v, done: false }];
      s.hands[0].c.push(draw(s)); s.dealer.push(draw(s)); s.hands[0].c.push(draw(s)); s.dealer.push(draw(s));
      s.phase = 'play'; s.insured = 0;
      ev.push('deal');
      if (K.rank(s.dealer[0]) === 1 && s.chips >= a.v / 2) s.phase = 'sigorta';
      else peek(s, ev);
      return { state: s, ev };
    }
    if (a.t === 'insure') {
      if (who !== 0 || s.phase !== 'sigorta' || (a.v && s.chips < s.bet / 2)) return null;   // cayi dukkanda harcanmis olabilir
      if (a.v) { s.insured = s.bet / 2; s.chips -= s.insured; }
      if (natural(s.dealer)) s.chips += s.insured * 3;
      s.phase = 'play';
      peek(s, ev);
      return { state: s, ev };
    }
    if (a.t === 'dealer') {
      if (who !== 1 || s.phase !== 'dealer') return null;
      if (total(s.dealer).n < 17) { s.dealer.push(draw(s)); ev.push('dealerDraw'); } else resolve(s, ev);
      return { state: s, ev };
    }
    const h = s.hands[s.active];
    if (who !== 0 || s.phase !== 'play' || !h) return null;
    if (a.t === 'hit') {
      h.c.push(draw(s));
      const n = total(h.c).n;
      if (n >= 21) h.done = true;
      ev.push(n > 21 ? 'youBust' : 'hit');
    } else if (a.t === 'stand') { h.done = true; ev.push(total(h.c).n <= 12 ? 'standLow' : 'stand'); }
    else if (a.t === 'double') {
      if (!can(state).double) return null;
      s.chips -= h.bet; h.bet *= 2; h.c.push(draw(s)); h.done = true;
      ev.push(total(h.c).n > 21 ? 'youBust' : 'double');
    } else if (a.t === 'split') {
      if (!can(state).split) return null;
      const aces = K.rank(h.c[0]) === 1;
      s.chips -= h.bet;
      s.hands = [h.c[0], h.c[1]].map((c) => ({ c: [c, draw(s)], bet: h.bet, done: aces, split: true }));
      s.hands.forEach((x) => { if (total(x.c).n === 21) x.done = true; });
      ev.push('split');
    } else return null;
    advance(s, ev);
    return { state: s, ev };
  }
  function can(s) {
    const h = s.phase === 'play' && s.hands[s.active];
    return { double: !!h && h.c.length === 2 && s.chips >= h.bet, split: !!h && s.hands.length === 1 && h.c.length === 2 && K.rank(h.c[0]) === K.rank(h.c[1]) && s.chips >= h.bet };
  }
  function view(s) {
    const open = s.phase === 'dealer' || s.phase === 'done';
    return { hands: s.hands.map((h) => Object.assign({}, h, { c: h.c.slice() })), dealer: open ? s.dealer.slice() : s.dealer.map((c, i) => (i ? '??' : c)), active: s.active, chips: s.chips, phase: s.phase, bet: s.bet, insured: s.insured || 0 };
  }
  const bot = () => ({ t: 'dealer' });   // kurpiyerin secimi yok: kural neyse o
  const cards = (s) => s.shoe.concat(s.discard, s.dealer, ...s.hands.map((h) => h.c));
  const valid = (s) => !!(s && s.shoe && s.hands && s.chips >= 0 && new Set(cards(s)).size === 52 && cards(s).length === 52);
  const api = { create, turn, act, view, bot, can, hint, total, natural, cards, valid, BETS, START };
  root.ACO21 = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
