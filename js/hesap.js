// Google hesabi: giris kapisi, kanalin kendiliginden eklenmesi ve ayarlarin kisinin KENDI Drive'inda saklanmasi.
// Kimlik ve zorunluluk google-giris.json'dan gelir (GitHub'dan yeni surum cikarmadan degisir): Google girisi bir gun calismazsa kapi oradan kaldirilir.
// Giris bir kez yapilir; sonra internet olmasa da eklenti acilir. Google girisi sona ererse kapi yeniden kapanmaz, yalnizca eslesme durur.
(function (root) {
  'use strict';
  const SOURCES = ['https://raw.githubusercontent.com/imcoliez/coliez-studio/main/google-giris.json', 'https://cdn.jsdelivr.net/gh/imcoliez/coliez-studio@main/google-giris.json'];
  const DAY = 86400000, EVERY_MS = 300000, LOOK_MS = 3600000, START_MS = 4000, SURE_MS = 4000, CFG = 'ac_giris';
  // Dosya metni -> {kimlik, zorunlu} ya da null
  function config(text, okId) {
    try {
      const d = JSON.parse(String(text).replace(/^\ufeff/, ''));
      return d && d.surum === 1 && (d.kimlik === '' || okId.test(d.kimlik)) ? { kimlik: d.kimlik, gizli: /^[\w-]{10,80}$/.test(d.gizli) ? d.gizli : '', zorunlu: d.zorunlu === true } : null;
    } catch (e) { return null; }
  }
  const locked = (cfg, state) => !!(cfg.kimlik && cfg.zorunlu && !state.giris);
  const SAY = {
    vazgecti: 'Giriş yarıda kaldı. Hazır olunca yeniden dene.', gecikti: 'Giriş çok bekledi. Yeniden dene.', izin: 'Google ekranındaki izin kutularını işaretleyip yeniden dene.',
    internet: 'İnternete ulaşılamadı. Bağlantını kontrol edip yeniden dene.', dolu: 'Google Drive\'ında yer kalmamış.', bitti: 'Google girişi sona erdi. Ayarların bu bilgisayarda duruyor; saklamak için yeniden giriş yap.',
    kapi: 'Giriş başlatılamadı. Premiere\'i yeniden açıp dene.', google: 'Google şu an cevap vermedi. Biraz sonra yeniden dene.', bozuk: 'Google\'daki kopya okunamadı.', eski: 'Google\'daki ayarlar daha yeni bir sürümden. Önce eklentiyi güncelle.',
    bos: 'Google\'da kayıtlı ayar yok.', saklama: 'Giriş bu bilgisayara kaydedilemedi.', kilit: 'Kayıtlı giriş şu an açılamadı, birazdan yeniden denenecek. Sürerse çıkış yapıp yeniden gir.', yok: 'Google girişi şu an kapalı.',
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = { config, locked, SAY };
  const A = root.ACF, G = root.ACGOOGLE, P = root.ACPAKET, Y = root.ACAYAR, C = root.ACCHANNELS, st = root.ACSTUDIO, $ = (id) => document.getElementById(id);
  if (!root.document || !A || !G || !P || !Y || !C || !st || !$('g_box')) return;
  const { T, log } = A, fs = require('fs'), path = require('path'), crypto = require('crypto'), os = require('os');
  const FILE = path.join(Y.dir, 'google.json'), home = os.homedir(), DIRS = { YEREL: process.env.LOCALAPPDATA || path.join(home, 'AppData', 'Local'), EV: home };
  const fault = (code) => Object.assign(new Error(code), { code }), hash = (s) => crypto.createHash('sha256').update(s, 'utf8').digest('hex');
  const say = (e) => T(SAY[e && e.code] || SAY.google);

  // ---------- durum ----------
  let state = {};
  try { state = JSON.parse(fs.readFileSync(FILE, 'utf8')) || {}; } catch (e) { /* daha once giris yapilmamis */ }
  function keep(x) { state = Object.assign({}, state, x); fs.mkdirSync(Y.dir, { recursive: true }); fs.writeFileSync(FILE + '.yeni', JSON.stringify(state), 'utf8'); fs.renameSync(FILE + '.yeni', FILE); }
  // Giris anahtari Windows'un kisiye ozel kilidiyle saklanir: dosya baska bilgisayara ya da kullaniciya tasinsa da acilmaz
  function dpapi(text, lock) {
    const inner = lock ? '[Convert]::ToBase64String([Security.Cryptography.ProtectedData]::Protect([Text.Encoding]::UTF8.GetBytes($t),$null,"CurrentUser"))' : '[Text.Encoding]::UTF8.GetString([Security.Cryptography.ProtectedData]::Unprotect([Convert]::FromBase64String($t),$null,"CurrentUser"))';
    return new Promise((ok, no) => {
      const p = require('child_process').execFile((process.env.SystemRoot || 'C:\\Windows') + '\\System32\\WindowsPowerShell\\v1.0\\powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', `$ErrorActionPreference="Stop";Add-Type -AssemblyName System.Security;$t=[Console]::In.ReadToEnd().Trim();[Console]::Out.Write(${inner})`], { windowsHide: true, timeout: 30000 }, (e, out) => (e || !out ? no(fault(lock ? 'saklama' : 'kilit')) : ok(out.trim())));
      p.stdin.on('error', () => {}); p.stdin.end(text);
    });
  }

  // ---------- ayar dosyasi (kimlik, zorunlu) ----------
  const stored = () => { try { return JSON.parse(localStorage.getItem(CFG)) || {}; } catch (e) { return {}; } };
  let packed = null;
  try { packed = config(fs.readFileSync(path.join(A.extDir(), 'google-giris.json'), 'utf8'), G.ID); } catch (e) { /* dosya yok: giris kapali */ }
  let cfg = config(JSON.stringify(stored()), G.ID) || packed || { kimlik: '', gizli: '', zorunlu: false }, g = null;
  const page = (ok) => { const en = root.ACI18N && root.ACI18N.lang === 'en', h = ok ? (en ? 'You are signed in' : 'Giriş tamam') : (en ? 'Sign-in was cancelled' : 'Giriş yapılmadı'), s = en ? 'You can close this page and go back to Premiere Pro.' : 'Bu sayfayı kapatıp Premiere Pro\'ya dönebilirsin.'; return `<!doctype html><meta charset="utf-8"><title>Coliez Studio</title><body style="margin:0;min-height:100vh;display:grid;place-content:center;text-align:center;background:#0d1424;color:#eaf1ff;font:18px Segoe UI,sans-serif"><h1 style="margin:0 0 8px">${h}</h1><p style="margin:0;color:#c8d6ef">${s}</p>`; };
  const launch = (url) => { if (root.cep && root.cep.util && root.cep.util.openURLInDefaultBrowser) root.cep.util.openURLInDefaultBrowser(url); else require('child_process').spawn((process.env.SystemRoot || 'C:\\Windows') + '\\System32\\rundll32.exe', ['url.dll,FileProtocolHandler', url], { detached: true, stdio: 'ignore' }).unref(); };
  const connect = () => { g = cfg.kimlik ? G.make({ id: cfg.kimlik, gizli: cfg.gizli, send: G.sender(require('https')), open: launch, http: require('http'), crypto, page }) : null; };
  connect();
  async function renewConfig() {
    const was = stored();
    if (!root.ACLINKS || !root.ACLINKS.download || (was.denendi <= Date.now() && Date.now() - was.denendi < DAY && !locked(cfg, state))) return;
    for (const url of SOURCES) {
      try {
        const c = config(await root.ACLINKS.download(url), G.ID);
        if (!c) continue;
        localStorage.setItem(CFG, JSON.stringify(Object.assign({ surum: 1, denendi: Date.now() }, c)));
        const open = locked(cfg, state) && !locked(c, state);
        if (open || (c.kimlik && (c.kimlik !== cfg.kimlik || c.gizli !== cfg.gizli) && !waiting)) { cfg = Object.assign({}, c, { zorunlu: open ? false : cfg.zorunlu }); connect(); draw(); }   // kapi calisirken kapanmaz, yalnizca acilir
        return;
      } catch (e) { /* siradaki kaynak */ }
    }
  }

  // ---------- giris ----------
  let access = null, waiting = '', leaving = false, touched = false, working = false, looked = 0, note = ['', ''];
  ['pointerdown', 'keydown'].forEach((n) => root.addEventListener(n, () => { touched = true; }, true));
  const tell = (text, kind) => { note = [text, kind || '']; draw(); };
  async function token() {
    if (access && access.until > Date.now()) return access.access;
    if (!g) throw fault('yok');
    if (!state.jeton) throw fault('bitti');
    try { access = await g.refresh(await dpapi(state.jeton, false)); } catch (e) { if (e.code === 'bitti') { access = null; keep({ jeton: '' }); } throw e; }
    return access.access;
  }
  const busy = () => A.isBusy() || st.isRunning() || document.body.classList.contains('allrun') || !!(root.ACBOT && root.ACBOT.running());
  // Tarayicida giris acikken ikinci basis vazgecirir. Donus: olmadiysa nedeni (Chat Coliez soyler), olduysa ''
  async function during(kind, job) {
    if (waiting) { g.cancel(); return T(SAY.vazgecti); }
    if (!g) { $('ch2_stat').className = 'jobstat err'; $('ch2_stat').textContent = T(SAY.yok); tell(T(SAY.yok), 'err'); return T(SAY.yok); }
    waiting = kind; tell(T('Tarayıcında Google ekranı açıldı, girişi orada tamamla.'));
    try { return (await job()) || ''; } catch (e) { log('⚠ Google: ' + e.message); tell(say(e), 'err'); return say(e); } finally { waiting = ''; draw(); }
  }
  const enter = () => during('giris', async () => {
    const t = await g.login([G.DRIVE, G.YOUTUBE]);
    if (t.scope.indexOf(G.DRIVE) < 0 || !t.refresh) throw fault('izin');
    let jeton = '', kanal = null;
    try { jeton = await dpapi(t.refresh, true); } catch (e) { log('⚠ Google: ' + say(e)); }   // kilit calismasa da kisi disarida kalmaz, bir sonraki acilista yeniden sorulur
    if (t.scope.indexOf(G.YOUTUBE) >= 0) try { kanal = await g.channel(t.access); } catch (e) { log('⚠ Google: ' + e.message); }
    access = t;
    const same = !!(kanal && state.asil === kanal.id && state.md5);   // ayni hesap yeniden girdi: bilinenler gecerli
    keep({ giris: true, jeton, md5: same ? state.md5 : '', sent: same ? state.sent : '', taze: false, kapali: false, kanal, asil: kanal ? kanal.id : '', ekler: extras().filter((x) => !kanal || x.id !== kanal.id) });
    tell(T(kanal ? 'Giriş tamam.' : 'Giriş tamam. Bu hesapta YouTube kanalı bulunamadı; kanalın başka hesaptaysa Kanal ekle\'ye bas.'), 'ok');
    await sync(same ? 'acilis' : 'giris');
    if (!leaving) bindWaiting();
  });
  // Ikinci, ucuncu Google hesabi: kanali eklenir, ayarlarin ayni kopyasi orada da durur (hangi hesapla girilirse girilsin ayarlar gelsin)
  const addChannel = () => during('kanal', async () => {
    const t = await g.login(state.giris ? [G.DRIVE, G.YOUTUBE] : [G.YOUTUBE]);
    if (t.scope.indexOf(G.YOUTUBE) < 0) throw fault('izin');
    const c = await g.channel(t.access);
    if (!c) { tell(T('Bu Google hesabında YouTube kanalı bulunamadı.'), 'err'); return T('Bu Google hesabında YouTube kanalı bulunamadı.'); }
    if (state.giris && t.refresh && t.scope.indexOf(G.DRIVE) >= 0 && c.id !== state.asil) {
      const old = extras().find((x) => x.id === c.id), jeton = await dpapi(t.refresh, true);
      delete opened[c.id];
      keep({ ekler: extras().filter((x) => x.id !== c.id).concat({ id: c.id, jeton, md5: old ? old.md5 : '' }) });   // bir sonraki eslesmede oraya da yazilir
    }
    if (busy()) { keep({ kanal: c }); tell(T('Kanalın, süren iş bitince eklenecek.')); return ''; }
    st.bind(c); tell(''); setTimeout(() => sync('ara'), START_MS);
  });
  const extras = () => (Array.isArray(state.ekler) ? state.ekler : []);
  const patch = (id, x) => keep(id ? { ekler: extras().map((y) => (y.id === id ? Object.assign({}, y, x) : y)) } : x);
  const opened = {};   // ek hesaplarin gecici anahtarlari
  async function extraToken(x) {
    if (!opened[x.id] || opened[x.id].until <= Date.now()) opened[x.id] = await g.refresh(await dpapi(x.jeton, false));
    return opened[x.id].access;
  }
  // Bagli hesaplarin hepsi: ilki giris yapilan. Ulasilamayan ek hesap bu tur atlanir, izni kalkmis olan birakilir
  async function accounts() {
    const t = await token(), all = [{ id: '', t, f: await g.find(t), seen: state.md5, late: false }];
    for (const x of extras()) {
      try { const k = await extraToken(x); all.push({ id: x.id, t: k, f: await g.find(k), seen: x.md5, late: !!x.gec }); } catch (e) {
        delete opened[x.id];
        if (e.code === 'bitti') keep({ ekler: extras().filter((y) => y.id !== x.id) });
        log('⚠ Google: ' + e.message);
      }
    }
    return all.map((a) => Object.assign(a, { file: a.f ? a.f.md5 : '' }));
  }
  function bindWaiting() {
    const c = state.kanal;
    if (!c || busy()) return;
    keep({ kanal: null });
    const on = C.list().find((x) => x.on);
    if (!on || !C.same(on.info, c)) st.bind(c);
  }

  // ---------- esleme ----------
  const newest = (l) => l.filter((a) => a.f).sort((a, b) => String(b.f.t || '').localeCompare(String(a.f.t || '')))[0];
  const seenAll = (all) => all.forEach((a) => patch(a.id, { md5: a.file }));
  const level = (all, from) => all.every((a) => a.file === from.file);
  function arrive(d, all, from) {   // js/ayar.js panel yenilenirken yerine koyar
    fs.writeFileSync(path.join(Y.dir, 'google.gelen.json'), JSON.stringify({ ayar: d.ayar, profil: d.profil, kalan: P.HERE }), 'utf8');
    seenAll(all); keep({ taze: true, esit: level(all, from), kapali: false, t: Date.now() });
    leaving = true; tell(T('Ayarların geldi, panel yenileniyor.'), 'ok');
    setTimeout(() => root.location.reload(), 900);
  }
  async function read(a) {
    const d = P.open(await g.read(a.t, a.f.id), DIRS);
    if (!d) throw fault('bozuk'); if (d.yeni) throw fault('eski');
    return d;
  }
  async function store(all, text, now, hand) {
    if (hand) for (const a of all) if (a.f && a.file !== a.seen) fs.writeFileSync(path.join(Y.dir, `google.onceki${a.id && '.' + a.id}.json`), await g.read(a.t, a.f.id), 'utf8');   // ustune yazilan kopya bu bilgisayarda durur
    for (const a of all) {
      try { const w = await g.write(a.t, a.f ? a.f.id : '', text); patch(a.id, a.id ? { md5: w.md5, gec: false } : { md5: w.md5, sent: now, kapali: false, t: Date.now() }); } catch (e) {
        if (!a.id) throw e;
        patch(a.id, { gec: true }); log('⚠ Google: ' + e.message);   // sonraki turda yeniden denenir
      }
    }
  }
  // how: 'acilis' | 'ara' | 'giris' | 'yukle' | 'al' (son ikisi kisinin sectigi). Donus: true oldu, false su an yapilamadi
  async function sync(how) {
    if (working || leaving || !state.giris || !(state.jeton || access) || (state.kapali && how !== 'yukle' && how !== 'al')) return false;
    working = true;
    try {
      const ayar = Y.snapshot(), profil = C.saved(), now = hash(P.core(ayar, profil)), hand = how === 'yukle' || how === 'al';
      if (state.taze) { if (Y.came) keep({ sent: state.esit ? now : '', taze: false }); else keep({ md5: '', sent: '', taze: false }); }   // yerine konamadiysa Google'daki yeni kopya ezilmesin diye sorulur
      if (how === 'ara' && now === state.sent && extras().every((x) => x.md5 && !x.gec) && Date.now() - looked < LOOK_MS) return true;
      const all = await accounts();
      looked = Date.now();
      let act = hand ? how : P.decide({ copies: all, now, sent: state.sent, isFresh: P.fresh(ayar), first: how === 'giris' }), d = null;
      const from = newest(P.changed(all)) || newest(all);
      if (from && (act === 'sor' || (act === 'yukle' && !hand && P.fresh(ayar)))) {
        d = await read(from);
        if (act === 'yukle') { if (!P.fresh(d.ayar)) act = how === 'acilis' ? 'al' : 'sor'; }   // buradaki depo bosalmis: dolu kopya ezilmez
        else if (hash(P.core(d.ayar, d.profil)) === now) { seenAll(all); keep({ sent: level(all, from) ? now : '' }); tell(''); return true; }   // icerik zaten ayni
      }
      if (act === 'al' && !hand && how !== 'giris' && (touched || busy())) act = 'yeni';   // kisi calisirken panel yenilenmez
      if (act === 'al') {
        if (!from) throw fault('bos');
        d = d || await read(from);
        if (busy()) return false;
        arrive(d, all, from);
      } else if (act === 'yukle') {
        await store(all, P.build(ayar, profil, DIRS), now, hand);
        tell(how === 'giris' && P.fresh(ayar) ? T('Giriş tamam. Bu hesapta kayıtlı ayar yok; ayarların başka hesaptaysa çıkış yapıp onunla gir.') : '', 'ok');
      } else if (act === 'silindi') {
        shut(); tell(T('Google\'daki kopya silinmiş. Yeniden saklamak için "Şimdi kaydet"e bas.'), 'warn');
      } else if (act === 'ayni') { if (note[1] === 'err') tell(''); } else tell(T(act === 'yeni' ? 'Başka bilgisayarında değişen ayarların var. Almak için "Google\'dakini al"a bas.' : 'Google\'daki ayarlarla buradakiler farklı. Hangisi kalsın?'), 'warn');
      return true;
    } catch (e) {
      if (e.code === 'yetki') { access = null; Object.keys(opened).forEach((k) => delete opened[k]); }
      if (hand2(how) || e.code === 'bitti' || e.code === 'dolu') tell(say(e), 'err');
      if (e.code !== 'internet') log('⚠ Google: ' + e.message);
      return null;
    } finally { working = false; draw(); }
  }
  const shut = () => keep({ kapali: true, md5: '', sent: '', ekler: extras().map((x) => Object.assign({}, x, { md5: '', gec: false })) });
  const hand2 = (how) => how === 'yukle' || how === 'al' || how === 'giris';
  // Izin Google'da iptal edilmez: iptal, kisinin oteki bilgisayarlarindaki girisi de dusurur
  function out() {
    access = null; state = {}; Object.keys(opened).forEach((k) => delete opened[k]); try { fs.unlinkSync(FILE); } catch (e) { /* yok */ }
    tell(T('Çıkış yapıldı. Ayarların bu bilgisayarda duruyor.'));
  }
  async function wipe() {
    if (working) { tell(T('Süren iş bitince yeniden dene.'), 'err'); return; }
    working = true;
    try {
      const all = await accounts(), whole = all.length === extras().length + 1;
      for (const a of all) for (let f = a.f, n = 0; f && n < 10; f = await g.find(a.t), n++) await g.erase(a.t, f.id);
      shut();
      if (whole) tell(T('Google\'daki kopya silindi. Yeniden saklamak için "Şimdi kaydet"e bas.'), 'ok'); else tell(T('Bağlı hesaplardan birine ulaşılamadı, oradaki kopya duruyor. Biraz sonra yeniden sil.'), 'err');
    } catch (e) { tell(say(e), 'err'); } finally { working = false; }
  }

  // ---------- ekran ----------
  const when = () => (state.t ? `${T('Son kayıt')}: ${new Date(state.t).toLocaleString(root.ACI18N && root.ACI18N.lang === 'en' ? 'en' : 'tr', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}` : '');
  function draw() {
    const shut = locked(cfg, state), inside = !!(state.giris && state.jeton);
    $('g_kapi').style.display = shut ? 'flex' : 'none'; document.body.classList.toggle('kapida', shut);
    $('g_box').style.display = cfg.kimlik ? '' : 'none';
    $('g_ic').style.display = inside ? '' : 'none'; $('g_in').style.display = inside ? 'none' : '';
    ['g_in', 'g_gir'].forEach((id) => { $(id).textContent = T(waiting === 'giris' ? 'Vazgeç' : 'Google ile giriş yap'); });
    $('ch2_change').textContent = T(waiting === 'kanal' ? 'Vazgeç' : 'Kanal ekle'); $('ch2_first').textContent = $('ch2_change').textContent;
    $('g_son').textContent = inside ? (state.kapali ? T('Google\'da saklama kapalı') : when()) : '';
    ['g_stat', 'g_kstat'].forEach((id) => { $(id).className = 'jobstat ' + note[1]; $(id).textContent = note[0]; });
  }
  // Geri donusu zor dugmeler iki basista calisir
  function twice(id, job) { let sure = 0; const b = $(id); b.onclick = () => { if (sure) { clearTimeout(sure); sure = 0; b.textContent = T(b.dataset.ad); job(); return; } b.dataset.ad = b.dataset.ad || b.textContent; b.textContent = T('Emin misin?'); sure = setTimeout(() => { sure = 0; b.textContent = T(b.dataset.ad); }, SURE_MS); }; }
  $('g_in').onclick = $('g_gir').onclick = enter;
  $('ch2_change').onclick = $('ch2_first').onclick = addChannel;
  const later = (ok) => { if (ok === false && !leaving) tell(T('Süren iş bitince yeniden dene.'), 'err'); return ok; };
  $('g_kaydet').onclick = () => sync('yukle').then((ok) => { if (later(ok) && !leaving) tell(T('Ayarların Google\'da saklandı.'), 'ok'); });
  twice('g_al', () => sync('al').then(later)); twice('g_sil', wipe); twice('g_cik', out);
  // Kapi kapaliyken klavyeyle de arkadaki dugmelere gecilemez
  document.addEventListener('focusin', (e) => { if (locked(cfg, state) && !$('g_kapi').contains(e.target)) $('g_gir').focus(); }, true);
  root.ACHESAP = { addChannel, enter, locked: () => locked(cfg, state), sync };
  draw();
  setTimeout(() => { renewConfig(); bindWaiting(); sync('acilis'); }, START_MS);
  setInterval(() => { if (!busy()) { bindWaiting(); sync('ara'); } }, EVERY_MS);
})(typeof window !== 'undefined' ? window : globalThis);
