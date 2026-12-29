// Oyunlarin sesleri: kart, tas, pul, zar, bardak sesleri burada hesaplanir. Ses dosyasi, internet ya da lisans yok.
// Her ses once kisa bir diziye cizilir (render: saf, denenebilir), sonra calinir.
(function (root) {
  'use strict';
  const RATE = 44100, PEAK = 0.5, TAU = Math.PI * 2;
  // Ses takimlari (cay dukkani): perde, cinlama, ustten kesme (Hz) ve ozel hal
  const SETS = {
    klasik: { pitch: 1, ring: 1, top: 14000 },
    kadife: { pitch: 0.8, ring: 0.7, top: 1700 },
    ahsap: { pitch: 0.66, ring: 1.3, top: 3600 },
    mermer: { pitch: 1.22, ring: 1.8, top: 16000 },
    cam: { pitch: 1.6, ring: 3.6, top: 18000 },
    teneke: { pitch: 1.05, ring: 3.4, top: 15000, clang: 1 },
    plak: { pitch: 0.94, ring: 1.1, top: 4200, crackle: 1 },
    atari: { pitch: 1, ring: 1.4, top: 12000, square: 1 },
    kutu: { pitch: 1.35, ring: 2.6, top: 9000, sweet: 1 },
    can: { pitch: 1.12, ring: 3, top: 16000, sweet: 1, clang: 0.5 },
    kurgu: { pitch: 1.3, ring: 0.6, top: 9000, square: 0.5 },
    bambu: { pitch: 0.84, ring: 0.45, top: 6500 },
    su: { pitch: 0.72, ring: 2, top: 2400, glide: 0.6, echo: 1 },
    robot: { pitch: 0.88, ring: 1, top: 7500, square: 1, echo: 1 },
    davul: { pitch: 0.5, ring: 0.8, top: 2800, clang: 0.2 },
    kristal: { pitch: 1.85, ring: 3, top: 18000, sweet: 1 },
    gramofon: { pitch: 0.9, ring: 1.6, top: 3200, crackle: 1, sweet: 1 },
    kalimba: { pitch: 1.5, ring: 2.2, top: 5500, sweet: 1 },
    salon: { pitch: 0.95, ring: 2.8, top: 9000, echo: 1 },
    uzay: { pitch: 1.1, ring: 2.4, top: 12000, glide: 1, echo: 1 },
  };
  // Ayni ses her bilgisayarda ayni cikar
  function dice(seed) { let x = seed >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; }
  // Parcalar: ton [t: baslangic (sn), f, guc, sonme (sn)], hisirti [t, guc, sonme, alt Hz, ust Hz, giris (sn)]
  const tone = (t, f, a, d) => ({ t, f, a, d }), hiss = (t, a, d, lo, hi, rise) => ({ t, a, d, lo, hi, rise: rise || 0.001 });
  const bell = (t, f, a, d) => [tone(t, f, a, d), tone(t, f * 2.76, a * 0.42, d * 0.55), tone(t, f * 5.4, a * 0.18, d * 0.3)];   // cay kasiginin bardaga vurusu
  const clack = (t, g, k) => [tone(t, 1850 * k, 0.5 * g, 0.018), tone(t, 3120 * k, 0.32 * g, 0.012), tone(t, 5050 * k, 0.16 * g, 0.007), tone(t, 340 * k, 0.5 * g, 0.03), hiss(t, 0.35 * g, 0.006, 1500, 9000)];   // okey tasi / tavla pulu
  const wood = (t, g, k) => [tone(t, 215 * k, 0.8 * g, 0.045), tone(t, 560 * k, 0.45 * g, 0.026), tone(t, 1240 * k, 0.22 * g, 0.012), hiss(t, 0.3 * g, 0.008, 400, 4500)];
  const card = (t, g) => [hiss(t, 0.8 * g, 0.028, 1400, 7500, 0.012), hiss(t + 0.03, 0.7 * g, 0.012, 300, 3200), tone(t + 0.03, 165, 0.35 * g, 0.025)];
  const chip = (t, g, k) => [tone(t, 3350 * k, 0.45 * g, 0.03), tone(t, 4900 * k, 0.3 * g, 0.022), tone(t, 7100 * k, 0.12 * g, 0.012), hiss(t, 0.2 * g, 0.005, 3000, 11000)];
  const flat = (lists) => [].concat(...lists);
  const many = (n, f) => flat(Array.from({ length: n }, (_, i) => f(i)));
  // ad: [parcalari ureten, ses gucu (0-1), ezgi mi (takimin perdesi degistirmez)]
  const RECIPE = {
    kart: [() => card(0, 1), 0.6],
    dagit: [(r) => many(6, (i) => card(i * 0.085 + r() * 0.012, 0.7 + r() * 0.3)), 0.5],
    topla: [(r) => [hiss(0, 0.6, 0.11, 900, 6000, 0.07)].concat(many(4, (i) => card(0.05 + i * 0.045 + r() * 0.01, 0.55))), 0.6],
    tas: [() => clack(0, 1, 1), 0.75],
    tascek: [() => [hiss(0, 0.22, 0.05, 1200, 5000, 0.03)].concat(clack(0.075, 0.8, 0.9)), 0.55],
    tasdiz: [(r) => many(11, (i) => clack(i * 0.042 + r() * 0.02, 0.35 + r() * 0.55, 0.88 + r() * 0.26)), 0.6],
    figur: [() => wood(0, 1, 1), 0.75],
    figurye: [() => wood(0, 0.55, 1.35).concat(wood(0.085, 1, 0.9)), 0.8],
    pul: [() => clack(0, 0.6, 0.72).concat(wood(0, 0.8, 1.25)), 0.75],
    pulkir: [() => clack(0, 1, 0.9).concat(wood(0, 0.7, 1.4), clack(0.11, 0.7, 0.7), wood(0.11, 0.9, 1)), 0.85],
    dama: [() => wood(0, 1, 1.5).concat(clack(0, 0.25, 0.6)), 0.75],
    damaye: [() => wood(0, 0.8, 1.7).concat(wood(0.13, 1, 1.4), clack(0.13, 0.35, 0.65)), 0.85],
    zar: [(r) => many(5, (i) => clack(i * 0.052 + r() * 0.015, 0.25 + r() * 0.2, 1.25 + r() * 0.3)).concat(
      many(8, (i) => { const t = 0.34 + 0.52 * (1 - Math.pow(1 - i / 8, 1.7)), g = 1 - i * 0.1; return clack(t, g * 0.75, 1.1 + r() * 0.35).concat(wood(t, g * 0.4, 1.3 + r() * 0.3)); })), 0.8],
    cip: [(r) => many(4, (i) => chip(i * 0.055 + r() * 0.012, 0.6 + r() * 0.4, 0.94 + r() * 0.13)), 0.5],
    tik: [() => [tone(0, 1150, 0.5, 0.012), tone(0, 2300, 0.2, 0.007)], 0.28],
    yetmez: [() => [tone(0, 196, 0.8, 0.07), tone(0.15, 147, 0.9, 0.1)], 0.45, 1],
    sah: [() => bell(0, 660, 0.7, 0.2).concat(bell(0.12, 494, 0.8, 0.3)), 0.4, 1],
    elkazan: [() => bell(0, 784, 0.7, 0.22).concat(bell(0.1, 1047, 0.9, 0.38)), 0.45, 1],
    elkaybet: [() => [tone(0, 330, 0.7, 0.13), tone(0.15, 262, 0.8, 0.2)], 0.38, 1],
    kazan: [() => many(5, (i) => bell(i * 0.115, [523, 659, 784, 1047, 1319][i], 0.7, i === 4 ? 0.6 : 0.26)).concat(bell(0.46, 784, 0.4, 0.5)), 0.6, 1],
    kaybet: [() => many(4, (i) => [tone(i * 0.17, [392, 349, 311, 262][i], 0.8, i === 3 ? 0.36 : 0.15), tone(i * 0.17, [392, 349, 311, 262][i] * 2, 0.2, 0.1)]), 0.42, 1],
    rozet: [() => many(6, (i) => bell(i * 0.07, [784, 988, 1175, 1568, 1976, 2349][i], 0.55, 0.34)), 0.42, 1],
    kasa: [(r) => bell(0, 1568, 0.6, 0.2).concat(bell(0.09, 2093, 0.8, 0.42), many(3, (i) => chip(0.2 + i * 0.05 + r() * 0.01, 0.4, 1))), 0.45, 1],
    cay: [(r) => [hiss(0, 0.5, 0.5, 500, 2600, 0.12)].concat(many(16, (i) => [tone(0.05 + i * 0.038 + r() * 0.02, 420 + i * 34 + r() * 160, 0.16, 0.022)]), many(4, (i) => bell(0.86 + i * 0.14, 1760 + (i % 2) * 180, 0.5, 0.14))), 0.5, 1],
    ye: [(r) => many(3, (i) => many(5, () => [hiss(i * 0.3 + r() * 0.09, 0.45 + r() * 0.4, 0.014, 700, 5200)])), 0.5, 1],
  };
  function render(name, set, rate) {
    const R = rate || RATE, [make, gain, song] = RECIPE[name], S = SETS[set] || SETS.klasik, r = dice(name.length * 7919 + name.charCodeAt(0) * 31 + name.charCodeAt(name.length - 1)), parts = make(r);
    const pitch = song ? 1 : S.pitch, end = Math.max(...parts.map((p) => p.t + (p.rise || 0) + p.d * (p.f ? S.ring : 1) * 6)) + (S.echo ? 0.3 : 0) + 0.02, out = new Float32Array(Math.ceil(Math.min(end, 2.4) * R));
    for (const p of parts) { if (p.f) addTone(out, p, S, pitch, R); else addHiss(out, p, S, R, r); }
    shape(out, S, R, r);
    let top = 0; for (const v of out) top = Math.max(top, Math.abs(v));
    const k = top ? (PEAK * gain) / top : 0, tail = Math.min(out.length, Math.round(0.02 * R));
    for (let i = 0; i < out.length; i++) out[i] *= k * Math.min(1, (out.length - 1 - i) / tail);   // sonu citlamaz
    return out;
  }
  function addTone(out, p, S, pitch, R) {
    const f = Math.min(p.f * pitch, R * 0.45), d = p.d * S.ring, a = Math.floor(p.t * R), n = Math.min(out.length - a, Math.ceil(d * 7 * R)), rise = 0.0008 * R;
    let ph = 0;
    for (let i = 0; i < n; i++) {
      ph += (TAU * f * (S.glide ? 1 + 0.35 * Math.exp(-i / (0.03 * R)) : 1)) / R;
      let v = Math.sin(ph);
      if (S.square) v = v * (1 - S.square) + (v >= 0 ? 0.6 : -0.6) * S.square;
      if (S.clang) v = v * (1 - 0.3 * S.clang) + S.clang * (0.45 * Math.sin(ph * 1.47) + 0.25 * Math.sin(ph * 2.09));
      if (S.sweet) v = v * 0.75 + 0.35 * Math.sin(ph * 2) * Math.exp(-i / (d * 0.4 * R));   // oktav: parlak cinlama
      out[a + i] += v * p.a * Math.min(1, i / rise) * Math.exp(-i / (d * R));
    }
  }
  function addHiss(out, p, S, R, r) {
    const a = Math.floor(p.t * R), n = Math.min(out.length - a, Math.ceil((p.rise + p.d * 6) * R)), lo = 1 - Math.exp((-TAU * p.lo) / R), hi = 1 - Math.exp((-TAU * Math.min(p.hi, R * 0.45)) / R), rise = p.rise * R, hold = S.square === 1 ? Math.max(1, Math.round(R / 7000)) : 1;
    let low = 0, band = 0, x = 0;
    for (let i = 0; i < n; i++) {
      if (i % hold === 0) x = r() * 2 - 1;
      band += hi * (x - band); low += lo * (band - low);
      out[a + i] += (band - low) * p.a * (i < rise ? i / rise : Math.exp(-(i - rise) / (p.d * R)));
    }
  }
  // Takimin rengi: ustten kesme (iki kez), yanki ve plak citirtisi
  function shape(out, S, R, r) {
    const k = 1 - Math.exp((-TAU * Math.min(S.top, R * 0.45)) / R);
    let a = 0, b = 0;
    for (let i = 0; i < out.length; i++) { a += k * (out[i] - a); b += k * (a - b); out[i] = b; }
    if (S.echo) { const d = Math.round(0.11 * R); for (let i = d; i < out.length; i++) out[i] += out[i - d] * 0.38; }
    if (S.crackle) for (let i = 0; i < out.length; i++) if (r() < 14 / R) out[i] += (r() - 0.5) * 0.5;
  }

  // Bir hamlede hangi sesler calar: [ad, gecikme (ms)]. Olay adlari oyunlarin kendi olaylaridir; 'matchLost' Chat Coliez kaybetti demektir
  function cues(game, ev, who) {
    const has = (re) => ev.some((e) => re.test(e)), out = [], add = (n, ms) => out.push([n, ms || 0]);
    if (game === 'pisti') {
      if (who !== null && who !== undefined && !has(/^(start|restart)$/)) add('kart');
      if (has(/Take|Pisti/)) add('topla', 170);
      if (has(/^youPisti|^youValePisti/)) add('elkazan', 330);
      if (has(/^(bot|other)(Vale)?Pisti/)) add('elkaybet', 330);
      if (has(/^deal$/)) add('dagit', 260);
    } else if (game === 'b21') {
      if (has(/^deal$/)) { add('cip'); add('dagit', 200); }
      else if (has(/^(double|split)$/)) { add('cip'); add('kart', 200); }
      else if (has(/^(hit|youBust|dealerDraw)$/)) add('kart');
      else if (has(/^stand/)) add('tik');
      if (has(/^(blackjack|dealerBust|youWin)$/)) { add('elkazan', 320); add('cip', 520); }
      if (has(/^(youLose|dealerNatural|youBust)$/)) add('elkaybet', 320);
    } else if (game === 'okey') {
      if (has(/^deal$/)) add('tasdiz');
      if (has(/^draw$|Take$/)) add('tascek');
      if (has(/^discard$|Show$|ThrowOkey$/)) add('tas');
      if (has(/Finish$|Pairs$/)) { add('tas'); if (!has(/^match/)) add(has(/^you/) ? 'elkazan' : 'elkaybet', 200); }
    } else if (game === 'satranc') {
      if (has(/Capture$|Queen$/)) add('figurye'); else if (has(/^(move|castle|promo|undo)$/)) add('figur');
      if (has(/^castle$/)) add('figur', 110);
      if (has(/Check$/) && !has(/^match/)) add('sah', 130);
    } else if (game === 'tavla') {
      if (has(/^roll$|Cift$|Duses$/)) add('zar');
      if (has(/Hit$/)) add('pulkir'); else if (has(/^move$|Off$/)) add('pul');
      if (has(/Win$|Mars$/) && !has(/^match/)) add(has(/^you(Win|Mars)$/) ? 'elkazan' : 'elkaybet', 200);
    } else if (game === 'dama') {
      if (has(/Capture$|Coklu$/)) add('damaye'); else if (has(/^(move|undo)$/)) add('dama');
      if (has(/Dama$/) && !has(/^match/)) add(has(/^youDama$/) ? 'elkazan' : 'elkaybet', 220);
    }
    if (has(/^matchLost$/)) add('kazan', 320); else if (has(/^match(Won|Other)$/)) add('kaybet', 320);
    return out;
  }
  const ENTER = { pisti: 'dagit', b21: 'cip', okey: 'tasdiz', satranc: 'figur', tavla: 'pul', dama: 'dama' };

  // ---------- calma ----------
  let ctx = null, set = 'klasik';
  const RESULT = ['elkazan', 'elkaybet', 'kazan', 'kaybet', 'rozet', 'sah'], SHOP = ['kasa', 'cay', 'ye', 'tik', 'yetmez'];
  const kindOf = (name) => (RESULT.includes(name) ? 'sonuc' : SHOP.includes(name) ? 'dukkan' : 'tas');
  // Kisinin yuzdeleri (js/volume.js): genel x tur x rakip
  function loud(name, rival) { const V = root.ACVOL, of = (k) => (V ? V.level(k) : 1); return of('oyun') * of(kindOf(name)) * (rival ? of('rakip') : 1); }
  const made = {};
  function buffer(name, kind) {
    const key = kind + '/' + name;
    if (!made[key]) { const d = render(name, kind, ctx.sampleRate); made[key] = ctx.createBuffer(1, d.length, ctx.sampleRate); made[key].getChannelData(0).set(d); }
    return made[key];
  }
  // o: {ms: gecikme, vol: 0-1, rival: rakibin hamlesi, set: baska takimdan dinletme}
  function play(name, o) {
    const w = o || {}, user = loud(name, w.rival);
    if (!(user > 0) || !RECIPE[name] || root.document.hidden || !root.AudioContext) return;
    try {
      if (!ctx) ctx = new root.AudioContext();
      if (ctx.state === 'suspended') ctx.resume();
      const s = ctx.createBufferSource(), g = ctx.createGain(), call = root.ACCALL && root.ACCALL.on && root.ACCALL.on();
      s.buffer = buffer(name, w.set && SETS[w.set] ? w.set : set);
      s.playbackRate.value = RECIPE[name][2] ? 1 : 0.96 + Math.random() * 0.08;   // ust uste ayni ses makine gibi durmaz
      g.gain.value = (w.vol === undefined ? 1 : w.vol) * user * (call ? 0.25 : 1);          // telefonda konusurken geride kalir
      s.connect(g); g.connect(ctx.destination); s.start(ctx.currentTime + (w.ms || 0) / 1000);
    } catch (e) { ctx = null; }   // ses aygiti yoksa oyun sessiz surer
  }
  const moved = (game, ev, who) => cues(game, ev, who).forEach(([n, ms]) => play(n, { ms, rival: !!who }));
  const enter = (game) => play(ENTER[game]);
  const rest = () => { if (ctx && ctx.state === 'running') ctx.suspend().catch(() => {}); };   // masa kapaninca ses aygiti birakilir
  const api = { SETS, NAMES: Object.keys(RECIPE), PEAK, render, cues, play, moved, enter, rest, kindOf, loud, use(x) { set = SETS[x] ? x : 'klasik'; } };
  root.ACOSES = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
