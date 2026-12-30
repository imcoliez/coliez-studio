// Ana sayfa: edit bilmeyen biri icin uc adim. 1 video sec, 2 ne istedigini sec, 3 dugmeye bas; bitince video dosyasi alinir.
// Kartlar yalnizca alttaki adim kutularini isaretler: isi yine js/allinone.js yapar.
(function () {
  'use strict';
  const LONG = ['cut', 'cens', 'zoom', 'fade', 'check', 'teaser', 'calls', 'srt', 'thumb', 'meta'];
  const SETS = { hepsi: LONG.concat('shorts'), uzun: LONG, shorts: ['shorts'] };
  const STEPS = LONG.concat('shorts', 'tlsubs'), EXTRA = ['son'];   // EXTRA: kartlardan bagimsiz, kisi isterse acar
  // Isaretli adimlar -> hangi kart yanar; hicbirine uymuyorsa 'kendim'
  const which = (on) => Object.keys(SETS).find((k) => SETS[k].length === on.length && SETS[k].every((x) => on.includes(x))) || 'kendim';
  if (typeof module !== 'undefined' && module.exports) module.exports = { SETS, STEPS, EXTRA, which };
  if (typeof document === 'undefined') return;
  const A = window.ACF, U = window.ACTOOLS_UI;
  if (!A || !U || !document.getElementById('home_pick')) return;
  const { $, T, log } = A, path = require('path');
  const VIDEO = ['mp4', 'mov', 'mkv', 'avi', 'mts', 'm4v', 'webm'];
  const cards = [...document.querySelectorAll('#home_pick button')], steps = $('all_steps');

  const paint = () => { const now = which(STEPS.filter((k) => $('all_' + k).checked)); cards.forEach((b) => { const on = b.dataset.set === now; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }); };
  function choose(k) {
    if (window.ACALL && window.ACALL.isRunning()) return;
    if (k === 'kendim') { steps.open = true; steps.scrollIntoView({ block: 'nearest' }); return; }
    if (k === 'shorts' && $('all_son').checked) $('all_son').click();   // yalnizca Shorts istenince uzun videoya dokunulmaz
    STEPS.forEach((s) => { const e = $('all_' + s), on = SETS[k].includes(s); if (e.checked !== on) { e.checked = on; e.dispatchEvent(new Event('change', { bubbles: true })); } });
    paint();
  }
  cards.forEach((b) => { b.onclick = () => choose(b.dataset.set); });
  STEPS.forEach((s) => $('all_' + s).addEventListener('change', paint));
  paint();

  // js/gameask.js acik videonun adini okudukca bildirir
  function video(name) {
    $('home_video').textContent = name || T('Henüz video yok. Kaydını seç, Premiere\'e ben koyarım.');
    $('home_1').classList.toggle('tamam', !!name);
    $('home_open').textContent = T(name ? 'Başka video seç' : 'Video seç');
    $('home_open').className = name ? 'sec' : '';
  }
  async function add() {
    if (A.isBusy() || (window.ACALL && window.ACALL.isRunning())) return log('ℹ ' + T('Panelde bir iş sürüyor, bitince dene.'));
    const r = window.cep.fs.showOpenDialogEx(false, false, T('Videonu seç'), A.desktopDir(), VIDEO), raw = r && r.data && r.data[0];
    if (!raw) return;
    const p = path.normalize(/^file:\/{2,3}/.test(raw) ? decodeURIComponent(String(raw).replace(/^file:\/{2,3}/, '')) : String(raw)), b = $('home_open');
    b.disabled = true; $('home_video').textContent = T('Premiere\'e ekleniyor');
    try {
      const q = await U.jsx('toolAddVideo', { path: p, name: path.basename(p, path.extname(p)) });
      await A.ensureSeq(q[0]);
      video(path.basename(p, path.extname(p)));
    } catch (e) { video(''); $('home_video').textContent = T('Video eklenemedi') + ': ' + T(e.message); log('⚠ ' + e.message); }
    b.disabled = false;
    if (window.ACGAMEASK) window.ACGAMEASK.refresh();
  }
  $('home_open').onclick = add;
  $('home_save').onclick = () => $('ba_one').onclick();
  // Kes sayfasi: bos sonuc kutulari ancak inceleme yapilinca cikar
  const cuts = $('c_cuts'), seen = () => document.body.classList.toggle('incelendi', /\d/.test(cuts.textContent));
  new MutationObserver(seen).observe(cuts, { childList: true, characterData: true, subtree: true });
  seen();
  // Baska sayfalardan geri don
  $('back').onclick = () => document.querySelector('.tab[data-tab="more"]').click();
  $('go_games').onclick = () => { window.ACBOT.show(true); window.ACOYUN.open(); };
  video('');
  window.ACHOME = { video, choose };
})();
