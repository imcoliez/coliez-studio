// 4 kisilik okey, kahvedeki kurallarla (kaynak: pagat.com/rummy/okey.html): 106 tas, gosterge, sahte okey, per / cift / okey atarak bitme.
// Yerler: 0 kullanici, 1 saginda Chat Coliez, 2 karsida, 3 solda. Sira saga doner; yalnizca solundakinin attigi son tas alinir.
// Herkes 20 puandan baslar: bitince digerleri 2, okey atarak ya da ciftten bitince 4, okey atarak ciftten 8, gosterge gosterince 1 kaybeder.
// Tas: renk (r kirmizi, k siyah, m mavi, s sari) + sayi + '_' + kopya; sahte okey '*_0', '*_1'.
(function (root) {
  'use strict';
  const K = root.ACOKART || require('./oyun-kart.js');
  const COLORS = ['r', 'k', 'm', 's'], POINTS = 20, SEATS = 4, MAX_TURNS = 400, RUN_MAX = 5;
  const next4 = (p) => (p + 1) % SEATS, prev4 = (p) => (p + SEATS - 1) % SEATS;
  const tiles = () => [].concat(...COLORS.map((c) => [].concat(...[0, 1].map((k) => Array.from({ length: 13 }, (_, i) => `${c}${i + 1}_${k}`)))), ['*_0', '*_1']);
  const okeyOf = (ind) => ({ c: ind[0], n: (parseInt(ind.slice(1), 10) % 13) + 1 });
  // Tasin oyundaki kimligi: sahte okey, okey tasinin kendi sayisidir; gercek okey (wild) her tasin yerine gecer
  function info(t, ind) {
    const o = okeyOf(ind);
    if (t[0] === '*') return { c: o.c, n: o.n, wild: false, fake: true };
    const c = t[0], n = parseInt(t.slice(1), 10);
    return { c, n, wild: c === o.c && n === o.n };
  }
  const bits = (m) => { let n = 0; for (; m; m &= m - 1) n++; return n; };

  // Eldeki taslardan kurulabilen butun perler bit maskesi olarak cikarilir; en cok tasi kaplayan dizilis aranir.
  // 5'ten uzun seri iki per'e bolunebildigi icin uzunluk 3-5 yeter. 12-13-1 gecerli, 13-1-2 degil.
  function solve(hand, ind) {
    const at = hand.map((t) => info(t, ind)), jokers = [], where = {};
    at.forEach((x, i) => { if (x.wild) jokers.push(i); else (where[x.c + x.n] = where[x.c + x.n] || []).push(i); });
    const sets = new Set();
    for (const c of COLORS) for (let from = 1; from <= 12; from++) for (let len = 3; len <= RUN_MAX && from + len - 1 <= 14; len++) {
      const walk = (k, mask, real) => {
        if (k === len) { if (real) sets.add(mask); return; }
        const q = from + k, n = q === 14 ? 1 : q;
        for (const i of where[c + n] || []) if (!(mask & (1 << i))) walk(k + 1, mask | (1 << i), real + 1);
        for (const i of jokers) if (!(mask & (1 << i))) walk(k + 1, mask | (1 << i), real);
      };
      walk(0, 0, 0);
    }
    for (let n = 1; n <= 13; n++) {
      const walk = (k, mask, size) => {
        if (k === COLORS.length) {
          if (!size) return;
          const fill = (m, s, j) => { if (s >= 3 && s <= 4) sets.add(m); for (let x = j; x < jokers.length && s < 4; x++) fill(m | (1 << jokers[x]), s + 1, x + 1); };
          fill(mask, size, 0);
          return;
        }
        walk(k + 1, mask, size);
        for (const i of where[COLORS[k] + n] || []) walk(k + 1, mask | (1 << i), size + 1);
      };
      walk(0, 0, 0);
    }
    const byBit = hand.map((_, i) => Array.from(sets).filter((m) => m & (1 << i))), memo = new Map([[0, [0, 0]]]);
    function best(mask) {
      let got = memo.get(mask);
      if (got) return got;
      const low = 31 - Math.clz32(mask & -mask);
      got = [best(mask & (mask - 1))[0], 0];
      for (const m of byBit[low]) if ((m & mask) === m) { const n = bits(m) + best(mask ^ m)[0]; if (n > got[0]) got = [n, m]; }
      memo.set(mask, got);
      return got;
    }
    function groups(mask) {   // en iyi dizilisteki perler ve disarida kalanlar
      const out = [], rest = [];
      while (mask) {
        const m = best(mask)[1];
        if (m) { out.push(hand.filter((_, i) => m & (1 << i))); mask ^= m; } else { rest.push(hand[31 - Math.clz32(mask & -mask)]); mask &= mask - 1; }
      }
      return { sets: out, rest };
    }
    return { cover: (mask) => best(mask)[0], groups };
  }
  // Cift sayisi: ayni renk ve sayidan iki tas; okey herhangi bir tasla cift olur
  function pairsOf(hand, ind) {
    const seen = {}, pairs = [], wild = [];
    hand.forEach((t) => {
      const x = info(t, ind);
      if (x.wild) { wild.push(t); return; }
      const key = x.c + x.n;
      if (seen[key]) { pairs.push([seen[key], t]); delete seen[key]; } else seen[key] = t;
    });
    const single = Object.values(seen);
    while (wild.length && single.length) pairs.push([single.pop(), wild.pop()]);
    while (wild.length > 1) pairs.push([wild.pop(), wild.pop()]);
    return { pairs, rest: single.concat(wild) };
  }
  // 14 tas bitmis mi: 'per' | 'cift' | ''
  function complete(hand, ind) {
    if (hand.length !== 14) return '';
    if (pairsOf(hand, ind).pairs.length === 7) return 'cift';
    return solve(hand, ind).cover((1 << 14) - 1) === 14 ? 'per' : '';
  }
  // "Seri diz" (kind 'per'), "Cift diz" (kind 'cift'); kind yoksa bitmeye hangisi yakinsa
  function arrange(hand, ind, kind) {
    const s = solve(hand, ind), all = (1 << hand.length) - 1, p = pairsOf(hand, ind);
    if (kind === 'cift' || (kind !== 'per' && p.pairs.length >= 5 && p.pairs.length * 2 > s.cover(all))) return { sets: p.pairs, rest: p.rest };
    const g = s.groups(all), order = (t) => { const x = info(t, ind); return (x.wild ? 9 : COLORS.indexOf(x.c)) * 20 + x.n; };
    return { sets: g.sets.map((set) => set.slice().sort((a, b) => order(a) - order(b))), rest: g.rest.sort((a, b) => order(a) - order(b)) };
  }

  // Istakaya dizer: her per ayri durur (arada bos yer), acikta kalanlar renk renk ayrilir; iki sira da kullanilir. row: bir siranin yeri
  function lay(sets, rest, ind, row) {
    const order = (t) => { const x = info(t, ind); return (x.wild ? 9 : COLORS.indexOf(x.c)) * 20 + x.n; }, loose = [];
    rest.slice().sort((a, b) => order(a) - order(b)).forEach((t, i, all) => { if (i && Math.floor(order(t) / 20) === Math.floor(order(all[i - 1]) / 20)) loose[loose.length - 1].push(t); else loose.push([t]); });
    const cut = (g) => (g.length > row ? [g.slice(0, row), g.slice(row)] : [g]);
    const blocks = [].concat(...sets.map((g) => cut(g).map((x) => ({ x, set: 1 }))), ...loose.map((g) => cut(g).map((x) => ({ x, set: 0 }))));
    const size = (l) => l.reduce((n, b) => n + b.x.length, 0), half = (m, on) => blocks.filter((_, i) => !!(m & (1 << i)) === on);
    const cost = (l) => { const short = Math.max(0, size(l) + l.length - 1 - row), n = l.filter((b) => b.set).length, soft = Math.max(0, l.length - n - 1); return size(l) > row ? 1e6 : Math.min(short, soft) * 10 + Math.max(0, short - soft) * 1000; };
    let best = 0, low = Infinity;
    for (let m = 0; m < 1 << blocks.length; m++) {
      const top = half(m, true), down = half(m, false), c = cost(top) + cost(down) + down.filter((b) => b.set).length + top.filter((b) => !b.set).length * 1.5 + (top.length ? 0 : 5);
      if (c < low) { low = c; best = m; }
    }
    const line = (l) => {
      let spare = row - size(l);
      const out = [], need = l.map((b, i) => i > 0 && (b.set || l[i - 1].set)), hard = need.filter(Boolean).length;
      let soft = Math.max(0, spare - hard);
      l.forEach((b, i) => { if (i && (need[i] ? spare > 0 : soft > 0)) { out.push(null); spare--; if (!need[i]) soft--; } out.push(...b.x); });
      return out.concat(Array(row).fill(null)).slice(0, row);
    };
    return line(half(best, true)).concat(line(half(best, false)));
  }
  // Tasi tutup iki tasin arasina koyar: otekiler en yakin bosluga dogru kayar, kimse yer degistirmez. after: birakilan tasin sagina
  function insert(rack, from, to, after, row) {
    const r = rack.slice(), x = r[from];
    if (from === to || !x) return { rack: r, at: from };
    r[from] = null;
    if (!r[to]) { r[to] = x; return { rack: r, at: to }; }
    const lo = Math.floor(to / row) * row, hi = lo + row, g = to + (after ? 1 : 0);
    let right = g, left = g - 1;
    while (right < hi && r[right]) right++;
    while (left >= lo && r[left]) left--;
    if (right >= hi && left < lo) {   // sira dolu: sondaki tas oteki siranin bos yerine gecer
      const other = lo ? 0 : row, free = r.slice(other, other + row).indexOf(null) + other, last = g === hi ? lo : hi - 1;
      r[free] = r[last]; r[last] = null;
      if (g === hi) left = lo; else right = last;
    }
    if (right < hi && right !== from ? left !== from && (left < lo || right - g <= g - 1 - left) : right === from && right < hi) { for (let i = right; i > g; i--) r[i] = r[i - 1]; r[g] = x; return { rack: r, at: g }; }
    for (let i = left; i < g - 1; i++) r[i] = r[i + 1];
    r[g - 1] = x;
    return { rack: r, at: g - 1 };
  }

  function newHand(seed, hand, starter, points) {
    const all = K.shuffle(tiles(), K.mix(seed, hand));
    const k = all.findIndex((t) => t[0] !== '*'), ind = all.splice(k, 1)[0];
    const hands = seats(() => []);
    for (let i = 0, p = starter; i < SEATS; i++, p = next4(p)) hands[p] = all.splice(0, i ? 14 : 15);
    return { seed, hand, starter, turn: starter, phase: 'play', stock: all, ind, hands, piles: seats(() => []), turns: 0, points, done: seats(() => false), shown: seats(() => false), result: null };
  }
  const seats = (f) => Array.from({ length: SEATS }, (_, p) => f(p));
  const create = (seed) => newHand(seed >>> 0, 1, 0, seats(() => POINTS));
  const turn = (s) => (s.phase === 'play' ? s.turn : null);
  // Gosterge: ilk tasini cekmeden once (ele baslayan: ilk tasini atmadan) gosterilir
  const canShow = (s, p) => s.phase === 'play' && s.turn === p && !s.done[p] && s.hands[p].length === (p === s.starter ? 15 : 14) && !s.shown[p] && s.hands[p].some((t) => t[0] !== '*' && t !== s.ind && t.split('_')[0] === s.ind.split('_')[0]);

  function close(s, who, kind, ev) {   // who: biten (null: berabere)
    const loss = who === null ? 0 : kind === 'okeyCift' ? 8 : kind === 'per' ? 2 : 4;
    const points = s.points.map((n, p) => (who !== null && p !== who ? Math.max(0, n - loss) : n)), over = points.some((n) => n <= 0);
    ev.push(who === null ? 'berabere' : who > 1 ? 'otherFinish' : (who === 1 ? 'bot' : 'you') + (kind === 'per' ? 'Finish' : kind === 'cift' ? 'Pairs' : 'OkeyFinish'));
    if (over) ev.push(matchEvent(points));
    return Object.assign({}, s, { points, phase: over ? 'match' : 'hand', result: { who, kind, loss } });
  }
  // Mac biri sifira inince biter, en cok puani kalan kazanir. Olay adi Chat Coliez'in gozunden
  const winners = (points) => seats((p) => p).filter((p) => points[p] === Math.max(...points));
  const matchEvent = (points) => { const w = winners(points); return w.indexOf(0) >= 0 ? 'matchLost' : w.indexOf(1) >= 0 ? 'matchWon' : 'matchOther'; };
  function act(s, who, a) {
    if (a.t === 'next') return s.phase === 'hand' ? { state: newHand(s.seed, s.hand + 1, next4(s.starter), s.points), ev: ['deal'] } : null;
    if (a.t === 'new') return s.phase === 'match' ? { state: create(K.mix(s.seed, s.hand + 3)), ev: ['start'] } : null;
    if (s.phase !== 'play' || who !== s.turn) return null;
    const mine = s.hands[who], full = mine.length === 15, ev = [];
    const withHand = (h) => s.hands.map((x, p) => (p === who ? h : x));
    if (a.t === 'show') {
      if (!canShow(s, who)) return null;
      const points = s.points.map((n, p) => (p !== who ? Math.max(0, n - 1) : n));
      ev.push(['youShow', 'botShow'][who] || 'otherShow');
      const next = Object.assign({}, s, { points, shown: s.shown.map((x, p) => x || p === who) });
      if (points.some((n) => n <= 0)) { next.phase = 'match'; next.result = { who, kind: 'gosterge', loss: 1 }; ev.push(matchEvent(points)); }
      return { state: next, ev };
    }
    if (a.t === 'draw') {
      if (full) return null;
      if (!s.stock.length) return { state: close(s, null, '', ev), ev };
      if (who === 0) ev.push('draw');
      return { state: Object.assign({}, s, { stock: s.stock.slice(1), hands: withHand(mine.concat(s.stock[0])) }), ev };
    }
    if (a.t === 'take') {
      const from = prev4(who), pile = s.piles[from];
      if (full || !pile.length) return null;
      if (who < 2) ev.push(who === 1 ? 'botTake' : 'youTake');
      return { state: Object.assign({}, s, { piles: s.piles.map((x, p) => (p === from ? x.slice(0, -1) : x)), hands: withHand(mine.concat(pile[pile.length - 1])) }), ev };
    }
    if ((a.t !== 'discard' && a.t !== 'finish') || !full || mine.indexOf(a.x) < 0) return null;
    const rest = mine.filter((t) => t !== a.x), wild = info(a.x, s.ind).wild;
    const next = Object.assign({}, s, { hands: withHand(rest), piles: s.piles.map((x, p) => (p === who ? x.concat(a.x) : x)), turn: next4(who), turns: s.turns + 1, done: s.done.map((x, p) => x || p === who) });
    if (a.t === 'finish') {
      const how = complete(rest, s.ind);
      if (!how) return null;
      return { state: close(next, who, wild ? (how === 'cift' ? 'okeyCift' : 'okey') : how, ev), ev };
    }
    if (wild) ev.push(['youThrowOkey', 'botThrowOkey'][who] || 'otherThrowOkey');
    else if (who === 0) ev.push('discard');
    if (next.turns >= MAX_TURNS) return { state: close(next, null, '', ev), ev };
    if (next.stock.length === 8) ev.push('lowStock');
    return { state: next, ev };
  }
  function view(s, p) {
    const top = (x) => (x.length ? x[x.length - 1] : null);
    return { me: p, hand: s.hands[p].slice(), ind: s.ind, mineTop: top(s.piles[p]), oppTop: top(s.piles[prev4(p)]), stock: s.stock.length, counts: s.hands.map((h) => h.length), points: s.points.slice(), phase: s.phase, canShow: canShow(s, p) };
  }

  // ---------- rakip: yalnizca kendi taslari ve acik taslar ----------
  function potential(list, ind) {
    const at = list.map((t) => info(t, ind));
    let n = 0;
    for (let i = 0; i < at.length; i++) {
      const a = at[i];
      if (a.wild) { n += 60; continue; }
      for (let j = i + 1; j < at.length; j++) {
        const b = at[j];
        if (b.wild) continue;
        const d = Math.abs(a.n - b.n);
        n += a.c === b.c ? (d === 1 ? 3 : d === 2 || d >= 11 ? 1 : d === 0 ? 1 : 0) : d === 0 ? 2 : 0;
      }
    }
    return n;
  }
  // Her atis secenegi icin kalan elin puani (tek cozumleme, ortak bellek)
  function ratings(hand, ind) {
    const s = solve(hand, ind), all = (1 << hand.length) - 1;
    return hand.map((t, i) => {
      const rest = hand.filter((_, j) => j !== i), cover = s.cover(all & ~(1 << i)), p = pairsOf(rest, ind).pairs.length;
      return { x: t, i, cover, pairs: p, score: Math.max(cover * 100, p >= 5 ? p * 190 : 0) + potential(rest, ind) - (info(t, ind).wild ? 500 : 0) };
    }).sort((a, b) => b.score - a.score);
  }
  function bot(v, r) {
    if (v.canShow) return { t: 'show' };
    if (v.hand.length === 15) {
      const list = ratings(v.hand, v.ind);
      const win = list.filter((x) => x.cover === 14 || x.pairs === 7).sort((a, b) => info(b.x, v.ind).wild - info(a.x, v.ind).wild)[0];
      if (win) return { t: 'finish', x: win.x };
      const near = list.filter((x) => !info(x.x, v.ind).wild && x.score > list[0].score - 30);
      return { t: 'discard', x: (near.length > 1 && r() < 0.15 ? near[1 + Math.floor(r() * (near.length - 1))] : list[0]).x };
    }
    if (v.oppTop) {
      const s = solve(v.hand, v.ind), now = s.cover((1 << 14) - 1), p = pairsOf(v.hand, v.ind).pairs.length;
      const after = ratings(v.hand.concat(v.oppTop), v.ind)[0];
      if (after.x !== v.oppTop && (after.cover > now || (p >= 5 && after.pairs > p))) return { t: 'take' };
    }
    return { t: 'draw' };
  }
  const all = (s) => s.stock.concat(...s.hands, ...s.piles, s.ind);
  const valid = (s) => !!(s && s.hands && s.piles && s.points && s.ind && Array.isArray(s.shown) && Array.isArray(s.done) && s.hands.length === SEATS && s.piles.length === SEATS && new Set(all(s)).size === 106 && all(s).length === 106);
  const api = { COLORS, tiles, okeyOf, info, solve, pairsOf, complete, arrange, lay, insert, create, turn, act, view, bot, canShow, winners, cards: all, valid, POINTS, SEATS };
  root.ACOOKEY = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
