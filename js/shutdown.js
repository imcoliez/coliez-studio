// Is bitince bilgisayari kapatma: once proje kaydedilir, geri sayim ve "Vazgec" gosterilir. Baska programda kaydedilmemis
// is varsa Windows kapanmayi durdurur (zorla kapatilmaz).
(function (root) {
  'use strict';
  const A = root.ACF;
  if (!A || typeof document === 'undefined') return;
  const { $, T, log } = A, SEC = 90;
  let timer = null, end = null;
  function stop(v) { clearInterval(timer); timer = null; $('offbox').classList.remove('show'); const f = end; end = null; if (f) f(v); }
  // Donus: kapatma komutu verildi mi
  async function run(spawn) {
    if (timer) return false;
    const saved = String(await A.evalJSX('botSave()'));
    if (saved !== 'OK') { log('⚠ ' + T('Proje kaydedilemedi, bilgisayar kapatılmadı: ') + saved.replace(/^ERR:?\s*/, '')); return false; }
    let left = SEC;
    const show = () => { $('off_sec').textContent = String(left); };
    show();
    $('off_no').onclick = () => stop(false);
    $('off_now').onclick = () => stop(true);
    $('offbox').classList.add('show');
    $('off_no').focus();
    const yes = await new Promise((res) => { end = res; timer = setInterval(() => { left--; if (left <= 0) stop(true); else show(); }, 1000); });
    if (!yes) { log('ℹ ' + T('Bilgisayarı kapatmaktan vazgeçildi.')); return false; }
    log('ℹ ' + T('İşler bitti, bilgisayar kapatılıyor.'));
    const exe = `${process.env.SystemRoot || 'C:\\Windows'}\\System32\\shutdown.exe`;
    const r = await (spawn || A.runProc)(exe, ['/s', '/t', '0'], { timeout: 20000 });
    if (r && r.code) { log('⚠ ' + T('Bilgisayar kapatılamadı.')); return false; }
    return true;
  }
  root.ACOFF = { run, cancel: () => stop(false), waiting: () => !!timer };
})(typeof window !== 'undefined' ? window : globalThis);
