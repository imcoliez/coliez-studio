// Coliez Studio - her acilista ve edit sonrasinda temizlik: eklentinin KENDI gecici dosyalari ve eski surumlerden kalanlar silinir (yalnizca asagidaki adlar).
// Timeline'a konan dosyalara (abone paneli, eski surumun ses dosyalari) ve kullanicinin
// dosyalarina dokunulmaz. Genel disk temizligi degildir.
(function () {
  'use strict';
  const HOUR = 3600 * 1000;
  // [ad kalibi, en az bu kadar eski olmali]: sure, o sirada calisan baska bir is ya da kurulum bozulmasin diye
  const TEMP_RULES = [
    [/^coliez-(r-|l-|s-)?[A-Za-z0-9]{6}$/, 6 * HOUR],
    [/^coliez_(dinle|onizleme|sonuc)_\d+\.wav$/, 6 * HOUR],
    [/^cs_oyunsesi_[A-Za-z0-9_]+$/, 6 * HOUR],
    [/^cs_ornek_[A-Za-z0-9_]+\.wav$/, 6 * HOUR],
    [/^coliez_llm_\d+\.yer$/, 24 * HOUR],
    [/^ColiezStudioSetup-([0-9a-f]{32}|\d+)$/, 24 * HOUR]
  ];

  const tempMatch = (name, ageMs) => TEMP_RULES.some((r) => r[0].test(name) && ageMs >= r[1]);

  function sizeOf(fs, path, p) {
    const st = fs.lstatSync(p);
    if (st.isSymbolicLink()) return 0;
    if (!st.isDirectory()) return st.size;
    return fs.readdirSync(p).reduce((n, f) => n + sizeOf(fs, path, path.join(p, f)), 0);
  }

  // Baglanti (symlink/junction) izlenmez: yalnizca gercek dosya ve klasorler silinir. Donus: acilan bayt
  function remove(fs, path, p) {
    try {
      const st = fs.lstatSync(p);
      if (st.isSymbolicLink()) return 0;
      const size = sizeOf(fs, path, p);
      if (!st.isDirectory()) fs.unlinkSync(p);
      else if (fs.rmSync) fs.rmSync(p, { recursive: true, force: true });
      else fs.rmdirSync(p, { recursive: true });
      return fs.existsSync(p) ? 0 : size;
    } catch (e) { return 0; } // kullanimda ya da kilitli: sonraki temizlikte silinir
  }

  const list = (fs, d) => { try { return fs.readdirSync(d); } catch (e) { return []; } };

  function cleanTemp(fs, path, tmp, now) {
    return list(fs, tmp).reduce((n, f) => {
      const p = path.join(tmp, f);
      let age = 0;
      try { age = now - fs.lstatSync(p).mtimeMs; } catch (e) { return n; }
      return tempMatch(f, age) ? n + remove(fs, path, p) : n;
    }, 0);
  }

  // Eski surumun kaldirilan ses ogrenme isinin calisma klasoru (indirilen sesler, ara kayitlar) ve anlatim ara satirlari.
  // Timeline'da kullanilmis olabilecek dosyalar (birlesik ses, panel) durur.
  function cleanVoice(fs, path, voice) {
    const root = path.join(voice, 'giris');
    return ['calisma', 'kanal_ara', 'hikaye'].reduce((n, d) => n + remove(fs, path, path.join(voice, d)), 0)
      + list(fs, root).filter((d) => /^\d{8}_\d{6}$/.test(d)).reduce((n, d) => (fs.existsSync(path.join(root, d, 'seslendirme.wav')) ? n + remove(fs, path, path.join(root, d, 'satir')) : n), 0);
  }

  // Shorts'a gomulen paneller MP4'un icindedir; hazir duran kopyalari bir hafta sonra silinir (timeline'dakiler bir ust klasorde)
  const PANEL_AGE = 7 * 24 * HOUR;
  function cleanPanels(fs, path, dir, now, name) {
    return list(fs, dir).filter((f) => (name || /^abone_paneli_[0-9a-f]{12}\.mov/).test(f)).reduce((n, f) => {
      const p = path.join(dir, f);
      let age = 0;
      try { age = now - fs.lstatSync(p).mtimeMs; } catch (e) { return n; }
      return age >= PANEL_AGE ? n + remove(fs, path, p) : n;
    }, 0);
  }

  // Belgeler/Coliez Studio icindeki ara dosyalar: [alt klasor, ad kalibi, en az yas]. Altyazi .mov dosyalari timeline'da kullanilir, DOKUNULMAZ
  const DAY = 24 * HOUR, WORK_RULES = [
    ['bot', /^resim_[0-9a-z]+\.jpg$/, 60 * DAY],                       // sohbete atilan gorseller
    ['bot', /^(soru|dur|ses)_[0-9a-z]+(\.json)?$/, HOUR],              // yarida kalan sohbet sorulari
    ['', /^sequence_\d+_\d+\.xml$/, 7 * DAY],                           // Premiere iceri aldiktan sonra kullanmaz
    ['', /^altyazi_vurgulu_[\w-]+\.ass$/, 7 * DAY],                      // .mov'un taslagi
    ['', /^rapor_[\w-]+\.csv$/, 60 * DAY],
    ['cache', /^[0-9a-z_-]+\.(acf|trj)$/i, 60 * DAY],                    // ses analizi ve dokum: gerekirse yeniden uretilir
    ['kapak_yazi', /^dilek_[0-9a-z]+(_sonuc)?\.json$/, DAY],             // yarida kalan kapak istekleri
  ];
  // only: yalnizca bu alt klasor, yasa bakmadan (sohbet silinince soru dosyalari hemen gider)
  function cleanWork(fs, path, dir, now, only) {
    return WORK_RULES.filter((r) => !only || r[0] === only).reduce((sum, [sub, name, min]) => list(fs, path.join(dir, sub)).filter((f) => name.test(f)).reduce((n, f) => {
      const p = path.join(dir, sub, f);
      let st = null;
      try { st = fs.lstatSync(p); } catch (e) { return n; }
      return st.isFile() && (only || now - st.mtimeMs >= min) ? n + remove(fs, path, p) : n;
    }, sum), 0);
  }

  // Metni sese cevirmenin ara cumleleri; kaydedilen ses kullanicinin klasorundedir
  const cleanSpeech = (fs, path, dir, now) => list(fs, dir).filter((f) => /^s[0-9a-z]+$/.test(f)).reduce((n, f) => {
    const p = path.join(dir, f);
    try { return now - fs.lstatSync(p).mtimeMs >= DAY ? n + remove(fs, path, p) : n; } catch (e) { return n; }
  }, 0);

  // Eski surumlerde olup artik kullanilmayan program dosyalari: guncelleme yenileri ustune yazar, bunlar geride kalir.
  // Yeni surumde bir program dosyasi silinirse adi buraya eklenir (tests/cleanup.test.js eksigi soyler)
  const GONE = [
    'google-giris.json', 'js/fullstory.js', 'js/google.js', 'js/hesap.js', 'js/intro.js', 'js/loudness.js', 'js/music.js', 'js/paket.js',
    'js/sonekran.js', 'js/sonmuzik.js', 'js/voicegate.js', 'music/youtube-parca-listesi.txt', 'scripts/ai/locks/cpu.txt', 'scripts/ai/locks/cuda.txt',
    'scripts/ai/locks/cuda126.txt', 'scripts/ai/locks/rocm-gfx1010.txt', 'scripts/ai/locks/rocm-gfx1012.txt', 'scripts/ai/locks/rocm-gfx1030.txt',
    'scripts/ai/locks/rocm-gfx1031.txt', 'scripts/ai/locks/rocm-gfx1032.txt', 'scripts/ai/locks/rocm-gfx1034.txt', 'scripts/ai/locks/rocm-gfx1100.txt',
    'scripts/ai/locks/rocm-gfx1101.txt', 'scripts/ai/locks/rocm-gfx1102.txt', 'scripts/ai/locks/rocm-gfx1103.txt', 'scripts/ai/locks/rocm-gfx1150.txt',
    'scripts/ai/locks/rocm-gfx1151.txt', 'scripts/ai/locks/rocm-gfx1200.txt', 'scripts/ai/locks/rocm-gfx1201.txt', 'scripts/ai/requirements.txt',
    'scripts/ai/voxcpm-train/test_voxcpm_lora_infer.py', 'scripts/ai/voxcpm-train/train_data_example.jsonl',
    'scripts/ai/voxcpm-train/train_voxcpm_finetune.py', 'scripts/ai/voxcpm-train/voxcpm_finetune_lora.yaml', 'scripts/ai/wheels.json',
    'scripts/ai/wheels/voxcpm-2.0.3.post33-py3-none-any.whl', 'scripts/setup-music.ps1', 'scripts/story_full.py', 'scripts/story_plan.py',
    'scripts/story_text.py', 'scripts/sub_overlay.py', 'scripts/voice_audio.py', 'scripts/voice_dataset.py', 'scripts/voice_engine.py',
    'scripts/voice_learn.py', 'scripts/voice_say.py', 'scripts/voice_select.py', 'scripts/voice_text.py', 'scripts/voice_train.py',
    'scripts/voice_words.py'
  ];
  // Gelistirme klasorunde (.git) dokunulmaz. Kullanicinin ekledigi dosya listede olmadigi icin kalir; klasor ancak bossa gider
  function cleanProgram(fs, path, ext) {
    if (!ext || fs.existsSync(path.join(ext, '.git')) || !fs.existsSync(path.join(ext, 'CSXS', 'manifest.xml'))) return 0;
    const real = (f) => f.split('/').every((x, i, all) => { try { return !fs.lstatSync(path.join(ext, ...all.slice(0, i + 1))).isSymbolicLink(); } catch (e) { return false; } });
    return GONE.reduce((n, f) => {
      if (!real(f)) return n;
      const freed = remove(fs, path, path.join(ext, f));
      for (let d = path.posix.dirname(f); d !== '.'; d = path.posix.dirname(d)) { try { fs.rmdirSync(path.join(ext, d)); } catch (e) { break; } }
      return n + freed;
    }, 0);
  }

  // Kaldirilan ozelliklerin buyuk parcalari (ses klonlama ortami ve modelleri: ~10 GB). scripts/setup-ai.ps1 Remove-OldParts ile ayni liste.
  // Etkin yol dosyalarindan (*.txt) biri icini gosteriyorsa durur
  const OLD_PARTS = ['ai-env', 'rocm-env', 'cuda-env', 'tts-env', 'node', 'voxcpm-train', 'cache/uv', 'models/kizagan-tts-v1.0', 'models/ecapa', 'models/sep', 'voice_python.txt', 'node.txt', 'gpu_failed.txt'];
  const OWN_NOTES = ['voice_python.txt', 'node.txt', 'gpu_failed.txt'];
  async function cleanParts(fs, path, rt) {
    const used = list(fs, rt).filter((f) => /\.txt$/.test(f) && !OWN_NOTES.includes(f)).map((f) => { try { return fs.readFileSync(path.join(rt, f), 'utf8').trim().toLowerCase(); } catch (e) { return ''; } });
    let n = 0;
    for (const d of OLD_PARTS) {
      const p = path.join(rt, d), low = path.normalize(p).toLowerCase() + path.sep;
      try { if (fs.lstatSync(p).isSymbolicLink() || fs.lstatSync(path.dirname(p)).isSymbolicLink()) continue; } catch (e) { continue; }
      if (used.some((u) => path.normalize(u).startsWith(low))) continue;
      // binlerce dosya olabilir: panel donmasin diye arkada silinir
      await new Promise((ok) => (fs.rm ? fs.rm(p, { recursive: true, force: true }, ok) : fs.lstatSync(p).isDirectory() ? fs.rmdir(p, { recursive: true }, ok) : fs.unlink(p, ok)));
      if (!fs.existsSync(p)) n++;
    }
    return n;
  }

  const END_VIDEO = /^son_ekran_[0-9a-f]{12}\.mov$/;   // 2.1.2'nin kaldirilan son ekrani: projeden toolCleanEndScreen cikarir, dosyasi bir hafta sonra gider
  function cleanAll(fs, path, o) {
    return (o.speech ? cleanSpeech(fs, path, o.speech, o.now) : 0) + (o.work ? cleanWork(fs, path, o.work, o.now) : 0) + cleanTemp(fs, path, o.tmp, o.now) + cleanVoice(fs, path, o.voice) + (o.panels ? cleanPanels(fs, path, o.panels, o.now) + cleanPanels(fs, path, path.dirname(o.panels), o.now, END_VIDEO) : 0) + cleanProgram(fs, path, o.ext);
  }

  if (typeof module !== 'undefined' && module.exports && typeof window === 'undefined') {
    module.exports = { GONE, OLD_PARTS, cleanProgram, cleanParts, cleanSpeech, cleanWork, tempMatch, cleanTemp, cleanVoice, cleanPanels, cleanAll };
    return;
  }

  const A = window.ACF;
  if (!A || typeof require !== 'function') return;
  const fs = require('fs'), os = require('os'), path = require('path');
  function run() {
    const la = process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local');
    try {
      const freed = cleanAll(fs, path, { tmp: os.tmpdir(), speech: path.join(la, 'ColiezAutoCut', 'runtime', 'tts', 'work'), voice: path.join(la, 'ColiezAutoCut', 'voice'), panels: path.join(la, 'ColiezAutoCut', 'panel', 'shorts'), work: A.outDir(), ext: A.extDir(), now: Date.now() });
      const mb = Math.round(freed / 1048576);
      if (mb >= 1) A.log(`✔ ${A.T('Geçici dosyalar silindi')}: ${mb} MB`);
      return freed;
    } catch (e) { A.log('ℹ ' + A.T('Geçici dosyalar silinemedi') + ': ' + e.message); return 0; }
  }
  window.ACCLEAN = { run, chats: () => cleanWork(fs, path, A.outDir(), Date.now(), 'bot') };   // chats: silinen sohbetin diskteki soru dosyalari
  const studioBusy = () => !!(window.ACSTUDIO && window.ACSTUDIO.isRunning && window.ACSTUDIO.isRunning());
  // Acilista kendiliginden: yarim kalan islerin artiklari ve eski surumlerden kalanlar gider. Is suruyorsa bitmesi beklenir
  const FIRST_MS = 20000, AGAIN_MS = 60000;
  function atStart() {
    if (A.isBusy() || studioBusy()) { setTimeout(atStart, AGAIN_MS); return; }
    run();
    if (window.ACGIZLI) window.ACGIZLI.sweep(A.outRoot());
    const la = process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local');
    cleanParts(fs, path, path.join(la, 'ColiezAutoCut', 'runtime')).then((n) => { if (n) A.log('✔ ' + A.T('Eski sürümlerden kalan gereksiz parçalar silindi')); }, () => { /* sonraki acilista */ });
  }
  setTimeout(atStart, FIRST_MS);
})();
