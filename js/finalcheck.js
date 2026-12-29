// Yayin oncesi kontrol: acik kalan kufur, siyah bosluk ve ses patlamasi aranir, bulunan sey kendiliginden duzeltilir.
(function (root) {
  'use strict';
  const FILL_MAX = 0.5;       // goruntusu bu kadar kisa eksik kalan yer, onceki klip uzatilarak doldurulur (sn)
  const JOIN = 1e-3;
  const SAME_SEC = 1;         // iki dinleyiste ayni sozun yeri en cok bu kadar oynar

  // Araliklarin birlesimi
  function union(list) {
    const out = [];
    for (const [s, e] of list.slice().sort((a, b) => a[0] - b[0])) {
      const l = out[out.length - 1];
      if (l && s <= l[1] + JOIN) l[1] = Math.max(l[1], e); else out.push([s, e]);
    }
    return out;
  }
  const holes = (parts, end, min) => {
    const out = [];
    let at = 0;
    for (const [s, e] of parts) { if (s - at >= min) out.push([at, s]); at = Math.max(at, e); }
    if (end - at >= min) out.push([at, end]);
    return out;
  };
  // tracks: toolSpans ciktisi -> {empty: hicbir sey olmayan araliklar, dark: sesi olup goruntusu olmayan araliklar}
  function gaps(tracks, fps) {
    const min = 0.9 / fps, of = (k) => union(tracks.filter((t) => !k || t.k === k).reduce((l, t) => l.concat(t.c), []));
    const all = of(), pic = of('v');
    if (!all.length || !pic.length) return { empty: [], dark: [] };
    const end = all[all.length - 1][1], empty = holes(all, end, min);
    const dark = holes(pic, end, min).filter(([s, e]) => !empty.some((x) => Math.abs(x[0] - s) < min && Math.abs(x[1] - e) < min))
      .reduce((l, [s, e]) => l.concat(holes(empty.filter((x) => x[1] > s && x[0] < e).map((x) => [Math.max(0, x[0] - s), x[1] - s]), e - s, min).map((x) => [x[0] + s, x[1] + s])), []);
    return { empty, dark };
  }

  const api = { union, gaps, FILL_MAX };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  const A = root.ACF, U = root.ACTOOLS_UI;
  if (!A || !U || typeof document === 'undefined') return;
  const { $, T, log } = A;

  // Acik kalan kufurler: sesi hala duyulanlar bulunur ve ayni sansur ayariyla kapatilir
  async function curses(f) {
    if (!$('censmute').checked) return 0;   // kisi sesi kismamayi secmis: ordek konan yer acik sayilmasin
    const tw = await A.timelineWords(f.clips, [], true, T('Sansür'), false), flags = A.S.findProfane(tw.words, A.curseRules());
    const media = [...new Set(f.clips.map((c) => c.media))], heard = async (list) => {
      if (!list.length) return [];
      const q = await U.jsx('toolHeard', { seqId: f.info.seqId, media, at: list.map((w) => (w.s + w.e) / 2) }), on = String(q[0]).split(',');
      return list.filter((w, i) => on[i] === '1');
    };
    const plain = (t) => String(t).toLocaleLowerCase('tr').replace(/[^\p{L}]/gu, ''), kept = new Set(A.keptCurses().map(plain));   // kullanicinin bilerek acik biraktiklari
    // sansurde dinlenip kufur olmadigi anlasilan yerler yeniden dinlenmez
    const cleared = A.clearedCurses(), known = (w) => cleared.some((c) => c.key === w.key && Math.abs(c.ms - w.ms) < SAME_SEC);
    const open = (await heard(tw.words.filter((w, i) => flags[i]))).filter((w) => !kept.has(plain(w.text)) && !known(w));
    if (!open.length) return 0;
    const sure = (await heard(await A.findCurses(tw, T('Sansür'), open))).filter((w) => w.on !== false && !kept.has(plain(w.text)));
    if (!sure.length) return 0;
    const st = { seqId: f.info.seqId, fps: f.info.fps, items: sure.map((w) => Object.assign({}, w, { on: true })), tracks: f.tracks, media, applied: false };
    if (!(await A.applyCensor(st))) throw new Error(T('Sansür yapılamadı.'));
    return sure.length;
  }

  async function blanks(f) {
    await A.ensureSeq(f.info.seqId);
    const r = JSON.parse(String(await A.evalJSX(`toolSpans(${JSON.stringify(f.info.seqId)})`)));
    if (r.error) throw new Error(r.error);
    const g = gaps(r.tracks, f.info.fps), fill = g.dark.filter((x) => x[1] - x[0] <= FILL_MAX);
    let filled = 0;
    // once kisa eksikler (yerler degismeden), sonra bos araliklar kapatilir
    if (fill.length) filled = +(await U.jsx('toolFillDark', { seqId: f.info.seqId, gaps: fill }))[0];
    const keep = !$('ripple').checked;   // kisi kesimde bosluk birakmayi secmis: onlara dokunulmaz
    const closed = g.empty.length && !keep ? +(await U.jsx('toolCloseGaps', { seqId: f.info.seqId, gaps: g.empty }))[0] : 0, left = keep ? 0 : g.empty.length - closed;
    if (left) for (const x of g.empty) log(`⚠ ${A.fmt(x[0])} - ${A.fmt(x[1])}: ${T('Siyah boşluk')}`);
    for (const x of g.dark.filter((d) => d[1] - d[0] > FILL_MAX)) log(`⚠ ${A.fmt(x[0])} - ${A.fmt(x[1])}: ${T('burada ses var ama görüntü yok, ekran siyah kalır. Bir görüntü koyman gerekiyor.')}`);
    return { closed, left, kept: keep ? g.empty.length : 0, filled, dark: g.dark.length - filled };
  }

  // o: {curse, even}. even: sesler bu calismada zaten dengelendi. Donus: rapor yazisi
  async function run(f, o) {
    const said = [], bad = [];
    const part = async (name, fn) => { try { await fn(); } catch (e) { if (A.isCancelled()) throw e; bad.push(`${name}: ${e.message}`); log(`⚠ ${name}: ${e.message}`); } };
    if (!o || o.curse !== false) await part(T('Açık kalan küfür'), async () => { const n = await curses(f); if (n) said.push(`${n} ${T('açık kalan küfür kapatıldı')}`); });
    await part(T('Ses patlaması'), async () => {
      if (!root.ACLOUD || (await root.ACLOUD.isDone(f.info.seqId, !!(o && o.balance)))) return;
      const r = await root.ACLOUD.apply(f, { even: !!(o && o.balance) });
      if (r) said.push(r);
    });
    await part(T('Siyah boşluk'), async () => {
      const b = await blanks(f);
      if (b.closed + b.filled) said.push(`${b.closed + b.filled} ${T('siyah boşluk kapatıldı')}`);
      if (b.kept) said.push(`${b.kept} ${T('boşluk bırakıldı (kesim ayarın öyle)')}`);
      if (b.left > 0) bad.push(`${b.left} ${T('yer kapatılamadı: orada kapatılmış bir klip ya da yazı katmanı var (Kayıt sekmesine bak)')}`);
      if (b.dark > 0) bad.push(`${b.dark} ${T('yerde görüntü yok (Kayıt sekmesine bak)')}`);
    });
    if (bad.length) throw new Error(said.concat(bad).join(' · '));
    return said.length ? said.join(' · ') : T('Sorun yok, yayına hazır');
  }
  root.ACFINAL = Object.assign({ run }, api);
  const go = $('fc_go');
  if (go) go.onclick = () => A.sourceJob(async (f) => {
    await U.backupIfWanted(f.info.seqId);
    return run(f, { curse: true, balance: $('fc_even').checked });
  }, 'fc_stat', null, T('Yayın öncesi kontrol'));
})(typeof window !== 'undefined' ? window : globalThis);
