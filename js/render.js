// Bitmis videoyu render alma: Premiere'in kendi H.264 ayariyla cikarir, dosyayi denetler, sesi YouTube seviyesine getirir.
(function (root) {
  'use strict';
  const LUFS = -14, PEAK = -1, RANGE = 11, OK_NEAR = 0.7;
  const H264 = '48323634';     // "H264": hazir ayar klasorunun adi bununla biter
  const WANT = [/^01 - .*high bitrate\.epr$/i, /^00 - .*high bitrate\.epr$/i, /high bitrate\.epr$/i, /^high quality 1080 hd\.epr$/i, /^youtube 1080p hd\.epr$/i, /medium bitrate\.epr$/i];
  // dirs: [{dir, files}] -> en uygun hazir ayarin yolu ya da ''
  function choosePreset(dirs, join) {
    const h = dirs.filter((d) => d.dir.toUpperCase().endsWith('_' + H264));
    for (const re of WANT) for (const d of h) { const f = d.files.find((x) => re.test(x)); if (f) return join(d.dir, f); }
    return '';
  }
  // ffmpeg loudnorm olcumu (stderr'deki son JSON)
  function parseLoud(text) {
    const m = String(text).match(/\{[^{}]*"input_i"[^{}]*\}/g);
    try { const o = JSON.parse(m[m.length - 1]); return isFinite(+o.input_i) ? o : null; } catch (e) { return null; }
  }
  const parseBlack = (text) => { const out = []; String(text).replace(/black_start:([\d.]+) black_end:([\d.]+)/g, (m, a, b) => { out.push([+a, +b]); return m; }); return out; };
  // Bastaki ve sondaki karartma siyah bosluk sayilmaz
  const EDGE = 4, BLACK_MIN = 1;
  const badBlack = (list, dur) => list.filter(([a, b]) => b - a >= BLACK_MIN && a > EDGE && b < dur - EDGE);

  // ---------- kalite ve fps secimi ----------
  // Hazir ayar dosyasi (.epr) duz XML'dir. "Kaynakla ayni" kutulari tek sayinin bitleridir: boy, fps, alan, oran, standart, profil, seviye.
  const TICKS = 254016000000, SIZE = 1, FPS = 4, LEVEL = 64;
  const SIDES = [720, 1080, 1440, 2160], RATES = [30, 60];
  const MBIT = { 720: [8, 11], 1080: [14, 20], 1440: [24, 34], 2160: [45, 65] };   // [30, 60 fps]; YouTube'un tavsiyesinin biraz ustu
  const even = (n) => Math.round(n / 2) * 2;
  // seq: {w, h, fps}; side/fps: 0 = videonunki. Donus: {w, h, fps, side, mbit, sized, timed}
  function plan(seq, side, fps) {
    const short = Math.min(seq.w, seq.h), to = SIDES.indexOf(+side) >= 0 ? +side : 0, k = to ? to / short : 1, rate = RATES.indexOf(+fps) >= 0 ? +fps : 0;
    const sized = !!to && to !== short, timed = !!rate && Math.abs(rate - seq.fps) > 0.1, now = to || short, near = SIDES.reduce((a, b) => (Math.abs(b - now) < Math.abs(a - now) ? b : a));
    return { w: sized ? even(seq.w * k) : seq.w, h: sized ? even(seq.h * k) : seq.h, fps: timed ? rate : seq.fps, side: now, mbit: MBIT[near][(timed ? rate : seq.fps) > 40 ? 1 : 0], sized, timed };
  }
  // Premiere'in ikili alana koydugu dogrulama sayisi: her baytin CRC32'sinin son bayti yan yana. Uymazsa Premiere ayari hic kabul etmez
  function checksum(bytes) {
    let n = 0;
    for (const b of bytes) {
      let c = (b ^ 0xff) >>> 0;
      c = (0xffffff00 | c) >>> 0;
      for (let i = 0; i < 8; i++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1;
      n = n * 256 + ((~c >>> 0) & 255);
    }
    return n;
  }
  // Hazir ayarin metnine secimi yazar; beklenen satir bulunamazsa '' (o zaman Premiere'in kendi ayari oldugu gibi kullanilir)
  function patch(xml, p) {
    let ok = true, s = String(xml);
    const set = (name, tag, val) => {
      const i = s.indexOf(`<ParamIdentifier>${name}</ParamIdentifier>`), a = s.lastIndexOf('<ExporterParam ', i), b = s.indexOf('</ExporterParam>', i);
      const part = i > 0 && a > 0 && b > 0 ? s.slice(a, b) : '', re = new RegExp(`(<${tag}(?: [^>]*)?>)[^<]*(</${tag}>)`);
      if (!re.test(part)) { ok = false; return ''; }
      const old = part.match(new RegExp(`<${tag}(?: [^>]*)?>([^<]*)<`))[1];
      if (val !== undefined) s = s.slice(0, a) + part.replace(re, `$1${val}$2`) + s.slice(b);
      return old;
    };
    const put = (name, val) => { set(name, 'ParamValue', val); set(name, 'ParamIsDisabled', 'false'); };
    set('ADBEVideoTargetBitrate', 'ParamValue', `${p.mbit}.`); set('ADBEVideoMaxBitrate', 'ParamValue', `${Math.round(p.mbit * 1.3)}.`);
    const high = p.w * p.h * p.fps > 3840 * 2160 * 31;     // 4K 60: seviye 5.1 yetmez
    if (p.sized || p.timed || high) {
      let bits = Buffer.from(set('ADBEVideoMatchSource', 'ParamArbData') || '', 'base64');
      if (bits.length !== 4) return '';
      bits = bits.readInt32LE(0) & ~((p.sized ? SIZE : 0) | (p.timed ? FPS : 0) | (high ? LEVEL : 0));
      const out = Buffer.alloc(4); out.writeInt32LE(bits, 0);
      set('ADBEVideoMatchSource', 'ParamArbData', out.toString('base64'));
      s = s.replace(/(<ParamArbData[^>]*Checksum=")\d+("[^>]*>)([^<]*)(?=<)/g, (m, a, b, v) => (v === out.toString('base64') ? a + checksum(out) + b + v : m));
      if (p.sized) { put('ADBEVideoWidth', p.w); put('ADBEVideoHeight', p.h); }
      if (p.timed) put('ADBEVideoFPS', Math.round(TICKS / p.fps));
      if (high) put('ADBEVideoMPEGProfileLevel', 52);
    }
    return ok ? s : '';
  }

  // Cikan video istenen boyda ve fps'te mi (v: olculen {w, h, fps}); olculemeyen deger sorun sayilmaz
  const asked = (v, p) => (!v.w || !v.h || (Math.abs(v.w - p.w) <= 2 && Math.abs(v.h - p.h) <= 2)) && (!v.fps || Math.abs(v.fps - p.fps) < 0.6);
  const api = { asked, plan, patch, checksum, SIDES, RATES, choosePreset, parseLoud, parseBlack, badBlack };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  const A = root.ACF, U = root.ACTOOLS_UI;
  if (!A || !U || typeof document === 'undefined') return;
  const fs = require('fs'), path = require('path'), { $, T, log, fmt } = A;
  const DAY = 24 * 3600 * 1000, GB = 1e9, BYTES_SEC = 2.2e6, QUICK_FAIL = 15000;   // saniye basina en cok yer (~16 Mbit + ses duzeltme kopyasi)

  function presetPath() {
    let app = '';
    try { app = decodeURIComponent(root.__adobe_cep__.getSystemPath('hostApplication')).replace(/^file:\/\//, '').replace(/^\/([A-Za-z]:)/, '$1'); } catch (e) { /* asagida bos kalir */ }
    const base = path.join(path.dirname(app), 'MediaIO', 'systempresets');
    let dirs = [];
    try { dirs = fs.readdirSync(base).map((d) => ({ dir: d, files: (() => { try { return fs.readdirSync(path.join(base, d)); } catch (e) { return []; } })() })); } catch (e) { /* klasor yok */ }
    const p = choosePreset(dirs, path.join);
    if (!p) throw new Error(T('Premiere\'in hazır H.264 ayarı bulunamadı.'));
    return path.join(base, p);
  }
  async function freeSpace(dir) {
    const r = await A.runProc('powershell.exe', ['-NoProfile', '-Command', `(New-Object IO.DriveInfo '${path.parse(dir).root.replace(/'/g, '')}').AvailableFreeSpace`], { timeout: 20000 });
    const n = parseInt(String(r.text).trim(), 10);
    return n > 0 ? n : Infinity;   // okunamadi: render engellenmez
  }
  const freeName = (dir, name) => { for (let k = 1; ; k++) { const f = path.join(dir, `${name}${k > 1 ? ' ' + k : ''}.mp4`); if (!fs.existsSync(f)) return f; } };
  const last = (t) => String(t || '').trim().split(/\r?\n/).pop();

  // Goruntu aynen kopyalanir, yalnizca ses yeniden yazilir. Basarisiz olursa Premiere'in dosyasi oldugu gibi kalir
  async function master(file, dur) {
    const ff = A.ffmpegPath(), say = (t) => { $('info').textContent = t; };
    say(T('Render denetleniyor: ses seviyesi'));
    const [m, b] = await Promise.all([
      A.runProc(ff, ['-hide_banner', '-nostats', '-i', file, '-vn', '-af', `loudnorm=I=${LUFS}:TP=${PEAK}:LRA=${RANGE}:print_format=json`, '-f', 'null', '-'], { keep: 6000 }),
      A.runProc(ff, ['-hide_banner', '-nostats', '-hwaccel', 'auto', '-skip_frame', 'noref', '-i', file, '-an', '-vf', `scale=320:-2,blackdetect=d=${BLACK_MIN}:pix_th=0.06`, '-f', 'null', '-'], { keep: 20000 })]);
    if (A.isCancelled()) throw new Error(T('İptal edildi.'));
    const black = badBlack(parseBlack(b.text), dur), l = parseLoud(m.text);
    for (const x of black) log(`⚠ ${fmt(x[0])} - ${fmt(x[1])}: ${T('render alınan videoda ekran siyah, bir bak.')}`);
    if (!l || +l.input_i < -60 || (Math.abs(+l.input_i - LUFS) < OK_NEAR && +l.input_tp <= PEAK + 0.3)) return { black };
    say(T('Ses YouTube seviyesine getiriliyor'));
    const tmp = file.replace(/\.mp4$/i, '.ses.tmp.mp4');
    const af = `loudnorm=I=${LUFS}:TP=${PEAK}:LRA=${RANGE}:measured_I=${l.input_i}:measured_TP=${l.input_tp}:measured_LRA=${l.input_lra}:measured_thresh=${l.input_thresh}:offset=${l.target_offset}:linear=true,aresample=48000`;
    const r = await A.runProc(ff, ['-y', '-v', 'error', '-i', file, '-map', '0:v:0', '-map', '0:a:0', '-c:v', 'copy', '-af', af, '-c:a', 'aac', '-b:a', '320k', '-movflags', '+faststart', tmp], { keep: 4000 });
    A.probeAgain(tmp);
    const okLen = r.code === 0 && fs.existsSync(tmp) && Math.abs((await A.probeMedia(tmp)).duration - dur) < 1.5;
    if (okLen && !A.isCancelled()) { fs.renameSync(tmp, file); log(`✔ ${T('Render sesi')}: ${(+l.input_i).toFixed(1)} → ${LUFS} LUFS`); return { black, from: +l.input_i }; }
    try { fs.unlinkSync(tmp); } catch (e) { /* olusmamis */ }
    if (A.isCancelled()) throw new Error(T('İptal edildi.'));
    log('⚠ ' + T('Ses seviyesi ayarlanamadı, Premiere\'in çıkardığı dosya olduğu gibi bırakıldı: ') + last(r.text));
    return { black };
  }

  // Acik (ya da kimligi verilen) sequence'i render alir -> {file, dur, black}
  const KEY = 'coliez_kayit';
  const picks = () => ({ side: +$('ex_side').value || 0, fps: +$('ex_fps').value || 0 });
  // Secimle hazirlanan ayar dosyasi; hazirlanamazsa Premiere'in kendi ayari
  function myPreset(base, p) {
    try {
      const x = patch(fs.readFileSync(base, 'utf8'), p);
      if (x) { const f = path.join(A.outDir(), 'coliez_kayit.epr'); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, x, 'utf8'); return f; }
    } catch (e) { /* asagida */ }
    log('ℹ ' + T('Kalite ayarı bu Premiere sürümünde uygulanamadı, Premiere\'in kendi yüksek kalite ayarı kullanılıyor.'));
    return base;
  }
  async function render(seqId) {
    if (seqId) await A.ensureSeq(seqId);
    const info = await U.seqInfo(), base = presetPath(), name = A.baseVideoName(info.name) || info.name;
    let src = '';
    try { src = ((JSON.parse(String(await A.evalJSX('toolTrackClips("a",0)'))).clips || []).find((c) => c.media) || {}).media || ''; } catch (e) { /* kaynaksiz da olur */ }
    const dir = A.videoDir(info.name, 'Video', src), fm = JSON.parse(String(await A.evalJSX('getSeqFormat()'))), pk = picks(), want = plan({ w: +fm.w || 1920, h: +fm.h || 1080, fps: +fm.fps || info.fps || 30 }, pk.side, pk.fps), need = info.end * Math.max(BYTES_SEC, want.mbit * 1.3e6 / 8 * 2);
    if ((await freeSpace(dir)) < need) throw new Error(`${T('Diskte yer yok: render için gereken yer yaklaşık')} ${Math.ceil(need / GB)} GB.`);
    const safe = String(name).replace(/[<>:"/\\|?*%\x00-\x1f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || 'video', out = freeName(dir, safe), t0 = Date.now();
    log(`${T('Render alınıyor')}: ${path.basename(out)} (${fmt(info.end)})...`);
    log(`${T('Kalite')}: ${want.w}x${want.h}, ${Math.round(want.fps * 100) / 100} fps`);
    const preset = myPreset(base, want), tick = setInterval(() => { $('info').textContent = `${T('Render alınıyor')}: ${fmt((Date.now() - t0) / 1000)} ${T('geçti')}`; }, 1000);
    try {
      const go = async (file) => { const raw = String(await A.evalJSXTimeout('toolRender(' + JSON.stringify({ seqId: info.seqId, out, preset: file }) + ')', DAY)), q = raw.split('|'); return q[0] === 'OK' ? '' : q.slice(1).join(' ') || raw; };
      let bad = await go(preset);
      // ileride Premiere bizim ayari kabul etmezse (hemen hata verirse) kendi ayariyla bir kez daha denenir
      if (bad && preset !== base && !A.isCancelled() && Date.now() - t0 < QUICK_FAIL) { log('ℹ ' + T('Seçtiğin kalite kabul edilmedi, Premiere\'in kendi ayarıyla deneniyor.')); bad = await go(base); }
      if (bad) throw new Error(bad);
    } finally { clearInterval(tick); }
    A.probeAgain(out);      // ayni adla daha once render alinmis olabilir
    const got = await A.probeMedia(out);
    if (!got.video || Math.abs(got.duration - info.end) > 2) throw new Error(`${T('Render yarım kaldı')}: ${fmt(got.duration || 0)} / ${fmt(info.end)}`);
    if (!asked(got.video, want)) log('⚠ ' + T('Video çıktı ama seçtiğin kalitede değil: ') + `${got.video.w}x${got.video.h}, ${got.video.fps} fps`);
    const m = await master(out, got.duration);
    log(`✔ ${T('Render hazır')} (${fmt((Date.now() - t0) / 1000)}): ${out}`);
    return { file: out, dur: got.duration, black: m.black };
  }
  // Secim kutulari: 'Önerilen' videonun kendi boyu ve fps'i, altinda ne oldugu yazar
  async function hint() {
    let t = T('Önerilen: videonun kendi boyu ve fps\'i, YouTube\'a uygun kalitede.');
    try {
      const f = JSON.parse(String(await A.evalJSX('getSeqFormat()')));
      if (+f.w && +f.h && +f.fps) { const p = plan({ w: +f.w, h: +f.h, fps: +f.fps }, 0, 0); t = `${T('Bu video için önerilen')}: ${p.side}p, ${Math.round(p.fps)} fps`; }
    } catch (e) { /* acik video yok */ }
    $('ex_hint').textContent = t;
  }
  try { const s = JSON.parse(localStorage.getItem(KEY) || '{}'); if (SIDES.indexOf(+s.side) >= 0) $('ex_side').value = String(s.side); if (RATES.indexOf(+s.fps) >= 0) $('ex_fps').value = String(s.fps); } catch (e) { /* bozuk kayit: onerilen */ }
  ['ex_side', 'ex_fps'].forEach((id) => { $(id).onchange = () => { try { localStorage.setItem(KEY, JSON.stringify(picks())); } catch (e) { /* yok say */ } }; $(id).addEventListener('focus', hint); });
  hint(); window.addEventListener('focus', hint);
  root.ACRENDER = Object.assign({ render, presetPath }, api);
})(typeof window !== 'undefined' ? window : globalThis);
