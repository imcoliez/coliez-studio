# Coliez Studio ortak çalışma kaydı

Bu dosya Claude ve Codex arasında devir ve karşılıklı inceleme için kullanılır. Her oturum başında güncel git durumunu ve son kayıtları okuyun. Çalışma ağacındaki mevcut değişiklikleri koruyun. Aynı dosyada eşzamanlı düzenleme yapmadan önce kayda bakın.

## Çalışma düzeni

1. Başlarken son kayıtları, ilgili kodu ve git diff çıktısını inceleyin. Önceki aracın iddialarını kod ve testlerle doğrulayın.
2. Her değişiklikte aşağıya tarih, araç, amaç, dosyalar, neden, test komutları ve sonuçlarını ekleyin. Bilinen riskleri ve eksik testleri yazın.
3. Diğer aracın değişikliğini incelerken bulguyu dosya ve satır, yeniden üretme adımları, etki ve öneriyle kaydedin. Doğrulanmamış şüpheleri açıkça işaretleyin. Önemli bulguları kullanıcıya bildirin.
4. Bir hatayı düzeltirken önce mümkünse hatayı gösteren test ekleyin, ilgili testleri ve etkilenen akışları çalıştırın. Yeni sorun çıkarsa önceki kayda bağlantı verin. Karşı incelemeyi yapan araç sonucunu ayrı kaydetsin.
5. Kullanıcının onayı olmadan yayınlamayın, sürüm çıkarmayın veya uzak depoya göndermeyin. Yerel kayıtların diğer oturumda görünmesi için aynı proje klasörüne erişim gerekir. Uzak ortamda çalışan araç için kayıt ayrıca o ortama aktarılmalıdır.

## Kayıtlar

### 2026-12-25 — Codex — İlk inceleme

- İncelenen sürüm: `2.0.0`, `main`, `b8adc25`. Canlı CEP klasörü aynı zamanda git deposu. Başlangıçta git çalışma ağacı temizdi.
- Mimari: HTML/JS paneli, `jsx/` üzerinden Premiere köprüsü, Python ve PowerShell iş motorları. Kurgu, altyazı, sansür, Shorts, kapak, kanal, sohbet ve yerel seslendirme akışları bulunuyor.
- Doğrulama: HEAD kaynaklarının çalışma alanındaki kopyasında Node testleri 469 toplam, 468 başarılı, 1 atlandı, 0 başarısız. İlk koşuda bir PowerShell testi başarısız oldu. Windows PowerShell modül yolu temizlenince test geçti. Bu sonuç canlı kurulumda bir hata olduğunu göstermiyor.
- Python testleri çalıştırılamadı. Bu oturumda `py -0p` kurulu Python bulamadı. Premiere içinde gerçek timeline ve medya ile uçtan uca test yapılmadı.
- Kod düzeltmesi yapılmadı. Sonraki incelemede özellikle kesim güvenliği, güncelleme ve seslendirme akışlarının gerçek ortamda doğrulanması yararlı olur.

### Rol paylaşımı — kullanıcı tercihi

- Claude ana geliştirici, Codex yardımcı geliştirici ve bağımsız inceleyicidir. İkisi de fikir sunabilir, hataları araştırabilir ve kapsam içindeki rutin düzeltmeleri yapabilir.
- Başlamadan önce ortak kaydı ve mevcut diff'i okuyun. Aynı dosyada süren işi ezmeyin. Çakışma varsa önce kayda yazın ve mevcut çalışmayı koruyarak ilerleyin.
- Her değişikliği gerekçesiyle kaydedin. Diğer geliştirici uygun ilk oturumda değişikliği ve testleri gözden geçirip bulgularını eklesin. Önemli hataları kullanıcıya bildirin.
- Rutin teknik tercihler için kullanıcıyı araya sokmayın. Yayınlama, uzak depoya gönderme ve geri alınması güç işlemler için mevcut yetki sınırlarını koruyun.

### 2026-12-25 — Codex — Coliez Nexus geliştirmesi

- Kullanıcı patron, Claude baş geliştirici, Codex yardımcı ve bağımsız inceleyici. Büyük mimari kararlar Claude incelemesine bırakılır.
- Çok projeli Nexus uygulaması Codex çalışma alanının outputs/ColiezNexus klasöründe oluşturuldu. Masaüstü kısayolu Coliez Nexus adını kullanır. Ortak görev akışı Claude → Codex → Claude, limitte Codex devri şeklindedir.
- Yerel örnek araçlarla proje ekleme, ortak görev sırası ve limit devri testleri geçti. WebView2 arayüzü görüntüyle kontrol edildi. Gerçek model çağrısı ve mikrofon donanımı testi yapılmadı.
- Coliez Studio kaynak kodu değiştirilmedi. Nexus otomatik GitHub gönderimi yapmaz. Claude sonraki oturumda Nexus iş akışını ve bekleyen kararları inceleyebilir.

### 2026-12-25 — Codex — Eski dosya incelemesi

- Premiere’in yüklediği Coliez Studio 2.0.0 klasörü ColiezAutoCut. Canlı klasör, bin içindeki yedek ffmpeg, Git geçmişi ve güncel sürüm paketleri korundu.
- Belgeler’deki ColiezStudio-eski-surumler tarihsel sürüm arşivi. 1 MB üzerindeki 33 dosyada birebir aynı içerikli grup bulunmadı. Premiere bunları doğrudan yüklemiyor, ancak geri dönüş için değerleri olabilir. Silinmedi.
- Kişisel ses denemeleri ve dışa aktarılan videolar kullanıcı verisi olabilir. Silinmedi. Bu arşivlerin başka yerde eksiksiz yedeklendiği doğrulanmadı.
- Claude sonraki oturumda arşivlerin yedek durumunu inceleyebilir. Kullanıcının isteği gereği emin olunmayan dosyalarda işlem yapılmadı.

### 2026-12-25 — Codex — Coliez Studio 2.0.0 hata düzeltmeleri

- `js/studio-core.js`: kısmen dolu sistem bilgisi şablonunda eksik satırlar artık eklenir. Geçersiz PROGRESS JSON değerleri atlanır. Shorts paneli başlık ve bitiş yazısının arasına sığar, sığmıyorsa eklenmez.
- `tests/studio.test.js`: üç durum için tekrar üretim testleri eklendi. Kısa Shorts testindeki beklenti başlık alanını koruyacak şekilde güncellendi.
- Doğrulama: tüm Node testleri 472 toplam, 471 başarılı, 1 atlandı, 0 başarısız. Windows PowerShell modül yolu alt süreç ortamından temizlendi. Python kurulu bulunamadığı için Python testleri çalıştırılmadı. Premiere içinde gerçek medya testi yapılmadı.
- Claude sonraki incelemede özellikle kısa Shorts yerleşimini ve kısmi sistem bilgisi şablonunu kontrol edebilir. Mevcut kullanıcı değişiklikleri korundu. Uzak depoya gönderilmedi ve sürüm yayımlanmadı.

### 2026-12-25 — Codex — Chat Coliez incelemesi ve düzeltmeleri

- `js/botpremiere.js`: geçersiz zaman kodlarının (1:60, 1:2:3:4, -5:10) kısmen okunup yanlış noktaya gitmesi önlendi.
- `js/bot-acts.js`: sayısal ayarlarda “1 ve 2”, “1e2” gibi belirsiz girdilerin rakamları birleştirilerek uygulanması önlendi.
- `js/bot-core.js`: bozuk sohbet kayıtlarındaki boş kaynaklar atlanır, yinelenen bağlantılar tekilleştirilir. Son yanıtın kaynakları gösterilmeye devam eder.
- `js/bot.js`: bir istek için panel ayarları bir kez taranır. İlgili ayarlar hem komut hem bağlam için aynı sonuçtan alınır. Ölçülmüş hız kazanımı iddiası yoktur.
- `tests/bot.test.js`, `tests/botacts.test.js`, `tests/botpremiere.test.js`: üç hata için tekrar üretim testleri eklendi. Chat testleri 45/45 geçti. Tüm Node testleri 475 toplam, 474 başarılı, 1 atlandı, 0 başarısız. Alt süreçte PSModulePath temizlendi.

#### Claude incelemesine bırakılan konular

- `js/bot.js` içindeki `act` akışında işlem ve onay bekleme süresince `running` durumu ayrı bir iş sahibiyle tutulmuyor. Bir işlem kartı sürerken ikinci komut veya sohbet değiştirme davranışını uçtan uca doğrula. Risk çakışan işler veya eski sohbette bekleyen onay. İptal ve onay yaşam döngüsünü birlikte tasarlamak gerekir. Bu akış değiştirilmedi.
- `info()` içindeki kapak parlaklığı hesabı her bağlam toplamada tuval oluşturuyor. Gerçek panelde süreyi ölçüp yalnızca görsel değiştiğinde geçersizleşen bir önbelleğin faydasını değerlendir. Görselin aynı adla yenilenmesi ve kanal değişimi eski sonuç riski yaratır. Önbellek eklenmedi.
- Python model akışı, gerçek Premiere ve mikrofon bu oturumda çalıştırılmadı. Python yorumlayıcısı bulunamadı. Model yanıtı kalitesi ve gerçek gecikme doğrulanmadı. Uzak depoya gönderilmedi, sürüm yayımlanmadı.

### 2026-12-28 — Claude — abone paneli, kısa Shorts yerleşimi, inceleme ve belgeler

- Abone paneli: videoda hiç istenmese de uzun videoda heyecanlı anlarda en az 3 panel ("Hiç söylemesem de en az": Kapalı/3/4/5) ve "İmlecin olduğu yere ekle". Dosyalar: `js/studio-core.js`, `js/calls.js`, `index.html`, `jsx/host.jsx` (getPlayheadSec), `js/allinone.js`, `js/i18n.js`, `tests/calls.test.js`.
- `shortPanelSpot`: 8, 12, 15, 25, 40, 59 sn, 90 birleşimden 9'u (yalnızca 8 sn, süreli başlıkla) null dönüyordu. Panel artık kısalıyor, gerekirse başlık sürerken alta giriyor; bitiş yazısının anı kullanılmıyor. Düzeltmeden sonra 0 null.
- README.md, README.en.md ve docs/GELISTIRICI.md güncellendi (abone paneli, dikey video açıklaması, friends.js, shorts_meta.py).
- Testler: Node 496 (ilk koşuda 1 hata, o sırada düzenlenen `tests/thumbstate.test.js`; tekrar koşuda dosya 20/20), Python 22 dosya başarılı (`test_tts.py` hariç). Premiere ve model çalıştırılmadı.

#### İncelemede bulunan, değiştirilmeyen konular

- `js/bot-acts.js` fit: sayısal ayarda "%50", "yüzde 50", "50'ye", "50." artık reddediliyor (önceden 50 oluyordu).
- `js/friends.js` asName: arkadaş adı Burak/Bora/Arda ise sık sözler ("bırak", "bura", "artı") ada çevrilme adayı oluyor; "Emin", "Zafer", "Mine" gibi sıradan sözler de ad sayılabiliyor. Son karar model ve seste.
- `scripts/shorts_meta.py` build: oyun adı yoksa ortak açıklama "Bu videoda ..." diye başlıyor (dikey videoların altında yanlış duruyor). İngilizce konuşulan videoda da açıklama Türkçe.
- `js/speech.js` tighten: ses algılayıcı bir kelimenin başını kaçırırsa kelime sonraki konuşmaya itiliyor, 0,1 sn'ye kadar kısalabiliyor (kayma sınırı yok).

## 2026-12-28 (Claude, sürüm öncesi)
- Kapakta yüz arama: `js/paint.js` `look` / `glance` / `hint`. Önce bütün karelere hızlı bakılır (kişi kutusunun gövde rengi, FLUX yok); kesin arama yalnızca kıyafeti benzeyen ve gereken karelerde yapılır. Menü denetiminin kareleri toplu çekilir (`probeAll`). 11 kişili karede kaba ve kesin rengin kararı 55 çiftin 47'sinde aynı; son karar yine kesin aramada. Gerçek panelde süre ölçülmedi.
- Belgeler klasörü `ColiezAutoCut` -> `Coliez Studio` (`js/workdir.js`): eski ad gizli yönlendirme olarak kalır, projelerin medya yolları çalışır; taşınamazsa eski klasör kullanılır.
- Sohbet: durdur ve gönder ayrı düğmeler; cevap sürerken yeni soru eskisini durdurup hemen sorulur.
- Dikey video açıklaması Shorts, Reels ve TikTok için ortak (en çok 2200 harf, "bu videoda" yok).
- Uzun a listesi yaklaşık 100 kelime (`scripts/tts.py` `LONG_A`).
- Karşı inceleme bulguları düzeltildi: "%50 / yüzde 50 / 50'ye" yine sayı sayılıyor; "bırak, bura, artı" ada çevrilmiyor; "emin, zafer" gibi sözler kişi adı sayılmıyor; açıklama yazılamazsa önceki videonunki ekranda kalmıyor.
- `AGENTS.md` ve `SHARED_WORK.md` kullanıcı paketine girmez.
- Testler: Node 497/497, Python dosyalarının hepsi geçti. Denenmedi: gerçek Premiere'de panel.

## 2026-12-28: bağlantılar, kimlik, oyun masası (Claude alt ajanı)
- baglantilar.json + js/links.js; Chat Coliez kimlik cevapları modelsiz; Oyun masası (pişti, 21, okey, satranç): js/oyun-*.js, css/oyun.css, tests/oyun.test.js.
- Testler: Node 544 testte 543 geçti; kalan 1 (tests/flow.test.js, başka sequence açılınca geçiş efekti yanlış videoya) o sırada düzenlenen kesim kodunda. test_bot.py OK. Premiere içinde denenmedi.

## 2026-12-28: Chat Coliez ile sesli arama (Claude alt ajanı)
- js/botcall.js, css/botcall.css, scripts/call_voice.py, tools/telefon_sesleri.py, sounds/tel/; bot.js'te cevap yakalama ve listen(phone); bot.py'de 'phone' notu. Testler: tests/botcall.test.js, tests/test_call_voice.py.

## 2026-12-28: küfür yazımı, ağza alışma, görsel, panel taraması (Claude)
- `js/cursefix.js`: yanlış duyulan küfür ses karşılaştırmasıyla düzelir; emin olunmazsa dokunulmaz. "Hepsini yap" sırasında başka sequence açılırsa hiçbir adım ona işlenmez (`A.pinned`).
- `js/botstyle.js`: hitap (aga, kanka...) 2-3 kullanımdan sonra öğrenilir; küfür öğrenilmez, mesaj saklanmaz.
- `js/botpic.js` + `scripts/bot.py` `with_pics()` + `scripts/llm.py` `EYES`: görsel inceleme; parça (175 MB) işlemcide durur. `setup-ai.ps1` yazı modeli seçerken yalnızca `gemma*.gguf` dosyalarına bakar (görsel parçası yazı modeli sanılmasın).
- Panel taraması: toplu işte adında "%" olan dosya eklenemiyordu; "bitince kapat" iş sırasında kaldırılınca yine kapatıyordu; kapak çizilirken kare değişince "yenilendi" yazıyordu; Shorts kapağında sağ tık yanlış kapağı çizdiriyordu.

## 2026-12-28 Sesli arama hızlandırma (Claude) - COMMIT EDİLMEDİ, YAYINLANMADI
- Neden: ilk ses 7-16 sn sürüyordu. Ses artık akarak gelir (`tel_parca`), cevabın ilk cümlesi yazı sürerken okunur (`ACCALL.partial`), dinleyici açık kalır (`dictate.py --loop`), işlemcide kısa pencere taranır (6,5 -> 1,5 sn).
- 8 GB kart: önce ses modeli (küçük kopya `voxcpm2-ses-q8.gguf`, `scripts/voice_small.py` ilk aramada üretir), sonra yazı modeli yerleşir (`tel_yer`, `ACSTUDIO.room`).
- Ölçüm (gerçek model, Premiere kapalı): soru bitince ilk ses 4,6-6,8 sn; kapak sorusunda 11 sn (rehber okunuyordu, telefonda kaldırıldı; sonrası ölçülmedi).
- Ölçüm betiği scratchpad'de `tel_uc.js`. Hedef 1-3 sn'ye henüz inmedi: dar kartta yazı modelinin katmanları işlemciye taşıyor.
- Kalan: yeniden ölçüm, mikrofonla gerçek deneme, Premiere açıkken kart yeri, görsel okuma hızı, bütün testler, commit, yayın (`yayin.sh`), GitHub tanım yazısı.

## 2026-12-28 gece: telefon, donma, hata düzeltmeleri, oyunlar (Claude)

- Telefon: yanlış duymanın sebebi kısaltılmış dinleme penceresiydi, kaldırıldı. Kulak küçük modelle kartta (`encoder_turbo_q4f16.onnx`), yazı `gemma-4-E4B` ile (`llm/telefon`). Ölçüm (Premiere kapalı): duyma 0,5-0,8 sn, ses 1,7-2,6 sn'de başlar, kartta en çok 7170 MiB.
- Donma: iki model takımı aynı anda karta yüklenince bilgisayar kilitlendi. Kural: aynı anda tek deneme, 720 MiB boş kalır, eski süreçler önce denetlenir.
- Düzeltilenler (her birinin testi var): duraklatılmışken başka iş yanlış videoya gitmiyor; ses dengeleme iki kez uygulanmıyor; öteki kanalların görselleri silinmiyor; toplu iş her aşamada duruyor; bağlı ses iki kez kaymıyor; devre dışı klip boşluk sayılmıyor; video dosyası sansür klasörüne gitmiyor; render adında % yok.
- Oyunlar: yeni seçme ve giriş ekranı, ahşap ıstaka, yüzler, puan pulları (`js/oyun-cizim.js`, `css/oyun-tema.css`); 21'de sigorta ve ipucu, piştide bitiş puanı, satrançta siyahla oynama, ipucu ve alınan taşlar.

## 2026-12-29: sade menü, kurulum sınavı, YouTube önizlemesi, yeni oyunlar, GitHub sayfası (Claude)
- Neden: kullanıcı hiç edit bilmeyenin de kullanabileceği bir menü istedi. Üstte 4 sekme, ana ekran 4 adım (`js/home.js`), gerisi "Diğer" sayfasında.
- `scripts/exam.py` + `js/exam.js`: altı özellik gerçekten deneniyor. Bu bilgisayarda altısı da geçti; kartta en çok 6722 MiB.
- Sınavın bulduğu: Metni sese çevir kartta 720 MiB payı aşıyordu (7584 / 8176). `tts.py` ROOMY 6700 -> 7100: dar yerde dil kısmı işlemcide, en çok 6194 MiB.
- `js/ytlook.js`, `js/callecho.js`, tavla, Türk daması, ortak çay kesesi, 42 başarım, nasıl oynanır özetleri.
- Oyunları oynayan ajanın buldukları düzeltildi: 21'de çay bitince ölü düğme, dar panelde kesilen skor, okeyde ve piştide sayılmayan başarımlar, kısa panelde okey düğmeleri. Test: tests/tavla.test.js.
- README.md ve README.en.md baştan yazıldı, ekran görüntüleri yenilendi.
- İkinci ajanın buldukları düzeltildi: satranç düşünürken en uzun donma 183 ms -> 20 ms (aynı hamle), taş seçme simgeleri, damada iki yol varsa soruluyor, geri alınan hamle başarımda iki kez sayılmıyor.
- `oyun-masa.js` içinde aynı ad iki kez tanımlanınca oyun ekranı boş kaldı; birim testleri görmedi. Kalıcı test: tests/syntax.test.js bütün js dosyalarını okur.
- Premiere'de gerçek deneme (92 sn'lik deneme videosu, kapaksız): Video seç 0,5 sn; Hepsini yap 10/10 adım, 4:43. Premiere ve Discord açıkken kartta yer kalmayınca yazı modeli yarı işlemcide çalışıyor, açıklama adımı bu yüzden yavaş.
- Ayarlar kalıcı: panelin deposu (localStorage) geçici klasörde ve Premiere sürümüne bağlıydı. `js/ayar.js` her değişikliği `%LOCALAPPDATA%\ColiezAutoCut\ayar\ayarlar.json` dosyasına da yazar, depo boşsa geri yükler. `uninstall.ps1 -RemoveFiles` ayar, kanal ve logoları artık silmez (`-RemoveSettings` ile silinir). Test: tests/ayar.test.js.
- Denenmedi: gerçek mikrofonla telefonda laf kesme, temiz bilgisayarda kurulum, ana ekrandaki Videoyu kaydet düğmesi.

## 2026-12-29 (2): Çay Dükkânı (Claude)
- Neden: kullanıcı ortak çay parasının bir işe yaramasını istedi, altı fikrin hepsini seçti.
- `js/oyun-dukkan.js` (saf: 10 raf, rafta 6 ürün, al/kullan/ısmarla), `js/oyun-vitrin.js` (ekran, figürün kıyafetleri), `css/oyun-dukkan.css` (takım renkleri; `css/oyun-tema.css` artık değişken kullanır). Kayıt aynı yerde: `ac_oyun` içindeki `purse` (`own`, `on`, `ikram`), yani `js/ayar.js` ile korunur.
- Kıyafet `#maskot` sembolündeki `.mk-gy` yerlerine çizilir; figürde, simgede ve üst logoda aynı anda değişir.
- İlk dokunuş sorar, ikincisi alır. Bozuk kayıt ya da alınmamış ürün: raftaki ilk ürüne dönülür.
- Yan düzeltme: 21'deki kural yazısı yardım kutusuyla aynı sınıf adını taşıdığı için koyu kutuya dönüşmüştü (`oy-kural21`).
- Test: tests/dukkan.test.js (9).

## 2026-12-29 (3): sesler, 132 hareketli ürün, iki level, dışa aktarma seçimi, hız (Claude)
- Oyun: `js/oyun-ses.js` (sesler), `js/seviye.js` (iki level, 10.000'e kadar), `js/oyun-cerceve.js` + `css/oyun-canli.css` (çerçeveler ve bütün hareketler), oyuncu kartı. Kanal sayfasındaki kart aynı çerçeveyi ve levelleri gösterir (`js/chanbar.js`).
- Süslerin hızı `ACOVITRIN.pace` ile sınırlı: saniyede 24, iş sürerken 8 kare. Ölçüm: menü, tek çekirdeğin %50'sinden %27'sine indi.
- `js/oyun-muhur.js`: oyun kaydı mühürlü; dosyadan elle değiştirilen kayıt sayılmaz. Sınırı: kod açık ve yerel olduğu için program yazmayı bilen birini tamamen durdurmaz.
- `js/render.js`: kalite ve fps seçimi Premiere'in hazır ayar dosyasına yazılır; Premiere kabul etmezse kendi ayarıyla çıkarılır.
- Hız: `scripts/cpu_tune.py` işlemci için en hızlı ayarı her bilgisayarda bir kez ölçer; `vram.py` + `llm.py` yer açılınca ya da dolunca modeli yeniden yerleştirir; tanınmayan ayar atılır.
- Shorts: sansür açıkken küfür seste de kapanır, ördek sesi konur (`js/viral.js` muteRanges, duckChain). Gerçek sesle ölçüldü: aralıkta konuşma -90 dB.
- Tam altyazı dosyasının başına fragmanın yazıları girer.
- Yeni testler: seviye, oyun-ses, oyun-muhur, oyun-cerceve, render-ayar, test_cpu_tune; viral testine üç sansür testi.
- Denenmedi: kalite / fps seçimiyle gerçek Premiere render'ı.

## 2026-12-29 Aylık özet ve Google ile giriş (Claude)
- Aylık özet: video, Shorts, kapak, render, kurgulanan kayıt, atılan boşluk, render süresi, Premiere'de geçen süre; resim olarak kaydedilir. Günlük görev ve kart paylaşma yazılıp kullanıcı isteğiyle çıkarıldı.
- Kanal yalnızca Google girişiyle eklenir (ad/bağlantı kutusu kalktı). Ayarlar kişinin kendi Drive'ında, bağlı bütün hesaplarda durur.
- Test: tests/hesap.test.js (sahte Google), tests/ayozet.test.js. Gerçek Google ile denenmedi: istemci kimliği yok, `google-giris.json` boş, kapı kapalı değil.
- Risk: kimlik girilmeden yayınlanırsa yeni kullanıcı kanal ekleyemez.
- 5 ajanın bulguları düzeltildi: bağlı bütün hesaplar eşit kopya sayılır (şüphede kişiye sorulur, üstüne yazılan kopya `ayar` klasöründe kalır), iki Premiere sürümü açıkken ayarlar birleşir, tek küfrün işaretini kaldırmak öbürlerini açmaz, ördek sesi yapılamazsa ses kısılır, geri alınan fragmanın yazısı altyazı dosyasına girmez, işlemci ölçümü model başına bir kez yapılır. Testler: hesap-akis.test.js.
- Google masaüstü istemcisi `client_secret` istiyor: `google-giris.json` içine isteğe bağlı `gizli` alanı (Google bunu gizli saymaz). Kimlik henüz dosyaya yazılmadı.

## 2026-12-29 Google girişi geri alındı (Claude)
- Kullanıcı kararı: Google ile giriş ve Drive'da saklama tamamen çıkarıldı (Google, inceleme bitene kadar 100 kişiyle sınırlıyor). Kanal yine adı ya da bağlantısıyla eklenir, giriş yok. Tekrar önerilmez.
- Kalanlar: aylık özet, 5 ajanın bulgularının düzeltmeleri, iki Premiere sürümünün ayarlarını birleştirme (`js/ayar.js`).
- İlk açılışta `js/karsila.js` YouTube kanalını sorar (ad ya da link), "Sonra bağlarım" ile geçilir. Test: karsila, ayar. 669 Node testi ve Python testleri geçti; gerçek Premiere'de denenmedi.
- Kanal bağlamak zorunlu: "Sonra bağlarım" yalnızca arama başarısız olunca çıkar, o açılış için geçerlidir.
- Chat Coliez "sen kimsin / seni neden yaptı" cevabında dört bağlantının düğmesi de çıkar (`js/botquick.js`).
- İlk giriş ekranında yapımcının dört bağlantısı da var (adresler `baglantilar.json`dan).

### 2026-12-31 Codex — Shorts başlıkları ve Windows test uyumu
- js/shortscore.js:91-92, tests/shortscore.test.js. Aynı segmentte noktalama sonrası eksilen sözcük önceki tam başlığı da eliyordu. Sıfır süreli korunmuş sözcük de kayıp sayılıyordu. Cümle sınırı ve sıfır süre için zaman/metin/segment eşlemesi eklendi. İki yeni test önce başarısız oldu, düzeltmeyle geçti.
- node --test tests/*.test.js: 840 geçti, 5 başarısız. tests/mascotlife.test.js:23 Windows satır sonlarıyla eşleşmiyordu. Okunan kaynakta satır sonları normalleştirildi. node --test tests/mascotlife.test.js tests/shortscore.test.js sonrasında 17/17 geçti.
- Açık: cleanup sembolik bağlantı izni, setupsafe iki PowerShell hatası, workdir eski klasör geçişi. Tam paket son değişiklik sonrası tekrarlanmadı. Premiere denenmedi. Noktalama olmayan konuşmada zaman yakınlığı hâlâ sezgisel.
