// En iyi anlar: yerel yapay zeka (scripts/moments.py) konusmanin tamamini okuyup olaylari secer ve puanlar.
// Fragman, Shorts ve kapak ayni listeyi kullanir: model tek kez calisir. Anlar MEDYA zamaninda saklanir; basa fragman
// eklenince ya da kesim degisince timeline'daki yeni yerleri hesaplanir. Model yoksa / hata verirse null doner,
// cagiran kelime ve ses puanlamasina duser.
(function () {
  'use strict';
  const A = window.ACF, X = window.ACTOOLS;
  if (!A || !X) return;
  const fs = require('fs'), path = require('path');
  const T = A.T;
  const KEEP = 0.7;           // saklanan anlarin en az bu kadari timeline'da duruyorsa liste gecerli
  const SPARE = 2;            // ust uste binen anlar elenince yerine gelenlerin de basligi olsun
  let cache = null;           // { sig, items: [{media, s, hit, hitEnd, e, ...}] }

  // timeline sn -> medya sn (o an calan klip) ve tersi
  function toMedia(clips, t) {
    const c = clips.find((x) => t >= x.start - 0.02 && t < x.end + 0.02);
    return c ? { media: c.media, t: c.inPoint + (t - c.start) } : null;
  }
  // Ayni an iki yerde olabilir (basa konan fragman): videonun kendi icindeki, yani sonraki yer esastir
  function toTimeline(clips, media, t) {
    let best = null;
    for (const x of clips) if (x.media === media && t >= x.inPoint - 0.05 && t <= x.inPoint + (x.end - x.start) + 0.05 && (!best || x.start > best.start)) best = x;
    return best ? best.start + (t - best.inPoint) : null;
  }
  const KEYS = ['s', 'hit', 'hitEnd', 'e'];
  function store(clips, items) {
    return items.map((m) => {
      const o = Object.assign({}, m);
      for (const k of KEYS) { const r = toMedia(clips, m[k]); if (!r) return null; o['_' + k] = r; }
      return o;
    }).filter(Boolean);
  }
  function place(clips, items) {
    return items.map((m) => {
      const o = Object.assign({}, m);
      for (const k of KEYS) { const t = toTimeline(clips, m['_' + k].media, m['_' + k].t); if (t === null) return null; o[k] = t; }
      return o.s <= o.hit && o.hit < o.hitEnd && o.hitEnd <= o.e + 0.05 ? o : null;
    }).filter(Boolean);
  }
  // Basa konan fragmanin kelimeleri videoda zaten var: ayni medya ani bir kez sayilir (sonraki yeri kalir)
  function onceEach(words) {
    const seen = new Set(), out = [];
    for (let i = words.length - 1; i >= 0; i--) {
      const w = words[i], k = w.ms === undefined ? '' : `${w.media}|${w.ms.toFixed(2)}`;
      if (k && seen.has(k)) continue;
      seen.add(k);
      out.push(w);
    }
    return out.reverse();
  }
  // Ayni konusma mi: dosyalar ve kelimeler (zamandan bagimsiz)
  const sigOf = (words) => { let h = 0; for (const w of words) { const s = String(w.text); for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; } return `${words.length}:${h}`; };

  // Kapak yazisi da istenen an sayisi: "Hepsini yap" basinda ayarlanir; tek basina Shorts / kapakta cagiran verir
  let covers = 0, whys = 0, failed = false;
  // o: {words, clips, loud(t0,t1), game, covers, bad, quick} -> [{s, hit, hitEnd, e, score, event, kind, yazi}] | null
  // quick (basa fragman): yalnizca anlar ve en iyi giris secilir; aciklama, baslik ve kapak yazilari Shorts / kapak adiminda,
  // ayni anlarin ustune eklenir (video yeniden okunmaz)
  async function find(o) {
    const st = window.ACSTUDIO, all = onceEach(o.words), sig = sigOf(all);
    const need = o.quick ? 0 : Math.max(whys, o.whys || 0), wantCovers = o.quick ? 0 : Math.max(covers, o.covers || 0);
    failed = false;
    // baska (yanlis) oyun adiyla cikarilan liste, ad duzeltilince kullanilmaz: olay ve yazilar o oyunu anlatir
    const same = cache && (!cache.game || o.game === undefined || cache.game === o.game);
    if (cache && same && cache.sig === sig && cache.whys >= need && cache.covers >= Math.min(1, wantCovers)) {   // aciklamasi yazilmamis liste, aciklama istenince yeniden cikarilir
      const got = place(o.clips, cache.items);
      if (got.length && got.length >= cache.items.length * KEEP) return got;
    }
    if (!st) return null;
    const llama = st.P.llama(), model = st.P.llm(), py = st.P.mainPy();
    if (!llama || !model || !py) return null;
    // hizli aramanin anlari duruyorsa ikinci tur onlarin ustune yazar
    const more = cache && same && cache.sig === sig && cache.raw ? cache.raw : null;
    const lines = more ? more.lines : X.momentLines(window.ACTRUST ? window.ACTRUST.trusted(all, null) : all, o.loud);
    if (!lines.length) return null;
    const dir = path.join(A.outDir(), 'anlar');
    const inp = path.join(dir, 'istek.json'), out = path.join(dir, 'anlar.json');
    try {
      fs.mkdirSync(dir, { recursive: true });
      try { fs.unlinkSync(out); } catch (e) { /* yok */ }
      fs.writeFileSync(inp, JSON.stringify({ game: o.game || '', lines, covers: wantCovers, neden: need, giris: !!o.quick, items: more ? more.items : undefined, baslik: need && A.S.resolveLang('auto', o.lang || 'tr') === 'tr' ? need + SPARE : 0, bad: o.bad || [] }), 'utf8');
      const info = document.getElementById('info');
      if (info) info.textContent = T('En iyi anlar seçiliyor (yerel yapay zekâ)');
      await st.run(py, [st.P.script('moments.py'), '--input', inp, '--out', out, '--llama', llama, '--model', model], 'info', null);
      const res = JSON.parse(fs.readFileSync(out, 'utf8'));
      const read = (m) => ({ key: `${m.ilk}:${m.vurus}`,
        s: lines[m.ilk].s, hit: lines[m.vurus].s, hitEnd: lines[m.vurus].e, e: lines[m.son].e, score: m.puan, event: m.olay, kind: m.tur, yazi: Array.isArray(m.yazi) ? m.yazi : null,
        titles: Array.isArray(m.baslik) ? m.baslik.map(String) : [], notes: m.notlar ? Object.assign({}, m.notlar, { paylas: m.paylas }) : null, why: String(m.neden || ''), tip: String(m.oneri || ''), open: m.giris === undefined ? undefined : +m.giris
      });
      const good = (res.items || []).filter((m) => lines[m.ilk] && lines[m.vurus] && lines[m.son]), items = good.map(read);
      if (!items.length) return null;
      // ikinci turda satir zamanlari ilk aramadandir (fragmandan once): yerler medyadaki karsiliklarindan bulunur
      const kept = more ? items.map((m) => { const old = more.at.find((x) => x.key === m.key); return old ? Object.assign({}, m, { _s: old._s, _hit: old._hit, _hitEnd: old._hitEnd, _e: old._e }) : null; }).filter(Boolean) : store(o.clips, items);
      cache = { sig, game: o.game || '', whys: Math.max(need, more ? cache.whys : 0), covers: Math.max(wantCovers, more ? cache.covers : 0), items: kept, raw: { lines, items: good, at: kept }, opening: res.acilis === undefined ? (more ? cache.opening : undefined) : +res.acilis };
      return more ? place(o.clips, kept) : items;
    } catch (e) {
      if (A.isCancelled && A.isCancelled()) throw e;
      failed = true;
      A.log('⚠ ' + T('Yapay zekâ anları seçemedi, ses ve kelimelere göre seçiliyor: ') + e.message);
      return null;
    }
  }
  // failed: son aramada yapay zeka hata verdi, anlar ses ve kelimelere gore secildi (sonuc satirinda soylenir)
  window.ACMOMENTS = { find, opening: () => (cache ? cache.opening : undefined), _once: onceEach, failed: () => failed, wantCovers: (n) => { covers = n; }, wantWhys: (n) => { whys = n; }, _place: place, _store: store };
})();
