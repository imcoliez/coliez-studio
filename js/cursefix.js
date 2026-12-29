// Yanlis yazilan kufurler: ses tanima kufru yildizliyor ('s**erim'), baska soze ceviriyor ('aman' / 'amına') ya da bitisik
// yaziyor ('amunakım'). Supheli her soz icin olasi yazilislar SESLE karsilastirilir, sese en cok uyan yazilir. Emin olunmazsa dokunulmaz.
(function (root) {
  'use strict';
  const S = root.ACSPEECH || (typeof require === 'function' ? require('./speech.js') : null);
  const VERSION = 1;
  const CURSES = ('siktir siktirin siktirgit sikerim sikeyim sikiyim sikicem sikeceğim sikecek siker sikti siktim siktin siktiler siktiğim siktiğimin sikim sikimde sikik sikiyo sikiyor sikiyorum sikiş sikin ' +
    'amına amını amın amcık amk göt götü götüm götüne götünü götünden götüme götveren orospu orospunun orospular orospuçocuğu piç piçi piçler piçin yarrak yarrağı yarrağım yarak taşak taşağı taşaklı ' +
    'ibne ibneler puşt pezevenk kahpe gavat yavşak kaltak bok boku bokunu boktan koyayım koyim koduğum kodumun koduğumun fuck fucking shit bitch').split(' ');
  // Kufure benzeyen gercek sozler: kufur sanilmis olabilir
  const TWINS = { amına: ['aman', 'yanına', 'anına'], amını: ['anını', 'yanını'], amın: ['aman', 'yanın'], siktir: ['sıktır'], sikti: ['sıktı'], siktim: ['sıktım'], siktin: ['sıktın'], sikim: ['sıkım', 'şekim'], sikerim: ['sıkarım', 'çekerim'],
    sikiyor: ['sıkıyor'], sikiyo: ['sıkıyo'], sikicem: ['sıkıcam'], göt: ['git', 'gör', 'kötü'], götü: ['kötü'], piç: ['biç', 'hiç'], piçi: ['biçi'], bok: ['bak', 'çok', 'yok'], boku: ['bunu', 'okul'], sik: ['sık'], amcık: ['azcık', 'amcı'] };
  const FIXED = [[/^(am+|aman)[ıiua]?n?[aıi]?k[ao]?y?[ıi]?[ıi]m$/, 'amına koyim'], [/^am+[ıi]n[aı]?(ğım|vıyım|goyim|goyum)$/, 'amına koyim'], [/^oros?bu|^orosp[iı]|^oruspu|^orspu/, 'orospu'], [/^sikidir$/, 'siktir'], [/^yarağ[ıi]m$/, 'yarrağım']];
  // Cok sik ve hep dogru duyulan sozler: bosuna dinlenmez
  const PLAIN = /^(bak|bakın|bakim|bakım|bakıyım|bugün.*|git|gitti.*|gidi|gta|get|bağı|sakin|yarı.*|pas|boş|sıkı|sokak)$/;
  const VOWEL = 'aeıioöuü', KIN = {};
  ['bp', 'dt', 'kgğ', 'cçj', 'sşz', 'vf', 'mn'].forEach((g) => [...g].forEach((c) => { KIN[c] = g[0]; }));
  const bones = (w) => [...w].filter((c) => !VOWEL.includes(c)).map((c) => KIN[c] || c).join('').replace(/(.)\1+/g, '$1');
  const BONES = CURSES.map(bones);   // supheli her soz icin yeniden hesaplanmasin
  const DOUBT = 0.6, PHRASE = ['amına koyayım', 'amına koyim', 'amına koydum'], DOUBT_CURSE = 0.6, MAX_ITEMS = 60, CTX = 7;
  const CLEAR = 1, GAIN_NEW = 2, GAIN_PHRASE = 1.5, GAIN_OUT = 1.5, GAIN_SAME = 0.5;   // log olasilik payi: yeni kufur yazmak en zoru

  // Yildizli yazima uyan kufurler: 's**erim' -> sikerim
  function unstar(w) {
    const m = /^(\p{L}+)(\*+)(\p{L}*)$/u.exec(w);
    if (!m) return [];
    return CURSES.filter((c) => c.length > m[1].length + m[3].length && c.startsWith(m[1]) && c.endsWith(m[3]) && (!m[3] || Math.abs(c.length - w.length) <= 1));
  }
  // Boyle bir soz yok ('Orospi', 'amunakım'): ayni kufrun bozuk yazisi, sese sormaya gerek yok
  const misspelt = (word) => { const w = S.cleanWord(word); return FIXED.some((f) => f[0].test(w) && w.replace(f[0], f[1]) !== w); };
  // -> [aday yazi] (bos: suphe yok)
  function options(word, p, bad) {
    const raw = S.trLower(word), star = raw.replace(/[^\p{L}*]/gu, '');
    if (star.includes('*')) return unstar(star);
    const w = S.cleanWord(word);
    if (w.length < 2) return [];
    const fixed = FIXED.find((f) => f[0].test(w) && !/^am[ae]n$/.test(w));
    if (fixed && bad !== null) { const to = fixed[1].includes(' ') ? fixed[1] : w.replace(fixed[0], fixed[1]); if (to !== w) return [to]; }
    if (bad) return p < DOUBT_CURSE ? (TWINS[w] || []) : [];
    if (p >= DOUBT || w.length < 3 || PLAIN.test(w)) return [];
    const b = bones(w);
    return b.length < 2 ? [] : CURSES.filter((c, i) => c !== w && BONES[i] === b && Math.abs(c.length - w.length) <= 2 && c[0] === w[0]);
  }
  // 'Ama ne koyup' / 'yanına koyayım': iki uc soze dagilmis 'amına koyayım'. Donus: kac kelime (0: degil)
  function phrase(ws, k) {
    if (!/^(ama?n?|aman[ıa]|an[ıi]na|yanına|hamına)$/.test(S.cleanWord(ws[k].w))) return 0;
    for (let n = 2; n <= 3 && k + n <= ws.length; n++) {
      if (/^[kg]o[yd]/.test(S.cleanWord(ws[k + n - 1].w))) return ws.slice(k, k + n).some((w) => w.p < DOUBT) && ws[k + n - 1].e - ws[k].s < 2 ? n : 0;
    }
    return 0;
  }
  // segs -> [{seg, k, from, to: [adaylar], bad}]
  function suspects(segs, rules) {
    const out = [];
    segs.forEach((sg, seg) => {
      const ws = sg.words || [], flags = S.findProfane(ws.map((w) => ({ text: w.w, s: w.s, e: w.e })), rules);
      let skip = 0;
      ws.forEach((w, k) => {
        if (skip-- > 0) return;
        const n = phrase(ws, k), from = ws.slice(k, k + n).map((x) => x.w).join(' ');
        if (n) { out.push({ seg, k, n, from, to: PHRASE.filter((t) => t !== S.trLower(from)), bad: flags[k], star: false }); skip = n - 1; return; }
        skip = 0;
        const to = options(w.w, w.p === undefined ? 1 : w.p, flags[k]); if (to.length) out.push({ seg, k, n: 1, from: w.w, to, bad: flags[k], star: /\*/.test(w.w), sure: misspelt(w.w) });
      });
    });
    // cok cikarsa once en supheliler: yildizlilar, sonra kufurler
    return out.map((x, i) => ({ x, i })).sort((a, b) => (b.x.star - a.x.star) || (b.x.bad - a.x.bad) || a.i - b.i).slice(0, MAX_ITEMS).map((y) => y.x);
  }
  // Kelimenin yeni yazisi eskisinin buyuk harfini ve noktalamasini korur
  function dress(old, to) {
    const m = /^([^\p{L}*]*)[\s\S]*?([^\p{L}*]*)$/u.exec(old);
    return m[1] + (/^[^\p{L}]*\p{Lu}/u.test(old) ? to.charAt(0).toLocaleUpperCase('tr') + to.slice(1) : to) + m[2];
  }
  function line(segs, x) {
    const ws = segs[x.seg].words, a = Math.max(0, x.k - CTX), b = Math.min(ws.length, x.k + x.n + CTX), put = (t) => ws.slice(a, x.k).map((w) => w.w).concat(t, ws.slice(x.k + x.n, b).map((w) => w.w)).join(' ');
    return { lo: Math.max(0, ws[a].s - 0.3), hi: ws[b - 1].e + 0.3, texts: (x.star ? [] : [put(x.from)]).concat(x.to.map((t) => put(dress(x.from, t)))) };
  }
  // scores: line().texts sirasiyla. -> {seg, k, text, curse} | null
  function choose(x, scores, rules) {
    if (x.sure) return { seg: x.seg, k: x.k, n: 1, text: dress(x.from, x.to[0]), curse: true };
    if (!scores || !scores.length) return null;
    const base = x.star ? null : scores[0], list = x.star ? scores : scores.slice(1);
    let best = 0;
    list.forEach((v, i) => { if (v > list[best]) best = i; });
    const to = x.to[best], curse = S.isProfane(to.split(' ')[0], rules), gain = x.star ? Infinity : list[best] - base;
    // yildizli sozde iki ayri kufur basa bassa hangisi oldugu belli degil: yildizli kalir
    if (x.star && list.some((v, i) => i !== best && x.to[i].slice(0, 3) !== to.slice(0, 3) && list[best] - v < CLEAR)) return null;
    if (gain < (x.bad ? (curse ? GAIN_SAME : GAIN_OUT) : x.n > 1 ? GAIN_PHRASE : GAIN_NEW)) return null;
    return { seg: x.seg, k: x.k, n: x.n, text: dress(x.from, to), curse };
  }
  // Kelime zamanlari korunur; iki kelimeye ayrilan yazinin suresi harf sayisina gore bolunur
  function apply(segs, picks) {
    const at = new Map(picks.map((p) => [p.seg + ':' + p.k, p]));
    return segs.map((sg, seg) => {
      if (!(sg.words || []).some((w, k) => at.has(seg + ':' + k))) return sg;
      let skip = 0;
      const words = sg.words.flatMap((first, k) => {
        if (skip-- > 0) return [];
        skip = 0;
        const f = at.get(seg + ':' + k), w = f && f.n > 1 ? Object.assign({}, first, { e: sg.words[k + f.n - 1].e }) : first;
        if (!f) return [w];
        skip = f.n - 1;
        const parts = f.text.split(' '), all = parts.join('').length, p = Math.max(w.p === undefined ? 1 : w.p, 0.6);
        let done = 0;
        return parts.map((t) => { const s = w.s + (w.e - w.s) * done / all; done += t.length; return Object.assign({}, w, { w: t, s, e: w.s + (w.e - w.s) * done / all, p }); });
      });
      return Object.assign({}, sg, { words, t: words.map((w) => w.w).join(' ') });
    });
  }
  // score(items) -> her oge icin yazi basina log olasilik (main.js scoreTexts)
  async function run(segs, media, stream, rules, score) {
    const list = suspects(segs, rules);
    if (!list.length) return { segs, picks: [] };
    const ask = list.filter((x) => !x.sure), scores = ask.length ? await score(ask.map((x) => Object.assign({ media, stream }, line(segs, x)))) : [];
    if (!scores) return null;
    const picks = list.map((x) => choose(x, scores[ask.indexOf(x)], rules)).filter(Boolean);
    return { segs: picks.length ? apply(segs, picks) : segs, picks };
  }
  const api = { run, options, suspects, line, choose, apply, unstar, VERSION };
  root.ACCURSE = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
