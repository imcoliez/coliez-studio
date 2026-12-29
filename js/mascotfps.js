// Figurun ve logonun surekli hareketleri ekranin hizinda (60-240 kare) degil, sabit ve az kareyle oynar: panel bosta islemciyi yormaz.
(function (root) {
  'use strict';
  const STEP_MS = 42, BUSY_MS = 84, AWAY_MS = 125, MAX_GAP = 250;   // ~24 kare; is surerken ~12; kisi Premiere'de calisirken (panel odakta degil) 8
  // mine: bizim yuruttugumuz hareketler. Donus: yurutulen hareket sayisi
  function drive(list, mine, dt) {
    let n = 0;
    for (const a of list) {
      if (!mine.has(a)) {
        if (a.playState !== 'running' || !a.effect || a.effect.getTiming().iterations !== Infinity) continue;   // bir kerelik hareketler kendi hizinda
        a.pause(); mine.add(a);
      }
      a.currentTime = (a.currentTime || 0) + dt; n++;
    }
    return n;
  }
  // oyun masasi (.oyun) disarida: oradakileri js/oyun-vitrin.js yurutur, ikisi birden yurutunce iki kat hizli oynuyordu
  const figure = (a) => { const t = a.effect && a.effect.target; return !!(t && t.closest && t.closest('svg') && !t.closest('.oyun')); };
  if (typeof window === 'undefined') { module.exports = { drive, figure }; return; }   // panelde de 'module' vardir: test ortami pencerenin yoklugundan anlasilir
  const d = root.document, mine = new WeakSet();
  if (!d.getAnimations) return;
  let last = Date.now();
  function tick() {
    const now = Date.now(), dt = Math.min(MAX_GAP, now - last); last = now;
    if (!d.hidden) drive(d.getAnimations().filter(figure), mine, dt);
    setTimeout(tick, root.ACF && root.ACF.isBusy() ? BUSY_MS : d.hasFocus() ? STEP_MS : AWAY_MS);
  }
  tick();
})(typeof window !== 'undefined' ? window : globalThis);
