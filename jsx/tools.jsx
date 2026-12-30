// Coliez AutoCut - Araclar sekmesi (ExtendScript, ES3). host.jsx'ten sonra yuklenir ve onun yardimcilarini kullanir
// (tc, razorCtx, isLocked, mkTime, ticksOf, esc, findItemByPath, lowerBound).

function toolSeq(seqId) {
  var seq = app.project.activeSequence;
  if (!seq) throw new Error("Aktif sequence yok.");
  if (seqId && seq.sequenceID !== seqId) throw new Error("Aktif sequence degisti.");
  return seq;
}

// Oynatma kafasi ve In/Out (sn). Donus JSON
function toolSeqInfo() {
  try {
    var seq = toolSeq(null), fps = 254016000000 / Number(seq.timebase), inn = -1, out = -1, ph = 0, w = 1920, h = 1080;
    try { ph = Number(seq.getPlayerPosition().seconds); } catch (e0) {}
    try { inn = Number(seq.getInPointAsTime().seconds); out = Number(seq.getOutPointAsTime().seconds); } catch (e1) {}
    try { w = Number(seq.frameSizeHorizontal) || 1920; h = Number(seq.frameSizeVertical) || 1080; } catch (e2) {}
    return '{"seqId":"' + esc(seq.sequenceID) + '","name":"' + esc(seq.name) + '","fps":' + fps + ',"playhead":' + ph +
      ',"in":' + inn + ',"out":' + out + ',"end":' + (Number(seq.end) / 254016000000) + ',"w":' + w + ',"h":' + h +
      ',"vtracks":' + seq.videoTracks.numTracks + ',"atracks":' + seq.audioTracks.numTracks + '}';
  } catch (e) { return '{"error":"' + esc(e.toString()) + '"}'; }
}

// Timeline'daki abone panellerinin baslangiclari: ayni yere ikinci panel konmasin
function toolPanelTimes() {
  try {
    var seq = toolSeq(null), at = [], t, i, cl;
    for (t = 0; t < seq.videoTracks.numTracks; t++) {
      cl = seq.videoTracks[t].clips;
      for (i = 0; i < cl.numItems; i++) if (String(cl[i].name).indexOf("abone_paneli") === 0) at.push(cl[i].start.seconds);
    }
    return '{"seqId":"' + esc(seq.sequenceID) + '","end":' + (Number(seq.end) / 254016000000) + ',"at":[' + at.join(",") + ']}';
  } catch (e) { return '{"error":"' + esc(e.toString()) + '"}'; }
}

// ---------- markerlar ----------
// plan: {seqId, items:[{s, e, name, comment}], color (0-7)}
function toolMarkers(plan) {
  try {
    var seq = toolSeq(plan.seqId), i, n = 0;
    for (i = 0; i < plan.items.length; i++) {
      var it = plan.items[i], m = seq.markers.createMarker(it.s);
      m.name = it.name || "";
      if (it.comment) m.comments = it.comment;
      if (it.e > it.s) { try { m.end = it.e; } catch (e1) {} }
      try { m.setColorByIndex(plan.color || 0); } catch (e2) {}
      n++;
    }
    return "OK|" + n;
  } catch (e) { return "ERR|" + e.toString(); }
}

// ---------- Motion (Olcek / Konum) ----------
function motionOf(clip) {
  var comps = clip.components, i;
  for (i = 0; i < comps.numItems; i++) {
    var mn = "";
    try { mn = String(comps[i].matchName); } catch (e0) {}
    if (mn === "AE.ADBE Motion") return comps[i];
  }
  return comps.numItems > 1 ? comps[1] : null; // 0: Opacity, 1: Motion (eski surumler)
}
function motionProps(clip) {
  var m = motionOf(clip);
  if (!m || m.properties.numItems < 2) return null;
  return { pos: m.properties[0], scale: m.properties[1] };
}
// Konum degeri normalize (0..1) mi piksel mi: ikisini de destekle
function setPosX(pos, x01, w) {
  try {
    var v = pos.getValue();
    var norm = v && v.length === 2 && v[0] <= 2 && v[1] <= 2;
    pos.setValue(norm ? [x01, v[1]] : [x01 * w, v[1]], 1);
  } catch (e) {}
}
function focusPos(pos, fx, fy, z) {
  // odak noktasi (0..1) yakinlasirken ekranda ayni yerde kalsin: konum = merkez + (merkez - odak) * (z - 1)
  try {
    var v = pos.getValue(), norm = v && v.length === 2 && v[0] <= 2 && v[1] <= 2;
    var x = 0.5 + (0.5 - fx) * (z - 1), y = 0.5 + (0.5 - fy) * (z - 1);
    if (norm) return [x, y];
    var seq = app.project.activeSequence;
    return [x * Number(seq.frameSizeHorizontal), y * Number(seq.frameSizeVertical)];
  } catch (e) { return null; }
}

// Kisinin klibi kaydirmis olabilir: yeni konum eski konumdan hesaplanir. Odak noktasindaki goruntu ekranda yerinde kalir: p' = f + (p - f) * z
function zoomPos(p, fx, fy, z) {
  var norm = p[0] <= 2 && p[1] <= 2, w = 1, h = 1;
  if (!norm) { var seq = app.project.activeSequence; w = Number(seq.frameSizeHorizontal); h = Number(seq.frameSizeVertical); }
  return [(fx + (p[0] / w - fx) * z) * w, (fy + (p[1] / h - fy) * z) * h];
}
function farPos(a, b) { return Math.abs(a[0] - b[0]) > 0.0005 || Math.abs(a[1] - b[1]) > 0.0005; }
// Premiere kronometre acik ama anahtar yokken de isTimeVarying() true der, getKeys() undefined doner
function keyed(x) { if (!x.isTimeVarying()) return false; var k = x.getKeys(); return !!(k && k.length); }
// Konum anahtarlarinin hepsi olcek anahtarlariyla ayni andaysa onlari zoom koymustur; kisinin kendi hareketi degildir
function zoomOwnsPos(p) {
  if (!p.pos.isTimeVarying() || !p.scale.isTimeVarying()) return false;
  var a = p.pos.getKeys(), b = p.scale.getKeys(), i, k, hit;
  if (!a || !a.length || !b) return false;
  for (i = 0; i < a.length; i++) {
    hit = false;
    for (k = 0; k < b.length; k++) if (Math.abs(a[i].seconds - b[k].seconds) < 0.002) { hit = true; break; }
    if (!hit) return false;
  }
  return true;
}
// Atlamali zoom'un anahtari yoktur: eski hali panelde bu adla saklanir (kesimler klibi kaydirsa da ad + kaynak baslangici degismez)
function zoomKey(clip) { return String(clip.name).replace(/[|\r\n]/g, "/") + "@" + Number(clip.inPoint.seconds).toFixed(3); }
// known: {anahtar: [zoomlu olcek, asil olcek, asil x, asil y]}. Klip o zamandan beri elle degistirildiyse kayit gecersizdir
function zoomBase(known, clip, p) {
  var r = known && known[zoomKey(clip)];
  if (!r || p.scale.isTimeVarying() || Math.abs(Number(p.scale.getValue()) - r[0]) > 0.05) return null;
  return r;
}

function clipsInRange(track, a, b) {
  // klipler zamana gore sirali ve ust uste binmez: ikili aramayla a'dan onceki klipten baslanir (her an icin butun track okunmaz)
  var out = [], cl = track.clips, i;
  for (i = Math.max(0, lowerBound(cl, a) - 1); i < cl.numItems; i++) {
    var c = cl[i];
    if (c.start.seconds >= b - 0.001) break;
    if (c.end.seconds <= a + 0.001) continue;
    out.push(c);
  }
  return out;
}

// Atlamali zoom: araliktaki kliplerin bir atlayarak (2., 4., ...) olcegini sabit z yapar (jump cut hissi)
// plan: {seqId, track (0 tabanli V), a, b, zoom (yuzde, orn 115), fx, fy}
function toolZoomJump(plan) {
  try {
    var seq = toolSeq(plan.seqId), tr = seq.videoTracks[plan.track];
    if (!tr) return "ERR|Video track yok.";
    if (isLocked(tr)) return "ERR|Video track kilitli.";
    var cl = clipsInRange(tr, plan.a, plan.b), i, n = 0, z = plan.zoom / 100, made = [];
    for (i = 1; i < cl.length; i += 2) {
      var p = motionProps(cl[i]);
      if (!p) continue;
      if (p.scale.isTimeVarying()) continue; // kullanicinin kendi animasyonuna dokunma
      var was = zoomBase(plan.known, cl[i], p), base = 100, at = null;   // ikinci basista zoom ustune zoom binmez
      try { base = was ? was[1] : Number(p.scale.getValue()) || 100; } catch (e0) {}
      try { at = was ? [was[2], was[3]] : p.pos.getValue(); } catch (e2) {}
      if (!at || at.length !== 2) at = focusPos(p.pos, 0.5, 0.5, 1) || [0.5, 0.5];
      p.scale.setValue(base * z, 1);
      if (!p.pos.isTimeVarying()) { try { p.pos.setValue(zoomPos(at, plan.fx, plan.fy, z), 1); } catch (e1) {} }
      made.push('"' + esc(zoomKey(cl[i])) + '":[' + (base * z) + ',' + base + ',' + at[0] + ',' + at[1] + ']');
      n++;
    }
    return "OK|" + n + "|" + cl.length + "|{" + made.join(",") + "}";
  } catch (e) { return "ERR|" + e.toString(); }
}

// Anahtar kareli zoom: her an icin olcek 100 -> z (giris), bekle, z -> 100 (cikis). Zamanlar timeline sn.
// plan: {seqId, track, moments:[{s,e}], zoom, inDur, outDur, fx, fy}
function toolZoomKeys(plan) {
  try {
    var seq = toolSeq(plan.seqId), tr = seq.videoTracks[plan.track];
    if (!tr) return "ERR|Video track yok.";
    if (isLocked(tr)) return "ERR|Video track kilitli.";
    var i, n = 0, skipped = 0, z = plan.zoom / 100;
    for (i = 0; i < plan.moments.length; i++) {
      var m = plan.moments[i], cl = clipsInRange(tr, m.s, m.s + 0.01);
      if (!cl.length) { skipped++; continue; }
      var c = cl[0], p = motionProps(c);
      if (!p) { skipped++; continue; }
      var st = c.start.seconds, en = c.end.seconds, ip = c.inPoint.seconds;
      var A = Math.max(st, m.s - plan.inDur), B = Math.min(en, m.e + plan.outDur);
      if (B - A < plan.inDur + 0.1) { skipped++; continue; }
      var base = 100, at = null, ownPos = !keyed(p.pos) || zoomOwnsPos(p);
      try { at = keyed(p.pos) ? p.pos.getValueAtKey(p.pos.getKeys()[0]) : p.pos.getValue(); } catch (e3) {}
      if (!p.scale.isTimeVarying()) {
        try { base = Number(p.scale.getValue()) || 100; } catch (e0) {}
        p.scale.setTimeVarying(true);
      } else {
        try { base = Number(p.scale.getValueAtTime(mkTime(ip + (A - st)))) || 100; } catch (e1) {}
      }
      var keys = [[A, base], [Math.min(B, A + plan.inDur), base * z], [Math.max(A + plan.inDur, B - plan.outDur), base * z], [B, base]], k;
      for (k = 0; k < keys.length; k++) {
        var mt = mkTime(ip + (keys[k][0] - st));
        p.scale.addKey(mt);
        p.scale.setValueAtKey(mt, keys[k][1], k === keys.length - 1 ? 1 : 0);
        try { p.scale.setInterpolationTypeAtKey(mt, 5, 0); } catch (e2) {} // 5: Bezier (yumusak)
      }
      // odak noktasi: olcekle ayni anlarda konum da kayar (kisinin kendi konum hareketi varsa dokunulmaz)
      var to = at && at.length === 2 ? zoomPos(at, plan.fx, plan.fy, z) : null;
      if (to && ownPos && (p.pos.isTimeVarying() || farPos(to, at))) {
        try {
          if (!p.pos.isTimeVarying()) p.pos.setTimeVarying(true);
          for (k = 0; k < keys.length; k++) {
            var pt = mkTime(ip + (keys[k][0] - st));
            p.pos.addKey(pt);
            p.pos.setValueAtKey(pt, k === 1 || k === 2 ? to : at, k === keys.length - 1 ? 1 : 0);
            try { p.pos.setInterpolationTypeAtKey(pt, 5, 0); } catch (e4) {}
          }
        } catch (e5) {}
      }
      n++;
    }
    return "OK|" + n + "|" + skipped;
  } catch (e) { return "ERR|" + e.toString(); }
}

// Zoomlari temizle: araliktaki zoomlu klipler zoomdan onceki olcek ve konumuna doner; zoomsuz kliplere dokunulmaz
// plan: {seqId, track, a, b, known}
function toolZoomClear(plan) {
  try {
    var seq = toolSeq(plan.seqId), tr = seq.videoTracks[plan.track];
    if (!tr) return "ERR|Video track yok.";
    if (isLocked(tr)) return "ERR|Video track kilitli.";
    var cl = clipsInRange(tr, plan.a, plan.b), i, n = 0;
    for (i = 0; i < cl.length; i++) {
      var p = motionProps(cl[i]), hit = false;
      if (!p) continue;
      if (keyed(p.scale)) {
        var first = 0, at = null;
        try { first = Number(p.scale.getValueAtKey(p.scale.getKeys()[0])); } catch (e0) {}
        try { if (zoomOwnsPos(p)) at = p.pos.getValueAtKey(p.pos.getKeys()[0]); } catch (e1) {}
        p.scale.setTimeVarying(false); p.scale.setValue(first || 100, 1);
        if (at) { p.pos.setTimeVarying(false); p.pos.setValue(at, 1); }
        hit = true;
      }
      var was = zoomBase(plan.known, cl[i], p);
      if (was) {
        p.scale.setValue(was[1], 1);
        if (!p.pos.isTimeVarying()) p.pos.setValue([was[2], was[3]], 1);
        hit = true;
      }
      if (hit) n++;
    }
    return "OK|" + n;
  } catch (e) { return "ERR|" + e.toString(); }
}

// ---------- alt sequence (In/Out araligindan) ----------
// plan: {seqId, s, e, name}. Donus: OK|ad|id
function toolSubseq(plan) {
  try {
    var seq = toolSeq(plan.seqId);
    var oldIn = null, oldOut = null;
    try { oldIn = seq.getInPointAsTime().seconds; oldOut = seq.getOutPointAsTime().seconds; } catch (e0) {}
    seq.setInPoint(plan.s); seq.setOutPoint(plan.e);
    var ns = seq.createSubsequence(false);
    try { if (oldIn !== null) { seq.setInPoint(oldIn); seq.setOutPoint(oldOut); } } catch (e1) {}
    if (!ns) return "ERR|Alt sequence olusturulamadi.";
    try { ns.name = plan.name; } catch (e2) {}
    return "OK|" + String(ns.name).replace(/\|/g, "/") + "|" + ns.sequenceID;
  } catch (e) { return "ERR|" + e.toString(); }
}

// Dikey karede anahtarli olcek ve konum: her anahtar ayni oranda tasinir (once hepsi okunur, sonra yazilir)
function fitKeys(p, k, dx, imgW, ow, oh, plan) {
  if (p.pos.isTimeVarying() && !keyed(p.pos)) p.pos.setTimeVarying(false);
  var ks = p.scale.getKeys(), v = [], j;
  for (j = 0; j < ks.length; j++) v.push(Number(p.scale.getValueAtKey(ks[j])));
  for (j = 0; j < ks.length; j++) p.scale.setValueAtKey(ks[j], v[j] * k, 1);
  if (!p.pos.isTimeVarying()) { setPosX(p.pos, 0.5 + dx, plan.w); return; }
  if (!zoomOwnsPos(p)) return;
  ks = p.pos.getKeys(); v = [];
  for (j = 0; j < ks.length; j++) v.push(p.pos.getValueAtKey(ks[j]));
  for (j = 0; j < ks.length; j++) {
    var norm = v[j][0] <= 2 && v[j][1] <= 2, x = norm ? v[j][0] : v[j][0] / ow, y = norm ? v[j][1] : v[j][1] / oh;
    x = 0.5 + dx + (x - 0.5) * imgW; y = 0.5 + (y - 0.5) * oh * k / plan.h;
    p.pos.setValueAtKey(ks[j], norm ? [x, y] : [x * plan.w, y * plan.h], 1);
  }
}

// ---------- Shorts / dikey (9:16) ----------
// plan: {seqId, w, h, fx, useInOut, name}. Aktif sequence'in kopyasini (ya da In/Out araligini) yeni boyuta tasir,
// tum video kliplerini yeni kareyi dolduracak sekilde buyutur ve odak noktasina gore yatayda kaydirir.
function toolShorts(plan) {
  try {
    var seq = toolSeq(plan.seqId);
    var ow = Number(seq.frameSizeHorizontal), oh = Number(seq.frameSizeVertical);
    var ns = null, oldIn = null, oldOut = null;
    try { oldIn = seq.getInPointAsTime().seconds; oldOut = seq.getOutPointAsTime().seconds; } catch (e0) {}
    if (!plan.useInOut) { seq.setInPoint(0); seq.setOutPoint(Number(seq.end) / 254016000000); }
    ns = seq.createSubsequence(true);
    try { if (oldIn !== null) { seq.setInPoint(oldIn); seq.setOutPoint(oldOut); } } catch (e1) {}
    if (!ns) return "ERR|Kopya sequence olusturulamadi.";
    try { ns.name = plan.name; } catch (e2) {}
    var st = ns.getSettings();
    st.videoFrameWidth = plan.w; st.videoFrameHeight = plan.h;
    ns.setSettings(st);
    var k = Math.max(plan.w / ow, plan.h / oh);
    var imgW = (ow * k) / plan.w, lim = Math.max(0, (imgW - 1) / 2);
    var dx = Math.max(-lim, Math.min(lim, (0.5 - plan.fx) * imgW));
    var t, i, n = 0, vt = ns.videoTracks;
    for (t = 0; t < vt.numTracks; t++) {
      var cl = vt[t].clips;
      for (i = 0; i < cl.numItems; i++) {
        var p = motionProps(cl[i]);
        if (!p) continue;
        if (keyed(p.scale)) { fitKeys(p, k, dx, imgW, ow, oh, plan); n++; continue; }   // zoomlu klip de kareyi doldurur
        // anahtarsiz acik kronometre: kopyada kapatilir, duz deger olarak olceklenir
        if (p.scale.isTimeVarying()) p.scale.setTimeVarying(false);
        if (p.pos.isTimeVarying() && !keyed(p.pos)) p.pos.setTimeVarying(false);
        var base = 100;
        try { base = Number(p.scale.getValue()) || 100; } catch (e3) {}
        p.scale.setValue(base * k, 1);
        if (!p.pos.isTimeVarying()) setPosX(p.pos, 0.5 + dx, plan.w);
        n++;
      }
    }
    try { app.project.openSequence(ns.sequenceID); } catch (e4) {}
    return "OK|" + String(ns.name).replace(/\|/g, "/") + "|" + n;
  } catch (e) { return "ERR|" + e.toString(); }
}

// ---------- kamera gecisi ----------
// plan: {seqId, fps, cams:[vIdx...], wide: vIdx | -1, segs:[{s,e,cam}]}  cam: cams indeksi, -1 genis aci
// Kamera track'lerini gecis noktalarindan keser, her parcada sadece secilen kamerayi acik birakir.
function toolCamera(plan) {
  try {
    var seq = toolSeq(plan.seqId), fps = plan.fps, i, k, t;
    var tracks = plan.cams.slice(0);
    if (plan.wide >= 0) tracks.push(plan.wide);
    for (k = 0; k < tracks.length; k++) {
      if (!seq.videoTracks[tracks[k]]) return "ERR|V" + (tracks[k] + 1) + " yok.";
      if (isLocked(seq.videoTracks[tracks[k]])) return "ERR|V" + (tracks[k] + 1) + " kilitli.";
    }
    app.enableQE();
    var qs = qe.project.getActiveSequence(), rc = razorCtx(seq, fps), cuts = 0;
    try {
      for (k = 0; k < tracks.length; k++) {
        var qt = qs.getVideoTrackAt(tracks[k]);
        for (i = 1; i < plan.segs.length; i++) {
          if (needsRazor(seq.videoTracks[tracks[k]], plan.segs[i].s, 0.5 / fps)) { qt.razor(tc(plan.segs[i].s, fps, rc.df)); cuts++; }
        }
      }
    } finally { rc.restore(); }
    var on = 0, off = 0;
    for (k = 0; k < tracks.length; k++) {
      var want = k < plan.cams.length ? k : -1, cl = seq.videoTracks[tracks[k]].clips, j = 0;
      for (i = 0; i < cl.numItems; i++) {
        var c = cl[i], mid = (c.start.seconds + c.end.seconds) / 2;
        while (j < plan.segs.length - 1 && plan.segs[j].e <= mid) j++;
        if (j > 0 && plan.segs[j].s > mid) j--;
        var seg = plan.segs[j];
        if (!seg || mid < seg.s || mid >= seg.e + 0.001) continue;
        var show = seg.cam === want;
        c.disabled = !show;
        if (show) on++; else off++;
      }
    }
    return "OK|" + cuts + "|" + on + "|" + off;
  } catch (e) { return "ERR|" + e.toString(); }
}

// ---------- video gecisleri ----------
// plan: {seqId, fps, track, frames, names:[...]} - V track'indeki her bitisik kesim noktasina gecis ekler
function toolTransitions(plan) {
  try {
    var seq = toolSeq(plan.seqId), tr = seq.videoTracks[plan.track];
    if (!tr) return "ERR|Video track yok.";
    if (isLocked(tr)) return "ERR|Video track kilitli.";
    app.enableQE();
    var i, trans = qeTransition(false, plan.names);
    if (!trans) return "ERR|Gecis bulunamadi: " + plan.names[0];
    var qt = qe.project.getActiveSequence().getVideoTrackAt(plan.track), dur = tcFrames(plan.frames, plan.fps);
    var cl = tr.clips, tol = 1 / plan.fps, joints = [];
    for (i = 1; i < cl.numItems; i++) {
      if (Math.abs(cl[i].start.seconds - cl[i - 1].end.seconds) < tol) joints.push(cl[i].start.seconds);
    }
    var added = 0, failed = 0, n, k;
    var qstarts = [];
    for (n = 0; n < qt.numItems; n++) { var s0 = -1; try { s0 = qt.getItemAt(n).start.secs; } catch (e1) {} qstarts.push(s0); }
    for (i = joints.length - 1; i >= 0; i--) {
      var qi = -1;
      for (k = 0; k < qstarts.length; k++) { if (Math.abs(qstarts[k] - joints[i]) < tol / 2) { qi = k; break; } }
      if (qi < 0) { failed++; continue; }
      try { if (qt.getItemAt(qi).addTransition(trans, true, dur) === false) failed++; else added++; } catch (e2) { failed++; }
    }
    return "OK|" + added + "|" + failed;
  } catch (e) { return "ERR|" + e.toString(); }
}

// ---------- basta ve sonda karartma ----------
// plan: {seqId, fps, track, frames, start, end, audio, vnames:[...]} - yalnizca ilk klibin basina / son klibin sonuna uygular
// bounds [bas, son] verilirse (ses track'leri) yalnizca sequence'in basinda baslayan / sonunda biten klibe uygulanir:
// eskiden her ses track'inin ilk ve son klibi (ortada biten anlatim dahil) kisiliyordu.
function edgeAdd(qt, clips, start, end, trans, dur, tol, bounds) {
  var added = 0, failed = 0, i, n, k, qstarts = [];
  if (!clips || clips.numItems < 1) return [0, 0];
  var first = clips[0], last = clips[clips.numItems - 1];
  for (i = 1; i < clips.numItems; i++) { if (clips[i].start.seconds < first.start.seconds) first = clips[i]; if (clips[i].end.seconds > last.end.seconds) last = clips[i]; }
  if (bounds) {
    if (Math.abs(first.start.seconds - bounds[0]) > tol) start = false;
    if (Math.abs(last.end.seconds - bounds[1]) > tol) end = false;
  }
  if (!start && !end) return [0, 0];
  for (n = 0; n < qt.numItems; n++) { var s0 = -1; try { s0 = qt.getItemAt(n).start.secs; } catch (e1) {} qstarts.push(s0); }
  var jobs = [];
  if (end) jobs.push([last, false]);
  if (start) jobs.push([first, true]);
  for (i = 0; i < jobs.length; i++) {
    var qi = -1, c = jobs[i][0];
    for (k = 0; k < qstarts.length; k++) { if (Math.abs(qstarts[k] - c.start.seconds) < tol / 2) { qi = k; break; } }
    if (qi < 0) { failed++; continue; }
    try { if (qt.getItemAt(qi).addTransition(trans, jobs[i][1], dur) === false) failed++; else added++; } catch (e2) { failed++; }
  }
  return [added, failed];
}
function toolEdgeFades(plan) {
  try {
    var seq = toolSeq(plan.seqId), tr = seq.videoTracks[plan.track];
    if (!tr) return "ERR|Video track yok.";
    if (isLocked(tr)) return "ERR|Video track kilitli.";
    app.enableQE();
    var qs = qe.project.getActiveSequence(), dur = tcFrames(plan.frames, plan.fps), tol = 1 / plan.fps, i, t;
    var vt = qeTransition(false, plan.vnames);
    if (!vt) return "ERR|Gecis bulunamadi: " + plan.vnames[0];
    var rv = edgeAdd(qs.getVideoTrackAt(plan.track), tr.clips, plan.start, plan.end, vt, dur, tol);
    var ra = 0, rf = 0;
    if (plan.audio) {
      var at = qeTransition(true, audioFadeNames());
      if (at) {
        // sequence'in icerik siniri: tum track'lerdeki en erken baslangic / en gec bitis
        var lo = Infinity, hi = 0, all = [seq.videoTracks, seq.audioTracks], g, cl;
        for (g = 0; g < 2; g++) {
          for (t = 0; t < all[g].numTracks; t++) {
            cl = all[g][t].clips;
            for (i = 0; i < cl.numItems; i++) { lo = Math.min(lo, cl[i].start.seconds); hi = Math.max(hi, cl[i].end.seconds); }
          }
        }
        for (t = 0; t < seq.audioTracks.numTracks; t++) {
          if (isLocked(seq.audioTracks[t])) continue;
          var r = edgeAdd(qs.getAudioTrackAt(t), seq.audioTracks[t].clips, plan.start, plan.end, at, dur, 2 * tol, [lo, hi]);
          ra += r[0]; rf += r[1];
        }
      }
    }
    return "OK|" + rv[0] + "|" + rv[1] + "|" + ra + "|" + rf;
  } catch (e) { return "ERR|" + e.toString(); }
}

// ---------- basa fragman ----------
// plan: {seqId, ranges:[[s,e],...] (zaman sirasiyla), name, fps, flash, flashFrames, flashNames:[...]}.
// Her araligi tum track'leriyle alt sequence yapar (once hepsi: ekleme zamanlari kaydirmadan), sonra sirayla V1'in basina
// insert eder (V1 + bagli ses ve sequence isaretleri kayar), insert'in kaydirmadigi diger track'leri toplam sure kadar kaydirir.
// Donus: OK|toplam sure|kaydirilan klip|parca sayisi|flas(1/0)
function teaserTracks(seq) {
  var list = [], t;
  for (t = 0; t < seq.videoTracks.numTracks; t++) list.push(seq.videoTracks[t]);
  for (t = 0; t < seq.audioTracks.numTracks; t++) list.push(seq.audioTracks[t]);
  return list;
}
function toolTeaser(plan) {
  try {
    var seq = toolSeq(plan.seqId), i, t;
    var v1 = seq.videoTracks[0];
    if (!v1) return "ERR|Video track yok.";
    if (!plan.ranges || !plan.ranges.length) return "ERR|Fragman icin an yok.";
    if (v1.clips.numItems > 0) {
      var c0 = v1.clips[0], mp = "x";
      try { mp = c0.projectItem ? c0.projectItem.getMediaPath() : "x"; } catch (e0) {}
      if (!mp && c0.start.seconds < 0.05 && /Fragman/.test(String(c0.name))) return "ERR|Basta zaten fragman var; ikinci kez eklenmedi.";
    }
    var tracks = teaserTracks(seq), counts = [];
    for (t = 0; t < tracks.length; t++) {
      if (tracks[t].clips.numItems > 0 && isLocked(tracks[t])) return "ERR|Kilitli track var (" + tracks[t].name + "): kilidi acip tekrar dene.";
      counts.push(tracks[t].clips.numItems);
    }
    var oldIn = null, oldOut = null, subs = [];
    try { oldIn = seq.getInPointAsTime().seconds; oldOut = seq.getOutPointAsTime().seconds; } catch (e1) {}
    for (i = 0; i < plan.ranges.length; i++) {
      seq.setInPoint(plan.ranges[i][0]); seq.setOutPoint(plan.ranges[i][1]);
      var ns = seq.createSubsequence(true);
      if (!ns) break;
      try { ns.name = plan.name + (plan.ranges.length > 1 ? " " + (i + 1) : ""); } catch (e3) {}
      subs.push(ns);
      activateSeq(plan.seqId);   // alt sequence acik kalabiliyor
      seq = toolSeq(plan.seqId);
    }
    try { if (oldIn !== null) { seq.setInPoint(oldIn); seq.setOutPoint(oldOut); } } catch (e2) {}
    if (!subs.length) return "ERR|Fragman sequence'i olusturulamadi.";
    v1 = seq.videoTracks[0];
    var at = 0, n0;
    for (i = 0; i < subs.length; i++) {
      n0 = v1.clips.numItems;
      var tt = new Time(); tt.seconds = at;
      v1.insertClip(subs[i].projectItem, tt.ticks);
      if (v1.clips.numItems <= n0) return "ERR|Fragman timeline'a eklenemedi.";
      var c = v1.clips[i];
      at = c.end.seconds;
    }
    var d = at;
    // insert'in kaydirmadigi track'ler (klip sayisi degismeyenler) toplam sure kadar kayar; isaretleri insert kendisi kaydirir
    tracks = teaserTracks(seq);
    var moved = 0, sh = new Time();
    sh.seconds = d;
    for (t = 0; t < tracks.length; t++) {
      var cl = tracks[t].clips;
      if (cl.numItems === 0 || cl.numItems !== counts[t]) continue;
      for (i = cl.numItems - 1; i >= 0; i--) { try { cl[i].move(sh); moved++; } catch (e4) {} }
    }
    var flash = 0;
    if (plan.flash) {
      try {
        app.enableQE();
        var tr = qeTransition(false, plan.flashNames), qt = qe.project.getActiveSequence().getVideoTrackAt(0), tol = 1 / plan.fps;
        for (i = 0; tr && i < qt.numItems; i++) {
          var it = qt.getItemAt(i), st = -1;
          try { st = it.start.secs; } catch (e7) {}
          if (Math.abs(st - d) < tol / 2) { if (it.addTransition(tr, true, tcFrames(plan.flashFrames, plan.fps)) !== false) flash = 1; break; }
        }
      } catch (e8) {}
    }
    return "OK|" + d + "|" + moved + "|" + subs.length + "|" + flash;
  } catch (e) {
    try { activateSeq(plan.seqId); } catch (e9) {}
    return "ERR|" + e.toString();
  }
}

// ---------- kutuphaneden oynatma kafasina ----------
function libBin() {
  var root = app.project.rootItem, i, name = "Coliez Kutuphane";
  for (i = 0; i < root.children.numItems; i++) {
    if (root.children[i].type === ProjectItemType.BIN && root.children[i].name === name) return root.children[i];
  }
  return root.createBin(name);
}
function subBin(parent, name) {
  var i;
  for (i = 0; i < parent.children.numItems; i++) {
    if (parent.children[i].type === ProjectItemType.BIN && parent.children[i].name === name) return parent.children[i];
  }
  return parent.createBin(name);
}
// Verilen araliklarda bos ve kilitsiz ilk track'in sirasi (from'dan baslar); yoksa yeni track ekler. Bulunamazsa -1
function freeTrack(seq, kind, rng, from) {
  var tracks = kind === "audio" ? seq.audioTracks : seq.videoTracks, t, before;
  for (t = from; t < tracks.numTracks; t++) if (!isLocked(tracks[t]) && trackFree(tracks[t], rng)) return t;
  before = tracks.numTracks;
  try {
    app.enableQE();
    var qs = qe.project.getActiveSequence();
    if (kind === "audio") qs.addTracks(0, seq.videoTracks.numTracks, 1, 1, before, 0, 0);
    else qs.addTracks(1, before, 0);
  } catch (e1) {}
  tracks = kind === "audio" ? seq.audioTracks : seq.videoTracks;
  return tracks.numTracks > before ? tracks.numTracks - 1 : -1;
}
// plan: {seqId, path, kind: "audio" | "video", dur, at?, bin?}. bin: kutuphanede bu isin alt klasoru (iptalde toplu silinir). at verilmezse oynatma kafasinda bos bir track'e koyar (yoksa yeni track ekler)
// Videonun gercek sonu: video sonu ekraninin kendisi sayilmaz (ikinci kez eklenirken yeri kaymasin)
function toolContentEnd(plan) {
  try {
    var seq = toolSeq(plan.seqId), sets = [seq.videoTracks, seq.audioTracks], k, t, i, end = 0;
    for (k = 0; k < 2; k++) for (t = 0; t < sets[k].numTracks; t++) {
      var cl = sets[k][t].clips;
      for (i = 0; i < cl.numItems; i++) if (String(cl[i].name).indexOf("son_ekran_") !== 0) end = Math.max(end, cl[i].end.seconds);
    }
    return "OK|" + end;
  } catch (e) { return "ERR|" + e.toString(); }
}
// Video sonu ekrani: plan.at'ten sonraki butun sesler susar, yalnizca ekranin muzigi kalir. Ses satiri o anda bolunur, sonraki parca kapatilir.
// Kapatilan parcanin adina isaret konur: yeniden basilinca once eskiler acilir (at < 0: yalnizca acar). Kullanicinin kendi kapattigi parcaya dokunulmaz
var QUIET_MARK = "[son ekranda sessiz] ";
function toolQuietFrom(plan) {
  try {
    var seq = toolSeq(plan.seqId), at = seq.audioTracks, t, i, n = 0, bad = 0, tol = 0.5 / plan.fps, cl, c, name;
    for (t = 0; t < at.numTracks; t++) {
      if (!isLocked(at[t])) continue;
      cl = at[t].clips;
      for (i = 0; i < cl.numItems; i++) {
        name = String(cl[i].name);
        if (name.indexOf(QUIET_MARK) === 0 || (plan.at >= 0 && !cl[i].disabled && cl[i].end.seconds > plan.at + tol && name.indexOf("son_ekran_") !== 0))
          return "ERR|Kilitli track var (" + at[t].name + "): kilidi acip tekrar dene.";
      }
    }
    for (t = 0; t < at.numTracks; t++) {
      cl = at[t].clips;
      for (i = 0; i < cl.numItems; i++) {
        name = String(cl[i].name);
        if (name.indexOf(QUIET_MARK) === 0) { cl[i].disabled = false; cl[i].name = name.substring(QUIET_MARK.length); }
      }
    }
    if (plan.at < 0) return "OK|0|0";
    app.enableQE();
    var qs = qe.project.getActiveSequence(), rc = razorCtx(seq, plan.fps);
    try {
      for (t = 0; t < at.numTracks; t++) {
        c = null; cl = at[t].clips;
        for (i = 0; i < cl.numItems; i++) if (cl[i].start.seconds < plan.at - tol && cl[i].end.seconds > plan.at + tol) c = cl[i];
        if (c && !c.disabled && String(c.name).indexOf("son_ekran_") !== 0) razorAt(qs.getAudioTrackAt(t), at[t], plan.at, plan.fps, rc);
      }
    } finally { rc.restore(); }
    for (t = 0; t < at.numTracks; t++) {
      cl = at[t].clips;
      for (i = 0; i < cl.numItems; i++) {
        c = cl[i]; name = String(c.name);
        if (c.end.seconds <= plan.at + tol || c.disabled || name.indexOf("son_ekran_") === 0) continue;
        if (c.start.seconds >= plan.at - 1.5 / plan.fps) {
          c.disabled = true;
          try { c.name = QUIET_MARK + name; } catch (e1) {}
          n++;
        } else if (muteByKeys(c, plan.at, c.end.seconds, 0.2)) n++;   // bolunemedi: ses duzeyi noktalariyla susturulur
        else bad++;
      }
    }
    return bad ? "ERR|Konusma son ekranda susturulamadi." : "OK|" + n + "|0";
  } catch (e) { return "ERR|" + e.toString(); }
}
// Adi plan.name ile baslayan kendi kliplerimizi kaldirir (yeri bos kalir, hicbir sey kaymaz)
function toolRemoveNamed(plan) {
  try {
    var seq = toolSeq(plan.seqId), t, i, n = 0;
    // goruntusu ve muzigi ayri kliplerdir: ikisi de kalkar. Biri kilitliyse hicbirine dokunulmaz
    var all = [], pass;
    for (t = 0; t < seq.videoTracks.numTracks; t++) all.push(seq.videoTracks[t]);
    for (t = 0; t < seq.audioTracks.numTracks; t++) all.push(seq.audioTracks[t]);
    for (pass = 0; pass < 2; pass++) for (t = 0; t < all.length; t++) {
      var cl = all[t].clips;
      for (i = cl.numItems - 1; i >= 0; i--) if (String(cl[i].name).indexOf(plan.name) === 0) {
        if (isLocked(all[t])) return "ERR|Kilitli track var (" + all[t].name + "): kilidi acip tekrar dene.";
        if (!pass) continue;
        cl[i].remove(false, false); n++;
      }
    }
    return "OK|" + n;
  } catch (e) { return "ERR|" + e.toString(); }
}
// plan.silent: videonun sesi yoktur, ses track'i aranmaz
function toolPlace(plan) {
  try {
    var seq = toolSeq(plan.seqId);
    var f = new File(plan.path);
    if (!f.exists) return "ERR|Dosya bulunamadi.";
    var bin = plan.bin ? subBin(libBin(), plan.bin) : libBin(), item = findItemByPath(bin, plan.path, 0);
    if (!item) { app.project.importFiles([plan.path], true, bin, false); item = findItemByPath(bin, plan.path, 0); }
    if (!item) return "ERR|Dosya projeye aktarilamadi.";
    var ph = (typeof plan.at === "number") ? plan.at : Number(seq.getPlayerPosition().seconds), rng = [[ph, ph + Math.max(0.5, plan.dur || 3)]];
    var isAudio = plan.kind === "audio", pick = freeTrack(seq, plan.kind, rng, isAudio ? 0 : 1), aPick = -1;
    if (pick < 0) return "ERR|Bos track bulunamadi.";
    // sesli video (abone paneli): sesi ayni numarali ses track'ine yazilip oradaki anlatimi silmesin, o da bos track'e gider
    if (!isAudio && !plan.silent && !/\.(png|jpe?g|gif|bmp|tiff?|psd|webp)$/i.test(String(plan.path))) {
      aPick = freeTrack(seq, "audio", rng, 0);
      if (aPick < 0) return "ERR|Bos track bulunamadi.";
    }
    var tracks = isAudio ? seq.audioTracks : seq.videoTracks, had = tracks[pick].clips.numItems;
    if (aPick >= 0) seq.overwriteClip(item, ticksOf(ph), pick, aPick);
    else tracks[pick].overwriteClip(item, ticksOf(ph));
    if (tracks[pick].clips.numItems <= had) return "ERR|Klip timeline'a yerlesmedi.";
    return "OK|" + (plan.kind === "audio" ? "A" : "V") + (pick + 1);
  } catch (e) { return "ERR|" + e.toString(); }
}

// Video track'indeki kliplerin listesi (kamera / zoom on izleme icin). Donus JSON
function toolTrackClips(kind, ti) {
  try {
    var seq = toolSeq(null), tracks = kind === "v" ? seq.videoTracks : seq.audioTracks;
    if (ti < 0 || ti >= tracks.numTracks) return '{"error":"Track yok."}';
    var cl = tracks[ti].clips, i, out = [];
    for (i = 0; i < cl.numItems; i++) {
      var mp = "";
      try { mp = cl[i].projectItem ? cl[i].projectItem.getMediaPath() : ""; } catch (e0) {}
      out.push('{"media":"' + esc(mp) + '","start":' + cl[i].start.seconds + ',"end":' + cl[i].end.seconds +
        ',"inPoint":' + cl[i].inPoint.seconds + ',"outPoint":' + cl[i].outPoint.seconds + '}');
    }
    return '{"clips":[' + out.join(",") + ']}';
  } catch (e) { return '{"error":"' + esc(e.toString()) + '"}'; }
}

// Hepsini yap oncesi: bu sequence daha once islenmis mi (kesilmis / sansurlu / fragmanli)? Donus JSON
function toolWorkInfo() {
  try {
    var seq = app.project.activeSequence, i, marks = 0, teaser = false;
    if (!seq) return '{"error":"Aktif sequence yok."}';
    var ms = seq.markers, m = ms.getFirstMarker();
    while (m) { if (/^Sansur/.test(String(m.name))) marks++; m = ms.getNextMarker(m); }
    var v1 = seq.videoTracks[0];
    if (v1 && v1.clips.numItems > 0) {
      var c0 = v1.clips[0];
      var mp0 = "";
      try { mp0 = c0.projectItem ? c0.projectItem.getMediaPath() : ""; } catch (eM) { mp0 = ""; }
      if (!mp0 && c0.start.seconds < 0.05 && /Fragman/.test(String(c0.name))) teaser = true;
    }
    // timeline altyazisi zaten var mi: vurgulu altyazi katmani (altyazi_vurgulu_*.mov, fragman altyazisi haric) ya da altyazi track'i
    var subs = false, t, j;
    for (t = 0; t < seq.videoTracks.numTracks && !subs; t++) {
      var vc = seq.videoTracks[t].clips;
      for (j = 0; j < vc.numItems; j++) {
        var mp = "";
        try { mp = vc[j].projectItem ? String(vc[j].projectItem.getMediaPath()) : ""; } catch (eV) {}
        if (/altyazi_vurgulu_\d{8}_\d{6}\.mov$/i.test(mp)) { subs = true; break; }
      }
    }
    var caps = 0;
    try { if (seq.captionTracks) caps = seq.captionTracks.numTracks || 0; } catch (eC) {}
    return '{"name":"' + esc(seq.name) + '","seqId":"' + esc(seq.sequenceID) + '","censor":' + marks + ',"teaser":' + teaser + ',"cut":' + (/\((Coliez|kesilmi\u015f|cut)\)\s*$/.test(String(seq.name)) ? 'true' : 'false') +
      ',"subs":' + (subs ? 'true' : 'false') + ',"captions":' + caps + '}';
  } catch (e) { return '{"error":"' + esc(e.toString()) + '"}'; }
}


// ---------- yayin oncesi kontrol ----------
// Verilen anlarda konusma dosyasi duyuluyor mu: "OK|1,0,..." (1 = duyuluyor)
function toolHeard(plan) {
  try {
    var seq = toolSeq(plan.seqId), at = seq.audioTracks, media = {}, out = [], i, t, j;
    for (i = 0; i < plan.media.length; i++) media[normPath(plan.media[i])] = 1;
    for (i = 0; i < plan.at.length; i++) {
      var x = plan.at[i], loud = 0;
      for (t = 0; t < at.numTracks && !loud; t++) {
        try { if (at[t].isMuted()) continue; } catch (e0) {}
        var cl = at[t].clips;
        for (j = Math.max(0, lowerBound(cl, x) - 1); j < cl.numItems; j++) {
          var c = cl[j], mp = "";
          if (c.start.seconds > x) break;
          if (c.end.seconds <= x) continue;
          try { mp = c.projectItem ? c.projectItem.getMediaPath() : ""; } catch (e1) {}
          if (!media[normPath(mp)]) continue;
          var v = 1;
          try { if (c.disabled) v = 0; } catch (e2) {}
          if (v) {
            var p = levelParam(c);
            if (p) { try { v = p.isTimeVarying() ? p.getValueAtTime(mkTime(c.inPoint.seconds + x - c.start.seconds)) : p.getValue(); } catch (e3) { v = 1; } }
          }
          if (v > 0.002) { loud = 1; break; }
        }
      }
      out.push(loud);
    }
    return "OK|" + out.join(",");
  } catch (e) { return "ERR|" + e.toString(); }
}
// Butun kliplerin yerleri: bosluk hesabi panelde yapilir
function toolSpans(id) {
  try {
    var seq = toolSeq(id), out = [], k, t, i, sets = [seq.videoTracks, seq.audioTracks];
    for (k = 0; k < 2; k++) for (t = 0; t < sets[k].numTracks; t++) {
      var cl = sets[k][t].clips, one = [];
      for (i = 0; i < cl.numItems; i++) { var off = false; try { off = !!cl[i].disabled; } catch (e0) {}
        // boydan boya saydam vurgulu altyazi ve video sonu ekrani goruntu sayilmaz: altindaki bosluk gizlenmesin
        if (/^(altyazi_vurgulu|son_ekran)_/i.test(String(cl[i].name))) off = true;
        if (!off) one.push("[" + cl[i].start.seconds + "," + cl[i].end.seconds + "]"); }
      out.push('{"k":"' + (k ? "a" : "v") + '","t":' + t + ',"lock":' + (isLocked(sets[k][t]) && cl.numItems > 0 ? "true" : "false") + ',"c":[' + one.join(",") + ']}');
    }
    return '{"tracks":[' + out.join(",") + ']}';
  } catch (e) { return '{"error":"' + esc(e.toString()) + '"}'; }
}
// Hicbir track'te klip olmayan araliklari kapatir. plan.gaps: [[s, e]] (artan sirada)
function toolCloseGaps(plan) {
  try {
    var seq = toolSeq(plan.seqId), sets = [seq.videoTracks, seq.audioTracks], k, t, i, g, moved = 0;
    if (seq.captionTracks && seq.captionTracks.numTracks) return "ERR|Altyazi track'i var: bosluk kapatilirsa altyazi kayar.";
    for (k = 0; k < 2; k++) for (t = 0; t < sets[k].numTracks; t++) if (sets[k][t].clips.numItems > 0 && isLocked(sets[k][t])) return "ERR|Kilitli track var (" + sets[k][t].name + "): kilidi acip tekrar dene.";
    // kapatilmis (devre disi) klibin durdugu yer bosluk sayilmaz: ustune baska klip binerdi
    var free = [];
    for (g = 0; g < plan.gaps.length; g++) {
      var clear = true;
      for (k = 0; k < 2; k++) for (t = 0; t < sets[k].numTracks; t++) {
        var tc = sets[k][t].clips;
        for (i = 0; i < tc.numItems; i++) if (tc[i].start.seconds < plan.gaps[g][1] - 0.01 && tc[i].end.seconds > plan.gaps[g][0] + 0.01) clear = false;
      }
      if (clear) free.push(plan.gaps[g]);
    }
    plan.gaps = free;
    // yerler once okunur: Premiere bagli ses / goruntuyu birlikte kaydirirsa ayni klip ikinci kez kaymaz
    var at0 = [[], []];
    for (k = 0; k < 2; k++) for (t = 0; t < sets[k].numTracks; t++) { at0[k][t] = []; for (i = 0; i < sets[k][t].clips.numItems; i++) at0[k][t].push(sets[k][t].clips[i].start.seconds); }
    // bastan sona: her klip onundeki bosluklarin toplami kadar sola kayar, onundeki klip coktan kaymis olur
    for (k = 0; k < 2; k++) for (t = 0; t < sets[k].numTracks; t++) {
      var cl = sets[k][t].clips, starts = at0[k][t];
      for (i = 0; i < starts.length; i++) {
        var d = 0;
        for (g = 0; g < plan.gaps.length; g++) if (plan.gaps[g][1] <= starts[i] + 0.002) d += plan.gaps[g][1] - plan.gaps[g][0];
        var left = cl[i].start.seconds - (starts[i] - d);
        if (d > 0 && left > 0.002) { cl[i].move(mkTime(-left)); moved++; }
      }
    }
    var ms = seq.markers, m = ms.getFirstMarker(), list = [];
    while (m) { list.push(m); m = ms.getNextMarker(m); }
    for (i = 0; i < list.length; i++) {
      var s0 = list[i].start.seconds, e0 = list[i].end.seconds, dm = 0;
      for (g = 0; g < plan.gaps.length; g++) if (plan.gaps[g][1] <= s0 + 0.002) dm += plan.gaps[g][1] - plan.gaps[g][0];
      if (dm > 0) { try { list[i].start = mkTime(s0 - dm); list[i].end = mkTime(e0 - dm); } catch (e2) {} }
    }
    return "OK|" + plan.gaps.length + "|" + moved;
  } catch (e) { return "ERR|" + e.toString(); }
}
// Goruntusu cok kisa eksik kalan yer (kesim yuvarlamasi): biten klip bosluk kadar uzatilir
function toolFillDark(plan) {
  try {
    var seq = toolSeq(plan.seqId), n = 0, g, t, i;
    for (g = 0; g < plan.gaps.length; g++) {
      var a = plan.gaps[g][0], b = plan.gaps[g][1], ok = false;
      for (t = 0; t < seq.videoTracks.numTracks && !ok; t++) {
        if (isLocked(seq.videoTracks[t])) continue;
        var cl = seq.videoTracks[t].clips;
        for (i = Math.max(0, lowerBound(cl, a) - 1); i >= 0 && i < cl.numItems; i++) {
          if (cl[i].start.seconds >= a) break;
          if (Math.abs(cl[i].end.seconds - a) > 0.01) continue;
          cl[i].end = mkTime(b);
          ok = Math.abs(cl[i].end.seconds - b) < 0.02;
          break;
        }
      }
      if (ok) n++;
    }
    return "OK|" + n;
  } catch (e) { return "ERR|" + e.toString(); }
}

// ---------- toplu is ve render ----------
// Projedeki islenebilir videolar (kesilmis, fragman, Shorts gibi eklentinin urettigi sequence'ler haric)
function toolSeqList() {
  try {
    var s = app.project.sequences, i, out = [], act = app.project.activeSequence ? app.project.activeSequence.sequenceID : "";
    for (i = 0; i < s.numSequences; i++) {
      var q = s[i], nm = String(q.name), v = q.videoTracks.numTracks ? q.videoTracks[0].clips : null, len = 0, mp = "";
      if (/\((Coliez|kesilmi\u015f|cut)\)|- Fragman|- Viral \d|- Shorts/.test(nm) || !v || !v.numItems) continue;
      try { len = v[v.numItems - 1].end.seconds; mp = v[0].projectItem ? v[0].projectItem.getMediaPath() : ""; } catch (e0) {}
      if (!mp) continue;
      out.push('{"id":"' + esc(q.sequenceID) + '","name":"' + esc(nm) + '","len":' + len + ',"media":"' + esc(mp) + '","open":' + (q.sequenceID === act ? "true" : "false") + '}');
    }
    return '{"list":[' + out.join(",") + ']}';
  } catch (e) { return '{"error":"' + esc(e.toString()) + '"}'; }
}
// Diskteki videoyu iceri alir, kendi ayariyla yeni sequence yapar
function toolAddVideo(plan) {
  try {
    var top = app.project.rootItem, it = findItemByPath(top, plan.path, 3);
    if (!it) { app.project.importFiles([plan.path], true, top, false); it = findItemByPath(top, plan.path, 3); }
    if (!it) return "ERR|Video iceri alinamadi.";
    var sq = app.project.createNewSequenceFromClips(plan.name, [it], app.project.rootItem);
    if (!sq) return "ERR|Videodan sequence olusturulamadi.";
    return "OK|" + sq.sequenceID;
  } catch (e) { return "ERR|" + e.toString(); }
}
// Premiere render bitene kadar burada bekler; panel ayri surec oldugu icin calismaya devam eder
function toolRender(plan) {
  try {
    var seq = toolSeq(plan.seqId), r = seq.exportAsMediaDirect(new File(plan.out).fsName, new File(plan.preset).fsName, 0), f = new File(plan.out);
    if (!f.exists || f.length < 1000) return "ERR|Render alinamadi: " + String(r).replace(/\|/g, " ");
    return "OK|" + f.length;
  } catch (e) { return "ERR|" + e.toString(); }
}
