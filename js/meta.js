// Coliez Studio - BASLIK VE ACIKLAMA: son timeline'dan baslik onerileri, aciklama (kanalin sablonuyla),
// zaman damgali bolumler ve etiketler. Bolum zamanlari kesim + basa eklenenlerle birebir (son timeline okunur).
// Kanalin son basliklari internetten (RSS + yt-dlp) alinir; internet yoksa en son kaydedilen liste kullanilir.
(function () {
  'use strict';
  const A = window.ACF;
  if (!A || !document.getElementById('m_go')) return;
  const { $, T, log } = A;
  const fs = require('fs');
  const os = require('os');
  const path = require('path');

  const LA = process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local');
  const CHANNEL_DIR = window.ACCHANNELS ? window.ACCHANNELS.dir() : path.join(LA, 'ColiezAutoCut', 'kanal');   // her kanalin kendi klasoru
  const TITLES = path.join(CHANNEL_DIR, 'basliklar.json');
  const SEARCHES = path.join(CHANNEL_DIR, 'aramalar.json');   // oyunun YouTube'da aranan sozleri (scripts/trends.py)
  // bagli kanalin kulpu (@ad): etiketlere ve hashtag'lere girer; kanal yoksa bos
  const ownHandle = (st) => { const ch = st.channelArg(), c = ch && st.channelInfo && st.channelInfo(); return (c && c.kulp) || (/^@/.test(ch) ? ch : ''); };
  const TPL_KEY = 'coliez_meta_tpl';
  const DEFAULT_TPL = [
    '{ACIKLAMA}', '-------------------------------------', 'BÖLÜMLER', '-------------------------------------', '{BOLUMLER}',
    '-------------------------------------', 'ETİKETLER', '-------------------------------------', '{ETIKETLER}'
  ].join('\n');

  const tplText = () => $('m_tpl').value.trim() || DEFAULT_TPL;
  try { $('m_tpl').value = localStorage.getItem(TPL_KEY) || DEFAULT_TPL; } catch (e) { $('m_tpl').value = DEFAULT_TPL; }
  const flag = (key, first) => ({ get: () => { try { const v = localStorage.getItem(key); return v === null ? first() : v === '1'; } catch (e) { return first(); } },
    set: (on) => { try { localStorage.setItem(key, on ? '1' : '0'); } catch (e) { /* yok say */ } } });
  const LINES = flag('coliez_meta_cizgi', () => true);
  const videoTpl = () => (window.ACSABLON && !LINES.get() ? window.ACSABLON.plain(tplText()) : tplText());
  // Dikey videonun metni uzun videonun ayarlarindan BAGIMSIZ: 'linkler profilde' kendi dugmesinden gelir. Ilk aciliste eski davranis korunur, sonra sablon degisse de degismez.
  const TALL_LINKS = flag('coliez_meta_dikeylink', () => /https?:\/\/|www\.|\b[\w-]+\.(?:com|gg|tv|net|me)\//i.test(tplText()));
  TALL_LINKS.set(TALL_LINKS.get());
  $('vr_prof').checked = TALL_LINKS.get(); $('vr_prof').onchange = () => TALL_LINKS.set($('vr_prof').checked);
  let easy = null;   // dugmeli kurulum (js/sablon.js)
  $('m_tpl').onchange = () => { try { localStorage.setItem(TPL_KEY, $('m_tpl').value); } catch (e) { /* yok say */ } if (easy) easy.draw(); };
  // Yapimcinin baglantisi degisirse sablondaki eskisi de yenilenir (baska kanallarin yazisinda bu adresler gecmez)
  if (window.ACLINKS && window.ACLINKS.onChange) window.ACLINKS.onChange(() => {
    const was = $('m_tpl').value, now = window.ACLINKS.renewText(was);
    if (now !== was) { $('m_tpl').value = now; $('m_tpl').onchange(); }
  });
  $('m_tplreset').onclick = () => { $('m_tpl').value = DEFAULT_TPL; $('m_tpl').onchange(); };

  // Bu bilgisayarin ekran karti, ana karti, islemcisi ve RAM'i (yalnizca yerelde okunur, hicbir yere gonderilmez)
  const PC_PS = "[Console]::OutputEncoding=[Text.Encoding]::UTF8; $ErrorActionPreference='SilentlyContinue';"
    + "$g=@(Get-CimInstance Win32_VideoController | Where-Object { $_.PNPDeviceID -like 'PCI*' } | Sort-Object AdapterRAM -Descending)[0].Name;"
    + '$b=Get-CimInstance Win32_BaseBoard; $c=@(Get-CimInstance Win32_Processor)[0].Name; $m=@(Get-CimInstance Win32_PhysicalMemory);'
    + "$t=@{20='DDR';21='DDR2';24='DDR3';26='DDR4';34='DDR5';35='LPDDR5'}[[int]$m[0].SMBIOSMemoryType]; $s=$m[0].ConfiguredClockSpeed; if(-not $s){$s=$m[0].Speed};"
    + "$r=[string][math]::Round((($m | Measure-Object Capacity -Sum).Sum)/1GB)+' GB'; if($s){$r+=' '+$s+' MHz'}; if($t){$r+=' '+$t};"
    + "@{gpu=[string]$g;board=([string]$b.Manufacturer+' '+[string]$b.Product);cpu=[string]$c;ram=$r} | ConvertTo-Json -Compress";
  const tidy = (s) => String(s || '').replace(/\((?:R|TM)\)/gi, '').replace(/Micro-Star International Co\.,? ?Ltd\.?/i, 'MSI').replace(/ASUSTeK COMPUTER INC\.?/i, 'ASUS')
    .replace(/Gigabyte Technology Co\.,? ?Ltd\.?/i, 'Gigabyte').replace(/\s+/g, ' ').trim();
  function readPc() {
    const exe = (process.env.SystemRoot || process.env.windir || 'C:\\Windows') + '\\System32\\WindowsPowerShell\\v1.0\\powershell.exe';
    return new Promise((ok, bad) => require('child_process').execFile(exe, ['-NoProfile', '-NonInteractive', '-Command', PC_PS],
      { windowsHide: true, encoding: 'utf8', timeout: 20000 }, (e, out) => {
        try {
          const d = JSON.parse(String(out || '').trim());
          ok({ gpu: tidy(d.gpu), board: tidy(d.board), cpu: tidy(d.cpu), ram: /^0 GB/.test(d.ram) ? '' : tidy(d.ram) });
        } catch (x) { bad(e || x); }
      }));
  }
  if (window.ACSABLON) easy = window.ACSABLON.mount($('m_kolay'), { T, log, readPc, base: DEFAULT_TPL, lines: LINES, get: tplText,
    kept: { get: () => { try { return localStorage.getItem('coliez_meta_kapali') || '{}'; } catch (e) { return '{}'; } }, set: (t) => { try { localStorage.setItem('coliez_meta_kapali', t); } catch (e) { /* yok say */ } } },
    set: (t) => { $('m_tpl').value = t; $('m_tpl').onchange(); },
    old: { get: () => { try { return localStorage.getItem(TPL_KEY + '_eski') || ''; } catch (e) { return ''; } }, set: (t) => { try { if (t) localStorage.setItem(TPL_KEY + '_eski', t); else localStorage.removeItem(TPL_KEY + '_eski'); } catch (e) { /* yok say */ } } } });

  function copy(text, btn) {
    const ok = A.copyText(text);
    const old = btn.textContent;
    btn.textContent = ok ? T('Kopyalandı') : T('Panoya kopyalanamadı.');
    setTimeout(() => { btn.textContent = old; }, 1200);
  }

  // Kanal basliklari: internet yoksa kayitli liste kalir, is durmaz. Donus { have, note }: note bos degilse kullaniciya gosterilir
  async function refreshTitles(st) {
    const ch = st.channelArg();
    if (!ch) return { have: false, note: '' };   // kanal bagli degil: eski kanalin basliklari ornek alinmaz
    fs.mkdirSync(CHANNEL_DIR, { recursive: true });
    let fresh = false;
    try {
      const r = await st.run(st.P.mainPy(), [st.P.script('channel_info.py'), '--channel', ch, '--ytdlp', st.P.ytdlp(), '--titles', TITLES], null, null);
      const src = (r && r.kaynak) || '', warns = (r && Array.isArray(r.uyari)) ? r.uyari : [];
      if (warns.length) log('⚠ ' + T('Kanal başlıkları') + ': ' + warns.join(' | '));
      fresh = !!src && src !== 'kayitli';
    } catch (e) { log('⚠ ' + T('Kanal başlıkları') + ': ' + e.message); }
    // bu arada baska kanal baglandi: inen liste eski kanalindir, yenisine ornek olmaz
    if (st.channelArg() !== ch) { try { fs.unlinkSync(TITLES); } catch (e) { /* yok */ } return { have: false, note: '' }; }
    const note = fresh ? '' : fs.existsSync(TITLES) ? T('Kanalın son başlıkları alınamadı, kayıtlı liste kullanılıyor.') : T('Kanalın son başlıkları alınamadı.');
    if (note) {
      log('⚠ ' + note);
      $('m_stat').className = 'jobstat err';
      $('m_stat').textContent = note;
    }
    return { have: fs.existsSync(TITLES), note };
  }
  // Elle yazilan bolum numarasi sonraki videoya gecmez (js/thumb.js ownEpisode ile ayni kural); elle yeniden yazilan sayi gecerlidir
  const EP_KEY = 'coliez_meta_epvideo';
  function ownEpisode(key) {
    const box = $('m_episode');
    let was = null;
    try { was = JSON.parse(localStorage.getItem(EP_KEY) || 'null'); } catch (e) { /* bozuk kayit */ }
    const no = window.ACSTUDIOCORE.episodeFor(was, key, +box.value || 0);
    if (no !== (+box.value || 0)) box.value = String(no);
    try { localStorage.setItem(EP_KEY, JSON.stringify({ key, no })); } catch (e) { /* yok say */ }
    return no;
  }
  $('m_episode').addEventListener('change', () => { try { localStorage.removeItem(EP_KEY); } catch (e) { /* yok say */ } });
  const checkCancel = () => { if (A.isCancelled && A.isCancelled()) throw new Error(T('İptal edildi.')); };

  // f: sourceJob'un kaynak bilgisi. o: { game, cover, name } (name: Hepsini yap'in sequence adi)
  // Ayni anda tek is: 'Hepsini yap' yazarken 'Olustur'a basilirsa hata verilmez, suren is beklenip sonucu gosterilir
  let current = null;
  function make(f, o) {
    if (!current) {
      const done = () => { current = null; };
      current = build(f, o);
      current.then(done, done);
    }
    return current;
  }
  // Uretilen metinler ayri dosyalar: dogrudan acilip YouTube'a yapistirilir
  const FILES = { titles: 'Başlıklar.txt', desc: 'Açıklama.txt', chapters: 'Bölümler.txt', tags: 'Etiketler.txt' };
  const OLD_FILES = ['Başlık ve açıklama.txt', 'dokum.json', 'sablon.txt', 'yukleme.json'];
  const saveText = (dir, kind, text) => fs.writeFileSync(path.join(dir, T(FILES[kind])), '\ufeff' + String(text).replace(/\r?\n/g, '\r\n') + '\r\n', 'utf8');
  function saveAll(dir, meta) {
    saveText(dir, 'titles', meta.basliklar.join('\n'));
    saveText(dir, 'desc', meta.aciklama);
    saveText(dir, 'chapters', meta.bolum_metni);
    saveText(dir, 'tags', [meta.hashtagler.join(' '), meta.etiket_metni].filter(Boolean).join('\n\n'));
    OLD_FILES.forEach((n) => { try { fs.unlinkSync(path.join(dir, n)); } catch (e) { /* yok */ } });
  }
  async function build(f, o) {
    const st = window.ACSTUDIO;
    if (!st) throw new Error(T('Eklentinin bir parçası yüklenmedi. Paneli kapatıp aç.'));
    st.needLlm(); // model yoksa uzun dokum okumadan once dur
    o = o || {};
    let name = o.name || '';
    if (!name) { try { name = JSON.parse(String(await A.evalJSX('getSeqFormat()'))).name || ''; } catch (e) { /* asagida hata */ } }
    // adsiz 'Video' klasorune yazip baska videonun dosyalarini ezmesin
    if (!name) throw new Error(T('Videonun adı okunamadı. Videonu Premiere\'de açıp tekrar dene.'));
    const dir = A.videoDir(name, 'Açıklama', (f.clips || []).map((c) => c.media).find(Boolean));
    const episode = ownEpisode(A.baseVideoName(name));
    // baska videonun metinleri, yenisi yazilamazsa (iptal, hata) onunkiymis gibi ekranda kalmasin
    const shown = $('m_open').dataset.dir;
    if (shown && shown !== dir) { $('m_desc').value = ''; $('m_tags').value = ''; delete $('m_open').dataset.dir; }
    const tw = await A.timelineWords(f.clips, [], true, T('Açıklama için konuşma okunuyor'));
    if (!tw.words.length) throw new Error(T('Videoda konuşma bulunamadı.'));
    checkCancel();
    const lines = A.S.buildLines(tw.words, {});
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'coliez-')); // ara dosyalar kullanicinin klasorune yazilmaz
    try { return await writeMeta({ f, o, st, name, dir, episode, lines, tw, tmp }); } finally {   // iptal ve hatada da konusma dokumu diskte kalmaz
      ['dokum.json', 'yukleme.json', 'sablon.txt'].forEach((n) => { try { fs.unlinkSync(path.join(tmp, n)); } catch (e) { /* yok */ } });
      try { fs.rmdirSync(tmp); } catch (e) { /* sonraki temizlikte silinir */ }
    }
  }
  async function writeMeta({ f, o, st, name, dir, episode, lines, tw, tmp }) {
    const tr = path.join(tmp, 'dokum.json'), out = path.join(tmp, 'yukleme.json'), tpl = path.join(tmp, 'sablon.txt');
    fs.writeFileSync(tr, JSON.stringify({ segs: lines.map((l) => ({ s: l.s, e: l.e, t: l.text })) }), 'utf8');
    fs.writeFileSync(tpl, videoTpl(), 'utf8');
    $('m_stat').className = 'jobstat';
    $('m_stat').textContent = T('Kanalın son başlıklarına bakılıyor');
    const titles = await refreshTitles(st), haveTitles = titles.have;
    checkCancel();
    const src = (f.clips || []).map((c) => c.media).find(Boolean);
    const game = o.game || (window.ACTHUMB && window.ACTHUMB.gameOf(src, name, tw.words)) || '';   // bos: oyun kesin bilinmiyor, hicbir ad yazilmaz
    const args = [st.P.script('video_meta.py'), '--transcript', tr, '--out', out, '--llama', st.P.llama(), '--model', st.P.llm(),
      '--game', game, '--channel', st.creator(), '--handle', ownHandle(st), '--template', tpl, '--searches', SEARCHES]; // kanal yoksa bos: ilk satir isimsiz
    if (haveTitles) args.push('--titles', TITLES);
    const won = window.ACSTATS && window.ACSTATS.winners && window.ACSTATS.winners();   // kanalda cok izlenen basliklar: yenileri onlarin diline yakin olsun
    if (won) { const wf = path.join(tmp, 'tutan.json'); fs.writeFileSync(wf, JSON.stringify(won), 'utf8'); args.push('--best', wf); }
    // kayit dosyasinin adi: 'Warband Native Bolum 1' gibi adlarda bolum numarasi ve seri buradan gelir
    if (src) args.push('--source', path.basename(src));
    const al = (game && window.ACLOGO && window.ACLOGO.shortNames(game)) || [];
    if (al.length) args.push('--aliases', al.join('|'));   // 'gta 5', 'warband': insanlarin arattigi kisa adlar (etiketler)
    if (episode) args.push('--episode', String(episode));
    if (o.cover) args.push('--cover', o.cover);
    $('info').textContent = T('Başlık ve açıklama yazılıyor');
    await st.run(st.P.mainPy(), args, 'm_stat', null);
    checkCancel();
    const meta = JSON.parse(fs.readFileSync(out, 'utf8'));
    saveAll(dir, meta);
    log(`✔ ${T('Başlık, açıklama, bölümler ve etiketler kaydedildi')}: ${dir}`);
    $('m_desc').value = meta.aciklama;
    $('m_tags').value = meta.etiket_metni;
    $('m_open').dataset.dir = dir;
    const ep = meta.bolum_no ? ` · ${T('bölüm')} ${meta.bolum_no.siradaki}` : '';
    if (meta.bolum_no && window.ACTHUMB) window.ACTHUMB.setEpisode(name, meta.bolum_no.siradaki);
    const warn = titles.note ? ` · ${titles.note}` : '';
    $('m_stat').className = 'jobstat ok';
    $('m_stat').textContent = `✔ ${T('Açıklama')}, ${meta.bolumler.length} ${T('bölüm')}${ep}${warn}`;
    return `${T('Açıklama')}, ${meta.bolumler.length} ${T('bölüm')}${ep}${warn}`;
  }

  // ---------- Shorts aciklamasi: bir videodan cikan butun dikey videolara ortak iki metin: YouTube Shorts ve Instagram Reels / TikTok (baglantisiz, kisa) ----------
  // list: [{olay, text}]
  const TALL = { vr_desc: 'YouTube Shorts açıklaması', vr_reels: 'Instagram Reels açıklaması' };
  const saveShorts = (dir, id, text) => fs.writeFileSync(path.join(dir, T(TALL[id]) + '.txt'), '\ufeff' + String(text).replace(/\r?\n/g, '\r\n') + '\r\n', 'utf8');
  async function shortsDesc(list, game, dir) {
    const st = window.ACSTUDIO, tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'coliez-')), inp = path.join(tmp, 'istek.json'), out = path.join(tmp, 'sonuc.json');
    $('vr_descbox').style.display = 'none'; Object.keys(TALL).forEach((id) => { $(id).value = ''; });   // yazilamazsa onceki videonun aciklamasi ekranda kalmasin
    st.needLlm();
    try {
      fs.writeFileSync(inp, JSON.stringify({ game: game || '', aliases: (game && window.ACLOGO && window.ACLOGO.shortNames(game)) || [], channel: st.creator(), handle: ownHandle(st), linkler: TALL_LINKS.get(), items: list }), 'utf8');
      await st.run(st.P.mainPy(), [st.P.script('shorts_meta.py'), '--input', inp, '--out', out, '--llama', st.P.llama(), '--model', st.P.llm()], null, null);
      checkCancel();
      const r = JSON.parse(fs.readFileSync(out, 'utf8')), text = { vr_desc: r.aciklama, vr_reels: r.reels };
      Object.keys(TALL).forEach((id) => { saveShorts(dir, id, text[id]); $(id).value = text[id]; $(id).dataset.dir = dir; });
      $('vr_descbox').style.display = '';
      log(`✔ ${T('Dikey video açıklaması kaydedildi')}: ${dir}`);
    } finally {
      [inp, out].forEach((n) => { try { fs.unlinkSync(n); } catch (e) { /* yok */ } });
      try { fs.rmdirSync(tmp); } catch (e) { /* sonraki temizlikte silinir */ }
    }
  }
  $('vr_desccopy').onclick = () => copy($('vr_desc').value, $('vr_desccopy'));
  $('vr_reelscopy').onclick = () => copy($('vr_reels').value, $('vr_reelscopy'));
  Object.keys(TALL).forEach((id) => { $(id).onchange = () => {
    const d = $(id).dataset.dir;
    if (!d || !fs.existsSync(d)) return;
    try { saveShorts(d, id, $(id).value); } catch (e) { log('⚠ ' + e.message); }
  }; });

  $('m_go').onclick = () => A.sourceJob((f) => make(f, {}), 'm_stat', null, T('Açıklama ve etiketler'));
  $('m_copy').onclick = () => copy($('m_desc').value, $('m_copy'));
  $('m_tagcopy').onclick = () => copy($('m_tags').value, $('m_tagcopy'));
  // kutuda elle yapilan duzeltme dosyaya da yazilir
  $('m_desc').onchange = () => {
    const d = $('m_open').dataset.dir;
    if (!d || !fs.existsSync(d)) return;
    try { saveText(d, 'desc', $('m_desc').value); } catch (e) { log('⚠ ' + e.message); }
  };
  $('m_open').onclick = () => {
    const d = $('m_open').dataset.dir;
    if (d && fs.existsSync(d)) require('child_process').spawn((process.env.SystemRoot || process.env.windir || 'C:\\Windows') + '\\explorer.exe', [d], { detached: true });
  };

  // Chat Coliez icin: kanalin son basliklari (10 dakikada bir yenilenir; internet yoksa kayitli liste). Donus: dosya yolu ya da ''
  let titlesAt = 0, titlesOf = '';
  async function titles() {
    const ch = window.ACSTUDIO.channelArg();
    if (!ch) return '';   // kanal bagli degil: eski kanalin listesi kullanilmaz
    if (ch !== titlesOf || Date.now() - titlesAt > 600000) { titlesOf = ch; titlesAt = Date.now(); if (!(await refreshTitles(window.ACSTUDIO)).have) return ''; }
    return fs.existsSync(TITLES) ? TITLES : '';
  }
  window.ACMETA = { make, titles, shortsDesc, ownEpisode: (name) => ownEpisode(A.baseVideoName(name)) };
})();
