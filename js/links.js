// Yapimci baglantilari tek yerden: depo kokundeki baglantilar.json. Surum cikarmadan GitHub'dan degistirilebilir.
// Sira: son basarili indirme > paketteki dosya > asagidaki adresler. Sunucuya kullaniciya ait hicbir sey gonderilmez.
(function (root) {
  'use strict';
  const KEYS = ['bynogame', 'youtube', 'discord', 'instagram'];
  const FALLBACK = {
    bynogame: 'https://donate.bynogame.com/imcoliez',
    youtube: 'https://www.youtube.com/@imcoliez',
    discord: 'https://discord.gg/eXbFM9CPW8',
    instagram: 'https://instagram.com/imcoliez'
  };
  const SOURCES = ['https://raw.githubusercontent.com/imcoliez/coliez-studio/main/baglantilar.json', 'https://cdn.jsdelivr.net/gh/imcoliez/coliez-studio@main/baglantilar.json'];
  const STORE = 'ac_links', DAY = 86400000, MAX_BYTES = 4096, URL_MAX = 300, TIMEOUT = 5000, START_DELAY = 8000;
  const DOWNLOAD = /\.(?:exe|msi|msix|appx|appinstaller|zip|7z|rar|iso|img|bat|cmd|com|ps1|psm1|scr|pif|vbs|vbe|js|jse|wsf|hta|jar|reg|lnk|dll|apk|dmg|pkg|sh|cpl|msc|zxp)$/i;

  // Gecerliyse adresin kendisi, degilse ''
  function valid(s) {
    if (typeof s !== 'string' || s.length >= URL_MAX || !/^https:\/\//i.test(s) || /["'<>\s`|^\\]/.test(s)) return '';
    try {
      const u = new URL(s), file = decodeURIComponent(u.pathname).replace(/[/. ]+$/, '');
      return u.protocol === 'https:' && !u.username && !u.password && !u.port && /\./.test(u.hostname) && !DOWNLOAD.test(file) && u.href.length < URL_MAX ? u.href.replace(/\/$/, s.endsWith('/') ? '/' : '') : '';
    } catch (e) { return ''; }
  }
  // Dosya metni -> yeni liste (bozuk ya da eksik anahtar base'deki gibi kalir); hic gecerli adres yoksa null
  function read(text, base) {
    let d;
    try {
      const t = String(text).replace(/^\ufeff/, '');
      if (t.length > MAX_BYTES) return null;
      d = JSON.parse(t);
    } catch (e) { return null; }
    const list = d && d.surum === 1 && d.baglantilar;
    if (!list || typeof list !== 'object') return null;
    const good = KEYS.filter((k) => Object.prototype.hasOwnProperty.call(list, k) && valid(list[k]));
    return good.length ? good.reduce((out, k) => Object.assign(out, { [k]: valid(list[k]) }), Object.assign({}, base)) : null;
  }
  const stored = (store) => { try { return JSON.parse(store.getItem(STORE)) || {}; } catch (e) { return {}; } };
  function current(store, packText) {
    const pack = read(packText, FALLBACK) || Object.assign({}, FALLBACK);
    return read(JSON.stringify(stored(store)), pack) || pack;
  }
  // Yazidaki eski yapimci adresleri -> simdiki (aciklama sablonu): eski = bugune kadar kullanilanlar
  const bare = (u) => u.replace(/^https:\/\/(www\.)?/i, '').replace(/\/$/, '');
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  function renew(text, now, old) {
    return KEYS.reduce((out, k) => [FALLBACK[k]].concat((old && old[k]) || []).filter((u) => valid(u) && bare(u) !== bare(now[k]))
      .reduce((t, u) => t.replace(new RegExp('(?:https?:\\/\\/)?(?:www\\.)?' + esc(bare(u)) + '(?![\\w@/.-]*\\w)\\/?', 'gi'), () => now[k]), out), String(text));
  }
  const past = (was, before, now) => KEYS.reduce((o, k) => {
    const list = (was && Array.isArray(was[k]) ? was[k] : []).filter((u) => valid(u) && u !== now[k]);
    return Object.assign(o, { [k]: (before[k] !== now[k] && list.indexOf(before[k]) < 0 ? list.concat(before[k]) : list).slice(-10) });
  }, {});
  // Gunde en cok bir kez; yeni liste ya da null. o: {get(url) -> Promise<metin>, store, now, base}
  async function refresh(o) {
    const was = stored(o.store);
    if (was.tried <= o.now && o.now - was.tried < DAY) return null;
    const keep = (x) => { try { o.store.setItem(STORE, JSON.stringify(x)); } catch (e) { /* depo dolu: bir dahaki acilista yeniden denenir */ } };
    keep(Object.assign({}, was, { tried: o.now }));
    for (const url of SOURCES) {
      try {
        const out = read(await o.get(url), o.base);
        if (out) { keep({ tried: o.now, surum: 1, baglantilar: out, eski: past(was.eski, o.base, out) }); return out; }
      } catch (e) { /* siradaki kaynak; olmazsa son bilinen kalir */ }
    }
    return null;
  }

  const api = { KEYS, FALLBACK, SOURCES, valid, read, current, refresh, renew };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (!root || !root.document) return;   // test

  function download(url) {
    return new Promise((res, rej) => {
      let req = null;
      const fail = (e) => { clearTimeout(limit); if (req) req.destroy(); rej(e || new Error('baglanti')); };
      const limit = setTimeout(fail, TIMEOUT);
      try {
        req = require('https').get(url, { headers: { 'User-Agent': 'ColiezStudio' } }, (r) => {
          if (r.statusCode !== 200) return fail();
          let body = '';
          r.setEncoding('utf8');
          r.on('data', (d) => { body += d; if (body.length > MAX_BYTES) fail(); });
          r.on('error', fail);
          r.on('end', () => { clearTimeout(limit); res(body); });
        });
        req.on('error', fail);
      } catch (e) { fail(e); }
    });
  }
  function packaged() {
    try {
      const dir = decodeURIComponent(root.__adobe_cep__.getSystemPath('extension')).replace(/^file:\/\//, '').replace(/^\/([A-Za-z]:)/, '$1');
      return require('fs').readFileSync(require('path').join(dir, 'baglantilar.json'), 'utf8');
    } catch (e) { return ''; }
  }
  api.download = download;
  let store = null;
  try { store = root.localStorage; } catch (e) { /* depo yok */ }
  let links = current(store, packaged());
  const listeners = [];
  api.get = (key) => (KEYS.indexOf(key) >= 0 ? links[key] : '');
  api.renewText = (text) => renew(text, links, store ? stored(store).eski : null);
  api.onChange = (f) => { listeners.push(f); f(); };
  root.ACLINKS = api;
  if (!root.__adobe_cep__ || !store) return;
  setTimeout(() => {
    refresh({ get: download, store, now: Date.now(), base: links }).then((out) => { if (out) { links = out; listeners.forEach((f) => f()); } }).catch(() => {});
  }, START_DELAY);
})(typeof window !== 'undefined' ? window : null);
