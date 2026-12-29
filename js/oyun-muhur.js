// Oyun kaydinin muhru: cay, level ve urunler dosyadan elle degistirilirse muhur tutmaz, son saglam kayit kullanilir.
// Her sey kisinin kendi bilgisayarinda ve kaynak kodu acik oldugu icin bu bir kasa degil, kapi kilididir: dosyayi acip sayi yazmayi onler.
(function (root) {
  'use strict';
  const SPARE = '_yedek', OLD_TOP = 3000, SPARE_MS = 60000;   // OLD_TOP: muhursuz eski kayitta kabul edilen en cok cay + urun degeri
  let crypto = null;
  try { crypto = require('crypto'); } catch (e) { /* tarayici denemesi: muhursuz calisir */ }
  const SALT = [67, 111, 108, 105, 101, 122, 45, 199, 97, 121, 45, 109, 252, 104, 252, 114, 45, 50];
  const seal = (body) => crypto.createHmac('sha256', Buffer.from(SALT)).update('oyun|' + body.length + '|' + body, 'utf8').digest('hex');

  const pack = (data) => { const body = JSON.stringify(data); return crypto ? JSON.stringify({ kayit: body, muhur: seal(body) }) : body; };
  // -> {data, state}: 'yok' | 'saglam' | 'eski' (muhurden onceki surum) | 'bozuk'
  function open(text) {
    let x = null;
    try { x = text ? JSON.parse(text) : null; } catch (e) { return { data: null, state: 'bozuk' }; }
    if (!x || typeof x !== 'object') return { data: null, state: text ? 'bozuk' : 'yok' };
    if (typeof x.kayit !== 'string') return { data: x, state: 'eski' };
    if (crypto && x.muhur !== seal(x.kayit)) return { data: null, state: 'bozuk' };
    try { return { data: JSON.parse(x.kayit), state: 'saglam' }; } catch (e) { return { data: null, state: 'bozuk' }; }
  }
  // Eski, muhursuz kayit: level yazilamaz; cay ve urunlerin toplami OLD_TOP'u gecemez (muhru silip zengin olunmasin)
  function trim(data, priceOf) {
    const p = data.purse && typeof data.purse === 'object' ? data.purse : {}; let left = OLD_TOP;
    const own = (Array.isArray(p.own) ? p.own : []).filter((k) => { const n = priceOf(k); if (!(n > 0) || n > left) return false; left -= n; return true; });
    const purse = Object.assign({}, p, { own, tea: Math.min(left, Math.max(0, Math.floor(+p.tea) || 0)) });
    delete purse.ay; delete purse.xp; delete purse.stat; delete purse.got;
    return Object.assign({}, data, { purse: Object.assign(purse, { stat: p.stat, got: p.got, xp: { oyun: 0, is: 0 } }) });
  }
  function load(store, key, priceOf) {
    const a = open(store.getItem(key)), b = open(store.getItem(key + SPARE));
    if (a.state === 'saglam') return { data: a.data, back: false };
    // muhurlu bir yedek varsa muhursuz ya da bozuk kayit elle yapilmistir
    if (b.state === 'saglam') return { data: b.data, back: a.state !== 'yok' };
    if (a.state === 'eski') return { data: crypto ? trim(a.data, priceOf) : a.data, back: false };
    return { data: null, back: a.state === 'bozuk' };
  }
  let spared = 0;
  function save(store, key, data, now) {
    const s = pack(data);
    store.setItem(key, s);
    if (crypto && now - spared >= SPARE_MS) { spared = now; store.setItem(key + SPARE, s); }   // yedek dakikada bir: her hamlede iki kez yazilmasin
  }
  const api = { pack, open, trim, load, save };
  root.ACMUHUR = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
