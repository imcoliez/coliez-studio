// Oyun masasinin yazilari: Chat Coliez'in laflari (TR, EN), ekran yazilari ve sohbetten "pisti oynayalim" anlama. Saf.
(function (root) {
  'use strict';
  // Is surerken soylenenler; {p}: ekrandaki yuzde
  const BUSY = [
    ['Render da bende, el de bende. Ben her işi birden yaparım!', 'The render is mine, this hand is mine. I do everything at once!'],
    ['Bir gözüm kartta, bir gözüm çubukta. İkisi de bende!', 'One eye on the cards, one on the progress bar. Both are mine!'],
    ['Sen oyna, arkada ben çalışıyorum. Çift maaş isterim!', 'You play, I work in the background. I want double pay!'],
    ['İş sürüyor, el sürüyor, çay soğuyor. Hepsine yetişirim!', 'The job runs, the game runs, the tea cools. I keep up with all of it!'],
    ['Aynı anda render da alırım, seni de yenerim.', 'I can render and beat you at the same time.'],
    ['Yüzde {p}. Elim ise yüzde yüz!', 'At {p} percent. My hand is at a hundred!'],
    ['Bak, yüzde {p} oldu. Ben boş durmuyorum, sen kâğıda bak.', 'Look, {p} percent. I am not idle, watch your cards.'],
  ];
  const BANKS = {
    common: [
      ['Gel bakalım, çay demlendi, masa hazır.', 'Come on, tea is ready and so is the table.'],
      ['Düşün düşün, ben bir çay daha koyayım.', 'Think it over, I will pour another tea.'],
      ['Bu bardak kaçıncı bilmiyorum, saymayı bıraktım.', 'I lost count of my glasses of tea.'],
      ['Çaysız oyun, müziksiz intro gibi.', 'A game without tea is like an intro without music.'],
      ['Bardağımı devirme, o benim tek yedeğim.', 'Do not knock over my glass, it is my only backup.'],
      ['Bu oyunu timeline\'a koysam en heyecanlı yer burası olurdu.', 'On a timeline, this would be the best part.'],
      ['Burayı keserdim ama kesmiyorum, fazla güzel.', 'I would cut this part but it is too good.'],
      ['Bir geri alma tuşu olsa, değil mi? Masada Ctrl+Z yok!', 'Wish you had undo? No Ctrl+Z at this table!'],
      ['Bu hamleye ağır çekim yakışır.', 'That move deserves slow motion.'],
      ['Arkaya gerilim müziği koyuyorum, kafamın içinde.', 'I am adding suspense music, inside my head.'],
      ['Kurgucu sabrı bende. Sen rahat ol.', 'I have an editor\'s patience. Relax.'],
      ['Yüzümden bir şey okuyamazsın, ben zaten çizgiyim.', 'You cannot read my face, I am a drawing.'],
    ],
    gir: [
      ['Hazırsan bas düğmeye, ben çoktan hazırım.', 'Hit the button when ready, I have been ready for ages.'],
      ['İyi seçim. Bu masada kimseye acımam.', 'Good choice. I show no mercy at this table.'],
      ['Çayını al, öyle başla.', 'Grab your tea first, then start.'],
      ['Bu oyunda üstüme yoktur. Yani, çoğunlukla.', 'Nobody beats me at this one. Well, mostly.'],
    ],
    seri: [
      ['Üst üste kazanıyorsun, çayıma bir şey mi kattın?', 'You keep winning, did you put something in my tea?'],
      ['Seri yaptın ha? Sıradakinde bitecek, söz.', 'A streak, huh? It ends next time, promise.'],
      ['Dur artık! Demlikte çay kalmadı, hepsini kazandın.', 'Stop it! The pot is empty, you won it all.'],
    ],
    rozet: [
      ['Yeni bir başarım! Gözüm yaşardı, çayın buharından.', 'A new achievement! My eyes watered, it is the tea steam.'],
      ['Başarımı kaptın. Duvara asarım, yer kalırsa.', 'Achievement earned. I will hang it up if there is room.'],
      ['Bravo! Bunu herkese anlatırım, önce kendime.', 'Bravo! I will tell everyone, starting with myself.'],
    ],
    dukkan: [
      ['Hoş geldin! Burada para geçmez, çay geçer.', 'Welcome! No money here, only tea.'],
      ['Bak bakalım, vitrini yeni düzdüm.', 'Take a look, I just tidied the shelves.'],
      ['Pazarlık yok, fiyatlar demlendi.', 'No haggling, the prices are already brewed.'],
    ],
    aldin: [
      ['Hayırlı olsun! Masaya yakıştı.', 'Enjoy it! It suits the table.'],
      ['Zevkliymişsin, bunu ben de alacaktım.', 'Good taste, I had my eye on that one.'],
      ['Paket yapayım mı? Yok, hemen takalım.', 'Shall I wrap it? No, let us use it now.'],
    ],
    giydi: [
      ['Nasıl oldum? Aynaya bakmaya gidiyorum!', 'How do I look? Off to find a mirror!'],
      ['Bu bana çok yakıştı, sana da sağ ol!', 'This looks great on me, thank you!'],
      ['Şimdi kapak fotoğrafı çekilecek hâldeyim.', 'Now I am ready for a thumbnail shoot.'],
      ['Render bitince bunu bana hatırlat, düğüne giderim.', 'Remind me after the render, I will wear this to a wedding.'],
    ],
    yetmez: [
      ['Çayın yetmiyor. Biraz oyna, demlik dolsun.', 'Not enough tea. Play a bit and fill the pot.'],
      ['Veresiye defterini geçen hafta yaktım, kusura bakma.', 'I burned the credit book last week, sorry.'],
      ['Buna biraz daha çay lazım. Ben beklerim, acelem yok.', 'That needs a little more tea. I can wait.'],
    ],
    kedi: [
      ['{KEDI} aynaya baktı, bir daha da kalkmadı.', '{KEDI} looked in the mirror and has not moved since.'],
      ['Kediye benden çok harcıyorsun, fark ettim.', 'You spend more on the cat than on me, I noticed.'],
      ['Yakıştı kerataya! Şimdi kucağa da gelmez.', 'Looks good on the rascal! Now it will be too proud to cuddle.'],
    ],
    kediad: [
      ['{KEDI} mi? Güzel isim. Çağırınca yine gelmez ama.', '{KEDI}? Nice name. It still will not come when called.'],
      ['Tamamdır, tasmasına yazdım: {KEDI}.', 'Done, I wrote it on the collar: {KEDI}.'],
      ['{KEDI} ismini duydu, kulağını oynattı. Bence beğendi.', '{KEDI} heard the name and moved an ear. I think it likes it.'],
    ],
    ikram_mama: [
      ['{KEDI} mamayı duydu, uykudan uçarak geldi.', '{KEDI} heard the food and flew out of bed.'],
      ['Kabı ben doldurmuştum, sana aç numarası yapmış.', 'I had already filled the bowl, it fooled you.'],
      ['Yerken kimse dokunmasın, ben denedim, pişmanım.', 'Do not touch it while it eats. I tried, I regret it.'],
    ],
    ikram_sut: [
      ['Bıyığında süt kalmış, söyleme, havalı sanıyor.', 'Milk on its whiskers. Do not tell it, it feels cool.'],
      ['O süt içer, ben çay. Masada herkes mutlu.', 'Milk for the cat, tea for me. Everyone is happy.'],
      ['Kabı devirdi, klavye de içti biraz.', 'It tipped the bowl, the keyboard had some too.'],
    ],
    ikram_tavuk: [
      ['Tavuğun kokusuna ben de uyandım, haberin olsun.', 'The smell of chicken woke me up too, just saying.'],
      ['Bütün but gitti, kemiğini bana hediye etti.', 'The whole leg is gone, it gave me the bone.'],
      ['{KEDI} artık seni benden çok seviyor.', '{KEDI} now loves you more than me.'],
    ],
    ikram_balik: [
      ['Balık mı? Bana döner, ona balık. Adalet bu.', 'Fish? Doner for me, fish for the cat. That is justice.'],
      ['Kılçığını klavyenin altına sakladı, gördüm.', 'It hid the bones under the keyboard, I saw it.'],
      ['Bir haftalık mırlama garantilendi.', 'A week of purring is guaranteed.'],
    ],
    ikram_cay: [
      ['Eline sağlık! Tam da damarımdaki çay azalmıştı.', 'Cheers! The tea in my veins was running low.'],
      ['Ohh, tavşan kanı! Sana bir el göz yumarım belki.', 'Ahh, perfectly brewed! I may go easy on you for one hand.'],
      ['Kaçıncı bardak bu? Neyse, sayan mı var!', 'Which glass is this? Never mind, who is counting!'],
      ['Sen ısmarladın ya, tadı başka oldu.', 'It tastes better because you bought it.'],
    ],
    ikram_simit: [
      ['Çıtır çıtır! Susamlar klavyeye döküldü ama olsun.', 'So crisp! Sesame all over the keyboard, never mind.'],
      ['Simit geldi, çay da varsa render bile hızlanır.', 'A simit! With tea, even renders go faster.'],
      ['Yarısı sana, yarısı bana. Tamam, hepsi bana.', 'Half for you, half for me. Fine, all for me.'],
    ],
    ikram_baklava: [
      ['Baklava mı? Sana bir el bilerek kaybederim. Şaka, kaybetmem.', 'Baklava? I would lose a hand for you. Kidding, I would not.'],
      ['Şerbeti elime bulaştı, kartlar yapışırsa kızma.', 'Syrup on my fingers, do not blame me if cards stick.'],
      ['Bir dilim daha gelirse bu masadan kalkmam.', 'One more slice and I am never leaving this table.'],
    ],
    level: [
      ['Level atladın! Ben bu tempoya çayla dayanıyorum.', 'You levelled up! Tea is how I keep up with you.'],
      ['Yeni level, yeni hava. Şimdi beni daha çok yeneceksin, değil mi?', 'New level, new attitude. You will beat me even more now, right?'],
      ['Level geldi! Dükkâna bir uğra, kilidi açılan var mı bak.', 'Level up! Drop by the shop and see what has unlocked.'],
    ],
    kilitli: [
      ['Bu satılık değil. Level ister, çay ona sökmez.', 'Not for sale. It takes levels, tea will not do.'],
      ['Paran geçmez burada. Alın teri lazım.', 'Your tea is no good here. This one is earned.'],
      ['O kilidi ancak level açar, ben denedim.', 'Only levels open that lock. I tried.'],
    ],
    ikram_doner: [
      ['Döner mi? Sen var ya, adamın dibisin!', 'Doner? You are the best, you know that!'],
      ['Bol etli mi bu? Dur, konuşamıyorum, ağzım dolu.', 'Extra meat? Wait, I cannot talk, my mouth is full.'],
      ['Soğansız olsaydı küserdim. Tam olmuş!', 'Without onions I would sulk. This is perfect!'],
      ['Bunun üstüne bir de çay... Tamam, sustum.', 'Now if only there was tea after this... Fine, I will be quiet.'],
    ],
    opened: [
      ['Çaylar benden, oyunu sen seç.', 'Tea is on me, you pick the game.'],
      ['Masa hazır. Kaybedince ağlamak yok!', 'The table is ready. No crying when you lose!'],
      ['Seç bakalım, hangisinde yenileyim seni?', 'Go on, which one shall I beat you at?'],
      ['Otur şöyle. Bu masadan kolay kalkılmaz!', 'Have a seat. Nobody leaves this table easily!'],
    ],
    start: [
      ['Kartlar karıldı, bahane kabul edilmez.', 'Cards are shuffled, no excuses.'],
      ['Başlayalım! Kaybeden gülümseyecek, kural bu.', 'Let us start! The loser has to smile, that is the rule.'],
      ['Masaya hoş geldin. Hile yok, sadece yetenek. Bir de çay.', 'Welcome to the table. No cheating, just skill. And tea.'],
      ['Isınma eli diye bir şey yok, haberin olsun.', 'There is no warm-up hand, just so you know.'],
      ['Elimi görmüyorsun, ben de seninkini. Adil savaş!', 'You cannot see my hand, nor I yours. Fair fight!'],
    ],
    long: [
      ['Uzun düşündün, ben bu arada iki bardak içtim.', 'You took long, I had two glasses meanwhile.'],
      ['Hâlâ mı düşünüyorsun? Çay bile bu kadar demlenmez.', 'Still thinking? Even tea does not brew this long.'],
      ['Acele yok. Gerçi çayım soğudu ama olsun.', 'No rush. My tea got cold, but fine.'],
      ['Parmağın havada kaldı, yorulacaksın.', 'Your finger is stuck mid-air, it will get tired.'],
      ['Ben mola verdim sandım. Burada mısın?', 'I thought you took a break. Are you there?'],
    ],
    win: [
      ['Kazandın. Tebrik ederim, ama içimden ağlıyorum.', 'You won. Congratulations, I am crying inside.'],
      ['Helal! Bu eli jenerikte gösteririm.', 'Nice! That hand goes into the end credits.'],
      ['Bu sefer senin olsun, çay dikkatimi dağıttı.', 'This one is yours, the tea distracted me.'],
      ['İyi oynadın. Rövanş istiyorum, hemen!', 'Well played. I want a rematch, now!'],
      ['Tamam, kabul: bu kez ustaydın.', 'Fine, I admit it: you were the master this time.'],
    ],
    lose: [
      ['Bu el benim! Çayım da zaferim de demli.', 'This one is mine! My tea and my victory are both strong.'],
      ['Üzülme, bir sonraki eli sana bırakırım. Şaka, bırakmam.', 'Do not worry, I will let you have the next one. Kidding.'],
      ['Kazandım! Bunu montajda üç kere tekrar gösteririm.', 'I won! I would replay that three times in the edit.'],
      ['Yenilgi de içeriktir, not al.', 'Losing is content too, write that down.'],
      ['Sakin ol, daha oyun bitmedi. Belki de bitti.', 'Stay calm, it is not over. Or maybe it is.'],
    ],
    pisti: {
      botPisti: [['Pişti! Yazdın mı onu bir kenara?', 'Pisti! Did you write that down?'], ['Pişti! Tek kart bıraktın, ben de affetmedim.', 'Pisti! You left one card and I showed no mercy.'], ['Pişti yaptım! Elim de çayım gibi demli.', 'I made a pisti! My hand is as strong as my tea.']],
      youPisti: [['Pişti mi? Bana mı? Çayım boğazımda kaldı!', 'A pisti? On me? I choked on my tea!'], ['Tamam, o güzeldi. Bir daha yapma.', 'Fine, that was nice. Do not do it again.'], ['On puan gitti. Ben o kartı özellikle bıraktım, tabii tabii.', 'Ten points gone. I left that card on purpose, sure.']],
      botValePisti: [['Vale piştisi! Yirmi puan! Ayağa kalkıyorum!', 'Jack pisti! Twenty points! I am standing up!']],
      youValePisti: [['Vale üstüne vale... Bunu kimse görmesin.', 'A jack on a jack... Let nobody see this.']],
      botTake: [['Yerdekiler bana, teşekkürler.', 'The pile is mine, thank you.'], ['Aldım, hem de tertemiz.', 'Took it, clean.'], ['Bunlar bende daha güzel durur.', 'These look better with me.']],
      youTake: [['Aldın bakalım. Gözüm üzerinde.', 'You took it. I am watching you.'], ['O kartlarda gözüm vardı.', 'I had my eye on those.'], ['Peki, al. Ama puan sayarken ağlama.', 'Fine, take it. Do not cry at the count.']],
      botBigTake: [['Deste gibi yığın! Hepsi benim!', 'A whole stack! All mine!']],
      youBigTake: [['Koca yığını süpürdün. İçim yandı.', 'You swept the big pile. That hurt.']],
      botJackLost: [['Vale boşa gitti, görmedin say.', 'Wasted a jack, you did not see that.']],
      youJackLost: [['Boş yere vale mi attın? Cömertsin.', 'A jack on an empty table? Generous.']],
      deal: [['Dört daha. Şans kapıda.', 'Four more. Luck is at the door.'], ['Yeni kartlar geldi, yüzümü okuma.', 'New cards, do not read my face.'], ['Deste inceliyor, gözünü aç.', 'The deck is getting thin, stay sharp.'], ['Dağıttım. Vale bende mi? Söylemem.', 'Dealt. Do I have a jack? Not telling.']],
      handEnd: [['El bitti, hesap zamanı.', 'Hand over, time to count.'], ['Sayalım bakalım. Parmak yetmezse bardak sayarız.', 'Let us count. If fingers run out we count glasses.'], ['Kartları say, ben bardakları sayıyorum.', 'Count the cards, I will count the glasses.']],
    },
    b21: {
      blackjack: [['Blackjack! Elin şaşaalı, kıskandım.', 'Blackjack! What a hand, I am jealous.'], ['Yirmi bir, hem de iki kartla. Bunu kapağa koyarım.', 'Twenty-one with two cards. Thumbnail material.']],
      youBust: [['Yandın! Bir kart fazlaydı.', 'Bust! One card too many.'], ['Yirmi biri geçtin. Fren tutmadı.', 'Over twenty-one. The brakes failed.'], ['Yandı gülüm. Olur öyle, ben de dün çayla yandım.', 'Burnt. It happens, I burnt myself on tea yesterday.']],
      dealerBust: [['Ben yandım! Kural kuraldır, çekmek zorundaydım.', 'I went bust! Rules are rules, I had to draw.'], ['Kurpiyer yandı. Kimse görmedi, değil mi?', 'The dealer is bust. Nobody saw that, right?']],
      dealerDraw: [['On yediye kadar çekerim, mecburum.', 'I draw until seventeen, I have to.'], ['Bir kart daha kendime. Parmaklar titriyor.', 'One more for me. Fingers are shaking.']],
      youWin: [['Puanları al, gözüm kalmadı. Azıcık kaldı.', 'Take the points, I do not mind. Much.'], ['Güzel el. Kasa bugün cömert.', 'Nice hand. The house is generous today.']],
      youLose: [['Kasa aldı. Çay puanı bunlar, üzülme.', 'House wins. Just tea points, no worries.'], ['Bu sefer ben. Bir dahaki sefere yine ben, belki.', 'Me this time. Maybe me next time too.']],
      dealerNatural: [['Bende blackjack. Özür dilerim, dilemiyorum.', 'I have blackjack. Sorry, not sorry.']],
      push: [['Berabere. İkimiz de haklıyız.', 'Push. We are both right.']],
      double: [['İkiye katladın! Cesaretine çay dökerim.', 'Doubled! I pour a tea to your courage.']],
      split: [['Ayırdın. Kurgudaki böl tuşu gibi.', 'Split. Like the razor tool.']],
      hit: [['Kart istedin, kart geldi.', 'You asked, you got it.'], ['Bir tane daha, yavaş yavaş.', 'One more, slowly.']],
      stand: [['Kaldın. Akıllıca mı, göreceğiz.', 'You stand. Smart? We will see.']],
      standLow: [['Bu puanla mı kaldın? Çok rahatsın.', 'Standing on that? You are very relaxed.']],
      deal: [['Kartlar dağıtıldı. Bir kartım kapalı, merak et.', 'Cards dealt. One of mine is hidden, wonder away.'], ['Bakalım bu el kimin yılı.', 'Let us see whose hand this is.']],
      broke: [['Çay puanın bitti. Sorun değil, demlik bende: yeniden doldururum, bedava.', 'You are out of tea points. No problem, the pot is mine: free refill.']],
      restart: [['Bardak doldu, baştan başlıyoruz. Bedava tabii.', 'Glass refilled, starting over. Free of course.']],
    },
    tavla: {
      start: [['Zarlar hazır, bileğine kuvvet!', 'The dice are ready, warm up that wrist!'], ['Tavla ha? Bu işin mektebi kahvedir, ben mezunum.', 'Tavla? The school for this is the cafe, and I graduated.'], ['Pulları dizdim. Zar tutmak yok!', 'Checkers are set. No dice tricks!']],
      youDuses: [['Düşeş mi? Zarı öptün mü sen?', 'Double six? Did you kiss the dice?'], ['Altı altı! Çayımı döktüm.', 'Six six! I spilled my tea.']],
      botDuses: [['Düşeş! Bileğe bak, bileğe!', 'Double six! Look at that wrist!'], ['Altı altı geldi. Yetenek işte.', 'Six six. Pure talent.']],
      youCift: [['Çift attın, dört kere oynarsın. Kısmet.', 'Doubles, you get four moves. Lucky.']],
      botCift: [['Çift geldi, dört hamle benim.', 'Doubles, four moves for me.'], ['Çifte kavrulmuş zar!', 'Double roasted dice!']],
      roll: [['Zar geldi, akıl sende.', 'The dice are down, the thinking is yours.'], ['Hmm, fena zar değil.', 'Hmm, not a bad roll.']],
      youHit: [['Pulumu kırdın! Kalbimi de.', 'You hit my checker! And my heart.'], ['Kırdın ha? Not aldım, geri gelecek.', 'You hit me? Noted. It will be back.']],
      botHit: [['Kırdım! Açıkta bırakmasaydın.', 'Hit! You should not have left it open.'], ['Pulun kapıda bekliyor, çay söyleyeyim mi?', 'Your checker waits at the bar, shall I order it a tea?']],
      youPas: [['Kapılar kapalı. Sıra bende, buyur otur.', 'All doors closed. My turn, have a seat.'], ['Gele attın! Olur öyle.', 'No move for you! It happens.']],
      botPas: [['Gele attım. Zarı değiştirelim mi?', 'No move for me. Shall we change the dice?'], ['Oynayacak yerim yok, içim daraldı.', 'Nowhere to go, I feel trapped.']],
      youMars: [['Mars oldum! Dünyaya selam söyleyin.', 'Double game against me! Say hello to Earth.']],
      botMars: [['Mars! Koltuğunun altına alıp gidersin tavlayı.', 'A double game! Take the board under your arm and go practise.']],
      youWin: [['Topladın bitirdin. Bir oyun sana, tamam.', 'You cleared your side. One game to you, fine.']],
      botWin: [['Pullar toplandı, oyun bende.', 'All checkers home, this game is mine.']],
      deal: [['Pulları dizdim, yeniden!', 'Checkers are set, again!']],
    },
    dama: {
      start: [['Dama! Dedelerin satrancı, ustaların oyunu.', 'Draughts! Grandpa\'s chess, a game for masters.'], ['Taşlar dizildi. Yemek zorunlu, unutma!', 'Pieces are set. Capturing is a must, do not forget!']],
      youCapture: [['Taşımı yedin, afiyet olsun.', 'You ate my piece, enjoy your meal.'], ['Onu ben verdim, bak ne olacak.', 'I gave you that one, watch what happens.']],
      botCapture: [['Yemek zorunluydu, kusura bakma.', 'I had to capture, no hard feelings.'], ['Ham! Bir taş daha.', 'Yum! One more piece.']],
      youCoklu: [['Zincirleme yedin! Ben yemekte miyim, yem mi?', 'A chain capture! Am I dining or am I dinner?'], ['Dur dur, hepsini bitirdin!', 'Stop, stop, you are eating them all!']],
      botCoklu: [['Hop hop hop! Hepsini topladım.', 'Hop hop hop! I collected them all.'], ['Tek hamle, koca ziyafet!', 'One move, a whole feast!']],
      youDama: [['Dama çıktın! Şimdi yandık.', 'You got a king! Now I am in trouble.']],
      botDama: [['Dama! Artık tahtada uçarım.', 'King! Now I fly across the board.']],
      move: [['Hmm, sakin hamle. Tuzak kokuyor.', 'Hmm, a quiet move. Smells like a trap.'], ['Sen yürü, ben izlerim.', 'You walk, I watch.']],
      undo: [['Geri aldın, görmedim sayarım.', 'Undone, I will pretend I saw nothing.']],
      berabere: [['Berabere. Tahta ikimize de dar geldi.', 'A draw. The board was too small for both of us.']],
    },
    satranc: {
      start: [['Satranç ha? Ağır abiler masaya.', 'Chess, huh? Serious business.'], ['Taşları dizdim. Vezirini iyi sakla.', 'Pieces are set. Guard your queen.']],
      youCheck: [['Şah mı çektin? Kalbim durdu sandım.', 'Check? I thought my heart stopped.'], ['Şahım rahatsız edilmeyi sevmez.', 'My king does not like to be disturbed.'], ['Güzel şah. Kaçacak yerim var, merak etme.', 'Nice check. I still have somewhere to run.']],
      botCheck: [['Şah! Kaç bakalım.', 'Check! Run along.'], ['Şah çektim. Bardağı bırakıp dikkatli bak.', 'Check. Put the glass down and look carefully.'], ['Şahına selam söyle.', 'Say hello to your king.']],
      youQueen: [['Vezirim! Vezirim gitti! Bir demlik çay lazım.', 'My queen! She is gone! I need a whole pot of tea.'], ['Vezirimi aldın. Bunu projeye kaydetmiyorum.', 'You took my queen. I am not saving that.'], ['O vezir daha gençti...', 'That queen was so young...']],
      botQueen: [['Vezirini aldım. Geri al tuşu orada, görmezden gelirim.', 'I took your queen. Undo is right there, I will look away.'], ['Vezir bende! Bu anı yakınlaştırarak göster.', 'The queen is mine! Zoom in on that.'], ['Vezirsiz kaldın. Sessizlik yakışır.', 'No queen for you. Silence suits it.']],
      youCapture: [['Taşımı yedin. Not aldım.', 'You ate my piece. Noted.'], ['Onu feda ettim. Evet, bilerek.', 'I sacrificed it. Yes, on purpose.'], ['Al bakalım, devamı var.', 'Take it, there is more coming.']],
      botCapture: [['Bunu alıyorum, sende kalmasın.', 'I will take this off your hands.'], ['Bir taş daha bana. Koleksiyon büyüyor.', 'One more for me. The collection grows.'], ['Açıkta bırakmışsın, dayanamadım.', 'You left it hanging, I could not resist.']],
      castle: [['Rok! Şah evine çekildi.', 'Castled! The king went home.'], ['Rok yapıldı. Güvenlik önce.', 'Castling done. Safety first.']],
      promo: [['Piyon terfi etti! Darısı kurguculara.', 'A promotion for the pawn! Editors wish they had one.']],
      move: [['Hmm. Bunun altında bir plan var mı?', 'Hmm. Is there a plan behind that?'], ['Sağlam hamle. Ya da değil, bakacağız.', 'Solid move. Or not, we will see.'], ['Ben bunu üç hamle önceden gördüm. Belki iki.', 'I saw that three moves ago. Maybe two.']],
      undo: [['Geri aldın. Masada Ctrl+Z yok demiştim ama sana kıyak.', 'Undone. I said no Ctrl+Z, but a favour for you.'], ['Olur, geri al. Kimseye söylemem.', 'Sure, take it back. I will not tell.']],
      berabere: [['Berabere. İki usta, sıfır kazanan.', 'A draw. Two masters, no winner.']],
    },
    okey: {
      start: [['Taşlar karıldı, ıstakanı düzelt.', 'Tiles are shuffled, straighten your rack.'], ['Dört kişiyiz, okey bir tane. Kavga çıkmasın!', 'Four of us, one okey. No fighting!'], ['Şakir Usta geldi, Nuri Dayı geldi, sen de geldin. Başlayalım!', 'Master Sakir is here, Uncle Nuri is here, you are here. Let us start!']],
      botFinish: [['Bitirdim! Istakaya bak, sanat eseri.', 'Done! Look at my rack, a work of art.'], ['Okey bende, el bende. Bitti!', 'The hand is mine. Finished!']],
      youFinish: [['Bitirdin mi? Benim de tek taşım kalmıştı!', 'You finished? I needed just one tile!'], ['Üçümüzü birden yaktın, helal!', 'You burnt all three of us, nice!'], ['Temiz bitiş. Alkışlıyorum, tek elle, çay var.', 'Clean finish. I applaud with one hand, tea in the other.']],
      botPairs: [['Yedi çift! Çiftten bittim, inanmadın değil mi?', 'Seven pairs! Finished on pairs, did not expect that?']],
      youPairs: [['Çiftten mi bittin? Sen ne sabırlısın!', 'Finished on pairs? Such patience!']],
      botOkeyFinish: [['Okeyi attım ve bittim! Bunu herkese anlatırım.', 'Finished by throwing the okey! I will tell everyone.']],
      youOkeyFinish: [['Okey atarak bitirdin... Masayı devirmek istiyorum ama çay var.', 'You finished with the okey... I would flip the table but there is tea.']],
      botThrowOkey: [['Eyvah, okeyi attım! Hayır, bilerek... değil.', 'Oh no, I threw the okey! On purpose... not.']],
      youThrowOkey: [['Okeyi mi attın? Alsam mı, çok ayıp olur mu?', 'You threw the okey? Would it be rude to take it?']],
      otherFinish: [['Bitirdi! İkimiz de elimizle kaldık.', 'Finished! We are both stuck with our tiles.'], ['Bu eli onlar aldı. Sessizce plan yapalım.', 'They took this hand. Let us plot quietly.']],
      otherShow: [['Göstergeyi gösterdi, hepimizden bir puan gitti.', 'The indicator was shown, one point off each of us.']],
      otherThrowOkey: [['Okeyi attı! Gördün mü sen de?', 'That was the okey! Did you see it too?']],
      matchOther: [['Maç onların. Sen ben berabere üzülelim.', 'The match is theirs. We can be sad together.'], ['Kahvenin eskileri kazandı, yapacak bir şey yok.', 'The regulars won, nothing to be done.']],
      botTake: [['O taş bana lazımdı, sağ ol.', 'I needed that tile, thanks.'], ['Attığını aldım, görmedin değil mi?', 'Took your discard, you saw nothing.'], ['Besle beni, besle. Güzel atıyorsun.', 'Keep feeding me, nice throws.']],
      youTake: [['Yandan aldın ha? Not ettim.', 'You took the neighbour\'s tile? Noted.'], ['Nuri Dayı sana çalışıyor bugün.', 'Uncle Nuri is working for you today.']],
      draw: [['Ortadan çektin, bakalım ne geldi.', 'You drew from the middle, let us see.'], ['Güzel taş geldiyse yüzünden anlarım.', 'If it is a good tile, your face will tell.']],
      discard: [['Onu istemiyorum, teşekkürler.', 'I do not want that one, thanks.'], ['Hmm, o taşı atmak cesaret ister.', 'Hmm, throwing that takes nerve.'], ['Sıra bende. Sessizlik lütfen.', 'My turn. Silence please.']],
      lowStock: [['Ortada az taş kaldı, eller titresin.', 'Few tiles left, time to sweat.']],
      youShow: [['Göstergeyi gösterdin, hepimizden bir puan gitti. Peki.', 'You showed the indicator, one point off each of us. Fine.']],
      botShow: [['Gösterge bende! Bir puan eksildin.', 'I hold the indicator! You lose a point.']],
      berabere: [['Taş bitti, berabere. Kimse üzülmesin.', 'No tiles left, a draw. Nobody cry.']],
      deal: [['Taşlar karıldı, ıstakalar hazır.', 'Tiles shuffled, racks ready.']],
      badFinish: [['Bu dizilişle bitmiyor. Bir daha bak, ben çayımı içerim.', 'That is not a finishing rack. Look again while I drink my tea.']],
    },
  };
  // Mac olaylari Chat Coliez'in gozunden, win/lose listeleri kullaniciya gore: o kaybettiyse ('matchLost') kisi kazanmistir
  // Olay -> laf listesi adi (oyunun kendi listesi yoksa ortak)
  const SHARED = { matchWon: 'lose', matchLost: 'win', start: 'start', long: 'long', opened: 'opened', gir: 'gir', seri: 'seri', rozet: 'rozet', dukkan: 'dukkan', aldin: 'aldin', giydi: 'giydi', yetmez: 'yetmez', ikram_cay: 'ikram_cay', ikram_doner: 'ikram_doner', ikram_simit: 'ikram_simit', ikram_baklava: 'ikram_baklava', kedi: 'kedi', ikram_mama: 'ikram_mama', ikram_balik: 'ikram_balik', ikram_sut: 'ikram_sut', ikram_tavuk: 'ikram_tavuk', level: 'level', kilitli: 'kilitli' };
  function lines(game, ev) {
    const own = BANKS[game] && BANKS[game][ev];
    if (own) return own;
    return BANKS[SHARED[ev] || (ev === 'idle' ? 'common' : '')] || null;
  }
  // Bir laf sec: ayni listeden ust uste ayni laf gelmez. o: {game, ev, lang, busy, pct, r, last}
  function say(o) {
    const r = o.r || Math.random;
    let list = o.busy && r() < (o.ev === 'idle' ? 0.7 : 0.25) ? BUSY.filter((x) => o.pct || x[0].indexOf('{p}') < 0) : lines(o.game, o.ev);
    if (!list) return '';
    // kartsiz oyunda kart / el lafi, geri alma dugmesi olan oyunda "Ctrl+Z yok" denmez
    const odd = o.game === 'okey' ? /kart|kâğı|deste/i : o.game === 'satranc' || o.game === 'tavla' || o.game === 'dama' ? /kart|kâğı|deste|ctrl|(?:^|\s)(?:el|eli|elim)(?=[\s,.!])/i : null;
    if (odd && !(BANKS[o.game] && BANKS[o.game][o.ev] === list)) { const fit = list.filter((x) => !odd.test(x[0])); if (fit.length) list = fit; }
    const i = o.lang === 'en' ? 1 : 0, fill = (x) => x[i].replace('{p}', o.pct || '');
    const pool = list.map(fill).filter((t) => t !== o.last);
    return pool.length ? pool[Math.min(pool.length - 1, Math.floor(r() * pool.length))] : '';
  }

  // Ekran yazilari
  const TEXT = {
    title: ['Oyunlar', 'Games'], pisti: ['Pişti', 'Pisti'], b21: ['21', '21'], okey: ['Okey', 'Okey'], satranc: ['Satranç', 'Chess'], tavla: ['Tavla', 'Tavla'],
    whichWay: ['Hangi taşı yiyeceksin? Ona dokun', 'Which piece will you take? Tap it'], dama: ['Dama', 'Draughts'], damaSub: ['Türk daması, üç seviye', 'Turkish draughts, three levels'], damaHow: ['Taş ileri ve yana gider. Yemek zorunlu, en çok taş yenen yol oynanır. Karşı sıraya varan taş dama olur ve düz hatta istediği kadar gider.', 'Pieces move forward and sideways. You must capture, always the way that takes the most. A piece reaching the far row becomes a king and flies along straight lines.'], mustEat: ['Yemek zorunlu', 'You must capture'], teketek: ['Birer dama kaldı, berabere', 'One king each, a draw'], uzadi: ['60 hamlede taş yenmedi, berabere', 'No capture in 60 moves, a draw'], man: ['taş', 'piece'], king: ['dama', 'king'],
    tavlaSub: ['3, 5 ya da 7 puana kadar', 'First to 3, 5 or 7 points'], tavlaHow: ['Zarı at, on beş pulunu evine taşı ve topla. Tek kalan pul kırılır. Rakip hiç toplayamadan bitirirsen mars: iki puan.', 'Roll, bring your fifteen checkers home and bear them off. A lone checker can be hit. Finish before your rival bears any off for a double game: two points.'],
    zar: ['Zar at', 'Roll'], noMove: ['Oynayacak yer yok', 'No legal move'], pass: ['Sırayı ver', 'Pass'], endTurn: ['Hamleyi bitir', 'End turn'], pips: ['kalan', 'pips'], point: ['hane', 'point'], bar: ['kırık pul', 'bar'], off: ['toplanan', 'borne off'], mars: ['Mars, iki puan', 'Double game, two points'], checkers: ['pul', 'checkers'],
    shop: ['Çay Dükkânı', 'Tea Shop'], shopNote: ['Kazandığın çayla alırsın, aldığın hep senindir. Kilitli ürünler satılmaz, onları level açar. Gerçek para yok.', 'Buy with the tea you win and keep it for good. Locked items are not for sale, levels unlock them. No real money.'], shop_masa: ['Masa', 'Table'], shop_coliez: ['Chat Coliez', 'Chat Coliez'], shop_sen: ['Sen', 'You'], shop_kedi: ['Kedi', 'Cat'], catName: ['İsmini değiştir', 'Change the name'], catNew: ['Kedinin adı', 'Name of the cat'], catSave: ['Kaydet', 'Save'], catNote: ['Chat Coliez\'in kedisi. Dokun, mırlasın.', 'Chat Coliez\'s cat. Touch it to hear it purr.'], treat_sut: ['Süt', 'Milk'], treat_tavuk: ['Tavuk', 'Chicken'], treat_mama: ['Mama', 'Cat food'], treat_balik: ['Balık', 'Fish'],
    raf_masa: ['Masa kumaşı ve ahşabı', 'Table cloth and wood'], raf_kart: ['Kart arkası', 'Card backs'], raf_tas: ['Taş takımı', 'Piece sets'], raf_zar: ['Zar', 'Dice'], raf_tuy: ['Tüy', 'Fur'], raf_tasma: ['Tasma', 'Collars'], raf_kedisapka: ['Kedi şapkası', 'Cat hats'], raf_minder: ['Minder', 'Cushions'], raf_sapka: ['Şapka', 'Hats'], raf_gozluk: ['Gözlük', 'Glasses'], raf_kiyafet: ['Kıyafet', 'Outfits'], raf_bardak: ['Çay bardağı', 'Tea glasses'], raf_unvan: ['Unvan', 'Titles'], raf_cerceve: ['Çerçeve', 'Frames'], raf_ses: ['Ses takımı', 'Sound sets'], raf_kutlama: ['Kazanma kutlaması', 'Winning celebration'],
    tier2: ['Nadir', 'Rare'], tier3: ['Destan', 'Epic'], tier4: ['Efsane', 'Legendary'], ok_win: ['Galibiyet', 'Wins'], ok_run: ['En uzun seri', 'Best streak'], ok_badge: ['Başarım', 'Badges'], ok_coll: ['Koleksiyon', 'Collection'], noTitle: ['Unvanın yok, dükkânda bekliyor', 'No title yet, one waits in the shop'],
    monthly: ['Aylık özet', 'Monthly summary'], monthHead: ['Neler yaptım', 'What I made'], monthFoot: ['Emek var bu işte', 'Made with hard work'], monthNone: ['Bu ay daha yeni başlıyor', 'This one is just getting started'], monthNote: ['Sayılar sana özeldir, kimseye gönderilmez.', 'The numbers are yours and are not sent to anyone.'], mVideo: ['Video', 'Videos'], mShorts: ['Shorts', 'Shorts'], mCover: ['Kapak', 'Covers'], mTime: ['Kurgulanan kayıt', 'Footage edited'], mRender: ['Render', 'Renders'], mCut: ['Atılan boşluk', 'Silence removed'], mRenderTime: ['Render süresi', 'Render time'], mPremiere: ['Premiere\'de geçen süre', 'Time in Premiere'], mVs: ['Geçen aya göre', 'Compared to last month'], mPart: ['Kaydın boş çıkan kısmı', 'Share of silence'], mWins: ['Oyunlarda galibiyet', 'Games won'], mins: ['dk', 'min'], hours: ['saat', 'h'],
    savePic: ['Resim olarak kaydet', 'Save as a picture'], picSaved: ['Kaydedildi', 'Saved'], picFail: ['Kaydedilemedi', 'Could not save'],
    levels: ['Leveller', 'Levels'], lv: ['Level', 'Level'], lv_oyun: ['Oyun leveli', 'Game level'], lv_is: ['Kurgu leveli', 'Editing level'], lvOyunNote: ['Oyun oynadıkça artar. Level arttıkça oyunlar ve başarımlar daha çok çay verir.', 'Grows as you play. Higher levels bring more tea from games and achievements.'], lvIsNote: ['Eklentiyle iş yaptıkça artar. Biten her iş çay getirir, levelin arttıkça daha çok.', 'Grows as you work with the panel. Every finished job brings tea, more at higher levels.'], lvNote: ['Bu ödüller satılmaz, yalnızca levelle açılır. Her level çay da getirir, ilerledikçe daha çok.', 'These rewards are not for sale, only levels unlock them. Every level also brings tea, more as you go.'], lvLeft: ['puan kaldı', 'points to go'], lvTop: ['Zirve!', 'The top!'], unlocked: ['Açıldı', 'Unlocked'], lvUp: ['Yeni level', 'Level up'], soundOn: ['Oyun sesleri açık', 'Game sounds on'], soundOff: ['Oyun sesleri kapalı', 'Game sounds off'],
    inUse: ['Kullanımda', 'In use'], useIt: ['Kullan', 'Use'], remain: ['kalır', 'left'], buyIt: ['Alayım mı?', 'Buy it?'], collection: ['Aldıkların', 'Your collection'], treat_cay: ['Çay ısmarla', 'Buy a tea'], treat_doner: ['Döner ısmarla', 'Buy a doner'], treat_simit: ['Simit ısmarla', 'Buy a simit'], treat_baklava: ['Baklava ısmarla', 'Buy baklava'], treated: ['kez ısmarladın', 'times so far'],
    tea: ['çay', 'tea'], badges: ['Başarımlar', 'Achievements'], bestRun: ['En uzun seri', 'Best streak'], run: ['Seri', 'Streak'], lvBonus: ['level payı', 'level bonus'], lvWin: ['kazanınca', 'on a win'], lvShare: ['Oyun kazancına katkısı', 'Adds to game winnings'], runBonus: ['seri payı', 'streak bonus'], common: ['Bütün masalar', 'All tables'], teaNote: ['Çayı oyun oynayarak, kurgu işi bitirerek ve level atlayarak kazanırsın. Gerçek para değildir.', 'You earn tea by playing, finishing editing jobs and levelling up. It is not real money.'],
    satrancSub: ['Üç seviye, beyaz ya da siyah', 'Three levels, white or black'], kolay: ['Kolay', 'Easy'], orta: ['Orta', 'Medium'], zor: ['Zor', 'Hard'], undo: ['Geri al', 'Undo'], newGame: ['Yeni oyun', 'New game'], sure: ['Emin misin?', 'Are you sure?'], promote: ['Piyon ne olsun?', 'Promote to'],
    mate: ['Mat', 'Checkmate'], stalemate: ['Pat, berabere', 'Stalemate, a draw'], fifty: ['50 hamle kuralı, berabere', 'Fifty-move rule, a draw'], repeat: ['Üç kez tekrar, berabere', 'Threefold repetition, a draw'], material: ['Mat edecek taş kalmadı, berabere', 'Not enough pieces to mate, a draw'],
    whitep: ['beyaz piyon', 'white pawn'], whiten: ['beyaz at', 'white knight'], whiteb: ['beyaz fil', 'white bishop'], whiter: ['beyaz kale', 'white rook'], whiteq: ['beyaz vezir', 'white queen'], whitek: ['beyaz şah', 'white king'],
    blackp: ['siyah piyon', 'black pawn'], blackn: ['siyah at', 'black knight'], blackb: ['siyah fil', 'black bishop'], blackr: ['siyah kale', 'black rook'], blackq: ['siyah vezir', 'black queen'], blackk: ['siyah şah', 'black king'],
    pistiSub: ['51, 101 ya da 151 puana kadar', 'First to 51, 101 or 151'], b21Sub: ['Çay puanıyla, gerçek para yok', 'Tea points only, no real money'], okeySub: ['Dört kişilik, 20 puandan', 'Four players, from 20 points'], p2: ['Şakir Usta', 'Master Sakir'], p3: ['Nuri Dayı', 'Uncle Nuri'], sortRun: ['Seri diz', 'Sort sets'], sortPair: ['Çift diz', 'Sort pairs'],
    pickTile: ['Ortadan çek ya da yandakini al', 'Draw or take the tile beside you'], throwTile: ['Bir taş at', 'Discard a tile'], won: ['kazandı', 'wins'], waits: ['oynuyor', 'is playing'], byPairs: ['çiftten', 'on pairs'], byOkey: ['okey atarak', 'by throwing the okey'], take: ['Al', 'Take'],
    half: ['Yarım oyun', 'In progress'], losses: ['mağlubiyet', 'losses'], opened: ['Hadi gel, masayı kurdum.', 'Come on, the table is set.'], begin: ['Başla', 'Play'], goOn: ['Kaldığın yerden sür', 'Continue'], restartGame: ['Baştan başla', 'Start over'], white: ['Beyaz', 'White'], black: ['Siyah', 'Black'], rule21: ['Blackjack 3:2 öder · Kurpiyer 17\'de durur', 'Blackjack pays 3:2 · Dealer stands on 17'],
    pistiHow: ['Yerdeki kartın aynısını at, topla. Yerde tek kart varken alırsan pişti: 10 puan. Vale her şeyi alır.', 'Match the top card to take the pile. Take a single card and it is a pişti: 10 points. A jack takes everything.'],
    b21How: ['21\'e en çok yaklaşan kazanır, geçen yanar. Yalnızca çay puanı, gerçek para yok.', 'Get as close to 21 as you can without going over. Tea points only, no real money.'],
    okeyHow: ['Çek, diz, at. Bütün taşların per ya da çift olunca son taşı ortaya bırak ve bitir.', 'Draw, arrange, discard. When every tile is in a set or a pair, drop the last one in the middle to finish.'],
    satrancHow: ['Seviyeni ve rengini seç. Takılırsan ipucu iste, pişman olursan geri al.', 'Pick a level and a colour. Ask for a hint when stuck, undo when you regret it.'], how: ['Nasıl oynanır?', 'How to play'], gotIt: ['Anladım', 'Got it'], menu: ['Oyunlar', 'Games'], close: ['Kapat', 'Close'], you: ['Sen', 'You'], coliez: ['Coliez', 'Coliez'], me: ['Chat Coliez', 'Chat Coliez'], score: ['Puan', 'Score'], wins: ['galibiyet', 'wins'],
    jobOn: ['İş sürüyor', 'Job running'], jobPaused: ['Duraklatıldı', 'Paused'], jobSteps: ['iş', 'steps'], jobVideos: ['video', 'videos'], jobLook: ['Panele dön, işe bak', 'Back to the panel, see the job'],
    jobDone: ['İş bitti, bak', 'The job is done, take a look'], jobAsks: ['Panel senden bir şey bekliyor, bak', 'The panel needs you, take a look'],
    deck: ['Deste', 'Deck'], pile: ['Yerde', 'Table'], next: ['Sonraki el', 'Next hand'], nextGame: ['Sonraki oyun', 'Next game'], newMatch: ['Yeni maç', 'New match'], youWon: ['Kazandın', 'You won'], iWon: ['Chat Coliez kazandı', 'Chat Coliez wins'], handOver: ['El bitti', 'Hand over'], draw: ['Berabere', 'Draw'],
    cardPts: ['Kart puanı', 'Card points'], most: ['Çok kart', 'Most cards'], pistiPts: ['Pişti', 'Pisti'], total: ['Toplam', 'Total'],
    hint: ['İpucu', 'Hint'], goal: ['Bitiş puanı', 'Play to'], insure: ['Sigorta yap', 'Insure'], noInsure: ['Gerek yok', 'No thanks'], insureAsk: ['Kurpiyerde as var. Sigorta ister misin?', 'The dealer shows an ace. Insurance?'],
    dealer: ['Kurpiyer', 'Dealer'], chips: ['Çay puanı', 'Tea points'], bet: ['Kaç puan?', 'How many points?'], hit: ['Kart al', 'Hit'], stand: ['Kal', 'Stand'], double: ['İkiye katla', 'Double'], split: ['Ayır', 'Split'], restart: ['Çayın bitti, bir demlik benden', 'Out of tea, this pot is on me'],
    win: ['Kazandın', 'Win'], lose: ['Kaybettin', 'Lose'], push: ['Berabere', 'Push'], bj: ['Blackjack 3:2', 'Blackjack 3:2'], bust: ['Yandı', 'Bust'],
    stock: ['Çek', 'Draw'], indicator: ['Gösterge', 'Indicator'], discard: ['At', 'Discard'], finish: ['Bitir', 'Finish'], show: ['Göstergeyi göster', 'Show indicator'], yourTurn: ['Sıra sende', 'Your turn'], thinking: ['Chat Coliez düşünüyor', 'Chat Coliez is thinking'],
    colorr: ['kırmızı', 'red'], colork: ['siyah', 'black'], colorm: ['mavi', 'blue'], colors: ['sarı', 'yellow'], fake: ['sahte okey', 'false okey'], wild: ['okey', 'okey'], empty: ['boş', 'empty'], hidden: ['kapalı kart', 'hidden card'],
    suits: ['maça', 'spades'], suith: ['kupa', 'hearts'], suitd: ['karo', 'diamonds'], suitc: ['sinek', 'clubs'],
  };
  const t = (key, lang) => (TEXT[key] ? TEXT[key][lang === 'en' ? 1 : 0] : key);

  // Sohbete yazilan oyun istegi -> 'pisti' | 'b21' | 'okey' | 'satranc' | 'menu' | ''. Yalnizca mesajin tamami buysa
  const LEAD = '(?:(?:aga|kanka|reis|coliez|hadi|haydi|gel|bi|bir|iki|el|biraz|benimle|seninle|şöyle) )*';
  const TAIL = '(?: (?:mı|mi|be|ya|aga|kanka|hadi|hemen))*';
  const PLAY = '(?:oyna(?:yalım|ylm|yak|r mısın|rmısın|mak istiyorum|mak isterim)?|aç(?:sana|ar mısın)?|atalım|çevirelim|oynayalim|oynıyalım)';
  // "okey" ve "oyun" tek basina gunluk soz: oyun icin fiil de gerekir
  const ASK = [['pisti', 'pi[şs]ti', '?'], ['b21', 'blackjack|black jack|yirmi ?bir', '?'], ['okey', 'okey', ''], ['satranc', 'satran[çc]', '?'], ['tavla', 'tavla', '?'], ['dama', 'dama', ''], ['menu', 'oyun|bir şeyler|kart oyunu', '']].map(([id, name, may]) => [id, new RegExp(`^${LEAD}(?:${name})(?: ${PLAY})${may}${TAIL}$`)]);
  const ASK_EN = /^(?:(?:let'?s )?play (?:a )?(pi[sş]ti|blackjack|black jack|21|okey|chess|tavla|backgammon|draughts|checkers|game|cards)|(pi[sş]ti|blackjack|chess|tavla|backgammon|draughts|checkers))$/;
  function wants(text) {
    const s = String(text || '').toLocaleLowerCase('tr').replace(/[?!.,]+/g, ' ').replace(/\s+/g, ' ').trim(), e = String(text || '').toLowerCase().replace(/\u2019/g, "'").replace(/[?!.,]+/g, ' ').replace(/\s+/g, ' ').trim();
    if (/^(?:aylık özet(?:imi|i)?|ay sonu özeti(?:mi)?)(?: (?:aç|göster))?$/.test(s) || /^(?:open |show )?(?:my )?monthly summary$/.test(e)) return 'ozet';
    if (new RegExp(`^${LEAD}21 ${PLAY}${TAIL}$`).test(s)) return 'b21';
    const hit = ASK.find((a) => a[1].test(s));
    if (hit) return hit[0];
    const m = ASK_EN.exec(e);
    if (!m) return '';
    const n = m[1] || m[2];
    return /^pi/.test(n) ? 'pisti' : /tavla|backg/.test(n) ? 'tavla' : /draug|check/.test(n) ? 'dama' : /^black|21/.test(n) ? 'b21' : n === 'okey' ? 'okey' : n === 'chess' ? 'satranc' : 'menu';
  }
  const api = { say, lines, BANKS, BUSY, TEXT, t, wants };
  root.ACOLAF = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
