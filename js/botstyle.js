// Chat Coliez kisinin agzina alisir: hep "aga" diyene o da "aga" der. Yalnizca sayilar bu bilgisayarda tutulur, mesajlar saklanmaz.
(function (root) {
  'use strict';
  const KEY = 'coliez_bot_agiz', WINDOW = 60, SOME = 2, OFTEN = 6;
  // Hitaplar: yazilan bicim -> soylenen. Kufur ve asagilayan hitap ogrenilmez.
  const CALLS = { aga: 'aga', ağa: 'aga', agam: 'aga', ağam: 'aga', agaa: 'aga', kanka: 'kanka', kanki: 'kanka', kankam: 'kanka', reis: 'reis', reisim: 'reis', abi: 'abi', abicim: 'abi', hocam: 'hocam', moruk: 'moruk', usta: 'usta', ustam: 'usta',
    kral: 'kral', kralım: 'kral', dostum: 'dostum', birader: 'birader', kardeşim: 'kardeşim', kardeş: 'kardeşim', hacı: 'hacı', bro: 'bro', dude: 'dude', mate: 'mate' };
  const low = (s) => String(s || '').toLocaleLowerCase('tr');
  const clean = (st) => {
    const o = st && typeof st === 'object' && !Array.isArray(st) ? st : {}, calls = {};
    for (const k of Object.keys(o.calls || {})) if (Object.values(CALLS).indexOf(k) >= 0 && o.calls[k] > 0) calls[k] = Math.min(WINDOW, +o.calls[k]);
    return { n: Math.max(0, +o.n || 0), yo: Math.max(0, +o.yo || 0), calls };
  };
  // Yeni mesajdan sonraki hal; eski aliskanlik yavasca unutulur
  function learn(st, text) {
    const was = clean(st), f = was.n >= WINDOW ? 0.5 : 1, t = low(text), calls = {};
    for (const k of Object.keys(was.calls)) { const v = was.calls[k] * f; if (v >= 0.5) calls[k] = v; }
    const said = new Set((t.match(/\p{L}+/gu) || []).filter((w) => Object.prototype.hasOwnProperty.call(CALLS, w)).map((w) => CALLS[w]));
    said.forEach((k) => { calls[k] = (calls[k] || 0) + 1; });
    return { n: was.n * f + 1, yo: was.yo * f + (/\p{L}{2,}[ıiuü]yo(?!\p{L})/u.test(t) ? 1 : 0), calls };
  }
  // En cok kullandigi hitap: {word, often} | null
  function call(st) {
    const s = clean(st), top = Object.keys(s.calls).sort((a, b) => s.calls[b] - s.calls[a])[0];
    return top && s.calls[top] >= SOME && s.calls[top] / Math.max(1, s.n) >= 0.08 ? { word: top, often: s.calls[top] >= OFTEN && s.calls[top] / s.n >= 0.25 } : null;
  }
  // Modele verilen satirlar; seyrek degisir (cevap hizli baslasin)
  function lines(st) {
    const c = call(st), s = clean(st), out = [];
    if (c) out.push(`Sana "${c.word}" diye sesleniyor. Sen de ona ${c.often ? 'çoğu cevabında bir kez' : 'arada bir'} "${c.word}" de; aynı cevapta iki kez deme, başka hitap kullanma.`);
    if (s.yo >= 3 && s.yo / s.n >= 0.1) out.push('Günlük ağızla yazıyor ("geliyo", "yapıyo"). Sen de rahat, kısa ve sohbet havasında yaz.');
    return out;
  }
  // Hazir cevaba hitap: "Selam! ..." -> "Selam aga! ..."
  function dress(text, st, rnd) {
    const c = call(st), m = c && /^([^.!?,:;\n"]{2,40})([.!])(?=\s|$)/u.exec(text);
    if (!m || low(text).split(/[^\p{L}]+/u).indexOf(c.word) >= 0 || (rnd === undefined ? Math.random() : rnd) > (c.often ? 0.85 : 0.5)) return text;
    return `${m[1]} ${c.word}${m[2]}${text.slice(m[0].length)}`;
  }
  const api = { learn, lines, dress, call, KEY };
  root.ACSTYLE = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
