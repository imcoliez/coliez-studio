// Coliez Studio - videoda "abone olun / begenin / yorumlara yazin" dedigin her yerde abone paneli alttan cikar.
// Yeterince istemediysen kalanlari heyecanli anlarin ardina koyar; imlecin oldugu yere elle de eklenir.
// Hepsini yap'in bir adimi, Kanal · Yayin sekmesinde de tek dugme. Kesimden sonraki son timeline'a bakar.
(function () {
  'use strict';
  const A = window.ACF;
  if (!A) return;
  const { $, T, log } = A;

  // Timeline'daki abone panellerinin [basi, sonu] (sn): yeni panel onlarin ustune binmesin, aralarina sigsin (ES3)
  const SPANS = '(function(){var q=app.project.activeSequence,o=[],t,i,c;for(t=0;t<q.videoTracks.numTracks;t++){c=q.videoTracks[t].clips;for(i=0;i<c.numItems;i++)if(String(c[i].name).search(/^(abone_paneli|son_ekran)/)===0)o.push("["+c[i].start.seconds+","+c[i].end.seconds+"]");}return "["+o.join(",")+"]";})()';
  async function takenSpans(starts) {
    try {
      const list = JSON.parse(String(await A.evalJSX(SPANS)));
      if (list.length === starts.length) return list.map(([s, e]) => ({ s, e }));
    } catch (e) { log('ℹ ' + e.message); }
    return starts;   // okunamadi: yalnizca baslangiclar bilinir, cevresi bos birakilir
  }

  // Heyecanli anlar: Shorts icin bulunanlar hala ayni timeline'i anlatiyorsa onlar, yoksa (ve eksikse) kelimeler + ses seviyesi
  async function hypeList(f, info, words) {
    const C = window.ACSTUDIOCORE, U = window.ACTOOLS_UI;
    let loud = null;
    try {
      const lv = await U.timelineLevels(f.clips, info.end, T('Ses seviyesi')), thr = U.percentile(lv, 0.9, -70), step = 1 / A.WIN;
      loud = (t0, t1) => {
        const i0 = Math.max(0, Math.floor(t0 * step)), i1 = Math.min(lv.length, Math.max(i0 + 1, Math.ceil(t1 * step)));
        let n = 0;
        for (let i = i0; i < i1; i++) if (lv[i] >= thr) n++;
        return i1 > i0 ? n / (i1 - i0) : 0;
      };
    } catch (e) { if (A.isCancelled()) throw e; log('ℹ ' + e.message); }   // ses okunamadi: yalnizca kelimeler
    const own = C.hypeMoments(words, loud);
    const vr = U && U.getVr ? U.getVr() : null;
    const fresh = vr && vr.seqId === info.seqId && Math.abs(vr.end - info.end) < 0.05 && vr.sig === U.clipSig(f.clips);
    const first = own.reduce((m, x) => Math.max(m, x.score), 0) + 1;   // yapay zekanin sectigi an kelime puanindan once gelir
    return own.concat(fresh ? vr.items.filter((x) => x.hitEnd != null).map((x) => ({ e: x.hitEnd, score: first + x.score })) : []);
  }

  async function addCallPanels(f) {
    const st = window.ACSTUDIO, C = window.ACSTUDIOCORE;
    if (!st || !C || !window.ACSUBPANEL) throw new Error(T('Eklentinin bir parçası yüklenmedi. Paneli kapatıp aç.'));
    const tw = await A.timelineWords(f.clips, [], true, T('Abone çağrıları aranıyor'));
    await A.holdSeq();   // dinleme surerken baska sequence acildiysa paneller ona konmasin
    const info = JSON.parse(String(await A.evalJSX('toolPanelTimes()')));
    if (info.error) throw new Error(info.error);
    const found = C.findCalls(tw.words);
    const min = +(($('s_min') || {}).value || 0);
    if (!found.length && !min) return T('Konuşmada çağrı bulunamadı.');
    const missed = [], taken = await takenSpans(info.at);
    const said = found.length ? C.panelSpots(C.groupCalls(found), { taken, end: info.end, plan: window.ACSUBPANEL.plan, onMiss: (c) => missed.push(c) }) : [];
    if (missed.length) log(`ℹ ${T('Panele yer kalmayan çağrılar')}: ${missed.map((c) => A.fmt(c.s)).join(', ')}`);
    const busy = taken.concat(said.map((s) => ({ s: s.at, e: s.at + s.dur })));
    const extra = min > busy.length ? C.hypePanelSpots(await hypeList(f, info, tw.words), { taken: busy, end: info.end, plan: window.ACSUBPANEL.plan, min }) : [];
    const spots = said.concat(extra).sort((a, b) => a.at - b.at);
    if (!spots.length) {
      if (missed.length) return T('Çağrı bulundu ama panele yer kalmadı.');
      if (min && busy.length >= min) return T('Videoda yeterince abone paneli var.');
      return T(found.length ? 'Çağrıların hepsinde panel zaten var.' : 'Videoda panele yer yok.');
    }
    // kanal bagli degilse is hata sayilmaz: ne yapilacagi soylenir
    if (!st.subSettings().name) return T(found.length ? 'Çağrı bulundu ama kanal adı yok: Kanal sekmesinden kanalını bağla.' : 'Abone paneli için kanal adı yok: Kanal sekmesinden kanalını bağla.');
    for (const s of spots) await putPanel(s, info.seqId);
    const times = (list) => list.map((s) => A.fmt(s.at)).join(', ');
    if (said.length) log(`✔ ${T('Konuşmadaki çağrılara abone paneli eklendi')}: ${times(said)}`);
    if (extra.length) log(`✔ ${T('Heyecanlı anların ardına abone paneli eklendi')}: ${times(extra)}`);
    return `${spots.length} ${T('abone paneli')}`;
  }

  async function putPanel(s, seqId) {
    if (A.isCancelled()) throw new Error(T('İptal edildi.'));
    $('info').textContent = T('Abone paneli hazırlanıyor');
    const p = await window.ACSTUDIO.makePanel(s.clicks);
    await A.holdSeq();
    const r = String(await A.evalJSXTimeout('toolPlace(' + JSON.stringify({ seqId, path: p.path, kind: 'video', dur: p.dur, at: s.at }) + ')', 120000));
    if (r.indexOf('OK') !== 0) throw new Error(r.split('|').slice(1).join('|') || r);
  }

  // Elle: oynatma cizgisinin oldugu yere uc dugmeli tek panel
  async function addHere() {
    const st = window.ACSTUDIO, C = window.ACSTUDIOCORE;
    if (!st || !C || !window.ACSUBPANEL) throw new Error(T('Eklentinin bir parçası yüklenmedi. Paneli kapatıp aç.'));
    if (!st.subSettings().name) throw new Error(T('Abone paneli için ad yok: kanalını bağla ya da adını yaz.'));
    const at = parseFloat(String(await A.evalJSX('getPlayheadSec()')));
    const info = JSON.parse(String(await A.evalJSX('toolPanelTimes()')));
    if (info.error) throw new Error(info.error);
    if (!(at >= 0)) throw new Error(T('İmlecin yeri okunamadı: timeline açık mı?'));
    const p = window.ACSUBPANEL.plan(['like', 'sub', 'comment']);
    const why = C.panelFits(at, p.dur, await takenSpans(info.at), info.end);
    if (why) throw new Error(T(why === 'taken' ? 'İmlecin olduğu yerde zaten bir abone paneli var.' : 'Panel videonun sonuna sığmıyor: imleci biraz geriye al.'));
    await putPanel({ at, clicks: p.clicks }, info.seqId);
    return `${T('Abone paneli eklendi')}: ${A.fmt(at)}`;
  }

  const btn = $('s_calls');
  if (btn) btn.onclick = () => A.sourceJob((f) => addCallPanels(f), 's_stat', null, T('Abone paneli'));
  const here = $('s_here');
  if (here) here.onclick = () => A.sourceJob(() => addHere(), 's_stat', null, T('Abone paneli'), true);
  window.ACCALLS = { addCallPanels };
})();
