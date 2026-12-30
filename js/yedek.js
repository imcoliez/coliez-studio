// Tek tusla yedek: ayarlar, kapak tarzi, sohbetler, oyun kaydi, kedi ve kanallar tek dosyada. Baska bilgisayarda "Yedekten geri yukle" ile gelir.
// Geri yukleme panel yeniden acilirken, hicbir modul ayar okumadan yapilir (ayar.js'ten sonra, channels.js'ten once yuklenir):
// calisan panelin bellegindeki eski ayarlar yenilerin ustune yazilamaz. Once o anki durumun kopyasi alinir, tek tusla geri donulur.
(function (root) {
  'use strict';
  const KIND = 'coliez-studio-yedek', FORMAT = 1, MAX_BYTES = 60 * 1048576;
  const WAIT = 'yedek_bekleyen.json', BEFORE = 'yedek_oncesi.json';
  // Bu bilgisayara ya da acik Premiere projesine ait olanlar tasinmaz
  const LOCAL = ['coliezautocut_boot', 'coliezautocut_rolledback', 'coliezautocut_updcheck', 'coliezautocut_py', 'coliezautocut_h264enc2', 'coliez_profile_next', 'coliez_ayar_damga',
    'coliezautocut_backups', 'coliezautocut_levelseqs', 'coliezautocut_capseqs', 'coliezautocut_logocands', 'coliezautocut_logocands2'];
  const KEY = /^(?:coliez|ac_)[\w.:-]*$/, WHOLE_PATH = /^[A-Za-z]:[\\/]/;
  // Yalnizca bu adlar yazilir: dosya disaridan geldigi icin baska bir yola ('..' ya da calistirilabilir dosya) asla cikilmaz
  const FILES = /^(?:(?:k_[a-z0-9]{1,24}\/)?(?:avatar\.(?:jpg|jpeg|png|webp)|istatistik\.json|basliklar\.json)|profiller\/[a-z0-9]{1,24}\.json)$/;
  const json = (s) => { try { return JSON.parse(s); } catch (e) { return null; } };

  // Kayitlarin icindeki "C:\Users\ali\AppData\Local\ColiezAutoCut" yolu her bilgisayarda baskadir: isaretle saklanir.
  // Ic ice JSON'da ters bolu katlanir (\\, \\\\): isaret kac tane oldugunu da tutar
  const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const homeRe = (home) => new RegExp(home.split(/[\\/]+/).filter(Boolean).map(escapeRe).join('(\\\\{1,8}|/)'), 'gi');
  const pack = (text, home) => text.replace(homeRe(home), (m, sep) => `@@VERI${sep === '/' ? 0 : sep.length}@@`);
  const unpack = (text, home) => text.replace(/@@VERI(\d)@@/g, (m, n) => home.split(/[\\/]+/).filter(Boolean).join(+n ? '\\'.repeat(+n) : '/'));

  // ls: localStorage, home: ColiezAutoCut veri klasoru
  function make(ls, fs, path, home) {
    const chan = path.join(home, 'kanal'), dir = path.join(home, 'ayar'), at = (n) => path.join(dir, n);
    const keys = () => { const o = []; for (let i = 0; i < ls.length; i++) o.push(ls.key(i)); return o.filter((k) => KEY.test(k) && LOCAL.indexOf(k) < 0); };
    const names = (d) => { try { return fs.readdirSync(d); } catch (e) { return []; } };
    const files = () => names(chan).flatMap((n) => (/^(?:k_[a-z0-9]+|profiller)$/.test(n) ? names(path.join(chan, n)).map((x) => n + '/' + x) : [n])).filter((n) => FILES.test(n));
    const textual = (n) => /\.json$/.test(n);

    function collect(app, when) {
      const ayar = {}, dosya = {};
      keys().forEach((k) => { ayar[k] = pack(ls.getItem(k), home); });
      files().forEach((n) => {
        const b = fs.readFileSync(path.join(chan, n));
        dosya[n] = textual(n) ? { yazi: pack(b.toString('utf8'), home) } : { veri: b.toString('base64') };
      });
      return { tur: KIND, bicim: FORMAT, surum: app || '', tarih: when || Date.now(), ayar, dosya };
    }
    function write(to, data) { fs.mkdirSync(path.dirname(to), { recursive: true }); fs.writeFileSync(to + '.yeni', JSON.stringify(data), 'utf8'); fs.renameSync(to + '.yeni', to); }
    // Ayni gun ikinci yedek ilkinin ustune yazilmaz. Donus: dosyanin yolu
    function save(folder, app, when) {
      const d = new Date(when || Date.now()), two = (n) => String(n).padStart(2, '0'), base = `Coliez Studio yedek ${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
      let to = path.join(folder, base + '.json');
      for (let n = 2; fs.existsSync(to); n++) to = path.join(folder, `${base} (${n}).json`);
      write(to, collect(app, d.getTime()));
      return to;
    }
    // Dosyayi okur ve denetler. Donus: {data, info} ya da {error: 'okunamadi' | 'baska' | 'yeni'}
    function read(file) {
      let d = null;
      try { if (fs.statSync(file).size > MAX_BYTES) return { error: 'baska' }; d = json(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '')); } catch (e) { return { error: 'okunamadi' }; }
      if (!d || d.tur !== KIND || !d.ayar || typeof d.ayar !== 'object') return { error: 'baska' };
      if (!(d.bicim <= FORMAT)) return { error: 'yeni' };
      const ayar = {}, dosya = {};
      Object.keys(d.ayar).forEach((k) => { if (KEY.test(k) && LOCAL.indexOf(k) < 0 && typeof d.ayar[k] === 'string') ayar[k] = d.ayar[k]; });
      Object.keys(d.dosya || {}).forEach((n) => { const x = d.dosya[n]; if (FILES.test(n) && x && typeof (textual(n) ? x.yazi : x.veri) === 'string') dosya[n] = x; });
      if (!Object.keys(ayar).length) return { error: 'baska' };
      const c = json(ayar.coliez_channel_info || 'null');
      return { data: { tur: KIND, bicim: FORMAT, surum: String(d.surum || ''), tarih: +d.tarih || 0, ayar, dosya }, info: { when: +d.tarih || 0, channel: (c && (c.ad || c.kulp)) || '' } };
    }
    // Panel yeniden acilinca yuklenecek; o anki durum once saklanir
    function plan(data, app) {
      write(at(BEFORE), collect(app));
      write(at(WAIT), data);
    }
    const undoable = () => { const r = read(at(BEFORE)); return r.data ? r.data : null; };

    function fill(data) {
      const mine = {};
      for (let i = 0; i < ls.length; i++) { const k = ls.key(i); mine[k] = ls.getItem(k); }
      const clear = () => Object.keys(mine).forEach((k) => { if (KEY.test(k) && LOCAL.indexOf(k) < 0) ls.removeItem(k); });
      try {
        clear();
        Object.keys(data.ayar).forEach((k) => {
          const v = unpack(data.ayar[k], home);
          if (!WHOLE_PATH.test(v) || fs.existsSync(v)) ls.setItem(k, v);   // oteki bilgisayarin klasoru burada yoksa hazir hali kalir
        });
      } catch (e) {   // depo doldu: hicbir sey degismemis gibi olur
        Object.keys(data.ayar).forEach((k) => ls.removeItem(k));
        Object.keys(mine).forEach((k) => ls.setItem(k, mine[k]));
        throw e;
      }
    }
    function put(data) {
      files().forEach((n) => { if (!data.dosya[n]) try { fs.unlinkSync(path.join(chan, n)); } catch (e) { /* kullanimda: durur */ } });
      Object.keys(data.dosya).forEach((n) => {
        const to = path.join(chan, n), x = data.dosya[n];
        fs.mkdirSync(path.dirname(to), { recursive: true });
        fs.writeFileSync(to + '.yeni', textual(n) ? unpack(x.yazi, home) : Buffer.from(x.veri, 'base64'));
        fs.renameSync(to + '.yeni', to);
      });
    }
    // Panel acilirken bir kez. Donus: {ok, moved, error}
    function boot() {
      if (!fs.existsSync(at(WAIT))) return { ok: true };
      const r = read(at(WAIT));
      fs.unlinkSync(at(WAIT));   // once silinir: yuklerken takilirsa her acilista yeniden denenmesin
      if (!r.data) return { ok: false, error: r.error };
      try { fill(r.data); } catch (e) { return { ok: false, error: e.message }; }
      try { put(r.data); } catch (e) { return { ok: false, moved: true, error: e.message }; }
      return { ok: true, moved: true };
    }
    return { collect, save, read, plan, undoable, boot };
  }

  const api = { make, pack, unpack, LOCAL, FILES };
  if (typeof module !== 'undefined' && module.exports && typeof window === 'undefined') { module.exports = api; return; }
  try {
    const path = require('path'), la = process.env.LOCALAPPDATA || path.join(require('os').homedir(), 'AppData', 'Local');
    const me = make(root.localStorage, require('fs'), path, path.join(la, 'ColiezAutoCut'));
    let state = { ok: true };
    try { state = me.boot(); } catch (e) { state = { ok: false, error: e.message }; }
    root.ACYEDEK = Object.assign(me, { state });
  } catch (e) { /* yedek calismasa da panel acilir */ }

  // ---------- Ayarlar sayfasi ----------
  root.document.addEventListener('DOMContentLoaded', () => {
    const A = root.ACF, Y = root.ACYEDEK, box = root.document.getElementById('yd_box');
    if (!A || !Y || !box) return;
    const { $, T, log } = A, stat = (text, cls) => { $('yd_stat').className = 'jobstat' + (cls ? ' ' + cls : ''); $('yd_stat').textContent = text; };
    const WHY = { okunamadi: 'Dosya okunamadı.', baska: 'Bu dosya bir Coliez Studio yedeği değil.', yeni: 'Bu yedek daha yeni bir sürümden. Önce programı güncelle.' };
    const busy = () => A.isBusy() || [root.ACALL, root.ACBATCH, root.ACSTUDIO, root.ACBOT && { isRunning: root.ACBOT.running }].some((x) => !!(x && x.isRunning && x.isRunning()));
    const day = (t) => new Date(t).toLocaleString(root.ACI18N && root.ACI18N.lang === 'en' ? 'en-GB' : 'tr-TR', { dateStyle: 'long', timeStyle: 'short' });
    const guard = (fn) => () => { if (busy()) return stat(T('Önce çalışan iş bitsin.'), 'err'); try { fn(); } catch (e) { log('⚠ ' + e.message); stat(T('Olmadı') + ': ' + e.message, 'err'); } };
    let picked = null;
    const ask = (data, text) => { picked = data; $('yd_text').textContent = text; $('yd_ask').style.display = data ? '' : 'none'; };
    $('yd_save').onclick = guard(() => {
      ask(null, '');
      const f = Y.save(A.desktopDir(), A.VERSION);
      log('✔ ' + T('Yedek alındı') + ': ' + f);
      stat('✔ ' + T('Yedek masaüstüne kondu') + ': ' + require('path').basename(f), 'ok');
    });
    $('yd_load').onclick = guard(() => {
      const r = root.cep.fs.showOpenDialogEx(false, false, T('Yedek dosyanı seç'), A.desktopDir(), ['json']), raw = r && r.data && r.data[0];
      if (!raw) return;
      const got = Y.read(/^file:\/{2,3}/.test(raw) ? decodeURIComponent(String(raw).replace(/^file:\/{2,3}/, '')) : String(raw));
      stat('');
      if (got.error) { ask(null, ''); return stat(T(WHY[got.error]), 'err'); }
      ask(got.data, [got.info.channel, got.info.when ? day(got.info.when) : ''].filter(Boolean).join(' · '));
    });
    const swap = (data) => { stat(T('Yükleniyor, panel yeniden açılıyor')); Y.plan(data, A.VERSION); setTimeout(() => root.location.reload(), 600); };
    $('yd_yes').onclick = guard(() => { if (picked) { const d = picked; ask(null, ''); swap(d); } });
    $('yd_no').onclick = () => ask(null, '');
    $('yd_undo').onclick = guard(() => { const d = Y.undoable(); if (d) swap(d); });
    $('yd_undo').style.display = Y.undoable() ? '' : 'none';
    ask(null, '');
    if (Y.state.moved) { log((Y.state.ok ? '✔ ' : '⚠ ') + T('Yedek yüklendi') + (Y.state.error ? ': ' + Y.state.error : '')); stat('✔ ' + T('Yedek yüklendi'), 'ok'); }
    else if (!Y.state.ok) { log('⚠ ' + T('Yedek yüklenemedi, ayarların olduğu gibi duruyor.') + ' ' + (Y.state.error || '')); stat(T('Yedek yüklenemedi, ayarların olduğu gibi duruyor.'), 'err'); }
  });
})(typeof window === 'undefined' ? {} : window);
