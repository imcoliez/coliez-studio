// Hangi baslik tuttu: kanalin uzun videolarinda cok izlenen basliklarin ortak yanini bulur (saf hesap, internet ve model yok).
// Eski video zamanla, sevilen oyun kendi seyircisiyle cok izlenir: her video yalnizca o siralarda yuklenen komsulariyla karsilastirilir.
(function (root) {
  'use strict';
  const DAY = 86400, FRESH = 7 * DAY;            // bir haftadan yeni video daha izleniyor, sayilmaz
  const MIN = 20, NEAR = 6, SIDE = 5, SMOOTH = 10;  // en az video, iki yandaki komsu, bir yanin olmasi gereken en az video, kucuk sayilarin oynakligi
  const SURE = 2.4, WEIGHT = 0.15;               // tesaduf esigi (Welch t) ve soylemeye deger en kucuk fark (log2; yaklasik %11)
  const BEST = 6, LINES = 3;
  const lower = (s) => String(s).toLocaleLowerCase('tr');
  const head = (t) => String(t).split(/\s[-–—|]\s|\s?\|\s?/)[0];
  const EP = /#\s?\d+|\b(?:b[öo]l[üu]m|part|episode|ep)\.?\s*\d+/gi;
  // 'yaptim', 'aldik', 'gidiyoruz', 'yakarim': kendi agzindan anlatim. Ayni harflerle biten adlar disarida
  const ME = /(?:[dt][ıiuü][mk]|yor(?:um|uz)|[aeıiuü]r[ıiuü][mz]|m[ae]m|[ae]c[ae]ğ[ıi][mz]|c[ae]m)$/, NOUN = /^(?:adım|yardım|artık|sandık|kadim|tatık|cam|akşam|tamam|babam|adam|madem|hamam|devam|bakım|yazım|kırım|yatırım|mamam)$/;
  const words = (t) => lower(head(t)).split(/[^a-zçğıöşüâîû]+/).filter(Boolean);
  const letters = (t) => head(t).replace(/[^A-Za-zÇĞİÖŞÜçğıöşü]/g, '');

  // [anahtar, sinama, ekrandaki ad, baslik yazan yapay zekaya ipucu ('' = verilmez)]
  const TRAITS = [
    ['kisa', (t) => t.length <= 45, 'Kısa başlıklar (45 harfe kadar)', 'kısa yaz (en fazla 35 karakter)'],
    ['unlem', (t) => t.includes('!'), 'Ünlemli başlıklar', 'ünlemle bitir'],
    ['soru', (t) => t.includes('?'), 'Soru soran başlıklar', 'bazılarını soru olarak yaz'],
    ['parantez', (t) => /\([^)]+\)/.test(t), 'Parantezli başlıklar', 'sonuna parantez içinde kısa bir ayrıntı ekle'],
    ['sayi', (t) => /\d/.test(head(t).replace(EP, '').replace(/^\D{2,20}\d\b/, '')), 'İçinde sayı olan başlıklar', ''],
    ['ben', (t) => words(t).some((w) => ME.test(w) && !NOUN.test(w)), 'Kendi ağzından anlatan başlıklar', 'benim ağzımdan anlat ("yaptım", "aldık")'],
    ['buyuk', (t) => { const l = letters(t); return l.length > 5 && l === l.toLocaleUpperCase('tr'); }, 'Tamamı büyük harfli başlıklar', ''],
    ['bolum', (t) => { EP.lastIndex = 0; return EP.test(t); }, 'Bölüm numaralı başlıklar', '']
  ];

  const median = (l) => { const s = l.slice().sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  const mean = (l) => l.reduce((n, x) => n + x, 0) / l.length;
  const spread = (l) => { const m = mean(l); return l.reduce((n, x) => n + (x - m) * (x - m), 0) / Math.max(1, l.length - 1); };

  // list: [{baslik, izlenme, t}] yeniden eskiye. Donus: {n, enough, best: [{v, times}], good: [{key, name, pct, n}], bad: [...]}
  function study(list, now) {
    const all = (list || []).filter((v) => v && v.baslik && v.izlenme != null && !(v.t && now - v.t < FRESH));
    if (all.length < MIN) return { n: all.length, enough: false, best: [], good: [], bad: [] };
    const rows = all.map((v, i) => {
      const a = Math.max(0, Math.min(i - NEAR, all.length - 1 - 2 * NEAR)), near = all.slice(a, a + 2 * NEAR + 1).filter((x) => x !== v).map((x) => x.izlenme);
      const mid = median(near);
      return { v, times: v.izlenme / Math.max(1, mid), gain: Math.log2((v.izlenme + SMOOTH) / (mid + SMOOTH)) };
    });
    const found = TRAITS.map(([key, test, name, hint]) => {
      const yes = rows.filter((r) => test(r.v.baslik)).map((r) => r.gain), no = rows.filter((r) => !test(r.v.baslik)).map((r) => r.gain);
      if (yes.length < SIDE || no.length < SIDE) return null;
      const d = mean(yes) - mean(no), t = d / Math.sqrt(spread(yes) / yes.length + spread(no) / no.length || 1e-9);
      return Math.abs(t) >= SURE && Math.abs(d) >= WEIGHT ? { key, name, hint, n: yes.length, d, pct: Math.round((Math.pow(2, Math.abs(d)) - 1) * 100) } : null;
    }).filter(Boolean);
    const by = (up) => found.filter((x) => (x.d > 0) === up).sort((a, b) => Math.abs(b.d) - Math.abs(a.d)).slice(0, LINES)
      .map((x) => (up ? x : Object.assign(x, { pct: Math.round((1 - Math.pow(2, x.d)) * 100) })));
    return { n: all.length, enough: true, best: rows.filter((r) => r.times > 1).sort((a, b) => b.gain - a.gain).slice(0, BEST).map((r) => ({ v: r.v, times: r.times })), good: by(true), bad: by(false) };
  }
  // Baslik yazan programa verilecek kisa not
  const forWriter = (s) => ({ iyi: s.best.map((x) => x.v.baslik), ipucu: s.good.map((x) => x.hint).filter(Boolean) });

  const api = { study, forWriter, TRAITS, MIN };
  if (typeof module !== 'undefined' && module.exports && typeof window === 'undefined') { module.exports = api; return; }
  root.ACBASLIK = api;
})(typeof window === 'undefined' ? {} : window);
