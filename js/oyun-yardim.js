// Oyunlarin "Nasil oynanir" ozeti: her oyunda ayni dort baslik, birer ikiser cumle. Kurallar oyun dosyalarindakiyle aynidir.
(function (root) {
  'use strict';
  const HEADS = [['Amaç', 'Goal'], ['Sıra sende', 'Your turn'], ['Puan', 'Points'], ['İpucu', 'Tip']];
  const TEXT = {
    pisti: [
      ['Yerden kart toplayıp hedef puana (51, 101 ya da 151) Chat Coliez\'den önce ulaş.', 'Collect cards from the table and reach the target (51, 101 or 151) before Chat Coliez.'],
      ['Elindeki dört karttan birini at. En üstteki kartla aynı sayıysa ya da vale attıysan yerdeki bütün kartlar senin olur. Eller bitince dört kart daha dağıtılır.', 'Play one of your four cards. If it matches the top card, or if it is a jack, you take the whole pile. When both hands are empty, four more cards are dealt.'],
      ['Yerde tek kart varken aynısıyla almak pişti: 10 puan, valeyle valeyi almak 20 puan. Karo 10\'lu 3, sinek 2\'li 2, her as ve vale 1, çok kart toplamak 3 puan.', 'Taking a single card with its match is a pişti: 10 points, a jack with a jack is 20. Ten of diamonds 3, two of clubs 2, each ace and jack 1, most cards 3.'],
      ['Valeni yer dolunca kullan. Yer boşken, daha önce çok çıkmış bir sayıyı at ki pişti olmasın.', 'Save your jack for a big pile. When the table is empty, play a number that has already come out often.']
    ],
    b21: [
      ['Kartlarının toplamını 21\'e Chat Coliez\'den daha çok yaklaştır, ama 21\'i geçme.', 'Get closer to 21 than Chat Coliez without going over.'],
      ['Bahsini koy, iki kartın gelir. "Kart" ile bir kart daha al, "Dur" ile bekle. İki katına çıkınca tek kart alırsın; iki aynı kartı ayırıp iki el oynayabilirsin.', 'Place your bet and get two cards. Hit for one more card or stand to wait. Doubling gives you exactly one card; two equal cards can be split into two hands.'],
      ['As 1 ya da 11, resimli kartlar 10 sayılır. Kazanınca bahsin kadar çay alırsın. İlk iki kartın as ve 10\'luksa blackjack: bir buçuk katı. Chat Coliez 17\'de durur.', 'An ace is 1 or 11, face cards are 10. A win pays your bet in tea. An ace and a ten as your first two cards is a blackjack and pays one and a half times. Chat Coliez stands on 17.'],
      ['Onun açık kartı 2 ile 6 arasındaysa yanma ihtimali yüksektir, elin 13 ve üstüyse dur. Emin değilsen "İpucu"na bas.', 'When its open card is between 2 and 6 it often goes over, so stand on 13 or more. Not sure? Press Hint.']
    ],
    okey: [
      ['On dört taşını gruplara ya da yedi çifte tamamla ve herkesten önce bitir.', 'Arrange your fourteen tiles into sets or seven pairs and finish before everyone else.'],
      ['Ortadan ya da solundakinin attığı taştan çek, sonra bir taş at. Grup: aynı renkten sıralı en az üç taş ya da aynı sayıdan farklı renkte üç dört taş. Bitince son taşı ortaya bırak.', 'Draw from the middle or take the tile discarded on your left, then discard one. A set is three or more in a row in one colour, or three or four of one number in different colours. To finish, drop your last tile in the middle.'],
      ['Herkes 20 puanla başlar. Biri bitince diğerleri 2, okey atarak ya da çiftten bitince 4, ikisi birden olunca 8 kaybeder. Göstergeyi gösterirsen herkesten 1 düşer. Birinin puanı bitince maç biter, puanı en yüksek olan kazanır.', 'Everyone starts with 20 points. When someone finishes, the others lose 2, or 4 if it was with the okey or with pairs, or 8 for both. Showing the indicator costs the others 1. The match ends when someone runs out, and the highest score wins.'],
      ['Okey, göstergenin bir büyüğüdür ve her taşın yerine geçer: sakın atma. Taşları sürükleyerek dizebilir, "Diz" düğmelerini kullanabilirsin.', 'The okey is one higher than the indicator and stands for any tile, so never throw it away. Drag tiles to arrange them or use the sort buttons.']
    ],
    tavla: [
      ['On beş beyaz pulunu sağ alttaki evine taşı ve hepsini Chat Coliez\'den önce topla.', 'Bring your fifteen white checkers to your home at the bottom right and bear them all off before Chat Coliez.'],
      ['Zarı at, gelen iki sayı kadar pul oynat. Çift gelirse dört kere oynarsın. Pula dokun, sarı noktalardan yerini seç ya da sürükle.', 'Roll and move checkers by the two numbers. Doubles give you four moves. Tap a checker and choose a yellow dot, or drag it.'],
      ['Oyunu bitiren 1 puan alır. Rakip hiç pul toplayamadıysa mars olur: 2 puan. 3, 5 ya da 7 puana ilk ulaşan maçı kazanır.', 'Finishing a game gives 1 point. If the rival has not borne off a single checker it is a double game: 2 points. First to 3, 5 or 7 wins the match.'],
      ['Tek kalan pul kırılır ve baştan başlar, pullarını ikişer ikişer tut. Rakibin iki pulu olan yere giremezsin.', 'A lone checker can be hit and must start over, so keep them in twos. You cannot land where your rival has two checkers.']
    ],
    satranc: [
      ['Rakip şahı kaçamayacağı biçimde tehdit et: buna mat denir ve oyunu kazandırır.', 'Attack the enemy king so that it cannot escape: that is checkmate and it wins the game.'],
      ['Taşına dokun, gidebileceği yerler işaretlenir. Kale düz, fil çapraz, vezir her yöne, at L biçiminde, şah bir kare, piyon ileri gider ve çapraz yer.', 'Tap a piece to see where it can go. Rooks move straight, bishops diagonally, the queen both ways, knights in an L, the king one square, pawns forward and they capture diagonally.'],
      ['Puan yoktur, mat eden kazanır. Oynayacak hamle kalmazsa ve şah tehdit altında değilse berabere biter.', 'There are no points, checkmate wins. If a player has no move and the king is not attacked, it is a draw.'],
      ['Önce ortayı tut, atlarını ve fillerini çıkar, sonra rok yap: şahı iki kare yana götür. Son sıraya varan piyon vezir olabilir.', 'Take the centre first, bring out knights and bishops, then castle by moving the king two squares sideways. A pawn reaching the last row can become a queen.']
    ],
    dama: [
      ['Chat Coliez\'in bütün taşlarını ye ya da onu oynayamaz hâle getir.', 'Capture all of Chat Coliez\'s pieces or leave it without a move.'],
      ['Taş ileri ya da yana bir kare gider, geri gitmez. Yanındaki rakip taşın arkası boşsa üstünden atlayıp yersin. Yemek zorunludur, en çok taş yenen yol oynanır.', 'A piece moves one square forward or sideways, never back. If the square behind a neighbouring enemy piece is empty, jump over it to capture. Capturing is a must, always the way that takes the most.'],
      ['Puan yoktur. Karşı sıraya varan taş dama olur: düz hatta istediği kadar gider ve uzaktan yer. Birer dama kalırsa berabere biter.', 'There are no points. A piece reaching the far row becomes a king: it moves any distance in a straight line and captures from afar. One king each is a draw.'],
      ['Sarı çerçeveli taş yemek zorunda olandır. Rakibe bir taş verip karşılığında iki taş almayı kolla.', 'A piece with a yellow frame has to capture. Look for chances to give one piece and take two.']
    ]
  };
  const steps = (game, lang) => (TEXT[game] || []).map((x, i) => ({ head: HEADS[i][lang === 'en' ? 1 : 0], text: x[lang === 'en' ? 1 : 0] }));
  const api = { steps, GAMES: Object.keys(TEXT) };
  root.ACOYARDIM = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
