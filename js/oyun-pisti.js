// Pisti (2 kisi: 0 = kullanici, 1 = Chat Coliez). Saf kurallar + rakip; rakip yalnizca view() ciktisini gorur.
(function (root) {
  'use strict';
  const K = root.ACOKART || require('./oyun-kart.js');
  const TARGET = 101, TARGETS = [51, 101, 151], JACK = 11;
  const value = (c) => (c === 'c2' ? 2 : c === 'd10' ? 3 : K.rank(c) === 1 || K.rank(c) === JACK ? 1 : 0);

  function deal(s) {
    if (s.hands[0].length || s.hands[1].length || !s.deck.length) return s;
    return Object.assign({}, s, { hands: [s.deck.slice(0, 4), s.deck.slice(4, 8)], deck: s.deck.slice(8) });
  }
  const goal = (s) => (TARGETS.indexOf(s.goal) >= 0 ? s.goal : TARGET);
  function newHand(seed, hand, dealer, score, to) {
    let d = K.shuffle(K.deck(), K.mix(seed, hand));
    for (let i = 0; K.rank(d[3]) === JACK; i++) d = K.shuffle(d, K.mix(seed, hand * 100 + i + 1));   // acik kart vale olmaz
    return deal({ seed, hand, dealer, turn: 1 - dealer, phase: 'play', deck: d.slice(4), table: d.slice(0, 4), down: 3, hands: [[], []], won: [[], []], pisti: [0, 0], last: null, score, seen: [d[3]], result: null, goal: to || TARGET });
  }
  const create = (seed, to) => newHand(seed >>> 0, 1, 1, [0, 0], to);
  const turn = (s) => (s.phase === 'play' ? s.turn : null);

  // El sonu dokumu: [kart puani, kart cogunlugu, pisti]
  function count(s, won) {
    return [0, 1].map((p) => {
      const cards = won[p].reduce((n, c) => n + value(c), 0), most = won[p].length > won[1 - p].length ? 3 : 0;
      return { cards, most, pisti: s.pisti[p], n: won[p].length, total: cards + most + s.pisti[p] };
    });
  }
  function finish(s, ev) {
    const won = [s.won[0].slice(), s.won[1].slice()];
    if (s.table.length && s.last !== null) won[s.last] = won[s.last].concat(s.table);
    const rows = count(s, won), score = [s.score[0] + rows[0].total, s.score[1] + rows[1].total];
    const over = Math.max(...score) >= goal(s) && score[0] !== score[1], winner = over ? (score[0] > score[1] ? 0 : 1) : null;
    ev.push(over ? (winner === 0 ? 'matchLost' : 'matchWon') : 'handEnd');   // olaylar Chat Coliez'in gozunden
    return Object.assign({}, s, { won, table: s.last !== null ? [] : s.table, score, phase: over ? 'match' : 'hand', result: { rows, winner } });
  }
  const canGoal = (s) => s.phase !== 'hand' && !(s.score[0] || s.score[1]) || s.phase === 'match';      // mac ortasinda bitis puani degismez
  function act(s, who, a) {
    if (a.t === 'next') return s.phase === 'hand' ? { state: newHand(s.seed, s.hand + 1, 1 - s.dealer, s.score, goal(s)), ev: ['deal'] } : null;
    if (a.t === 'new') return s.phase === 'match' ? { state: create(K.mix(s.seed, s.hand + 7), goal(s)), ev: ['start'] } : null;
    if (a.t === 'goal') return TARGETS.indexOf(a.v) >= 0 && canGoal(s) ? { state: Object.assign({}, s, { goal: a.v }), ev: [] } : null;
    if (a.t !== 'play' || s.phase !== 'play' || who !== s.turn || s.hands[who].indexOf(a.c) < 0) return null;
    const c = a.c, top = s.table[s.table.length - 1], ev = [];
    const takes = !!top && (K.rank(top) === K.rank(c) || K.rank(c) === JACK);
    const hands = s.hands.map((h, p) => (p === who ? h.filter((x) => x !== c) : h));
    let next = Object.assign({}, s, { hands, seen: s.seen.concat(c), turn: 1 - who });
    if (takes) {
      let bonus = 0;
      if (s.table.length === 1 && K.rank(top) === K.rank(c)) bonus = K.rank(c) === JACK ? 20 : 10;
      next = Object.assign(next, { table: [], down: 0, last: who, won: s.won.map((w, p) => (p === who ? w.concat(s.table, c) : w)), pisti: s.pisti.map((n, p) => (p === who ? n + bonus : n)) });
      const big = s.table.concat(c).reduce((n, x) => n + value(x), 0);
      ev.push((who === 1 ? 'bot' : 'you') + (bonus === 20 ? 'ValePisti' : bonus ? 'Pisti' : big >= 4 || s.table.length >= 8 ? 'BigTake' : 'Take'));
    } else {
      next.table = s.table.concat(c);
      if (K.rank(c) === JACK) ev.push(who === 1 ? 'botJackLost' : 'youJackLost');
    }
    if (!hands[0].length && !hands[1].length) {
      if (!next.deck.length) next = finish(next, ev);
      else { next = deal(next); ev.push('deal'); }
    }
    return { state: next, ev };
  }
  function view(s, p) {
    return { me: p, hand: s.hands[p].slice(), top: s.table.length ? s.table[s.table.length - 1] : null, size: s.table.length, seen: s.seen.slice(), oppCount: s.hands[1 - p].length, left: s.deck.length, score: s.score.slice(), phase: s.phase };
  }
  // MISS: alabilecegi kagidi gozden kacirma, LUCK: saymadan rastgele atma ihtimali. Olcum: kagit saymayan oyuncu maclarin ~%50'sini kazanir
  // (0 ve 0.12 iken %27'ydi: oyuncular "kazanmak imkansiz" dedi)
  const MISS = 0.12, LUCK = 0.7;
  // Rakip: pisti > deger tasiyan yeri al > en guvenli karti at; ara sira insan gibi sasirir
  function bot(v, r) {
    const same = (c) => v.top && K.rank(c) === K.rank(v.top), jack = (c) => K.rank(c) === JACK;
    const blink = r() < MISS, match = !blink && v.hand.find(same), J = !blink && v.hand.find(jack);
    if (match && !(jack(match) && v.size > 1 && !value(v.top) && v.size < 3)) return { t: 'play', c: match };
    if (J && v.size && (v.size >= 4 || value(v.top) >= 1)) return { t: 'play', c: J };
    const soft = v.hand.filter((c) => !jack(c)), pool = soft.length ? soft : v.hand;
    if (r() < LUCK) return { t: 'play', c: pool[Math.floor(r() * pool.length)] };
    const known = v.seen.concat(v.hand);
    const risk = (c) => (4 - known.filter((x) => K.rank(x) === K.rank(c)).length) * (v.size ? 1 : 3) + value(c) * 2;   // rakipte esi kalmis olma ihtimali
    return { t: 'play', c: pool.slice().sort((a, b) => risk(a) - risk(b))[0] };
  }
  const cards = (s) => s.deck.concat(s.table, s.hands[0], s.hands[1], s.won[0], s.won[1]);
  const valid = (s) => !!(s && s.hands && s.won && s.score && new Set(cards(s)).size === 52 && cards(s).length === 52);
  const api = { create, turn, act, view, bot, cards, valid, value, count, goal, canGoal, TARGET, TARGETS };
  root.ACOPISTI = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
