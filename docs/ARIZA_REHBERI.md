# Coliez Studio: arıza rehberi

Bu belge, projeyi hiç görmemiş bir yapay zekâ ya da geliştirici için yazıldı. Bir gece "hata aldım" mesajı gelirse buradan başla. Yapının tamamı [GELISTIRICI.md](GELISTIRICI.md) içinde; burada yalnızca **arıza çıkınca ne yapılacağı** var.

## 1. Bir dakikada tanış

- **Ne bu?** Adobe Premiere Pro'nun içinde açılan bir panel. Oyun videosu çeken birinin işini yapar: sessizlikleri keser, küfrü kapatır, altyazı yazar, Shorts ve kapak çıkarır, başlık ve açıklama yazar. "Chat Coliez" adlı yerel sohbet, sesli arama, küçük oyunlar ve bir kedi de var.
- **İnternete bağlı mı?** Hayır. Yapay zekâ modelleri kullanıcının bilgisayarında çalışır. Hesap ya da anahtar yoktur. İnternet yalnızca kurulum, güncelleme, logo ve kanal bilgisi için gerekir.
- **Üç parça:**

| Parça | Nerede | Dili | Ne yapar |
|---|---|---|---|
| Panel | `index.html`, `js/`, `css/` | JavaScript (Chrome 99, Node açık) | Düğmeler, akış, alt programları başlatma |
| Premiere köprüsü | `jsx/host.jsx`, `jsx/tools.jsx` | ExtendScript, **yalnızca ES3** | Timeline'ı okur ve değiştirir |
| İş motorları | `scripts/` | Python, PowerShell 5.1 | Konuşma tanıma, yazı modeli, kapak çizimi, kurulum |

- **Klasör hem canlı kurulumdur hem git deposu.** `%APPDATA%\Adobe\CEP\extensions\ColiezAutoCut` içinde yaptığın değişiklik, panel yeniden açılınca kullanıcının karşısına çıkar. Yarım iş bırakma.

## 2. Hata gelince sırayla yap

1. **Kullanıcının verisini koru.** Premiere projesi, videolar ve ayarlar silinmez, taşınmaz. Kesim bozulduysa Premiere'de Ctrl+Z ve panelin aldığı yedek sequence (Project panelinde adında "Copy" ya da "Kopya" olan) durur.
2. **Kaydı oku, tahmin etme.** Bölüm 3'teki dosyalar. Son hata satırından **yukarı** doğru git: ilk hata asıl nedendir, sonrakiler çoğu zaman onun sonucudur.
3. **Hangi parça?** Bölüm 4'teki tablodan mesajı bul. Yoksa mesajın bir parçasını `js/`, `jsx/`, `scripts/` içinde ara. Hata satırındaki `dosya.js:satır` doğru yeri gösterir.
4. **Ne değişti?** `git log --oneline -15` ve `git status`. Dün çalışıyordu, bugün çalışmıyorsa ya kod değişti ya dışarısı: Premiere güncellendi, ekran kartı sürücüsü değişti, disk doldu, antivirüs dosya sildi.
5. **Hatayı yeniden üret** ve onu yakalayan bir test yaz (`tests/`). Test düzeltmeden önce kırmızı, sonra yeşil olmalı.
6. **En küçük düzeltmeyi yap.** Başka yeri "güzelleştirme".
7. **Bütün testleri çalıştır** (bölüm 6). Biri bile kırmızıysa yayınlama.
8. **Kullanıcıya sade anlat:** ne bozuktu, ne yaptın, şimdi ne yapması gerek. Denemediğin şeye "düzeldi" deme.

**Acil çıkış:** yeni sürüm bozuksa önce geri dön, sonra araştır:

```powershell
powershell -ExecutionPolicy Bypass -File "$env:APPDATA\Adobe\CEP\extensions\ColiezAutoCut\scripts\update-extension.ps1" -Rollback
```

Panel iki kez üst üste açılamazsa bunu kendisi de yapar (`js/boot.js`). Bozuk işaretlenen sürüm bir daha kurulmaz; düzeltmeyi hep **yeni sürüm numarasıyla** çıkar.

### Bilgisayara erişimin yoksa (yalnızca sohbet penceresiysen)

Komut çalıştıramaz, dosya göremezsin; görmüş gibi yapma. Kullanıcıdan **tek tek** iste:

1. Panelde Diğer > Ayarlar içindeki "Hata dosyası hazırla" düğmesine basıp çıkan dosyayı sohbete atması (e-posta adresleri kendiliğinden gizlenir).
2. Hata ekranının görüntüsü.
3. Gerekirse kayıtta adı geçen kaynak dosya. Depo herkese açık: `github.com/imcoliez/coliez-studio`.

Düzeltmeyi "şu dosyada şu satırı bul, şununla değiştir" diye, tek parça ve kopyalanabilir ver. Önce dosyanın kopyasını aldır. İlk deneyeceği şey her zaman kod değil, bölüm 5'teki basit adımlar olsun.

## 3. Kayıtlar nerede?

| Ne | Yol |
|---|---|
| Panelin günlüğü (en önemlisi) | `Belgeler\Coliez Studio\log.txt`, eskisi `log_eski.txt`. Saatler UTC'dir, Türkiye saati için 3 ekle |
| Tek tuşla hata raporu | `Masaüstü\Coliez Studio\Hata kayıtları\` |
| Kurulum günlüğü | `Belgeler\Coliez Studio\kurulum_log.txt` |
| Yapay zekâ parçalarının durumu | `%LOCALAPPDATA%\ColiezAutoCut\runtime\ai_status.json` |
| Kurulum sınavının sonucu | `%LOCALAPPDATA%\ColiezAutoCut\runtime\exam.json` |
| Etkin Python ve ffmpeg | aynı klasörde `python.txt`, `ffmpeg.txt` (öncekiler `*.prev.txt`) |
| Sorunlu işaretlenen sürümler | aynı klasörde `bad.json` |
| Panel ayarlarının yedeği | `%LOCALAPPDATA%\ColiezAutoCut\ayar\` (`ayarlar.json`, `ayarlar.onceki.json`, `ayarlar.eski.json`) |
| Kullanıcının aldığı yedek yüklenmeden önceki hâl | `%LOCALAPPDATA%\ColiezAutoCut\ayar\yedek_oncesi.json` (Ayarlar sayfasındaki "Yüklemeden önceki hâline dön" bunu geri koyar) |

## 4. Belirti, neden, çözüm

### Panel ve Premiere

| Belirti | Olası neden | Ne yapmalı |
|---|---|---|
| Panel menüde yok ya da bembeyaz | Premiere büyük sürüm atladı, imzasız eklenti izni yeni CSXS sürümünde yok | `HKCU\Software\Adobe\CSXS.<sürüm>` altında `PlayerDebugMode` = `"1"` (metin). `Kur.bat` ya da kurulum exe'si bunu kendisi yazar; önce onu çalıştırt |
| Panel açılıyor ama düğmeler ölü | JavaScript yüklenirken hata | Hata raporunun başındaki `[error]` satırı. Söz dizimi hatası mı diye `node --check js/dosya.js` |
| `EvalScript error.` | `host.jsx` içinde ES3 dışı yazım ya da Premiere o an meşgul | jsx'te `let`, `const`, `=>`, `map`, `trim`, şablon yazı var mı bak. Premiere'de açık pencere varsa kapattır |
| `TypeError: undefined is not an object` | Premiere bir klip ya da track için boş değer döndürdü (iç içe sequence, çevrimdışı medya, boş track) | jsx'te o satırdaki değer kullanılmadan önce var mı diye bakılsın |
| "Başka bir sequence açılmış" | İş sürerken kullanıcı başka sequence'a geçti | Hata değil, koruma. Kaldırma. İş baştan başlatılır |
| "Timeline ... değişmiş" | Analizden sonra elle düzenleme yapıldı | Koruma. Analiz yeniden yapılır |
| `ResizeObserver loop limit exceeded` | Chrome'un zararsız uyarısı | Yok say |
| Ayarlar sıfırlandı | Premiere ya da temizlik programı panel kaydını sildi | `js/ayar.js` yedekten yükler; yüklemediyse `ayar\` içindeki dosyalara bak, **üstlerine yazma** |

### Yapay zekâ ve ekran kartı

| Belirti | Olası neden | Ne yapmalı |
|---|---|---|
| Her yapay zekâ işi çok yavaş, "Windows ekran kartının belleğini şişirmiş" | Windows'un masaüstü programı (`dwm.exe`) bellek sızdırdı ya da Chrome, Discord, oyun kartı doldurdu | Projeyi kaydet, bilgisayarı yeniden başlat. Kod hatası değil. Model o sırada küçülerek açılır (`scripts/vram.py`) |
| İş sürerken yapay zekâ birkaç saniye duraklayıp devam ediyor | Oyun ya da tarayıcı ekran kartını doldurdu (500 MB'tan az boş yer kaldı); yazı modeli yer açmak için küçülerek yeniden açıldı | Hata değil. Çok sık oluyorsa öteki programı kapat. Kod: `scripts/llm.py` (`watch_room`, `refit`), `scripts/vram.py` (`CRAMPED`) |
| Yazı modeli hiç açılmıyor | Sürücü güncellemesi, silinen dosya, antivirüs | `ai_status.json`. Kurulum exe'sini yeniden çalıştırmak yalnızca eksik ya da bozuk parçayı indirir |
| Açıklama adımı dakikalarca aynı yazıda | Çoğu zaman yavaş, takılı değil | `llama-server.exe` açık mı bak; adresinde `/slots` içindeki `n_decoded` artıyorsa çalışıyordur |
| "Kapak yapay zekâsı kurulu değil" | İsteğe bağlı parça kurulmamış ya da kart 4 GB'tan küçük | `ai_status.json` içinde `paint`: `space` yer yok, `net` internet, `card` kart küçük, `gpu` denemede çalışmadı |
| Bilgisayar ağırlaşıyor, ekran donuyor | Kartta aynı anda iki model | **En ciddi arıza.** Aynı anda tek model kuralı bozulmuş demektir. `js/studio.js` içindeki `llm` sırasını atlayan yeni bir çağrı ara. Kartta en az 720 MB boş kalmalı |
| "faster-whisper çalışmadı" | Python ortamı bozuk | Panelde "Programı denetle, eksikse kur". `python.txt` içindeki yol gerçekten var mı bak |

### Kesim, ses, altyazı

| Belirti | Olası neden | Ne yapmalı |
|---|---|---|
| Kelimenin başı ya da sonu yutuldu | Eşik ya da dolgu | `js/dsp.js`, `scripts/quiet.py`. Şüphede kalan ses **kesilmez**: bu kuralı bozma |
| Sansür yanlış yerde | Zaman hesabı kaydı | Ses noktaları **medya zamanıyla** yazılır, timeline zamanıyla değil |
| Altyazıda söylenmeyen söz | Modelin uydurması | `js/subtrust.js`. `initial_prompt` ve `hotwords` ekleyerek çözmeye çalışma: konuşma kaybettiriyor, denendi |
| Shorts başlığı yarım cümle | Emin olunmayan söz altyazıdan atıldı, kalan parça başlık oldu (2.1.5'te düzeldi) | `js/shortscore.js` içindeki `bestSentence`: `heard` süzgeçten önceki sözlerdir, sözü atılan cümle elenir |
| Yazıda uydurma sözcük ("araçı", "mücadesi") | Yazı modeli yanlış yazdı, aynı model denetlerken görmedi | `scripts/text_tools.py` içindeki `spelling` listesine **yalnızca kesin yanlış** olan kökü ekle, `tests/test_text_tools.py` ile sına |
| Altyazı ya da Shorts dosyası yok | Disk dolu, yol çok uzun, dosya başka programda açık | Boş yere bak; log'daki ffmpeg'in son satırını oku |

### Kanal, internet, güncelleme

| Belirti | Olası neden | Ne yapmalı |
|---|---|---|
| Kanal bulunamadı, istatistik boş | YouTube sayfasını değiştirdi | `scripts/channel_info.py`, `channel_stats.py`. `ytdlp_run.py` yeni yt-dlp'yi kendisi dener. Son bilinen değerler gösterilir, iş durmaz |
| Logo gelmiyor | Kaynak site kapandı | Kapak logosuz çıkar. `js/logo-finder.js` içine ikinci kaynak ekle |
| Bağlantılar eskidi | Adres değişti | Yalnızca `baglantilar.json` düzenlenir, yeni sürüm gerekmez |
| "Güncelleme var" düşmüyor | Sürüm dosyaları eksik | GitHub sürümünde `version.json` ve `ColiezAutoCut-update.zip` var mı bak |
| Güncelleme "imza" hatası | Paket imzasız ya da sonradan değiştirilmiş | Paketi `tools/release.py` ile yeniden üret. İmza denetimini **asla** kapatma |

## 5. Koda dokunmadan önce denenecekler

1. Paneli kapatıp aç.
2. Projeyi kaydet, Premiere'i kapatıp aç.
3. Bilgisayarı yeniden başlat (ekran kartı belleğini boşaltır, en çok işe yarayan budur).
4. Diskte en az 20 GB boş yer var mı bak.
5. Panelde "Programı denetle, eksikse kur".
6. Panelde "Her şeyi dene": her özelliği küçük bir işle dener, bozuk olanı söyler.
7. `ColiezStudioKurulum.exe` dosyasını yeniden çalıştır. Ayarları silmez, yalnızca eksikleri indirir.

## 6. Güvenli düzeltme ve test

```powershell
node --test (Get-ChildItem tests\*.test.js).FullName
```

```powershell
Get-ChildItem tests\test_*.py | ForEach-Object { python -X utf8 -I $_.FullName }
```

Panel açılmadan önce söz dizimi denetimi `tests/syntax.test.js` içindedir. Paneli dışarıdan incelemek için depo kökündeki `.debug` dosyası (git'e girmez) 8099 kapısını açar; `http://localhost:8099` adresinde Chrome geliştirici araçları gelir.

Bozulmaması gereken kurallar:

- Kesim kelime yutmaz, sansür kaymaz.
- Ekran kartında aynı anda tek model çalışır.
- Yeni Türkçe yazının İngilizcesi `js/i18n.js` içine eklenir, yoksa test kırılır.
- `scripts/*.ps1` PowerShell 5.1 ile çalışır ve UTF-8 BOM'lu kalır; BOM giderse Türkçe harfler bozulur ve betik çöker.
- `js/boot.js` küçük ve bağımsız kalır: panel bozulunca kurtaran odur.
- Modelin yazdığına güvenilmez, her çıktı koddaki denetimden geçer.
- Bir testi "geçsin diye" silme ya da gevşetme.
- Hesap, anahtar ya da ücretli servis isteyen çözüm ekleme.

## 7. Yayınlama

Adımlar [GELISTIRICI.md bölüm 6](GELISTIRICI.md) içinde. Unutulan yerler: sürüm numarası `CSXS/manifest.xml` (iki yer), `js/main.js`, `index.html`, `installer/app.manifest` ve `installer/Kurulum.cs` (iki yer) içinde değişir. Sıra: testler, commit, push, `tools/release.py`, `installer/build.ps1`, `gh release create`. Beş dosyanın beşi de yüklenir. Sonra indirilen dosyaların özeti `SHA256SUMS.txt` ile karşılaştırılır ve bir önceki sürümden güncelleme denenir.

İmza anahtarı bu depoda **yoktur** ve olmamalıdır. Anahtar yoksa yeni sürüm imzalanamaz; kullanıcıdan yedeğini iste, denetimi gevşeten bir "çözüm" üretme.
