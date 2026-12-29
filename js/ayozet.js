// Ay sonu ozeti: o ay kac video kesildi, ne kadar bosluk atildi, kac Shorts, kapak ve render cikti, kac mac kazanildi. dk: kaydin dakikasi, kes: atilan saniye, rsn: render suresi (sn). Saf; kayit cuzdanin icinde (w.ay) muhurlu durur.
(function (root) {
  'use strict';
  const MONTHS = 13, KEEP = 600, KINDS = ['video', 'shorts', 'kapak', 'render'], SUMS = ['dk', 'kes', 'rsn', 'win'];
  const two = (n) => String(n).padStart(2, '0');
  const monthOf = (d) => `${d.getFullYear()}-${two(d.getMonth() + 1)}`;
  const before = (key) => { const [y, m] = key.split('-').map(Number); return m === 1 ? `${y - 1}-12` : `${y}-${two(m - 1)}`; };
  // Dosya adinin kendisi degil ozeti saklanir: ayni cikti iki kez sayilmasin diye
  const hash = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0; return h; };
  const whole = (v) => (Number.isFinite(v) && v > 0 ? Math.floor(v) : 0), obj = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? o : {});
  const blank = () => ({ video: [], shorts: [], kapak: [], render: [], dk: 0, kes: 0, rsn: 0, win: 0 });
  function load(o) {
    const x = obj(o), out = {};
    for (const m of Object.keys(x).filter((k) => /^\d{4}-(0[1-9]|1[0-2])$/.test(k)).sort().slice(-MONTHS)) {
      const s = obj(x[m]), r = blank();
      for (const k of KINDS) r[k] = Array.from(new Set((Array.isArray(s[k]) ? s[k] : []).filter(Number.isInteger))).slice(0, KEEP);
      for (const k of SUMS) r[k] = whole(s[k]);
      out[m] = r;
    }
    return out;
  }
  const of = (w, key) => load(w.ay)[key] || blank();
  const put = (w, key, m) => Object.assign({}, w, { ay: load(Object.assign({}, w.ay, { [key]: m })) });
  // Biten is. names: ciktilarin adlari; ayni ay icinde yeniden cikarilan bir daha sayilmaz
  function add(w, kind, names, more, now) {
    if (KINDS.indexOf(kind) < 0) return w;
    const key = monthOf(now), m = of(w, key), ids = Array.from(new Set(names.map(hash))).filter((h) => m[kind].indexOf(h) < 0);
    const o = obj(more);
    return ids.length ? put(w, key, Object.assign({}, m, { [kind]: m[kind].concat(ids).slice(0, KEEP), dk: m.dk + whole(Math.round(o.dk)), kes: m.kes + whole(o.kes), rsn: m.rsn + whole(o.rsn) })) : w;
  }
  function won(w, now) { const key = monthOf(now), m = of(w, key); return put(w, key, Object.assign({}, m, { win: m.win + 1 })); }
  function summary(w, key) { const m = of(w, key), n = KINDS.map((k) => m[k].length); return { key, video: n[0], shorts: n[1], kapak: n[2], render: n[3], dk: m.dk, kes: m.kes, rsn: m.rsn, win: m.win, any: n[0] + n[1] + n[2] + n[3] > 0 }; }
  const api = { add, won, summary, before, monthOf, load };
  root.ACAYOZET = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
