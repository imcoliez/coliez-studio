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
  const YES = /^(?:(?:aga|kanka|reis|ya) )*(?:evet|olur|tamam|onaylıyorum|yap)(?: (?:evet|yap|aga|kanka|reis))*$/, NO = /^(?:(?:aga|kanka|reis|ya|yok) )*(?:hayır|yok|yapma|vazgeç|vazgeçtim|iptal(?: et)?|istemiyorum|dokunma|no|cancel)(?: (?:hayır|yok|yapma|vazgeç|iptal|et|istemiyorum|dokunma|aga|kanka|reis))*$/;
  const MAX_CHARS = 400, TINY = 12, PIECE = 60, ECHO_WORDS = 40, ECHO_SAME = 0.75;
  const tidy = (q) => String(q || '').toLocaleLowerCase('tr').replace(/[^\p{L}\p{N}' ]+/gu, ' ').replace(/\s+/g, ' ').trim();
  const wants = (q) => { const s = tidy(q); return s !== 'ara' && START.test(s); };
  const wantsEnd = (q) => END.test(tidy(q));
  const ABBR = /(?:^|[^\p{L}\p{N}])(?:vb|vs|örn|ör|bkz|dr|prof|doç|av|sn|no|yy|min|max|st|mr|mrs|etc|e\.g|i\.e)$/iu;
  // Gercek cumleler (scripts/bot.py sentence_ends ile ayni kural): "2. bölüm", "örn.", "..." ve tirnak ici bolunmez; her satir ayri okunur
  function sentences(text) {
    const out = [];
    for (const row of String(text || '').replace(/https?:\/\/\S+/g, ' ').split(/\n+/)) {
      const s = row.replace(/^\s*(?:[-*•]|\d{1,2}[.)])\s+/, '').replace(/\s+/g, ' ').trim(), re = /(?<!\d)[.!?…]+["”’)]*(?=\s)/g;
      let from = 0;
      for (let m = re.exec(s); m; m = re.exec(s)) {
        const end = m.index + m[0].length, next = s.slice(end).trim(), done = s.slice(from, end);
        if (/^(?:\.\.|…)/.test(m[0]) || (m[0][0] === '.' && ABBR.test(s.slice(0, m.index))) || /^[\p{Ll}.…]/u.test(next)) continue;
        if ((done.match(/“/g) || []).length > (done.match(/”/g) || []).length || (done.match(/"/g) || []).length % 2) continue;
        out.push(done.trim()); from = end;
      }
      if (s.slice(from).trim()) out.push(s.slice(from).trim());
    }
    return out;
  }
  // Cumleler sirayla okunur, yazilan her sey soylenir; MAX_CHARS yalnizca model durmak bilmezse devreye girer.
  // Cok kisa cumle sonrakiyle birlesir; ilk parcadan sonrakiler toplu okunur (her okuma sesi biraz degistirir: az parca, tek kisi). Metin uzadikca bastaki parcalar degismez: okunan parca bir daha okunmaz
  function group(list, last) {
    const out = [];
    let hold = '', size = 0;
    for (let t of list) {
      if (size && size + t.length > MAX_CHARS) break;
      if (t.length > MAX_CHARS) { const head = t.slice(0, MAX_CHARS), at = head.lastIndexOf(', ') > 0 ? head.lastIndexOf(', ') : head.lastIndexOf(' '); t = head.slice(0, at > 0 ? at : MAX_CHARS).replace(/[,;:]$/, '') + '.'; }
      size += t.length;
      hold = hold ? `${hold} ${t}` : t;
      if (hold.replace(/[^\p{L}]/gu, '').length >= (out.length ? PIECE : TINY)) { out.push(hold); hold = ''; }
    }
    if (hold && last) out.push(hold);
    return out;
  }
  const pieces = (text) => group(sentences(text), true);
  const clip = (text) => pieces(text).join(' ');
  // Yazilmakta olan cevabin bitmis cumleleri: devami yazilirken okunmaya baslar
  const early = (text) => group(sentences(text).slice(0, -1), false);
  // Araya girince duyulan yazidan Chat Coliez'in kendi sozunun yankisi atilir; hepsi yankiysa ''
  function fresh(said, spoken) {
    const words = String(said || '').trim().split(/\s+/).filter(Boolean), a = words.map(tidy), b = tidy(spoken).split(' ').slice(-ECHO_WORDS);
    const same = (x, y) => !!x && (x === y || (x.length > 4 && y.length > 4 && x.slice(0, 4) === y.slice(0, 4)));
    if (a.length < 4) return a.length > 1 && b.some((w, i) => a.every((x, k) => same(x, b[i + k] || ''))) ? '' : words.join(' ');
    let row = b.map(() => 0).concat(0), cut = 0, was = false;
    a.forEach((x, i) => {
      const next = [0];
      b.forEach((y, k) => { next[k + 1] = same(x, y) ? row[k] + 1 : Math.max(row[k + 1] || 0, next[k]); });
      const hit = next[b.length] > (row[b.length] || 0), run = hit && was;     // tek basina tutan "bir" yankinin surdugunu gostermez
      was = hit;
      if (run && i >= 2 && next[b.length] / (i + 1) >= ECHO_SAME) cut = i + 1;
      row = next;
    });
    return row[b.length] / a.length >= ECHO_SAME ? '' : words.slice(cut).join(' ');
  }
  const key = (t) => String(t || '').toLocaleLowerCase('tr').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const CALL_WORD = /^([^.!?,:;\n"]{2,40}) (?:aga|kanka|reis|abi|hocam|moruk|usta|kral|dostum|birader|kardeşim|hacı)(?=[.!])/u;
  // Hazir sesin dosyasi; hitap eklenmis cevap ("Selam aga! ...") hitapsiz haliyle de bulunur. list: {metin: dosya}
  function find(list, text) {
    const map = {};
    Object.keys(list || {}).forEach((t) => { map[key(t)] = list[t]; });
    return map[key(text)] || map[key(String(text || '').replace(CALL_WORD, '$1'))] || '';
  }
  // Tek sozcuklu cevabi canli okuyucu bozabiliyor ("Yok." -> "yo"): dinlenip secilmis sesi calinir
  const SHORT = ['Evet.', 'Hayır.', 'Yok.', 'Var.', 'Tamam.', 'Tamamdır.', 'Olur.', 'Olmaz.', 'Tabii.', 'Anladım.', 'Buyur.', 'Aynen.', 'Hazır.', 'Bitti.'];
  // Onceden okutulacak butun sozler (Turkce)
  function prepared() {
    const Q = root.ACQUICK || require('./botquick.js');
    const own = ABOUT_ASKS.map((q) => Q.about(q, 'tr').text);
    return [...new Set([].concat(Object.values(SAY).flat(), ...Q.SETS.map((s) => s.say.map((x) => x[0])), own, SHORT))];
  }
  const api = { SAY, wants, wantsEnd, clip, pieces, early, fresh, find, prepared };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  const doc = root.document, A = root.ACF;
  if (!doc || !A || !doc.getElementById('call') || !root.ACSTUDIO) return;

  // ---------- arama ekrani ----------
  const { $, T, log } = A, E = root.ACECHO, st = root.ACSTUDIO, fs = require('fs'), path = require('path');
  const STEP = 40, FILL_AFTER = 4500, FILL_AGAIN = 15000, FILL_REST = 90000, EAR_TAKES = 850, LOST = 3000, VOICE_MAX = 90000, THERE_AFTER = 45000, FALLS_MAX = 2, GONE_AFTER = 15000, GONE_KEEP = 120000, RENDER_EVERY = 240000, DEAF_REST = 20000, FALL_REST = 60000, BACK_SEC = 0.3, MIC_GAP = 600, SETTLE_MAX = 25000, PLACE_MAX = 5000, QUIET_SEC = '0.8', LEAD = 0.03, REFILL = 0.5;
  const RATE = 48000, FILES = ['voxcpm2-q8.gguf', 'voxcpm2-ses.gguf'];
  let call = null, ids = 0, farewell = null;   // farewell: kapanirken soylenen veda sozu; hemen yeniden aranirsa susar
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
  // Ayarlar > Sesler: telefondaki sesin yuzdesi; yanki hesabi da kisilan sese gore yapilir
  const loud = () => (root.ACVOL ? root.ACVOL.level('tel') : 1);
  const softer = (db) => { const k = loud(), d = k > 0 ? 20 * Math.log10(k) : -100; return db.map((x) => x + d); };
  function play(c, file, from) {
    if (c.ear) try { const at = Date.now(); shape(c, file).then((db) => c.spk.play(at, softer(db.slice(Math.floor((from || 0) * 1000 / E.STEP)))), () => {}); } catch (e) { /* cozulemedi: yalnizca konusma aranir */ }
    return new Promise((res) => {
      let a;
      try { a = new root.Audio(A.fileUrlOf(file)); a.volume = loud(); if (from) a.currentTime = from; } catch (e) { return res(); }
      const done = () => { if (c.audio && c.audio.a === a) c.audio = null; res(); };
      a.onended = done; a.onerror = done;
      c.audio = { a, at: () => a.currentTime || 0, stop: () => { try { a.pause(); } catch (e) { /* bitti */ } done(); } };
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
    const x = c.ctx, nodes = [], out = x.createGain ? x.createGain() : null;
    if (out) { out.gain.value = loud(); out.connect(x.destination); }
    let end = 0, off = false;
    try { if (x.state === 'suspended') await x.resume(); } catch (e) { /* calinca denenir */ }
    const me = c.audio = { stop: () => {
      if (off) return;
      off = true;
      s.parts.unshift(...nodes.filter((n) => n.to > x.currentTime - BACK_SEC).map((n) => n.raw));   // yanlis alarmsa kaldigi yerden surer
      nodes.forEach((n) => { try { n.node.stop(); } catch (e) { /* bitti */ } });
    } };
    while (!off && call === c && (!s.done || s.parts.length || x.currentTime < end)) {
      while (s.parts.length) {
        const part = s.parts.shift(), raw = Buffer.from(part, 'base64'), n = raw.length >> 1, b = x.createBuffer(1, n, RATE), ch = b.getChannelData(0), node = x.createBufferSource();
        for (let i = 0; i < n; i++) ch[i] = raw.readInt16LE(i * 2) / 32768;
        node.buffer = b; node.connect(out || x.destination);
        end = Math.max(end, x.currentTime + (nodes.length && end < x.currentTime ? REFILL : LEAD));   // ses yetismediyse bir kez biriktirilir: hece hece kopmaz
        c.spk.play(Date.now() + (end - x.currentTime) * 1000, softer(E.envelope(ch, RATE)));
        node.start(end); end += n / RATE; nodes.push({ node, raw: part, to: end }); s.played = true;
      }
      await sleep(STEP);
    }
    if (c.audio === me) c.audio = null;
  }
  // Bir sozu soyler: hazir ses varsa o, yoksa cumle cumle okutulur (sonraki, onceki calarken hazirlanir); ses yoksa yazisi ekranda kalir
  // item: {line, from} hazir soz ya da {texts, sounds, closed, at} serbest cevap; at / from: kaldigi yer
  async function speak(c, item) {
    const cut = c.cut;
    c.now = item;
    try { await utter(c, item, () => call !== c || cut !== c.cut); } finally { if (cut === c.cut) c.now = null; }
  }
  async function utter(c, item, stale) {
    const talkOn = (text) => { c.asked = 0; c.spoken = `${c.spoken} ${text}`.slice(-600); caption(''); status('Chat Coliez konuşuyor'); $('call').classList.add('talk'); };
    if (item.line) {
      const hit = lang() === 'tr' && find(list(), item.line), file = hit ? path.join(telDir(), hit) : '';
      if (file && fs.existsSync(file)) {
        if (c.audio) await c.filler;
        if (stale()) return;
        talkOn(item.line); guard(c);
        await play(c, file, item.from);
        $('call').classList.remove('talk');
        return;
      }
      Object.assign(item, { texts: [], sounds: [], closed: true });
      pieces(item.line).forEach((t) => add(c, item, t));
      item.line = '';
    }
    for (let i = item.at || 0; ; i++) {
      item.at = i;
      while (i >= item.texts.length && !item.closed && !stale()) await idle(c);
      if (stale() || i >= item.texts.length) return;
      const s = item.sounds[i];
      while (!s.parts.length && !s.done && !stale()) await idle(c);
      if (stale()) return;
      if (!s.parts.length && s.played) continue;   // susunca bu cumle zaten bitmisti
      if (!s.parts.length) {      // okunamadi: kalani yazili gosterilir
        while (!item.closed && !stale()) await idle(c);
        if (stale()) return;
        const rest = item.texts.slice(i).join(' ');
        c.asked = 0; caption(rest);
        for (let left = Math.min(4000, 600 + rest.length * 40); left > 0 && !stale(); left -= STEP) await sleep(STEP);
        return;
      }
      if (c.audio) await c.filler;   // bekleme sozu bitsin
      if (stale()) return;
      talkOn(item.texts[i]); guard(c);
      await playLive(c, s);
      $('call').classList.remove('talk');
      if (stale()) return;   // yarida susturuldu: sira bu cumlede kalir
    }
  }
  function add(c, item, text) { item.texts.push(text); item.sounds.push(read(c, text)); }
  // Cevap gercekten gecikirse bir bekleme sozu; sik tekrar bunaltiyor: 1,5 dakikada en cok bir (cok uzarsa bir daha)
  async function idle(c) {
    if (c.asked) guard(c);   // dusunurken de duyar: eklenen soz kaybolmaz
    const late = c.asked ? Date.now() - c.asked : 0;
    if (late > c.fill && !c.audio && lang() === 'tr' && (Date.now() - (c.filled || 0) > FILL_REST || late > FILL_AGAIN)) {
      const hit = find(list(), pick(c, 'wait'));
      c.fill = late + FILL_AGAIN; c.filled = Date.now();
      if (hit) { $('call').classList.add('talk'); status('Chat Coliez konuşuyor'); c.filler = play(c, path.join(telDir(), hit)).then(() => { $('call').classList.remove('talk'); if (call === c && c.asked) status('Bir saniye'); }); if (c.audio) { c.audio.filler = true; c.audio.text = hit && Object.keys(list()).find((t) => list()[t] === hit) || ''; } }
    }
    await sleep(STEP);
  }
  const line = (kind) => (lang() === 'tr' ? pick(call, kind) : T(pick(call, kind)));
  const say = (text, own) => { if (call && text) call.out.push({ line: text, own }); };   // own: kendi sordugu soz, kisinin sessizlik suresini sifirlamaz
  function stopMic(c) { if (c.hearing && root.ACBOT) root.ACBOT.hush(); }

  // Acik kalan dinleyici (scripts/dictate.py --loop): konusma modeli her sozde yeniden yuklenmez
  // Kulagin kucuk kopyasi kartta 0,85 GB tutar ve yazi modeline ayrilan yerden dusulur (EAR_TAKES): kart tasarsa bilgisayar donuyor (2026-12-28)
  function hearing(c) {
    if (c.ear || !st.P.mainPy()) return;
    const e = c.ear = { job: null }, gone = () => { if (c.ear === e) { c.ear = null; c.earGone = Date.now(); } const j = e.job; e.job = null; if (j) j.rej(new Error('')); };
    e.p = helper('dictate.py', ['--loop', '--quiet', QUIET_SEC, '--model', $('submodel').value, '--lang', $('sublang').value === 'auto' ? lang() : $('sublang').value].concat(c.small && c.ears ? [] : ['--cpu']), (ev) => {
      const j = e.job;
      if (!j) return;
      if (ev.asama === 'bekliyor') { barge(c, ev); return; }
      if (ev.asama === 'tamam') { e.job = null; j.res(ev); } else if (ev.asama === 'hata') { e.job = null; j.rej(new Error(ev.mesaj)); } else j.on(ev);
    }, gone);
  }
  // O konusurken mikrofon bekler; kisi araya girerse susar ve ayni kayit dinlemeye doner (ilk kelime kaybolmaz)
  function guard(c) {
    if (c.wait || c.muted || c.hearing || !c.ear || c.ear.job || Date.now() < c.rest) return;
    const flag = path.join(A.outDir(), 'bot', `kes_${Date.now().toString(36)}${++ids}`), w = c.wait = { flag, hit: false, watch: c.watch || (c.watch = E.watcher()) };
    try { fs.mkdirSync(path.dirname(flag), { recursive: true }); c.ear.p.stdin.write('BEKLE ' + flag + '\n'); } catch (e) { c.wait = null; return; }
    c.ear.job = { res: () => { drop(w); if (c.wait === w) c.wait = null; }, rej: () => { drop(w); if (c.wait === w) c.wait = null; }, on: () => {} };
  }
  const drop = (w) => { try { fs.unlinkSync(w.flag); } catch (e) { /* yok */ } };
  function barge(c, ev) {
    const w = c.wait;
    if (!w || w.hit || w.off || !w.watch(ev.db, c.spk.level(Date.now()), ev.konusma)) return;
    if (!c.audio && !c.out.length && !c.now && !c.asked) return;
    w.hit = true; c.barged = true;
    hold(c);
  }
  // Ses duyuldu ama kisi mi belli degil: susar, hicbir sey atilmaz. Yazi cikinca karar verilir (release)
  function hold(c) {
    const item = c.now;
    if (item && item.line && c.audio && c.audio.at) item.from = Math.max(0, c.audio.at() - BACK_SEC);
    c.held = { item, think: !!c.asked && (!c.audio || !!c.audio.filler), echo: (c.audio && c.audio.text) || '' }; c.now = null;
    if (c.askCut === c.cut) c.askCut++;
    c.cut++;
    if (c.audio) c.audio.stop();
    $('call').classList.remove('talk'); caption('');
  }
  // real: kisi gercekten konustu, eski cevap birakilir; degilse kaldigi yerden surer
  function release(c, real) {
    const h = c.held;
    c.held = null;
    if (!h) return;
    if (real) discard(c, h.item); else if (h.item) c.out.unshift(h.item);
  }
  function discard(c, item) {
    c.gone = item && item.texts && item.closed ? { texts: item.texts.slice(item.at || 0), t: Date.now() } : null;   // "devam et" derse kalani okunur
    c.cut++;
    if (root.ACBOT.running() && root.ACBOT.halt && (c.live || c.asked || c.askCut === c.cut - 1)) { c.skip = true; root.ACBOT.halt(); c.skip = false; }      // yazilmakta olan cevap da birakilir, yeni soz beklemesin
    if (c.live) c.live.closed = true;
    c.out = c.out.filter((x) => x.keep); c.asked = 0;                // biten isin sonucu yine soylenir
    c.pending = ''; c.live = null; c.now = null; c.askCut = null;
    if (c.audio) c.audio.stop();
    if (c.voice && c.voice.waits.size) { closeVoice(c); warm(c); }   // atilan cumle okunmaya devam edip sonrakini bekletmesin
    $('call').classList.remove('talk');
    caption('');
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
    if (call === c && !c.ear && Date.now() - c.earGone < MIC_GAP) await sleep(MIC_GAP);     // dinleyici acilir acilmaz oluyorsa art arda baslatilmaz
    if (call !== c || (c.muted && !c.barged)) return;
    c.hearing = true;
    let got = null;
    try { got = await root.ACBOT.listen(true, () => { if (call === c && c.hearing && !c.drop) status('Konuş'); }, st.P.mainPy() ? (flag, on) => ear(c, flag, on) : null); } catch (e) { log('⚠ Chat Coliez: ' + e.message); }
    c.hearing = false;
    if (call !== c) return;
    const drop = c.drop, cutIn = c.barged;
    c.drop = false; c.barged = false;
    let more = '';
    const before = c.pending;   // henuz sorulamamis soz: yenisi onu ezmez
    if (cutIn) {
      const h = c.held || {};
      if (got && got.said) got.said = fresh(got.said, h.think ? h.echo : c.spoken);   // dusunurken yalnizca bekleme sozunun yankisi olabilir
      const real = !!(got && got.said) && !drop;
      if (real) c.falls = 0; else if (!drop && ++c.falls >= FALLS_MAX) { c.falls = 0; c.rest = Date.now() + FALL_REST; }      // ust uste bosuna sustuysa (gurultulu yer) bir sure kendisi kesmez
      // Dusunurken eklenen soz: is komutuysa, cevap hazirsa ya da ilk soz daha sorulmadiysa eskisi durur; yoksa ikisi birlikte yeniden sorulur
      const X = root.ACBOTACTS, stays = real && h.think && !X.hush(got.said) && (before || !root.ACBOT.running() || X.parse(got.said));
      if (real && h.think && !stays && c.query && tidy(c.query) !== tidy(got.said)) more = c.query;
      release(c, real && !stays);
      if (!real && c.asked) status('Bir saniye');
      if (!real && !(got && got.error && !got.silent)) return;
      if (real && root.ACBOTACTS && root.ACBOTACTS.hush(got.said)) { c.heard = Date.now(); c.there = 0; return; }      // "dur", "sus": yalnizca konusma durur, is degil
    }
    if (!cutIn) c.spoken = '';   // sessizce dinlendi: eski sozunun yankisi artik gelemez, kisi ayni sozu kullanabilir
    if (drop) return;
    if (!got) return void await sleep(MIC_GAP);
    if (got.said) {
      c.heard = Date.now(); c.there = 0;
      if (wantsEnd(got.said)) return hang(true);
      // geri donusu olmayan is sorulduysa: "hayir" sesle vazgecirir; "evet" yanlis duyulabilir, yalnizca dugme onaylar
      if (c.ask && NO.test(tidy(got.said))) { const no = c.ask; c.ask = null; $('call_ask').textContent = ''; return no(); }
      if (c.ask && YES.test(tidy(got.said))) return say(T('Bunu sesle onaylamıyorum, ekrandaki "Evet, yap" düğmesine bas.'));
      const g = c.gone;
      c.gone = null;
      if (g && g.texts.length && Date.now() - g.t < GONE_KEEP && /^(?:(?:tamam|hadi|aga|sen) )*(?:devam(?: et| edebilirsin)?|anlat|kaldığın yerden(?: devam et)?|go on|continue)$/.test(tidy(got.said))) { const item = { texts: [], sounds: [], closed: true }; g.texts.forEach((t) => add(c, item, t)); c.out.push(item); if (before) { c.pending = before; c.asked = Date.now(); } return; }
      c.asked = Date.now(); c.fill = FILL_AFTER;
      status('Bir saniye');
      c.pending = (before || more) && !root.ACBOTACTS.hush(got.said) ? `${before || more}\n${got.said}` : got.said;
    } else if (got.spoke && !got.silent) { if (Date.now() - c.deaf > DEAF_REST) { c.deaf = Date.now(); say(line('deaf'), true); } }
    else if (got.error && !got.silent) { c.muted = true; paintMute(c); caption(got.error); }
  }

  async function loop(c) {
    await sleep(0);
    while (call === c) {
      if (c.barged) { await turn(c); continue; }
      if (c.out.length) { const item = c.out.shift(), own = item.own; await speak(c, item); if (!own) c.heard = Date.now(); continue; }
      if (c.pending && root.ACBOT.running() && root.ACBOTACTS.hush(c.pending)) { c.pending = ''; c.asked = 0; c.out = []; c.skip = true; root.ACBOT.halt(); c.skip = false; c.heard = Date.now(); continue; }   // yazili sorunun cevabi surerken "dur" denirse o cevap da susar
      if (c.pending && (c.settled || Date.now() - c.start > SETTLE_MAX) && (!root.ACBOT.running() || root.ACBOTACTS.instant(root.ACBOTACTS.parse(c.pending)))) {   // yazili bir soru cevaplaniyorsa soylenen bekler, kaybolmaz
        const q = c.pending; c.pending = ''; if (!root.ACBOT.running()) c.query = q; c.askCut = c.cut; root.ACBOT.ask(q); }
      if (c.asked) {
        if (!c.pending && !root.ACBOT.running() && Date.now() - c.asked > LOST) c.asked = 0;   // cevap gelmeyecek (hata ya da oyun acildi)
        else { await idle(c); continue; }
      }
      if (c.askCut === c.cut && root.ACBOT.running()) { await idle(c); continue; }   // araya baska soz girdi, asil cevap hala yaziliyor
      if (root.ACOYUN && root.ACOYUN.isOpen()) { c.heard = Date.now(); c.there = 0; }   // oyun oynarken susmak gitmek degildir
      const quiet = Date.now() - c.heard, busy = A.isBusy();
      if (c.muted) { status('Sessizde'); c.heard = Date.now(); await sleep(STEP); continue; }
      if (busy && quiet > RENDER_EVERY && Date.now() - c.render > RENDER_EVERY) { c.render = Date.now(); say(line('render'), true); continue; }
      if (!busy && c.there && Date.now() - c.there > GONE_AFTER) return hang(true);
      if (!busy && !c.there && quiet > THERE_AFTER) { say(line('there'), true); c.there = Date.now(); continue; }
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
    if (c && c.held) return c.held.think ? undefined : release(c, true);   // laf kesme suphesiyle zaten susmustu: dokununca kaldigi yerden surmez
    if (c && c.audio && c.audio.filler) return c.audio.stop();   // bekleme sozune dokunmak soruyu iptal etmez
    if (!c || (!c.audio && !c.out.length && !c.now)) return;
    const wait = c.pending;   // sirasini bekleyen soz dokununca kaybolmaz, okunan susar
    if (wait) c.asked = 0;
    discard(c, c.now);
    if (wait) { c.pending = wait; c.asked = Date.now(); }
  }
  function confirm(yes, no) {
    const c = call, box = $('call_ask');
    if (!c) return;
    box.textContent = '';
    for (const [text, fn, cls] of [['Evet, yap', yes, ''], ['Vazgeç', no, 'sec']]) {
      const b = doc.createElement('button');
      b.className = cls; b.textContent = T(text);
      b.onclick = (e) => { if (e) e.stopPropagation(); box.textContent = ''; c.ask = null; fn(); };
      box.appendChild(b);
    }
    c.ask = no;
    say(T('Bunun geri dönüşü yok, yapayım mı?'));
    c.asked = 0;
  }
  // bot.js'in sohbete ekledigi her cevap buradan gecer. own: sorulan sorunun cevabi; otekiler (biten isin sonucu) okunmakta olani bozmaz, arkasindan soylenir
  function heard(m, own) {
    if (!call || call.skip || !m || m.role !== 'assistant' || !m.content) return;
    const c = call, text = root.ACBOTCORE.plain(m.content), item = own ? c.live : null;
    if (own) { c.live = null; c.askCut = null; }
    if (!item) { say(text); if (!own && m.acts && c.out.length) c.out[c.out.length - 1].keep = true; return; }
    // cevap bastan yazildiysa okunmamis eski parcalar atilir
    const all = pieces(text), begun = (item.at || 0) + (item.sounds[item.at || 0] && item.sounds[item.at || 0].played ? 1 : 0);
    let same = 0;
    while (same < item.texts.length && item.texts[same] === all[same]) same++;
    const keep = Math.max(same, Math.min(begun, item.texts.length)), told = item.texts.slice(0, keep).map(key);
    item.texts.length = keep; item.sounds.length = keep;
    all.slice(same).filter((t) => !told.includes(key(t))).forEach((t) => add(c, item, t));
    item.closed = true;
  }
  // Cevap gelemedi (hata): arama beklemede kalmaz
  function lost() {
    const c = call;
    if (!c || c.skip) return;
    if (c.live) c.live.closed = true;
    c.live = null; c.askCut = null; c.asked = 0;
    say(T(SAY.job[3]));
  }
  // Cevap yazilirken: biten cumle hemen okunmaya baslar
  function partial(text) {
    const c = call;
    if (!c || c.askCut !== c.cut || lang() !== 'tr' || !canRead()) return;
    const ready = early(root.ACBOTCORE.plain(text));
    if (!ready.length) return;
    if (!c.live) c.out.push(c.live = { at: 0, texts: [], sounds: [], closed: false });
    ready.slice(c.live.texts.length).forEach((t) => add(c, c.live, t));
  }
  function working(text) { if (!call) return; call.asked = 0; call.askCut = null; say(text); }   // uzun is basladi: beklemeden dinlemeye doner

  function figure() {
    const M = root.ACMASCOT, box = $('call_fig');
    if (!M || box.firstChild) return;
    const s = M.make(128), g = doc.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.innerHTML = M.phone || '';   // mascotplay.js'teki sabit telefon cizimi
    s.appendChild(g);
    box.appendChild(s);
    if (root.ACKEDI) box.appendChild(root.ACKEDI.make(72));
  }
  function open() {
    if (call) return;
    if (farewell) { farewell.stop(); farewell = null; }
    root.ACBOT.hush();
    const c = call = { out: [], last: {}, asked: 0, fill: FILL_AFTER, spk: E.speaker(), falls: 0, rest: 0, deaf: 0, render: Date.now(), spoken: '', muted: false, cut: 0, there: 0, start: Date.now(), heard: Date.now() };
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
    if (hit) { play(c, path.join(telDir(), hit)); farewell = c.audio; }
  }

  $('bot_call').onclick = open;
  $('call_end').onclick = (e) => { if (e) e.stopPropagation(); hang(true); };
  $('call_mute').onclick = (e) => { if (e) e.stopPropagation(); mute(); };
  $('call').onclick = (e) => { if (!e.target.closest || !e.target.closest('button')) interrupt(); };
  root.addEventListener('keydown', (e) => {
    if (!call || $('bot').style.display === 'none' || (root.ACOYUN && root.ACOYUN.isOpen())) return;   // oyun acikken tuslar oyunundur
    if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); hang(true); } else if (e.key === ' ' && !(e.target && e.target.closest && e.target.closest('button'))) { e.preventDefault(); e.stopPropagation(); interrupt(); }
  }, true);
  root.addEventListener('beforeunload', () => hang());
  root.ACCALL = Object.assign(api, { open, hang, heard, lost, partial, working, confirm, interrupt, mute, on: () => !!call, loading: () => !!call && !call.settled });
})(typeof window !== 'undefined' ? window : globalThis);
