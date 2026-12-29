// Google'da saklanan ayar paketi: ayarlar, sohbetler, oyun kaydi ve bekleyen kanallar. Bilgisayara ozel yollar yer tutucuya cevrilir. Saf.
(function (root) {
  'use strict';
  const KEY = /^(?:coliez|ac_)\w{0,80}$/, PID = /^[a-z0-9]{1,24}$/, SURUM = 1;
  // Bilgisayara ozel: guc secimi, klasorler, projedeki siralarin kimlikleri, bulunan logolar
  const HERE = ['coliez_power', 'coliezautocut_libdir', 'coliezautocut_exportdir', 'coliezautocut_backups', 'coliezautocut_levelseqs', 'coliezautocut_capseqs', 'coliezautocut_logocands', 'coliezautocut_logocands2', 'coliezautocut_tab', 'ac_giris'];
  // Kisi bir sey degistirmeden de oynayanlar: "bu bilgisayarda degisiklik var" sayilmaz
  const NOISE = /^(?:coliez_figur_|coliezautocut_open_|coliezautocut_speed$|coliez_channel_info$|coliez_ay_|coliez_sure$|coliez_bot_(?:kenar|daralt)$|ac_links$|ac_oyun_yedek$)/;
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // Ayni klasorun metinde gecebilecegi yazimlar: C:\a, C:\\a (JSON icinde), C:/a
  const forms = (dir) => [['c', dir.replace(/\\/g, '\\\\')], ['t', dir], ['d', dir.replace(/\\/g, '/')]];
  function pack(text, dirs) { return Object.keys(dirs).reduce((s, n) => (dirs[n] ? forms(dirs[n]).reduce((x, [f, p]) => x.replace(new RegExp(esc(p) + '(?=[\\\\/"]|$)', 'gi'), () => `%COLIEZ_${n}_${f}%`), s) : s), text); }
  function unpack(text, dirs) { return Object.keys(dirs).reduce((s, n) => forms(dirs[n] || '').reduce((x, [f, p]) => x.split(`%COLIEZ_${n}_${f}%`).join(p), s), text); }
  const each = (o, f) => Object.keys(o).sort().reduce((r, k) => (KEY.test(k) && typeof o[k] === 'string' ? Object.assign(r, { [k]: f(o[k]) }) : r), {});
  const without = (o, bad) => Object.keys(o).filter((k) => !bad(k)).reduce((r, k) => Object.assign(r, { [k]: o[k] }), {});
  const here = (k) => HERE.indexOf(k) >= 0;
  // ayar: localStorage kopyasi, profil: {kimlik: ayar} (o an acik olmayan kanallar)
  function build(ayar, profil, dirs) {
    return JSON.stringify({ surum: SURUM, ayar: each(without(ayar, here), (v) => pack(v, dirs)), profil: Object.keys(profil).sort().filter((id) => PID.test(id)).reduce((r, id) => Object.assign(r, { [id]: each(without(profil[id], here), (v) => pack(v, dirs)) }), {}) });
  }
  // -> {ayar, profil} ya da null. Yeni bicim: {yeni: true}
  function open(text, dirs) {
    let d = null;
    try { d = JSON.parse(text); } catch (e) { return null; }
    if (!d || typeof d !== 'object') return null;
    if (d.surum > SURUM) return { yeni: true };
    if (d.surum !== SURUM || !d.ayar || typeof d.ayar !== 'object') return null;
    const ayar = each(without(d.ayar, here), (v) => unpack(v, dirs)), p = d.profil && typeof d.profil === 'object' ? d.profil : {};
    if (!Object.keys(ayar).length) return null;
    return { ayar, profil: Object.keys(p).filter((id) => PID.test(id) && p[id] && typeof p[id] === 'object').reduce((r, id) => Object.assign(r, { [id]: each(without(p[id], here), (v) => unpack(v, dirs)) }), {}) };
  }
  // Gercek degisikligi anlamak icin: gurultusuz icerik
  const core = (ayar, profil) => JSON.stringify([ayar].concat(Object.keys(profil).sort().map((id) => profil[id])).map((o) => { const c = without(o, (k) => here(k) || NOISE.test(k)); return Object.keys(c).sort().map((k) => [k, c[k]]); }));
  // Yeni kurulmus panel: soru sormadan Google'daki ayarlar gelir
  const fresh = (ayar) => !ayar.coliez_channel && !ayar.coliezautocut_history && !ayar.coliez_bot_sohbetler && !ayar.ac_oyun && !ayar.coliez_meta_tpl;
  // Ayni kopya bagli her hesapta durur. copies: [{file: oradaki dosyanin ozeti ya da '', seen: bizim son gordugumuz, late: son yazma yarim kaldi}], ilki giris yapilan hesap.
  // Baska bilgisayarin degistirdigi kopyalar
  const changed = (copies) => copies.filter((c, i) => c.file && c.file !== c.seen && !(i && c.file === copies[0].file));
  // Ne yapilacak: 'yukle' (buradan Google'a), 'al' (Google'dan buraya), 'sor' (iki yerde de degisiklik var), 'silindi' (baska yerden silinmis), 'ayni'
  function decide({ copies, now, sent, isFresh, first }) {
    if (first) return copies[0].file ? (isFresh ? 'al' : 'sor') : 'yukle';
    if (copies.some((c) => c.seen && !c.file)) return 'silindi';
    const moved = changed(copies);
    if (moved.length) return now === sent && moved.every((c) => c.seen && c.file === moved[0].file) ? 'al' : 'sor';
    return now === sent && copies.every((c) => c.file && !c.late) ? 'ayni' : 'yukle';
  }
  const api = { build, open, core, fresh, decide, changed, HERE };
  root.ACPAKET = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
