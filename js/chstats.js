// Coliez Studio - KANAL ISTATISTIKLERI: bagli kanalin herkese acik sayilari (abone, izlenme, son video, en cok izlenenler,
// oyun ortalamalari, buyume). Veriyi scripts/channel_stats.py toplar; internet yoksa son kaydedilen gosterilir.
(function () {
  'use strict';
  const DAY = 86400, RECENT = 10, TOP = 5, GAME_MIN = 2, GAMES = 6, WEEK = 7;
  const MONTH = 29 * DAY;   // eski videolarin tarihi yaklasik: '1 ay once' yazan (30-59 gun) 29,5 gun gelir, sayilmaz

  // ---------- saf hesaplar (testli) ----------
  const avg = (l) => (l.length ? Math.round(l.reduce((n, x) => n + x, 0) / l.length) : 0);
  const views = (l) => l.filter((x) => x.izlenme != null);
  // Buyume: en az 7 gun onceki kayit; yoksa elde olan en eski
  function growth(hist) {
    const h = (hist || []).filter((x) => x.abone != null);
    if (h.length < 2) return null;
    const day = (x) => Math.round(Date.parse(x.g + 'T00:00:00Z') / 1000 / DAY), last = h[h.length - 1];
    const old = h.slice(0, -1).filter((x) => day(last) - day(x) >= WEEK).pop() || h[0];
    return { days: day(last) - day(old), subs: last.abone - old.abone, views: last.izlenme != null && old.izlenme != null ? last.izlenme - old.izlenme : null };
  }
  // Oyun basina ortalama izlenme; gameOf: basliktan oyun adi ('' = bilinmiyor)
  function byGame(list, gameOf) {
    const m = new Map();
    views(list).forEach((v) => { const g = gameOf(v.baslik); if (g) m.set(g, (m.get(g) || []).concat(v)); });
    return [...m].filter((x) => x[1].length >= GAME_MIN).map(([game, l]) => ({ game, n: l.length, avg: avg(l.map((v) => v.izlenme)), best: l.reduce((a, v) => (v.izlenme > a.izlenme ? v : a)).id }))
      .sort((a, b) => b.avg - a.avg).slice(0, GAMES);
  }
  function summary(d, now, gameOf) {
    const longs = d.uzun || [], shorts = d.shorts || [], last = longs[0] || null;
    const before = views(longs.slice(1, RECENT + 1)).map((x) => x.izlenme);
    return {
      month: longs.filter((x) => x.t && now - x.t <= MONTH).length,
      last, lastShort: shorts[0] || null,
      avgLong: avg(before), avgShort: avg(views(shorts.slice(1)).map((x) => x.izlenme)),
      recent: longs.slice(0, RECENT), top: views(longs).sort((a, b) => b.izlenme - a.izlenme).slice(0, TOP),
      games: byGame(longs, gameOf), growth: growth(d.gecmis)
    };
  }
  // Kayitli sayilar bagli kanalin mi: kanal yoksa ya da baska kanala gecildiyse eski kanalin sayilari kullanilmaz
  const ofChannel = (d, c) => (d && c && !(c.id && d.id && c.id !== d.id) ? d : null);
  const api = { ofChannel, growth, byGame, summary };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof document === 'undefined') return;   // test: panelde node da acik oldugu icin 'module' olmasi yetmez

  // ---------- ekran ----------
  const A = window.ACF, st = window.ACSTUDIO;
  if (!A || !st || !document.getElementById('cs_box')) return;
  const { $, T, log } = A;
  const fs = require('fs');
  const path = require('path');
  const FILE = path.join(st.channelDir, 'istatistik.json');
  const en = () => !!window.ACI18N && window.ACI18N.lang === 'en';
  const num = (n) => (n == null ? '-' : String(n).replace(/\B(?=(\d{3})+$)/g, en() ? ',' : '.'));
  const sign = (n) => (n > 0 ? '+' : n < 0 ? '-' : '') + num(Math.abs(n));
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const read = () => { try { return JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch (e) { return null; } };
  const gameOf = (t) => (window.ACLOGO ? window.ACLOGO.gameFromName(t, true) : '');

  function ago(t) {
    const d = Math.floor((Date.now() / 1000 - t) / DAY);
    if (d < 1) return T('bugün');
    if (d < 2) return T('dün');
    if (d < 30) return `${d} ${T('gün önce')}`;
    return d < 365 ? `${Math.floor(d / 30)} ${T('ay önce')}` : `${Math.floor(d / 365)} ${T('yıl önce')}`;
  }
  // Ogeyi tiklanabilir yapar (fare + klavye); adresi credits.js kurar ve dogrular
  function link(node, kind, id) {
    if (!id || !window.ACLINK) return node;
    const go = () => window.ACLINK.youtube(kind, id);
    node.classList.add('ytgo'); node.title = T("YouTube'da aç");
    node.setAttribute('role', 'link'); node.tabIndex = 0;
    node.onclick = go;
    node.onkeydown = (e) => { if (e.key === 'Enter') go(); };
    return node;
  }
  function tile(label, value, sub) {
    const b = el('div', 'cs-tile');
    b.appendChild(el('b', '', value)); b.appendChild(el('span', '', label));
    if (sub) b.appendChild(el('small', /^\+/.test(sub) ? 'up' : '', sub));
    return b;
  }
  const picture = (file) => (file && fs.existsSync(file) ? A.fileUrlOf(file) + '?' + Math.floor(fs.statSync(file).mtimeMs) : '');
  function lastCard(title, v, img, mean) {
    const b = el('div', 'cs-last'), im = el('img'), t = el('div');
    im.alt = '';
    const src = picture(img);
    if (src) im.src = src; else im.style.display = 'none';
    t.appendChild(el('span', '', title)); t.appendChild(el('b', '', v.baslik));
    t.appendChild(el('small', '', [`${num(v.izlenme)} ${T('izlenme')}`, v.begeni != null ? `${num(v.begeni)} ${T('beğeni')}` : '', v.t ? ago(v.t) : ''].filter(Boolean).join(' · ')));
    if (mean) t.appendChild(el('small', '', `${T('Önceki videoların ortalaması')}: ${num(mean)} ${T('izlenme')}`));
    b.appendChild(im); b.appendChild(t);
    return b;
  }
  // Sutun grafigi (eskiden yeniye); ustune gelinen videonun basligi altta yazar
  function columns(title, list) {
    const b = el('div', 'cs-bars'), cols = el('div', 'cs-cols'), cap = el('div', 'cs-cap');
    const max = Math.max(1, ...list.map((v) => v.izlenme || 0)), all = [];
    const pick = (c, v) => { all.forEach((x) => x.classList.toggle('on', x === c)); cap.textContent = v.baslik; };
    list.slice().reverse().forEach((v) => {
      const c = el('div', 'cs-col'), bar = el('i');
      bar.style.height = Math.round(((v.izlenme || 0) / max) * 84) + 'px';
      c.appendChild(el('b', '', num(v.izlenme))); c.appendChild(bar);
      link(c, 'video', v.id); c.title = v.baslik;
      c.onmouseenter = c.onfocus = () => pick(c, v);
      all.push(c); cols.appendChild(c);
    });
    pick(all[all.length - 1], list[0]);
    b.appendChild(el('h4', '', title)); b.appendChild(cols); b.appendChild(cap);
    return b;
  }
  // En cok izlenenler: sira + kucuk resim + baslik + sayi
  function topList(title, list, pics) {
    const b = el('div', 'cs-bars');
    b.appendChild(el('h4', '', title));
    list.forEach((v, i) => {
      const row = el('div', 'cs-top'), src = picture(pics && pics[v.id]), im = el(src ? 'img' : 'div', src ? '' : 'noimg');
      if (src) { im.src = src; im.alt = ''; }
      row.appendChild(el('em', '', String(i + 1))); row.appendChild(im); row.appendChild(el('span', '', v.baslik)); row.appendChild(el('b', '', num(v.izlenme)));
      link(row, 'video', v.id); row.title = v.baslik;
      b.appendChild(row);
    });
    return b;
  }
  // Baslik + orantili cubuk + sayi
  function bars(title, rows) {
    const b = el('div', 'cs-bars'), max = Math.max(1, ...rows.map((r) => r.n || 0));
    b.appendChild(el('h4', '', title));
    rows.forEach((r) => {
      const row = el('div', 'cs-row'), name = el('span', '', r.name), bar = el('i');
      bar.style.width = Math.max(1, Math.round(((r.n || 0) / max) * 100)) + '%';
      const line = el('div'); line.appendChild(bar);
      row.appendChild(name); row.appendChild(el('b', '', num(r.n))); row.appendChild(line);
      if (r.go) link(row, ...r.go);
      row.title = r.name;
      b.appendChild(row);
    });
    return b;
  }

  // Hangi baslik tuttu: ayni gunlerde yuklenen videolarla karsilastirma (js/baslik.js)
  const TITLES_SHOWN = 3;
  function titleCard(list) {
    const B = window.ACBASLIK, s = B && B.study(list, Date.now() / 1000);
    if (!s || !s.n) return null;
    const b = el('div', 'cs-bars'), line = (text, cls) => b.appendChild(el('p', 'cs-not' + (cls ? ' ' + cls : ''), text));
    b.appendChild(el('h4', '', T('Hangi başlık tuttu')));
    if (!s.enough) { line(`${T('En az 20 uzun videon olunca burada yazar.')} (${s.n} / ${B.MIN})`); return b; }
    s.good.forEach((x) => line(`${T(x.name)}: %${x.pct} ${T('daha çok izlenmiş')}`, 'up'));
    s.bad.forEach((x) => line(`${T(x.name)}: %${x.pct} ${T('daha az izlenmiş')}`));
    if (!s.good.length && !s.bad.length) line(T('Başlıklarının yazılışı izlenmeyi belirgin değiştirmemiş.'));
    if (s.best.length) line(T('O günlerdeki videolarına göre en çok tutanlar:'));
    s.best.slice(0, TITLES_SHOWN).forEach(({ v, times }) => {
      const row = el('div', 'cs-top');
      row.appendChild(el('span', '', v.baslik)); row.appendChild(el('b', '', `${times.toFixed(1).replace('.', en() ? '.' : ',')} ${T('kat')}`));
      link(row, 'video', v.id); row.title = v.baslik;
      b.appendChild(row);
    });
    line(T('Yeni başlık önerileri bunlara bakılarak yazılır.'));
    return b;
  }
  // Baslik yazan programa: tutan basliklar ve ortak yanlari; yeterli video yoksa null
  function winners() {
    const B = window.ACBASLIK, d = ofChannel(read(), st.channelInfo()), s = B && d && B.study(d.uzun, Date.now() / 1000);
    return s && s.enough ? B.forWriter(s) : null;
  }

  function linkCard(id) {
    ['ch2_img', 'ch2_name'].forEach((x) => link($(x), 'channel', id));
  }

  function show() {
    const box = $('cs_box'), c = st.channelInfo(), d = ofChannel(read(), c);
    box.textContent = '';
    if (c && c.id) linkCard(c.id);
    if (!d) return;
    const s = summary(d, Date.now() / 1000, gameOf), g = s.growth;
    const span = g && g.days ? (n) => (n == null ? '' : `${sign(n)} · ${T('son')} ${g.days} ${T('gün')}`) : () => '';
    const tiles = el('div', 'cs-tiles');
    tiles.appendChild(link(tile(T('Abone'), num(d.abone), g && span(g.subs)), 'channel', d.id));
    tiles.appendChild(link(tile(T('Toplam izlenme'), num(d.izlenme), g && span(g.views)), 'channel', d.id));
    tiles.appendChild(link(tile(T('Yüklenen video'), num(d.video), d.katilim ? `${T('Kanal açılışı')}: ${d.katilim.split('-').reverse().join('.')}` : ''), 'videos', d.id));
    tiles.appendChild(link(tile(T('Son 30 günde uzun video'), num(s.month)), 'videos', d.id));
    box.appendChild(tiles);
    if (s.last) box.appendChild(link(lastCard(T('Son video'), s.last, d.resim && d.resim.uzun, s.avgLong), 'video', s.last.id));
    if (s.lastShort) box.appendChild(link(lastCard(T('Son Shorts'), s.lastShort, d.resim && d.resim.shorts, s.avgShort), 'shorts', s.lastShort.id));
    if (s.recent.length) box.appendChild(columns(T('Son 10 uzun video'), s.recent));
    if (s.top.length) box.appendChild(topList(T('En çok izlenenler'), s.top, d.resim && d.resim.top));
    const won = titleCard(d.uzun);
    if (won) box.appendChild(won);
    if (s.games.length > 1) box.appendChild(bars(T('Oyunlara göre ortalama izlenme'), s.games.map((x) => ({ name: `${x.game} (${x.n})`, n: x.avg, go: ['video', x.best] }))));
    const f = el('div', 'cs-foot'), b = el('button', 'sec tiny', T('Yenile'));
    b.onclick = () => st.scan(true);
    f.appendChild(el('small', '', `${T('Son güncelleme')}: ${new Date(d.t * 1000).toLocaleString(en() ? 'en-GB' : 'tr-TR', { dateStyle: 'short', timeStyle: 'short' })}`));
    f.appendChild(b); box.appendChild(f);
  }

  // Sekme acilinca kutulardaki sayilar kisaca sayarak gelir (hareketi azalt ayari aciksa durur)
  const COUNT_MS = 450;
  function countUp() {
    if (window.matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    document.querySelectorAll('.cs-tile>b').forEach((b) => {
      const end = b.dataset.n || (b.dataset.n = b.textContent), n = Number(end.replace(/\D/g, '')), t0 = performance.now();
      if (!n) return;
      const step = (t) => {
        const k = Math.min(1, Math.max(0, (t - t0) / COUNT_MS));
        b.textContent = k < 1 ? num(Math.round(n * (1 - Math.pow(1 - k, 3)))) : end;
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }
  document.querySelectorAll('[data-tab=chan],[data-go=chan]').forEach((b) => b.addEventListener('click', countUp));

  let busy = false;
  // loud: kisi istedi, olmazsa nedeni yazilir. Acilistaki tarama internet yoksa kayitli sayilari sessizce birakir
  async function refresh(loud) {
    const ch = st.channelArg(), c = st.channelInfo();
    if (busy || !ch || !c || !st.P.mainPy()) return;
    busy = true;
    $('cs_stat').className = 'jobstat'; $('cs_stat').textContent = T('Kanal istatistikleri alınıyor');
    try {
      const r = await st.run(st.P.mainPy(), [st.P.script('channel_stats.py'), '--channel', ch, '--ytdlp', st.P.ytdlp(), '--out', st.channelDir], null, null);
      (r && r.uyari ? r.uyari : []).forEach((w) => log('⚠ ' + T('Kanal istatistikleri') + ': ' + w));
      $('cs_stat').textContent = '';
    } catch (e) {
      const quiet = !loud && !!ofChannel(read(), c);
      $('cs_stat').className = 'jobstat' + (quiet ? '' : ' err'); $('cs_stat').textContent = quiet ? '' : e.message;
    }
    busy = false;
    show();
    if (st.channelArg() !== ch) await refresh(loud);   // bu arada kanal degistirildi
  }
  // Coliez Bot icin ozet (kayitli son bilgi)
  function brief() {
    const d = ofChannel(read(), st.channelInfo());
    if (!d) return null;
    const s = summary(d, Date.now() / 1000, gameOf), row = (v) => ({ title: v.baslik, views: v.izlenme, when: v.t ? ago(v.t) : '' });
    return { total: d.izlenme, avgLong: s.avgLong, avgShort: s.avgShort, growth: s.growth, recent: s.recent.map(row), top: s.top.map(row), games: s.games };
  }
  window.ACSTATS = { show, refresh, brief, winners };
  show();
})();
