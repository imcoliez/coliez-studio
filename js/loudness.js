// Ses dengeleme: kisik konusma duyulur, bagirma kulak tirmalamaz, video YouTube seviyesine gelir. Kliplerin ses ayarina
// (Level) yazilir; sansurun ses kisma noktalari carpim oldugu icin aynen kalir (sifir yine sifir).
(function (root) {
  'use strict';
  const TARGET = -20;         // konusmanin hedef seviyesi (dB RMS): YouTube'un -14 LUFS'una denk gelir
  const UP = 10, DOWN = -14;  // en cok bu kadar acar / kisar (dB)
  const PULL = 0.6;           // kisik ve yuksek yerler ortaya bu oranda cekilir: ses duzlesip cansizlasmasin
  const CEIL = -9;            // bir anlik seviye bunun ustune cikmaz (tepe noktasi ~0 dB)
  const BLOCK = 0.5, SMOOTH = 3, SPEECH_DROP = 18, SILENT = -60;
  const BURST_OVER = 13, BURST_PAD = 0.03, BURST_MAX = 2.5, BURST_JOIN = 0.25;
  const EASE = 0.7;           // bu kadar dB'lik sapma icin ayri nokta konmaz
  const db2lin = (d) => Math.pow(10, d / 20);
  const mean = (a, i0, i1, min) => { let s = 0, n = 0; for (let i = i0; i < i1; i++) if (a[i] > min) { s += Math.pow(10, a[i] / 10); n++; } return n ? 10 * Math.log10(s / n) : -100; };
  const middle = (list) => { const s = list.slice().sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : -100; };

  // Konusmanin genel seviyesi. speech: [[s, e]] konusulan yerler (bos ise sesin yuksek yarisi)
  function voiceLevel(lv, step, speech) {
    const out = [];
    for (const [a, b] of speech || []) { const v = mean(lv, Math.floor(a / step), Math.min(lv.length, Math.ceil(b / step)), SILENT); if (v > SILENT) out.push(v); }
    if (out.length >= 5) return middle(out);
    const n = Math.round(BLOCK / step), all = [];
    for (let i = 0; i < lv.length; i += n) { const v = mean(lv, i, Math.min(lv.length, i + n), SILENT); if (v > SILENT) all.push(v); }
    all.sort((x, y) => x - y);
    return all.length ? all[Math.floor(all.length * 0.7)] : -100;
  }

  // Ses patlamalari: konusma seviyesinin cok ustune cikan kisa yerler -> [{s, e, over}]
  function bursts(lv, step, voice) {
    const top = Math.max(voice + BURST_OVER, SILENT), out = [];
    for (let i = 0; i < lv.length; i++) {
      if (lv[i] <= top) continue;
      const t = i * step, l = out[out.length - 1];
      if (l && t - l.e <= BURST_JOIN) { l.e = t + step; l.peak = Math.max(l.peak, lv[i]); } else out.push({ s: t, e: t + step, peak: lv[i] });
    }
    return out.filter((b) => b.e - b.s <= BURST_MAX).map((b) => ({ s: b.s, e: b.e, over: b.peak - top }));
  }

  // lv: 10 ms'lik seviyeler (dB) -> {points: [[sn, dB]], voice, gain, bursts} | null (ses yok). even: false ise yalnizca patlamalar kisilir
  function plan(lv, step, speech, even = true, cutAlready = false) {
    const voice = voiceLevel(lv, step, speech);
    if (voice <= SILENT) return null;
    const base = even ? Math.max(DOWN, Math.min(UP, TARGET - voice)) : 0, n = Math.max(1, Math.round(BLOCK / step)), m = Math.ceil(lv.length / n);
    // blok basina yerel seviye; konusma yoksa (sessizlik, yalnizca oyun sesi) komsu konusmanin ayari surer, gurultu acilmaz
    const want = new Array(m).fill(null), said = new Uint8Array(m);
    for (const [a, b] of speech || []) for (let k = Math.floor(a / BLOCK); k <= Math.floor(b / BLOCK) && k < m; k++) said[k] = 1;
    const blocks = bursts(lv, step, voice), hot = new Uint8Array(lv.length);
    // patlama icindeki ornekler bir kez isaretlenir (uzun videoda her ornek icin butun patlamalara bakmak saniyeler suruyordu)
    for (const b of blocks) for (let i = Math.max(0, Math.floor(b.s / step) - 2); i < Math.min(lv.length, Math.ceil(b.e / step) + 3); i++) if (i * step >= b.s - step && i * step < b.e + step) hot[i] = 1;
    for (let k = 0; k < m; k++) {
      const vals = [];
      for (let i = k * n; i < Math.min(lv.length, (k + 1) * n); i++) if (!hot[i]) vals.push(lv[i]);
      const v = mean(vals, 0, vals.length, voice - 40);
      const talk = speech && speech.length ? said[k] : v > voice - SPEECH_DROP;
      if (talk && v > SILENT) want[k] = even ? base + (voice - v) * PULL : 0;
      else if (even && v > voice) want[k] = base + (voice - v) * PULL;   // konusma yokken cok yuksek oyun sesi de kisilir
    }
    let last = null;
    for (let k = 0; k < m; k++) { if (want[k] === null) want[k] = last; else last = want[k]; }
    for (let k = m - 1, nx = base; k >= 0; k--) { if (want[k] === null) want[k] = nx; else nx = want[k]; }
    const pts = [], r = Math.round(SMOOTH / BLOCK / 2);
    for (let k = 0; k < m; k++) {
      let s = 0, c = 0;
      for (let j = Math.max(0, k - r); j <= Math.min(m - 1, k + r); j++) { s += want[j]; c++; }
      let g = s / c, peak = -100;
      for (let i = Math.max(0, (k - 1) * n); i < Math.min(lv.length, (k + 2) * n); i++) if (lv[i] > peak && !hot[i]) peak = lv[i];
      g = Math.max(DOWN, Math.min(UP, g));
      if (even && g > 0) g = Math.max(0, Math.min(g, CEIL - peak));
      pts.push([(k + 0.5) * BLOCK, g]);
    }
    const at = (t) => valueAt(pts, t);
    // patlamalar hizli iner, hizli cikar
    const cut = (cutAlready ? [] : blocks).map((b) => { const g = Math.min(at(b.s), at(b.e)); const need = Math.max(b.over, voice + BURST_OVER + b.over + g - CEIL); return { s: b.s, e: b.e, g0: at(b.s), g1: at(b.e), low: Math.max(DOWN * 1.5, g - Math.max(0, need)) }; });
    let points = simplify(pts, EASE);
    for (const c of cut) {
      points = points.filter((p) => p[0] < c.s - BURST_PAD - 0.02 || p[0] > c.e + BURST_PAD * 3 + 0.02);
      points.push([Math.max(0, c.s - BURST_PAD), c.g0], [c.s, c.low], [c.e, c.low], [c.e + BURST_PAD * 3, c.g1]);
    }
    points.sort((a, b) => a[0] - b[0]);
    return { points: points.map((p) => [+p[0].toFixed(3), +p[1].toFixed(2)]), voice, gain: base, bursts: blocks };
  }
  function valueAt(pts, t) {
    if (!pts.length) return 0;
    if (t <= pts[0][0]) return pts[0][1];
    let lo = 0, hi = pts.length - 1;
    if (t >= pts[hi][0]) return pts[hi][1];
    while (hi - lo > 1) { const k = (lo + hi) >> 1; if (pts[k][0] <= t) lo = k; else hi = k; }
    const a = pts[lo], b = pts[hi];
    return a[1] + (b[1] - a[1]) * (b[0] > a[0] ? (t - a[0]) / (b[0] - a[0]) : 0);
  }
  // Dogruya yakin noktalar atilir (Ramer-Douglas-Peucker, ozyinelemesiz)
  function simplify(pts, tol) {
    if (pts.length < 3) return pts.slice();
    const keep = new Uint8Array(pts.length), todo = [[0, pts.length - 1]];
    keep[0] = keep[pts.length - 1] = 1;
    while (todo.length) {
      const [a, b] = todo.pop();
      let far = 0, at = -1;
      for (let i = a + 1; i < b; i++) { const d = Math.abs(pts[i][1] - valueAt([pts[a], pts[b]], pts[i][0])); if (d > far) { far = d; at = i; } }
      if (far > tol) { keep[at] = 1; todo.push([a, at], [at, b]); }
    }
    return pts.filter((p, i) => keep[i]);
  }
  // Klip basina yazilacaklar: {s, e, one} (tek deger) ya da {s, e, keys: [[klip ici sn, dB]]}. Degismeyen klip listeye girmez
  function perClip(points, clips) {
    const out = [];
    for (const c of clips) {
      const inside = points.filter((p) => p[0] > c.start + 0.01 && p[0] < c.end - 0.01).map((p) => [p[0] - c.start, p[1]]);
      const keys = [[0, valueAt(points, c.start)]].concat(inside, [[c.end - c.start, valueAt(points, c.end)]]);
      const vs = keys.map((k) => k[1]), lo = Math.min(...vs), hi = Math.max(...vs);
      if (hi < 0.3 && lo > -0.3) continue;
      if (hi - lo < 1) out.push({ s: c.start, e: c.end, one: +((hi + lo) / 2).toFixed(2) });
      else out.push({ s: c.start, e: c.end, keys: keys.map((k) => [+k[0].toFixed(3), +k[1].toFixed(2)]) });
    }
    return out;
  }

  const api = { plan, bursts, voiceLevel, perClip, valueAt, simplify, db2lin, TARGET };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  const A = root.ACF, U = root.ACTOOLS_UI;
  if (!A || !U || typeof document === 'undefined') return;

  const { T, log } = A;
  // Hangi sequence'ler dengelendi: ayni is ust uste binmesin
  const KEY = 'coliezautocut_levelseqs', MAX_SEQS = 200, PAGE = 25;
  const done = () => { try { const l = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; } };
  const sig = async (id) => (await U.jsx('toolLevelSig', { seqId: id })).join('|');
  // kayit: {id, was: dengelemeden onceki ses ayarlarinin ozeti}. Ayarlar ona donduyse islem geri alinmis demektir
  // even: false kaydi yalnizca patlamalarin kisildigini soyler; sesler sonradan dengelenebilir
  const state = async (id) => { const r = done().find((x) => x && x.id === id); return !r || !r.was || (await sig(id)) === r.was ? '' : r.even === false ? 'bursts' : 'even'; };
  const isDone = async (id, even = true) => { const s = await state(id); return s === 'even' || (s === 'bursts' && !even); };
  const setDone = (id, was, even) => { try { localStorage.setItem(KEY, JSON.stringify([{ id, was, even }].concat(done().filter((x) => x && x.id !== id)).slice(0, MAX_SEQS))); } catch (e) { /* bir dahaki sefere yeniden sorulur */ } };

  // o.even: false -> yalnizca ses patlamalari kisilir. Donus: rapor yazisi
  async function apply(f, o) {
    const even = !(o && o.even === false), id = f.info.seqId;
    const was = await state(id);
    if (was === 'even' || (was && !even)) return T('Sesler zaten dengeli, dokunulmadı.');
    const info = await U.seqInfo(), lv = await U.timelineLevels(f.clips, info.end, T('Ses seviyesi'));
    let speech = [];
    // konusma yerleri yalnizca yazisi hazirsa kullanilir: ses dengelemek icin video bastan yaziya dokulmez
    if (o && o.words) speech = o.words.map((w) => [w.s, w.e]);
    const p = plan(lv, A.WIN, speech, even, was === 'bursts');
    if (!p) return T('Ses bulunamadı, dokunulmadı.');
    const list = perClip(p.points, f.clips);
    const media = [...new Set(f.clips.map((c) => c.media))];
    let n = 0, bad = 0;
    if (list.length) setDone(id, await sig(id), even);   // yarida kalirsa da ikinci kez ust uste binmesin
    for (let i = 0; i < list.length; i += PAGE) {
      if (A.isCancelled()) throw new Error(T('İptal edildi.'));
      const q = await U.jsx('toolLevels', { seqId: id, media, clips: list.slice(i, i + PAGE) });
      n += +q[0]; bad += +q[1];
    }
    const up = p.gain >= 0 ? '+' : '';
    log(`✔ ${T('Ses dengelendi')}: ${T('konuşma')} ${p.voice.toFixed(1)} dB → ${(p.voice + p.gain).toFixed(1)} dB (${up}${p.gain.toFixed(1)}), ${n} ${T('klip')}, ${p.bursts.length} ${T('ses patlaması kısıldı')}${bad ? ` · ⚠ ${bad} ${T('klipte yapılamadı')}` : ''}`);
    if (!n && bad) throw new Error(T('Sesler ayarlanamadı: ses track\'i kilitli olabilir.'));
    return even ? `${T('Ses dengelendi')} (${up}${p.gain.toFixed(1)} dB) · ${p.bursts.length} ${T('ses patlaması kısıldı')}` : `${p.bursts.length} ${T('ses patlaması kısıldı')}`;
  }
  root.ACLOUD = Object.assign({ apply, isDone }, api);
})(typeof window !== 'undefined' ? window : globalThis);
