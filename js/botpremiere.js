// Chat Coliez'in Premiere'e bakan gozu: soru soruldugunda projenin o anki durumu (yalnizca okur) ve istenen kucuk isler.
// Okuma sinirli surer: Premiere mesgulse cevap beklemez, bilgi olmadan devam eder.
(function () {
  'use strict';
  const WAIT_MS = 900;
  const two = (n) => String(n).padStart(2, '0');
  const at = (s) => { const t = Math.max(0, Math.round(s)), h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60; return `${h ? h + ':' + two(m) : m}:${two(t % 60)}`; };
  // "12:30", "1:02:05", "90", "12 dakika 30 saniye" -> saniye; anlasilmazsa null
  function seconds(text) {
    const s = String(text || '').trim().toLowerCase();
    if (/(?:^|[\s(])[-−]\s*\d/.test(s)) return null;
    const c = /(?<![\d:])\d+(?::\d+)+(?![\d:])/.exec(s);
    if (c) {
      const parts = c[0].split(':').map(Number);
      if (parts.length > 3 || parts.slice(1).some((n) => n >= 60)) return null;
      const value = parts.reduce((a, x) => a * 60 + x, 0);
      return Number.isSafeInteger(value) ? value : null;
    }
    const part = (re) => { const m = re.exec(s); return m ? Number(m[1].replace(',', '.')) : null; };
    const h = part(/(\d+)\s*(?:saat|sa\b|hours?\b|h\b)/), m = part(/(\d+)\s*(?:dakika|dk|minutes?\b|min\b|m\b)/), sn = part(/(\d+(?:[.,]\d+)?)\s*(?:saniye|sn|seconds?\b|sec\b|s\b)/);
    if (h !== null || m !== null || sn !== null) return (h || 0) * 3600 + (m || 0) * 60 + (sn || 0);
    if (/^(?:(?:en|videonun|the) )?(?:ba[şs](?:a|[ıi]|[ıi]na|tan|lang[ıi][çc](?:a|[ıi]|[ıi]na)?)?|start|beginning)(?: (?:git|dön|al|of the video))?[.!]?$/.test(s)) return 0;
    return /^\d+(?:[.,]\d+)?$/.test(s) ? Number(s.replace(',', '.')) : null;
  }
  // host.jsx botState() ciktisi -> modelin okuyacagi satirlar
  function text(d) {
    if (!d || d.error) return '';
    const q = d.seq, name = (x) => String(x || '').replace(/\s+/g, ' ').slice(0, 70), out = [`Proje: ${name(d.project)}`];
    if (d.seqs && d.seqs.length) out.push(`Sequence'ler (${d.seqCount}): ${d.seqs.map(name).join(', ')}`);
    if (!q) return out.concat('Açık sequence yok.').join('\n');
    out.push(`Açık sequence: ${name(q.name)}, ${q.w}x${q.h}, ${q.fps} fps, süre ${at(q.end)}, imleç ${at(q.playhead)}`);
    const row = (k, t) => t.map((x, i) => (x.n || x.locked || x.muted ? `${k}${i + 1}: ${x.n} klip${x.muted ? ', kapalı' : ''}${x.locked ? ', kilitli' : ''}` : '')).filter(Boolean).join('; ');
    out.push(`Track'ler: ${[row('V', q.video), row('A', q.audio)].filter(Boolean).join('; ') || 'boş'}`);
    if (q.under && q.under.length) out.push(`İmlecin altındaki klipler: ${q.under.map(name).join(', ')}`);
    if (q.selCount) out.push(`Seçili klip: ${q.selCount} (${q.sel.map((c) => `${name(c.name)} ${at(c.s)}-${at(c.e)}`).join(', ')})`);
    if (q.markCount) out.push(`İşaretler (${q.markCount}): ${q.marks.map((m) => `${at(m.t)} ${name(m.name)}`.trim()).join(', ')}`);
    return out.join('\n');
  }
  // Kisa ve acik proje sorulari yapay zeka beklemeden, okunan durumdan hemen cevaplanir. Donus: [kalip, degerler...] ya da null (model cevaplar)
  const QUICK_WORDS = 9;
  function quick(q, d) {
    const s = String(q || '').toLocaleLowerCase('tr').replace(/[?!.,]+/g, ' ').trim(), n = d && d.seq;
    if (!n || s.split(/\s+/).length > QUICK_WORDS || /neden|niye|nasıl|why|how (?:do|can|to)/.test(s)) return null;
    const clips = (l) => (l || []).reduce((a, x) => a + x.n, 0);
    if (/(imleç|imlec|playhead).*(nerede|kaçta|nerde|where)|where.*playhead/.test(s)) return ['İmleç şu an {0} noktasında.', at(n.playhead)];
    if (/(seçili|selected).*(kaç|how many)|(kaç|how many).*(seçili|selected)/.test(s)) return ['Şu an {0} klip seçili.', n.selCount];
    if (/kaç (tane )?(klip|parça)|how many clips/.test(s)) return ['Açık sequence\'te {0} görüntü, {1} ses klibi var.', clips(n.video), clips(n.audio)];
    if (/kaç (tane )?sequence|how many sequences/.test(s)) return ['Projede {0} sequence var.', d.seqCount];
    if (/kaç (tane )?(işaret|marker)|how many markers/.test(s)) return ['Timeline\'da {0} işaret var.', n.markCount];
    if (/(video|sequence|timeline|proje)\S*.*(kaç dakika|kaç saat|ne kadar sür|süresi)|how long is (the|my) (video|sequence|timeline)/.test(s)) return ['Süresi {0}.', at(n.end)];
    if (/(hangi|which) sequence/.test(s)) return ['Şu an "{0}" açık.', n.name];
    if (/\bfps\b|çözünürlü|resolution/.test(s) && !/oyun|düş|alam|olmalı|gta|game|drop/.test(s) && (/sequence|sekans|proje|video|timeline|bu |premiere/.test(s) || s.split(/\s+/).length <= 3)) return ['Sequence {0}, {1} fps.', `${n.w}x${n.h}`, n.fps];
    return null;
  }
  // Isaretin adi: yazinin basindaki zaman ("5 dakika", "1:05'e") atildiktan sonra kalan
  const LEAD = /^\s*(?:\d+(?::\d+)+(?:\s*['’]?\p{L}{1,2}(?=\s|$))?|\d+(?:[.,]\d+)?(?:\s*(?:(?:saniye|saat|dakika)\p{L}{0,3}|(?:sn|dk|sa|seconds?|sec|minutes?|min|hours?|s|h|m)(?:['’]\p{L}{1,3})?)(?![\p{L}'’])|\s*['’]?\p{L}{1,2}(?=\s|$))?)/iu;
  function markName(v) {
    let s = String(v), first = true;
    // ilk parca ciplak sayi olabilir; sonrakiler yalnizca birimli zaman ("12 dakika 30 saniye")
    for (let m = LEAD.exec(s); m && (first || /(?:saniye|saat|dakika|sn|dk|sec|min|hour)/i.test(m[0])); m = LEAD.exec(s)) { s = s.slice(m[0].length); first = false; }
    return s.replace(/^[\s:,.\-]+/, '').trim();
  }
  const pure = { seconds, text, at, quick };
  if (typeof module !== 'undefined' && module.exports) module.exports = pure;
  if (typeof window === 'undefined' || !window.ACF) return;
  const A = window.ACF, T = A.T;
  const state = () => Promise.race([
    Promise.resolve().then(() => A.evalJSX('botState()')).then((r) => JSON.parse(String(r))).catch(() => null),
    new Promise((r) => setTimeout(r, WAIT_MS, null))
  ]);
  const answer = (q, d) => { const a = quick(q, d); return a ? a.slice(1).reduce((t, v, i) => t.replace(`{${i}}`, () => String(v)), T(a[0])) : ''; };
  async function call(js) {
    const r = String(await A.evalJSX(js));
    if (!r.startsWith('OK')) throw new Error(T(r.replace(/^ERR:?\s*/, '')) || T('Olmadı'));
  }
  const time = (v) => { const s = seconds(v); if (s === null) throw new Error(T('Hangi zamana gideceğimi yaz, ör. 12:30.')); return s; };
  window.ACPRE = {
    state, text, answer,
    go: (v) => call(`botGo(${time(v)})`),
    mark: (v) => { const s = seconds(v), note = s === null ? v : markName(v); return call(`botMark(${s === null ? -1 : s},${JSON.stringify(String(note || '').slice(0, 80))})`); },
    save: () => call('botSave()'),
    open: (v) => { if (!v) throw new Error(T('Açılacak sequence adını yaz.')); return call(`botOpen(${JSON.stringify(String(v))})`); }
  };
})();
