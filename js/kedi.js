// Chat Coliez'in kedisi Demlik: cizimi, halleri ve sevilmesi. Tuyu, tasmasi, sapkasi ve minderi cay dukkanindan (js/oyun-dukkan.js); stili css/kedi.css'te.
(function (root) {
  'use strict';
  // [tuy, acik (gogus, agiz), koyu (desen), desen]
  const TUY = {
    sarman: ['#f0a04b', '#ffe3bd', '#c9701f', 'cizgi'], tekir: ['#9a8b78', '#e9dfcf', '#54483a', 'cizgi'], duman: ['#8796b3', '#cfd8e8', '#66748f', ''], komur: ['#3b4256', '#59627b', '#262c3b', ''], pamuk: ['#f6f8fd', '#ffffff', '#cfd8e8', ''], kahve: ['#8a5a38', '#d9b48f', '#5e3a20', 'cizgi'],
    smokin: ['#2c3347', '#ffffff', '#1b2030', 'gomlek'], siyam: ['#f1dfc3', '#fff5e3', '#5b3f2d', 'maske'], alaca: ['#fff6ea', '#ffffff', '#e8903a', 'yama'], seftali: ['#ffb79a', '#fff0e6', '#ef8a68', 'cizgi'], lila: ['#c3aef0', '#f3ecff', '#9378d0', 'maske'], gokkusagi: ['#f4f0ff', '#ffffff', '#ff5a77', 'renkli'], sampiyon: ['#ffcf4d', '#fff3c4', '#b87908', 'cizgi'], kurgu: ['#5f8ff5', '#dfe9ff', '#1f3f8f', 'cizgi'], galaksi: ['#7a55e0', '#d3c2ff', '#8dffd6', 'yildiz'],
  };
  const DESEN = {
    '': '', cizgi: '<path d="M32 16.500v5.500M27.300 17.500l.9 4.200M36.700 17.500l-.9 4.200M17 30l3.800.6M47 30l-3.800.6M21 43.500l3.600.8M43 43.500l-3.600.8" fill="none" stroke="var(--k3)" stroke-width="2" stroke-linecap="round"/>',
    gomlek: '<path d="M32 20q-2.500 5-7 8.500 1 7.500 7 8 6-.5 7-8-4.500-3.500-7-8.500z" fill="var(--k2)"/>',
    maske: '<path d="M18 14l5.500 4.200-6 6zM46 14l-5.500 4.200 6 6z" fill="var(--k3)"/><ellipse cx="32" cy="29.500" rx="8.500" ry="7" fill="var(--k3)" opacity=".75"/>',
    yama: '<path d="M18 14l6 4.500q4.500-1.500 7-1 1 8-6 11-5 1.500-8.500-1Q15 19 18 14z" fill="var(--k3)"/><path d="M46 14q2 5 1.500 12-3 2-6-1t-1.500-6.500z" fill="#4a4050"/><path d="M38 40q5 0 5.500 7-4 1-6-2t.5-5z" fill="var(--k3)"/>',
    renkli: '<g fill="none" stroke-width="2.300" stroke-linecap="round"><path class="kd-isil" d="M24 19q8-3.500 16 0" stroke="#ff5a77"/><path class="kd-isil i2" d="M20.500 21.800q11.500-5 23 0" stroke="#ffb23e"/><path class="kd-isil i3" d="M20 42q2 .5 4 3M44 42q-2 .5-4 3" stroke="#3ec98a"/><path class="kd-isil" d="M19 46q2 .5 4.500 3M45 46q-2 .5-4.500 3" stroke="#3ea8ff"/><path class="kd-isil i2" d="M17.500 30.500l3 .8M46.500 30.500l-3 .8" stroke="#9a6bff"/></g>',
    yildiz: '<g class="kd-isil" fill="var(--k3)"><circle cx="24" cy="20.500" r="1"/><circle cx="41" cy="21.500" r=".8"/><circle cx="22" cy="43" r=".9"/><circle cx="42" cy="46" r="1.100"/><circle cx="20" cy="32" r=".7"/></g><g class="kd-isil i2" fill="#ffd23f"><circle cx="35" cy="18.500" r=".9"/><circle cx="44" cy="31" r=".8"/><circle cx="25" cy="48" r=".8"/></g>',
  };
  const bant = (c, kenar) => `<path d="M22 37.200q10 5.600 20 0" fill="none" stroke="${kenar}" stroke-width="4.200" stroke-linecap="round"/><path d="M22 37.200q10 5.600 20 0" fill="none" stroke="${c}" stroke-width="2.800" stroke-linecap="round"/>`;
  const TASMA = {
    yok: '', kirmizi: bant('#e5483c', '#8c2438') + '<circle cx="32" cy="42.500" r="2.300" fill="#ffcf4d" stroke="#a87508" stroke-width=".8"/>', mavi: bant('#5f8ff5', '#1f3f8f') + '<circle cx="32" cy="42.500" r="2.300" fill="#dfe9ff" stroke="#1f3f8f" stroke-width=".8"/>',
    can: bant('#5fae4e', '#2b6d2c') + '<path d="M28.500 45q.5-5 3.500-5t3.500 5z" fill="#ffcf4d" stroke="#a87508" stroke-width=".9" stroke-linejoin="round"/><circle cx="32" cy="46" r="1.100" fill="#a87508"/>',
    papyon: bant('#2b3142', '#10162a') + '<path d="M32 41.500l-6.500-3.500v7zM32 41.500l6.500-3.500v7z" fill="#e5483c" stroke="#8c2438" stroke-width=".9" stroke-linejoin="round"/><circle cx="32" cy="41.500" r="1.700" fill="#8c2438"/>',
    fular: '<path d="M21.500 36.500q10.500 5.500 21 0-1.500 5-10.500 11.500-9-6.500-10.500-11.500z" fill="#d9582b" stroke="#8f3414" stroke-width=".9" stroke-linejoin="round"/><g fill="#ffe3bd"><circle cx="28" cy="41" r=".9"/><circle cx="32" cy="43.500" r=".9"/><circle cx="36" cy="41" r=".9"/></g>',
    nazar: bant('#dfe9ff', '#5b7bb8') + '<circle cx="32" cy="43" r="3.200" fill="#1f5fd0"/><circle cx="32" cy="43" r="1.900" fill="#fff"/><circle cx="32" cy="43" r="1.100" fill="#4cc3ff"/><circle cx="32" cy="43" r=".5" fill="#0b1222"/>',
    inci: '<g fill="#fff" stroke="#b9c6de" stroke-width=".7"><circle cx="22.500" cy="37.500" r="1.900"/><circle cx="26" cy="39.300" r="1.900"/><circle cx="30" cy="40.300" r="1.900"/><circle cx="34" cy="40.300" r="1.900"/><circle cx="38" cy="39.300" r="1.900"/><circle cx="41.500" cy="37.500" r="1.900"/></g>',
    altin: '<path d="M22 37q10 6.500 20 0" fill="none" stroke="#a87508" stroke-width="4"/><path d="M22 37q10 6.500 20 0" fill="none" stroke="#ffcf4d" stroke-width="2.600" stroke-dasharray="2.200 1"/><path d="M29.500 41.500h5l1 2-3.500 4-3.500-4z" fill="#7fe3ff" stroke="#2a7fa8" stroke-width=".8" stroke-linejoin="round"/>',
    kalp: bant('#ff7fa8', '#a83f6d') + '<path d="M32 47.500c-5-3.500-5.500-5.500-4.700-7.300.9-1.900 3.700-1.900 4.700.4 1-2.300 3.800-2.300 4.700-.4.8 1.800.3 3.800-4.700 7.300z" fill="#ff3d64" stroke="#8c1436" stroke-width=".8"/>',
    kar: bant('#8be4ff', '#1c5878') + '<circle cx="32" cy="43.500" r="4" fill="#1c5878"/><path d="M32 40.300v6.400M29.200 41.900l5.600 3.200M34.800 41.900l-5.600 3.200" stroke="#fff" stroke-width="1.200" stroke-linecap="round"/>',
    mikrofon: bant('#2b3142', '#0b1222') + '<path d="M30.700 44h2.600l-.6 6h-1.400z" fill="#5b6480"/><circle cx="32" cy="42.500" r="3" fill="#cfd9ea" stroke="#5b6480" stroke-width=".8"/><path d="M29.500 42.500h5M32 40v5" stroke="#8f9bb5" stroke-width=".6"/>',
    madalya: '<path d="M25 38l6 6M39 38l-6 6" stroke="#c8323f" stroke-width="2.800"/><circle cx="32" cy="45.500" r="3.600" fill="#ffcf4d" stroke="#a87508" stroke-width="1"/><path d="M31 44.200l1.300-.9v4.200" fill="none" stroke="#a87508" stroke-width="1"/>',
    klaket: bant('#2c3a63', '#10162a') + '<path d="M27.500 42.500h9v5.500h-9z" fill="#1b2136" stroke="#dfe9ff" stroke-width=".8"/><path d="M27.500 42.500l8.600-2.300.4 1.700-8.600 2z" fill="#f4f7fd"/>',
    kuyruklu: bant('#6dffc4', '#3a2380') + '<path d="M32 40l1.300 2.700 3 .4-2.200 2 .6 3-2.700-1.500-2.700 1.500.6-3-2.200-2 3-.4z" fill="#ffd23f" stroke="#a86fff" stroke-width=".7"/>',
  };
  // [ust, kenar, desen rengi, desen]
  const MINDER = {
    mavi: ['#4a78d6', '#27488f', '#7fa4e8', ''], kirmizi: ['#c94a4a', '#7f2430', '#ef8f8f', ''], cimen: ['#5fae4e', '#2f6d2c', '#a5dc8c', 'ot'], kareli: ['#f4f7fd', '#a8b6d0', '#e5483c', 'kare'], bulut: ['#eaf3ff', '#a9c1e6', '#ffffff', 'bulut'], kilim: ['#a8323f', '#5e1524', '#ffcf4d', 'zikzak'],
    hasir: ['#e0b765', '#96692a', '#b98a3c', 'orgu'], simit: ['#d99548', '#8f5520', '#fff0cf', 'susam'], kadife: ['#7a3fa8', '#43206a', '#ffcf4d', 'puskul'], karpuz: ['#ff6b7d', '#2f9a4a', '#1b2a1c', 'susam'], donut: ['#ff9cc8', '#b8743a', '#ffe14d', 'susam'], gece: ['#2f4aa8', '#16245e', '#ffe89a', 'yildiz'], taht: ['#c8323f', '#a87508', '#ffcf4d', 'puskul'], makara: ['#2c3a63', '#10162a', '#dfe9ff', 'kare'], bulutsu: ['#6a45d0', '#3a2380', '#8dffd6', 'susam'],
  };
  const UST = {
    '': '<path d="M13 52.500q19-4 38 0" fill="none" stroke="var(--m3)" stroke-width="1.300" stroke-linecap="round"/>', ot: '<path d="M10 53l1-4 1.500 3.500 1.500-4 1 4M49 52.500l1-4 1.500 4 1.500-3.500 1 4M17 57l1-3 1 3M44 57l1-3 1 3" fill="none" stroke="var(--m3)" stroke-width="1.300" stroke-linejoin="round"/>',
    kare: '<path d="M10 56.500h5v3h-5zM20 57.500h5v3h-5zM30 58h5v3h-5zM40 57.500h5v3h-5zM50 56.500h4v3h-4z" fill="var(--m3)"/>', bulut: '<g fill="var(--m3)"><circle cx="12" cy="55" r="4.500"/><circle cx="20" cy="58" r="4.500"/><circle cx="32" cy="58.500" r="4.500"/><circle cx="44" cy="58" r="4.500"/><circle cx="52" cy="55" r="4.500"/></g>',
    zikzak: '<path d="M8 57l4-2.500 4 4 4-3 4 4 4-3 4 3 4-3 4 3 4-4 4 3 4-4 4 2.500" fill="none" stroke="var(--m3)" stroke-width="1.500" stroke-linejoin="round"/>', orgu: '<path d="M9 55.500q23 7 46 0M12 58.500q20 5 40 0M16 54l2 6M24 55.500l1 5.500M32 56v6M40 55.500l-1 5.500M48 54l-2 6" fill="none" stroke="var(--m3)" stroke-width="1.100"/>',
    yildiz: '<g class="kd-isil" fill="var(--m3)"><path d="M13 54l.8 1.800 1.900.2-1.400 1.300.4 1.900-1.700-1-1.700 1 .4-1.900-1.400-1.300 1.900-.2zM32 57l.8 1.800 1.900.2-1.400 1.300.4 1.900-1.700-1-1.700 1 .4-1.900-1.400-1.300 1.900-.2zM51 54l.8 1.800 1.900.2-1.400 1.300.4 1.900-1.700-1-1.700 1 .4-1.900-1.400-1.300 1.900-.2z"/></g><g class="kd-isil i2" fill="#fff"><circle cx="22.500" cy="58" r="1"/><circle cx="41.500" cy="58" r="1"/></g>',
    susam: '<g class="kd-isil" fill="var(--m3)"><circle cx="11" cy="55" r="1"/><circle cx="17" cy="58" r="1"/><circle cx="24" cy="58" r="1"/><circle cx="32" cy="60" r="1"/><circle cx="39" cy="58.500" r="1"/><circle cx="46" cy="58.500" r="1"/><circle cx="52" cy="55.500" r="1"/></g>', puskul: '<path d="M8 57q24 7 48 0" fill="none" stroke="var(--m3)" stroke-width="1.600"/><path d="M6.500 55v5M57.500 55v5" stroke="var(--m3)" stroke-width="2.600" stroke-linecap="round"/>',
  };
  const own = (o, k, first) => (Object.prototype.hasOwnProperty.call(o, k) ? o[k] : o[first]);
  // look: {tuy, tasma, minder, sapka (hazir cizim)}; hepsi sabit cizim, disaridan metin girmez
  function art(look) {
    const f = own(TUY, look.tuy, 'sarman'), m = own(MINDER, look.minder, 'mavi');
    return `<g style="--k1:${f[0]};--k2:${f[1]};--k3:${f[2]};--m3:${m[2]}">`
      + `<path d="M5 54q0-5 27-5t27 5v2q0 6-27 6T5 56z" fill="${m[1]}"/><ellipse cx="32" cy="54" rx="26.500" ry="4.800" fill="${m[0]}"/>${UST[m[3]]}`
      + '<path class="kd-kuyruk" d="M43 51q13 1 11-9-1-5 2.500-8" fill="none" stroke="var(--k1)" stroke-width="4.600" stroke-linecap="round"/>'
      + '<g class="kd-govde"><path d="M18.500 53q-1-20 13.500-20t13.500 20q-13.500 4-27 0z" fill="var(--k1)"/><path d="M26 52.500q-1.500-14 6-14t6 14q-6 1.500-12 0z" fill="var(--k2)"/><ellipse cx="27" cy="53" rx="4.300" ry="2.500" fill="var(--k2)"/><ellipse cx="37" cy="53" rx="4.300" ry="2.500" fill="var(--k2)"/></g>'
      + '<g class="kd-kafa"><path d="M18 11.500q-.5-1.500 1-.8l6.500 5.300q6.500-1.800 13 0l6.500-5.300q1.500-.7 1 .8 2.500 6 2 13.500Q47.500 38 32 38T16 25q-.5-7.500 2-13.500z" fill="var(--k1)"/><path d="M19.300 14.500l4 3.300-4.300 3.700zM44.700 14.500l-4 3.300 4.300 3.700z" fill="#ff9db0"/>'
      + `${DESEN[f[3]]}<ellipse cx="32" cy="31.500" rx="5.800" ry="4" fill="var(--k2)"/>`
      + '<g class="kd-goz"><ellipse cx="25" cy="26.500" rx="3.300" ry="3.900" fill="#c9f27a"/><ellipse cx="39" cy="26.500" rx="3.300" ry="3.900" fill="#c9f27a"/><ellipse cx="25" cy="26.500" rx="1.500" ry="3.200" fill="#14213f"/><ellipse cx="39" cy="26.500" rx="1.500" ry="3.200" fill="#14213f"/><circle cx="26" cy="25" r=".9" fill="#fff"/><circle cx="40" cy="25" r=".9" fill="#fff"/></g>'
      + '<path class="kd-kapali" d="M22 26.500q3 3 6 0M36 26.500q3 3 6 0" fill="none" stroke="#14213f" stroke-width="3.400" stroke-linecap="round"/><path class="kd-kapali" d="M22 26.500q3 3 6 0M36 26.500q3 3 6 0" fill="none" stroke="#fff" stroke-width="1.500" stroke-linecap="round"/>'
      + '<path d="M30.500 29.500h3l-1.500 1.700z" fill="#ff7d96" stroke="#ff7d96" stroke-width=".8" stroke-linejoin="round"/><path d="M32 31.200q-.3 2-2.600 1.800M32 31.200q.3 2 2.600 1.800" fill="none" stroke="#14213f" stroke-width="1" stroke-linecap="round"/><path d="M23.500 31l-7-.8M23.500 33l-6.500 1.300M40.500 31l7-.8M40.500 33l6.500 1.300" stroke="#dfe9ff" stroke-width=".7" stroke-linecap="round" opacity=".8"/>'
      + `</g><g class="kd-tasma">${own(TASMA, look.tasma, 'yok')}</g><g class="kd-kafa"><g transform="translate(14.400 5.800) scale(.55)">${look.sapka || ''}</g></g>`
      + '<g class="kd-uyku" fill="none" stroke="#dfe9ff" stroke-width="1.500" stroke-linecap="round" stroke-linejoin="round"><path class="mk-z" d="M49 14h4l-4 5h4"/><path class="mk-z b2" d="M54 7h3l-3 4h3"/></g><path class="kd-kalp" d="M52 20c-5-3.500-6-6-5-8 1-1.800 4-1.800 5 .5 1-2.300 4-2.300 5-.5 1 2 0 4.500-5 8z" fill="#ff5a77"/></g>';
  }
  const SAY = {
    sev: ['Mırrr... mırrr...', 'Miyav!', 'Mırr? Biraz daha kaşı.', 'Miyav miyav! Kafamı da sev.', 'Mrrp! Mama mı geldi?'],
    uyandi: ['Mrrp? Uyuyordum.', 'Miyav... Beş dakika daha.'],
    ye: ['Ham ham ham! Mırrr...', 'Miyav! Tabağı da yaladım.', 'Mırrr... Bir tane daha olur mu?'],
  };
  const LOOK = { tuy: 'sarman', tasma: 'yok', minder: 'mavi', sapka: '' };
  const api = { TUY, TASMA, MINDER, SAY, art };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  const doc = root.document;
  if (!doc || !doc.getElementById) return;
  root.ACKEDI = api;
  const NS = 'http://www.w3.org/2000/svg', HAPPY_MS = 2600, NAP_MIN = 25000, NAP_MORE = 40000;
  let look = LOOK, key = JSON.stringify(LOOK), called = '';
  api.name = () => called || 'Demlik';
  const all = () => Array.from(doc.querySelectorAll('svg.kedi.canli'));
  function draw(px, own) {
    const s = doc.createElementNS(NS, 'svg');
    s.setAttribute('width', px); s.setAttribute('height', px); s.setAttribute('viewBox', '0 0 64 64'); s.setAttribute('class', 'kedi'); s.setAttribute('aria-hidden', 'true');
    s.innerHTML = art(Object.assign({}, look, own));   // yalnizca yukaridaki sabit cizimler
    return s;
  }
  function joy(s) { s.classList.remove('uyur', 'mutlu'); s.getBoundingClientRect(); s.classList.add('mutlu'); clearTimeout(s.joy); s.joy = setTimeout(() => s.classList.remove('mutlu'), HAPPY_MS); }
  const says = (s, kind) => { const M = root.ACMASCOT; if (M) M.say(s, M.pick(SAY[kind])); };
  function pet(s) { const slept = s.classList.contains('uyur') || doc.body.classList.contains('uykuda'); joy(s); says(s, slept ? 'uyandi' : 'sev'); }
  // Canli kedi: dokununca mirlar, arada kendi kendine kestirir
  api.make = (px) => {
    const s = draw(px);
    s.classList.add('canli'); s.removeAttribute('aria-hidden'); s.setAttribute('role', 'button'); s.setAttribute('tabindex', '0'); s.setAttribute('aria-label', api.name());
    s.addEventListener('click', (e) => { e.stopPropagation(); pet(s); });
    s.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); pet(s); } });
    return s;
  };
  api.sample = (own) => draw(74, own);
  // Mama yer: ekranda gorunen kediler sevinir, biri konusur
  api.eat = () => { const l = all().filter((s) => s.getBoundingClientRect().width); l.forEach(joy); if (l.length) says(l[l.length - 1], 'ye'); };
  api.dress = (next, name) => {
    if ((name || '') !== called) { called = name || ''; all().forEach((s) => s.setAttribute('aria-label', api.name())); doc.querySelectorAll('.kedi-ad').forEach((x) => { x.textContent = api.name(); }); }
    const k = JSON.stringify(next); if (k === key) return;
    key = k; look = next; all().forEach((s) => { s.innerHTML = art(look); });
    const f = own(TUY, look.tuy, 'sarman'); ['--kedi1', '--kedi2'].forEach((n, i) => doc.documentElement.style.setProperty(n, f[i]));   // klavyeye oturan kedi de ayni renk (js/mascotevents.js)
  };
  (function nap() { setTimeout(() => { if (!doc.hidden) all().forEach((s) => { if (!s.classList.contains('mutlu')) s.classList.toggle('uyur'); }); nap(); }, NAP_MIN + Math.random() * NAP_MORE); })();
  [['mmaskot', 64], ['bmaskot', 64], ['kisi', 52], ['ch2_card', 58]].forEach(([id, px]) => { const x = doc.getElementById(id); if (x) x.appendChild(api.make(px)); });
  // Sayfalarin sonunda minderinde oturur, altinda adi yazar
  ['more', 'shorts', 'pub', 'set'].forEach((id) => {
    const p = doc.querySelector(`.tabpane[data-pane=${id}]`); if (!p) return;
    const x = doc.createElement('div'), n = doc.createElement('small');
    x.className = 'kedi-yeri'; n.className = 'kedi-ad'; n.textContent = api.name(); x.append(api.make(72), n); p.appendChild(x);
  });
})(typeof window !== 'undefined' ? window : globalThis);
