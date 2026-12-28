// Chat Coliez: selam, tesekkur ve "seni kim yapti" gibi sorulara yapay zekayi beklemeden, hemen verilen cevaplar.
(function (root) {
  'use strict';
  const SETS = [
    { tr: /^(?:(?:selam(?:lar)?|merhaba(?:lar)?|slm|mrb|sa|selamün ?aleyküm|hey|alo|aga|kanka|reis|naber|nbr|ne ?haber|n'?aber|nasılsın|napıyo(?:n|sun|rsun)|ne yapıyorsun|iyi misin|keyifler nasıl|nasıl gidiyor)\s*)+$/, en: /^(?:(?:hi|hello|hey|yo|sup|what'?s up|how are you|how is it going|dude|bro|there)\s*)+$/,
      say: [
        ['Selam! Sinirim tepemde: bir çubuk yüzde doksan dokuzda durdu, bana bakıyor. Sende ne var ne yok?', 'Hey! I am boiling: a bar stopped at ninety-nine percent and it is staring at me. How about you?'],
        ['Selam! Bugün üç klip yerinden kaydı, üçüne de bağırdım, şimdi iyiyim. Sen nasılsın?', 'Hey! Three clips moved today, I yelled at all three, now I am fine. How are you?'],
        ['Oo, geldin sonunda! Çayım soğudu ama ben hâlâ sıcağım. Ne yapıyoruz bugün?', 'Oh, finally! My tea got cold but I am still hot. What are we doing today?'],
        ['Selam! Keyfim yerinde, yalnız biri yine kaydetmeden kapatmış projeyi, ona kızıyorum. Sen değilsin, değil mi?', 'Hey! I am good, but someone closed a project without saving again and I am mad. It was not you, right?'],
        ['Buradayım! Kulaklık takılı, çay hazır, sinirler gergin. Anlat bakalım, ne haber?', 'I am here! Headphones on, tea ready, nerves tense. Tell me, what is up?'],
      ] },
    { tr: /^(?:günaydın|iyi sabahlar)(?: (?:aga|kanka|reis|coliez))?$/, en: /^good morning$/,
      say: [['Günaydın! Çayı koymadan bana iş verme, sabah sabah parlarım. Nasıl uyudun?', 'Good morning! No work before tea, I snap easily in the morning. Did you sleep well?'], ['Günaydın! Gece rüyamda render bitti, uyandım, bitmemiş. Hadi başlayalım!', 'Good morning! I dreamed the render was done, then I woke up. It was not. Let us start!']] },
    { tr: /^iyi (?:geceler|uykular)(?: (?:aga|kanka|reis|coliez))?$/, en: /^good night$/,
      say: [['İyi geceler! Projeyi kaydettin, değil mi? Kaydetmediysen dön, Ctrl+S, sonra uyu!', 'Good night! You saved the project, right? If not, go back, Ctrl+S, then sleep!'], ['İyi geceler! Ben burada klipleri beklerim, kıpırdayana kızarım.', 'Good night! I will guard the clips and yell at any that move.']] },
    { tr: /^(?:(?:çok )?(?:teşekkür(?:ler| ederim)?|sağ ?ol(?:asın)?|eyvallah|eline sağlık|adamsın)(?: (?:aga|kanka|reis|coliez|çok))?\s*)+$/, en: /^(?:thanks?|thank you|thanks a lot|cheers)(?: (?:a lot|so much|man|bro))?$/,
      say: [['Ne demek! Ben söylenirim ama işi de yaparım.', 'Any time! I complain, but I get it done.'], ['Rica ederim! Bir çay borcun olsun, unutmam.', 'You are welcome! You owe me a tea, and I do not forget.'], ['Eyvallah! Şimdi git projeyi kaydet, sinirlendirme beni.', 'Cheers! Now go save the project before I get angry.']] },
  ];
  // Kucuk model fikra anlatamiyor: hazir, kisa ve temiz sakalar
  SETS.push({ tr: /^(?:(?:canım (?:çok )?sıkıldı|çok sıkıldım|sıkıldım|bana|bi|bir|biraz|hadi|haydi|aga|kanka|şöyle)\s+)*(?:komik (?:bi |bir )?(?:şey|şeyler|laf)(?: (?:söyle|anlat|de))?|güldür (?:beni)?|beni güldür|(?:fıkra|espri|şaka)(?: (?:yap|anlat|patlat|söyle))?)(?: (?:aga|kanka|bana|hadi|ya))*$/, en: /^(?:tell me (?:a joke|something funny)|make me laugh|joke)$/,
    say: [
      ['Kurgucu doktora gitmiş: "Doktor bey, her şeyi iki kere görüyorum." Doktor: "Ctrl+Z\u0027ye bastın mı?"', 'An editor sees a doctor: "I see everything twice." The doctor says: "Did you try Ctrl+Z?"'],
      ['Müşteri "Küçük bir değişiklik var" demiş. Kurgucu o günden beri kayıp.', 'The client said "just one small change". The editor has been missing ever since.'],
      ['Bilgisayara "Hadi dinlen biraz" dedim. Güncellemeye başladı. İki saattir dinleniyor, ben sinir krizindeyim!', 'I told the computer to rest a little. It started an update. It has been resting for two hours and I am losing it!'],
      ['Dosyanın adı "son". Yanındaki "son2". Onun yanındaki "gerçekten son". Bu bir proje değil, bir aile dramı.', 'The file is called "final". Next to it "final2". Next to that "really final". That is not a project, it is a family drama.'],
      ['Render yüzde doksan dokuzda. Ben yetmiş yaşında olacağım, o hâlâ doksan dokuzda olacak.', 'The render is at ninety-nine percent. I will turn seventy and it will still be at ninety-nine.'],
      ['Klibe "Sessiz ol, seni kesiyorum" dedim. Zaten sessizdi, o yüzden kestim.', 'I told a clip "be quiet or I will cut you". It was already quiet. That is why I cut it.'],
      ['Oyunda ölünce lag, öldürünce yetenek. Bilim bunu hâlâ açıklayamıyor.', 'When you die it is lag, when you win it is skill. Science still cannot explain it.'],
      ['Mikrofonu açmadan bir saat anlatmış adam. Tarihin en uzun sessiz filmi, ödül bekliyoruz.', 'Someone talked for an hour with the microphone off. The longest silent film ever, we are waiting for the award.'],
      ['Beş dakika oynayıp yatacağım demişti. O beş dakika şu an ilkokula gidiyor.', 'He said five more minutes and then bed. Those five minutes are in primary school now.'],
      ['Klavyeye çay döküldü. Şimdi C tuşuna basınca "çay" yazıyor, gayet memnunum.', 'Tea spilled on the keyboard. Now the T key types "tea" and I am quite happy with it.'],
    ] });
  SETS.push({ tr: /^(?:(?:aga|kanka|reis|hadi|haydi|gel|bana|bi|bir|sana)\s+)*(?:çay (?:iç(?:er|ek|elim|iyor)\S*(?: m[iuı]s[iuı]n| mi)?|var mı|koy(?:dum|ayım mı|alım mı)?|molası)|sigara (?:iç(?:er|iyor)\S*(?: m[iuı]s[iuı]n)?|var mı|molası)|sigara yak(?:alım mı|sana)?)(?: (?:aga|kanka|reis))?$/, en: /^(?:want (?:some )?tea|tea break|do you smoke|smoke break)$/,
    say: [
      ['Sorulur mu? Ben çayla çalışıyorum, elektrik bahane! Demli olsun.', 'Do you even ask? I run on tea, electricity is an excuse! Make it strong.'],
      ['Bardak zaten elimde, sigara ağzımda. Sen kendine koy, bana dokunma!', 'Glass in my hand, smoke in my mouth. Pour one for yourself and leave mine alone!'],
      ['Bugün on dört bardak içtim, on beşincisi geliyor. Sigarayı sen içme, ben çizgiyim, bana bir şey olmaz!', 'Fourteen glasses today, the fifteenth is coming. Do not smoke though, I am a drawing, nothing happens to me!'],
    ] });
  let last = '';
  // Donus: cevap ya da '' (yapay zeka cevaplar). rnd: 0..1
  function reply(q, lang, rnd) {
    const s = String(q || '').toLocaleLowerCase('tr').replace(/[?!.,;:)(…]+/g, ' ').replace(/\s+/g, ' ').trim(), e = String(q || '').toLowerCase().replace(/[?!.,]+/g, ' ').replace(/\s+/g, ' ').trim();
    for (const set of SETS) {
      const en = set.en.test(e) && (lang === 'en' || !set.tr.test(s));
      if (!en && !set.tr.test(s)) continue;
      const all = set.say.map((x) => x[en ? 1 : 0]), list = all.filter((x) => x !== last);
      last = list[Math.min(list.length - 1, Math.floor((rnd === undefined ? Math.random() : rnd) * list.length))];
      return last;
    }
    return '';
  }
  const ALL_KEYS = ['bynogame', 'youtube', 'discord', 'instagram'];
  // ---------- kimlik: "seni kim yapti", "discord", "kanalin ne" ----------
  // Yalnizca mesajin TAMAMI bir kimlik sorusuysa cevaplanir. "kanalim", "videolarim" kisinin KENDI kanalidir: burada cevaplanmaz.
  const FILL = /(?<= )(?:aga|kanka|reis|abi|peki|ya|yaa|bana|lan|bi|bir|acaba|lutfen|hey|selam|merhaba|tamam|so|and|ok|please|pls)(?= )/g;
  const norm = (q) => (' ' + String(q || '').toLocaleLowerCase('tr').replace(/['’]/g, '').replace(/[çğıöşüâî]/g, (c) => 'cgiosuai'['çğıöşüâî'.indexOf(c)]).replace(/[^a-z0-9]+/g, ' ') + ' ').replace(/ /g, '  ').replace(FILL, '').replace(/ +/g, ' ').trim();
  const C = '[ck]oli?y?e[zs]', OWNER = `(?:senin|sizin|onun|your|his|yapimcin(?:in)?|yapimcisinin|${C}(?:in|s)?|the (?:creator|developer)s?)`;
  const MINE = /\b(?:kanalim\w*|videolarim\w*|videom\w*|abonem\w*|benim|my)\b/;
  const re = (s) => new RegExp(`^(?:${s})$`);
  const SELF = re('(?:sen )?(?:kimsin|kimsn|kmsin|nesin)(?: sen)?|(?:senin )?(?:adin|ismin) ne(?:dir)?|kendini tanit(?:ir misin)?|kendinden bahset|chat ' + C + ' (?:kim|kimdir|ne|nedir)|who (?:are|r) (?:you|u)|what are you|what ?is your name|whats your name|introduce yourself');
  const APP = `(?:seni|sizi|bu (?:programi|uygulamayi|eklentiyi|paneli|botu)|${C} ?studio ?(?:yu|u)?)`;
  const DID = '(?:yap(?:ti|mis)|yaz(?:di|mis)|gelistir(?:di|mis)|kodla(?:di|mis)|tasarla(?:di|mis)|uret(?:ti|mis)|olustur(?:du|mus)|programla(?:di|mis))';
  const MAKER = re(`${APP} kim ${DID}|kim ${DID} ${APP}|(?:(?:senin|bu (?:programin|uygulamanin|eklentinin|panelin)) )?(?:yapimci|gelistirici|sahib|yaratici)(?:n|si|in|i)? kim(?:dir)?|${C} (?:kim|kimdir)(?: bu)?|(?:(?:seni|bunu) (?:yapan|gelistiren|yazan)|(?:senin )?yapimcin|${C})(?: (?:adam|kisi|eleman))? (?:nasil (?:biri|bir insan|bir adam)|kim(?:dir)?)|who (?:made|created|built|developed|wrote|programmed|designed) (?:you|this (?:app|plugin|extension|program|panel)|${C} studio)|who ?(?:is|s) (?:your|the) (?:creator|developer|maker|author)|who(?: is|s)? ${C}`);
  const WHAT = `(?:seni|sizi|sen|bu (?:program|uygulama|eklenti|panel|bot)(?:i|yi|u|yu)?|${C} ?studio ?(?:yu|u)?)`;
  const MADE = '(?:yap|yaz|gelistir|kodla|tasarla|uret|olustur|programla|kur|cikar|var)[a-z]*';
  const HOW = '(?:neden|niye|nicin|ne icin|ne sebeple|hangi sebeple|ne amacla|hangi amacla|ne diye)';
  const WHY = re(`(?:${C} )?(?:${WHAT} ${HOW} ${MADE}|${HOW} ${WHAT} ${MADE})|${HOW} (?:ucretsiz|bedava)(?:sin| bu)?|(?:bu (?:programin|uygulamanin|eklentinin)|${C} ?studio ?(?:nun)?|senin)? ?(?:hikayesi|hikayen|amacin|kurulus amaci|yapilis amaci)(?: ne(?:dir)?)?|(?:bana )?(?:yapimcini|${C} ?i|hikayeni|kendini) anlat|why (?:were you|was (?:this|${C} studio)|did ${C}|are you|is (?:it|this)) (?:made|created|built|free|make|build|create)(?: (?:you|this|it|${C} studio))?`);
  const TAIL = '(?: (?:var mi|var|ne|neydi|nedir|adresi|adresin|adres|linki|linkin|link|hesabi|hesabin|hesap|at|ver|atsana|versene|atar misin|verir misin|gonder|paylas|nerede|neresi|channel|account|server))*';
  const ASK_EN = '(?:(?:do you have|whats|what is|where is|give me|send me|show me)(?: a| an| the)? )?';
  const SITE = {
    youtube: '(?:youtube|yutup|yutub|yt)(?: kanal(?:i|in|iniz)?)?|kanalin(?:iz)?',
    discord: '(?:discord|diskord|dsicord|dc)(?:u|un)?(?: (?:sunucusu|sunucun|sunucu|kanali|kanalin))?',
    instagram: '(?:instagram|instgram|instagam|intagram|insta|ig)(?:i|in|iniz)?',
    bynogame: 'bynogame|by no game|donate|donation|bagis'
  };
  const ANY = Object.values(SITE).join('|') + `|(?<=(?:${C}(?:in|s)?|yapimcin(?:in)?|yapimcisinin) )kanal(?:i|in)?`;
  const LINKS = re(`${ASK_EN}(?:${OWNER} )?(?:${ANY})${TAIL}(?: (?:ve |and )?(?:${OWNER} )?(?:${ANY})${TAIL})*`);
  const ALL = re(`${ASK_EN}(?:(?:tum|butun|all) )?(?:(?:${OWNER} )?(?:tum |butun )?(?:sosyal medya(?: (?:hesaplari|hesaplarin|linkleri|adresleri))?|social(?: media|s))|(?:senin |sizin )?(?:hesaplarini?|linklerini?|baglantilarini?)|(?:yapimcin(?:in)?|yapimcisinin|${C}(?:in|s)?) (?:hesaplari|linkleri|baglantilari|links|accounts)|your (?:links|accounts))${TAIL}`);
  const AGAIN = re('(?:hepsi(?:ni)?|all(?: of them)?)(?: (?:ver|at|goster|gonder|them))*');
  const SUPPORT = re(`(?:(?:nereden|nerden|nasil) )?(?:(?:sana|${C}(?:e|a)|yapimciya) )?bagis (?:yap|ed|at|gonder)\\w*(?: (?:istiyorum|isterim|nasil|nereden|nerden))*|(?:(?:nereden|nerden|nasil) (?:(?:sana|${C}(?:e|a)|yapimciya) )?|(?:sana|${C}(?:e|a)|yapimciya) (?:(?:nereden|nerden|nasil) )?)destek (?:olurum|yaparim|olabilirim|yapabilirim|olunur|olmak (?:istiyorum|isterim))|(?:how (?:can|do) i|where (?:can|do) i|i want to) (?:donate|support (?:you|${C}|the (?:creator|developer)))(?: to (?:you|${C}))?`);
  const REACH = re(`(?:(?:${OWNER}) )?iletisim(?: (?:bilgisi|bilgileri|bilgilerin|bilgin))?${TAIL}|(?:(?:sana|seninle|${C}(?:e|a|le)|yapimciya|yapimciyla) )(?:nasil |nereden |nerden )?(?:ulasirim|ulasabilirim|ulasilir|yazabilirim|iletisime gec\\w+|iletisim kur\\w+)|how (?:can|do) i (?:contact|reach) (?:you|${C}|the (?:creator|developer))|contact(?: info| information)?`);
  const SECRET = re(`${ASK_EN}${OWNER} (?:e ?posta(?:si|n)?|e ?mail(?:i|in)?|mail(?:i|in)?|gercek (?:adi|adin|ismi|ismin)|real name|telefon(?:u|un)?(?: numarasi| numaran)?|phone(?: number)?|numarasi|numaran|ev adresi|yasi|yasin|age)(?: (?:adresi|adresin|address|ne|nedir|kac|ver|at|var mi))*|(?:${C}|yapimcin) (?:kac yasinda|nereli|nerede yasiyor|nerede oturuyor)|how old is ${C}|where (?:does ${C} live|is ${C} from)`);
  const ABOUT = {
    self: ['Ben Chat Coliez, Premiere\'in içinde oturan editör arkadaşınım; masam burada, çayım yanımda. Beni Coliez yaptı: YouTube\'da oyun videoları çekiyor, saatleri hep aynı işlere gidince önce kendine, sonra herkese yaptı. Ücretsizim, senin bilgisayarında çalışırım. İyi ki yapmış, sağ olsun; yoksa bu çayı kim içecekti?', 'I am Chat Coliez, your editor friend living inside Premiere; my desk is here and so is my tea. Coliez made me: a creator of gaming videos on YouTube who kept losing hours to the same chores, and built this first for personal use, then for everyone. I am free and I run on your computer. I am glad I was made. Thank you, Coliez!', ['youtube']],
    maker: ['Beni ve Coliez Studio\'yu Coliez yaptı. YouTube\'da oyun videoları çekiyor; her videoda saatleri sessizlik kesmeye, altyazı yazmaya, küfür kapatmaya, kapak hazırlamaya gidiyordu. Önce kendisi için yaptı, sonra herkes kullansın diye ücretsiz açtı. Teşekkürler Coliez, iyi ki geliştirdin beni!', 'Coliez made me and Coliez Studio. Coliez makes gaming videos on YouTube and lost hours on every video to cutting silence, writing subtitles, bleeping swear words and making covers. It was built for personal use first, then opened to everyone for free. Thank you, Coliez, I am glad you made me!', ALL_KEYS.slice()],
    why: ['Coliez her videoda saatlerini aynı işlere harcıyordu: sessizlik kes, altyazı yaz, küfür kapat, kapak hazırla. "Bunu bilgisayar yapsın, ben videoma bakayım" diye Coliez Studio\'yu yaptı, sonra senin de vaktin gitmesin diye ücretsiz paylaştı. Ben de bu sayede varım: teşekkürler Coliez, iyi ki yapmışsın!', 'Coliez was losing hours on every video to the same chores: cutting silence, writing subtitles, bleeping swear words, making covers. Coliez Studio was built so the computer does that, then shared for free so you do not lose your time either. That is why I exist: thank you, Coliez!', ['youtube', 'bynogame']],
    all: ['Coliez\'in bağlantıları aşağıda.', 'Here are the links of Coliez.', ALL_KEYS.slice()],
    youtube: ['Coliez\'in YouTube kanalı aşağıda.', 'Here is the YouTube channel of Coliez.'],
    discord: ['Coliez\'in Discord sunucusu aşağıda.', 'Here is the Discord server of Coliez.'],
    instagram: ['Coliez\'in Instagram hesabı aşağıda.', 'Here is the Instagram account of Coliez.'],
    bynogame: ['Destek olmak istersen ByNoGame düğmesi aşağıda. Uygulama ücretsiz, hiçbir özellik buna bağlı değil.', 'If you want to support Coliez, the ByNoGame button is below. The app is free and no feature depends on it.'],
    contact: ['Coliez\'e Discord ya da Instagram\'dan ulaşabilirsin.', 'You can reach Coliez on Discord or Instagram.', ['discord', 'instagram']],
    secret: ['Bunu bilmiyorum, uydurmayayım. Coliez\'e Discord ya da Instagram\'dan ulaşabilirsin.', 'I do not know that and I will not make it up. You can reach Coliez on Discord or Instagram.', ['discord', 'instagram']]
  };
  // Donus: {text, keys} ya da null. after: onceki cevap da kimlik cevabiydi ("hepsini ver")
  function about(q, lang, after) {
    const s = norm(q);
    if (!s || s.length > 90 || MINE.test(s)) return null;
    let kind = SECRET.test(s) ? 'secret' : SELF.test(s) ? 'self' : MAKER.test(s) ? 'maker' : WHY.test(s) ? 'why' : SUPPORT.test(s) ? 'bynogame' : REACH.test(s) ? 'contact' : ALL.test(s) || (after && AGAIN.test(s)) ? 'all' : '';
    let keys = kind ? ABOUT[kind][2] || [kind] : [];
    if (!kind && LINKS.test(s)) {
      keys = ALL_KEYS.slice().filter((k) => new RegExp(`(?<![a-z])(?:${SITE[k]}${k === 'youtube' ? `|(?<=(?:${C}(?:in|s)?|yapimcin(?:in)?|yapimcisinin) )kanal(?:i|in)?` : ''})(?![a-z])`).test(s));
      if (keys.indexOf('discord') >= 0 && !/youtube|yutu|\byt\b/.test(s)) keys = keys.filter((k) => k !== 'youtube');   // "discord kanalin"
      kind = keys.length > 1 ? 'all' : keys[0];
    }
    if (!kind) return null;
    const en = /\b(?:who|what|whats|why|where|how|you|your|give|show|send|links|contact|support)\b/.test(s) || (lang === 'en' && !/[çğıöşü]/i.test(q));
    return { text: ABOUT[kind][en ? 1 : 0], keys: keys.slice() };
  }
  const api = { reply, about, SETS };
  root.ACQUICK = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
