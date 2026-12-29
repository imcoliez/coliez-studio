// Oyun masasinin kendi cizimleri: oyun secme sahneleri, masadakilerin yuzleri, puan pullari. Resim dosyasi yok.
(function (root) {
  'use strict';
  if (!root.document) return;
  const doc = root.document;
  const el = (cls, text) => { const x = doc.createElement('span'); x.className = cls; if (text !== undefined) x.textContent = text; return x; };
  // Yalnizca asagidaki sabit cizimler basilir; disaridan metin girmez
  function art(cls, box, inner) {
    const x = el(cls); x.setAttribute('aria-hidden', 'true');
    x.innerHTML = `<svg viewBox="${box}">${inner}</svg>`;
    return x;
  }
  const FACES = {
    // Sen: panelin mavisinde sade bir siluet (kanal resmi varsa onun yerine o gelir)
    you: '<circle cx="24" cy="24" r="24" fill="#2e5fb8"/><circle cx="24" cy="19" r="8.500" fill="#e9f0ff"/><path d="M8.500 42c2-10 9-13 15.500-13s13.500 3 15.500 13A24 24 0 0 1 24 48a24 24 0 0 1-15.500-6z" fill="#e9f0ff"/>',
    // Sakir Usta: kel, pos biyik, onluk
    p2: '<circle cx="24" cy="24" r="24" fill="#3f4f6e"/><path d="M8 44c2-8 8-11 16-11s14 3 16 11a24 24 0 0 1-32 0z" fill="#dfe6f3"/><path d="M19 34h10l-1 12h-8z" fill="#5d7fb8"/><rect x="19.500" y="26" width="9" height="9" rx="4" fill="#d9a27c"/><ellipse cx="24" cy="20" rx="10" ry="11.500" fill="#eab892"/><path d="M13.800 20c-1.600-1-2.400 3.200.6 4zM34.200 20c1.600-1 2.400 3.200-.6 4z" fill="#d9a27c"/><path d="M14 16c.2-4 1-6 2.400-7.500-.8 3-1 5-.9 8zM34 16c-.2-4-1-6-2.400-7.500.8 3 1 5 .9 8z" fill="#cfd5e2"/><path d="M17.500 16.500q2.500-1.800 4.500 0M26 16.500q2-1.800 4.500 0" stroke="#6b5a50" stroke-width="1.500" fill="none" stroke-linecap="round"/><circle cx="20" cy="19.500" r="1.300" fill="#26201c"/><circle cx="28" cy="19.500" r="1.300" fill="#26201c"/><path d="M24 23.300c-3-1.200-6.500.6-8.500 2.900 3 1.100 6.400.8 8.500-.7 2.100 1.500 5.500 1.800 8.500.7-2-2.300-5.500-4.100-8.500-2.900z" fill="#c3c9d6"/>',
    // Nuri Dayi: kasket, gozluk, yelek
    p3: '<circle cx="24" cy="24" r="24" fill="#355c63"/><path d="M8 44c2-8 8-11 16-11s14 3 16 11a24 24 0 0 1-32 0z" fill="#6d5a45"/><path d="M20 33l4 6 4-6 2 1-6 12-6-12z" fill="#e6e1d4"/><rect x="19.500" y="26" width="9" height="9" rx="4" fill="#cf9672"/><ellipse cx="24" cy="21" rx="9.500" ry="10.500" fill="#e3ab84"/><path d="M12.500 16c0-7 5-10.500 11.500-10.500S35.500 9 35.500 16c3 .5 4 2 3 2.700-4-1.700-25-1.700-29 0-1-.7 0-2.200 3-2.700z" fill="#4b4238"/><path d="M12.500 16c7-1.400 16-1.400 23 0" stroke="#2f2923" stroke-width="1.200" fill="none"/><g fill="#eef5ff" stroke="#23272f" stroke-width="1.200"><circle cx="19.700" cy="21.500" r="3.400"/><circle cx="28.300" cy="21.500" r="3.400"/></g><path d="M23.100 21.500h1.800" stroke="#23272f" stroke-width="1.200"/><circle cx="19.900" cy="21.700" r="1.200" fill="#26201c"/><circle cx="28.100" cy="21.700" r="1.200" fill="#26201c"/><path d="M20.500 27.500q3.500 2 7 0" stroke="#8d5b41" stroke-width="1.400" fill="none" stroke-linecap="round"/>'
  };
  // Yuzler bir kez cizilir, masa her yenilendiginde ayni dugum kullanilir
  const made = {};
  function face(who) {
    if (made[who]) return made[who];
    let x;
    if (who === 'coliez' && root.ACMASCOT) { x = el('oy-yuz'); x.setAttribute('aria-hidden', 'true'); x.appendChild(root.ACMASCOT.make(34)); } else x = art('oy-yuz', '0 0 48 48', FACES[who] || FACES.you);
    if (who === 'you' && root.ACCHANPIC) { const p = root.ACCHANPIC(); if (p) { x = el('oy-yuz'); x.setAttribute('aria-hidden', 'true'); x.appendChild(p); return x; } }   // kanal degisebilir: saklanmaz
    return who === 'you' ? x : (made[who] = x);   // kisinin yuzu ayni ekranda birden cok yerde durur (cerceve rafi): her yere ayri dugum
  }
  // Puan pulu: 10 / 20 / 50
  function chip(n) {
    const x = el('oy-pul p' + (n >= 50 ? 50 : n >= 20 ? 20 : 10));
    x.appendChild(el('oy-pulic', String(n)));
    return x;
  }
  // Bahis yigini: en buyuk pullardan, en cok 5 tane gorunur
  function stack(total) {
    const x = el('oy-yigin'); let left = total;
    for (const n of [50, 20, 10]) while (left >= n && x.childNodes.length < 5) { x.appendChild(chip(n)); left -= n; }
    x.setAttribute('aria-hidden', 'true');
    return x;
  }
  // Dama tasi; 'W' / 'B' dama olmus tas (tac)
  function disc(c) { const x = el('dm-tas ' + c.toLowerCase()); if (c !== c.toLowerCase()) x.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 18h16l1.500-10-5 4L12 5l-4.500 7-5-4z" fill="currentColor"/></svg>'; return x; }
  // Zar: noktalar 3x3 izgarada
  const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  function die(n, used) {
    return art('oy-zar' + (used ? ' bitti' : ''), '0 0 40 40', PIPS[n].map((i) => `<circle cx="${10 + (i % 3) * 10}" cy="${10 + Math.floor(i / 3) * 10}" r="3.600"/>`).join(''));
  }
  const plainTea = () => art('oy-cay', '0 0 24 24', '<path d="M8 3h8c-.3 3-1.500 4.500-1.500 7s2.500 4 2.500 7.500c0 1-1 1.500-2 1.500H9c-1 0-2-.500-2-1.500C7 14 9.500 12.500 9.500 10S8.300 6 8 3z" fill="#dbe8ff" fill-opacity=".35" stroke="#dbe8ff" stroke-width="1.300"/><path d="M8.700 6h6.600c-.400 1.500-.800 2.500-.800 4 0 2.500 2.300 4 2.300 7.300 0 .500-.500.700-1 .700H8.200c-.500 0-1-.200-1-.700C7.200 14 9.500 12.500 9.500 10c0-1.500-.400-2.500-.800-4z" fill="#d9582b"/><ellipse cx="12" cy="21" rx="7" ry="1.600" fill="#dbe8ff"/>');
  const cup = () => art('oy-kupa', '0 0 24 24', '<path d="M7 3h10v5a5 5 0 0 1-10 0zM7 5H3.500c0 3 1.200 5 4 5.500M17 5h3.500c0 3-1.200 5-4 5.500M12 13v4M8 20.500h8M9.500 17h5l.5 3.500H9z" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linejoin="round" stroke-linecap="round"/>');
  // Oyun secme sahneleri: masadaki gercek kart, tas ve figurlerle kurulur (make: oyun-masa.js)
  function scene(game, make) {
    const x = el('oy-sahne sh-' + game); x.setAttribute('aria-hidden', 'true');
    if (game === 'pisti') x.append(make.card('??'), make.card('h11'), make.card('s11'));
    else if (game === 'b21') x.append(make.card('s1'), make.card('h13'), stack(80));
    else if (game === 'okey') { const r = el('oy-raf'); r.append(...['r5', 'r6', 'r7', 'k7', 'm7', 's7'].map(make.tile)); x.append(r); }
    else if (game === 'tavla') {
      const b = el('tv-sahne'); for (let i = 0; i < 6; i++) b.appendChild(el('tv-ucgen ' + (i % 2 ? 'koyu' : 'acik')));
      const p = (cls, n) => { const s = el('tv-pullar ' + cls); for (let i = 0; i < n; i++) s.appendChild(el('tv-pul')); return s; };
      x.append(b, p('ben', 3), die(6), die(6), p('o', 2));
    } else if (game === 'dama') {
      const b = el('oy-tahta'); for (let i = 0; i < 12; i++) b.appendChild(el(((i >> 2) + i) & 1 ? 'koyu' : 'acik'));
      x.append(b, disc('b'), disc('W'), disc('b'));
    } else { const b = el('oy-tahta'); for (let i = 0; i < 12; i++) b.appendChild(el(((i >> 2) + i) & 1 ? 'koyu' : 'acik')); x.append(b, make.piece('k'), make.piece('Q'), make.piece('N')); }
    return x;
  }
  const doner = () => art('oy-cay', '0 0 24 24', '<path d="M5 10q0-5 7-5t7 5z" fill="#8a4b2a"/><path d="M7 8.500q2-3 4-1t4-1 3 2" fill="none" stroke="#5fc36b" stroke-width="1.800" stroke-linecap="round"/><circle cx="9" cy="8" r="1.300" fill="#e5483c"/><circle cx="15.500" cy="8.300" r="1.300" fill="#e5483c"/><path d="M4 10h16l-2 9q-6 3-12 0z" fill="#f3d9a4"/><path d="M5 14.500h14l-1 4.500q-6 3-12 0z" fill="#f4f7fd"/>');
  const blank = () => art('oy-yuz', '0 0 48 48', FACES.you);   // resimsiz "sen" yuzu
  root.ACOCIZIM = { face, chip, stack, scene, die, tea: plainTea, plainTea, doner, cup, disc, art, blank };
})(typeof window !== 'undefined' ? window : globalThis);
