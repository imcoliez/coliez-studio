// Ilk acilis: YouTube kanalini baglama ekrani. Kanal sekmesindeki ayni kutu gecici olarak buraya tasinir, baglaninca yerine doner.
// Google girisi ya da sifre yok. Kanal zorunludur. Arama basarisiz olursa (internet yok, YouTube degismis) kimse kapida kalmasin diye
// "Sonra bağlarım" cikar; yalnizca o acilis icin gecerlidir, sonraki acilista yeniden sorulur
(function (root) {
  'use strict';
  const PARTS = ['ch2_form', 'ch2_stat'];
  const needed = (ls) => !ls.getItem('coliez_channel_info') && !ls.getItem('coliez_channel');
  const mayskip = (failed, typed) => failed && !!String(typed || '').trim();   // bos aramayla gecilemez
  if (typeof module !== 'undefined' && module.exports && typeof window === 'undefined') { module.exports = { needed, mayskip }; return; }
  const $ = (id) => document.getElementById(id), box = $('k_kapi');
  if (!box) return;
  const home = $('ch2_form').parentNode, before = $('ch2_box');
  let shown = false, skipped = false;
  function draw() {
    const want = !skipped && needed(root.localStorage);
    if (want === shown) return;
    shown = want;
    box.style.display = want ? '' : 'none';
    document.body.classList.toggle('karsilama', want);
    PARTS.forEach((id) => (want ? $('k_yer').appendChild($(id)) : home.insertBefore($(id), before)));
    if (want) $('v_channel').focus();
  }
  $('k_sonra').onclick = () => { skipped = true; draw(); };
  new MutationObserver(() => { if (mayskip($('ch2_stat').classList.contains('err'), $('v_channel').value)) $('k_sonra').style.display = ''; }).observe($('ch2_stat'), { attributes: true, attributeFilter: ['class'] });
  // Ekran acikken klavyeyle arkadaki dugmelere gecilemez
  document.addEventListener('focusin', (e) => { if (shown && !box.contains(e.target)) $('v_channel').focus(); }, true);
  root.ACKARSILA = { draw };
  draw();
})(typeof window === 'undefined' ? {} : window);
