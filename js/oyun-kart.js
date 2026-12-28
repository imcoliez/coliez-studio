// Chat Coliez ile oyun: iskambil destesi, karistirma, tohumlu rastgele (saf; node ile test edilir).
(function (root) {
  'use strict';
  const SUITS = ['s', 'h', 'd', 'c'];   // maca, kupa, karo, sinek
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), a | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const mix = (seed, n) => Math.imul(((seed >>> 0) ^ n) + 0x9E3779B9, 0x85EBCA6B) >>> 0;
  function shuffle(list, seed) {
    const a = list.slice(), r = rng(seed);
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  const deck = () => [].concat(...SUITS.map((s) => Array.from({ length: 13 }, (_, i) => s + (i + 1))));
  const rank = (c) => +c.slice(1), suit = (c) => c[0];
  const api = { SUITS, rng, mix, shuffle, deck, rank, suit };
  root.ACOKART = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
