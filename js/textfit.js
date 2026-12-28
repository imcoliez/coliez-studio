// Videoya cizilen yazilarin (altyazi, ust baslik, bitis yazisi) kenardan tasmamasi: her satirin gercek genisligi olculur,
// sigmayan yazi o satirda kucultulur. libass yalnizca bosluktan bolebilir; uzun tek kelime ('gerceklestiremeyecegiz') kesiliyordu.
(function (root) {
  'use strict';
  const REF = 100, SAFE = 1.04;      // olcum ile libass cizimi arasindaki kucuk fark icin pay
  const MIN_SCALE = 0.35;
  // Olcum yoksa (test, tuval acilamadi) kalin yazi tiplerine gore bolca tahmin: em'e oranla harf genisligi
  const WIDE = /[MWŞĞQOÖCÇGDUÜHNKRAmw@%&]/, THIN = /[ıiIİlj.,;:!'’|()\s-]/;
  const guess = (text) => [...String(text)].reduce((n, c) => n + (THIN.test(c) ? 0.42 : WIDE.test(c) ? 0.86 : 0.72), 0);

  let ctx;
  const heights = {};
  // Yazi tipi boyu ASS'te satir yuksekligidir (ust + alt cikinti), tuvalde em: aradaki oran olculur
  function widthOf(text, font) {
    if (ctx === undefined) { try { ctx = document.createElement('canvas').getContext('2d'); } catch (e) { ctx = null; } }
    if (!ctx) return guess(text);
    ctx.font = `bold ${REF}px "${String(font).replace(/["\\]/g, '')}", "Arial Black", Arial`;
    const m = ctx.measureText(text);
    if (!heights[font]) { const h = (m.fontBoundingBoxAscent || 0) + (m.fontBoundingBoxDescent || 0); heights[font] = h > REF * 0.9 && h < REF * 2 ? h : REF; }
    return m.width / heights[font];
  }

  // words: satirdaki kelimeler. o: {font, size, width, pad (kenar cizgisi, iki yan toplam), grow (kelime buyume payi), lines (en cok satir), measure}
  // Donus: sigan yazi boyu (o.size ya da daha kucugu)
  function fit(words, o) {
    const of = (t) => (o.measure || widthOf)(t, o.font) * SAFE, room = o.width - (o.pad || 0), grow = o.grow || 1;
    const ws = words.map((w) => of(String(w))), gap = of(' ');
    if (!ws.length || room <= 0) return o.size;
    const longest = Math.max(...ws) * grow;
    let size = Math.min(o.size, room / longest);
    const rows = (s) => {
      let n = 1, x = 0;
      for (const w of ws) { const add = (x ? gap : 0) + w; if (x && (x + add) * s > room) { n++; x = w; } else x += add; }
      return n;
    };
    const least = o.size * MIN_SCALE;
    while (o.lines && size > least && rows(size) > o.lines) size *= 0.95;
    return Math.max(8, Math.floor(size));
  }

  const api = { fit, widthOf, guess };
  root.ACTEXTFIT = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
