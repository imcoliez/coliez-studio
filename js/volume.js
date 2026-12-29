// Ses duzeyleri: her ses turu yuzdeyle ayarlanir (0 = kapali). Ayarlar sekmesindeki "Sesler" ve oyundaki ses dugmesi ayni kaydi kullanir.
(function (root) {
  'use strict';
  const STORE = 'ac_ses_duzey';
  // ad: [gorunen ad, bastaki yuzde, denerken calinan oyun sesi]
  const KINDS = {
    oyun: ['Oyunların hepsi', 100, 'tas'], tas: ['Taş, kart ve zar', 100, 'zar'], rakip: ['Rakiplerin hamleleri', 60, 'kart'], sonuc: ['Kazanma ve kaybetme', 100, 'elkazan'], dukkan: ['Çay Dükkânı ve düğmeler', 100, 'kasa'],
    tel: ['Chat Coliez\'in telefondaki sesi', 100, ''], dinle: ['Dinleme düğmeleri', 100, ''],
  };
  const GAME = ['oyun', 'tas', 'rakip', 'sonuc', 'dukkan'];
  const whole = (v, or) => { const n = Math.round(Number(v)); return v === null || v === '' || v === undefined || !Number.isFinite(n) ? or : Math.max(0, Math.min(100, n)); };
  const read = () => { try { return JSON.parse(root.localStorage.getItem(STORE)) || {}; } catch (e) { return {}; } };
  const get = (k) => (KINDS[k] ? whole(read()[k], KINDS[k][1]) : 100);
  const level = (k) => get(k) / 100;
  const seen = new Set();   // kayit degisince guncellenecek kaydirmalar
  function set(k, v) {
    if (!KINDS[k]) return;
    const all = read(); all[k] = whole(v, KINDS[k][1]);
    try { root.localStorage.setItem(STORE, JSON.stringify(all)); } catch (e) { /* depo dolu: bu acilista gecerli olmaz */ }
    seen.forEach((f) => { if (f(k) === false) seen.delete(f); });
  }
  // Calinacak ses ogesinin duzeyini ayarlar ve geri verir
  const tune = (audio, k) => { audio.volume = level(k); return audio; };
  function rows(box, kinds, T, onSet) {
    const doc = root.document;
    kinds.forEach((k) => {
      const r = doc.createElement('div'), name = doc.createElement('label'), x = doc.createElement('input'), v = doc.createElement('b');
      r.className = 'row sesduz'; name.textContent = T(KINDS[k][0]); x.id = `ses_${k}_${box.id || 'x'}`; name.htmlFor = x.id;
      x.type = 'range'; x.min = '0'; x.max = '100'; x.step = '5'; x.dataset.ses = k;
      const paint = (which) => { if (which && x.isConnected === false) return false; if (which === k || !which) { x.value = String(get(k)); v.textContent = `%${get(k)}`; x.setAttribute('aria-valuetext', v.textContent); } };
      x.oninput = () => set(k, x.value);
      x.onchange = () => { if (onSet) onSet(k); };
      r.append(name, x, v); box.appendChild(r);
      seen.add(paint); paint();
    });
  }
  // Birakinca o turden bir ses duyulur
  function sample(k) { const S = root.ACOSES; if (S && KINDS[k] && KINDS[k][2]) S.play(KINDS[k][2], { rival: k === 'rakip' }); }
  const api = { KINDS, GAME, get, set, level, tune, rows, sample };
  root.ACVOL = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  const box = root.document && root.document.getElementById && root.document.getElementById('ses_ayar');
  if (!box) return;
  root.addEventListener('load', () => {
    rows(box, Object.keys(KINDS), root.ACF ? root.ACF.T : (s) => s, sample);
    // Eski ac/kapa: kapaliysa yuzde sifira cekilir, bundan sonra yalnizca yuzde vardir
    const on = root.document.getElementById('donesound'), vol = root.document.getElementById('donevol');
    if (on && vol && !on.checked) { vol.value = '0'; on.checked = true; [vol, on].forEach((e) => { e.dispatchEvent(new root.Event('input', { bubbles: true })); e.dispatchEvent(new root.Event('change', { bubbles: true })); }); }
  });
})(typeof window !== 'undefined' ? window : globalThis);
