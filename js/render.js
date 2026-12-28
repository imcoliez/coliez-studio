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

  const api = { choosePreset, parseLoud, parseBlack, badBlack };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  const A = root.ACF, U = root.ACTOOLS_UI;
  if (!A || !U || typeof document === 'undefined') return;
  const fs = require('fs'), path = require('path'), { $, T, log, fmt } = A;
  const DAY = 24 * 3600 * 1000, GB = 1e9, BYTES_SEC = 2.2e6;   // saniye basina en cok yer (~16 Mbit + ses duzeltme kopyasi)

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
  async function render(seqId) {
    if (seqId) await A.ensureSeq(seqId);
    const info = await U.seqInfo(), preset = presetPath(), name = A.baseVideoName(info.name) || info.name;
    let src = '';
    try { src = ((JSON.parse(String(await A.evalJSX('toolTrackClips("a",0)'))).clips || []).find((c) => c.media) || {}).media || ''; } catch (e) { /* kaynaksiz da olur */ }
    const dir = A.videoDir(info.name, 'Video', src), need = info.end * BYTES_SEC;
    if ((await freeSpace(dir)) < need) throw new Error(`${T('Diskte yer yok: render için gereken yer yaklaşık')} ${Math.ceil(need / GB)} GB.`);
    const safe = String(name).replace(/[<>:"/\\|?*%\x00-\x1f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || 'video', out = freeName(dir, safe), t0 = Date.now();
    log(`${T('Render alınıyor')}: ${path.basename(out)} (${fmt(info.end)})...`);
    const tick = setInterval(() => { $('info').textContent = `${T('Render alınıyor')}: ${fmt((Date.now() - t0) / 1000)} ${T('geçti')}`; }, 1000);
    try {
      const raw = String(await A.evalJSXTimeout('toolRender(' + JSON.stringify({ seqId: info.seqId, out, preset }) + ')', DAY)), q = raw.split('|');
      if (q[0] !== 'OK') throw new Error(q.slice(1).join(' ') || raw);
    } finally { clearInterval(tick); }
    A.probeAgain(out);      // ayni adla daha once render alinmis olabilir
    const got = await A.probeMedia(out);
    if (!got.video || Math.abs(got.duration - info.end) > 2) throw new Error(`${T('Render yarım kaldı')}: ${fmt(got.duration || 0)} / ${fmt(info.end)}`);
    const m = await master(out, got.duration);
    log(`✔ ${T('Render hazır')} (${fmt((Date.now() - t0) / 1000)}): ${out}`);
    return { file: out, dur: got.duration, black: m.black };
  }
  root.ACRENDER = Object.assign({ render, presetPath }, api);
})(typeof window !== 'undefined' ? window : globalThis);
