// Tavla (2 kisi: 0 = kullanici, 1 = Chat Coliez). Saf kurallar + rakip; rakip yalnizca view() ciktisini gorur.
// Haneler herkesin KENDI gozunden 1-24: 1-6 kendi evi, 25 kirik pullar, 0 toplanan pullar. Rakibin q hanesi bende 25-q'dur.
(function (root) {
  'use strict';
  const K = root.ACOKART || require('./oyun-kart.js');
  const TARGET = 5, TARGETS = [3, 5, 7], BAR = 25;
  const START = { 24: 2, 13: 5, 8: 3, 6: 5 };
  const side = () => Array.from({ length: 26 }, (_, i) => START[i] || 0);
  const goal = (s) => (TARGETS.indexOf(s.goal) >= 0 ? s.goal : TARGET);
  const die = (seed, n) => 1 + Math.floor(K.rng(K.mix(seed, n))() * 6);

  function newGame(seed, hand, score, to, starter) {
    let n = 0, open = null;
    if (starter === undefined) { do { open = [die(seed, 7000 + hand * 50 + n), die(seed, 7001 + hand * 50 + n)]; n += 2; } while (open[0] === open[1]); }   // buyuk atan baslar
    return { seed, hand, rolls: hand * 1000, score, goal: to || TARGET, pts: [side(), side()], turn: open ? (open[0] > open[1] ? 0 : 1) : starter, open, phase: 'at', dice: [], left: [], past: [], last: null, result: null };
  }
  const create = (seed, to) => newGame(seed >>> 0, 1, [0, 0], to);
  const turn = (s) => (s.phase === 'at' || s.phase === 'oyna' || s.phase === 'pas' || s.phase === 'tamam' ? s.turn : null);

  // ---------- hamle uretimi (me, op: hanelerin kendi gozlerinden dizilisi) ----------
  const high = (me) => { let q = 25; while (q > 0 && !me[q]) q--; return q; };
  function target(me, op, from, d) {      // gidilebiliyorsa hane, degilse -1
    if (!me[from] || (me[BAR] && from !== BAR)) return -1;
    const to = from - d;
    if (to > 0) return op[25 - to] >= 2 ? -1 : to;
    const top = high(me);
    return top <= 6 && (to === 0 || top === from) ? 0 : -1;
  }
  function step(me, op, from, to) {
    const a = me.slice(), b = op.slice();
    a[from]--; a[to]++;
    if (to > 0 && b[25 - to] === 1) { b[25 - to] = 0; b[BAR]++; }
    return [a, b];
  }
  // Zarlarla oynanabilecek butun diziler; en cok zar oynanan, tek zar oynanabiliyorsa buyuk olan gecerlidir
  function plays(me, op, left) {
    const out = [], seen = new Set(); let best = 0;
    const walk = (a, b, dice, path) => {
      let any = false;
      for (const d of new Set(dice)) {
        const rest = dice.slice(); rest.splice(rest.indexOf(d), 1);
        for (let q = 25; q > 0; q--) {
          const to = target(a, b, q, d);
          if (to < 0) continue;
          any = true;
          const n = step(a, b, q, to), key = n[0].join() + '|' + n[1].join() + '|' + rest.join() + (path.length ? '' : '|' + q + '.' + d);
          if (seen.has(key)) continue;
          seen.add(key);
          walk(n[0], n[1], rest, path.concat({ from: q, d, to }));
        }
      }
      if (!any && path.length) { best = Math.max(best, path.length); out.push({ path, me: a, op: b }); }
    };
    walk(me, op, left, []);
    let list = out.filter((x) => x.path.length === best);
    if (best === 1 && left.length === 2 && left[0] !== left[1]) { const big = Math.max(...list.map((x) => x.path[0].d)); list = list.filter((x) => x.path[0].d === big); }
    return list;
  }
  // Su an oynanabilecek tek tek hamleler: ancak kurala uygun bir dizinin ilk adimiysa
  function firsts(me, op, left) {
    const seen = new Set();
    if (!left.length) return [];
    // hizli yol yok: dizilerin sirasi farkli olabilir, her ilk adim ayri denenir
    const max = Math.max(0, ...plays(me, op, left).map((x) => x.path.length)), out = [];
    if (!max) return [];
    for (const d of new Set(left)) {
      const rest = left.slice(); rest.splice(rest.indexOf(d), 1);
      for (let q = 25; q > 0; q--) {
        const to = target(me, op, q, d);
        if (to < 0 || seen.has(q + '.' + d)) continue;
        seen.add(q + '.' + d);
        const n = step(me, op, q, to), more = rest.length && max > 1 ? Math.max(0, ...plays(n[0], n[1], rest).map((x) => x.path.length)) : 0;
        if (1 + more === max || high(n[0]) === 0) out.push({ from: q, d, to });
      }
    }
    if (max === 1 && left.length === 2 && left[0] !== left[1]) { const big = Math.max(...out.map((m) => m.d)); return out.filter((m) => m.d === big); }
    return out;
  }
  const moves = (s) => (s.phase === 'oyna' ? firsts(s.pts[s.turn], s.pts[1 - s.turn], s.left) : []);

  const canGoal = (s) => s.phase === 'match' || (!s.score[0] && !s.score[1] && s.phase !== 'hand');
  function begin(s, p) { return Object.assign({}, s, { turn: p, phase: 'at', dice: [], left: [], past: [], open: null }); }
  function act(s, who, a) {
    if (a.t === 'next') return s.phase === 'hand' ? { state: newGame(s.seed, s.hand + 1, s.score, goal(s), s.result.winner), ev: ['deal'] } : null;
    if (a.t === 'new') return s.phase === 'match' ? { state: create(K.mix(s.seed, s.hand + 11), goal(s)), ev: ['start'] } : null;
    if (a.t === 'goal') return TARGETS.indexOf(a.v) >= 0 && canGoal(s) ? { state: Object.assign({}, s, { goal: a.v }), ev: [] } : null;
    if (who !== turn(s)) return null;
    const me = who === 1 ? 'bot' : 'you';
    if (a.t === 'roll') {
      if (s.phase !== 'at') return null;
      const x = die(s.seed, s.rolls), y = die(s.seed, s.rolls + 1), left = x === y ? [x, x, x, x] : [x, y];
      const next = Object.assign({}, s, { rolls: s.rolls + 2, dice: [x, y], left, past: [], last: null, open: null, phase: 'oyna' }), ev = [x === 6 && y === 6 ? me + 'Duses' : x === y ? me + 'Cift' : 'roll'];
      if (!moves(next).length) { next.phase = 'pas'; ev.push(me + 'Pas'); }
      return { state: next, ev };
    }
    if (a.t === 'pass') return s.phase === 'pas' ? { state: begin(s, 1 - who), ev: [] } : null;
    if (a.t === 'done') return s.phase === 'tamam' ? { state: begin(s, 1 - who), ev: [] } : null;
    if (a.t === 'undo') {
      if (!s.past.length || (s.phase !== 'oyna' && s.phase !== 'tamam')) return null;
      const b = s.past[s.past.length - 1];
      return { state: Object.assign({}, s, { pts: b.pts, left: b.left, last: b.last, phase: 'oyna', past: s.past.slice(0, -1) }), ev: ['undo'] };
    }
    if (a.t !== 'move' || s.phase !== 'oyna') return null;
    const m = moves(s).find((x) => x.from === a.from && x.d === a.d);
    if (!m) return null;
    const hit = m.to > 0 && s.pts[1 - who][25 - m.to] === 1, n = step(s.pts[who], s.pts[1 - who], m.from, m.to), left = s.left.slice(); left.splice(left.indexOf(m.d), 1);
    const pts = who === 0 ? n : [n[1], n[0]], ev = [hit ? me + 'Hit' : m.to === 0 ? me + 'Off' : 'move'];
    let next = Object.assign({}, s, { pts, left, last: { who, from: m.from, to: m.to }, past: s.past.concat({ pts: s.pts, left: s.left, last: s.last }) });
    if (n[0][0] === 15) {
      const mars = n[1][0] === 0, gain = mars ? 2 : 1, score = s.score.map((v, p) => (p === who ? v + gain : v)), over = score[who] >= goal(s);
      ev.push(me + (mars ? 'Mars' : 'Win'));
      if (over) ev.push(who === 0 ? 'matchLost' : 'matchWon');
      return { state: Object.assign(next, { score, phase: over ? 'match' : 'hand', left: [], past: [], result: { winner: who, mars } }), ev };
    }
    if (!moves(next).length) next = who === 1 ? begin(next, 0) : Object.assign(next, { phase: 'tamam' });   // kisi son hamleyi geri alabilsin
    return { state: next, ev };
  }

  // ---------- rakip ----------
  function view(s, p) { return { phase: s.phase, me: s.pts[p].slice(), op: s.pts[1 - p].slice(), left: s.left.slice() }; }
  const pips = (a) => a.reduce((n, c, q) => n + c * q, 0);
  // Bir pulun, 'at' uzagindaki rakip pullarca vurulma olasiligi (36 zarda), aradaki kapilar kabaca
  const ONE = [0, 11, 12, 14, 15, 15, 17, 6, 6, 5, 3, 2, 3, 0, 0, 1, 1, 0, 1, 0, 1, 0, 0, 0, 1];
  function score(me, op) {
    if (me[0] === 15) return 1e6;
    let v = pips(op) - pips(me) + me[0] * 6 + op[BAR] * 14, run = 0, homeMade = 0;
    const race = high(me) < 25 - high(op);
    for (let q = 1; q <= 6; q++) if (me[q] >= 2) homeMade++;
    v += op[BAR] * homeMade * 7;
    if (race) return v + (15 - me.slice(7).reduce((a, b) => a + b, 0)) * 2;
    for (let q = 1; q <= 24; q++) {
      if (me[q] >= 2) { run++; v += q <= 6 ? 7 : q <= 9 ? 5 : q >= 18 ? 4 : 1.5; v += run >= 3 ? run * 2 : 0; } else run = 0;
      if (me[q] > 4) v -= (me[q] - 4) * 2;
      if (me[q] === 1) {
        let hit = 0;
        for (let o = 1; o <= 25; o++) if (op[o]) { const d = o - (25 - q); if (d > 0 && d <= 24) hit = Math.min(30, hit + ONE[d] * (hit ? 0.5 : 1)); }
        v -= (hit / 36) * (12 + (25 - q)) * (1 + op.slice(1, 7).filter((c) => c >= 2).length * 0.18);
      }
    }
    return v - me[BAR] * 20;
  }
  function bot(v, r) {
    if (v.phase === 'at') return { t: 'roll' };
    if (v.phase === 'pas') return { t: 'pass' };
    let best = null, top = -Infinity;
    for (const x of plays(v.me, v.op, v.left)) { const n = score(x.me, x.op) + r() * 1.5; if (n > top) { top = n; best = x; } }
    // dizinin ilk adimi her zaman gecerlidir (en uzun dizilerden secildi)
    return { t: 'move', from: best.path[0].from, d: best.path[0].d };
  }
  // Kisiye ipucu: ayni degerlendirme, sansa birakmadan
  function hint(s) { const m = bot(view(s, s.turn), () => 0); return m.t === 'move' ? moves(s).find((x) => x.from === m.from && x.d === m.d) : null; }
  const valid = (s) => !!(s && Array.isArray(s.pts) && s.pts.length === 2 && s.score && s.past && s.pts.every((a) => Array.isArray(a) && a.length === 26 && a.every((n) => n >= 0) && a.reduce((x, y) => x + y, 0) === 15));
  const api = { quick: true, create, turn, act, view, bot, hint, moves, plays, pips, valid, goal, canGoal, TARGET, TARGETS, BAR };
  root.ACOTAVLA = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
