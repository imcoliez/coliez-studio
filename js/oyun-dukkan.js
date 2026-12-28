// Cay dukkani: oyunlarda kazanilan cayla alinan gorunusler ve Chat Coliez'e ismarlananlar. Saf; ekrani oyun-vitrin.js'te.
// Gercek para yoktur. Her rafta 6 urun vardir, ilki herkesindir (bedava); alinan urun kalicidir.
(function (root) {
  'use strict';
  const RAF = {
    masa: [['mavi', 0, 'Gece Mavisi', 'Midnight Blue'], ['yesil', 100, 'Kahvehane Yeşili', 'Coffeehouse Green'], ['bordo', 200, 'Demli Bordo', 'Strong Tea Red'], ['mor', 350, 'Erguvan', 'Judas Tree Purple'], ['ceviz', 600, 'Ceviz Oda', 'Walnut Room'], ['buz', 1000, 'Buzul', 'Glacier']],
    kart: [['klasik', 0, 'Klasik', 'Classic'], ['kareli', 100, 'Piknik Örtüsü', 'Picnic Cloth'], ['bardak', 200, 'İnce Belli', 'Tea Glass'], ['gece', 350, 'Yıldızlı Gece', 'Starry Night'], ['cini', 600, 'İznik Çinisi', 'Iznik Tile'], ['altin', 1000, 'Altın Varak', 'Gold Leaf']],
    tas: [['klasik', 0, 'Klasik', 'Classic'], ['ahsap', 100, 'Ahşap', 'Wooden'], ['nane', 200, 'Nane', 'Mint'], ['mermer', 350, 'Mermer', 'Marble'], ['kehribar', 600, 'Kehribar', 'Amber'], ['altin', 1000, 'Altın ve Gece', 'Gold and Night']],
    zar: [['klasik', 0, 'Beyaz', 'White'], ['gece', 50, 'Gece', 'Night'], ['nar', 100, 'Nar', 'Pomegranate'], ['nane', 200, 'Nane', 'Mint'], ['buz', 350, 'Buz', 'Ice'], ['altin', 700, 'Altın', 'Gold']],
    sapka: [['yok', 0, 'Şapkasız', 'No Hat'], ['kasket', 150, 'Kasket', 'Flat Cap'], ['bere', 250, 'Yönetmen Beresi', 'Director\'s Beret'], ['asci', 400, 'Dönerci Şapkası', 'Doner Chef Hat'], ['fotr', 700, 'Fötr', 'Fedora'], ['tac', 1500, 'Taç', 'Crown']],
    gozluk: [['yok', 0, 'Gözlüksüz', 'No Glasses'], ['yuvarlak', 100, 'Yuvarlak', 'Round'], ['kemik', 200, 'Kemik Çerçeve', 'Thick Frame'], ['uc', 350, '3D Sinema', '3D Cinema'], ['gunes', 600, 'Güneş Gözlüğü', 'Sunglasses'], ['monokl', 900, 'Monokl', 'Monocle']],
    kiyafet: [['yok', 0, 'Sade', 'Plain'], ['papyon', 100, 'Papyon', 'Bow Tie'], ['atki', 200, 'Atkı', 'Scarf'], ['onluk', 350, 'Çaycı Önlüğü', 'Tea Man\'s Apron'], ['kravat', 600, 'Kravat', 'Tie'], ['yelek', 900, 'Yelek', 'Waistcoat']],
    bardak: [['ince', 0, 'İnce Belli', 'Tea Glass'], ['yaldiz', 100, 'Yaldızlı', 'Gilded'], ['kupa', 200, 'Kurgucu Kupası', 'Editor\'s Mug'], ['fincan', 350, 'Porselen Fincan', 'Porcelain Cup'], ['termos', 600, 'Termos', 'Flask'], ['demlik', 1000, 'Demliğin Kendisi', 'The Whole Teapot']],
    unvan: [['yok', 0, 'Unvansız', 'No Title'], ['cirak', 50, 'Çırak', 'Apprentice'], ['mudavim', 200, 'Müdavim', 'Regular'], ['usta', 500, 'Masa Ustası', 'Table Master'], ['reis', 1000, 'Kahvehane Reisi', 'Coffeehouse Chief'], ['baron', 2500, 'Çay Baronu', 'Tea Baron']],
    cerceve: [['klasik', 0, 'Klasik', 'Classic'], ['bronz', 100, 'Bronz', 'Bronze'], ['gumus', 250, 'Gümüş', 'Silver'], ['altin', 500, 'Altın', 'Gold'], ['zumrut', 900, 'Zümrüt', 'Emerald'], ['alev', 1800, 'Alev', 'Flame']],
  };
  const BOLUM = { masa: ['masa', 'kart', 'tas', 'zar'], coliez: ['sapka', 'gozluk', 'kiyafet', 'bardak'], sen: ['unvan', 'cerceve'] };
  const IKRAM = { cay: 10, doner: 60 };
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const list = (slot) => (has(RAF, slot) ? RAF[slot] : []).map(([id, price, tr, en]) => ({ slot, id, price, name: [tr, en] }));
  const item = (slot, id) => list(slot).find((x) => x.id === id) || null;
  const owns = (w, slot, id) => { const x = item(slot, id); return !!x && (!x.price || w.own.indexOf(slot + ':' + id) >= 0); };
  // Takili urun; kayit bozuksa ya da urun alinmamissa raftaki ilk (bedava) urun
  const worn = (w, slot) => { const id = has(w.on, slot) ? w.on[slot] : ''; return owns(w, slot, id) ? id : list(slot)[0].id; };
  const use = (w, slot, id) => (owns(w, slot, id) ? Object.assign({}, w, { on: Object.assign({}, w.on, { [slot]: id }) }) : null);
  // Alir ve hemen takar. Cay yetmiyorsa, zaten aliniyorsa ya da urun yoksa null
  function buy(w, slot, id) {
    const x = item(slot, id);
    if (!x || owns(w, slot, id) || w.tea < x.price) return null;
    return use(Object.assign({}, w, { tea: w.tea - x.price, own: w.own.concat(slot + ':' + id) }), slot, id);
  }
  function treat(w, kind) {
    if (!has(IKRAM, kind) || w.tea < IKRAM[kind]) return null;
    return Object.assign({}, w, { tea: w.tea - IKRAM[kind], ikram: Object.assign({}, w.ikram, { [kind]: (w.ikram[kind] || 0) + 1 }) });
  }
  const count = (w) => { let n = 0, all = 0; for (const s of Object.keys(RAF)) for (const x of list(s)) if (x.price) { all++; if (owns(w, s, x.id)) n++; } return { n, all }; };
  const api = { SLOTS: Object.keys(RAF), BOLUM, IKRAM, list, item, owns, worn, use, buy, treat, count };
  root.ACODUKKAN = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
