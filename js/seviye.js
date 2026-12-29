// Iki ayri level: 'oyun' oynadikca, 'is' eklentiyle is yaptikca artar. Saf; puan cuzdanda (w.xp) durur. En cok 10.000.
(function (root) {
  'use strict';
  const MAX = 10000, KINDS = ['oyun', 'is'], BASE = 40, STEP = 4, TOP = 300, FLAT = (TOP - BASE) / STEP;
  const cost = (level) => Math.min(BASE + STEP * level, TOP);     // bir sonraki levele gereken puan: ilkleri cabuk, sonrasi hep ayni
  // Toplam puan: 1. levelden 'level'e kadar
  function total(level) {
    const n = Math.max(0, Math.min(level, MAX) - 1), k = Math.min(n, FLAT - 1);
    return BASE * k + (STEP * k * (k + 1)) / 2 + (n - k) * TOP;
  }
  const FULL = total(MAX);
  const num = (v) => (Number.isFinite(v) && v > 0 ? Math.min(FULL, Math.floor(v)) : 0);
  function info(points) {
    const xp = num(points);
    let lo = 1, hi = MAX;
    while (lo < hi) { const m = Math.ceil((lo + hi) / 2); if (total(m) <= xp) lo = m; else hi = m - 1; }
    const need = lo === MAX ? 0 : cost(lo), into = lo === MAX ? 0 : xp - total(lo);
    return { level: lo, into, need, part: need ? into / need : 1 };
  }
  // Level atlayinca gelen cay: 5'ten baslar, her 20 levelde 1 artar (en cok 30); onda bir 50, yuzde bir 500 daha
  function tea(from, to) { let n = 0; for (let l = from + 1; l <= to; l++) n += Math.min(30, 5 + Math.floor(l / 20)) + (l % 10 ? 0 : 50) + (l % 100 ? 0 : 500); return n; }
  const level = (w, kind) => info(w && w.xp && w.xp[kind]).level;
  // Puan ekler -> {w, up: null | {kind, from, to, tea}}
  function gain(w, kind, points) {
    if (KINDS.indexOf(kind) < 0 || !(points > 0)) return { w, up: null };
    const old = num(w.xp && w.xp[kind]), now = num(old + Math.round(points)), from = info(old).level, to = info(now).level, prize = tea(from, to);
    return { w: Object.assign({}, w, { xp: Object.assign({ oyun: 0, is: 0 }, w.xp, { [kind]: now }), tea: w.tea + prize }), up: to > from ? { kind, from, to, tea: prize } : null };
  }
  // Levelin oyun kazancina katkisi (yuzde): basta cabuk, sonra yavas artar; her level turu en cok 25, ikisi birlikte 50
  const SHARE_MAX = 25, WIN_TIMES = 2;   // kazanilan elde level payi iki kat
  const share = (w, kind) => Math.min(SHARE_MAX, Math.floor(2.5 * Math.log2(level(w, kind))));
  const raise = (w) => KINDS.reduce((n, k) => n + share(w, k), 0);
  const grow = (n, w) => Math.round(n * (100 + (w ? raise(w) : 0)) / 100);   // is ve basarim cayi da levelle buyur
  // Is puani: biten her is 60, uzun is videonun dakikasi kadar daha (3 saatten fazlasi sayilmaz)
  const JOB = 60, PER_MIN = 40, MIN_MAX = 180;
  const job = (minutes) => JOB + Math.round(Math.min(MIN_MAX, Math.max(0, +minutes || 0)) * PER_MIN);
  // Biten kurgu isinin cayi: her is 10, uzun is videonun dakikasi basina 1 daha (en cok 60); levellerin payi kadar artar
  const pay = (minutes, w) => grow(10 + Math.min(60, Math.max(0, +minutes || 0)), w);
  const api = { MAX, KINDS, FULL, cost, total, info, tea, level, gain, job, pay, grow, num, share, raise, SHARE_MAX, WIN_TIMES };
  root.ACSEVIYE = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
