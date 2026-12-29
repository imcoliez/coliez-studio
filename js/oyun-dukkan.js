// Cay dukkani: oyunlarda kazanilan cayla alinanlar, yalnizca levelle acilanlar ve Chat Coliez'e ismarlananlar. Saf; ekrani oyun-vitrin.js'te.
// Gercek para yoktur. Her rafta 20 urun (4 x 5, butun raflar esit): ilki herkesindir, 15'i cayla alinir, son 4'u satilmaz (oyun ya da kurgu leveli acar).
(function (root) {
  'use strict';
  const V = root.ACSEVIYE || (typeof require === 'function' ? require('./seviye.js') : null);
  // [kimlik, fiyat, TR, EN] ya da [kimlik, 0, TR, EN, level turu, level]
  const RAF = {
    masa: [['mavi', 0, 'Gece Mavisi', 'Midnight Blue'], ['yesil', 100, 'Kahvehane Yeşili', 'Coffeehouse Green'], ['bordo', 200, 'Demli Bordo', 'Strong Tea Red'], ['mor', 350, 'Erguvan', 'Judas Tree Purple'], ['ceviz', 600, 'Ceviz Oda', 'Walnut Room'], ['buz', 1000, 'Buzul', 'Glacier'],
      ['kum', 1500, 'Çöl Kumu', 'Desert Sand'], ['komur', 2200, 'Mangal Kömürü', 'Charcoal'], ['gun', 3000, 'Gün Batımı', 'Sunset'],
      ['orman', 3800, 'Çam Ormanı', 'Pine Forest'], ['lavanta', 4600, 'Lavanta Tarlası', 'Lavender Field'], ['sahil', 5500, 'Sahil Gecesi', 'Night Beach'],
      ['zeytin', 6500, 'Zeytinlik', 'Olive Grove'], ['gulkurusu', 7500, 'Gül Kurusu', 'Dusty Rose'], ['turkuaz', 8500, 'Turkuaz Çini', 'Turquoise Tile'], ['sehir', 10000, 'Neon Şehir', 'Neon City'],
      ['sampiyon', 0, 'Şampiyon Masası', 'Champion Table', 'oyun', 5], ['kurgu', 0, 'Kurgu Masası', 'Editing Desk', 'is', 5], ['volkan', 0, 'Volkan', 'Volcano', 'is', 120], ['galaksi', 0, 'Galaksi', 'Galaxy', 'oyun', 500]],
    kart: [['klasik', 0, 'Klasik', 'Classic'], ['kareli', 100, 'Piknik Örtüsü', 'Picnic Cloth'], ['bardak', 200, 'İnce Belli', 'Tea Glass'], ['gece', 350, 'Yıldızlı Gece', 'Starry Night'], ['cini', 600, 'İznik Çinisi', 'Iznik Tile'], ['altin', 1000, 'Altın Varak', 'Gold Leaf'],
      ['nazar', 1500, 'Nazar Boncuğu', 'Evil Eye Bead'], ['balik', 2200, 'Balık Pulu', 'Fish Scale'], ['kilim', 3000, 'Kilim', 'Kilim Rug'],
      ['mozaik', 3800, 'Mozaik', 'Mosaic'], ['sakura', 4600, 'Kiraz Çiçeği', 'Cherry Blossom'], ['devre', 5500, 'Devre Kartı', 'Circuit Board'],
      ['dalga', 6500, 'Dalgalar', 'Waves'], ['petek', 7500, 'Bal Peteği', 'Honeycomb'], ['puantiye', 8500, 'Puantiye', 'Polka Dots'], ['yaprak', 10000, 'Tropik Yaprak', 'Tropical Leaf'],
      ['sampiyon', 0, 'Şampiyon Kartı', 'Champion Card', 'oyun', 10], ['film', 0, 'Film Şeridi', 'Film Strip', 'is', 10], ['kraliyet', 0, 'Kraliyet', 'Royal', 'oyun', 130], ['isik', 0, 'Kuzey Işığı', 'Northern Lights', 'is', 750]],
    tas: [['klasik', 0, 'Klasik', 'Classic'], ['ahsap', 100, 'Ahşap', 'Wooden'], ['nane', 200, 'Nane', 'Mint'], ['mermer', 350, 'Mermer', 'Marble'], ['kehribar', 600, 'Kehribar', 'Amber'], ['altin', 1000, 'Altın ve Gece', 'Gold and Night'],
      ['gul', 1500, 'Gül Kuvars', 'Rose Quartz'], ['deniz', 2200, 'Deniz Camı', 'Sea Glass'], ['menekse', 3000, 'Menekşe', 'Violet'],
      ['yesim', 3800, 'Yeşim', 'Jade'], ['mercan', 4600, 'Mercan', 'Coral'], ['safir', 5500, 'Safir', 'Sapphire'],
      ['cikolata', 6500, 'Çikolata', 'Chocolate'], ['oniks', 7500, 'Oniks', 'Onyx'], ['turkuaz', 8500, 'Turkuaz', 'Turquoise'], ['seftali', 10000, 'Şeftali', 'Peach'],
      ['yakut', 0, 'Yakut', 'Ruby', 'oyun', 20], ['neon', 0, 'Neon', 'Neon', 'is', 20], ['ay', 0, 'Ay Taşı', 'Moonstone', 'is', 140], ['elmas', 0, 'Elmas', 'Diamond', 'oyun', 1000]],
    zar: [['klasik', 0, 'Beyaz', 'White'], ['gece', 50, 'Gece', 'Night'], ['nar', 100, 'Nar', 'Pomegranate'], ['nane', 200, 'Nane', 'Mint'], ['buz', 350, 'Buz', 'Ice'], ['altin', 700, 'Altın', 'Gold'],
      ['mor', 1200, 'Mürdüm', 'Damson'], ['bal', 1800, 'Bal', 'Honey'], ['gul', 2500, 'Gül', 'Rose'],
      ['karpuz', 3200, 'Karpuz', 'Watermelon'], ['sedef', 4000, 'Sedef', 'Mother of Pearl'], ['lav', 5000, 'Lav Taşı', 'Lava Rock'],
      ['cikolata', 6000, 'Çikolata', 'Chocolate'], ['turkuaz', 7000, 'Turkuaz', 'Turquoise'], ['akide', 8000, 'Akide Şekeri', 'Hard Candy'], ['zumrut', 9500, 'Zümrüt', 'Emerald'],
      ['ates', 0, 'Ateş', 'Fire', 'oyun', 30], ['kurgu', 0, 'Zaman Çizgisi', 'Timeline', 'is', 30], ['galaksi', 0, 'Galaksi', 'Galaxy', 'oyun', 160], ['kara', 0, 'Kara Delik', 'Black Hole', 'is', 1500]],
    sapka: [['yok', 0, 'Şapkasız', 'No Hat'], ['kasket', 150, 'Kasket', 'Flat Cap'], ['bere', 250, 'Yönetmen Beresi', 'Director\'s Beret'], ['asci', 400, 'Dönerci Şapkası', 'Doner Chef Hat'], ['fotr', 700, 'Fötr', 'Fedora'], ['hasir', 1000, 'Hasır Şapka', 'Straw Hat'], ['tac', 1500, 'Taç', 'Crown'],
      ['silindir', 2200, 'Silindir', 'Top Hat'], ['korsan', 3000, 'Korsan', 'Pirate Hat'],
      ['kovboy', 3800, 'Kovboy', 'Cowboy'], ['parti', 4600, 'Parti Külahı', 'Party Hat'], ['buyucu', 5500, 'Büyücü', 'Wizard'],
      ['fes', 6500, 'Püsküllü Fes', 'Tasselled Fez'], ['baret', 7500, 'Baret', 'Hard Hat'], ['viking', 8500, 'Viking', 'Viking'], ['astronot', 10000, 'Astronot', 'Astronaut'],
      ['defne', 0, 'Defne Tacı', 'Laurel Crown', 'oyun', 40], ['klaket', 0, 'Klaket', 'Clapperboard', 'is', 40], ['ejder', 0, 'Ejder Boynuzu', 'Dragon Horns', 'is', 180], ['hale', 0, 'Işık Halkası', 'Halo', 'oyun', 2000]],
    gozluk: [['yok', 0, 'Gözlüksüz', 'No Glasses'], ['yuvarlak', 100, 'Yuvarlak', 'Round'], ['kemik', 200, 'Kemik Çerçeve', 'Thick Frame'], ['uc', 350, '3D Sinema', '3D Cinema'], ['gunes', 600, 'Güneş Gözlüğü', 'Sunglasses'], ['monokl', 900, 'Monokl', 'Monocle'],
      ['kalp', 1400, 'Kalpli', 'Hearts'], ['yildiz', 2000, 'Yıldızlı', 'Stars'], ['kayak', 2800, 'Kayak Gözlüğü', 'Ski Goggles'],
      ['kedigoz', 3500, 'Kedi Gözü', 'Cat Eye'], ['dalgic', 4300, 'Dalgıç', 'Diver'], ['gokkusagi', 5200, 'Gökkuşağı', 'Rainbow'],
      ['pilot', 6200, 'Pilot', 'Aviator'], ['yarim', 7200, 'Yarım Çerçeve', 'Half Rim'], ['neon', 8200, 'Neon', 'Neon'], ['buharli', 9500, 'Buharlı Çağ', 'Steampunk'],
      ['piksel', 0, 'Piksel', 'Pixel', 'oyun', 50], ['renk', 0, 'Renk Odası', 'Colour Suite', 'is', 50], ['lazer', 0, 'Lazer Göz', 'Laser Eyes', 'oyun', 220], ['vizor', 0, 'Gelecek Vizörü', 'Future Visor', 'is', 2500]],
    kiyafet: [['yok', 0, 'Sade', 'Plain'], ['papyon', 100, 'Papyon', 'Bow Tie'], ['atki', 200, 'Atkı', 'Scarf'], ['onluk', 350, 'Çaycı Önlüğü', 'Tea Man\'s Apron'], ['kravat', 600, 'Kravat', 'Tie'], ['yelek', 900, 'Yelek', 'Waistcoat'],
      ['zincir', 1400, 'Altın Zincir', 'Gold Chain'], ['forma', 2000, '10 Numara Forma', 'Number 10 Shirt'], ['smokin', 2800, 'Smokin', 'Tuxedo'],
      ['pelerin', 3500, 'Süper Pelerin', 'Super Cape'], ['hawaii', 4300, 'Tatil Gömleği', 'Holiday Shirt'], ['cepken', 5200, 'Sırmalı Cepken', 'Embroidered Vest'],
      ['hirka', 6200, 'Örgü Hırka', 'Knit Cardigan'], ['deri', 7200, 'Deri Ceket', 'Leather Jacket'], ['kimono', 8200, 'Kimono', 'Kimono'], ['astronot', 9500, 'Uzay Giysisi', 'Space Suit'],
      ['madalya', 0, 'Şampiyon Madalyası', 'Champion Medal', 'oyun', 75], ['kartlik', 0, 'Yönetmen Kartı', 'Director\'s Pass', 'is', 75], ['kral', 0, 'Kral Kürkü', 'Royal Fur', 'is', 240], ['zirh', 0, 'Altın Zırh', 'Golden Armour', 'oyun', 3000]],
    bardak: [['ince', 0, 'İnce Belli', 'Tea Glass'], ['yaldiz', 100, 'Yaldızlı', 'Gilded'], ['kupa', 200, 'Kurgucu Kupası', 'Editor\'s Mug'], ['fincan', 350, 'Porselen Fincan', 'Porcelain Cup'], ['termos', 600, 'Termos', 'Flask'], ['demlik', 1000, 'Demliğin Kendisi', 'The Whole Teapot'],
      ['limon', 1500, 'Limonlu Çay', 'Tea with Lemon'], ['cezve', 2200, 'Bakır Cezve', 'Copper Coffee Pot'], ['ayran', 3000, 'Köpüklü Ayran', 'Frothy Ayran'],
      ['salep', 3800, 'Tarçınlı Salep', 'Cinnamon Salep'], ['serbet', 4600, 'Vişne Şerbeti', 'Cherry Sherbet'], ['semaver', 5500, 'Semaver', 'Samovar'],
      ['kahve', 6500, 'Köpüklü Kahve', 'Turkish Coffee'], ['limonata', 7500, 'Limonata', 'Lemonade'], ['boza', 8500, 'Leblebili Boza', 'Boza with Chickpeas'], ['hindistan', 10000, 'Hindistan Cevizi', 'Coconut'],
      ['odul', 0, 'Şampiyon Kupası', 'Champion Cup', 'oyun', 100], ['rolik', 0, 'Film Makarası', 'Film Reel Cup', 'is', 100], ['iksir', 0, 'Sihirli İksir', 'Magic Potion', 'oyun', 260], ['sonsuz', 0, 'Sonsuz Çay', 'Endless Tea', 'is', 4000]],
    unvan: [['yok', 0, 'Unvansız', 'No Title'], ['cirak', 50, 'Çırak', 'Apprentice'], ['mudavim', 200, 'Müdavim', 'Regular'], ['usta', 500, 'Masa Ustası', 'Table Master'], ['reis', 1000, 'Kahvehane Reisi', 'Coffeehouse Chief'], ['baron', 2500, 'Çay Baronu', 'Tea Baron'],
      ['kont', 3200, 'Döner Kontu', 'Count Doner'], ['agir', 4000, 'Ağır Abi', 'The Big Boss'], ['padisah', 5000, 'Çay Padişahı', 'Sultan of Tea'],
      ['bey', 6000, 'Render Beyi', 'Lord of Render'], ['kaptan', 7000, 'Masa Kaptanı', 'Table Captain'], ['imparator', 8500, 'Demlik İmparatoru', 'Teapot Emperor'],
      ['sadrazam', 10000, 'Çay Sadrazamı', 'Tea Vizier'], ['profesor', 11500, 'Okey Profesörü', 'Okey Professor'], ['sihirbaz', 13000, 'Kurgu Sihirbazı', 'Editing Wizard'], ['yildiz', 15000, 'Kanalın Yıldızı', 'Channel Star'],
      ['sampiyon', 0, 'Masaların Şampiyonu', 'Champion of Tables', 'oyun', 150], ['kurgu', 0, 'Kurgu Ustası', 'Master Editor', 'is', 150], ['hakan', 0, 'Bozkırın Hakanı', 'Khan of the Steppe', 'is', 800], ['efsane', 0, 'Yaşayan Efsane', 'Living Legend', 'oyun', 5000]],
    cerceve: [['klasik', 0, 'Klasik', 'Classic'], ['bronz', 100, 'Bronz', 'Bronze'], ['gumus', 250, 'Gümüş', 'Silver'], ['altin', 500, 'Altın', 'Gold'], ['zumrut', 900, 'Zümrüt', 'Emerald'], ['alev', 1800, 'Alev', 'Flame'],
      ['okyanus', 2400, 'Okyanus', 'Ocean'], ['ametist', 3200, 'Ametist', 'Amethyst'], ['pembe', 4000, 'Pembe İnci', 'Pink Pearl'],
      ['kristal', 5000, 'Buz Kristali', 'Ice Crystal'], ['sakura', 6000, 'Kiraz Dalı', 'Cherry Branch'], ['gunes', 7500, 'Güneş', 'Sun'],
      ['sarmasik', 9000, 'Sarmaşık', 'Ivy'], ['kabuk', 10500, 'Deniz Kabuğu', 'Seashell'], ['neon', 12000, 'Neon', 'Neon'], ['ay', 14000, 'Ay Işığı', 'Moonlight'],
      ['yildirim', 0, 'Yıldırım', 'Lightning', 'oyun', 200], ['kurgu', 0, 'Oynatma Kafası', 'Playhead', 'is', 200], ['ejder', 0, 'Ejderha', 'Dragon', 'oyun', 900], ['isik', 0, 'Kuzey Işığı', 'Northern Lights', 'is', 6000]],
    ses: [['klasik', 0, 'Klasik', 'Classic'], ['kadife', 100, 'Kadife', 'Velvet'], ['ahsap', 250, 'Ahşap', 'Wooden'], ['mermer', 500, 'Mermer', 'Marble'], ['teneke', 900, 'Teneke', 'Tin'], ['plak', 1400, 'Eski Plak', 'Old Record'],
      ['cam', 2000, 'Cam', 'Glass'], ['atari', 2800, 'Atari Salonu', 'Arcade'], ['kutu', 3600, 'Müzik Kutusu', 'Music Box'],
      ['bambu', 4500, 'Bambu', 'Bamboo'], ['su', 5500, 'Su Altı', 'Underwater'], ['robot', 6500, 'Robot', 'Robot'],
      ['davul', 7500, 'Davul', 'Drum'], ['kristal', 8500, 'Kristal', 'Crystal'], ['gramofon', 9500, 'Gramofon', 'Gramophone'], ['kalimba', 11000, 'Kalimba', 'Kalimba'],
      ['can', 0, 'Altın Çan', 'Golden Bell', 'oyun', 250], ['kurgu', 0, 'Kurgu Odası', 'Editing Room', 'is', 250], ['salon', 0, 'Büyük Salon', 'Grand Hall', 'is', 700], ['uzay', 0, 'Uzay', 'Outer Space', 'oyun', 8000]],
    kutlama: [['konfeti', 0, 'Konfeti', 'Confetti'], ['cay', 100, 'Çay Yağmuru', 'Tea Rain'], ['yildiz', 250, 'Yıldız Yağmuru', 'Star Shower'], ['kart', 500, 'Kart Yağmuru', 'Card Rain'], ['zar', 900, 'Zar Yağmuru', 'Dice Rain'], ['gul', 1400, 'Gül Yaprakları', 'Rose Petals'],
      ['kar', 2000, 'Kar Taneleri', 'Snowflakes'], ['altin', 2800, 'Altın Yağmuru', 'Gold Rain'], ['doner', 3600, 'Döner Yağmuru', 'Doner Rain'],
      ['kalp', 4500, 'Kalp Yağmuru', 'Heart Rain'], ['simit', 5500, 'Simit Yağmuru', 'Simit Rain'], ['pati', 6500, 'Pati Yağmuru', 'Paw Rain'],
      ['yaprak', 7500, 'Sonbahar Yaprağı', 'Autumn Leaves'], ['balon', 8500, 'Balonlar', 'Balloons'], ['baklava', 9500, 'Baklava Yağmuru', 'Baklava Rain'], ['nota', 11000, 'Nota Yağmuru', 'Music Notes'],
      ['havai', 0, 'Havai Fişek', 'Fireworks', 'oyun', 300], ['film', 0, 'Klaket Yağmuru', 'Clapper Rain', 'is', 300], ['tac', 0, 'Taç Yağmuru', 'Crown Rain', 'oyun', 1200], ['nova', 0, 'Süpernova', 'Supernova', 'is', 10000]],
    tuy: [['sarman', 0, 'Sarman', 'Ginger'], ['tekir', 100, 'Tekir', 'Tabby'], ['duman', 200, 'Duman', 'Smoky'], ['komur', 350, 'Kömür', 'Coal'], ['pamuk', 600, 'Pamuk', 'Cotton'], ['kahve', 900, 'Türk Kahvesi', 'Turkish Coffee'],
      ['smokin', 1400, 'Smokinli', 'Tuxedo Cat'], ['siyam', 2000, 'Siyam', 'Siamese'], ['alaca', 2800, 'Üç Renkli', 'Calico'],
      ['seftali', 3500, 'Şeftali', 'Peach'], ['lila', 4300, 'Lila', 'Lilac'], ['gokkusagi', 5200, 'Gökkuşağı Kedisi', 'Rainbow Cat'],
      ['krem', 6200, 'Kremalı', 'Cream'], ['gumus', 7200, 'Gümüş Tekir', 'Silver Tabby'], ['bengal', 8200, 'Bengal', 'Bengal'], ['cilek', 9500, 'Çilekli', 'Strawberry'],
      ['sampiyon', 0, 'Altın Aslan', 'Golden Lion', 'oyun', 15], ['kurgu', 0, 'Kurgu Mavisi', 'Editing Blue', 'is', 15], ['ates', 0, 'Ateş Kedisi', 'Fire Cat', 'is', 110], ['galaksi', 0, 'Galaksi Kedisi', 'Galaxy Cat', 'oyun', 1500]],
    tasma: [['yok', 0, 'Tasmasız', 'No Collar'], ['kirmizi', 50, 'Kırmızı Tasma', 'Red Collar'], ['mavi', 100, 'Mavi Tasma', 'Blue Collar'], ['can', 200, 'Çıngıraklı', 'With a Bell'], ['papyon', 350, 'Papyonlu', 'Bow Tie'], ['fular', 600, 'Fular', 'Bandana'],
      ['nazar', 1000, 'Nazar Boncuklu', 'Evil Eye'], ['inci', 1600, 'İnci Kolye', 'Pearls'], ['altin', 2400, 'Elmaslı Altın', 'Gold and Diamond'],
      ['kalp', 3100, 'Kalpli Tasma', 'Heart Collar'], ['kar', 3900, 'Kar Tanesi', 'Snowflake'], ['mikrofon', 4800, 'Sunucu Mikrofonu', 'Host Microphone'],
      ['yonca', 5800, 'Dört Yapraklı', 'Lucky Clover'], ['pati', 6800, 'Pati Künyesi', 'Paw Tag'], ['atki', 7800, 'Örgü Atkı', 'Knit Scarf'], ['ay', 9000, 'Hilal', 'Crescent'],
      ['madalya', 0, 'Kedi Madalyası', 'Cat Medal', 'oyun', 25], ['klaket', 0, 'Klaketli', 'Clapperboard', 'is', 25], ['bros', 0, 'Kraliyet Broşu', 'Royal Brooch', 'oyun', 170], ['kuyruklu', 0, 'Kuyruklu Yıldız', 'Comet', 'is', 1000]],
    kedisapka: [['yok', 0, 'Şapkasız', 'No Hat'], ['bere', 100, 'Minik Bere', 'Tiny Beret'], ['kasket', 200, 'Minik Kasket', 'Tiny Cap'], ['asci', 350, 'Minik Aşçı', 'Tiny Chef'], ['hasir', 600, 'Minik Hasır', 'Tiny Straw Hat'], ['fotr', 900, 'Minik Fötr', 'Tiny Fedora'],
      ['silindir', 1400, 'Minik Silindir', 'Tiny Top Hat'], ['korsan', 2000, 'Kedi Korsan', 'Pirate Cat'], ['tac', 2800, 'Kedi Tacı', 'Cat Crown'],
      ['kovboy', 3500, 'Kovboy Kedi', 'Cowboy Cat'], ['parti', 4300, 'Minik Külah', 'Tiny Party Hat'], ['buyucu', 5200, 'Büyücü Kedi', 'Wizard Cat'],
      ['fes', 6200, 'Minik Fes', 'Tiny Fez'], ['baret', 7200, 'Usta Kedi', 'Builder Cat'], ['viking', 8200, 'Viking Kedi', 'Viking Cat'], ['astronot', 9500, 'Astronot Kedi', 'Astronaut Cat'],
      ['defne', 0, 'Minik Defne', 'Tiny Laurel', 'oyun', 60], ['klaket', 0, 'Minik Klaket', 'Tiny Clapper', 'is', 60], ['ejder', 0, 'Ejder Kedi', 'Dragon Cat', 'is', 280], ['hale', 0, 'Melek Kedi', 'Angel Cat', 'oyun', 2500]],
    minder: [['mavi', 0, 'Mavi Minder', 'Blue Cushion'], ['kirmizi', 50, 'Kırmızı Minder', 'Red Cushion'], ['cimen', 100, 'Çimenlik', 'Grass'], ['kareli', 250, 'Piknik Örtüsü', 'Picnic Cloth'], ['bulut', 500, 'Bulut', 'Cloud'], ['kilim', 900, 'Kilim', 'Kilim Rug'],
      ['hasir', 1400, 'Hasır Sepet', 'Wicker Basket'], ['simit', 2000, 'Simit Yatak', 'Simit Bed'], ['kadife', 2800, 'Kadife Minder', 'Velvet Cushion'],
      ['karpuz', 3500, 'Karpuz Minder', 'Watermelon Cushion'], ['donut', 4300, 'Çilekli Donut', 'Strawberry Donut'], ['gece', 5200, 'Yıldızlı Gece', 'Starry Night'],
      ['kalp', 6200, 'Kalpli Minder', 'Heart Cushion'], ['pizza', 7200, 'Pizza', 'Pizza'], ['havuz', 8200, 'Su Yatağı', 'Water Bed'], ['gul', 9500, 'Gül Bahçesi', 'Rose Garden'],
      ['taht', 0, 'Kedi Tahtı', 'Cat Throne', 'oyun', 90], ['makara', 0, 'Film Makarası', 'Film Reel', 'is', 90], ['ay', 0, 'Ay Minderi', 'Moon Cushion', 'oyun', 320], ['bulutsu', 0, 'Bulutsu', 'Nebula', 'is', 3000]],
  };
  const BOLUM = { masa: ['masa', 'kart', 'tas', 'zar'], coliez: ['sapka', 'gozluk', 'kiyafet', 'bardak'], kedi: ['tuy', 'tasma', 'kedisapka', 'minder'], sen: ['unvan', 'cerceve', 'ses', 'kutlama'] };
  const IKRAM = { cay: 10, simit: 30, doner: 60, baklava: 100, sut: 10, mama: 15, balik: 40, tavuk: 60 };
  const IKRAM_YER = { coliez: ['cay', 'simit', 'doner', 'baklava'], kedi: ['sut', 'mama', 'balik', 'tavuk'] };
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const list = (slot) => (has(RAF, slot) ? RAF[slot] : []).map(([id, price, tr, en, kind, level]) => ({ slot, id, price, name: [tr, en], lock: kind ? { kind, level } : null }));
  const item = (slot, id) => list(slot).find((x) => x.id === id) || null;
  const open = (w, x) => (x.lock ? V.level(w, x.lock.kind) >= x.lock.level : !x.price || w.own.indexOf(x.slot + ':' + x.id) >= 0);
  const owns = (w, slot, id) => { const x = item(slot, id); return !!x && open(w, x); };
  // Takili urun; kayit bozuksa ya da urun alinmamissa raftaki ilk (bedava) urun
  const worn = (w, slot) => { const id = has(w.on, slot) ? w.on[slot] : ''; return owns(w, slot, id) ? id : list(slot)[0].id; };
  const use = (w, slot, id) => (owns(w, slot, id) ? Object.assign({}, w, { on: Object.assign({}, w.on, { [slot]: id }) }) : null);
  // Alir ve hemen takar. Cay yetmiyorsa, zaten aliniyorsa, urun yoksa ya da yalnizca levelle aciliyorsa null
  function buy(w, slot, id) {
    const x = item(slot, id);
    if (!x || x.lock || owns(w, slot, id) || w.tea < x.price) return null;
    return use(Object.assign({}, w, { tea: w.tea - x.price, own: w.own.concat(slot + ':' + id) }), slot, id);
  }
  function treat(w, kind) {
    if (!has(IKRAM, kind) || w.tea < IKRAM[kind]) return null;
    return Object.assign({}, w, { tea: w.tea - IKRAM[kind], ikram: Object.assign({}, w.ikram, { [kind]: (w.ikram[kind] || 0) + 1 }) });
  }
  // Zorluk: 0 sade, 1 ozel, 2 nadir, 3 destan (levelle), 4 efsane (cok yuksek level)
  const tier = (x) => (x.lock ? (x.lock.level >= 500 ? 4 : 3) : x.price >= 1500 ? 2 : x.price >= 350 ? 1 : 0);
  const every = () => [].concat(...Object.keys(RAF).map(list));
  const count = (w) => { const l = every().filter((x) => x.price || x.lock); return { n: l.filter((x) => open(w, x)).length, all: l.length }; };
  // Levelle acilanlar, level sirasiyla; between: iki level arasinda yeni acilanlar
  const rewards = (kind) => every().filter((x) => x.lock && x.lock.kind === kind).sort((a, b) => a.lock.level - b.lock.level);
  const between = (kind, from, to) => rewards(kind).filter((x) => x.lock.level > from && x.lock.level <= to);
  const api = { SLOTS: Object.keys(RAF), BOLUM, IKRAM, IKRAM_YER, list, item, owns, worn, use, buy, treat, count, rewards, between, tier };
  root.ACODUKKAN = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
