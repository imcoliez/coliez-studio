// Videodaki kisilerin adlari: ses tanima ayni adi bir yerde dogru, baska yerde yanlis yaziyor ('Samet' / 'Sabit', 'sanet', 'samedi').
// Ad videoda en az iki kez net gectiyse taninir; benzer duyulan sozler icin oneri cikar, kararini yazi modeli ve ses verir (js/subcheck.js).
(function (root) {
  'use strict';
  // Yaygin adlar. Sozluk anlami da sik kullanilanlar (Can, Umut, Deniz, Baris...) bilerek yok: siradan sozler ada cevrilmesin
  const GIVEN = new Set(('abdullah adem adnan ahmet akif alican alperen alper arda asım atakan aytaç aykut ayhan aydın batuhan bayram bedirhan berat berkan berkay berke bilal bora buğra burak burhan bülent cafer caner cemal cemil cengiz cenk ceyhun cihan cüneyt çağatay çağlar çağrı davut doğukan ' +
    'ebubekir efe egemen ekrem emin emirhan emrah emre enes ender engin enver eray ercan erdem erdi eren ergin erhan erkan erkin erol ersin ertuğrul esat eyüp fahri faruk fatih ferdi ferhat fikret fuat furkan gökhan gökay görkem gürkan hakkı haluk hamza hasan haydar hikmet hüseyin ibrahim ilhan ilker ilyas ismail ' +
    'kaan kadir kağan kamil kayhan kazım kemal kenan kerem kerim koray korhan levent mahmut mehmet melih melik mert mesut mete metin mikail muhammet muhammed murat musa mustafa muzaffer necati necmi nihat nuri oğuz oğuzhan okan oktay onur orhan osman ozan ömer özcan özgür özkan polat ramazan rasim recep refik rıdvan rıza rüzgar ' +
    'sabri sadık salih samet sami samed sedat sefa selçuk selim semih serdar serhan serhat serkan serdal sezer sinan soner suat süleyman şahin şenol şeref şükrü taha tahir tamer taner tarık tayfun tayfur tayyip tolga tolgahan tuğrul tuncay tunç turan turgay turgut ufuk uğur ümit ünal veysel volkan yakup yalçın yasin yavuz yiğit yunus yusuf zafer zeki ' +
    'aleyna aslı asya aylin ayşe ayşegül aysel azra banu begüm belinay beren beril betül beyza buket burcu büşra canan cansu cemre ceren damla defne dilara dilek duygu ebru ecrin ela elanur elif emine esma esra eylül ezgi fadime fatma feride feyza filiz gamze gizem gonca gözde gül gülay gülşen hacer hande hatice hazal hilal hira ' +
    'ikra ilayda ilknur irem kübra leyla melek melike melis meltem merve meryem mine miray neslihan nisa nisanur nur nuray nurcan özge özlem pelin pınar rabia rukiye rümeysa seda selin sema sena serap sevda sevgi sevil sibel simge sinem sude sultan sümeyye şevval şeyma şule tuba tuğba tuğçe yasemin yeliz zehra zeynep züleyha').split(' '));
  // Ada benzeyen ama her cumlede gecebilen sozler: ada cevrilmez
  const EVERYDAY = new Set('bırak bura artı arta arda bile yeri yani yine özden'.split(' '));
  // Sozluk anlami da sik gecen adlar: iki kez duyulmasi kisi adi oldugunu gostermez
  const COMMON = new Set('emin zafer mine melek sultan polat ufuk sevgi bayram şahin damla duygu dilek simge çağrı aydın eylül ramazan rüzgar'.split(' '));
  const TIMES = 2, SURE = 0.5, MIN = 4, FAR = 2, SAME_TALK = 12;
  // Adin sonuna gelebilecek ekler (kesmesiz yazilmis olabilir)
  const ENDING = /^(?:|[ıiuüae]|y[ıiuüae]|n?[ıiuü]n|[td][ae]n?|y?l[ae]|l[ae]r|c[ıiuü]m|c[ıiuü]ğ[ıiuü]m)$/;
  const VOWEL = /[aeıioöuüâîû]/g;
  const low = (s) => String(s || '').toLocaleLowerCase('tr').replace(/^[^\p{L}]+|[^\p{L}]+$/gu, '');
  const cap = (s) => s.charAt(0).toLocaleUpperCase('tr') + s.slice(1);
  // "Samet'in," -> {head, base, suffix, tail}
  function split(text) {
    const m = /^([^\p{L}]*)(\p{L}+)(?:['’](\p{L}+))?([^\p{L}]*)$/u.exec(String(text).trim());
    return m && { head: m[1], base: low(m[2]), suffix: low(m[3]), tail: m[4] };
  }
  // words: [{w, p}] -> bu videoda net duyulan kisi adlari (kucuk harfle)
  function friendsIn(words) {
    const n = {};
    (words || []).forEach((w) => { const x = split(w.w); if (x && x.base.length >= MIN && GIVEN.has(x.base) && !COMMON.has(x.base) && (w.p === undefined || w.p >= SURE)) n[x.base] = (n[x.base] || 0) + 1; });
    return Object.keys(n).filter((k) => n[k] >= TIMES);
  }
  // Kulaga ayni gelen harfler. Yalnizca bunlar karismis olabilir: 'sabit' - 'samet' evet, 'gördüm' - 'görkem', 'sanat' - 'samet' hayir
  const MIXED = ['bm', 'mn', 'bp', 'dt', 'gk', 'cç', 'sş', 'sz', 'vf', 'ğy', 'ei', 'ıi', 'aı', 'ou', 'öü', 'uü', 'ıu', 'iü'];
  const close = (a, b) => a === b || MIXED.some((p) => p === a + b || p === b + a);
  function sounds(stem, name) {
    return stem.length === name.length && stem[0] === name[0] && [...stem].every((c, i) => close(c, name[i])) && [...stem].filter((c, i) => c !== name[i]).length <= FAR;
  }
  // Tek sozun adla yazilisi ('sabitle' -> "Samet'le") ya da null
  function asName(text, names) {
    const x = split(text);
    if (!x || GIVEN.has(x.base)) return null;
    if ([...EVERYDAY].some((w) => x.base === w || (w.length > 3 && x.base.startsWith(w) && ENDING.test(x.base.slice(w.length))))) return null;
    for (const name of names) {
      if (x.suffix ? !sounds(x.base, name) : !(sounds(x.base.slice(0, name.length), name) && ENDING.test(x.base.slice(name.length)))) continue;
      const end = x.suffix || x.base.slice(name.length);
      return x.head + cap(name) + (end ? "'" + end : '') + x.tail;
    }
    return null;
  }
  const hasName = (text, names) => String(text || '').split(/\s+/).some((t) => { const x = split(t); return !!x && names.includes(x.base); });
  // segs: [{words: [{w, p, s}]}] -> [{seg, k, n: 1, from, to, t}]
  function ideas(segs, names) {
    return names.length ? segs.reduce((out, s, seg) => out.concat((s.words || []).map((w, k) => ({ seg, k, n: 1, from: w.w, to: asName(w.w, names), t: w.s || 0 })).filter((f) => f.to)), []) : [];
  }
  // Yazi modelinin onayladiklari. Pes pese soylenen ayni soz ('Sabit yandırıyoruz, Sabit') birinde adsa hepsinde addir
  function agreed(list, picks) {
    const yes = list.filter((f, i) => picks[i] === 'b'), base = (f) => (split(f.from) || {}).base;
    return list.filter((f) => yes.some((y) => y === f || (base(y) === base(f) && Math.abs(y.t - f.t) <= SAME_TALK)));
  }
  const api = { friendsIn, asName, ideas, agreed, hasName, cap };
  root.ACFRIENDS = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
