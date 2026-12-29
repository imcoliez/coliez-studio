// Kanallar arasi gecis: ustteki ve sohbetteki kucuk kanal resmi (tiklaninca kanal listesi; ana sayfada buyuk profil kutusu) ve Kanal sekmesindeki liste.
(function (root) {
  'use strict';
  const A = root.ACF, C = root.ACCHANNELS, st = root.ACSTUDIO, $ = (id) => document.getElementById(id);
  if (!A || !C || !st || !$('ch2_all')) return;
  const { T, log } = A, SURE_MS = 4000, SOON_MS = 700, fs = require('fs');
  const nameOf = (x) => x.info.ad || x.info.kulp || T('Kanal');
  const jobs = () => A.isBusy() || st.isRunning() || document.body.classList.contains('allrun');
  const busy = () => jobs() || !!(root.ACBOT && root.ACBOT.running());
  const refuse = () => { throw new Error(T('Süren iş bitince kanal değiştirebilirsin.')); };
  const free = () => { if (busy()) refuse(); };
  let leaving = false;
  function reload() { leaving = true; setTimeout(() => root.location.reload(), SOON_MS); }   // sohbetteki is karti kaydedilsin
  function go(id) {
    if (leaving || id === C.active()) return;
    free();
    C.plan(id); reload();
    $('ch2_stat').className = 'jobstat'; $('ch2_stat').textContent = T('Kanala geçiliyor');
  }
  const attempt = (f) => { try { f(); } catch (e) { $('ch2_stat').className = 'jobstat err'; $('ch2_stat').textContent = e.message; log('⚠ ' + e.message); } };
  // Adi (ya da @adi) yazilan kanala gecer; "diger" iki kanaldan otekidir
  function byName(text) {
    const fold = root.ACBOTACTS.fold, q = fold(text), all = C.list(), rest = all.filter((x) => !x.on);
    if (!rest.length) throw new Error(T('Başka bağlı kanal yok. Kanal sekmesinden ekleyebilirsin.'));
    const names = (x) => [fold(x.info.ad), fold(x.info.kulp)].filter(Boolean);
    const hit = /^(?:diger|oteki|obur|baska|other)?$/.test(q) ? (rest.length === 1 ? rest[0] : null)
      : all.find((x) => names(x).includes(q)) || (all.filter((x) => names(x).some((n) => n.includes(q))).length === 1 ? all.find((x) => names(x).some((n) => n.includes(q))) : null);
    if (!hit) throw new Error(`${T('Hangi kanal')}: ${all.map(nameOf).join(', ')}`);
    if (hit.on) throw new Error(T('Zaten bu kanaldasın.'));
    if (jobs()) refuse();   // sohbetten istendiginde sohbetin kendi cevabi is sayilmaz
    C.plan(hit.id); reload();
  }
  function remove(id) {
    free();
    if (id !== C.active()) { C.remove(id); draw(); return; }
    const other = C.list().find((x) => !x.on);
    C.plan(other ? other.id : '', true); reload();
  }
  function face(x) {
    const s = document.createElement('span'), pic = x.info.resim;
    s.className = 'chface';
    if (pic && fs.existsSync(pic)) { const i = document.createElement('img'); i.alt = ''; i.src = A.fileUrlOf(pic) + '?' + fs.statSync(pic).mtimeMs; s.appendChild(i); } else s.textContent = nameOf(x).replace(/^@/, '').charAt(0).toLocaleUpperCase('tr');
    return s;
  }
  function row(x) {
    const r = document.createElement('div'), b = document.createElement('button'), t = document.createElement('span'), d = document.createElement('button');
    r.className = 'chrow' + (x.on ? ' on' : '');
    b.className = 'chgo'; b.disabled = x.on; t.textContent = nameOf(x); b.append(face(x), t);
    if (x.on) { const k = document.createElement('small'); k.textContent = T('Etkin'); b.appendChild(k); }
    b.onclick = () => attempt(() => go(x.id));
    d.className = 'sec tiny'; d.textContent = T('Kaldır'); d.title = T('Kanalı, sohbetlerini ve ayarlarını bu bilgisayardan siler');
    let sure = false;
    d.onclick = () => {
      if (sure) return attempt(() => remove(x.id));
      sure = true; d.textContent = T('Hepsi silinsin mi?');
      setTimeout(() => { sure = false; d.textContent = T('Kaldır'); }, SURE_MS);
    };
    r.append(b, d);
    return r;
  }
  const subOf = (x) => [x.info.kulp, st.fmtSubs(x.info.abone)].filter(Boolean).join(' · ');
  function plus() { const s = document.createElement('span'); s.className = 'chface plus'; s.textContent = '+'; return s; }
  function menu(e) {
    const r = e.currentTarget.getBoundingClientRect(), off = busy();
    root.ACCTX.open(r.left, r.bottom + 4, C.list().map((x) => ({ t: nameOf(x), raw: true, on: x.on, pic: face(x), sub: subOf(x), off: x.on || off, f: () => attempt(() => go(x.id)) }))
      .concat({ t: 'Kanal ekle', pic: plus(), sub: T('Başka bir YouTube kanalı bağla'), off, f: () => { if (root.ACBOT) root.ACBOT.show(false); document.querySelector('.tab[data-tab="chan"]').click(); st.addChannel(); } }));
  }
  function draw() {
    const all = C.list(), on = all.find((x) => x.on), box = $('ch2_all');
    box.textContent = '';
    all.forEach((x) => box.appendChild(row(x)));
    ['chan_now', 'bot_chan'].forEach((id) => {
      const b = $(id);
      b.style.display = on ? '' : 'none'; b.textContent = '';
      if (on) { b.appendChild(face(on)); b.title = `${T('Kanal')}: ${nameOf(on)}`; }
      b.onclick = menu;
    });
    if (!on) $('kisi').style.display = 'none';
    show();
  }
  // Kanal vitrini: resmin cevresinde Cay Dukkani'ndan takilan cerceve, altinda unvan ve iki level (js/oyun-masa.js me)
  function show() {
    const G = root.ACOYUN, F = root.ACOCERCEVE, V = root.ACOVITRIN, on = C.list().find((x) => x.on), box = $('ch2_card');
    if (!G || !G.me || !F || !V || !on || !$('ch2_cer')) return;
    const me = G.me(), old = $('ch2_cer').querySelector('.oy-cer');
    Array.from(box.classList).filter((c) => /^sk-cerceve-/.test(c)).forEach((c) => box.classList.remove(c));
    box.classList.add('sk-cerceve-' + me.frame);
    if (!old || old.dataset.id !== me.frame) { if (old) old.remove(); const f = F.svg(me.frame); f.dataset.id = me.frame; $('ch2_cer').appendChild(f); }
    box.querySelector('.ch-harf').textContent = nameOf(on).replace(/^@/, '').charAt(0).toLocaleUpperCase('tr');
    $('ch2_un').textContent = ''; if (me.title) $('ch2_un').appendChild(me.title);
    $('ch2_lv').textContent = ''; me.meters.forEach((m) => $('ch2_lv').appendChild(m));
    person(G, F, on);
  }
  // Ana sayfadaki profil: cerceve, unvan, leveller, cay ve giyinik Chat Coliez hep son alinanlari gosterir
  function person(G, F, on) {
    const me = G.me(), box = $('kisi'), face = $('chan_now');
    if (box.dataset.cer) box.classList.remove(box.dataset.cer);
    box.dataset.cer = 'sk-cerceve-' + me.frame; box.classList.add(box.dataset.cer); box.style.display = '';
    const old = face.querySelector('.oy-cer');
    if (!old || old.dataset.id !== me.frame) { if (old) old.remove(); const f = F.svg(me.frame); f.dataset.id = me.frame; face.appendChild(f); }
    $('kisi_ad').textContent = nameOf(on);
    $('kisi_un').textContent = ''; if (me.title) $('kisi_un').appendChild(me.title);
    $('kisi_lv').textContent = ''; me.meters.forEach((m) => $('kisi_lv').appendChild(m));
    $('kisi_cay').textContent = ''; if (me.cup) $('kisi_cay').appendChild(me.cup); $('kisi_cay').appendChild(document.createTextNode(me.tea || ''));
    $('kisi_dukkan').onclick = () => G.shop();
  }
  // Biten isin cayi profilde bir sure gorunur
  function won(text) { const x = document.createElement('i'); x.className = 'kisi-arti'; x.textContent = text; $('kisi_dukkan').querySelectorAll('.kisi-arti').forEach((n) => n.remove()); $('kisi_dukkan').appendChild(x); setTimeout(() => x.remove(), 12000); }
  document.querySelectorAll('[data-tab=chan],[data-go=chan]').forEach((b) => b.addEventListener('click', show));
  root.addEventListener('load', show);
  root.ACCHANBAR = { won, draw, show, go, byName, free };
  draw();
  const s = C.state;
  if (s.moved) { const on = C.list().find((x) => x.on); if (on) log(`✔ ${T('Etkin kanal')}: ${nameOf(on)}`); }
  else if (s.error) log(`⚠ ${T('Kanal değiştirilemedi')}: ${s.error}`);
})(typeof window !== 'undefined' ? window : globalThis);
