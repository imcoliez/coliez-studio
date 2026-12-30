// Video sonu ekraninin muzigi. On cesidin her notasi burada hesaplanir; hicbir kayittan alinmaz, baskasinin parcasi degildir.
// Kisinin kendi muzik dosyasi da secilebilir: en vurucu yeri bulunur. Ekranin hareketi calan muzigin kendisinden olculur.
(function (root) {
  'use strict';
  const SR = 48000, STEPS = 16;   // olcu basina 16 adim
  const LEVEL = { tek: -19, alt: -30 };   // ortalama ses duzeyi (dBFS): 'tek' konusma kapaliyken, 'alt' konusmanin altinda
  // bars: [bas notasi, akor, ezgi]; ezgi 8 ya da 16 nota, 0 = sus. Vurus satirlarinda x = vur, o = hafif
  const SONGS = {
    sakin: { ad: 'Sakin', bpm: 84, lead: 'bell', pad: 'soft', bass: 'x.....x...x.....', kick: 'x.....x...x.....', snare: '....x.......x...', hat: 'o.x.o.x.o.x.o.x.', swing: 0.16, bars: [
      [38, [57, 60, 65, 69], [74, 0, 77, 76, 0, 72, 74, 0]], [43, [55, 59, 62, 65], [74, 0, 71, 72, 0, 67, 69, 0]], [36, [55, 59, 64, 67], [76, 0, 79, 76, 0, 74, 72, 0]], [45, [57, 60, 64, 67], [72, 0, 69, 72, 0, 76, 74, 0]]] },
    nese: { ad: 'Neşeli', bpm: 116, lead: 'pluck', pad: 'soft', bass: 'x..x..x.x..x..x.', kick: 'x...x...x...x...', snare: '....x.......x...', hat: '..x...x...x...xo', bars: [
      [36, [60, 64, 67], [76, 79, 0, 76, 84, 0, 79, 0]], [43, [59, 62, 67], [74, 79, 0, 74, 83, 0, 79, 0]], [45, [60, 64, 69], [76, 81, 0, 76, 84, 0, 81, 0]], [41, [57, 60, 65], [77, 81, 0, 77, 76, 0, 74, 0]]] },
    enerjik: { ad: 'Enerjik', bpm: 128, lead: 'saw', pad: 'saw', pump: true, bass: '..x...x...x...x.', kick: 'x...x...x...x...', snare: '....x.......x...', hat: '..x...x...x...x.', bars: [
      [45, [57, 60, 64], [81, 0, 0, 84, 0, 0, 83, 0, 81, 0, 0, 76, 0, 0, 79, 0]], [41, [57, 60, 65], [81, 0, 0, 84, 0, 0, 83, 0, 81, 0, 0, 77, 0, 0, 79, 0]], [36, [55, 60, 64], [79, 0, 0, 84, 0, 0, 83, 0, 79, 0, 0, 76, 0, 0, 74, 0]], [43, [55, 59, 62], [79, 0, 0, 83, 0, 0, 86, 0, 83, 0, 0, 79, 0, 0, 74, 0]]] },
    karanlik: { ad: 'Karanlık', bpm: 70, lead: 'bell', pad: 'dark', bass: 'x.......x.......', kick: 'x.........x.....', snare: '........x.......', hat: '................', bars: [
      [33, [57, 60, 64], [76, 0, 0, 72, 0, 0, 71, 0]], [29, [53, 57, 60], [72, 0, 0, 69, 0, 0, 68, 0]], [38, [57, 62, 65], [74, 0, 0, 77, 0, 0, 76, 0]], [28, [56, 59, 64], [71, 0, 0, 68, 0, 0, 64, 0]]] },
    destansi: { ad: 'Destansı', bpm: 92, lead: 'brass', pad: 'saw', bass: 'x..xx..xx..xx.xx', kick: 'x..x..x.x..x..xx', snare: '........x.......', hat: '................', bars: [
      [38, [50, 57, 62, 65], [74, 0, 0, 76, 77, 0, 76, 74]], [34, [53, 58, 62, 65], [77, 0, 0, 76, 74, 0, 70, 0]], [41, [53, 57, 60, 65], [72, 0, 0, 74, 77, 0, 81, 0]], [36, [52, 55, 60, 64], [79, 0, 0, 77, 76, 0, 72, 0]]] },
    retro: { ad: 'Retro', bpm: 140, lead: 'square', pad: 'square', dry: true, bass: 'x.x.x.x.x.x.x.x.', kick: 'x.......x.......', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', bars: [
      [36, [60, 64, 67], [72, 76, 79, 84, 79, 76, 72, 76, 79, 84, 88, 84, 79, 0, 76, 0]], [41, [60, 65, 69], [72, 77, 81, 84, 81, 77, 72, 77, 81, 84, 89, 84, 81, 0, 77, 0]], [43, [59, 62, 67], [74, 79, 83, 86, 83, 79, 74, 79, 83, 86, 91, 86, 83, 0, 79, 0]], [36, [60, 64, 67], [84, 0, 79, 0, 76, 0, 79, 0, 84, 0, 0, 0, 72, 0, 0, 0]]] },
    gece: { ad: 'Gece yolu', bpm: 104, lead: 'saw', pad: 'saw', pump: true, bass: 'x.xxx.xxx.xxx.xx', kick: 'x...x...x...x...', snare: '....x.......x...', hat: 'o.o.o.o.o.o.o.ox', bars: [
      [42, [57, 61, 66], [73, 0, 0, 76, 0, 0, 78, 0]], [38, [57, 62, 66], [81, 0, 0, 78, 0, 0, 76, 0]], [45, [57, 61, 64], [73, 0, 0, 76, 0, 0, 81, 0]], [40, [56, 59, 64], [80, 0, 0, 76, 0, 0, 71, 0]]] },
    gerilim: { ad: 'Gerilim', bpm: 110, lead: 'pluck', pad: 'dark', bass: 'x.x.x.x.x.x.x.x.', kick: 'x.......x..x....', snare: '............x...', hat: 'x.xox.xox.xox.xo', bars: [
      [36, [55, 60, 63], [72, 75, 72, 79, 72, 75, 72, 80, 72, 75, 72, 79, 72, 75, 74, 71]], [36, [56, 60, 63], [72, 75, 72, 80, 72, 75, 72, 79, 72, 75, 72, 80, 72, 75, 74, 75]], [41, [56, 60, 65], [72, 77, 72, 80, 72, 77, 72, 79, 72, 77, 72, 80, 79, 77, 75, 74]], [43, [55, 59, 62], [71, 74, 71, 79, 71, 74, 71, 80, 71, 74, 71, 79, 77, 75, 74, 71]]] },
    sokak: { ad: 'Sokak', bpm: 90, lead: 'pluck', pad: 'soft', bass: 'x.....x.x..x....', kick: 'x.....x.x..x....', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.xx', swing: 0.2, bars: [
      [40, [55, 59, 64], [76, 0, 79, 0, 83, 0, 81, 79]], [36, [55, 60, 64], [76, 0, 79, 0, 84, 0, 83, 79]], [45, [57, 60, 64], [76, 0, 81, 0, 84, 0, 83, 81]], [35, [54, 59, 63], [78, 0, 75, 0, 71, 0, 75, 78]]] },
    komik: { ad: 'Komik', bpm: 122, lead: 'pluck', pad: '', dry: true, bass: 'x...x...x...x...', kick: 'x.......x.......', snare: '....x.......x..o', hat: '..x...x...x...x.', bars: [
      [43, [59, 62, 67], [79, 0, 78, 79, 0, 74, 0, 71]], [38, [57, 62, 66], [74, 0, 73, 74, 0, 69, 0, 66]], [36, [60, 64, 67], [76, 0, 75, 76, 0, 79, 0, 84]], [43, [59, 62, 67], [83, 0, 82, 83, 79, 0, 67, 0]]] },
  };
  const NAMES = Object.keys(SONGS);
  // Karisik: oyunun havasina uyan cesitlerden biri; ayni video hep ayni parcayi alir, baska video baskasini
  const MOODS = [
    [/zomboid|resident|outlast|phasmo|silent hill|dead by|amnesia|horror|korku|lethal|visage|fnaf|five nights|last of us|dayz/i, ['karanlik', 'gerilim']],
    [/warband|bannerlord|skyrim|witcher|elden|souls|god of war|assassin|age of|total war|kingdom|manor|baldur|gothic|crusader/i, ['destansi', 'gerilim']],
    [/pubg|counter|cs ?2|cs:? ?go|valorant|call of duty|warzone|apex|battlefield|fortnite|rainbow|league|dota|overwatch|rust/i, ['enerjik', 'gece', 'gerilim']],
    [/gta|grand theft|mafia|cyberpunk|watch dogs|saints|schedule/i, ['sokak', 'gece', 'enerjik']],
    [/forza|need for speed|nfs|f1|gran turismo|assetto|racing|rocket league|beamng|truck|fifa|fc ?2\d|efootball|nba/i, ['gece', 'enerjik', 'retro']],
    [/minecraft|terraria|roblox|among us|fall guys|mario|pokemon|undertale|geometry/i, ['retro', 'nese', 'komik']],
    [/sims|stardew|simulator|cities|farming|house flipper|animal crossing|planet|euro truck/i, ['sakin', 'nese', 'sokak']],
    [/goat|gang beasts|human fall|supermarket|party|overcooked|getting over/i, ['komik', 'nese', 'retro']],
  ];
  function pick(game, video) {
    const hit = MOODS.find(([re]) => re.test(game || '')), list = hit ? hit[1] : NAMES;
    let h = 7;
    for (const ch of String(video || '')) h = (h * 31 + ch.charCodeAt(0)) % 1000003;
    return list[h % list.length];
  }

  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const N = 4096, wave = (harm) => { const t = new Float32Array(N + 1); for (let i = 0; i <= N; i++) t[i] = harm.reduce((s, a, k) => s + a * Math.sin((2 * Math.PI * (k + 1) * i) / N), 0); return t; };
  const series = (n, f) => Array.from({ length: n }, (_, k) => f(k + 1));
  let tabs = null;
  const tables = () => tabs || (tabs = {
    soft: wave([1, 0.35, 0.16, 0.08, 0.04]), bell: wave([1, 0.12, 0.3, 0.05, 0.08]), pluck: wave([1, 0.5, 0.33, 0.2, 0.12, 0.06]), low: wave([1, 0.55, 0.25, 0.12]), dark: wave([1, 0.2, 0.3, 0.05, 0.1]),
    saw: wave(series(9, (k) => 0.62 / k)), square: wave(series(9, (k) => (k % 2 ? 0.62 / k : 0))), brass: wave([0.7, 0.6, 0.45, 0.3, 0.18, 0.1]),
  });
  // Donus: [sol, sag] Float32Array
  function compose(name, dur, sr) {
    const S = SONGS[name], W = tables(), beat = 60 / S.bpm, bar = beat * 4, step = bar / STEPS, n = Math.round(dur * sr);
    const L = new Float32Array(n), R = new Float32Array(n), eL = new Float32Array(n), eR = new Float32Array(n), pL = new Float32Array(n), pR = new Float32Array(n);
    let seed = 11;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 1073741823.5 - 1; };
    const tone = (a, b, tab, f, at, len, gain, pan, env) => {
      const s = Math.round(at * sr), m = Math.min(n - s, Math.round(len * sr)), k = (f * N) / sr, gl = gain * (1 - pan), gr = gain * (1 + pan);
      let ph = 0;
      for (let i = 0; i < m; i++) { const v = tab[ph | 0] * env(i / sr, len); a[s + i] += v * gl; b[s + i] += v * gr; ph += k; if (ph >= N) ph -= N; }
    };
    const noise = (at, len, gain, fall, dull) => { const s = Math.round(at * sr), m = Math.min(n - s, Math.round(len * sr)); let last = 0; for (let i = 0; i < m; i++) { const x = rnd(), v = (dull ? x * 0.6 + last * 0.4 : x - last) * gain * Math.exp((-i / sr) * fall); last = x; L[s + i] += v; R[s + i] += v; } };
    const pad = (t, len) => Math.min(1, t / 0.12) * Math.min(1, (len - t) / 0.3), pluck = (t, len) => Math.min(1, t / 0.004) * Math.exp(-t * 5.5) * Math.min(1, (len - t) / 0.05), held = (t, len) => Math.min(1, t / 0.02) * Math.exp(-t * 2.4) * Math.min(1, (len - t) / 0.08), bass = (t, len) => Math.min(1, t / 0.006) * Math.exp(-t * 3) * Math.min(1, (len - t) / 0.03);
    const env = S.lead === 'brass' || S.lead === 'saw' ? held : pluck, late = (i) => (i % 2 ? (S.swing || 0) * step : 0), hits = (row, f) => { for (let i = 0; i < STEPS; i++) if (row[i] !== '.') f(i, row[i] === 'x' ? 1 : 0.5); };
    const kicks = [];
    for (let b = 0; b * bar < dur; b++) {
      const [low, chord, tune] = S.bars[b % S.bars.length], at = b * bar, each = STEPS / tune.length;
      if (S.pad) chord.forEach((m, i) => { const p = 0.5 - i * 0.12; tone(pL, pR, W[S.pad], hz(m) * 1.0014, at, bar + 0.2, 0.05, -p, pad); tone(pL, pR, W[S.pad], hz(m) * 0.9986, at, bar + 0.2, 0.05, p, pad); });
      else chord.forEach((m) => [1, 3].forEach((q) => tone(L, R, W.pluck, hz(m), at + q * beat, 0.3, 0.06, 0, pluck)));   // aksak eslik
      hits(S.bass, (i) => { let len = 1; while (i + len < STEPS && S.bass[i + len] === '.') len++; tone(L, R, W.low, hz(low < 36 ? low + 12 : low), at + i * step + late(i), Math.min(len * step, 0.9), 0.17, 0, bass); });
      tune.forEach((m, i) => { if (m) tone(eL, eR, W[S.lead], hz(m), at + i * each * step + late(i * each), S.dry ? 0.35 : 0.9, S.lead === 'square' || S.lead === 'saw' ? 0.07 : 0.11, i % 2 ? 0.3 : -0.3, env); });
      hits(S.kick, (i, g) => { const t0 = at + i * step + late(i), s = Math.round(t0 * sr); kicks.push(s); let ph = 0; for (let j = 0; j < 0.26 * sr && s + j < n; j++) { const t = j / sr; ph += (2 * Math.PI * (48 + 95 * Math.exp(-t * 38))) / sr; const v = Math.sin(ph) * Math.exp(-t * 13) * 0.42 * g; L[s + j] += v; R[s + j] += v; } });
      hits(S.snare, (i, g) => { noise(at + i * step + late(i), 0.18, 0.13 * g, 24, true); tone(L, R, W.soft, 190, at + i * step + late(i), 0.1, 0.09 * g, 0, pluck); });
      hits(S.hat, (i, g) => noise(at + i * step + late(i), 0.05, 0.035 * g, 90));
      if (b % 4 === 0) noise(at, 1.4, 0.05, 3.2);   // zil: dort olcude bir
    }
    // vurusta geri cekilen akor: dans muzigindeki nefes alma
    if (S.pump) kicks.forEach((s) => { for (let j = 0, m = Math.round(beat * 0.8 * sr); j < m && s + j < n; j++) { const g = 0.25 + 0.75 * (j / m); pL[s + j] *= g; pR[s + j] *= g; } });
    const d = Math.round(beat * 0.75 * sr), k = S.dry ? 0.15 : 0.38;
    for (let i = 0; i < n; i++) {
      const a = i >= d ? eR[i - d] * k : 0, b = i >= d ? eL[i - d] * k : 0;   // yanki sagdan sola gidip gelerek soner
      eL[i] += a; eR[i] += b; L[i] += eL[i] + pL[i]; R[i] += eR[i] + pR[i];
    }
    return [L, R];
  }

  // Duzeyi ayarlanmis, basi ve sonu yumusatilmis ses. Tepeler yumusakca sinirlanir, hicbir ornek tasmaz
  function level([L, R], sr, db) {
    const n = L.length, dur = n / sr, tail = Math.min(1.8, dur / 3);
    let sum = 0;
    for (let i = 0; i < n; i++) sum += L[i] * L[i] + R[i] * R[i];
    const gain = Math.pow(10, db / 20) / (Math.sqrt(sum / (2 * n)) || 1), lim = (x) => (Math.abs(x) < 0.6 ? x : Math.sign(x) * (0.6 + 0.3 * Math.tanh((Math.abs(x) - 0.6) / 0.3)));
    const out = [new Float32Array(n), new Float32Array(n)];
    for (let i = 0; i < n; i++) { const t = i / sr, e = Math.min(1, t / 0.12) * Math.pow(Math.min(1, (dur - t) / tail), 1.5); out[0][i] = lim(L[i] * gain) * e; out[1][i] = lim(R[i] * gain) * e; }
    return out;
  }
  function wav([L, R], sr) {
    const n = L.length, b = Buffer.alloc(44 + n * 4);
    b.write('RIFF', 0); b.writeUInt32LE(36 + n * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22);
    b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 4, 40);
    for (let i = 0; i < n; i++) { b.writeInt16LE(Math.round(L[i] * 32767), 44 + i * 4); b.writeInt16LE(Math.round(R[i] * 32767), 46 + i * 4); }
    return b;
  }

  // ---------- muzigi dinleme ----------
  const FFT = 1024, HOP = 1 / 50;
  function spectrum(x, at, re, im) {
    for (let i = 0; i < FFT; i++) { let r = 0, v = i; for (let b = 0; b < 10; b++) { r = (r << 1) | (v & 1); v >>= 1; } const s = x[at + i] || 0; re[r] = s * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / FFT)); im[r] = 0; }
    for (let len = 2; len <= FFT; len <<= 1) { const h = len >> 1, a = (-2 * Math.PI) / len; for (let k = 0; k < h; k++) { const c = Math.cos(a * k), s = Math.sin(a * k); for (let i = k; i < FFT; i += len) { const j = i + h, tr = re[j] * c - im[j] * s, ti = re[j] * s + im[j] * c; re[j] = re[i] - tr; im[j] = im[i] - ti; re[i] += tr; im[i] += ti; } } }
  }
  const mono = ([L, R], sr) => { const q = Math.max(1, Math.round(sr / 12000)), n = Math.floor(L.length / q), x = new Float32Array(n); for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < q; j++) s += L[i * q + j] + R[i * q + j]; x[i] = s / (2 * q); } return { x, sr: sr / q }; };
  const pct = (list, p) => { const s = Float32Array.from(list).sort(); return s[Math.min(s.length - 1, Math.floor(s.length * p))] || 0; };
  // Her an icin vurus: 0-1, vurusta sicrar sonra soner. all, low: o anki toplam ses ve kalin ses
  function listen(x, sr, rate) {
    const n = Math.max(1, Math.ceil((x.length / sr) * rate)), re = new Float32Array(FFT), im = new Float32Array(FFT), bin = sr / FFT;
    const low = new Float32Array(n), all = new Float32Array(n);
    for (let f = 0; f < n; f++) {
      spectrum(x, Math.max(0, Math.round((f / rate) * sr) - FFT / 4), re, im);
      for (let i = 2; i < FFT / 2; i++) { const v = Math.hypot(re[i], im[i]); all[f] += v; if (i * bin < 160) low[f] += v; }
    }
    const rise = (s) => s.map((v, i) => Math.max(0, v - (i ? s[i - 1] : 0) - (i > 1 ? Math.max(0, s[i - 1] - s[i - 2]) * 0.3 : 0))), a = rise(low), c = rise(all), ka = pct(a, 0.97) || 1, kc = pct(c, 0.97) || 1;
    const beat = new Float32Array(n), fall = Math.exp(-1 / (rate * 0.16));
    for (let f = 0; f < n; f++) { const hit = Math.min(1, (0.75 * a[f]) / ka + (0.25 * c[f]) / kc); beat[f] = Math.max(hit > 0.5 ? hit : 0, f ? beat[f - 1] * fall : 0); }
    return { beat, all, low };
  }
  // Uzun parcanin en vurucu yeri: gur calinan, vurusu guclu ve oncesine gore birden acilan bolum; tam vurusta baslar. Donus: sn
  function best(x, sr, dur) {
    const total = x.length / sr;
    if (total <= dur + 0.5) return 0;
    const r = 1 / HOP, { all, low, beat } = listen(x, sr, r), n = all.length, ka = pct(all, 0.9) || 1, kl = pct(low, 0.9) || 1, sum = new Float64Array(n + 1);
    for (let i = 0; i < n; i++) sum[i + 1] = sum[i] + (0.6 * all[i]) / ka + (0.4 * low[i]) / kl;
    const mean = (a, b) => { a = Math.max(0, Math.round(a)); b = Math.min(n, Math.round(b)); return b > a ? (sum[b] - sum[a]) / (b - a) : 0; };
    let top = -1, at = 0;
    for (let i = 0; i + dur * r <= n; i++) {
      if (i && !(beat[i] > 0.6 && beat[i] > beat[i - 1])) continue;
      const v = mean(i, i + dur * r) + 0.6 * mean(i, i + 4 * r) - 0.35 * (i > 2 * r ? mean(i - 4 * r, i) : mean(i, i + 4 * r)) + 0.1 * beat[i];
      if (v > top + 1e-9) { top = v; at = i; }
    }
    return Math.max(0, at * HOP - 0.02);
  }

  const api = { SONGS, NAMES, LEVEL, SR, pick, compose, level, wav, mono, listen, best };
  if (typeof module !== 'undefined' && module.exports && typeof window === 'undefined') { module.exports = api; return; }
  root.ACSONMUZIK = api;
})(typeof window === 'undefined' ? {} : window);
