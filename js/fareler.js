// Fare kalabaligi: edit surerken Premiere'in ustunde gezip tiklar gibi yapan 50 renkli fare. Yalnizca goruntu: hicbir seye basmaz.
// Cizimi scripts/fareler.py yapar (odak almaz, tiklamayi gecirir, Premiere onde degilken gizlenir). Burasi yalnizca acar ve kapatir.
(function (root) {
  'use strict';
  const COUNT = 50, SHOW_S = 10, TICK_MS = 700, KEY = 'coliez_fareler', TRIES = 2;
  const TR = ['Boşluğu kesiyor', 'Altyazı yazıyor', 'Kapak çiziyor', 'Shorts arıyor', 'Küfrü bipliyor', 'Kahkahayı buldu', 'Başlık düşünüyor', 'Çay koyuyor', 'Yakınlaştırıyor', 'Sahneyi seçiyor',
    'Açıklama yazıyor', 'Etiket ekliyor', 'Sessizliği attı', 'Kareyi inceliyor', 'Logoyu koyuyor', 'Zamanı ayarlıyor', 'Rengi düzeltiyor', 'Bölümleri ayırıyor', 'Sesi dinliyor', 'Son kontrol',
    'Abone paneli', 'Kediyi seviyor', 'Yazıyı büyütüyor', 'Klibi taşıyor', 'Heyecanı ölçüyor'];
  const EN = ['Cutting silence', 'Writing captions', 'Painting cover', 'Finding Shorts', 'Bleeping swears', 'Found a laugh', 'Thinking of titles', 'Making tea', 'Zooming in', 'Picking a scene',
    'Writing description', 'Adding tags', 'Silence removed', 'Checking frame', 'Placing logo', 'Fixing timing', 'Fixing color', 'Splitting chapters', 'Listening', 'Final check',
    'Subscribe panel', 'Petting the cat', 'Making text bigger', 'Moving clip', 'Measuring hype'];

  // Surec yoneticisi. o: {start() -> surec | null, going(), on()}
  function make(o) {
    let me = null, seen = 0, until = 0, bad = 0;
    function open() {
      const p = o.start(); if (!p) return;
      me = p;
      const gone = (code) => { if (me === p) me = null; if (code) bad++; };   // acilamiyorsa israr edilmez, edit etkilenmez
      p.on('error', () => gone(1)); p.on('close', gone);
      if (p.stdin.on) p.stdin.on('error', () => {});
      p.stdin.write(JSON.stringify({ etiketler: o.labels(), sayi: COUNT }) + '\n');
    }
    function close() { if (!me) return; const p = me; me = null; try { p.stdin.end(); } catch (e) { /* zaten kapandi */ } }
    function tick(now) {
      const busy = o.on() && o.going();
      seen = busy ? seen + 1 : 0;   // bir anlik kucuk isler icin acilmaz
      const want = seen >= 2 || now < until;
      if (want && !me && bad < TRIES) open(); else if (!want && me) close();
    }
    return { tick, close, show(now) { bad = 0; until = now + SHOW_S * 1000; tick(now); }, isOpen: () => !!me };
  }
  const api = { make, TR, EN, COUNT };
  if (typeof module !== 'undefined' && module.exports && !root.document) { module.exports = api; return; }

  const A = root.ACF, st = root.ACSTUDIO, box = root.document.getElementById('fr_on');
  if (!A || !st || !box || process.platform !== 'win32') { if (box) box.closest('.fr').style.display = 'none'; return; }
  const calm = root.matchMedia && root.matchMedia('(prefers-reduced-motion:reduce)').matches;
  const on = () => { const v = root.localStorage.getItem(KEY); return v === null ? !calm : v === '1'; };
  const crowd = make({ on, going: () => root.ACOIS.going(), labels: () => (root.ACI18N && root.ACI18N.lang === 'en' ? EN : TR),
    start: () => (st.P.mainPy() ? require('child_process').spawn(st.P.mainPy(), ['-I', '-X', 'utf8', st.P.script('fareler.py')], { windowsHide: true, stdio: ['pipe', 'ignore', 'ignore'], env: st.pyEnv() }) : null) });
  box.checked = on();
  box.onchange = () => { root.localStorage.setItem(KEY, box.checked ? '1' : '0'); crowd.tick(Date.now()); };
  root.document.getElementById('fr_show').onclick = () => crowd.show(Date.now());
  setInterval(() => crowd.tick(Date.now()), TICK_MS);
  root.addEventListener('beforeunload', crowd.close);
  root.ACFARELER = crowd;
})(typeof window !== 'undefined' ? window : globalThis);
