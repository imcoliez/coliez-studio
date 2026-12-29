// Chat Coliez ile sesli arama. Dongu: dinle (bot.js listen) -> sor (bot.js ask) -> cevabi soyle -> yeniden dinle. O konusurken mikrofon yalnizca laf kesmeyi bekler (js/callecho.js).
// Sik sozler paketteki hazir seslerden (sounds/tel, tools/telefon_sesleri.py), serbest cevaplar scripts/call_voice.py'den calinir.
(function (root) {
  'use strict';
  const SAY = {
    open: ['Efendim aga, buyur.', 'Efendim, buyur.', 'Alo, buyur aga.', 'Alo, seni dinliyorum.'],
    bye: ['Hadi görüşürüz, kolay gelsin.', 'Tamam, kapatıyorum. Seslenirsin.'],
    deaf: ['Duyamadım, bi daha söyler misin?', 'Sesin gelmedi, tekrar söyle bakayım.'],
    there: ['Orada mısın?', 'Alo, orada mısın?'],
    wait: ['Dur bi saniye, çayımı koyayım.', 'Dur, ona bir bakayım.', 'Bi saniye, düşüneyim şunu.', 'Güzel soru, dur bakalım.', 'Dur, not alıyorum.', 'Bi dakika, kulaklığı düzelteyim.',
      'Şimdi bak, şöyle anlatayım.', 'Dur, kafamda toparlayayım.', 'Az bekle, geliyorum.', 'Bi yudum alayım, söylüyorum.', 'Dur dur, aklımda bir şey var.', 'Tamam, bi saniye ver bana.'],
    render: ['Render da bende, sohbet de bende, her işi birden yaparım.', 'Çubuk ilerliyor, ben de çayımı tazeliyorum.', 'Bu çubuk yine nazlanıyor, bekliyoruz.', 'İş sürüyor, sen anlat, ben dinlerim.'],
    // bot.js'in is cevaplari (Turkce asillari)
    job: ['Hemen yapıyorum.', 'Tamamdır, hallettim.', 'Bir kısmı oldu, kalanına bak.', 'Bu sefer olmadı, sebebi aşağıda.', 'Tamam, durdurdum.', 'Tamam, dokunmadım.', 'Bunun geri dönüşü yok, yapayım mı?',
      'Bunu panelde bulamadım. Biraz daha açık yazar mısın?', 'Durduruldu.', 'Yazı modeli kurulu değil. Kurulumu çalıştır.'],
  };
  const ABOUT_ASKS = ['kimsin', 'seni kim yaptı', 'seni neden yaptı'];
  const START = /^(?:(?:hadi|aga|kanka|reis|chat coliez|coliez)\s+)*(?:seni (?:arayayım|arıyorum|arayabilir miyim)|seni arasam(?: mı)?|(?:bi )?telefonla (?:konuşalım|görüşelim)|(?:beni )?(?:bi )?ara(?: beni)?|sesli (?:konuşalım|arama yap|ara)|call me|let'?s talk|can i call you)(?:\s+(?:aga|kanka|reis|ya|mı))*$/;
  const END = /^(?:(?:hadi|tamam|neyse|aga|kanka)\s+)*(?:(?:telefonu|aramayı) kapat(?:abilirsin|ıyorum)?|kapatıyorum|görüşürüz|bay bay|hoşça ?kal|bye|hang up)(?:\s+(?:aga|kanka|reis))?$/;
  const MAX_SENTENCES = 2, MAX_CHARS = 160, TINY = 12;
  const tidy = (q) => String(q || '').toLocaleLowerCase('tr').replace(/[^\p{L}\p{N}' ]+/gu, ' ').replace(/\s+/g, ' ').trim();
  const wants = (q) => { const s = tidy(q); return s !== 'ara' && START.test(s); };
  const wantsEnd = (q) => END.test(tidy(q));
  // Uzun cevabin yalnizca basi okunur, tamami sohbette yazili kalir
  function clip(text) {
    const s = String(text || '').replace(/https?:\/\/\S+/g, ' ').replace(/\s+/g, ' ').trim(), parts = s.split(/(?<=[.!?…])\s+/);
    let out = '';
    for (const p of parts.slice(0, MAX_SENTENCES)) { if (out && (out + ' ' + p).length > MAX_CHARS) break; out += (out ? ' ' : '') + p; }
    if (out.length <= MAX_CHARS) return out;
    const head = out.slice(0, MAX_CHARS), at = Math.max(head.lastIndexOf(', '), 0) || head.lastIndexOf(' ');
    return head.slice(0, at > 0 ? at : MAX_CHARS).replace(/[,;:]$/, '') + '.';
  }
  // Okunacak parcalar: cumle cumle (ilki hazir olur olmaz calar); cok kisa ilk cumle ikinciyle birlikte okunur
  function pieces(text) {
    const s = clip(text), p = s.split(/(?<=[.!?…])\s+/).filter(Boolean);
    return p.length < 2 || p[0].replace(/[^\p{L}]/gu, '').length < TINY ? (s ? [s] : []) : [p[0], p.slice(1).join(' ')];
  }
  // Yazilmakta olan cevabin bitmis cumleleri: devami yazilirken okunmaya baslar
  function early(text) {
    const s = String(text || ''), full = s.split(/(?<=[.!?…])\s+/).slice(0, -1);
    return full.length === 1 && full[0].replace(/[^\p{L}]/gu, '').length < TINY ? [] : pieces(full.join(' '));
  }
  const key = (t) => String(t || '').toLocaleLowerCase('tr').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const CALL_WORD = /^([^.!?,:;\n"]{2,40}) (?:aga|kanka|reis|abi|hocam|moruk|usta|kral|dostum|birader|kardeşim|hacı)(?=[.!])/u;
  // Hazir sesin dosyasi; hitap eklenmis cevap ("Selam aga! ...") hitapsiz haliyle de bulunur. list: {metin: dosya}
  function find(list, text) {
    const map = {};
    Object.keys(list || {}).forEach((t) => { map[key(t)] = list[t]; });
    return map[key(text)] || map[key(String(text || '').replace(CALL_WORD, '$1'))] || '';
  }
  // Onceden okutulacak butun sozler (Turkce)
  function prepared() {
    const Q = root.ACQUICK || require('./botquick.js');
    const own = ABOUT_ASKS.map((q) => Q.about(q, 'tr').text);
    return [...new Set([].concat(Object.values(SAY).flat(), ...Q.SETS.map((s) => s.say.map((x) => x[0])), own))];
  }
  const api = { SAY, wants, wantsEnd, clip, pieces, early, find, prepared };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  const doc = root.document, A = root.ACF;
  if (!doc || !A || !doc.getElementById('call') || !root.ACSTUDIO) return;

  // ---------- arama ekrani ----------
  const { $, T, log } = A, E = root.ACECHO, st = root.ACSTUDIO, fs = require('fs'), path = require('path');
  const STEP = 40, FILL_AFTER = 4500, FILL_AGAIN = 15000, FILL_REST = 90000, EAR_TAKES = 850, LOST = 3000, VOICE_MAX = 90000, THERE_AFTER = 45000, FALLS_MAX = 2, GONE_AFTER = 15000, RENDER_EVERY = 30000, MIC_GAP = 600, SETTLE_MAX = 25000, PLACE_MAX = 5000, QUIET_SEC = '0.8', LEAD = 0.03;
  const RATE = 48000, FILES = ['voxcpm2-q8.gguf', 'voxcpm2-ses.gguf'];
  let call = null, ids = 0;
  const lang = () => (root.ACI18N ? root.ACI18N.lang : 'tr');
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const telDir = () => path.join(A.extDir(), 'sounds', 'tel');
  const list = () => { try { return JSON.parse(fs.readFileSync(path.join(telDir(), 'liste.json'), 'utf8')); } catch (e) { return {}; } };
  const pick = (c, kind) => {   // ayni soz art arda calinmaz
    const all = SAY[kind].filter((x) => x !== c.last[kind]);
    c.last[kind] = all[Math.floor(Math.random() * all.length)];
    return c.last[kind];
  };
  const status = (t) => { $('call_state').textContent = T(t); };
  const caption = (t) => { $('call_text').textContent = t || ''; };

  // Calinan sesin siddeti bilinir ki mikrofona donen yankisi kisi sanilmasin
  const shapes = new Map();
  function shape(c, file) {
    if (!shapes.has(file)) {
      if (!c.ctx) c.ctx = new root.AudioContext();
      const b = fs.readFileSync(file);
      shapes.set(file, c.ctx.decodeAudioData(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)).then((x) => E.envelope(x.getChannelData(0), x.sampleRate)));
      shapes.get(file).catch(() => shapes.delete(file));
    }
    return shapes.get(file);
  }
  function play(c, file) {
    if (c.ear) try { const from = Date.now(); shape(c, file).then((db) => c.spk.play(from, db), () => {}); } catch (e) { /* cozulemedi: yalnizca konusma aranir */ }
    return new Promise((res) => {
      let a;
      try { a = new root.Audio(A.fileUrlOf(file)); } catch (e) { return res(); }
      const done = () => { if (c.audio && c.audio.a === a) c.audio = null; res(); };
      a.onended = done; a.onerror = done;
      c.audio = { a, stop: () => { try { a.pause(); } catch (e) { /* bitti */ } done(); } };
      const p = a.play();
      if (p && p.catch) p.catch(done);
    });
  }
  const canRead = () => { const dir = st.P.tts && st.P.tts(); return !!(st.P.mainPy() && st.P.llama() && dir && FILES.every((f) => fs.existsSync(path.join(dir, f)))); };
  // Satir satir olay okuyan yardimci surec
  function helper(script, args, onEvent, onGone) {
    const p = require('child_process').spawn(st.P.mainPy(), ['-I', '-X', 'utf8', st.P.script(script)].concat(args),
      { windowsHide: true, env: st.pyEnv ? st.pyEnv() : Object.assign({}, process.env, { PYTHONIOENCODING: 'utf-8', COLIEZ_PANEL_PID: String(process.pid) }) });
    let buf = '';
    p.stdout.setEncoding('utf8');
    p.stdout.on('data', (d) => {
      const lines = (buf + d).split('\n');
      buf = lines.pop();
      for (const line of lines) {
        if (line.indexOf('PROGRESS ') !== 0) continue;
        let ev;
        try { ev = JSON.parse(line.slice(9)); } catch (e) { continue; }
        onEvent(ev);
      }
    });
    p.stderr.on('data', () => {});
    p.stdin.on('error', onGone); p.on('error', onGone); p.on('close', onGone);
    if (root.ACPOWER) root.ACPOWER.track(p);
    return p;
  }
  function closeProc(p) {
    try { p.stdin.end(); } catch (e) { /* kapandi */ }
    try { p.kill(); } catch (e) { /* kapandi */ }
  }
  function closeVoice(c) {
    const v = c.voice;
    c.voice = null;
    settle(c); place(c);
    if (!v) return;
    v.waits.forEach((s) => { s.done = true; clearTimeout(s.timer); });
    closeProc(v.p);
  }
  // Yazilmakta olan cevap varsa bitmesi beklenir, sonra yazi modeli karti bosaltir
  async function makeRoom(c) {
    while (call === c && root.ACBOT.running()) await sleep(STEP);
    if (call === c && !c.settled) st.room();
  }
  function place(c) { c.placed = true; }     // kartin nasil paylasilacagi belli
  function settle(c) {                       // ses modeli yerlesti (ya da gelmeyecek): yazi modeli acilabilir
    if (c.settled) return;
    c.settled = true;
    if (call === c) root.ACBOT.warm();
  }
  // Okuma sureci (scripts/call_voice.py): arama acilirken baslar, kapaninca kapanir
  function voice(c) {
    if (c.voice) return c.voice;
    const busy = A.isBusy() || st.isRunning(), v = { waits: new Map(), cpu: busy };   // is surerken ekran karti isindir
    c.voice = v;
    v.p = helper('call_voice.py', ['--root', st.P.tts(), '--llama', st.P.llama()].concat(busy ? ['--cpu'] : [], c.small ? ['--beside'] : []), (ev) => {
      if (c.voice !== v) return;
      const s = v.waits.get(ev.id);
      if (ev.asama === 'tel_yer' && c.small) { if (!c.settled) { c.ears = !!ev.kulak; hearing(c); st.phone(ev.dolu || 0); settle(c); place(c); } }
      else if (ev.asama === 'tel_yer') { c.tight = !!ev.dar; if (ev.dar) makeRoom(c); else settle(c); place(c); }
      else if (ev.asama === 'tel_hazir') settle(c);
      else if (s && ev.asama === 'tel_parca') s.parts.push(ev.ses);
      else if (s) { s.done = true; clearTimeout(s.timer); v.waits.delete(ev.id); }
      if (ev.asama === 'tel_yok') settle(c);
    }, () => { if (c.voice === v) closeVoice(c); });
    return v;
  }
  // Bos metin: ses modeli simdiden yuklenip isinir, ilk cevap beklemesin
  async function warm(c) {
    if (!c.settled && await (st.phone ? st.phone() : false)) c.small = true;   // arama surerken (laf kesilince) yazi modeli kapanmaz: cevap yarida kalirdi
    // kucuk model kuruluysa buyuk model karti birakir
    if (call !== c) return;
    if (lang() !== 'tr' || !canRead()) { if (c.small) { c.ears = true; hearing(c); st.phone('+' + EAR_TAKES); } settle(c); place(c); return; }
    try { voice(c).p.stdin.write(JSON.stringify({ id: 'isin', metin: '' }) + '\n'); } catch (e) { log('⚠ Chat Coliez: ' + e.message); closeVoice(c); }
  }
  // Serbest cevabi okutur: {parts: gelen ses parcalari, done}. Hic parca gelmeden biterse cevap yaziyla surer
  function read(c, text) {
    const s = { parts: [], done: false };
    if (lang() !== 'tr' || !canRead()) return Object.assign(s, { done: true });
    try {
      const v = voice(c), id = 'c' + Date.now().toString(36) + (++ids);
      v.waits.set(id, s);
      s.timer = setTimeout(() => { s.done = true; v.waits.delete(id); }, VOICE_MAX);
      v.p.stdin.write(JSON.stringify({ id, metin: text }) + '\n');
    } catch (e) {
      log('⚠ Chat Coliez: ' + e.message);
      s.done = true;
    }
    return s;
  }
  // Gelen parcalari uretildikce, arada bosluk birakmadan calar
  async function playLive(c, s) {
    if (!c.ctx) c.ctx = new root.AudioContext();
    const x = c.ctx, nodes = [];
    let end = 0, off = false;
    try { if (x.state === 'suspended') await x.resume(); } catch (e) { /* calinca denenir */ }
    const me = c.audio = { stop: () => { off = true; nodes.forEach((n) => { try { n.stop(); } catch (e) { /* bitti */ } }); } };
    while (!off && call === c && (!s.done || s.parts.length || x.currentTime < end)) {
      while (s.parts.length) {
        const raw = Buffer.from(s.parts.shift(), 'base64'), n = raw.length >> 1, b = x.createBuffer(1, n, RATE), ch = b.getChannelData(0), node = x.createBufferSource();
        for (let i = 0; i < n; i++) ch[i] = raw.readInt16LE(i * 2) / 32768;
        node.buffer = b; node.connect(x.destination);
        end = Math.max(end, x.currentTime + LEAD);
        c.spk.play(Date.now() + (end - x.currentTime) * 1000, E.envelope(ch, RATE));
        node.start(end); end += n / RATE; nodes.push(node);
      }
      await sleep(STEP);
    }
    if (c.audio === me) c.audio = null;
  }
  // Bir sozu soyler: hazir ses varsa o, yoksa cumle cumle okutulur (sonraki, onceki calarken hazirlanir); ses yoksa yazisi ekranda kalir
  async function speak(c, item) {
    const cut = c.cut, stale = () => call !== c || cut !== c.cut, talkOn = () => { c.asked = 0; caption(''); status('Chat Coliez konuşuyor'); $('call').classList.add('talk'); };
    if (typeof item === 'string') {
      const hit = lang() === 'tr' && find(list(), item), file = hit ? path.join(telDir(), hit) : '';
      if (file && fs.existsSync(file)) {
        if (c.audio) await c.filler;
        if (stale()) return;
        talkOn(); guard(c);
        await play(c, file, true);
        $('call').classList.remove('talk');
        return;
      }
      item = { texts: [], sounds: [], closed: true };
      pieces(arguments[1]).forEach((t) => add(c, item, t));
    }
    for (let i = 0; ; i++) {
      while (i >= item.texts.length && !item.closed && !stale()) await idle(c);
      if (stale() || i >= item.texts.length) return;
      const s = item.sounds[i];
      while (!s.parts.length && !s.done && !stale()) await idle(c);
      if (stale()) return;
      if (!s.parts.length) {      // okunamadi: kalani yazili gosterilir
        while (!item.closed && !stale()) await idle(c);
        if (stale()) return;
        const rest = item.texts.slice(i).join(' ');
        c.asked = 0; caption(rest);
        return void await sleep(Math.min(4000, 600 + rest.length * 40));
      }
      if (c.audio) await c.filler;   // bekleme sozu bitsin
      if (stale()) return;
      talkOn(); guard(c);
      await playLive(c, s);
      $('call').classList.remove('talk');
    }
  }
  function add(c, item, text) { item.texts.push(text); item.sounds.push(read(c, text)); }
  // Cevap gercekten gecikirse bir bekleme sozu; sik tekrar bunaltiyor: 1,5 dakikada en cok bir (cok uzarsa bir daha)
  async function idle(c) {
    const late = c.asked ? Date.now() - c.asked : 0;
    if (late > c.fill && !c.audio && lang() === 'tr' && (Date.now() - (c.filled || 0) > FILL_REST || late > FILL_AGAIN)) {
      const hit = find(list(), pick(c, 'wait'));
      c.fill = late + FILL_AGAIN; c.filled = Date.now();
      if (hit) { $('call').classList.add('talk'); status('Chat Coliez konuşuyor'); c.filler = play(c, path.join(telDir(), hit), true).then(() => { $('call').classList.remove('talk'); if (call === c && c.asked) status('Bir saniye'); }); }
    }
    await sleep(STEP);
  }
  const line = (kind) => (lang() === 'tr' ? pick(call, kind) : T(pick(call, kind)));
  const say = (text) => { if (call && text) call.out.push(text); };
  function stopMic(c) { if (c.hearing && root.ACBOT) root.ACBOT.hush(); }

  // Acik kalan dinleyici (scripts/dictate.py --loop): konusma modeli her sozde yeniden yuklenmez
  // Kulagin kucuk kopyasi kartta 0,85 GB tutar ve yazi modeline ayrilan yerden dusulur (EAR_TAKES): kart tasarsa bilgisayar donuyor (2026-12-28)
  function hearing(c) {
    if (c.ear || !st.P.mainPy()) return;
    const e = c.ear = { job: null }, gone = () => { if (c.ear === e) c.ear = null; const j = e.job; e.job = null; if (j) j.rej(new Error('')); };
    e.p = helper('dictate.py', ['--loop', '--quiet', QUIET_SEC, '--model', $('submodel').value, '--lang', $('sublang').value].concat(c.small && c.ears ? [] : ['--cpu']), (ev) => {
      const j = e.job;
      if (!j) return;
      if (ev.asama === 'bekliyor') { barge(c, ev); return; }
      if (ev.asama === 'tamam') { e.job = null; j.res(ev); } else if (ev.asama === 'hata') { e.job = null; j.rej(new Error(ev.mesaj)); } else j.on(ev);
    }, gone);
  }
  // O konusurken mikrofon bekler; kisi araya girerse susar ve ayni kayit dinlemeye doner (ilk kelime kaybolmaz)
  function guard(c) {
    if (c.wait || c.muted || c.hearing || !c.ear || c.ear.job || c.falls >= FALLS_MAX) return;
    const flag = path.join(A.outDir(), 'bot', `kes_${Date.now().toString(36)}${++ids}`), w = c.wait = { flag, hit: false, watch: c.watch || (c.watch = E.watcher()) };
    try { fs.mkdirSync(path.dirname(flag), { recursive: true }); c.ear.p.stdin.write('BEKLE ' + flag + '\n'); } catch (e) { c.wait = null; return; }
    c.ear.job = { res: () => { drop(w); if (c.wait === w) c.wait = null; }, rej: () => { drop(w); if (c.wait === w) c.wait = null; }, on: () => {} };
  }
  const drop = (w) => { try { fs.unlinkSync(w.flag); } catch (e) { /* yok */ } };
  function barge(c, ev) {
    const w = c.wait;
    if (!w || w.hit || w.off || !w.watch(ev.db, c.spk.level(Date.now()), ev.konusma)) return;
    if (!c.audio && !c.out.length) return;
    w.hit = true; c.barged = true;
    interrupt();
  }
  function unguard(c) {      // konusma kesilmeden bitti
    const w = c.wait;
    if (!w || w.hit || w.off) return;
    w.off = true;
    try { fs.writeFileSync(w.flag, ''); } catch (e) { /* surec kapaninca biter */ }
  }
  function ear(c, flag, on) {
    const w = c.wait;
    if (w && w.hit && c.ear && c.ear.job) return new Promise((res, rej) => {      // ayni kayit surer; durdurma dosyasi artik bu dinlemenin
      c.wait = null; c.ear.job = { res: (x) => { drop(w); res(x); }, rej: (x) => { drop(w); rej(x); }, on };
      try { fs.writeFileSync(w.flag, flag); } catch (e) { c.ear.job = null; closeProc(c.ear.p); c.ear = null; rej(e); }
    });
    return new Promise((res, rej) => {
      hearing(c);
      c.ear.job = { res, rej, on };
      c.ear.p.stdin.write(flag + '\n');
    });
  }

  async function turn(c) {
    unguard(c);
    while (call === c && c.wait && !c.wait.hit) await sleep(10);
    if (call !== c) return;
    c.hearing = true;
    let got = null;
    try { got = await root.ACBOT.listen(true, () => { if (call === c && c.hearing && !c.drop) status('Konuş'); }, st.P.mainPy() ? (flag, on) => ear(c, flag, on) : null); } catch (e) { log('⚠ Chat Coliez: ' + e.message); }
    c.hearing = false;
    if (c.barged) { c.barged = false; c.falls = got && got.said ? 0 : c.falls + 1; }      // ust uste bosuna sustuysa (gurultulu yer) bu aramada bir daha kendisi kesmez
    if (call !== c) return;
    const drop = c.drop;
    c.drop = false;
    if (drop) return;
    if (!got) return void await sleep(MIC_GAP);
    if (got.said) {
      c.heard = Date.now(); c.there = 0;
      if (wantsEnd(got.said)) return hang(true);
      c.asked = Date.now(); c.fill = FILL_AFTER;
      status('Bir saniye');
      c.pending = got.said;
    } else if (got.spoke) say(line('deaf'));
    else if (got.error && !got.silent) { c.muted = true; paintMute(c); caption(got.error); }
  }

  async function loop(c) {
    await sleep(0);
    while (call === c) {
      if (c.out.length) { await speak(c, c.out.shift()); c.heard = Date.now(); continue; }
      if (c.pending && (c.settled || Date.now() - c.start > SETTLE_MAX)) { const q = c.pending; c.pending = ''; c.askCut = c.cut; root.ACBOT.ask(q); }
      if (c.asked) {
        if (!c.pending && !root.ACBOT.running() && Date.now() - c.asked > LOST) c.asked = 0;   // cevap gelmeyecek (hata ya da oyun acildi)
        else { await idle(c); continue; }
      }
      const quiet = Date.now() - c.heard, busy = A.isBusy();
      if (c.muted) { status('Sessizde'); c.heard = Date.now(); await sleep(STEP); continue; }
      if (busy && quiet > RENDER_EVERY) { say(line('render')); continue; }
      if (!busy && c.there && Date.now() - c.there > GONE_AFTER) return hang(true);
      if (!busy && !c.there && quiet > THERE_AFTER) { say(line('there')); c.there = Date.now(); continue; }
      if (!c.placed && Date.now() - c.start < PLACE_MAX) { await sleep(STEP); continue; }
      await turn(c);
    }
  }

  function paintMute(c) {
    $('call_mute').classList.toggle('on', c.muted);
    $('call_mute').title = T(c.muted ? 'Sesi aç' : 'Sessize al');
  }
  function mute() {
    const c = call;
    if (!c) return;
    c.muted = !c.muted; c.heard = Date.now(); c.there = 0;
    if (c.muted) { unguard(c); c.drop = c.hearing; stopMic(c); status('Sessizde'); }
    else caption('');
    paintMute(c);
  }
  // Dokununca ya da bosluk tusuyla susar ve dinler
  function interrupt() {
    const c = call;
    if (!c || (!c.audio && !c.out.length)) return;
    c.cut++;
    if (root.ACBOT.running() && root.ACBOT.halt) { c.skip = true; root.ACBOT.halt(); c.skip = false; }      // yazilmakta olan cevap da birakilir, yeni soz beklemesin
    c.out = []; c.asked = 0; c.pending = ''; c.live = null;
    if (c.audio) c.audio.stop();
    if (c.voice && c.voice.waits.size) { closeVoice(c); warm(c); }   // atilan cumle okunmaya devam edip sonrakini bekletmesin
    $('call').classList.remove('talk');
    caption('');
  }
  function confirm(yes, no) {
    const c = call, box = $('call_ask');
    if (!c) return;
    box.textContent = '';
    for (const [text, fn, cls] of [['Evet, yap', yes, ''], ['Vazgeç', no, 'sec']]) {
      const b = doc.createElement('button');
      b.className = cls; b.textContent = T(text);
      b.onclick = (e) => { if (e) e.stopPropagation(); box.textContent = ''; fn(); };
      box.appendChild(b);
    }
    say(T('Bunun geri dönüşü yok, yapayım mı?'));
    c.asked = 0;
  }
  // bot.js'in sohbete ekledigi her cevap buradan gecer
  function heard(m) {
    if (!call || call.skip || !m || m.role !== 'assistant' || !m.content) return;
    const c = call, text = root.ACBOTCORE.plain(m.content), item = c.live;
    c.live = null;
    if (!item) return say(text);
    pieces(text).slice(item.texts.length).forEach((t) => add(c, item, t));
    item.closed = true;
  }
  // Cevap yazilirken: biten cumle hemen okunmaya baslar
  function partial(text) {
    const c = call;
    if (!c || c.askCut !== c.cut || lang() !== 'tr' || !canRead()) return;
    const ready = early(root.ACBOTCORE.plain(text));
    if (!ready.length) return;
    if (!c.live) c.out.push(c.live = { texts: [], sounds: [], closed: false });
    ready.slice(c.live.texts.length).forEach((t) => add(c, c.live, t));
  }
  function working(text) { if (!call) return; call.asked = 0; say(text); }   // uzun is basladi: beklemeden dinlemeye doner

  function figure() {
    const M = root.ACMASCOT, box = $('call_fig');
    if (!M || box.firstChild) return;
    const s = M.make(128), g = doc.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.innerHTML = M.phone || '';   // mascotplay.js'teki sabit telefon cizimi
    s.appendChild(g);
    box.appendChild(s);
  }
  function open() {
    if (call) return;
    root.ACBOT.hush();
    const c = call = { out: [], last: {}, asked: 0, fill: FILL_AFTER, spk: E.speaker(), falls: 0, muted: false, cut: 0, there: 0, start: Date.now(), heard: Date.now() };
    figure(); paintMute(c); caption(''); $('call_ask').textContent = ''; $('call_time').textContent = '00:00';
    root.ACBOT.show(true);
    status('Aranıyor');
    $('call').style.display = 'flex';
    $('call_end').focus();
    c.clock = setInterval(() => {
      const s = Math.floor((Date.now() - c.start) / 1000);
      $('call_time').textContent = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
      if (A.isBusy() && c.voice && !c.voice.cpu && !c.voice.waits.size) closeVoice(c);   // is basladi: kart birakilir, sonraki cevap islemcide
    }, 500);
    warm(c);
    say(line('open'));
    loop(c).catch((e) => { log('⚠ Chat Coliez: ' + e.message); hang(); });
  }
  function hang(bye) {
    const c = call;
    if (!c) return;
    call = null;
    if (c.live) c.live.closed = true;
    clearInterval(c.clock);
    c.drop = true; stopMic(c);
    if (c.audio) c.audio.stop();
    closeVoice(c); unguard(c);
    if (c.ear) { closeProc(c.ear.p); c.ear = null; }
    if (c.ctx) try { c.ctx.close(); } catch (e) { /* kapandi */ }
    if (c.small) st.phoneOff(); else if (c.tight) st.cool();     // yazi modeli sonraki soruda yine butun kartla acilir
    $('call').style.display = 'none'; $('call').classList.remove('talk');
    const hit = bye && lang() === 'tr' && find(list(), pick(c, 'bye'));
    if (hit) play(c, path.join(telDir(), hit), true);
  }

  $('bot_call').onclick = open;
  $('call_end').onclick = (e) => { if (e) e.stopPropagation(); hang(true); };
  $('call_mute').onclick = (e) => { if (e) e.stopPropagation(); mute(); };
  $('call').onclick = (e) => { if (!e.target.closest || !e.target.closest('button')) interrupt(); };
  root.addEventListener('keydown', (e) => {
    if (!call || (root.ACOYUN && root.ACOYUN.isOpen())) return;   // oyun acikken tuslar oyunundur
    if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); hang(true); } else if (e.key === ' ' && !(e.target && e.target.closest && e.target.closest('button'))) { e.preventDefault(); e.stopPropagation(); interrupt(); }
  }, true);
  root.addEventListener('beforeunload', () => hang());
  root.ACCALL = Object.assign(api, { open, hang, heard, partial, working, confirm, interrupt, mute, on: () => !!call, loading: () => !!call && !call.settled });
})(typeof window !== 'undefined' ? window : globalThis);
