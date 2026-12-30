// Sesli aramada laf kesme: Chat Coliez konusurken mikrofona gelen ses kendi yankisi mi, kisi mi konusuyor?
// Yankinin siddeti, calinan sesin siddetini sabit bir farkla izler; bu fark ogrenilir, belirgin asan ve konusma olan ses kisinindir.
(function (root) {
  'use strict';
  const STEP = 100, BACK = 800, AHEAD = 50, SILENT = -100;
  const LOUD = -45, LEARN = 8, KEEP = 100, OVER = 8, FLOOR_LOW = -52, FLOOR_HIGH = -38, NOISE_UP = 10, NEED = 5, OF = 6, SHORT = 2, CLEAR = 10;   // SHORT kare CLEAR dB daha belirginse kisa sozdur ("dur" 0,2-0,4 sn surer, NEED karesi hic dolmuyordu)
  const at = (list, q) => { const s = list.slice().sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(s.length * q))]; };
  // Ses orneklerinden 0,1 sn'lik siddetler (dB)
  function envelope(x, rate) {
    const n = Math.round(rate * STEP / 1000), out = [];
    for (let i = 0; i < x.length; i += n) { let e = 0; const end = Math.min(x.length, i + n); for (let k = i; k < end; k++) e += x[k] * x[k]; out.push(e ? Math.max(SILENT, 10 * Math.log10(e / (end - i))) : SILENT); }
    return out;
  }
  // Calinan seslerin zaman cizelgesi (ms): play() ekler, level() mikrofonda su an duyulabilecek en yuksek siddeti verir
  function speaker() {
    let list = [];
    return {
      play(from, db) { list = list.filter((p) => p.from + p.db.length * STEP > from - 3000).concat({ from, db }); },
      level(now) {
        let top = SILENT;
        for (const p of list) for (let i = Math.max(0, Math.floor((now - BACK - p.from) / STEP)); i < p.db.length && p.from + i * STEP <= now + AHEAD; i++) top = Math.max(top, p.db[i]);
        return top;
      }
    };
  }
  // Her 0,1 sn'lik mikrofon sesi icin cagrilir; kisi araya girdiyse true
  function watcher() {
    let gaps = [], mics = [], last = [], clear = [];
    return (mic, played, speech) => {
      const noise = mics.length >= LEARN ? at(mics, 0.2) : FLOOR_HIGH - NOISE_UP;
      let limit = Math.min(FLOOR_HIGH, Math.max(FLOOR_LOW, noise + NOISE_UP)), ready = true;
      if (played > LOUD) { ready = gaps.length >= LEARN; if (ready) limit = Math.max(limit, played + at(gaps, 0.8) + OVER); gaps = gaps.concat(mic - played).slice(-KEEP); }
      mics = mics.concat(mic).slice(-KEEP);
      // konusma karari 0,25 sn'de bir gelir ve gecmisi de kapsar: gurluk her karede sayilir, karar sonda sorulur
      last = last.concat(ready && mic > limit).slice(-OF);
      clear = clear.concat(ready && mic > limit + CLEAR).slice(-OF);
      if (!speech || (last.filter(Boolean).length < NEED && clear.filter(Boolean).length < SHORT)) return false;
      last = []; clear = [];
      return true;
    };
  }
  const api = { envelope, speaker, watcher, STEP };
  root.ACECHO = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
