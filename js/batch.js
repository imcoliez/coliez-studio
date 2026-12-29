// Toplu is: secilen videolar sirayla "Hepsini yap"tan gecer, biten video render alinir, istenirse sonunda bilgisayar kapanir.
(function (root) {
  'use strict';
  // Siradaki isler: [{name, ok, msg, file}] -> tek satir ozet
  const summary = (rows, T) => `${rows.filter((r) => r.ok).length} / ${rows.length} ${T('video tamam')}`;
  // Bir videonun sonucu render'a uygun mu: adimlarin bir kismi sorunluysa bile kurgu bittiyse render alinir
  const canRender = (res) => !!res && !res.stopped && !res.fatal;
  if (typeof module !== 'undefined' && module.exports) module.exports = { summary, canRender };
  const A = root.ACF, U = root.ACTOOLS_UI;
  if (!A || !U || typeof document === 'undefined') return;
  const path = require('path'), { $, T, log, fmt } = A;
  const VIDEO = ['mp4', 'mov', 'mkv', 'avi', 'mts', 'm4v', 'webm'], WAIT_MS = 300;
  let list = [], running = false, stop = false;
  U.bindPrefs('coliezautocut_batch', ['ba_render'], () => {});

  const picked = () => list.filter((x) => x.on);
  function paint() {
    const box = $('ba_list'), n = picked().length;
    box.textContent = '';
    for (const x of list) {
      const row = U.el('label', 'chk barow' + (x.state ? ' ' + x.state : '')), c = document.createElement('input'), tx = U.el('span', 'baname', x.name);
      c.type = 'checkbox'; c.checked = x.on; c.disabled = running;
      c.onchange = () => { x.on = c.checked; paint(); };
      row.appendChild(c); row.appendChild(tx);
      row.appendChild(U.el('small', '', x.note || (x.len ? fmt(x.len) : '')));
      box.appendChild(row);
    }
    $('ba_go').disabled = running || !n;
    $('ba_go').textContent = n ? `${T('Sırayla yap')} (${n})` : T('Video seç');
    $('ba_add').disabled = $('ba_scan').disabled = $('ba_one').disabled = running;
  }
  async function scan() {
    if (running) return;
    const r = JSON.parse(String(await A.evalJSX('toolSeqList()')));
    if (r.error) throw new Error(r.error);
    const old = new Map(list.map((x) => [x.id, x]));
    list = r.list.map((x) => ({ ...x, on: old.has(x.id) ? old.get(x.id).on : x.open })).concat(list.filter((x) => x.path && !x.id));
    paint();
  }
  function addFiles() {
    const r = root.cep.fs.showOpenDialogEx(true, false, T('Videoları seç'), A.desktopDir(), VIDEO);
    for (const raw of (r && r.data) || []) {
      const p = path.normalize(/^file:\/{2,3}/.test(raw) ? decodeURIComponent(String(raw).replace(/^file:\/{2,3}/, '')) : String(raw));   // duz yolda '%' olabilir; Premiere yollari ters bolulu verir
      if (list.some((x) => x.path === p)) continue;
      list.push({ id: '', path: p, name: path.basename(p, path.extname(p)), len: 0, on: true });
    }
    paint();
  }
  const idle = async () => { while (A.isBusy()) await new Promise((r) => setTimeout(r, WAIT_MS)); };
  // Kaynak isi gibi panel mesgul gorunur: render sirasinda baska is baslamaz
  async function renderOne(seqId) {
    let out = null, err = null; const t0 = Date.now();
    await A.sourceJob(async () => { try { out = await root.ACRENDER.render(seqId); } catch (e) { err = e; throw e; } return T('Render hazır'); }, 'ba_stat', null, T('Render alınıyor'), true);
    if (err) throw err;
    if (!out) throw new Error(T('Kaynak okunamadı ya da başka bir iş sürüyordu.'));
    if (root.ACOYUN) root.ACOYUN.did('render', [`${out.file} ${t0}`], { rsn: (Date.now() - t0) / 1000 });
    return out;
  }
  async function one(x, rows) {
    const row = { name: x.name, ok: false, msg: '' };
    rows.push(row);
    x.state = 'now'; x.note = T('Yapılıyor'); paint();
    try {
      if (!x.id) {
        const q = await U.jsx('toolAddVideo', { path: x.path, name: x.name });
        x.id = q[0];
      }
      await A.ensureSeq(x.id);
      if (stop) throw new Error(T('İptal edildi.'));
      inside = true;
      const res = await root.ACALL.runAll({ batch: true }).finally(() => { inside = false; });
      if (res && res.stopped) { stop = true; throw new Error(T('İptal edildi.')); }
      if (!res || res.fatal) throw new Error((res && res.msg) || T('Kaynak okunamadı ya da başka bir iş sürüyordu.'));
      row.ok = !res.bad; row.msg = res.bad ? `${res.bad} ${T('adımda sorun var')}` : T('Bitti.');
      if ($('ba_render').checked && canRender(res)) {
        x.note = T('Render alınıyor'); paint();
        await idle();
        if (stop) throw new Error(T('İptal edildi.'));
        const r = await renderOne(res.seqId);
        row.file = r.file; row.msg += ' · ' + path.basename(r.file);
      }
    } catch (e) { row.ok = false; row.msg = e.message; if (A.isCancelled()) stop = true; log(`⚠ ${x.name}: ${e.message}`); }
    x.state = row.ok ? 'ok' : 'bad'; x.note = row.msg; x.on = false; paint();
  }
  let inside = false;   // bir video 'Hepsini yap' icinde
  let at = null;        // kacinci videoda ({i, n}): oyun ekranindaki is takibi okur
  async function run() {
    const todo = picked();
    if (running || A.isBusy() || !todo.length) return;
    if (root.ACALL.isRunning()) { log('⚠ ' + T('Hepsini yap sürüyor ya da duraklatıldı: önce onu bitir ya da durdur.')); $('ba_stat').className = 'jobstat bad'; $('ba_stat').textContent = '⚠ ' + T('Hepsini yap sürüyor ya da duraklatıldı: önce onu bitir ya da durdur.'); return; }
    running = true; stop = false;
    A.resetCancel();   // onceki isin Durdur'u, ilk video acilamazsa butun sirayi bitirmesin
    const rows = [], t0 = Date.now();
    list.forEach((x) => { x.state = ''; x.note = ''; });
    $('ba_stop').style.display = 'block';
    paint();
    log(`${T('Toplu iş başladı')}: ${todo.length} ${T('video')}`);
    try { for (const x of todo) { if (stop) break; at = { i: rows.length, n: todo.length }; await one(x, rows); } } finally {
      running = false; at = null;
      $('ba_stop').style.display = 'none';
      paint();
    }
    const ok = rows.length === todo.length && rows.every((r) => r.ok), text = `${summary(rows, T)} · ${T('toplam süre')} ${fmt((Date.now() - t0) / 1000)}`;
    $('ba_stat').className = 'jobstat ' + (ok ? 'ok' : 'bad');
    $('ba_stat').textContent = (ok ? '✔ ' : '⚠ ') + text;
    log(`${ok ? '✔' : '⚠'} ${T('Toplu iş')}: ${text}`);
    A.playDone(ok);
    if (stop) return;
    if ($('ba_off').checked) { $('ba_off').checked = false; await root.ACOFF.run(); }   // ayar kaydedilmez: her seferinde bilerek secilir
  }
  $('ba_go').onclick = () => run().catch((e) => log('⚠ ' + e.message));
  $('ba_stop').onclick = () => { stop = true; if (inside && $('all_stop').onclick) $('all_stop').onclick(); else if (A.isBusy()) $('stop').onclick(); };      // duraklatilmisken / iki adim arasinda da durur
  $('ba_scan').onclick = () => scan().catch((e) => log('⚠ ' + e.message));
  $('ba_add').onclick = addFiles;
  $('ba_one').onclick = () => { if (!running) renderOne('').then(() => A.playDone(true), () => A.playDone(false)); };
  $('tl_batch').addEventListener('toggle', () => { if ($('tl_batch').open) scan().catch((e) => log('⚠ ' + e.message)); });
  paint();
  root.ACBATCH = { run, scan, renderOne, isRunning: () => running, place: () => at };
})(typeof window !== 'undefined' ? window : globalThis);
