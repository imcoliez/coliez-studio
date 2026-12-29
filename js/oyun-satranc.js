// Satranc (kullanici beyaz = 0, Chat Coliez siyah = 1): tam kurallar + alfa-beta rakip. Saf.
// Tahta: 64 harflik yazi, 0 = a8, 63 = h1; buyuk harf beyaz. Arama kucuk adimlarla ilerler (step), panel donmaz.
(function (root) {
  'use strict';
  const START = 'rnbqkbnrpppppppp................................PPPPPPPPRNBQKBNR';
  const INF = 1e9, MATE = 1e6, LEVELS = ['kolay', 'orta', 'zor'], HARD_MS = 1400;
  const VALUE = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
  const KNIGHT = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]], STRAIGHT = [[1, 0], [-1, 0], [0, 1], [0, -1]], DIAG = [[1, 1], [1, -1], [-1, 1], [-1, -1]], AROUND = STRAIGHT.concat(DIAG);
  const inside = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;
  const sideOf = (p) => (p === '.' ? '' : p === p.toUpperCase() ? 'w' : 'b');
  const other = (s) => (s === 'w' ? 'b' : 'w');
  const name = (i) => 'abcdefgh'[i & 7] + (8 - (i >> 3));

  // i karesi `by` tarafinca tehdit ediliyor mu
  function attacked(b, i, by) {
    const r = i >> 3, c = i & 7, is = (rr, cc, kinds) => { if (!inside(rr, cc)) return false; const p = b[rr * 8 + cc]; return p !== '.' && sideOf(p) === by && kinds.indexOf(p.toLowerCase()) >= 0; };
    const pr = r + (by === 'w' ? 1 : -1);
    if (is(pr, c - 1, 'p') || is(pr, c + 1, 'p')) return true;
    if (KNIGHT.some(([x, y]) => is(r + x, c + y, 'n')) || AROUND.some(([x, y]) => is(r + x, c + y, 'k'))) return true;
    for (let d = 0; d < 8; d++) {
      const [x, y] = AROUND[d], kinds = d < 4 ? 'rq' : 'bq';
      for (let rr = r + x, cc = c + y; inside(rr, cc); rr += x, cc += y) {
        if (b[rr * 8 + cc] === '.') continue;
        if (is(rr, cc, kinds)) return true;
        break;
      }
    }
    return false;
  }
  const kingOf = (b, side) => b.indexOf(side === 'w' ? 'K' : 'k');
  const inCheck = (pos) => attacked(pos.b, kingOf(pos.b, pos.side), other(pos.side));

  function pseudo(pos) {
    const { b, side } = pos, out = [], add = (from, to, extra) => out.push(Object.assign({ from, to }, extra));
    for (let i = 0; i < 64; i++) {
      const p = b[i];
      if (p === '.' || sideOf(p) !== side) continue;
      const r = i >> 3, c = i & 7, kind = p.toLowerCase();
      if (kind === 'p') {
        const d = side === 'w' ? -1 : 1, last = side === 'w' ? 0 : 7, home = side === 'w' ? 6 : 1;
        const go = (to, extra) => { if ((to >> 3) === last) for (const promo of 'qrbn') add(i, to, Object.assign({ promo }, extra)); else add(i, to, extra); };
        const one = i + d * 8;
        if (b[one] === '.') { go(one); if (r === home && b[one + d * 8] === '.') add(i, one + d * 8, { double: true }); }
        for (const x of [-1, 1]) {
          if (!inside(r + d, c + x)) continue;
          const to = one + x;
          if (b[to] !== '.' && sideOf(b[to]) !== side) go(to);
          else if (to === pos.ep) add(i, to, { ep: true });
        }
        continue;
      }
      const slide = kind === 'b' ? DIAG : kind === 'r' ? STRAIGHT : kind === 'q' ? AROUND : null;
      if (slide) {
        for (const [x, y] of slide) for (let rr = r + x, cc = c + y; inside(rr, cc); rr += x, cc += y) {
          const to = rr * 8 + cc;
          if (sideOf(b[to]) === side) break;
          add(i, to);
          if (b[to] !== '.') break;
        }
        continue;
      }
      for (const [x, y] of kind === 'n' ? KNIGHT : AROUND) if (inside(r + x, c + y) && sideOf(b[(r + x) * 8 + c + y]) !== side) add(i, (r + x) * 8 + c + y);
      if (kind !== 'k') continue;
      const base = side === 'w' ? 56 : 0, them = other(side), R = side === 'w' ? 'R' : 'r';
      if (i !== base + 4 || attacked(b, i, them)) continue;
      const free = (...cols) => cols.every((x) => b[base + x] === '.'), safe = (...cols) => cols.every((x) => !attacked(b, base + x, them));
      if (pos.castle.indexOf(side === 'w' ? 'K' : 'k') >= 0 && b[base + 7] === R && free(5, 6) && safe(5, 6)) add(i, base + 6, { rook: [base + 7, base + 5] });
      if (pos.castle.indexOf(side === 'w' ? 'Q' : 'q') >= 0 && b[base] === R && free(1, 2, 3) && safe(2, 3)) add(i, base + 2, { rook: [base, base + 3] });
    }
    return out;
  }
  const LOST = { 0: 'q', 7: 'k', 56: 'Q', 63: 'K' };   // bu kareden kalkan ya da bu kareye gelen tas rok hakkini siler
  function make(pos, m) {
    const b = pos.b.slice(), p = b[m.from], side = pos.side;
    let cap = b[m.to];
    b[m.to] = m.promo ? (side === 'w' ? m.promo.toUpperCase() : m.promo) : p;
    b[m.from] = '.';
    if (m.ep) { const at = m.to + (side === 'w' ? 8 : -8); cap = b[at]; b[at] = '.'; }
    if (m.rook) { b[m.rook[1]] = b[m.rook[0]]; b[m.rook[0]] = '.'; }
    let castle = pos.castle;
    if (castle) {
      if (p === 'K') castle = castle.replace(/[KQ]/g, '');
      if (p === 'k') castle = castle.replace(/[kq]/g, '');
      for (const at of [m.from, m.to]) if (LOST[at]) castle = castle.replace(LOST[at], '');
    }
    let ep = -1;
    if (m.double) {   // yalnizca gercekten alinabiliyorsa yazilir (uc kez tekrar dogru sayilsin)
      const foe = side === 'w' ? 'p' : 'P';
      if (((m.to & 7) > 0 && b[m.to - 1] === foe) || ((m.to & 7) < 7 && b[m.to + 1] === foe)) ep = (m.from + m.to) / 2;
    }
    return { b, side: other(side), castle, ep, half: p.toLowerCase() === 'p' || cap !== '.' ? 0 : pos.half + 1, cap };
  }
  const legal = (pos) => pseudo(pos).filter((m) => { const n = make(pos, m); return !attacked(n.b, kingOf(n.b, pos.side), n.side); });
  function perft(pos, depth) {
    if (!depth) return 1;
    let n = 0;
    for (const m of legal(pos)) n += depth === 1 ? 1 : perft(make(pos, m), depth - 1);
    return n;
  }
  function fromFen(fen) {
    const [rows, side, castle, ep, half] = fen.split(' ');
    const b = rows.replace(/\//g, '').replace(/\d/g, (n) => '.'.repeat(+n)).split('');
    return { b, side, castle: castle === '-' ? '' : castle, ep: !ep || ep === '-' ? -1 : (8 - +ep[1]) * 8 + 'abcdefgh'.indexOf(ep[0]), half: +half || 0 };
  }

  // Mat edemeyecek kadar az tas: sah-sah, tek hafif tas, ayni renk karedeki filler
  function dead(b) {
    const rest = [];
    for (let i = 0; i < 64; i++) if (b[i] !== '.' && b[i].toLowerCase() !== 'k') rest.push({ k: b[i].toLowerCase(), dark: ((i >> 3) + (i & 7)) & 1 });
    if (!rest.length || (rest.length === 1 && 'bn'.indexOf(rest[0].k) >= 0)) return true;
    return rest.every((x) => x.k === 'b' && x.dark === rest[0].dark);
  }
  const posOf = (s) => ({ b: s.board.split(''), side: s.side, castle: s.castle, ep: s.ep, half: s.half });
  const keyOf = (p) => `${p.b.join('')} ${p.side} ${p.castle} ${p.ep}`;
  function statusOf(pos, keys) {
    if (!legal(pos).length) return inCheck(pos) ? 'mate' : 'stalemate';
    if (pos.half >= 100) return 'fifty';
    if (keys.filter((k) => k === keys[keys.length - 1]).length >= 3) return 'repeat';
    return dead(pos.b) ? 'material' : '';
  }
  const mine = (s) => (s.me === 'b' ? 'b' : 'w');      // kullanicinin rengi (eski kayitlarda yok: beyaz)
  const create = (seed, level, me) => {
    const pos = { b: START.split(''), side: 'w', castle: 'KQkq', ep: -1, half: 0 };
    return { seed: seed >>> 0, level: LEVELS.indexOf(level) >= 0 ? level : 'orta', board: START, side: 'w', castle: 'KQkq', ep: -1, half: 0, keys: [keyOf(pos)], past: [], last: null, phase: 'play', status: '', me: me === 'b' ? 'b' : 'w' };
  };
  const turn = (s) => (s.phase !== 'play' ? null : s.side === mine(s) ? 0 : 1);
  const canSwap = (s) => s.phase !== 'play' || s.past.length < (mine(s) === 'w' ? 1 : 2);      // baslamis oyun renk degistirince yanmaz
  const snap = (s) => ({ board: s.board, side: s.side, castle: s.castle, ep: s.ep, half: s.half, last: s.last });
  const moves = (s) => (s.phase === 'play' ? legal(posOf(s)) : []);
  function act(s, who, a) {
    if (a.t === 'new') return { state: create(s.seed + 1, a.level || s.level, mine(s)), ev: ['start'] };
    if (a.t === 'swap') return canSwap(s) ? { state: create(s.seed + 1, s.level, mine(s) === 'w' ? 'b' : 'w'), ev: [] } : null;
    if (a.t === 'level') return LEVELS.indexOf(a.v) >= 0 && !s.past.length ? { state: Object.assign({}, s, { level: a.v }), ev: [] } : null;
    if (a.t === 'undo') {   // kullanicinin son hamlesine (ve cevabina) kadar geri
      let k = s.past.length - 1;
      while (k >= 0 && s.past[k].side !== mine(s)) k--;
      if (who !== 0 || k < 0 || s.phase !== 'play') return null;   // biten oyun geri alinmaz (skor iki kez sayilmasin)
      return { state: Object.assign({}, s, s.past[k], { past: s.past.slice(0, k), keys: s.keys.slice(0, k + 1), phase: 'play', status: '' }), ev: ['undo'] };
    }
    if (a.t !== 'move' || who !== turn(s)) return null;
    const pos = posOf(s), m = legal(pos).find((x) => x.from === a.from && x.to === a.to && (!x.promo || x.promo === (a.promo || 'q')));
    if (!m) return null;
    const n = make(pos, m), keys = s.keys.concat(keyOf(n)), status = statusOf(n, keys), me = who === 0 ? 'you' : 'bot', ev = [];
    const state = Object.assign({}, s, { board: n.b.join(''), side: n.side, castle: n.castle, ep: n.ep, half: n.half, keys, past: s.past.concat(snap(s)), last: [m.from, m.to], status, phase: status ? 'done' : 'play' });
    ev.push(n.cap.toLowerCase() === 'q' ? me + 'Queen' : n.cap !== '.' ? me + 'Capture' : m.rook ? 'castle' : 'move');
    if (m.promo) ev.push('promo');
    if (status === 'mate') ev.push(who === 0 ? 'matchLost' : 'matchWon');
    else if (status) ev.push('berabere');
    else if (inCheck(n)) ev.push(me + 'Check');
    return { state, ev };
  }
  const view = (s) => ({ board: s.board, side: s.side, castle: s.castle, ep: s.ep, half: s.half, keys: s.keys.slice(), level: s.level, phase: s.phase });

  // ---------- rakip ----------
  const center = (i) => 7 - (Math.abs(2 * (i >> 3) - 7) + Math.abs(2 * (i & 7) - 7)) / 2;
  function score(pos) {   // sirasi gelen tarafin gozunden
    let n = 0, heavy = 0;
    for (const p of pos.b) if ('qrbnQRBN'.indexOf(p) >= 0) heavy += VALUE[p.toLowerCase()];
    for (let i = 0; i < 64; i++) {
      const p = pos.b[i];
      if (p === '.') continue;
      const k = p.toLowerCase(), white = p !== k, forward = white ? 6 - (i >> 3) : (i >> 3) - 1;
      const place = k === 'p' ? forward * (heavy < 2000 ? 14 : 4) + center(i) * 2 : k === 'n' || k === 'b' ? center(i) * 6 : k === 'q' ? center(i) : k === 'k' ? center(i) * (heavy < 2600 ? 8 : -7) : (white ? i >> 3 === 1 : i >> 3 === 6) ? 20 : 0;
      n += (white ? 1 : -1) * (VALUE[k] + place);
    }
    return pos.side === 'w' ? n : -n;
  }
  const gain = (pos, m) => (pos.b[m.to] !== '.' ? 10 * VALUE[pos.b[m.to].toLowerCase()] - VALUE[pos.b[m.from].toLowerCase()] + 10000 : 0) + (m.promo === 'q' ? 9000 : 0);
  const ordered = (pos, list) => list.sort((a, b) => gain(pos, b) - gain(pos, a));
  function quiet(pos, alpha, beta, depth) {
    const stand = score(pos);
    if (stand >= beta || !depth) return stand;
    let best = stand;
    for (const m of ordered(pos, pseudo(pos).filter((x) => pos.b[x.to] !== '.' || x.promo === 'q'))) {
      const n = make(pos, m);
      if (attacked(n.b, kingOf(n.b, pos.side), n.side)) continue;
      const v = -quiet(n, -beta, -Math.max(alpha, best), depth - 1);
      if (v > best) best = v;
      if (best >= beta) break;
    }
    return best;
  }
  function negamax(pos, depth, alpha, beta) {
    if (depth <= 0) return quiet(pos, alpha, beta, 4);
    let best = -INF, any = false;
    for (const m of ordered(pos, pseudo(pos))) {
      const n = make(pos, m);
      if (attacked(n.b, kingOf(n.b, pos.side), n.side)) continue;
      any = true;
      const v = -negamax(n, depth - 1, -beta, -Math.max(alpha, best));
      if (v > best) best = v;
      if (best >= beta) break;
    }
    if (!any) return inCheck(pos) ? -MATE - depth : 0;
    return pos.half >= 100 ? 0 : best;
  }
  // Iki yarim hamle elle gezilir: her adim kucuk bir alt agactir, arada ekran cizilebilir
  function search(v, r, o) {
    const now = (o && o.now) || Date.now, start = now(), pos = posOf(v), level = v.level;
    const budget = (o && o.budget) || HARD_MS, depthMax = level === 'kolay' ? 1 : level === 'orta' ? 3 : 5, noise = level === 'kolay' ? 140 : level === 'orta' ? 18 : 0;
    const list = ordered(pos, legal(pos)), seen = (n) => v.keys.indexOf(keyOf(n)) >= 0;
    let depth = level === 'zor' ? 2 : depthMax, k = 0, replies = null, reply = 0, child = null, deep = null, worst = -INF, found = [], best = list[0], done = !list.length;
    function close(value) {
      const jitter = noise ? (r() - 0.5) * 2 * noise : 0;
      found.push({ m: list[k], v: value + jitter - (value > 100 && seen(child) ? 80 : 0) });
      k++; replies = null;
    }
    function unit() {
      if (k >= list.length) {
        found.sort((a, b) => b.v - a.v);
        best = found[0].m;
        if (depth >= depthMax) { done = true; return; }
        list.sort((a, b) => (b === best) - (a === best));
        depth++; k = 0; found = [];
        return;
      }
      const alpha = noise || !found.length ? -INF : Math.max(...found.map((x) => x.v));
      if (!replies) {
        child = make(pos, list[k]);
        replies = ordered(child, legal(child)); reply = 0; worst = -INF;
        if (!replies.length) return close(inCheck(child) ? MATE + depth : 0);
        if (depth <= 1) return close(level === 'kolay' ? -score(child) : -quiet(child, -INF, -alpha, 4));
      }
      let val;
      if (depth < 4) val = -negamax(make(child, replies[reply++]), depth - 2, alpha, -worst);
      else {      // derin aramada bu dugum de hamle hamle gezilir (negamax ile ayni sonuc): tek adim ekrani dondurmaz
        if (!deep) { const n = make(child, replies[reply]); deep = { n, l: ordered(n, pseudo(n)), i: 0, best: -INF, any: false }; }
        const x = deep;
        if (x.i < x.l.length && x.best < -worst) {
          const n = make(x.n, x.l[x.i++]);
          if (attacked(n.b, kingOf(n.b, x.n.side), n.side)) return;
          x.any = true;
          x.best = Math.max(x.best, -negamax(n, depth - 3, worst, -Math.max(alpha, x.best)));
          return;
        }
        val = -(!x.any ? (inCheck(x.n) ? -MATE - (depth - 2) : 0) : x.n.half >= 100 ? 0 : x.best);
        deep = null; reply++;
      }
      if (val > worst) worst = val;
      if (reply >= replies.length || worst >= -alpha) close(-worst);
    }
    return {
      step(ms) {
        const until = now() + (ms || 10);
        while (!done) {
          unit();
          if (level === 'zor' && depth > 2 && now() - start >= budget) done = true;   // sure doldu: son tam derinligin en iyisi
          if (now() >= until) break;
        }
        return done;
      },
      action: () => ({ t: 'move', from: best.from, to: best.to, promo: best.promo })
    };
  }
  function bot(v, r, o) { const s = search(v, r, o); while (!s.step(50)) { /* testte tek seferde */ } return s.action(); }
  const valid = (s) => !!(s && typeof s.board === 'string' && /^[pnbrqkPNBRQK.]{64}$/.test(s.board) && s.board.split('K').length === 2 && s.board.split('k').length === 2 && typeof s.castle === 'string' && Array.isArray(s.keys) && Array.isArray(s.past));
  const api = { create, turn, act, view, bot, search, mine, canSwap, moves, legal, make, perft, fromFen, posOf, inCheck, statusOf, keyOf, dead, name, valid, LEVELS, START };
  root.ACOSATRANC = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
