// Aylik ozeti paylasilacak resme (1080x1350 PNG) cizer. Hicbir yere gonderilmez, yalnizca dosyaya kaydedilir.
(function (root) {
  'use strict';
  const doc = root.document, W = 1080, H = 1350, FONT = '"Segoe UI", system-ui, sans-serif';
  const RING = 1.52;      // cerceve cizimi yuzun kac kati (css/oyun-canli.css .oy-cer)
  const pic = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
  const svg = (inner, box, px) => pic('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" width="${px}" height="${px}">${inner}</svg>`));
  // Renkler dukkandaki siniftan okunur: iki yerde ayri renk tutulmaz
  function vars(cls, names) { const e = doc.createElement('i'); e.className = cls; e.style.display = 'none'; doc.body.appendChild(e); const s = getComputedStyle(e), r = names.map((n) => s.getPropertyValue(n).trim()); e.remove(); return r; }
  function round(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function write(g, text, x, y, size, color, weight, max) {
    let s = size;
    do { g.font = `${weight || 700} ${s}px ${FONT}`; s -= 2; } while (max && s > 20 && g.measureText(text).width > max);
    g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText(text, x, y);
  }
  function base(c1, c2, cy) {
    const c = doc.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'), sky = g.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#143265'); sky.addColorStop(0.48, '#0f2447'); sky.addColorStop(1, '#0a1730'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
    g.save(); g.translate(W / 2, cy); g.globalAlpha = 0.13; g.fillStyle = c1;
    for (let i = 0; i < 16; i++) { g.rotate(Math.PI / 8); g.beginPath(); g.moveTo(0, 0); g.lineTo(1500, -80); g.lineTo(1500, 80); g.closePath(); g.fill(); }
    g.restore();
    g.lineWidth = 10; g.strokeStyle = c2; round(g, 25, 25, W - 50, H - 50, 54); g.stroke();
    return { c, g };
  }
  function box(g, x, y, w, h) { round(g, x, y, w, h, 28); g.fillStyle = 'rgba(9,22,48,.78)'; g.fill(); g.lineWidth = 2; g.strokeStyle = 'rgba(127,176,255,.28)'; g.stroke(); }
  async function face(g, p, cx, cy, d) {
    const img = p.photo ? await pic(p.photo) : null;
    g.save(); g.beginPath(); g.arc(cx, cy, d / 2, 0, Math.PI * 2); g.clip(); g.fillStyle = '#2f62b8'; g.fillRect(cx - d / 2, cy - d / 2, d, d);
    if (img) { const k = Math.max(d / img.width, d / img.height); g.drawImage(img, cx - img.width * k / 2, cy - img.height * k / 2, img.width * k, img.height * k); }
    else { g.fillStyle = '#eaf1ff'; g.beginPath(); g.arc(cx, cy - d * 0.1, d * 0.17, 0, 7); g.fill(); g.beginPath(); g.ellipse(cx, cy + d * 0.42, d * 0.32, d * 0.29, 0, 0, 7); g.fill(); }
    g.restore();
    const pad = 20, px = Math.round(d * RING * (100 + pad * 2) / 100), ring = await svg(root.ACOCERCEVE.draw(p.frame), `-${pad} -${pad} ${100 + pad * 2} ${100 + pad * 2}`, px);
    if (ring) g.drawImage(ring, cx - px / 2, cy - px / 2, px, px);
  }
  // Sayilar ikiserli, hep esit kutularda
  function grid(g, items, y, h) { items.forEach((it, i) => { const x = i % 2 ? 555 : 75, top = y + Math.floor(i / 2) * (h + 16); box(g, x, top, 450, h); write(g, it[0], x + 225, top + h * 0.55, 58, '#ffffff', 800, 400); write(g, it[1], x + 225, top + h * 0.85, 29, '#c8d6ef', 500, 410); }); }
  const sign = (g) => write(g, 'Coliez Studio', W / 2, H - 46, 27, '#9fb8e6', 600);
  // p: {name, photo, frame, month, head, nums: [[sayi, yazi] x8], foot: [satir, satir]}
  async function month(p) {
    const [c1, c2] = vars('sk-cerceve-' + p.frame, ['--cer1', '--cer2']), { c, g } = base(c1 || '#5b83c4', c2 || '#5b83c4', 225);
    await face(g, p, W / 2, 225, 190);
    write(g, p.name, W / 2, 428, 50, '#ffffff', 700, 900); write(g, p.month, W / 2, 508, 78, c1 || '#ffffff', 800, 900); write(g, p.head, W / 2, 556, 33, '#c8d6ef', 500, 900);
    grid(g, p.nums, 588, 132); p.foot.forEach((s, i) => write(g, s, W / 2, 1216 + i * 40, 31, '#ffffff', 600, 920)); sign(g);
    return c;
  }
  const bytes = (c) => { const u = c.toDataURL('image/png'); return u.slice(u.indexOf(',') + 1); };
  root.ACAYRESIM = { month, bytes };
})(typeof window !== 'undefined' ? window : globalThis);
