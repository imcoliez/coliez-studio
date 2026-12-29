// Yuzun cevresindeki hareketli cerceveler (hepsi kendi cizimimiz) ve urunlerin canli ayrintilari. Hareket css/oyun-canli.css'te.
// Yuz 100'luk karenin ortasindaki 34 yaricapli daire; cerceve onun cevresine tasar.
(function (root) {
  'use strict';
  const doc = root.document;
  const P = (n) => Math.round(n * 100) / 100, at = (r, deg) => { const a = (deg - 90) * Math.PI / 180; return [P(50 + r * Math.cos(a)), P(50 + r * Math.sin(a))]; };
  const many = (n, f) => Array.from({ length: n }, (x, i) => f(i, i * 360 / n)).join('');
  const ring = (r, c, w, more) => `<circle cx="50" cy="50" r="${r}" fill="none" stroke="${c}" stroke-width="${w}" ${more || ''}/>`;
  const spin = (sec, body, back) => `<g class="cr-don${back ? ' ters' : ''}" style="--s:${sec}s">${body}</g>`;
  const arc = (r, c, w, part, start) => { const L = 2 * Math.PI * r; return ring(r, c, w, `stroke-linecap="round" stroke-dasharray="${P(L * part)} ${P(L)}" transform="rotate(${start || 0} 50 50)"`); };
  const turn = (deg, body) => `<g transform="rotate(${P(deg)} 50 50)">${body}</g>`;
  const star4 = (x, y, s, c, d) => `<path class="cr-isil" style="--d:${d}s" d="M${x} ${P(y - s)}Q${P(x + s * .16)} ${P(y - s * .16)} ${P(x + s)} ${y} ${P(x + s * .16)} ${P(y + s * .16)} ${x} ${P(y + s)} ${P(x - s * .16)} ${P(y + s * .16)} ${P(x - s)} ${y} ${P(x - s * .16)} ${P(y - s * .16)} ${x} ${P(y - s)}z" fill="${c}"/>`;
  // Halkayi izleyen dalga: k tepe, a yukseklik
  const wave = (r, a, k, c, w, fill) => { let d = ''; for (let i = 0; i <= 120; i++) { const [x, y] = at(r + a * Math.sin(k * i * Math.PI / 60), i * 3); d += (i ? 'L' : 'M') + x + ' ' + y; } return `<path d="${d}z" fill="${fill || 'none'}" fill-rule="evenodd" stroke="${c}" stroke-width="${w}" stroke-linejoin="round"/>`; };
  // Halkadan disari uzanan dil (alev, perde, kristal): taban genisligi b, boy h
  const tongue = (h, b, c, bend) => `<path d="M${50 - b} 15Q${P(50 - b * .9)} ${P(15 - h * .45)} ${P(50 + (bend || 0))} ${P(15 - h)}Q${P(50 + b * .9)} ${P(15 - h * .4)} ${50 + b} 15z" fill="${c}"/>`;
  const live = (cls, d, body) => `<g class="${cls}" style="--d:${P(d)}s">${body}</g>`;

  const FRAME = {
    klasik: () => ring(37, '#0b2247', 6) + ring(37, '#5b83c4', 3) + spin(9, arc(37, '#cfe0ff', 3, .12)),
    bronz: () => ring(38, '#5a2f14', 8) + ring(38, '#b06d3b', 5.5) + ring(35.6, '#e8b487', 1) + spin(26, many(12, (i, a) => { const [x, y] = at(38, a); return `<circle cx="${x}" cy="${y}" r="1.700" fill="#f3cba4" stroke="#6b3a1a" stroke-width=".7"/>`; })) + spin(6, arc(38, '#ffe6cf', 2.4, .09)),
    gumus: () => ring(38, '#5c687c', 8) + ring(38, '#c9d2e1', 5) + spin(14, many(4, (i, a) => turn(a, `<path d="M50 6l4 5-4 5-4-5z" fill="#f4f8ff" stroke="#7d8aa1" stroke-width=".9"/>`))) + spin(5, arc(38, '#ffffff', 3, .1) + arc(38, '#ffffff', 3, .1, 180), true) + star4(77, 22, 6, '#fff', 0) + star4(22, 76, 5, '#fff', 1.4),
    altin: () => ring(39, '#7d5206', 9) + ring(39, '#f0b429', 6) + ring(42.300, '#fff0b8', .9) + ring(35.700, '#fff0b8', .9) + spin(18, many(8, (i, a) => turn(a, '<path d="M50 5.500q3 3 0 8-3-5 0-8z" fill="#fff3c4" stroke="#a87508" stroke-width=".7"/>'))) + spin(4.5, arc(39, '#fffbe6', 4, .1))
      + '<g class="cr-tac"><path d="M37 13L34.500 1l8 5.500L50-2l7.500 8.500 8-5.500L63 13z" fill="#ffd23f" stroke="#a87508" stroke-width="1.200" stroke-linejoin="round"/><circle cx="50" cy="8" r="2" fill="#e5483c"/><circle cx="42" cy="9.500" r="1.400" fill="#4c8bf5"/><circle cx="58" cy="9.500" r="1.400" fill="#4c8bf5"/></g>' + star4(84, 34, 6, '#fff', .3) + star4(16, 66, 5, '#fff', 1.500) + star4(73, 82, 4.500, '#fff', 2.200),
    zumrut: () => ring(39, '#0b4632', 8) + ring(39, '#1f9c6c', 4.500) + spin(20, many(6, (i, a) => turn(a, live('cr-nabiz', i * .35, '<path d="M50 3l6 5-6 10-6-10z" fill="#38d698" stroke="#0b4632" stroke-width="1"/><path d="M44 8h12M50 3l-2.500 5L50 18l2.500-10z" fill="none" stroke="#c9ffe8" stroke-width=".8"/>')))) + spin(7, arc(39, '#d6ffee', 2.200, .14), true) + star4(80, 24, 5.500, '#eafff6', .6) + star4(20, 78, 5, '#eafff6', 1.900),
    alev: () => many(16, (i, a) => turn(a, live('cr-alev', -(i * .37) % 1.300, tongue(i % 2 ? 19 : 13, 7, '#d9341c', i % 2 ? 3 : -2)))) + many(16, (i, a) => turn(a + 11, live('cr-alev', -(i * .53) % 1.300, tongue(i % 2 ? 10 : 14, 5.500, '#ff8a1f', i % 2 ? -2 : 2)))) + many(12, (i, a) => turn(a, live('cr-alev', -(i * .29) % 1.300, tongue(8, 4, '#ffd84a', 1)))) + ring(37, '#7a1408', 5) + ring(37, '#ffb23e', 2.200) + many(6, (i, a) => turn(a + 20, live('cr-kivilcim', i * .5, '<circle cx="50" cy="8" r="1.300" fill="#ffe59a"/>'))),
    okyanus: () => spin(16, wave(40, 3.600, 9, '#0f4d80', 7)) + spin(11, wave(39, 2.800, 9, '#1f8fc9', 4.500), true) + spin(8, wave(38, 2.200, 9, '#8be4ff', 1.800)) + ring(35, '#0b2a4d', 1.500) + many(7, (i, a) => turn(a + 8, live('cr-kabarcik', i * .55, `<circle cx="50" cy="11" r="${1.500 + (i % 3) * .7}" fill="none" stroke="#dff7ff" stroke-width=".9"/>`))),
    ametist: () => ring(38, '#3a1870', 7) + many(5, (i, a) => turn(a - 144 + 108, live('cr-nabiz', i * .4, tongue(15, 4.500, '#8a4fe0') + tongue(15, 1.700, '#d9bcff') + turn(-13, tongue(9, 3.600, '#6a35b8') + tongue(9, 1.200, '#b58cf5')) + turn(13, tongue(10, 3.600, '#7a40cc') + tongue(10, 1.200, '#c39bff'))))) + ring(37.500, '#b98cff', 2.600) + spin(6, arc(37.500, '#fff', 2.600, .08) + arc(37.500, '#fff', 2.600, .08, 180)) + star4(50, 4, 6, '#fff', 0) + star4(88, 40, 5, '#fff', .9) + star4(14, 42, 5, '#fff', 1.800),
    pembe: () => ring(39, '#a83f6d', 3) + many(20, (i, a) => { const [x, y] = at(39, a); return live('cr-inci', i * .15, `<circle cx="${x}" cy="${y}" r="4.300" fill="#ffdbe8" stroke="#d9789f" stroke-width=".8"/><circle cx="${P(x - 1.300)}" cy="${P(y - 1.300)}" r="1.300" fill="#fff"/>`); }) + '<g class="cr-tac"><path d="M50 12L36 4q-5 8 0 15zM50 12l14-8q5 8 0 15z" fill="#ff7fab" stroke="#a83f6d" stroke-width="1.200" stroke-linejoin="round"/><circle cx="50" cy="12" r="4" fill="#ffd23f" stroke="#a87508" stroke-width="1"/></g>' + many(5, (i, a) => turn(a + 30, live('cr-yaprak', i * .8, '<path d="M50 6q4 1 3 5-4 1-5-2 0-2 2-3z" fill="#ff9cc0"/>'))),
    yildirim: () => ring(38, '#142a5e', 7) + ring(38, '#4f86ff', 2.500) + spin(3, arc(38, '#e8f1ff', 3, .05) + arc(38, '#e8f1ff', 3, .05, 130)) + many(6, (i, a) => turn(a, live('cr-simsek', [0, 1.100, .45, 1.700, .8, 1.400][i], '<path d="M52-3L44 10h5.500L45 21l13-15h-6L57-3z" fill="#fff27a" stroke="#c08a00" stroke-width=".9" stroke-linejoin="round"/>'))) + spin(9, wave(42.500, 1.500, 17, '#9fc2ff', 1), true),
    kurgu: () => ring(39, '#0c1326', 11) + ring(39, '#2a3a66', 1) + spin(40, many(24, (i, a) => turn(a, `<path d="M50 6v${i % 4 ? 3 : 6}" stroke="#8fb4ff" stroke-width="1.100"/>`))) + arc(37.500, '#5f8ff5', 4, .2, -88) + arc(37.500, '#ffcf4d', 4, .12, 0) + arc(37.500, '#5fc36b', 4, .25, 55) + arc(37.500, '#e5483c', 4, .1, 160) + arc(37.500, '#b46bff', 4, .15, 206) + spin(5, '<path d="M50 3v14" stroke="#fff" stroke-width="2"/><path d="M45-1h10v4.500L50 8l-5-4.500z" fill="#ff5a3c" stroke="#fff" stroke-width="1"/>'),
    isik: () => [0, 1].map((k) => many(20, (i, a) => turn(a + k * 9, live('cr-perde', -((i * .83 + k * 1.100) % 3.400), tongue(k ? 13 + (i * 5) % 7 : 17 + (i * 7) % 9, k ? 5.500 : 8, k ? ['#c8fff0', '#b8e6ff', '#d6c4ff'][i % 3] : ['#1fd6a0', '#2aa8ff', '#6a6cff', '#a04dff', '#d968ff', '#6a6cff', '#2aa8ff'][i % 7], (i % 2 ? 4 : -4)))))).join('') + ring(37.500, '#0a1c3d', 6) + spin(7, arc(37.500, '#6dffc4', 3.400, .3) + arc(37.500, '#b46bff', 3.400, .3, 180)) + spin(4.500, arc(37.500, '#ffffff', 2, .07) + '<circle cx="50" cy="12.500" r="2.600" fill="#fff"/>', true) + star4(50, -2, 7, '#fff', 0) + star4(90, 30, 5.500, '#fff', .8) + star4(10, 30, 5.500, '#fff', 1.500) + star4(80, 84, 5, '#fff', 2.200) + star4(20, 84, 5, '#fff', 2.900),
  };
  const node = (cls, box, body) => { const s = doc.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', box); s.setAttribute('class', cls); s.setAttribute('aria-hidden', 'true'); s.innerHTML = body; return s; };
  // yuz (resim ya da cizim) + cevresindeki cerceve
  function wrap(face, id) {
    const x = doc.createElement('span'); x.className = 'oy-cerli cer-' + (FRAME[id] ? id : 'klasik');
    x.append(face, api.svg(id));
    return x;
  }

  // ---------- Chat Coliez'in giydikleri: cizimin ustune gelen kucuk canli parcalar (64'luk) ----------
  const S4 = (x, y, s, d, c) => star4(x, y, s, c || '#fff', d), steam = (x, y, d) => `<path class="cn-buhar" style="--d:${d}s" d="M${x} ${y}q-2-2.500 0-5t0-5" fill="none" stroke="#eaf1ff" stroke-width="1.300" stroke-linecap="round"/>`;
  const glare = (d) => `<path class="cn-cam" style="--d:${d || 0}s" d="M18 41l6-14h3.500l-6 14z" fill="#fff"/>`;
  const EXTRA = {
    sapka: { bere: S4(47, 6, 2.600, .5), asci: steam(26, 1, 0) + steam(33, 0, .8) + steam(40, 1, 1.600), tac: S4(23, 8, 3, 0) + S4(41, 7, 3, .9) + S4(32, 3, 3.500, 1.800), silindir: S4(38, 5, 3, 1), defne: S4(19, 6, 2.600, .4) + S4(46, 5, 2.600, 1.600), korsan: S4(54, 14, 2.600, .8, '#ffe89a'), hale: S4(14, 6, 3, 0, '#fff3b8') + S4(50, 9, 3, 1.200, '#fff3b8') + S4(32, 0, 3, 2.100, '#fff3b8'), hasir: S4(46, 9, 2.300, 1.200), fotr: S4(40, 7, 2.300, .7), kasket: S4(26, 8, 2.200, .9) },
    gozluk: { yuvarlak: glare(), kemik: glare(.6), uc: glare(1.100), gunes: glare(.3), monokl: S4(43, 28, 3, .6, '#fff3c4'), kalp: S4(21, 29, 2.500, 0) + S4(43, 29, 2.500, 1), yildiz: S4(24.500, 25, 3.500, 0) + S4(39.500, 25, 3.500, 1), kayak: glare(.2), piksel: glare(.8), renk: glare(.4), vizor: '<circle class="cn-tara" cx="18" cy="31" r="2" fill="#fff"/>' },
    kiyafet: { papyon: S4(26, 49, 2, .3), atki: '', onluk: S4(38, 50, 2, .8), kravat: S4(32, 50, 2.300, .9), yelek: S4(32, 53.600, 3, .2, '#ffe89a'), zincir: S4(21, 50, 2.800, 0, '#fff3c4') + S4(43, 50, 2.800, .7, '#fff3c4') + S4(32, 57, 4, 1.400, '#fff3c4'), forma: S4(40, 52, 2.300, .6), smokin: S4(43, 49.500, 3, .5), madalya: S4(35, 54, 4, 0) + S4(28, 60, 2.500, 1.200), kartlik: S4(38, 53, 2.500, .8), zirh: S4(24, 48, 3.500, 0) + S4(41, 49, 3.500, .9) + S4(32, 52.500, 4.500, 1.700, '#cfe0ff') },
  };
  const garment = (slot, id, art) => (art ? `<g class="cn-${slot} cn-${slot}-${id}">${art}</g>${(EXTRA[slot] || {})[id] || ''}` : '');
  // Bardaklarin buhari ve parlamasi (24'luk)
  const small = (x, y, d) => `<path class="cn-buhar" style="--d:${d}s" d="M${x} ${y}q-1.200-1.300 0-2.600t0-2.600" fill="none" stroke="#eaf1ff" stroke-width="1" stroke-linecap="round"/>`;
  const COLD = { ayran: star4(9, 6, 2, '#fff', 0) + star4(15, 13, 2, '#fff', 1), odul: star4(8, 5, 2.600, '#fff', 0) + star4(16, 7, 2.600, '#fff', 1), rolik: '', sonsuz: star4(5, 7, 2.300, '#6dffc4', 0) + star4(19, 5, 2.300, '#e08bff', .8) + star4(18, 16, 2.300, '#ffd23f', 1.600) };
  const mug = (id, art) => `<g class="cn-kap cn-kap-${id}">${art}</g>${id in COLD ? COLD[id] : small(10, 3, 0) + small(13.500, 2.500, .9)}`;

  const api = { FRAMES: Object.keys(FRAME), draw: (id) => FRAME[id](), svg: (id) => node('oy-cer', '0 0 100 100', (FRAME[id] || FRAME.klasik)()), wrap, garment, mug, star4 };
  root.ACOCERCEVE = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
