// Ilk acilis: YouTube kanalini baglama ekrani. Kanal sekmesindeki ayni kutu gecici olarak buraya tasinir, baglaninca yerine doner.
// Google girisi ya da sifre yok. Internetsiz ya da kanalsiz kisi de kullanabilsin diye "Sonra bağlarım" vardir
(function (root) {
  'use strict';
  const LATER = 'coliez_kanal_sonra', PARTS = ['ch2_form', 'ch2_stat'];
  const needed = (ls) => !ls.getItem('coliez_channel_info') && !ls.getItem('coliez_channel') && !ls.getItem(LATER);
  if (typeof module !== 'undefined' && module.exports && typeof window === 'undefined') { module.exports = { needed, LATER }; return; }
  const $ = (id) => document.getElementById(id), box = $('k_kapi');
  if (!box) return;
  const home = $('ch2_form').parentNode, before = $('ch2_box');
  let shown = false;
  function draw() {
    const want = needed(root.localStorage);
    if (want === shown) return;
    shown = want;
    box.style.display = want ? '' : 'none';
    document.body.classList.toggle('karsilama', want);
    PARTS.forEach((id) => (want ? $('k_yer').appendChild($(id)) : home.insertBefore($(id), before)));
    if (want) $('v_channel').focus();
  }
  $('k_sonra').onclick = () => { root.localStorage.setItem(LATER, '1'); draw(); };
  // Ekran acikken klavyeyle arkadaki dugmelere gecilemez
  document.addEventListener('focusin', (e) => { if (shown && !box.contains(e.target)) $('v_channel').focus(); }, true);
  root.ACKARSILA = { draw };
  draw();
})(typeof window === 'undefined' ? {} : window);
