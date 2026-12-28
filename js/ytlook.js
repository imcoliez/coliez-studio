// Kapagi YouTube'da gosterme: secili kapak, ana sayfadaki gibi oteki videolarin arasinda (bilgisayar / telefon, karanlik / aydinlik).
// Internet gerekmez: komsular bagli kanalin kayitli kapaklari, kalani bos kutudur.
(function () {
  'use strict';
  const PLACE = 1, COUNT = { pc: 9, phone: 5 };      // bizim kapak ikinci sirada
  // Kartlarin sirasi: [{mine}|{video}|{}]
  function cards(videos, n) {
    const rest = videos.slice(0, n - 1), out = [];
    for (let i = 0; i < n; i++) out.push(i === PLACE ? { mine: true } : { video: rest.shift() || null });
    return out;
  }
  const short = (n, en) => { const k = n >= 1e6 ? [n / 1e6, en ? 'M' : ' Mn'] : n >= 1e3 ? [n / 1e3, en ? 'K' : ' B'] : [n, '']; const s = k[0] < 10 && k[1] ? String(Math.floor(k[0] * 10) / 10) : String(Math.floor(k[0])); return (en ? s : s.replace('.', ',')) + k[1]; };
  if (typeof module !== 'undefined' && module.exports) module.exports = { cards, short, PLACE };
  if (typeof document === 'undefined') return;
  const A = window.ACF, st = window.ACSTUDIO, box = document.getElementById('ytbox');
  if (!A || !st || !box) return;
  const { $, T } = A, fs = require('fs'), path = require('path');
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  let view = 'pc', light = false, title = '', of = '';
  function neighbours() {
    const c = st.channelInfo();
    try {
      const d = JSON.parse(fs.readFileSync(path.join(st.channelDir, 'istatistik.json'), 'utf8')), top = (d.resim && d.resim.top) || {}, all = d.uzun || [];
      if (!c || (d.id && c.id && d.id !== c.id)) return [];
      return all.filter((v) => top[v.id]).map((v) => ({ title: v.baslik, views: v.izlenme, sec: v.sure, pic: path.isAbsolute(top[v.id]) ? top[v.id] : path.join(st.channelDir, top[v.id]) })).filter((v) => fs.existsSync(v.pic));
    } catch (e) { return []; }
  }
  const clock = (s) => { const m = Math.floor(s / 60), h = Math.floor(m / 60), p = (n) => String(n).padStart(2, '0'); return h ? `${h}:${p(m % 60)}:${p(s % 60)}` : `${m}:${p(s % 60)}`; };
  function card(c, src, me) {
    const v = c.mine ? { title: title || T('Videonun başlığı'), pic: src, sec: 1303 } : c.video, x = el('div', v ? '' : 'ytbos'), pic = el('div', 'ytpic'), info = el('div', 'ytinfo'), face = me && me.resim && v ? el('img', 'yz') : el('div', 'yz'), t = el('div');
    if (v) {
      const im = el('img'); im.alt = ''; im.src = c.mine ? v.pic : A.fileUrlOf(v.pic); pic.appendChild(im);
      if (v.sec) pic.appendChild(el('span', '', clock(v.sec)));
      if (face.tagName === 'IMG') { face.alt = ''; face.src = A.fileUrlOf(me.resim); }
    }
    const small = c.mine ? T('şimdi yüklendi') : v && v.views != null ? `${short(v.views, window.ACI18N && window.ACI18N.lang === 'en')} ${T('izlenme')}` : '';
    t.append(el('b', '', v ? v.title : ''), el('small', '', v ? [me && me.ad, small].filter(Boolean).join(' · ') : ''));
    info.append(face, t); x.append(pic, info);
    return x;
  }
  function draw() {
    const now = window.ACTHUMB && window.ACTHUMB.current();
    if (!now) return close();
    if (of !== now.video) { of = now.video; title = ''; }
    const src = now.cv.toDataURL('image/jpeg', 0.92), me = st.channelInfo(), w = el('div', 'ytbox' + (light ? ' light' : '') + (view === 'phone' ? ' phone' : '')), bar = el('div', 'ytbar'), page = el('div', 'ytpage');
    w.setAttribute('role', 'dialog'); w.setAttribute('aria-label', T("YouTube'da nasıl durur?"));
    const b = (text, on, fn) => { const x = el('button', on ? 'on' : 'sec', T(text)); x.onclick = fn; bar.appendChild(x); return x; };
    const name = el('input'); name.type = 'text'; name.maxLength = 100; name.placeholder = T('Başlığı yaz, nasıl durduğunu gör'); name.value = title; name.style.flex = '1'; name.style.minWidth = '0';
    bar.appendChild(name);
    b(view === 'pc' ? 'Telefon' : 'Bilgisayar', false, () => { view = view === 'pc' ? 'phone' : 'pc'; draw(); });
    b(light ? 'Karanlık' : 'Aydınlık', false, () => { light = !light; draw(); });
    const x = b('Kapat', false, close);
    let mine = null;
    cards(neighbours(), COUNT[view]).forEach((c) => { const k = card(c, src, me); if (c.mine) mine = k; page.appendChild(k); });
    name.oninput = () => { title = name.value; mine.querySelector('.ytinfo b').textContent = title || T('Videonun başlığı'); };
    w.append(bar, page); box.textContent = ''; box.appendChild(w); box.classList.add('show');
    x.focus();
  }
  function close() { box.classList.remove('show'); box.textContent = ''; $('th_yt').focus(); }
  box.onclick = (e) => { if (e.target === box) close(); };
  box.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
  $('th_yt').onclick = draw;
  window.ACYTLOOK = { open: draw, close };
})();
