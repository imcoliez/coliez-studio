// Oyun ekraninin ustundeki is takibi: panelde suren isin adi, adimi ve yuzdesi. Sayilar panelin kendi ilerlemesinden okunur, uydurma yuzde yok.
// Zamanlayici yalnizca oyun acikken ve is surerken calisir.
(function (root) {
  'use strict';
  const TICK_MS = 500, NEARLY = 99;
  const part = (p) => (p > 0 && p < 100 ? p / 100 : 0);
  // o: {busy, pct, title, step, chain: {all, done, now, name} | null, batch: {i, n} | null, paused, top: onceki en yuksek yuzde}
  // pct null: isin yuzdesi yok (hazirlaniyor). Sirali islerde yuzde toplamdir ve geri gitmez
  function view(o) {
    const c = o.chain, b = o.batch;
    if (!o.busy && !c && !b) return null;
    const p = o.pct > 0 && o.pct < 100 ? o.pct : null;
    let pct = p, count = '';
    if (c && c.all) { pct = 100 * Math.min(1, (c.done + c.now * part(o.pct)) / c.all); count = `${Math.min(c.all, c.done + (c.now ? 1 : 0))} / ${c.all}`; }
    if (b) { pct = 100 * (b.i + (c ? (pct || 0) / 100 : 0)) / b.n; count = `${b.i + 1} / ${b.n}`; }
    if (c || b) pct = Math.min(NEARLY, Math.max(o.top || 0, pct || 0));
    return { pct: pct === null ? null : Math.floor(pct), count, video: !!b, title: (c && c.name) || o.title || '', step: o.step === ((c && c.name) || o.title) ? '' : o.step || '', paused: !!o.paused, total: !!(c || b) };
  }
  const api = { view, TICK_MS };
  root.ACOIS = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  const doc = root.document;
  if (!doc) return;

  const $ = (id) => doc.getElementById(id), words = (id) => ($(id) ? $(id).textContent.trim() : '');
  const el = (tag, cls) => { const x = doc.createElement(tag); if (cls) x.className = cls; return x; };
  let top = 0, chainId = '';
  function read() {
    const A = root.ACF, all = root.ACALL, batch = root.ACBATCH, busy = !!(A && A.isBusy());
    const chain = all && all.isRunning() ? { all: doc.querySelectorAll('#all_box .stepx input:checked').length, done: doc.querySelectorAll('#all_box .st-ok,#all_box .st-bad').length, now: doc.querySelectorAll('#all_box .st-now').length, name: words('all_now') } : null;
    const place = batch && batch.place ? batch.place() : null, id = place ? 'b' : chain ? 'c' : '';
    if (id !== chainId) { chainId = id; top = 0; }
    const v = view({ busy, pct: parseFloat(($('prog') && $('prog').style.width) || 0), title: words('bjob') || words('btitle'), step: busy ? words('info') : '', chain, batch: place, paused: !!(chain && all.paused && all.paused()), top });
    if (v && v.total) top = Math.max(top, v.pct);
    return v;
  }
  const going = () => !!((root.ACF && root.ACF.isBusy()) || (root.ACALL && root.ACALL.isRunning()) || (root.ACBATCH && root.ACBATCH.isRunning()));
  // t: oyun yazilari, on: basinca (panele doner)
  function make(t, on) {
    const box = el('button', 'oy-is'), name = el('b'), step = el('small'), count = el('span', 'oy-issay'), pct = el('strong'), bar = el('span', 'oy-isbar'), fill = el('i'), last = {};
    box.type = 'button'; box.hidden = true; box.onclick = on; bar.appendChild(fill);
    bar.setAttribute('role', 'progressbar'); bar.setAttribute('aria-valuemin', '0'); bar.setAttribute('aria-valuemax', '100');
    const text = el('span', 'oy-isyazi'), line = el('span', 'oy-issatir');
    text.append(name, step); line.append(text, count, pct); box.append(line, bar);
    const put = (n, k, v) => { if (last[k] !== v) { last[k] = v; n.textContent = v; } };
    function paint() {
      const v = read();
      box.hidden = !v;
      if (!v) return;
      put(name, 'name', v.title || t('jobOn')); put(step, 'step', v.paused ? t('jobPaused') : v.step);
      put(count, 'count', v.count && `${v.count} ${t(v.video ? 'jobVideos' : 'jobSteps')}`); put(pct, 'pct', v.pct === null ? '' : `%${v.pct}`);
      box.title = t('jobLook');
      box.classList.toggle('belirsiz', v.pct === null); box.classList.toggle('duruyor', v.paused);
      if (last.w !== v.pct) { last.w = v.pct; fill.style.transform = v.pct === null ? '' : `scaleX(${v.pct / 100})`; if (v.pct === null) bar.removeAttribute('aria-valuenow'); else bar.setAttribute('aria-valuenow', v.pct); }
    }
    return { box, paint };
  }
  Object.assign(api, { make, going, read });
})(typeof window !== 'undefined' ? window : globalThis);
