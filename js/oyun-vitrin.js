// Cay dukkaninin ekrani ve alinan gorunuslerin giydirilmesi. Mantik oyun-dukkan.js'te, renkler css/oyun-dukkan.css'te.
(function (root) {
  'use strict';
  const S = root.ACODUKKAN, D = root.ACOCIZIM;
  if (!S || !D || !root.document) return;
  const doc = root.document;
  // 64'luk figurun ustune cizilir; hepsi sabit cizim, disaridan metin girmez
  const GIYIM = {
    sapka: {
      kasket: '<path d="M15 18C14 8 22 3 33 3s18 6 17 14z" fill="#75624d"/><path d="M33 3c2 4 3 9 3 14M22 6c-3 4-4 8-4 11" fill="none" stroke="#5a4a39" stroke-width="1.200"/><path d="M11 20q8-7 27-4.500 1 3-3 4-12-1.500-22 2.500-2-.500-2-2z" fill="#4a3c2e"/>',
      bere: '<path d="M13 15C12 7 21 3 32 3s22 3 20 9c-1 4-9 5-19 5s-19 2-20-2z" fill="#b3384c"/><path d="M32 3.500V1" stroke="#b3384c" stroke-width="2.200" stroke-linecap="round"/><path d="M17 16.500q14-4 30-1" fill="none" stroke="#7d2233" stroke-width="2.600" stroke-linecap="round"/>',
      asci: '<path d="M19 12c-6-1-6-9 1-9 2-3 8-3 11-1 3-2 9-2 11 1 8 0 8 8 2 9v6H19z" fill="#f8faff"/><path d="M19 13.500h25V18H19z" fill="#d5deef"/><path d="M26 6v5M32 5v6M38 6v5" stroke="#c4cfe4" stroke-width="1.200" stroke-linecap="round"/>',
      fotr: '<path d="M20 16C20 6 23 3 27 4q5 2 10 0c4-1 7 2 7 12z" fill="#3b4256"/><path d="M20 12.500h24V16H20z" fill="#d9582b"/><path d="M8 17q24-5 48 0-2 4-24 4T8 17z" fill="#2b3142"/>',
      tac: '<path d="M17 18L14 5l9 6 9-9 9 9 9-6-3 13z" fill="#ffcf4d" stroke="#c8901a" stroke-width="1.200" stroke-linejoin="round"/><circle cx="32" cy="13" r="2" fill="#e5483c"/><circle cx="23" cy="14.500" r="1.400" fill="#4c8bf5"/><circle cx="41" cy="14.500" r="1.400" fill="#4c8bf5"/>',
    },
    gozluk: {
      yuvarlak: '<g fill="#dfe9ff" fill-opacity=".16" stroke="#14213f" stroke-width="1.800"><circle cx="25" cy="33" r="6.500"/><circle cx="39" cy="33" r="6.500"/><path d="M31.500 32q.5-1 1 0M18.500 32l-3-1M45.500 32l3-1" fill="none"/></g>',
      kemik: '<g fill="#dfe9ff" fill-opacity=".14" stroke="#14213f" stroke-width="2.800" stroke-linejoin="round"><rect x="18" y="26.500" width="13" height="12.500" rx="3"/><rect x="33" y="26.500" width="13" height="12.500" rx="3"/><path d="M31 31h2M18 30h-3M46 30h3"/></g>',
      uc: '<path d="M16 27h32v10q0 3-3 3h-6q-3 0-4.500-3-1.200-2-2.500-2t-2.500 2Q28 40 25 40h-6q-3 0-3-3z" fill="#f4f7fd"/><rect x="18.500" y="29.500" width="11" height="8" rx="1.500" fill="#e5483c" fill-opacity=".85"/><rect x="34.500" y="29.500" width="11" height="8" rx="1.500" fill="#29b6d8" fill-opacity=".85"/>',
      gunes: '<path d="M15 28h34" stroke="#0b1222" stroke-width="2.600" stroke-linecap="round"/><path d="M18 28h13v5q-.5 7-6.500 7T18 33zM33 28h13v5q-.5 7-6.500 7T33 33z" fill="#0b1222"/><path d="M20.500 35l4.500-5M35.500 35l4.500-5" stroke="#7fa4e8" stroke-width="1.600" stroke-linecap="round"/>',
      monokl: '<circle cx="39" cy="33" r="7" fill="#dfe9ff" fill-opacity=".18" stroke="#ffcf4d" stroke-width="2"/><path d="M45.500 36q3 7 0 14" fill="none" stroke="#ffcf4d" stroke-width="1.200" stroke-dasharray="1.500 1.200"/>',
    },
    kiyafet: {
      papyon: '<path d="M32 51.500l-8-4v8zM32 51.500l8-4v8z" fill="#e5483c" stroke="#a02c23" stroke-width="1" stroke-linejoin="round"/><circle cx="32" cy="51.500" r="2" fill="#a02c23"/>',
      atki: '<path d="M16.500 45q15.500 8.500 31 0l1 4.500q-16.500 9-33 0z" fill="#d9582b"/><path d="M39 51l6-1.500 2 11.500-6 1z" fill="#c04a20"/><path d="M42 58l5-1M22 48.500l-1.200 4M29 50.500l-.5 4M36 50.500l.500 4" stroke="#ffd9a8" stroke-width="1.600" stroke-linecap="round"/>',
      onluk: '<path d="M21 47.500h22q1 4.500-3 6.500-8 3-16 0-4-2-3-6.500z" fill="#f4f7fd"/><path d="M21 47.500L15 42M43 47.500l6-5.500" stroke="#f4f7fd" stroke-width="1.800" stroke-linecap="round"/><path d="M27.500 50.500h9v2.500q-4.500 1.500-9 0z" fill="#c9d6ee"/>',
      kravat: '<path d="M29.500 48.500h5l-1 3h-3z" fill="#8c2438"/><path d="M30.500 51.500h3l2 8-3.500 3-3.500-3z" fill="#b3384c"/><path d="M30.200 55l3.800-2M30 58.500l5-2.700" stroke="#f0b8c2" stroke-width="1"/>',
      yelek: '<path d="M14.200 42q2 10.500 14.800 12.800L32 52l3 2.800Q47.800 52.500 49.800 42q-5 5.500-10.800 6.500l-7 3-7-3q-5.800-1-10.800-6.500z" fill="#4a3c2e"/><path d="M25 48.500l7 3 7-3" fill="none" stroke="#c8a467" stroke-width="1.200"/><circle cx="32" cy="53.600" r=".9" fill="#ffcf4d"/>',
    },
  };
  // Cay bardaklari 24'luk: para simgesi ve Chat Coliez'in elindeki
  const TEA = '#d9582b', RIM = '#dbe8ff';
  const KAP = {
    ince: `<path d="M8 3h8c-.3 3-1.500 4.500-1.500 7s2.500 4 2.500 7.500c0 1-1 1.500-2 1.500H9c-1 0-2-.5-2-1.500C7 14 9.500 12.500 9.500 10S8.300 6 8 3z" fill="${TEA}" stroke="${RIM}" stroke-width="1.300"/><ellipse cx="12" cy="21" rx="7" ry="1.600" fill="${RIM}"/>`,
    yaldiz: `<path d="M8 3h8c-.3 3-1.500 4.500-1.500 7s2.500 4 2.500 7.500c0 1-1 1.500-2 1.500H9c-1 0-2-.5-2-1.500C7 14 9.500 12.500 9.500 10S8.300 6 8 3z" fill="${TEA}" stroke="#ffcf4d" stroke-width="1.300"/><path d="M7.800 3.200h8.400M9.500 10h5" stroke="#ffcf4d" stroke-width="2" stroke-linecap="round"/><ellipse cx="12" cy="21" rx="7" ry="1.600" fill="#ffcf4d"/>`,
    kupa: '<path d="M17 8.500h1.500a3.200 3.200 0 0 1 0 6.500H17" fill="none" stroke="#5f8ff5" stroke-width="2"/><path d="M5 5h12v12q0 3-3 3H8q-3 0-3-3z" fill="#5f8ff5"/><path d="M5 5h12v2.200H5z" fill="#d9582b"/><path d="M9.500 10.500l4 2.500-4 2.500z" fill="#fff"/>',
    fincan: '<path d="M17 9h1.600a2.600 2.600 0 0 1 0 5.200H16" fill="none" stroke="#fff" stroke-width="1.600"/><path d="M5 7h12.500c0 6-2 10-6.250 10S5 13 5 7z" fill="#fff"/><path d="M5.200 8.500h12" stroke="#d9582b" stroke-width="1.800"/><path d="M8 12.500q1.500-1.500 3 0t3 0" fill="none" stroke="#3b6fc4" stroke-width="1.200"/><ellipse cx="11.500" cy="19.500" rx="8.500" ry="1.800" fill="#dbe8ff"/>',
    termos: '<rect x="8.500" y="1.500" width="7" height="4.500" rx="1.200" fill="#cfd9ea"/><rect x="7" y="6" width="10" height="16.500" rx="2.500" fill="#1f8a66"/><path d="M7 10h10M7 18.500h10" stroke="#0f5a42" stroke-width="1.500"/><path d="M9.300 11.500v5.500" stroke="#7fe0bd" stroke-width="1.400" stroke-linecap="round"/>',
    demlik: '<path d="M18 11.500h1.500q2.500 0 2.500 2.700T19 17" fill="none" stroke="#cfd9ea" stroke-width="1.800"/><path d="M6 13L2 9.500" stroke="#cfd9ea" stroke-width="2.600" stroke-linecap="round"/><path d="M6 11h12l1.500 9.500q-7.500 2-15 0z" fill="#cfd9ea"/><path d="M7.500 4.500h9L18 11H6z" fill="#eef3ff"/><circle cx="12" cy="3" r="1.500" fill="#d9582b"/><path d="M8 14v5" stroke="#fff" stroke-width="1.400" stroke-linecap="round"/>',
  };
  const el = (tag, cls, text) => { const x = doc.createElement(tag); if (cls) x.className = cls; if (text !== undefined) x.textContent = text; return x; };
  const skin = (slot, id) => `sk-${slot}-${id}`;
  const glass = (id) => (id === 'ince' ? D.plainTea() : D.art('oy-cay', '0 0 24 24', KAP[id]));

  // Chat Coliez'i giydirir: sayfadaki butun figurler ve simgeleri ayni anda degisir
  function dress(w) {
    for (const slot of Object.keys(GIYIM)) {
      const art = GIYIM[slot][S.worn(w, slot)] || '';
      doc.querySelectorAll('.g-' + slot).forEach((g) => { if (g.dataset.giy !== S.worn(w, slot)) { g.innerHTML = art; g.dataset.giy = S.worn(w, slot); } });   // yalnizca yukaridaki sabit cizimler
    }
    const kap = S.worn(w, 'bardak');
    D.tea = () => glass(kap);
    if (root.ACMASCOT && root.ACMASCOT.mug) root.ACMASCOT.mug(`<g transform="translate(36 38) scale(.88)">${KAP[kap]}</g>`);
  }
  // Masanin gorunusu: kutuya raf basina bir sinif
  function skins(box, w) {
    Array.from(box.classList).filter((c) => /^sk-/.test(c)).forEach((c) => box.classList.remove(c));
    ['masa', 'kart', 'tas', 'zar', 'cerceve'].forEach((slot) => box.classList.add(skin(slot, S.worn(w, slot))));
  }
  const title = (w, en) => { const id = S.worn(w, 'unvan'); return id === 'yok' ? '' : S.item('unvan', id).name[en ? 1 : 0]; };

  function doll(slot, id) {   // yalnizca bu urunu giymis kucuk figur
    const s = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 64 64'); s.setAttribute('class', 'dk-figur'); s.setAttribute('aria-hidden', 'true');
    Array.from(doc.getElementById('maskot').childNodes).forEach((n) => s.appendChild(n.cloneNode(true)));
    s.querySelectorAll('.mk-gy').forEach((g) => { g.innerHTML = g.classList.contains('g-' + slot) ? GIYIM[slot][id] || '' : ''; });
    return s;
  }
  function sample(slot, id, c) {
    const x = el('span', `dk-ornek dk-${slot} ${skin(slot, id)}`); x.setAttribute('aria-hidden', 'true');
    if (slot === 'kart') x.append(c.make.card('??'), c.make.card('??'));
    else if (slot === 'masa') x.append(el('i', 'dk-cuha'));
    else if (slot === 'tas') x.append(D.disc('b'), c.make.tile('r7'), D.disc('w'));
    else if (slot === 'zar') x.append(D.die(6), D.die(5));
    else if (slot === 'bardak') x.append(glass(id));
    else if (slot === 'unvan') x.append(el('b', id === 'yok' ? 'yok' : '', id === 'yok' ? c.t('you') : S.item(slot, id).name[c.en ? 1 : 0]));
    else if (slot === 'cerceve') { const a = el('span', 'oy-ben'); a.append(D.blank()); const r = el('span', 'oy-rozet var'); r.append(D.cup()); x.append(a, r); }
    else x.append(doll(slot, id));
    return x;
  }
  // c: {purse, page, wish (alinmak uzere dokunulan), want(urun), go(bolum), set(yeni cuzdan, olay), t, en, num, btn, row, make}
  function draw(c) {
    const w = c.purse, n = S.count(w), out = c.row('oy-basarim dk');
    out.append(el('p', 'oy-caynot', c.t('shopNote')));
    out.append(c.row('dk-bolum', ...Object.keys(S.BOLUM).map((b) => { const x = c.btn(b === c.page ? 'on' : '', c.t('shop_' + b), () => c.go(b), 'b' + b); x.setAttribute('aria-pressed', b === c.page); return x; })));
    if (c.page === 'coliez') out.append(c.row('dk-ikram', ...Object.keys(S.IKRAM).map((k) => {
      const x = c.btn('', undefined, () => { const y = S.treat(c.purse, k); c.set(y, y ? 'ikram_' + k : 'yetmez'); }, 'ikram' + k);
      x.append(k === 'cay' ? glass(S.worn(w, 'bardak')) : D.doner(), c.row('', el('b', '', c.t('treat_' + k)), el('small', '', `${c.num(w.ikram[k] || 0)} ${c.t('treated')}`)), price(S.IKRAM[k], w.tea < S.IKRAM[k]));
      return x;
    })));
    for (const slot of S.BOLUM[c.page]) {
      const on = S.worn(w, slot);
      out.append(c.row('oy-bbas', el('h3', '', c.t('raf_' + slot))));
      out.append(c.row('dk-raf', ...S.list(slot).map((x) => {
        const have = S.owns(w, slot, x.id), here = on === x.id, name = x.name[c.en ? 1 : 0];
        const key = slot + '_' + x.id, asks = c.wish === key;
        const b = c.btn('dk-urun' + (asks ? ' soruyor' : '') + (here ? ' on' : have ? ' var' : ''), undefined, () => {
          if (here) return;
          if (!have && !asks && w.tea >= x.price) return c.want(key);   // ilk dokunus sorar, ikincisi alir
          const y = have ? S.use(c.purse, slot, x.id) : S.buy(c.purse, slot, x.id);
          c.set(y, !y ? 'yetmez' : have ? '' : c.page === 'coliez' ? 'giydi' : 'aldin');
        }, key);
        const foot = here || have ? el('span', 'dk-durum', c.t(here ? 'inUse' : 'useIt')) : asks ? el('span', 'dk-durum', c.t('buyIt')) : price(x.price, w.tea < x.price);
        b.append(sample(slot, x.id, c), el('b', '', name), foot);
        b.setAttribute('aria-label', `${name}, ${here || have ? c.t(here ? 'inUse' : 'useIt') : `${c.num(x.price)} ${c.t('tea')}${asks ? ', ' + c.t('buyIt') : ''}`}`);
        if (here) b.setAttribute('aria-pressed', 'true');
        return b;
      })));
    }
    out.append(el('p', 'dk-toplam', `${c.t('collection')}: ${n.n} / ${n.all}`));
    return out;
    function price(v, dear) { const p = el('span', 'dk-fiyat' + (dear ? ' pahali' : '')); p.append(glass(S.worn(w, 'bardak')), el('span', '', c.num(v))); return p; }
  }
  root.ACOVITRIN = { draw, dress, skins, title };
})(typeof window !== 'undefined' ? window : globalThis);
