// Ayarlarin kalici kopyasi. Panelin kendi deposu (localStorage) Windows'un gecici klasorunde ve Premiere surumune baglidir:
// Premiere guncellenince, gecici dosyalar temizlenince ya da eklenti silinip yeniden kurulunca bos baslar.
// Her degisiklik %LOCALAPPDATA%\ColiezAutoCut\ayar\ayarlar.json dosyasina da yazilir; depo bossa oradan geri gelir.
// Her Premiere surumunun deposu ayridir: dosyayi en son baska bir surum yazdiysa (damga tutmaz) acilista o ayarlar alinir.
// boot.js'ten hemen sonra, hicbir modul ayar okumadan yuklenir. Dosya yalnizca bu bilgisayarda durur.
(function (root) {
  'use strict';
  const FILE = 'ayarlar.json', PREV = 'ayarlar.onceki.json', IN = 'google.gelen.json', DONE = 'google.alinan.json', OWN = 'ayarlar.eski.json', MARK = 'coliez_ayar_damga', WAIT_MS = 1500;
  // Ayar olmayanlar: acilis sayaci, surum denetimi, bu kurulumun bulduklari (python yolu, ekran karti kodlayicisi)
  const SKIP = ['coliezautocut_boot', 'coliezautocut_rolledback', 'coliezautocut_updcheck', 'coliezautocut_py', 'coliezautocut_h264enc2', 'coliez_profile_next', MARK];

  // Kisi bir sey yapmadan kendiliginden degisenler: baska pencerenin yazdigi dosyaya dokunmak icin neden sayilmaz
  const QUIET = /^(?:coliez_sure$|coliez_figur_|coliez_channel_info$|ac_links$|ac_giris$)/;

  function make(ls, fs, path, dir) {
    const file = path.join(dir, FILE), prev = path.join(dir, PREV);
    let last = '', kept = false, base = null;   // base: dosyayla en son ayni oldugumuz andaki ayarlar
    const read = (p) => {
      try { const d = JSON.parse(fs.readFileSync(p, 'utf8')); return d && d.ayar && typeof d.ayar === 'object' && Object.keys(d.ayar).length ? d : null; } catch (e) { return null; }
    };
    function snapshot() {
      const o = {};
      for (let i = 0; i < ls.length; i++) { const k = ls.key(i); if (SKIP.indexOf(k) < 0) o[k] = ls.getItem(k); }
      return o;
    }
    function put(name, a, damga) {
      fs.mkdirSync(dir, { recursive: true });
      const to = path.join(dir, name);
      fs.writeFileSync(to + '.yeni', JSON.stringify({ damga, ayar: a }), 'utf8');
      fs.renameSync(to + '.yeni', to);   // yarim yazilmis dosya eskisinin yerine gecmez
    }
    // Donus: gelen kayit sayisi (0: bu surumun ayarlari zaten en yenisi)
    function restore() {
      const mine = snapshot(), full = Object.keys(mine).length > 0, d = read(file) || (full ? null : read(prev));
      base = mine;
      if (!d) return 0;
      if (full && d.damga === ls.getItem(MARK)) { base = d.ayar; return 0; }
      const a = d.ayar;
      if (full) { put(OWN, mine, ''); Object.keys(mine).forEach((k) => ls.removeItem(k)); }   // degisen ayarlar da bir kenarda durur
      const keys = Object.keys(a).filter((k) => typeof a[k] === 'string' && SKIP.indexOf(k) < 0);
      keys.forEach((k) => ls.setItem(k, a[k]));
      ls.setItem(MARK, d.damga || '');
      base = snapshot();
      return keys.length;
    }
    // Dosyayi bu arada baska bir Premiere surumu yazmis: yalnizca burada degisenler onunkinin ustune islenir, oburu ezilmez.
    // Damga alinmaz: bu surum yeniden acilinca birlesmis dosyayi okur
    function merge(d, a) {
      const moved = Object.keys(Object.assign({}, base, a)).filter((k) => a[k] !== base[k] && !QUIET.test(k));
      if (!moved.length) return false;
      const out = Object.assign({}, d.ayar);
      moved.forEach((k) => { if (k in a) out[k] = a[k]; else delete out[k]; });
      put(FILE, out, stamp());
      base = a;
      return true;
    }
    const stamp = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    function save() {
      const a = snapshot();
      if (!Object.keys(a).length) return false;   // bos depo iyi kopyanin ustune yazilmaz
      const text = JSON.stringify(a);
      if (text === last) return false;
      const now = base && read(file);
      if (now && now.damga !== ls.getItem(MARK)) { last = text; return merge(now, a); }
      fs.mkdirSync(dir, { recursive: true });
      if (!kept && read(file)) fs.copyFileSync(file, prev);   // her acilista bir onceki saglam kopya saklanir
      kept = true;
      const damga = stamp();
      put(FILE, a, damga);
      last = text; base = a;
      ls.setItem(MARK, damga);
      return true;
    }
    // Google'dan inen ayarlar (js/hesap.js): panel yenilenirken, hicbir modul ayar okumadan yerine konur. Once kenara alinir: yarida kalirsa acilis dongusu olmaz.
    // Bilgisayara ozel kayitlar (gelen.kalan) yerinde kalir; onceki ayarlar OWN dosyasinda durur
    function arrive() {
      const from = path.join(dir, IN), to = path.join(dir, DONE);
      if (!fs.existsSync(from)) return 0;
      try { fs.unlinkSync(to); } catch (e) { /* yok */ }
      fs.renameSync(from, to);
      const d = JSON.parse(fs.readFileSync(to, 'utf8')), stay = (d.kalan || []).concat(SKIP), mine = snapshot();
      if (!d.ayar || !Object.keys(d.ayar).length) return 0;
      if (Object.keys(mine).length) put(OWN, mine, '');
      const drop = () => { const l = []; for (let i = 0; i < ls.length; i++) l.push(ls.key(i)); l.filter((k) => stay.indexOf(k) < 0).forEach((k) => ls.removeItem(k)); };
      const fill = (a) => Object.keys(a).filter((k) => typeof a[k] === 'string' && stay.indexOf(k) < 0).forEach((k) => ls.setItem(k, a[k]));
      drop();
      try { fill(d.ayar); } catch (e) { drop(); fill(mine); throw e; }
      const store = path.join(path.dirname(dir), 'kanal', 'profiller'), all = d.profil || {};
      fs.mkdirSync(store, { recursive: true });
      fs.readdirSync(store).filter((n) => /\.json$/.test(n) && !all[n.slice(0, -5)]).forEach((n) => fs.renameSync(path.join(store, n), path.join(store, n + '.eski')));
      Object.keys(all).filter((id) => /^[a-z0-9]{1,24}$/.test(id)).forEach((id) => fs.writeFileSync(path.join(store, id + '.json'), JSON.stringify({ ayar: all[id] }), 'utf8'));
      last = ''; base = null;   // gelen ayarlar butunuyle yazilir
      save();
      return Object.keys(d.ayar).length;
    }
    return { restore, save, arrive, snapshot, file, dir };
  }

  if (typeof module !== 'undefined' && module.exports && typeof window === 'undefined') { module.exports = { make, SKIP }; return; }
  try {
    const path = require('path'), la = process.env.LOCALAPPDATA || path.join(require('os').homedir(), 'AppData', 'Local');
    const me = make(root.localStorage, require('fs'), path, path.join(la, 'ColiezAutoCut', 'ayar'));
    let job = 0;
    const save = () => { job = 0; try { me.save(); } catch (e) { root.console.error('ayar kopyasi: ' + e.message); } };
    const soon = () => { if (!job) job = setTimeout(save, WAIT_MS); };
    const back = me.restore();
    let came = 0;
    try { came = me.arrive(); } catch (e) { root.console.error('google ayarlari: ' + e.message); }
    ['setItem', 'removeItem'].forEach((n) => { const real = root.Storage.prototype[n]; root.Storage.prototype[n] = function () { const r = real.apply(this, arguments); soon(); return r; }; });
    root.addEventListener('pagehide', save);
    root.ACAYAR = { back, came, save, snapshot: me.snapshot, file: me.file, dir: me.dir };
    soon();
  } catch (e) { /* kopya alinamasa da panel acilir */ }
})(typeof window === 'undefined' ? {} : window);
