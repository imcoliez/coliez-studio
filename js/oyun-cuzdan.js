// Butun oyunlarin ortak cay parasi, galibiyet serileri ve basarimlar. Saf; kayit oyun-masa.js'te.
// Gercek para yoktur: cay yalnizca oynayarak kazanilir, disariya cikmaz, satin alinmaz.
(function (root) {
  'use strict';
  const V = root.ACSEVIYE || (typeof require === 'function' ? require('./seviye.js') : null), A = root.ACAYOZET || (typeof require === 'function' ? require('./ayozet.js') : null);
  const FIRST = 200, REFILL = 50, CONSOLE = 10, HAND = 2, STREAK_STEP = 0.1, STREAK_MAX = 1;
  const GAMES = ['pisti', 'b21', 'okey', 'tavla', 'satranc', 'dama'];
  // [kimlik, oyun ('' = ortak), sayac, hedef, odul, [ad tr, en], [aciklama tr, en]]
  const LIST = [
    ['p1', 'pisti', 'youPisti', 1, 20, ['İlk Pişti', 'First Pisti'], ['Bir pişti yap', 'Make a pisti']],
    ['p2', 'pisti', 'youPisti', 25, 150, ['Pişti Ustası', 'Pisti Master'], ['Toplam 25 pişti yap', 'Make 25 pistis in total']],
    ['p3', 'pisti', 'youValePisti', 1, 100, ['Vale Avcısı', 'Jack Hunter'], ['Vale ile pişti yap', 'Make a pisti with a jack']],
    ['p4', 'pisti', 'youBigTake', 10, 60, ['Süpürge', 'Clean Sweep'], ['10 kez büyük yığını topla', 'Take a big pile 10 times']],
    ['p5', 'pisti', 'fark', 1, 120, ['Ezici Üstünlük', 'Landslide'], ['Maçı en az 40 puan farkla kazan', 'Win a match by 40 points or more']],
    ['p6', 'pisti', 'uzun', 1, 150, ['Maratoncu', 'Marathon'], ['151 puanlık maçı kazan', 'Win a match played to 151']],
    ['b1', 'b21', 'blackjack', 1, 20, ['Tam Yirmi Bir', 'Natural'], ['Blackjack yap', 'Get a blackjack']],
    ['b2', 'b21', 'blackjack', 21, 210, ['21 Kere 21', '21 Times 21'], ['21 kez blackjack yap', 'Get 21 blackjacks']],
    ['b3', 'b21', 'bes', 1, 80, ['Sinir Yok', 'Nerves of Steel'], ['Beş kartla el kazan', 'Win a hand with five cards']],
    ['b4', 'b21', 'katla', 5, 100, ['Cesur Çaycı', 'Bold Brewer'], ['5 kez ikiye katlayıp kazan', 'Double down and win 5 times']],
    ['b5', 'b21', 'ayir', 1, 80, ['İkisi de Benim', 'Both Are Mine'], ['Ayırdığın iki eli de kazan', 'Split and win both hands']],
    ['b6', 'b21', 'win', 50, 200, ['Kasa Üzgün', 'Sad House'], ['50 el kazan', 'Win 50 hands']],
    ['o1', 'okey', 'bitis', 1, 30, ['Bitirdim!', 'Finished!'], ['Bir eli sen bitir', 'Finish a hand yourself']],
    ['o2', 'okey', 'bitis', 25, 200, ['Istaka Ustası', 'Rack Master'], ['Toplam 25 el bitir', 'Finish 25 hands in total']],
    ['o3', 'okey', 'youPairs', 1, 120, ['Çift Dikiş', 'Seven Pairs'], ['Çiftten bit', 'Finish on pairs']],
    ['o4', 'okey', 'youOkeyFinish', 1, 150, ['Okey Atan', 'Okey Thrower'], ['Okey atarak bit', 'Finish by throwing the okey']],
    ['o5', 'okey', 'youShow', 5, 60, ['Gösterge Bende', 'Show Off'], ['5 kez göstergeyi göster', 'Show the indicator 5 times']],
    ['o6', 'okey', 'win', 5, 200, ['Kahvenin Kralı', 'King of the Cafe'], ['5 maç kazan', 'Win 5 matches']],
    ['s1', 'satranc', 'kolay', 1, 30, ['İlk Mat', 'First Mate'], ['Kolay seviyeyi yen', 'Beat the easy level']],
    ['s2', 'satranc', 'orta', 1, 100, ['Düşünen Adam', 'The Thinker'], ['Orta seviyeyi yen', 'Beat the medium level']],
    ['s3', 'satranc', 'zor', 1, 250, ['Büyük Usta', 'Grandmaster'], ['Zor seviyeyi yen', 'Beat the hard level']],
    ['s4', 'satranc', 'siyah', 1, 80, ['Karanlık Taraf', 'Dark Side'], ['Siyahla kazan', 'Win with black']],
    ['s5', 'satranc', 'hizli', 1, 150, ['Yıldırım', 'Lightning'], ['En çok 20 hamlede mat et', 'Checkmate within 20 moves']],
    ['s6', 'satranc', 'terfi', 3, 60, ['Piyondan Vezire', 'Pawn to Queen'], ['3 kez piyon terfi ettir', 'Promote 3 pawns']],
    ['t1', 'tavla', 'tavla', 1, 30, ['Kapıyı Aldım', 'First Game'], ['Bir tavla oyunu kazan', 'Win a game of tavla']],
    ['t2', 'tavla', 'youMars', 1, 100, ['Mars!', 'Gammon!'], ['Mars yap', 'Win a double game']],
    ['t3', 'tavla', 'youMars', 10, 250, ['Mars Yolcusu', 'Trip to Mars'], ['10 kez mars yap', 'Win 10 double games']],
    ['t4', 'tavla', 'youHit', 50, 100, ['Pul Avcısı', 'Hit Man'], ['50 pul kır', 'Hit 50 checkers']],
    ['t5', 'tavla', 'youDuses', 10, 60, ['Düşeşçi', 'Double Six'], ['10 kez düşeş at', 'Roll double six 10 times']],
    ['t6', 'tavla', 'sifir', 1, 200, ['Tertemiz', 'Shutout'], ['Rakibe puan vermeden maç kazan', 'Win a match without giving a point']],
    ['d1', 'dama', 'win', 1, 30, ['Dama Dedim', 'King Me'], ['Bir dama oyunu kazan', 'Win a game of draughts']],
    ['d2', 'dama', 'zor', 1, 250, ['Taş Ustası', 'Stone Master'], ['Zor seviyeyi yen', 'Beat the hard level']],
    ['d3', 'dama', 'uclu', 1, 60, ['Bir Taşla Üç Kuş', 'Three Birds, One Stone'], ['Tek hamlede en az 3 taş ye', 'Capture at least 3 pieces in one move']],
    ['d4', 'dama', 'besli', 1, 150, ['Silindir', 'Steamroller'], ['Tek hamlede en az 5 taş ye', 'Capture at least 5 pieces in one move']],
    ['d5', 'dama', 'youDama', 10, 80, ['Damalar Geçidi', 'Parade of Kings'], ['10 taşını dama yap', 'Crown 10 pieces']],
    ['d6', 'dama', 'saglam', 1, 150, ['Kayıpsız Sayılır', 'Barely a Scratch'], ['En az 8 taşın dururken kazan', 'Win with at least 8 pieces left']],
    ['g1', '', 'seri', 3, 50, ['Isındım', 'Warmed Up'], ['Bir oyunda 3 maç üst üste kazan', 'Win 3 in a row in one game']],
    ['g2', '', 'seri', 5, 150, ['Durdurulamaz', 'Unstoppable'], ['Bir oyunda 5 maç üst üste kazan', 'Win 5 in a row in one game']],
    ['g3', '', 'seri', 10, 500, ['Efsane', 'Legend'], ['Bir oyunda 10 maç üst üste kazan', 'Win 10 in a row in one game']],
    ['g4', '', 'cesit', GAMES.length, 200, ['Her Masada Varım', 'All Tables'], ['Her oyunda en az bir kez kazan', 'Win at every game at least once']],
    ['g5', '', 'cay', 1000, 0, ['Demlik Dolu', 'Full Pot'], ['1000 çay biriktir', 'Save up 1000 tea']],
    ['g6', '', 'cay', 10000, 0, ['Çay Bahçesi', 'Tea Garden'], ['10.000 çay biriktir', 'Save up 10,000 tea']],
  ].map(([id, game, key, n, prize, name, text]) => ({ id, game, key, n, prize, name, text }));

  const num = (v, or) => (Number.isFinite(v) && v >= 0 ? Math.floor(v) : or);
  const counts = (o) => { const r = {}; for (const k of Object.keys(o && typeof o === 'object' ? o : {})) r[k] = num(o[k], 0); return r; };
  const words = (o) => { const r = {}; for (const k of Object.keys(o && typeof o === 'object' ? o : {})) if (typeof o[k] === 'string') r[k] = o[k]; return r; };
  // Kediye verilen isim: tek satir, en cok 16 harf; bos ya da gecersizse '' (o zaman Demlik)
  const petName = (x) => (typeof x === 'string' ? Array.from(x.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069<>{}]/g, ' ').replace(/\s+/g, ' ').trim()).slice(0, 16).join('').trim() : '');
  // Kayittan okunani denetler; x yoksa yeni cuzdan. chips: eski surumde 21'de birikmis cay
  function load(x, chips) {
    const o = x && typeof x === 'object' ? x : {}, stat = {};
    for (const g of GAMES) stat[g] = counts(o.stat && o.stat[g]);
    // eski kayitta level yok: kazanilmis maclar ve basarimlar sayilir
    const past = GAMES.reduce((n, g) => n + (stat[g].win || 0) * (g === 'b21' ? 8 : 120), 0) + (Array.isArray(o.got) ? o.got.length : 0) * GOT_XP, x2 = o.xp && typeof o.xp === 'object' ? o.xp : { oyun: past };
    return { xp: { oyun: V.num(x2.oyun), is: V.num(x2.is) }, tea: num(o.tea, num(chips, FIRST)), streak: counts(o.streak), best: counts(o.best), stat, got: (Array.isArray(o.got) ? o.got : []).filter((id) => LIST.some((a) => a.id === id)),
      own: Array.from(new Set((Array.isArray(o.own) ? o.own : []).filter((x) => typeof x === 'string'))), on: words(o.on), ikram: counts(o.ikram), kedi: petName(o.kedi), ay: A.load(o.ay) };   // dukkan: alinanlar, takili olanlar, ismarlananlar (js/oyun-dukkan.js)
  }

  // Bir hamlenin sayaclara katkisi. Olay adlari oyunlarin kendi olaylaridir; 'matchLost' Chat Coliez kaybetti demektir
  function facts(game, ev, before, after, who) {
    const has = (e) => ev.indexOf(e) >= 0, out = ev.filter((e) => /^you/.test(e) || e === 'blackjack'), won = has('matchLost');
    if (won) out.push('win');
    if (has('youValePisti') && !has('youPisti')) out.push('youPisti');      // vale pistisi de pistidir
    if (game === 'pisti' && won) { if (after.score[0] - after.score[1] >= 40) out.push('fark'); if (after.goal === 151) out.push('uzun'); }
    if (game === 'okey' && (has('youFinish') || has('youPairs') || has('youOkeyFinish'))) out.push('bitis');
    if (game === 'satranc') {
      if (won) { out.push(after.level); if (after.me === 'b') out.push('siyah'); if (after.past && after.past.length <= 40) out.push('hizli'); }
      if (who === 0 && has('promo')) out.push('terfi');
    }
    if (game === 'dama') {
      if (won) { out.push(after.level); if (after.board.replace(/[^wW]/g, '').length >= 8) out.push('saglam'); }
      const ate = who === 0 && after.last && (has('youCoklu') || has('youCapture')) ? after.last.caps.length : 0;
      if (ate >= 3) out.push('uclu'); if (ate >= 5) out.push('besli');
    }
    if (game === 'tavla') { if (has('youWin') || has('youMars')) out.push('tavla'); if (won && !after.score[1]) out.push('sifir'); }
    if (game === 'b21' && after.phase === 'done' && before.phase !== 'done') {
      const good = after.hands.filter((h) => h.res === 'win' || h.res === 'bj');
      if (good.length) out.push('win');
      if (good.some((h) => h.c.length >= 5)) out.push('bes');
      if (good.some((h) => h.bet > after.bet)) out.push('katla');
      if (after.hands.length === 2 && good.length === 2) out.push('ayir');
    }
    return out;
  }
  const LEVEL = { kolay: 50, orta: 100, zor: 200 };
  function prize(game, ev, after) {
    const has = (e) => ev.indexOf(e) >= 0; let n = 0;
    if (game === 'b21') return 0;                                   // orada bahsin kendisi kazandirir
    if (has('youPisti')) n += 5;
    if (has('youValePisti')) n += 10;
    if (has('youFinish')) n += 20; if (has('youPairs') || has('youOkeyFinish')) n += 40;
    if (has('youWin') && game === 'tavla') n += 20; if (has('youMars')) n += 40;
    if (has('matchLost')) n += game === 'satranc' || game === 'dama' ? LEVEL[after.level] || 50 : game === 'pisti' ? after.goal || 101 : game === 'okey' ? 150 : 20 * (after.goal || 5);
    else if (has('matchWon') || has('matchOther')) n += CONSOLE;
    return n;
  }
  // 21'de tek el, otekilerde mac
  const over21 = (ev, before, after) => after.phase === 'done' && (before.phase !== 'done' || ev.indexOf('deal') >= 0);   // dagitilir dagitilmaz biten el de eldir
  function outcome(game, ev, before, after) {
    if (game === 'b21') { if (!over21(ev, before, after)) return 0; return after.hands.some((h) => h.res === 'win' || h.res === 'bj') ? (after.hands.some((h) => h.res === 'lose') ? 0 : 1) : after.hands.some((h) => h.res === 'lose') ? -1 : 0; }
    return ev.indexOf('matchLost') >= 0 ? 1 : ev.indexOf('matchWon') >= 0 || ev.indexOf('matchOther') >= 0 ? -1 : 0;
  }
  // Oyun leveli puani: biten mac (21'de el) ve guzel anlar
  const GOT_XP = 100, WIN_XP = 120, LOSE_XP = 40, BY_LEVEL = { kolay: 80, orta: 140, zor: 220 };
  function points(game, ev, res, now) {
    if (game === 'b21') return res ? (res > 0 ? 8 : 3) : 0;
    const part = Math.min(20, prize(game, ev.filter((e) => !/^match/.test(e)), now));
    if (!res) return part;
    const win = BY_LEVEL[now.level] || (game === 'okey' ? 200 : game === 'tavla' ? 24 * (now.goal || 5) : WIN_XP);
    return part + (res > 0 ? win : Math.round(LOSE_XP * win / WIN_XP));
  }
  const progress = (w, a) => Math.min(a.n, a.key === 'seri' ? Math.max(0, ...Object.keys(w.best).map((k) => w.best[k])) : a.key === 'cesit' ? GAMES.filter((g) => w.stat[g].win > 0 || w.stat[g].tavla > 0).length : a.key === 'cay' ? w.tea : (w.stat[a.game] || {})[a.key] || 0);

  // Hamle sonrasi: {w: yeni cuzdan, gain: kazanilan cay (basarimlar haric), bonus: seri payi, extra: level payi, got: yeni basarimlar}
  function after(w, game, ev, before, now, who) {
    const stat = Object.assign({}, w.stat[game]), res = outcome(game, ev, before, now);
    for (const k of facts(game, ev, before, now, who)) stat[k] = (stat[k] || 0) + 1;
    const run = res > 0 ? (w.streak[game] || 0) + 1 : res < 0 ? 0 : w.streak[game] || 0;
    const base = game === 'b21' ? (over21(ev, before, now) ? HAND : 0) : prize(game, ev, now), bonus = res > 0 && run > 1 ? Math.round(base * Math.min(STREAK_MAX, (run - 1) * STREAK_STEP)) : 0;
    const chips = game === 'b21' ? now.chips - before.chips : 0;
    // 21'de bahis zaten kazandirir: orada net kazanca level payinin dortte biri eklenir
    const won21 = game === 'b21' && res > 0 && now.phase === 'done' ? now.hands.reduce((t, h) => t + (h.res === 'bj' ? h.bet * 1.5 : h.res === 'win' ? h.bet : 0), 0) / 4 : 0;
    const extra = Math.round((base + won21) * V.raise(w) * (res > 0 ? V.WIN_TIMES : 1) / 100);
    let n = Object.assign({}, w, { tea: Math.max(0, w.tea + base + bonus + extra + chips), stat: Object.assign({}, w.stat, { [game]: stat }), streak: Object.assign({}, w.streak, { [game]: run }), best: Object.assign({}, w.best, { [game]: Math.max(run, w.best[game] || 0) }) });
    const got = LIST.filter((a) => n.got.indexOf(a.id) < 0 && progress(n, a) >= a.n).map((a) => Object.assign({}, a, { prize: V.grow(a.prize, w) }));
    if (got.length) n = Object.assign({}, n, { got: n.got.concat(got.map((a) => a.id)), tea: n.tea + got.reduce((t, a) => t + a.prize, 0) });
    const lv = V.gain(n, 'oyun', points(game, ev, res, now) + got.length * GOT_XP);
    return { w: lv.w, res, gain: base + bonus + extra, bonus, extra, got, run: res > 0 ? run : 0, up: lv.up };
  }
  // Geri alinan yere kadar yeniden oynanan hamleler basarimda ikinci kez sayilmaz. undone: {oyun: geri alinan en ileri hamle sayisi} (yerinde degisir)
  function counted(undone, game, who, before, res) {
    if (game === 'tavla' && (before.phase === 'at' || res.state.phase === 'at')) delete undone[game];   // tavlada geri alma yalnizca o tur icindedir: yeni zar yeni sayim
    if (res.ev.indexOf('undo') >= 0) { undone[game] = Math.max(undone[game] || 0, before.past.length); return []; }
    if (who !== 0 || !undone[game]) return res.ev;
    const n = res.state.past.length;
    if (n && n <= undone[game]) return res.ev.filter((e) => /^match/.test(e));
    delete undone[game];
    return res.ev;
  }

  const api = { counted, petName, load, after, progress, LIST, GAMES, FIRST, REFILL };
  root.ACOCUZDAN = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
