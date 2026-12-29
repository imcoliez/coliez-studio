// Turk damasi (2 kisi: 0 = kullanici 'w' altta, 1 = Chat Coliez 'b' ustte). Saf kurallar + zaman dilimli rakip aramasi.
// Tas ileri ve yana bir kare gider; yemek zorunlu, en cok tas yenen yol secilir; yenen tas aninda kalkar; dama duz hatta istedigi kadar gider.
(function (root) {
  'use strict';
  const K = root.ACOKART || require('./oyun-kart.js');
  const LEVELS = ['kolay', 'orta', 'zor'], QUIET_MAX = 60, DIRS = [-8, 8, -1, 1];
  const START = '.'.repeat(8) + 'b'.repeat(16) + '.'.repeat(16) + 'w'.repeat(16) + '.'.repeat(8);
  const own = (c, who) => (who === 0 ? c === 'w' || c === 'W' : c === 'b' || c === 'B');
  const king = (c) => c === 'W' || c === 'B';
  const lastRow = (i, who) => (who === 0 ? i < 8 : i > 55);
  const go = (i, d) => { const n = i + d; return n < 0 || n > 63 || ((d === 1 || d === -1) && (n >> 3) !== (i >> 3)) ? -1 : n; };
  const dirs = (c, who) => (king(c) ? DIRS : who === 0 ? [-8, -1, 1] : [8, -1, 1]);

  // Bir tasin yeme adimlari: [vurulan, inilen, yon]
  function jumps(b, at, c, who, from) {
    const out = [];
    for (const d of dirs(c, who)) {
      if (from && d === -from) continue;                       // ayni hatta geri donulmez
      let n = go(at, d);
      if (king(c)) while (n >= 0 && b[n] === '.') n = go(n, d);
      if (n < 0 || b[n] === '.' || own(b[n], who)) continue;
      const hit = n; n = go(n, d);
      while (n >= 0 && b[n] === '.') { out.push([hit, n, d]); if (!king(c)) break; n = go(n, d); }
    }
    return out;
  }
  // Butun gecerli hamleler: {from, to, caps, path}
  function moves(board, who) {
    const b = board.split(''), out = []; let most = 0;
    const eat = (at, c, dir, path, caps) => {
      const list = jumps(b, at, c, who, dir);
      if (!list.length) { if (caps.length && caps.length >= most) { most = caps.length; out.push({ from: path[0], to: at, caps: caps.slice(), path: path.slice() }); } return; }
      for (const [hit, to, d] of list) { const was = b[hit]; b[hit] = '.'; path.push(to); caps.push(hit); eat(to, c, d, path, caps); caps.pop(); path.pop(); b[hit] = was; }
    };
    for (let i = 0; i < 64; i++) if (own(b[i], who)) { const c = b[i]; b[i] = '.'; eat(i, c, 0, [i], []); b[i] = c; }
    if (most) { const seen = new Set(); return out.filter((m) => { const k = m.path.join() + '|' + m.caps.join(); if (m.caps.length !== most || seen.has(k)) return false; seen.add(k); return true; }); }
    for (let i = 0; i < 64; i++) if (own(b[i], who)) for (const d of dirs(b[i], who)) { let n = go(i, d); while (n >= 0 && b[n] === '.') { out.push({ from: i, to: n, caps: [], path: [i, n] }); if (!king(b[i])) break; n = go(n, d); } }
    return out;
  }
  function apply(board, m, who) {
    const b = board.split(''), c = b[m.from];
    b[m.from] = '.'; m.caps.forEach((x) => { b[x] = '.'; });
    b[m.to] = lastRow(m.to, who) ? c.toUpperCase() : c;
    return b.join('');
  }

  const create = (seed, level, first) => ({ seed: seed >>> 0, level: LEVELS.indexOf(level) >= 0 ? level : 'orta', board: START, side: first === 1 ? 1 : 0, first: first === 1 ? 1 : 0, phase: 'play', status: '', last: null, past: [], quiet: 0, keys: [START + (first === 1 ? 1 : 0)] });
  const turn = (s) => (s.phase === 'play' ? s.side : null);
  const legal = (s) => (s.phase === 'play' ? moves(s.board, s.side) : []);
  function act(s, who, a) {
    if (a.t === 'new') return { state: create(K.mix(s.seed, 5), a.level || s.level, 1 - s.first), ev: ['start'] };
    if (a.t === 'level') return LEVELS.indexOf(a.v) >= 0 && !s.past.length ? { state: Object.assign({}, s, { level: a.v }), ev: [] } : null;
    if (a.t === 'undo') {
      if (s.phase !== 'play') return null;   // biten oyunun sonucu geri alinmaz
      let k = s.past.length - 1; while (k >= 0 && s.past[k].side !== 0) k--;
      if (k < 0) return null;
      return { state: Object.assign({}, s, s.past[k], { past: s.past.slice(0, k), keys: s.keys.slice(0, k + 1), phase: 'play', status: '' }), ev: ['undo'] };
    }
    if (a.t !== 'move' || turn(s) !== who) return null;
    const m = legal(s).find((x) => x.from === a.from && x.to === a.to && (!a.path || x.path.join() === a.path.join()));
    if (!m) return null;
    const c = s.board[m.from], board = apply(s.board, m, who), side = 1 - who, me = who === 0 ? 'you' : 'bot', key = board + side, keys = s.keys.concat(key), ev = [];
    const quiet = m.caps.length || !king(c) ? 0 : s.quiet + 1, count = (p) => board.split('').filter((x) => own(x, p)).length;
    let status = '';
    if (!moves(board, side).length) status = 'bitti';
    else if (count(0) === 1 && count(1) === 1 && !moves(board, side)[0].caps.length && /W/.test(board) && /B/.test(board)) status = 'teketek';
    else if (keys.filter((x) => x === key).length >= 3) status = 'repeat';
    else if (quiet >= QUIET_MAX) status = 'uzadi';
    ev.push(m.caps.length > 1 ? me + 'Coklu' : m.caps.length ? me + 'Capture' : 'move');
    if (!king(c) && king(board[m.to])) ev.push(me + 'Dama');
    if (status === 'bitti') ev.push(who === 0 ? 'matchLost' : 'matchWon'); else if (status) ev.push('berabere');
    return { state: Object.assign({}, s, { board, side, quiet, keys, status, winner: status === 'bitti' ? who : null, phase: status ? 'done' : 'play', last: { path: m.path, caps: m.caps }, past: s.past.concat({ board: s.board, side: s.side, quiet: s.quiet, last: s.last }) }), ev };
  }

  // ---------- rakip ----------
  function value(b) {      // Chat Coliez'in gozunden
    let v = 0;
    for (let i = 0; i < 64; i++) {
      const c = b[i]; if (c === '.') continue;
      if (c === 'b') v += 100 + (i >> 3) * 4 + ((i & 7) === 0 || (i & 7) === 7 ? 3 : 0);
      else if (c === 'w') v -= 100 + (7 - (i >> 3)) * 4 + ((i & 7) === 0 || (i & 7) === 7 ? 3 : 0);
      else v += c === 'B' ? 420 : -420;
    }
    return v;
  }
  const DEPTH = { kolay: 2, orta: 4, zor: 10 }, NOISE = { kolay: 60, orta: 8, zor: 0 }, BUDGET = 1300;
  const view = (s, p) => ({ board: s.board, level: s.level, side: p === undefined ? s.side : p });
  // Zaman dilimli: step(ms) bitince true doner; action() bulunan hamle. Ekran arada cizilir
  function search(v, r, o) {
    const who = v.side, sign = who === 1 ? 1 : -1, list = moves(v.board, who), depth = DEPTH[v.level] || 4, budget = (o && o.budget) || BUDGET;
    let best = list[0], spent = 0, nodes = 0;
    function* walk(b, side, d, alpha, beta) {
      if ((++nodes & 255) === 0) yield;
      const l = moves(b, side);
      if (!l.length) return -100000 - d;
      if (d <= 0 && !l[0].caps.length) return value(b) * (side === 1 ? 1 : -1);
      if (l[0].caps.length === 0 && l.length > 6) l.sort((x, y) => (lastRow(y.to, side) ? 1 : 0) - (lastRow(x.to, side) ? 1 : 0));
      let top = -Infinity;
      for (const m of l) {
        const n = -(yield* walk(apply(b, m, side), 1 - side, d - 1, -beta, -alpha));
        if (n > top) top = n;
        if (n > alpha) alpha = n;
        if (alpha >= beta) break;
      }
      return top;
    }
    function* all() {
      const noise = list.map(() => r() * (NOISE[v.level] || 0)); let order = list.map((m, i) => ({ m, n: 0, noise: noise[i] }));
      for (let d = 1; d <= depth; d++) {
        let alpha = -Infinity;
        for (const x of order) { const n = -(yield* walk(apply(v.board, x.m, who), 1 - who, d - 1, -Infinity, NOISE[v.level] ? Infinity : -alpha)); x.n = n + x.noise; alpha = Math.max(alpha, n); }
        order = order.slice().sort((a, b) => b.n - a.n); best = order[0].m;
      }
    }
    const run = list.length > 1 ? all() : null;
    return {
      step(ms) {
        if (!run || spent >= budget) return true;
        const t0 = Date.now(); let end = false;
        while (!end && Date.now() - t0 < ms) end = run.next().done;
        spent += Date.now() - t0;
        return end || spent >= budget;
      },
      action: () => ({ t: 'move', from: best.from, to: best.to, path: best.path }), sign
    };
  }
  const valid = (s) => !!(s && typeof s.board === 'string' && /^[.wWbB]{64}$/.test(s.board) && Array.isArray(s.past) && Array.isArray(s.keys) && (s.side === 0 || s.side === 1) && (s.phase === 'play' || s.phase === 'done'));
  // Yenen taslari farkli olan yollar (her takimdan bir tane) ve bu yollari ayiran taslar
  const setOf = (m) => m.caps.slice().sort((a, b) => a - b).join();
  const routes = (list) => list.filter((m, i) => list.findIndex((x) => setOf(x) === setOf(m)) === i);
  const differ = (list) => [...new Set([].concat(...list.map((m) => m.caps)))].filter((c) => !list.every((m) => m.caps.indexOf(c) >= 0));
  const api = { routes, differ, create, turn, act, view, search, legal, moves, apply, valid, king, own, LEVELS };
  root.ACODAMA = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
