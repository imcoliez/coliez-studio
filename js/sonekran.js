// Video sonu ekrani: videonun son saniyelerinin ustune, YouTube'un "siradaki video" ve "abone ol" kutulari icin hazir yer cizer.
// Video uzamaz ve hicbir sey kaymaz: yari saydam bir katman son saniyelerin ustune konur. Kutulari YouTube Studio'da kisi kendi yerlestirir.
(function (root) {
  'use strict';
  const MIN = 5, MAX = 15, SHORTEST = 25;   // YouTube 5-20 sn ve en az 25 saniyelik video ister; 20 sn izleyene uzun geliyor
  const FADE = 0.5, VER = 4, RATE = 30, FONT = '"Segoe UI",Arial,sans-serif';

  // Donus: katmanin baslangici ve suresi; video cok kisaysa null. Baslangic kareye oturur
  function plan(end, want, fps) {
    if (!(end >= SHORTEST)) return null;
    const dur = Math.max(MIN, Math.min(MAX, +want || MAX, Math.floor(end / 2))), f = fps > 0 ? fps : 30, at = Math.round((end - dur) * f) / f;
    return { at, dur: Math.floor((end - at) * 100) / 100 };
  }
  // 16:9 iki video kutusu yan yana, altinda abone dairesi. Alt serit altyaziya kalir
  function layout(w, h) {
    const bw = Math.min(w * 0.37, h * 0.42 * 16 / 9), bh = bw * 9 / 16, gap = w * 0.06, x = (w - 2 * bw - gap) / 2, y = h * 0.17, r = h * 0.1;
    return { boxes: [{ x, y, w: bw, h: bh }, { x: x + bw + gap, y, w: bw, h: bh }], sub: { x: w / 2, y: y + bh + h * 0.045 + r, r } };
  }
  // Sade gorunum: koyu gri zemin, ortada muzigin vurusuyla parlayan yumusak bir isik. Oyun arkada cok hafif gorunur.
  // beat: o anki vurus, 0-1
  const INK = '#101216', PAPER = '#f6f4ef';
  function backdrop(c, w, h, beat) {
    const g = c.createLinearGradient(0, 0, 0, h), l = c.createRadialGradient(w / 2, h * 0.42, 0, w / 2, h * 0.42, w * 0.62), a = 0.1 + 0.11 * beat;
    g.addColorStop(0, 'rgba(20,22,27,.95)'); g.addColorStop(1, 'rgba(11,12,15,.95)');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    l.addColorStop(0, `rgba(246,244,239,${a})`); l.addColorStop(0.55, `rgba(246,244,239,${a * 0.28})`); l.addColorStop(1, 'rgba(246,244,239,0)');
    c.fillStyle = l; c.fillRect(0, 0, w, h);
  }
  function frameOf(c, b, q, out) {
    const x = b.x - out, y = b.y - out, w = b.w + 2 * out, h = b.h + 2 * out, r = q + out;
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  // Acik renk etiket ustunde koyu, kalin yazi: arkada ne oynarsa oynasin okunur. x: ortasi (align 'left' ise sol kenari)
  function tag(c, text, x, y, u, room, align) {
    const pad = 30 * u, tall = 78 * u;
    let size = Math.round(48 * u), wide;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    for (;; size--) { c.font = `800 ${size}px ${FONT}`; wide = c.measureText(text).width; if (wide + 2 * pad <= room || size <= 12) break; }
    wide = Math.min(room, wide + 2 * pad);
    const left = align === 'left' ? x : x - wide / 2;
    frameOf(c, { x: left, y: y - tall / 2, w: wide, h: tall }, 16 * u, 0);
    c.fillStyle = PAPER; c.fill();
    c.fillStyle = INK; c.fillText(text, left + wide / 2, y + size * 0.04, wide - pad);
  }
  // Yerinden oynamayan kisim (kutular, yazilar) bir kez cizilir
  function still(c, w, h, labels) {
    const L = layout(w, h), u = h / 1080;
    c.clearRect(0, 0, w, h);
    c.strokeStyle = PAPER; c.lineWidth = 5 * u;
    L.boxes.forEach((b, i) => {
      frameOf(c, b, 14 * u, 0); c.fillStyle = 'rgba(0,0,0,.45)'; c.fill(); c.stroke();
      tag(c, labels[i], b.x + b.w / 2, b.y - 64 * u, u, b.w);
    });
    c.beginPath(); c.arc(L.sub.x, L.sub.y, L.sub.r, 0, 7); c.fillStyle = 'rgba(0,0,0,.45)'; c.fill(); c.stroke();
    tag(c, labels[2], L.sub.x + L.sub.r + 36 * u, L.sub.y, u, w * 0.3, 'left');
  }
  // layer: still() ile cizilmis tuval. Vurusta cercevelerin disinda ikinci bir ince cizgi acilip soner
  function draw(c, w, h, layer, beat) {
    beat = beat || 0;
    const L = layout(w, h), u = h / 1080;
    c.clearRect(0, 0, w, h);
    backdrop(c, w, h, beat);
    c.drawImage(layer, 0, 0);
    if (beat < 0.02) return;
    const out = (8 + 12 * beat) * u;
    c.strokeStyle = `rgba(246,244,239,${0.75 * beat})`; c.lineWidth = 4 * u;
    L.boxes.forEach((b) => { frameOf(c, b, 14 * u, out); c.stroke(); });
    c.beginPath(); c.arc(L.sub.x, L.sub.y, L.sub.r + out, 0, 7); c.stroke();
  }

  const api = { plan, layout, still, draw, RATE };
  if (typeof module !== 'undefined' && module.exports && typeof window === 'undefined') { module.exports = api; return; }
  root.ACSONEKRAN = api;
  const A = root.ACF, U = root.ACTOOLS_UI, go = root.document.getElementById('se_go');
  if (!A || !U || !go) return;
  const { $, T } = A, fs = require('fs'), path = require('path'), os = require('os');
  const DIR = path.join(process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local'), 'ColiezAutoCut', 'panel');   // timeline'da kullanilir: silinmez
  const M = root.ACSONMUZIK, OWN_KEY = 'coliezautocut_sonmuzik', SR = M.SR;
  const labels = () => [T('Sıradaki video'), T('Bunu da izle'), T('Abone ol')];
  const ownFile = () => { try { return localStorage.getItem(OWN_KEY) || ''; } catch (e) { return ''; } };
  M.NAMES.forEach((k) => { const o = root.document.createElement('option'); o.value = k; o.textContent = T(M.SONGS[k].ad); $('se_music').insertBefore(o, $('se_music').querySelector('[value="kendi"]')); });
  function showOwn() { const f = ownFile(); $('se_ownrow').style.display = $('se_music').value === 'kendi' ? '' : 'none'; $('se_ownname').textContent = f ? path.basename(f) : T('seçilmedi'); }

  // ---------- muzik ----------
  async function decode(file, args, what) {
    const tmp = path.join(DIR, what + '_' + process.pid + '.raw');
    fs.mkdirSync(DIR, { recursive: true });
    try {
      const r = await A.runProc(A.ffmpegPath(), ['-y', '-v', 'error'].concat(args[0], ['-i', file, '-vn', '-sn', '-dn'], args[1], ['-f', 's16le', tmp]));
      if (r.code !== 0 || !fs.existsSync(tmp)) throw new Error(T('Müzik dosyası okunamadı.') + ' ' + String(r.text || '').slice(-160));
      const b = fs.readFileSync(tmp), x = new Float32Array(b.length >> 1);
      for (let i = 0; i < x.length; i++) x[i] = b.readInt16LE(i * 2) / 32768;
      return x;
    } finally { try { fs.unlinkSync(tmp); } catch (e) { /* yok */ } }
  }
  // Kisinin dosyasinin en vurucu yeri. Kisa parca bastan yinelenir
  async function ownSound(file, dur) {
    const x = await decode(file, [[], ['-t', '1200', '-ac', '1', '-ar', '12000']], 'dinle');
    if (x.length < 12000) throw new Error(T('Müzik dosyası okunamadı.'));
    const at = M.best(x, 12000, dur), y = await decode(file, [['-ss', at.toFixed(3)], ['-t', String(dur), '-ac', '2', '-ar', String(SR)]], 'parca');
    const n = Math.round(dur * SR), have = y.length >> 1, L = new Float32Array(n), R = new Float32Array(n);
    if (!have) throw new Error(T('Müzik dosyası okunamadı.'));
    for (let i = 0; i < n; i++) { L[i] = y[(i % have) * 2]; R[i] = y[(i % have) * 2 + 1]; }
    return [L, R];
  }
  const stamp = (f) => { try { const s = fs.statSync(f); return [f, s.size, s.mtimeMs].join('|'); } catch (e) { return ''; } };
  // Donus: {key, name, own}. Karisikta videonun oyununa bakilir; kendi dosyasi yerinde yoksa da karisiga dusulur
  async function choose(info) {
    let v = $('se_music').value;
    if (v === 'yok') return null;
    if (v === 'kendi') { const f = ownFile(), k = f && stamp(f); if (k) return { key: k, own: f, name: path.basename(f) }; if (f) A.log('ℹ ' + T('Seçtiğin müzik dosyası yerinde yok, karışıktan bir müzik kullanıldı.')); v = 'karisik'; }
    if (v === 'karisik') {
      let media = '';
      try { media = JSON.parse(String(await A.evalJSX('toolTrackClips("a",0)'))).clips[0].media; } catch (e) { /* ses satiri bos */ }
      v = M.pick(root.ACTHUMB ? root.ACTHUMB.gameOf(media, info.name) : '', media + info.name);
    }
    return { key: v, name: T(M.SONGS[v].ad) };
  }
  // Son calinan parca akilda tutulur. Donus: {snd: [sol, sag], live: kare basina vurus (0-1)}
  let last = { key: '' };
  async function sound(ch, dur, db) {
    const key = [ch.key, dur, db].join('|');
    if (last.key === key) return last;
    const snd = M.level(ch.own ? await ownSound(ch.own, dur) : M.compose(ch.key, dur, SR), SR, db), m = M.mono(snd, SR);
    return (last = { key, snd, live: M.listen(m.x, m.sr, RATE).beat });
  }

  function canvas(w, h) { const cv = root.document.createElement('canvas'); cv.width = w; cv.height = h; return cv; }
  // Kucuk onizleme: yalnizca arac acikken ve ekranda gorunurken oynar; muzik caliyorsa onunla birlikte
  let timer = null, heard = null, live = null;
  function preview() {
    const cv = $('se_view'), w = 640, h = 360, layer = canvas(w, h), began = Date.now();
    clearInterval(timer);
    cv.width = w; cv.height = h;
    still(layer.getContext('2d'), w, h, labels());
    const c = cv.getContext('2d');
    draw(c, w, h, layer, live && live[0]);
    timer = setInterval(() => {
      if (!$('tl_son').open) return clearInterval(timer);
      if (!live || !cv.offsetParent || root.document.hidden) return;
      const t = heard && !heard.paused ? heard.currentTime : (Date.now() - began) / 1000;
      draw(c, w, h, layer, live[Math.floor(t * RATE) % live.length]);
    }, 50);
  }
  const hush = () => { if (heard) heard.pause(); heard = null; $('se_hear').textContent = T('Dinle'); };
  const shown = () => { if ($('tl_son').open) preview(); else { clearInterval(timer); hush(); } };
  let asked = 0;
  $('se_hear').onclick = async () => {
    if (heard) { hush(); return; }
    const mine = ++asked;
    try {
      $('se_stat').textContent = T('Müzik hazırlanıyor…');
      const ch = await choose(await U.seqInfo().catch(() => ({ name: '' })));
      if (!ch) { $('se_stat').textContent = T('Müzik kapalı.'); return; }
      const s = await sound(ch, MAX, M.LEVEL.tek);
      if (mine !== asked) return;
      live = s.live;
      heard = new Audio(URL.createObjectURL(new Blob([M.wav(s.snd, SR)], { type: 'audio/wav' })));
      if (root.ACVOL) root.ACVOL.tune(heard, 'dinle');
      heard.onended = hush;
      $('se_hear').textContent = T('Durdur'); $('se_stat').textContent = T('Çalan') + ': ' + ch.name;
      if ($('tl_son').open) preview();
      await heard.play();
    } catch (e) { if (mine === asked) { hush(); $('se_stat').textContent = '⚠ ' + T('Çalınamadı') + ': ' + e.message; } }
  };
  $('se_own').onclick = () => {
    const r = root.cep.fs.showOpenDialogEx(false, false, T('Müzik dosyanı seç'), A.desktopDir(), ['mp3', 'wav', 'm4a', 'aac', 'ogg', 'flac', 'wma']), raw = r && r.data && r.data[0];
    if (!raw) return;
    try { localStorage.setItem(OWN_KEY, path.normalize(decodeURI(String(raw).replace(/^file:\/+(?=[A-Za-z]:)/, '')))); } catch (e) { /* dolu */ }
    asked++; hush(); showOwn();
  };
  $('se_music').addEventListener('change', () => { asked++; hush(); showOwn(); });
  U.bindPrefs('coliezautocut_sonekran', ['se_len', 'se_music', 'se_voice'], () => {});
  showOwn();
  $('tl_son').addEventListener('toggle', shown);
  if ($('tl_son').open) preview();

  // Ayni olcu, sure ve muzikle cizilen ekran saklanir. Donus: dosya
  async function make(w, h, dur, ch, db) {
    const k = Math.min(1, 1920 / w), W = Math.round(w * k / 2) * 2, H = Math.round(h * k / 2) * 2, words = labels(), total = Math.floor(dur * RATE + 1e-6);
    const out = path.join(DIR, 'son_ekran_' + require('crypto').createHash('sha1').update(JSON.stringify([VER, W, H, total, ch && ch.key, ch && db, words])).digest('hex').slice(0, 12) + '.mov');
    if (fs.existsSync(out)) return out;
    fs.mkdirSync(DIR, { recursive: true });
    const wav = out + '.wav', tmp = out + '.tmp.mov', layer = canvas(W, H), cv = canvas(W, H), c = cv.getContext('2d'), intro = Math.round(FADE * RATE);
    const s = ch ? await sound(ch, total / RATE, db) : null;
    still(layer.getContext('2d'), W, H, words);
    const pixels = (i) => {
      draw(c, W, H, layer, s && s.live[Math.min(i, s.live.length - 1)]);
      const d = c.getImageData(0, 0, W, H).data;
      if (i < intro) { const a = (i + 1) / (intro + 1); for (let x = 3; x < d.length; x += 4) d[x] *= a; }   // saydamdan belirir
      return d;
    };
    try {
      if (s) fs.writeFileSync(wav, M.wav(s.snd, SR));
      // saydamligi tasiyan ProRes 4444: Animation'dan cok daha kucuk ve hizli
      await root.ACSUBPANEL.pipe(A.ffmpegPath(), ['-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(RATE), '-i', '-'].concat(s ? ['-i', wav, '-map', '0:v', '-map', '1:a', '-c:a', 'pcm_s16le'] : [],
        ['-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-c:v', 'prores_ks', '-profile:v', '4444', '-pix_fmt', 'yuva444p10le', '-alpha_bits', '8', '-q:v', '20', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-frames:v', String(total), tmp]), total, pixels, A.isCancelled);
      if (!fs.existsSync(tmp)) throw new Error(T('Video sonu ekranı çizilemedi.'));
      fs.renameSync(tmp, out);
    } finally { [wav, tmp].forEach((f) => { try { fs.unlinkSync(f); } catch (e) { /* yok */ } }); }
    return out;
  }

  go.onclick = () => A.sourceJob(async () => {
    hush();
    const info = await U.seqInfo();
    if (info.h > info.w) throw new Error(T('Dikey videoda video sonu ekranı olmaz.'));
    const end = +(await U.jsx('toolContentEnd', { seqId: info.seqId }))[0], p = plan(end, $('se_len').value, info.fps), quiet = $('se_voice').value !== 'acik';
    if (!p) throw new Error(T('Video çok kısa: YouTube en az 25 saniyelik video ister.'));
    const ch = await choose(info), file = await make(info.w, info.h, p.dur, ch, quiet ? M.LEVEL.tek : M.LEVEL.alt);
    await U.backupIfWanted(info.seqId);
    await U.jsx('toolQuietFrom', { seqId: info.seqId, at: quiet ? p.at : -1, fps: info.fps });   // once ses: kilitli satir varsa hicbir sey degismeden durur
    await U.jsx('toolRemoveNamed', { seqId: info.seqId, name: 'son_ekran_' });   // ikinci kez basilirsa eskisinin yerine gecer
    await U.jsx('toolPlace', { seqId: info.seqId, path: file.replace(/\\/g, '/'), kind: 'video', dur: p.dur, at: p.at, silent: !ch });
    return `${T('Video sonu ekranı eklendi')}: ${A.fmt(p.at)}${ch ? ' (' + T('Müzik') + ': ' + ch.name + ')' : ''}`;
  }, 'se_stat', null, T('Video sonu ekranı ekleniyor'), true);
})(typeof window === 'undefined' ? {} : window);
