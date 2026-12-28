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
