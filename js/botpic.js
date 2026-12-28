// Chat Coliez'e gorsel gosterme: dugmeden secilir, yapistirilir (Ctrl+V) ya da pencereye surukleyip birakilir.
// Gorsel kucultulup bu bilgisayarda (bot klasoru) durur; hicbir yere gonderilmez.
(function (root) {
  'use strict';
  const SIDE = 1280, QUALITY = 0.9, MB_MAX = 40, NAME = /^resim_[0-9a-z]+\.jpg$/;
  // Uzun kenar SIDE'i gecmeyecek olcu
  const fit = (w, h) => { const k = Math.min(1, SIDE / Math.max(w, h, 1)); return [Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))]; };
  const isPic = (f) => !!f && /^image\/(png|jpe?g|webp|gif|bmp|avif)$/i.test(f.type || '');
  const pick = (files) => Array.from(files || []).filter(isPic)[0] || null;
  // Hicbir sohbette gecmeyen gorseller silinir (all: kayitli butun sohbetlerin metni)
  const orphans = (names, all) => names.filter((n) => NAME.test(n) && all.indexOf(n) < 0);
  const api = { fit, pick, orphans, NAME };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (!root.document || !root.ACF) return;

  const { $, T, log } = root.ACF, fs = require('fs'), path = require('path');
  let dir = () => '', now = null, turn = 0;
  const changed = () => {
    const box = $('bot_pic'), old = box.querySelector('img');
    if (old) old.remove();
    box.style.display = now ? 'flex' : 'none';
    $('bot').classList.toggle('haspic', !!now);
    if (now) { const i = root.document.createElement('img'); i.src = now.url; i.alt = ''; box.insertBefore(i, box.firstChild); }
  };
  const drop = () => { turn++; now = null; changed(); };
  function load(file) {
    return new Promise((ok, no) => {
      const u = URL.createObjectURL(file), i = new Image();
      i.onload = () => {
        const [w, h] = fit(i.naturalWidth, i.naturalHeight), c = root.document.createElement('canvas'), g = c.getContext('2d');
        c.width = w; c.height = h; g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, w, h);
        URL.revokeObjectURL(u); ok(c.toDataURL('image/jpeg', QUALITY));
      };
      i.onerror = () => { URL.revokeObjectURL(u); no(new Error(T('Bu görsel açılamadı. PNG ya da JPG dene.'))); };
      i.src = u;
    });
  }
  async function add(file) {
    const me = ++turn;
    try {
      if (file.size > MB_MAX * 1048576) throw new Error(T('Bu görsel çok büyük.'));
      const url = await load(file);
      if (me === turn) { now = { url }; changed(); $('bot_text').focus(); }
    } catch (e) { if (me === turn) log('⚠ ' + e.message, 'err'); }
  }
  // Gonderilen mesaja: dosyaya yazar, adini verir ('' = gorsel yok)
  function take() {
    if (!now) return '';
    const name = `resim_${Date.now().toString(36)}.jpg`;
    try { fs.mkdirSync(dir(), { recursive: true }); fs.writeFileSync(path.join(dir(), name), Buffer.from(now.url.split(',')[1], 'base64')); } catch (e) { log('⚠ ' + e.message, 'err'); return ''; }
    drop();
    return name;
  }
  const file = (name) => { const p = NAME.test(name || '') ? path.join(dir(), name) : ''; return p && fs.existsSync(p) ? p : ''; };
  function image(name) {
    const p = file(name);
    if (!p) return null;
    const i = root.document.createElement('img');
    i.className = 'botpic'; i.alt = T('Görsel'); i.src = 'file:///' + encodeURI(p.replace(/\\/g, '/')).replace(/#/g, '%23');
    i.onclick = () => i.classList.toggle('big');
    return i;
  }
  function sweep() {
    let names = [], all = '';
    try { names = fs.readdirSync(dir()); for (let k = 0; k < localStorage.length; k++) all += localStorage.getItem(localStorage.key(k));
      const others = path.join(process.env.LOCALAPPDATA || path.join(require('os').homedir(), 'AppData', 'Local'), 'ColiezAutoCut', 'kanal', 'profiller');      // oteki kanallarin sohbetleri (js/channels.js)
      if (fs.existsSync(others)) for (const f of fs.readdirSync(others)) if (/\.json$/.test(f)) all += fs.readFileSync(path.join(others, f), 'utf8'); } catch (e) { return; }
    orphans(names, all).forEach((n) => { try { fs.unlinkSync(path.join(dir(), n)); } catch (e) { /* acikta: sonra silinir */ } });
  }
  function bind(dirOf) {
    dir = dirOf;
    const input = $('bot_file'), pane = $('bot');
    $('bot_add').onclick = () => { input.value = ''; input.click(); };
    input.onchange = () => { const f = pick(input.files); if (f) add(f); };
    $('bot_unpic').onclick = drop;
    $('bot_text').addEventListener('paste', (e) => { const f = pick(e.clipboardData && e.clipboardData.files); if (f) { e.preventDefault(); add(f); } });
    pane.addEventListener('dragover', (e) => { e.preventDefault(); });
    pane.addEventListener('drop', (e) => { e.preventDefault(); const f = pick(e.dataTransfer && e.dataTransfer.files); if (f) add(f); });
    setTimeout(sweep, 15000);
  }
  root.ACBOTPIC = Object.assign(api, { bind, take, file, image, has: () => !!now });
})(typeof window !== 'undefined' ? window : globalThis);
