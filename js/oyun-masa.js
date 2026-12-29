// Chat Coliez ile oyun masasi (arayuz). Kurallar ve rakip oyun-pisti / oyun-21 / oyun-okey'de; laflar oyun-laf'ta.
// Is surerken ustte is takibi durur (js/oyun-is.js). Bosta zamanlayici ya da surekli animasyon yok: yalnizca rakibin sirasinda tek bir bekleme calisir, masa gizlenince durur.
(function () {
  'use strict';
  const L = window.ACOLAF, D = window.ACOCIZIM, GAMES = { pisti: window.ACOPISTI, b21: window.ACO21, okey: window.ACOOKEY, tavla: window.ACOTAVLA, satranc: window.ACOSATRANC, dama: window.ACODAMA }, W = window.ACOCUZDAN, S = window.ACODUKKAN, V = window.ACOVITRIN, LV = window.ACSEVIYE, AY = window.ACAYOZET, SES = window.ACOSES, IS = window.ACOIS;
  if (!L || !GAMES.pisti || typeof document === 'undefined') return;
  const $ = (id) => document.getElementById(id);
  const STORE = 'ac_oyun', SLOTS = 24, ROW = 12, THINK_MIN = 600, THINK_SPAN = 900, TABLE_MIN = 350, TABLE_SPAN = 450, LONG_MS = 25000, DRAG_PX = 6;
  const CHATTY = { deal: 0.35, draw: 0.3, discard: 0.3, youTake: 0.6, botTake: 0.6, hit: 0.5, stand: 0.6, dealerDraw: 0.5, move: 0.15, youCapture: 0.55, botCapture: 0.55, roll: 0.15, botCift: 0.6, youCift: 0.6 };
  const SUIT = {
    h: 'M12 21C5 15 2 12 2 8a5 5 0 0 1 10-2 5 5 0 0 1 10 2c0 4-3 7-10 13z',
    d: 'M12 2l8 10-8 10-8-10z',
    s: 'M12 2C6 8 2 11 2 15a4.6 4.6 0 0 0 8.5 2.4L9 22h6l-1.5-4.6A4.6 4.6 0 0 0 22 15c0-4-4-7-10-13z',
    c: 'M12 2a4.5 4.5 0 0 0-3.6 7.2A4.5 4.5 0 1 0 10.8 16L9 22h6l-1.8-6a4.5 4.5 0 1 0 2.4-6.8A4.5 4.5 0 0 0 12 2z'
  };
  const lang = () => (window.ACI18N && window.ACI18N.lang === 'en' ? 'en' : 'tr');
  const t = (k) => L.t(k, lang());
  const el = (tag, cls, text) => { const x = document.createElement(tag); if (cls) x.className = cls; if (text !== undefined) x.textContent = text; return x; };
  const btn = (cls, text, on, key) => { const b = el('button', cls, text); b.type = 'button'; if (on) b.onclick = on; if (key) b.dataset.k = key; return b; };
  function svg(path, cls) {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', cls); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', path); s.appendChild(p);
    return s;
  }

  // ---------- kayit: yarim oyun ve skorlar yalnizca bu bilgisayarda ----------
  function sound(k, s) { try { return !!GAMES[k].valid(s); } catch (e) { return false; } }   // bir oyunun bozuk kaydi otekileri goturmesin
  function load() {
    const d = { games: {}, wins: {}, rack: [], purse: W.load(), ses: true };
    try {
      const got = window.ACMUHUR.load(localStorage, STORE, (k) => { const i = S.item(k.split(':')[0], k.split(':')[1]); return i && !i.lock ? i.price : 0; }), x = got.data || {};
      if (got.back && window.ACF) window.ACF.log('ℹ ' + window.ACF.T('Oyun kaydı dışarıdan değiştirilmiş ya da bozulmuş, son sağlam kayda dönüldü.'));
      for (const k of Object.keys(GAMES)) if (x.games && x.games[k] && sound(k, x.games[k])) d.games[k] = x.games[k];
      d.purse = W.load(x.purse, d.games.b21 && d.games.b21.chips);
      if (x.wins && typeof x.wins === 'object') d.wins = x.wins;
      if (Array.isArray(x.rack)) d.rack = x.rack;
      d.ses = x.ses !== false;
      if (!d.ses) { window.ACVOL.set('oyun', 0); d.ses = true; }   // eski ac/kapa: kapaliysa yuzde sifir olur
    } catch (e) { /* bozuk kayit: temiz baslanir */ }
    return d;
  }
  let data = load();
  const save = () => { try { window.ACMUHUR.save(localStorage, STORE, data, Date.now()); } catch (e) { /* depo dolu: oyun yine surer */ } };

  let box = null, ui = null, open = false, game = '', timer = 0, nag = 0, said = '', picked = null, seen = new Set(), fresh = new Set(), wasBusy = false, watcher = null, ticker = 0, back = null, drag = null, swallow = false, gate = false, dealing = false, badges = false, lvPage = false, ozet = false, shop = '', wish = '', pul = -1;
  const state = () => data.games[game];

  // ---------- laflar ----------
  function job() {
    const A = window.ACF, busy = !!(A && A.isBusy()), p = parseFloat(($('prog') && $('prog').style.width) || 0);
    return { busy, pct: busy && p > 0 && p < 100 ? String(Math.round(p)) : '' };
  }
  function speak(ev) {
    const j = job(), line = L.say({ game, ev, lang: lang(), busy: j.busy, pct: j.pct, last: said });
    if (line && ui) { said = line; ui.say.textContent = line.replace(/\{KEDI\}/g, () => (window.ACKEDI ? window.ACKEDI.name() : 'Demlik')); ui.say.classList.remove('pop'); ui.say.getBoundingClientRect(); ui.say.classList.add('pop'); }
  }
  function react(events) {
    const ev = events.slice().reverse().find((e) => L.lines(game, e));
    if (!events.length) return;
    if (ev && Math.random() < (CHATTY[ev] || 1)) speak(ev);
    else if (Math.random() < 0.08) speak('idle');
  }

  // ---------- hamle ----------
  function newSeed() { return (Date.now() ^ Math.floor(Math.random() * 4294967296)) >>> 0; }
  const undone = {};      // geri alinan yere kadar yeniden oynanan hamleler basarimda ikinci kez sayilmaz
  const counted = (who, before, res) => W.counted(undone, game, who, before, res);
  function play(who, action) {
    syncTea();
    const before = state(), res = GAMES[game].act(before, who, action);
    if (!res) return false;
    data.games[game] = res.state;
    const paid = W.after(data.purse, game, counted(who, before, res), before, res.state, who);
    data.purse = res.ev.indexOf('restart') >= 0 ? Object.assign({}, data.purse, { tea: W.REFILL }) : paid.res > 0 ? AY.won(paid.w, new Date()) : paid.w;
    syncTea();
    const w = data.wins[game] || (data.wins[game] = [0, 0]);
    if (res.ev.indexOf('matchLost') >= 0) w[0]++;
    if (res.ev.indexOf('matchWon') >= 0 || res.ev.indexOf('matchOther') >= 0) w[1]++;
    if (who === 0 || game !== 'okey') picked = null;      // okeyde otekiler oynarken secili tas elden dusmez
    pul = -1; if (game === 'dama') picks = -1;
    arm = false; save(); render(); react(res.ev);
    SES.moved(game, res.ev, who);
    if (paid.gain || paid.got.length || paid.up) earned(paid);
    if (paid.got.length) SES.play('rozet', { ms: 900 });
    if (res.ev.indexOf('matchLost') >= 0) V.celebrate(box, S.worn(data.purse, 'kutlama'));
    if (paid.up) speak('level'); else if (paid.got.length) speak('rozet'); else if (paid.run >= 3) speak('seri');
    if (game === 'pisti' && res.ev.some((e) => /Take|Pisti/.test(e))) sweep(action.c, who, before);
    schedule();
    return true;
  }
  // 21'in kasasi ortak caydir: baska oyunda kazanilan orada, orada kaybedilen her yerde gorunur
  function syncTea() { const s = data.games.b21; if (s && s.chips !== data.purse.tea) data.games.b21 = Object.assign({}, s, { chips: data.purse.tea }); }
  const num = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, lang() === 'en' ? ',' : '.');
  let paidTimer = 0;
  function earned(p) {
    clearTimeout(paidTimer);
    ui.paid.textContent = '';
    if (p.gain) ui.paid.append(row('oy-kazanc', D.tea(), el('b', '', `+${num(p.gain)} ${t('tea')}`), p.bonus ? el('small', '', `${t('runBonus')} +${num(p.bonus)}`) : null, p.extra ? el('small', '', `${t('lvBonus')} +${num(p.extra)}`) : null));
    p.got.forEach((a) => ui.paid.append(row('oy-kazanc rozet', D.cup(), row('oy-kim', el('b', '', a.name[lang() === 'en' ? 1 : 0]), el('small', '', a.text[lang() === 'en' ? 1 : 0])), a.prize ? el('b', '', `+${num(a.prize)}`) : null)));
    if (p.up) {
      const news = S.between(p.up.kind, p.up.from, p.up.to), i = lang() === 'en' ? 1 : 0;
      ui.paid.append(row('oy-kazanc rozet', D.cup(), row('oy-kim', el('b', '', `${t('lv_' + p.up.kind)} ${num(p.up.to)}`), el('small', '', news.length ? `${t('unlocked')}: ${news.map((x) => x.name[i]).join(', ')}` : t('lvUp'))), el('b', '', `+${num(p.up.tea)}`)));
      SES.play('rozet', { ms: 500 });
    }
    paidTimer = setTimeout(() => { ui.paid.textContent = ''; }, 2600 + (p.got.length + (p.up ? 1 : 0)) * 1800);
  }
  // Eklentiyle is yapildikca kurgu leveli artar (js/main.js playDone); oyunlar hic acilmamis olsa da sayilir
  const profile = () => { if (window.ACCHANBAR) window.ACCHANBAR.show(); };      // ana sayfadaki profil guncel kalsin
  function work(minutes) {
    const r = LV.gain(data.purse, 'is', LV.job(minutes)), pay = LV.pay(minutes, r.w), all = pay + (r.up ? r.up.tea : 0);
    data.purse = Object.assign({}, r.w, { tea: r.w.tea + pay }); save(); profile();
    if (window.ACCHANBAR) window.ACCHANBAR.won(`+${num(all)} ${t('tea')}`);
    if (open && ui) { render(); earned({ gain: pay, got: [], up: r.up }); if (r.up) speak('level'); }
    return r.up;
  }
  // Panelde biten is aylik ozete yazilir. kind: 'video' | 'shorts' | 'kapak' | 'render'; names: ciktilarin adlari; more: {dk, kes, rsn}
  function did(kind, names, more) {
    data.purse = AY.add(data.purse, kind, names, more, new Date()); save();
    if (open && ui && ozet) render();
  }
  // ---------- aylik ozet ----------
  const MONTH = { tr: ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'], en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] };
  const monthName = (key) => `${MONTH[lang() === 'en' ? 'en' : 'tr'][+key.slice(5) - 1]} ${key.slice(0, 4)}`;
  const thisMonth = () => AY.monthOf(new Date()), hours = (m) => (m < 60 ? `${m} ${t('mins')}` : `${String(Math.round(m / 6) / 10).replace('.', lang() === 'en' ? '.' : ',')} ${t('hours')}`);
  // Premiere acikken gecen sure (ay -> saniye); bilgisayar uyurken sayilmaz
  const TIME_KEY = 'coliez_sure', TICK_MS = 60000;
  const spent = () => { try { const o = JSON.parse(localStorage.getItem(TIME_KEY)); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } };
  const spentIn = (key) => Math.max(0, Math.floor(+spent()[key]) || 0);
  let ticked = Date.now();
  setInterval(() => {
    const now = Date.now(), add = now - ticked; ticked = now;
    if (add <= 0 || add > TICK_MS * 3) return;
    const o = spent(), key = thisMonth(), last = Object.keys(o).filter((k) => /^\d{4}-\d\d$/.test(k)).sort().slice(-13);
    try { localStorage.setItem(TIME_KEY, JSON.stringify(Object.assign(last.reduce((r, k) => Object.assign(r, { [k]: o[k] }), {}), { [key]: spentIn(key) + Math.round(add / 1000) }))); } catch (e) { /* depo dolu */ }
  }, TICK_MS);
  let ozetAy = '';
  function monthPic(key) {
    const c = window.ACSTUDIO && window.ACSTUDIO.channelInfo && window.ACSTUDIO.channelInfo(), s = AY.summary(data.purse, key); let photo = '';
    try { if (c && c.resim) photo = 'data:image/jpeg;base64,' + require('fs').readFileSync(c.resim).toString('base64'); } catch (e) { /* resim silinmis: cizim yuz konur */ }
    return window.ACAYRESIM.month({ name: (c && (c.ad || c.kulp)) || t('you'), photo, frame: S.worn(data.purse, 'cerceve'), month: monthName(key), head: t('monthHead'),
      nums: [[num(s.video), t('mVideo')], [num(s.shorts), t('mShorts')], [num(s.kapak), t('mCover')], [num(s.render), t('mRender')], [hours(s.dk), t('mTime')], [hours(Math.round(s.kes / 60)), t('mCut')], [hours(Math.round(s.rsn / 60)), t('mRenderTime')], [hours(Math.round(spentIn(key) / 60)), t('mPremiere')]], foot: footOf(s, AY.summary(data.purse, AY.before(key))) });
  }
  // Alttaki iki satir: gecen ayla karsilastirma ve atilan bosluk orani / galibiyet
  function footOf(s, was) {
    if (!s.any) return [t(s.key === window.ACAYOZET.monthOf(new Date()) ? 'monthNone' : 'monthFoot')];
    const diff = (k, name) => { const d = s[k] - was[k]; return `${d > 0 ? '+' : ''}${num(d).replace('-', '\u2212')} ${t(name)}`; }, part = s.dk ? Math.min(100, Math.round(s.kes / 60 / s.dk * 100)) : 0;
    return [was.any ? `${t('mVs')}: ${diff('video', 'mVideo')}, ${diff('shorts', 'mShorts')}` : t('monthFoot'), [part ? `${t('mPart')}: ${lang() === 'en' ? part + '%' : '%' + part}` : '', s.win ? `${t('mWins')}: ${num(s.win)}` : ''].filter(Boolean).join('  ·  ')].filter(Boolean);
  }
  async function keepMonth(key, b) {
    const A = window.ACF, was = b.textContent; b.disabled = true;
    try {
      const path = require('path'), dir = A.rootDir(t('monthly')), file = path.join(dir, `${monthName(key)}.png`);
      require('fs').writeFileSync(file, Buffer.from(window.ACAYRESIM.bytes(await monthPic(key)), 'base64'));
      A.log(`✔ ${t('picSaved')}: ${file}`); b.textContent = t('picSaved');
      A.evalJSX('openFolder(' + JSON.stringify(dir) + ')');
    } catch (e) { A.log('⚠ ' + t('picFail') + ': ' + e.message); b.textContent = t('picFail'); }
    setTimeout(() => { b.textContent = was; b.disabled = false; }, 2500);
  }
  function drawOzet() {
    const now = thisMonth(), key = ozetAy || now, tab = (k) => { const b = btn(k === key ? 'on' : '', monthName(k), () => { ozetAy = k; render(); }, 'ay' + k); b.setAttribute('aria-pressed', k === key); return b; };
    const pic = el('div', 'oz-resim'), b = btn('oz-kaydet', t('savePic'), () => keepMonth(key, b), 'ozkaydet');
    monthPic(key).then((c) => { c.setAttribute('role', 'img'); c.setAttribute('aria-label', monthName(key)); pic.textContent = ''; pic.append(c); }).catch((e) => { pic.textContent = t('picFail'); window.ACF.log('⚠ ' + e.message); });
    ui.table.append(row('oz-sayfa', row('oz-aylar', tab(AY.before(now)), tab(now)), pic, b, el('small', '', t('monthNote'))));
  }
  // Parmak masadayken masa yeniden cizilmez: dokunulan tas degisirse dokunma bosa gider
  let held = 0;
  const release = () => { held = 0; };
  window.addEventListener('pointerup', release); window.addEventListener('pointercancel', release); window.addEventListener('blur', release);
  function later(who, wait) {
    timer = setTimeout(() => { if (held && Date.now() - held < 8000) { later(who, 60); return; } play(who, GAMES[game].bot(GAMES[game].view(state(), who), Math.random)); }, wait);
  }
  function schedule() {
    clearTimeout(timer); clearTimeout(nag);
    if (!open || document.hidden || !game || gate || !ui.help.hidden) return;
    const G = GAMES[game], who = G.turn(state());
    if (who === 1 && G.search) think(G.search(G.view(state()), Math.random), Date.now() + THINK_MIN);
    else if (who) later(who, G.SEATS || G.quick ? TABLE_MIN + Math.random() * TABLE_SPAN : THINK_MIN + Math.random() * THINK_SPAN);
    else if (who === 0) nag = setTimeout(() => speak('long'), LONG_MS);
  }
  // Satranc: arama 12 ms'lik dilimlerle ilerler, arada ekran cizilir ve tiklamalar islenir
  function think(q, at) {
    const move = () => { if (held && Date.now() - held < 8000) timer = setTimeout(move, 60); else play(1, q.action()); };
    const tick = () => { timer = q.step(12) ? setTimeout(move, Math.max(0, at - Date.now())) : setTimeout(tick, 0); };
    timer = setTimeout(tick, 60);
  }
  function sweep(card, who) {   // alinan kart, alanin tarafina suzulur
    const g = cardEl(card, false); g.classList.add('oy-ghost', who === 0 ? 'down' : 'up'); g.tabIndex = -1;
    g.addEventListener('animationend', () => g.remove());
    ui.table.appendChild(g);
  }

  // ---------- kart ve tas ----------
  const RANK = { 1: 'A', 11: 'J', 12: 'Q', 13: 'K' };
  function cardEl(c, live, on, key) {
    const b = btn('oy-card', undefined, on, key);
    if (!on) { b.disabled = true; b.tabIndex = -1; }
    if (c === '??') { b.classList.add('back'); b.setAttribute('aria-label', t('hidden')); return b; }
    const s = c[0], r = RANK[c.slice(1)] || c.slice(1);
    if (s === 'h' || s === 'd') b.classList.add('red');
    b.setAttribute('aria-label', `${t('suit' + s)} ${r}`);
    b.append(el('b', '', r), svg(SUIT[s], 'oy-kucuk'), /[JQK]/.test(r) ? el('em', '', r) : svg(SUIT[s], 'oy-pip'));
    if (/[JQK]/.test(r)) b.classList.add('resimli');
    if (live !== false) { fresh.add(c); if (!seen.has(c)) b.classList.add('gir'); }
    return b;
  }
  function tileEl(id, ind, on) {
    const b = btn('oy-tas', undefined, on, 't' + id), x = window.ACOOKEY.info(id, ind);
    if (x.fake) { b.classList.add('fake', 'c' + x.c); b.append(svg('M12 2l2.6 6.6 7 .4-5.4 4.5 1.8 6.8-6-3.8-6 3.8 1.8-6.8L2.4 9l7-.4z', 'oy-star')); b.setAttribute('aria-label', `${t('fake')}: ${t('color' + x.c)} ${x.n}`); }
    else { b.classList.add('c' + x.c); b.append(el('b', '', String(x.n)), el('i')); b.setAttribute('aria-label', `${t('color' + x.c)} ${x.n}${x.wild ? ', ' + t('wild') : ''}`); }
    if (x.wild) b.classList.add('wild');
    fresh.add(id);
    if (!seen.has(id)) b.classList.add('gir');
    return b;
  }
  // Secme ekranindaki sahneler icin tiklanmayan kart / tas
  const still = (b) => { const s = el('span', b.className.replace(' gir', '')); s.append(...b.childNodes); return s; };
  const MAKE = { card: (c) => still(cardEl(c, false)), tile: (x) => still(tileEl(x + '_0', 'r13_0')), piece: (p) => piece(p) };
  const row = (cls, ...kids) => { const r = el('div', cls); r.append(...kids.filter(Boolean)); return r; };
  const tag = (text) => el('small', 'oy-tag', text);

  // ---------- oyunlarin cizimi ----------
  function result(title, rows, label, on) {
    const x = row('oy-result', el('b', '', title));
    if (rows) {
      const g = el('div', 'oy-grid');
      [''].concat(t('you'), t('me')).forEach((h) => g.appendChild(el('small', '', h)));
      rows.forEach((r) => r.forEach((v) => g.appendChild(el('span', '', String(v)))));
      x.appendChild(g);
    }
    x.appendChild(btn('oy-go', label, on, 'next'));
    return x;
  }
  function drawPisti(s) {
    ui.score.textContent = `${t('you')} ${s.score[0]}  ·  ${t('coliez')} ${s.score[1]}`;
    const backs = row('oy-hand small', ...s.hands[1].map(() => cardEl('??', false)));
    let mid;
    if (s.phase === 'play') {
      const top = s.table[s.table.length - 1];
      const pile = row('oy-pile', ...(s.table.length > 1 ? [cardEl('??', false)] : []), top ? cardEl(top) : el('span', 'oy-slot', t('empty')));
      mid = row('oy-mid', row('oy-col', tag(`${t('deck')} ${s.deck.length}`), s.deck.length ? cardEl('??', false) : el('span', 'oy-slot')), row('oy-col', tag(`${t('pile')} ${s.table.length}`), pile));
    } else {
      const res = s.result.rows, line = (k, f) => [t(k), res[0][f], res[1][f]];
      mid = result(s.phase === 'match' ? t(s.result.winner === 0 ? 'youWon' : 'iWon') : t('handOver'), [line('cardPts', 'cards'), line('most', 'most'), line('pistiPts', 'pisti'), line('total', 'total')],
        t(s.phase === 'match' ? 'newMatch' : 'next'), () => play(0, { t: s.phase === 'match' ? 'new' : 'next' }));
    }
    ui.table.append(backs, mid);
    ui.mine.append(row('oy-hand', ...s.hands[0].map((c, i) => cardEl(c, true, () => { if (s.turn === 0) play(0, { t: 'play', c }); }, 'h' + i))));
    ui.acts.append(tag(s.phase === 'play' ? t(s.turn === 0 ? 'yourTurn' : 'thinking') : ''));
  }
  function draw21(s) {
    const G = window.ACO21, v = G.view(s), can = G.can(s);
    const sum = (c) => (c.indexOf('??') >= 0 || !c.length ? '' : ' ' + G.total(c).n);
    ui.table.append(row('oy-col', tag(t('dealer') + sum(v.dealer)), row('oy-hand', ...(v.dealer.length ? v.dealer.map((c) => cardEl(c, c !== '??')) : [el('span', 'oy-slot'), el('span', 'oy-slot')]))), el('p', 'oy-kural21', t('rule21')));
    if (v.hands.length) ui.table.append(row('oy-bahis', ...v.hands.map((h) => D.stack(h.bet))));
    ui.mine.append(...v.hands.map((h, i) => {
      const n = G.total(h.c).n, note = h.res ? t(n > 21 ? 'bust' : h.res === 'bj' ? 'bj' : h.res) : '';
      const x = row('oy-col', tag(`${t('you')} ${n}  ·  ${h.bet}${note ? '  ·  ' + note : ''}`), row('oy-hand', ...h.c.map((c) => cardEl(c))));
      if (v.hands.length > 1 && i === v.active && s.phase === 'play') x.classList.add('on');
      return x;
    }));
    if (s.phase === 'play') {
      const a = (k, type, ok, key) => { const b = btn('', t(k), () => play(0, { t: type }), key); b.disabled = !ok; return b; };
      ui.acts.append(a('hit', 'hit', true, 'hit'), a('stand', 'stand', true, 'stand'), a('double', 'double', can.double, 'double'), a('split', 'split', can.split, 'split'), btn('', t('hint'), () => { tip = G.hint(state()); render(); tip = null; }, 'hint'));
      if (tip) { const b = ui.acts.querySelector(`[data-k="${tip}"]`); if (b) b.classList.add('oy-ipucu'); }
    } else if (s.phase === 'sigorta') {
      const sure = btn('', `${t('insure')} (${s.bet / 2})`, () => play(0, { t: 'insure', v: true }), 'insure'); sure.disabled = s.chips < s.bet / 2;
      ui.acts.append(row('oy-hint', el('span', '', t('insureAsk'))), sure, btn('oy-go', t('noInsure'), () => play(0, { t: 'insure', v: false }), 'next'));
    } else if (s.phase === 'dealer') ui.acts.append(tag(t('thinking')));
    else if (s.chips < G.BETS[0]) ui.acts.append(btn('oy-go', t('restart'), () => play(0, { t: 'restart' }), 'restart'));
    else ui.acts.append(tag(t('bet')), ...G.BETS.map((n) => { const b = btn('oy-pulbtn' + (n === s.bet ? ' son' : ''), undefined, () => play(0, { t: 'bet', v: n }), 'bet' + n); b.append(D.chip(n)); b.setAttribute('aria-label', String(n)); b.disabled = n > s.chips; return b; }));
  }

  // ---------- okey istakasi ----------
  function syncRack(hand) {
    const rack = Array.from({ length: SLOTS }, (_, i) => (hand.indexOf(data.rack[i]) >= 0 ? data.rack[i] : null));
    hand.filter((x) => rack.indexOf(x) < 0).forEach((x) => { rack[rack.indexOf(null)] = x; });
    data.rack = rack;
  }
  function sortRack(kind) {
    const s = state(), a = window.ACOOKEY.arrange(s.hands[0], s.ind, kind);
    data.rack = window.ACOOKEY.lay(a.sets, a.rest, s.ind, ROW);
    picked = null; save(); render();
    if (!gate && !dealing) SES.play('tasdiz', { vol: 0.8 });
  }
  // Tasin sag yarisina birakilan onun sagina girer; klavyede gidis yonune gore
  function rightHalf(slot, e, from) {
    const r = slot.getBoundingClientRect();
    return e && e.clientX > 0 ? e.clientX > r.left + r.width / 2 : +slot.dataset.slot > from;
  }
  function moveTile(from, to, after) {
    const m = window.ACOOKEY.insert(data.rack, from, to, !!after, ROW); data.rack = m.rack;
    picked = null; save(); render(); SES.play('tas', { vol: 0.5 });
    const f = ui.mine.querySelector(`[data-slot="${m.at}"]`); if (f) f.focus();
  }
  const myTurn = (s) => s.phase === 'play' && s.turn === 0;
  const full = (s) => s.hands[0].length === 15;
  function throwTile(kind, id) {
    const s = state();
    if (!id || !myTurn(s) || !full(s)) return;
    if (!play(0, { t: kind, x: id }) && kind === 'finish') { speak('badFinish'); SES.play('yetmez'); }
  }
  function startDrag(e, drop) {
    if (e.button) return;
    drag = { drop, x: e.clientX, y: e.clientY, ghost: null, node: e.currentTarget, size: e.currentTarget.getBoundingClientRect() };
    window.addEventListener('pointermove', onDrag);
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', stopDrag);
  }
  function onDrag(e) {
    if (!drag) return;
    if (!drag.ghost) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < DRAG_PX) return;
      const size = drag.size;
      drag.ghost = drag.node.cloneNode(true); drag.ghost.classList.add('oy-drag'); drag.ghost.style.width = size.width + 'px'; drag.ghost.style.height = size.height + 'px'; box.appendChild(drag.ghost);
      const rack = ui.mine.querySelector('.oy-rack'); if (rack) rack.classList.add('tasvar');
    }
    drag.ghost.style.transform = `translate(${e.clientX - 14}px,${e.clientY - 20}px)`;
    mark(e);
  }
  // Tas nereye girecekse orada ince bir cizgi yanar
  function mark(e) {
    ui.mine.querySelectorAll('.arasol,.arasag').forEach((x) => x.classList.remove('arasol', 'arasag'));
    const at = e && document.elementFromPoint(e.clientX, e.clientY), slot = at && at.closest('.oy-tas[data-slot]');
    if (slot && slot !== drag.node) slot.classList.add(rightHalf(slot, e, 0) ? 'arasag' : 'arasol');
  }
  function stopDrag() {
    if (drag && drag.ghost && ui) mark(null);
    if (drag && drag.ghost) drag.ghost.remove();
    drag = null;
    window.removeEventListener('pointermove', onDrag); window.removeEventListener('pointerup', endDrag); window.removeEventListener('pointercancel', stopDrag);
  }
  function endDrag(e) {
    const d = drag;
    stopDrag();
    if (!d || !d.ghost) return;
    const rack = ui.mine.querySelector('.oy-rack'); if (rack && picked === null) rack.classList.remove('tasvar');
    swallow = true; setTimeout(() => { swallow = false; }, 0);
    const at = document.elementFromPoint(e.clientX, e.clientY);
    if (at) d.drop(at, e);
  }
  function dropTile(from, at, e) {
    const slot = at.closest('[data-slot]');
    if (slot) moveTile(from, +slot.dataset.slot, rightHalf(slot, e, from));
    else if (at.closest('[data-drop]')) throwTile('discard', data.rack[from]);
    else if (at.closest('[data-end]')) throwTile('finish', data.rack[from]);   // son tas ortaya birakilir: bitis
  }
  function slotEl(s, i) {
    const id = data.rack[i];
    const press = (e) => {
      if (swallow) return;
      if (picked === null) { if (id) { picked = i; render(); SES.play('tik'); } return; }
      if (picked === i) { picked = null; render(); return; }
      moveTile(picked, i, rightHalf(b, e, picked));
    };
    const b = id ? tileEl(id, s.ind, press) : btn('oy-bos', '', press, 'slot' + i);
    if (!id) b.setAttribute('aria-label', t('empty'));
    else b.addEventListener('pointerdown', (e) => startDrag(e, (at, up) => dropTile(i, at, up)));
    if (picked === i) b.classList.add('sec');
    b.dataset.slot = i;
    return b;
  }
  // Ortadan ya da soldakinin attigindan al; slot verilirse tas istakada oraya konur
  function getTile(kind, slot, after) {
    if (!play(0, { t: kind }) || slot === undefined) return;
    const h = state().hands[0], from = data.rack.indexOf(h[h.length - 1]);
    if (state().phase === 'play' && from >= 0 && from !== slot) moveTile(from, slot, after);
  }
  const names = ['you', 'coliez', 'p2', 'p3'];
  function seatEl(s, p) {
    const un = !p && V.titleEl(data.purse, lang() === 'en'), ad = el('b', '', un ? undefined : t(names[p])); if (un) ad.append(un);
    const x = row('oy-seat s' + p + (p ? '' : ' oy-ben'), p ? D.face(names[p]) : V.framed(D.face('you'), data.purse), row('oy-kim', ad, el('span', '', String(s.points[p]))));
    if (s.phase === 'play' && s.turn === p) x.classList.add('on');
    return x;
  }
  function pileEl(s, p) {   // p'nin attigi taslar, kendi saginda; yalnizca en ustteki gorunur
    const pile = s.piles[p], top = pile[pile.length - 1], can = p === 3 && myTurn(s) && !full(s) && !!top;
    const tile = top ? tileEl(top, s.ind, can ? () => { if (!swallow) getTile('take'); } : undefined) : el('span', 'oy-slot tas');
    if (top && !can) tile.disabled = true;
    const x = row('oy-pile4 a' + p, tile);
    if (can) {
      tile.dataset.k = 'take'; tile.classList.add('alinir'); x.append(tag(t('take')));
      tile.addEventListener('pointerdown', (e) => startDrag(e, (at, up) => dropNew('take', at, up)));
    }
    if (p === 0) {
      if (myTurn(s) && full(s)) x.classList.add('atilir');
      x.dataset.drop = '1'; x.append(tag(t('discard')));
      x.onclick = () => { if (picked !== null) throwTile('discard', data.rack[picked]); };
    }
    return x;
  }
  function dropNew(kind, at, e) {
    const slot = at.closest('[data-slot]');
    if (slot || at.closest('.oy-rack')) getTile(kind, slot ? +slot.dataset.slot : undefined, !!slot && rightHalf(slot, e, 0));
  }
  function okeyEnd(s) {
    const r = s.result, who = r.who, how = { cift: 'byPairs', okey: 'byOkey', okeyCift: 'byOkey' }[r.kind], over = s.phase === 'match';
    const champ = over && window.ACOOKEY.winners(s.points), name = over ? (champ.indexOf(0) >= 0 ? 0 : champ[0]) : who;
    const title = who === null && !over ? t('draw') : name === 0 ? t('youWon') : `${t(names[name])} ${t('won')}`;
    const box4 = result(title, null, t(over ? 'newMatch' : 'next'), () => play(0, { t: over ? 'new' : 'next' }));
    if (how) box4.insertBefore(el('small', 'oy-how', t(how)), box4.children[1]);
    box4.insertBefore(row('oy-seats', ...names.map((_, p) => { const x = seatEl(s, p); if (who !== null && p !== who) x.append(el('i', '', `-${r.loss}`)); return x; })), box4.lastChild);
    ui.table.append(box4);
    if (who !== null && r.kind !== 'gosterge') ui.table.append(row('oy-shown', ...window.ACOOKEY.arrange(s.hands[who], s.ind, /ift/.test(r.kind) ? 'cift' : 'per').sets.map((g) => row('oy-set', ...g.map((x) => tileEl(x, s.ind))))));
  }
  function drawOkey(s) {
    syncRack(s.hands[0]);
    if (s.phase !== 'play') okeyEnd(s);
    else {
      const idle = myTurn(s) && !full(s), stock = btn('oy-tas oy-deste', undefined, () => { if (!swallow) getTile('draw'); }, 'draw');
      stock.append(el('b', '', String(s.stock.length))); stock.setAttribute('aria-label', `${t('stock')} ${s.stock.length}`); stock.disabled = !idle;
      if (idle) { stock.classList.add('alinir'); stock.addEventListener('pointerdown', (e) => startDrag(e, (at, up) => dropNew('draw', at, up))); }
      const mid = row('oy-orta', row('oy-col', tag(t('indicator')), tileEl(s.ind, s.ind)), row('oy-col', tag(t('stock')), stock));
      mid.dataset.end = '1';
      ui.table.append(row('oy-okey', pileEl(s, 2), seatEl(s, 2), pileEl(s, 1), seatEl(s, 3), mid, seatEl(s, 1), pileEl(s, 3), seatEl(s, 0), pileEl(s, 0)));
    }
    const shelf = (from) => row('oy-raf', ...Array.from({ length: ROW }, (_, i) => slotEl(s, from + i)));
    ui.mine.append(row('oy-rack' + (picked === null ? '' : ' tasvar'), shelf(0), shelf(ROW)));
    if (s.phase !== 'play') return;
    const chosen = picked === null ? null : data.rack[picked], can = myTurn(s) && full(s) && !!chosen;
    const throwB = btn('', t('discard'), () => throwTile('discard', chosen), 'discard'), endB = btn('', t('finish'), () => throwTile('finish', chosen), 'finish');
    throwB.disabled = endB.disabled = !can;
    ui.acts.append(btn('', t('sortRun'), () => sortRack('per'), 'sort'), btn('', t('sortPair'), () => sortRack('cift'), 'pairs'), throwB, endB);
    if (window.ACOOKEY.canShow(s, 0)) ui.acts.append(btn('oy-go', t('show'), () => play(0, { t: 'show' }), 'show'));
    ui.acts.append(row('oy-hint', el('span', '', myTurn(s) ? t(full(s) ? 'throwTile' : 'pickTile') : `${t(names[s.turn])} ${t('waits')}`)));
  }

  // ---------- satranc ----------
  // Taslar kendi cizimimiz (45x45)
  const PIECE = {
    p: 'M22.5 9a6 6 0 0 1 3.600 10.800c3 2 4.400 5.200 4.600 9.200H14.300c.2-4 1.600-7.200 4.600-9.200A6 6 0 0 1 22.500 9zM12 32h21l2 7H10z',
    r: 'M11 8h5v4h4V8h5v4h4V8h5v9l-4 3v11l4 4v4H11v-4l4-4V20l-4-3z',
    n: 'M13 39l1-8c1-6 6-8 8-12-3 2-6 5-10 5-3 0-4-3-2-6l8-8 1-5 4 4c8 2 11 9 11 19v11z',
    b: 'M22.5 5a3 3 0 0 1 2 5.200c5 3.800 8 8.800 8 13.800 0 4-2 6-4 7.500l1 3.500h-14l1-3.500c-2-1.500-4-3.500-4-7.500 0-5 3-10 8-13.800a3 3 0 0 1 2-5.200zM11 36h23v4H11z',
    q: 'M7 13l8 10 2-15 5.500 14L28 8l2 15 8-10-4 20v7H11v-7z',
    k: 'M21 4h3v4h4v3h-4v5c5-4 13-2 13 5 0 5-4 8-6 11v8H14v-8c-2-3-6-6-6-11 0-7 8-9 13-5v-5h-4V8h4z'
  };
  let picks = -1, way = null, promo = null, arm = false, tip = null, tipJob = 0;
  function piece(p) {
    const s = svg(PIECE[p.toLowerCase()], 'oy-piece ' + (p === p.toUpperCase() ? 'w' : 'b'));
    s.setAttribute('viewBox', '0 0 45 45');
    return s;
  }
  function moveChess(from, to, kind) {
    const s = state(), list = window.ACOSATRANC.moves(s).filter((m) => m.from === from && m.to === to);
    if (window.ACOSATRANC.turn(s) !== 0 || !list.length) return false;
    if (list[0].promo && !kind) { promo = { from, to }; picks = from; render(); return true; }
    picks = -1; promo = null;
    return play(0, { t: 'move', from, to, promo: kind });
  }
  // Ipucu: rakibin 'orta' aramasi kullanici icin yapilir; kare kare isaretlenir, hamleyi kisi yapar
  function chessTip() {
    const G = window.ACOSATRANC, s = state(), job = G.search(Object.assign(G.view(s), { level: 'zor' }), Math.random, { budget: 900 });
    clearTimeout(tipJob);
    const step = () => {
      if (game !== 'satranc' || state() !== s) return;
      if (!job.step(12)) { tipJob = setTimeout(step, 0); return; }
      const m = job.action(); picks = -1; tip = [m.from, m.to]; render(); tip = null;
    };
    step();
  }
  // Alinan taslar: baslangictakinden eksilenler (terfi eden piyon fazladan vezir sayilmaz)
  const FULL = { q: 1, r: 2, b: 2, n: 2, p: 8 };
  function taken(board, white) {
    const have = (k) => board.split(white ? k.toUpperCase() : k).length - 1, extra = ['q', 'r', 'b', 'n'].reduce((n, k) => n + Math.max(0, have(k) - FULL[k]), 0), out = [];
    for (const k of ['q', 'r', 'b', 'n', 'p']) for (let i = have(k) + (k === 'p' ? extra : 0); i < FULL[k]; i++) out.push(k);
    return row('oy-alinan', ...out.map((k) => piece(white ? k.toUpperCase() : k)));
  }
  function drawSatranc(s) {
    const G = window.ACOSATRANC, mine = G.turn(s) === 0, white = G.mine(s) === 'w', legal = mine ? G.moves(s) : [], targets = picks < 0 ? [] : legal.filter((m) => m.from === picks).map((m) => m.to);
    const checked = G.inCheck(G.posOf(s)) ? s.board.indexOf(s.side === 'w' ? 'K' : 'k') : -1;
    ui.score.textContent = t(s.level);
    const board = el('div', 'oy-board');
    for (let n = 0; n < 64; n++) {      // siyahla oynayan tahtayi kendi tarafindan gorur
      const i = white ? n : 63 - n, p = s.board[i], light = p !== '.' && p === p.toUpperCase(), own = p !== '.' && light === white;
      const sq = btn(`oy-sq ${((i >> 3) + (i & 7)) & 1 ? 'koyu' : 'acik'}`, undefined, () => {
        if (swallow) return;
        if (targets.indexOf(i) >= 0) { moveChess(picks, i); return; }
        picks = mine && own && picks !== i ? i : -1; promo = null; render();
      }, 'q' + i);
      sq.dataset.sq = i;
      sq.setAttribute('aria-label', `${G.name(i)}${p === '.' ? '' : ' ' + t((light ? 'white' : 'black') + p.toLowerCase())}`);
      if (s.last && s.last.indexOf(i) >= 0) sq.classList.add('son');
      if (i === picks) sq.classList.add('sec');
      if (tip && tip.indexOf(i) >= 0) sq.classList.add('ipucu');
      if (i === checked) sq.classList.add('sah');
      if (targets.indexOf(i) >= 0) sq.classList.add(p === '.' ? 'git' : 'al');
      if (p !== '.') sq.appendChild(piece(p));
      if (mine && own) sq.addEventListener('pointerdown', (e) => startDrag(e, (at) => {
        const to = at.closest('[data-sq]');
        if (to) { picks = i; if (!moveChess(i, +to.dataset.sq)) render(); }
      }));
      board.appendChild(sq);
    }
    ui.table.append(taken(s.board, white), board, taken(s.board, !white));
    if (promo) {
      ui.acts.append(tag(t('promote')), ...['q', 'r', 'b', 'n'].map((k) => { const b = btn('oy-promo', undefined, () => moveChess(promo.from, promo.to, k), 'p' + k); b.appendChild(piece(white ? k.toUpperCase() : k)); b.setAttribute('aria-label', t((white ? 'white' : 'black') + k)); return b; }));
      return;
    }
    if (s.phase === 'done') {
      ui.acts.append(el('b', 'oy-end', s.status === 'mate' ? t(s.side !== G.mine(s) ? 'youWon' : 'iWon') : t(s.status)), btn('oy-go', t('newGame'), () => { picks = -1; play(0, { t: 'new' }); }, 'next'));
    } else {
      const undo = btn('', t('undo'), () => { picks = -1; play(0, { t: 'undo' }); }, 'undo'); undo.disabled = !s.past.some((x) => x.side === G.mine(s));
      const again = btn(arm ? 'oy-go' : '', t(arm ? 'sure' : 'newGame'), () => { if (!arm) { arm = true; render(); return; } fresh1(); react(['start']); SES.moved(game, ['start'], 0); schedule(); }, 'again');   // yarim birakilan mac seriyi korumaz
      const help = btn('', t('hint'), chessTip, 'hint'); help.disabled = !mine;
      ui.acts.append(undo, help, again, tag(t(mine ? 'yourTurn' : 'thinking')));
    }
  }
  const levels = (s) => s.past.length && s.phase === 'play' ? row('oy-levels', tag(t(s.level))) : row('oy-levels', ...GAMES[game].LEVELS.map((v) => { const b = btn(v === s.level ? 'oy-go' : '', t(v), () => play(0, { t: 'level', v }), 'lv' + v); b.setAttribute('aria-pressed', v === s.level); return b; }));
  function chessOptions(s) {
    const G = window.ACOSATRANC, white = G.mine(s) === 'w';
    return [levels(s), G.canSwap(s) && row('oy-levels', ...['w', 'b'].map((c) => { const on = white === (c === 'w'), b = btn(on ? 'oy-go' : '', t(c === 'w' ? 'white' : 'black'), () => { if (!on) play(0, { t: 'swap' }); }, 'renk' + c); b.setAttribute('aria-pressed', on); return b; }))];
  }

  // ---------- tavla ----------
  const mover = (s) => (window.ACOTAVLA.turn(s) === 0 ? window.ACOTAVLA.moves(s) : []);
  // Bir pulun kalan zarlarla ulasabilecegi yerler: hane -> [adimlar]
  // Ayni yere iki yoldan gidilebiliyorsa pul kirmayan yol secilir (kirmak isteyen tek zar oynar)
  function reach(s, from) {
    const G = window.ACOTAVLA, out = new Map(), hit = new Map();
    let edge = [{ s, at: from, path: [] }];
    while (edge.length) {
      const next = [];
      for (const e of edge) for (const m of mover(e.s)) {
        if (m.from !== e.at) continue;
        const path = e.path.concat({ t: 'move', from: m.from, d: m.d }), r = G.act(e.s, 0, { t: 'move', from: m.from, d: m.d }), hits = (e.hits || 0) + (r && r.ev.indexOf('youHit') >= 0 ? 1 : 0);
        if (!out.has(m.to) || (out.get(m.to).length === path.length && hits < hit.get(m.to))) { out.set(m.to, path); hit.set(m.to, hits); }
        if (m.to > 0 && r && r.state.phase === 'oyna') next.push({ s: r.state, at: m.to, path, hits });
      }
      edge = next;
    }
    return out;
  }
  function movePul(from, to) {
    const path = reach(state(), from).get(to);
    if (path) path.forEach((a) => play(0, a));
    return !!path;
  }
  function discs(n, mine, max) {
    const x = el('span', 'tv-pullar ' + (mine ? 'ben' : 'o')), show = Math.min(n, max || 5);
    for (let i = 0; i < show; i++) x.appendChild(el('span', 'tv-pul'));
    if (n > show) x.lastChild.textContent = String(n);
    return x;
  }
  function drawTavla(s) {
    const G = window.ACOTAVLA, me = s.pts[0], op = s.pts[1], mine = G.turn(s) === 0;
    ui.score.textContent = `${t('you')} ${s.score[0]}  ·  ${t('coliez')} ${s.score[1]}  /  ${G.goal(s)}`;
    if (s.phase === 'hand' || s.phase === 'match') {
      const r = s.result, x = result(t(r.winner === 0 ? 'youWon' : 'iWon'), null, t(s.phase === 'match' ? 'newMatch' : 'nextGame'), () => play(0, { t: s.phase === 'match' ? 'new' : 'next' }));
      if (r.mars) x.insertBefore(el('small', 'oy-how', t('mars')), x.lastChild);
      x.insertBefore(el('b', 'tv-skor', `${s.score[0]} - ${s.score[1]}`), x.lastChild);
      ui.table.append(x);
      return;
    }
    const legal = mover(s), sources = new Set(legal.map((m) => m.from));
    if (me[25] && sources.has(25)) pul = 25;
    if (!sources.has(pul)) pul = -1;
    const goes = pul < 0 ? new Map() : reach(s, pul);
    const press = (q) => () => {
      if (swallow) return;
      if (pul >= 0 && goes.has(q)) { movePul(pul, q); return; }
      pul = sources.has(q) && pul !== q ? q : -1; render();
    };
    const grab = (b, q) => { if (sources.has(q)) b.addEventListener('pointerdown', (e) => startDrag(e, (at) => { const to = at.closest('[data-q]'); if (to) movePul(q, +to.dataset.q); })); };
    const was = s.last, trail = (q) => was && [was.from, was.to].some((z) => (was.who === 0 ? z : 25 - z) === q);
    const point = (q, top) => {
      const m = me[q], o = op[25 - q], b = btn(`tv-hane ${top ? 'ust' : 'alt'} ${q % 2 ? 'koyu' : 'acik'}`, undefined, press(q), 'z' + q);
      b.dataset.q = q; b.setAttribute('aria-label', `${q}. ${t('point')}${m || o ? `: ${m || o} ${t('checkers')}, ${t(m ? 'you' : 'coliez')}` : ''}`);
      if (m || o) b.append(discs(m || o, !!m));
      if (sources.has(q)) b.classList.add('oynar');
      if (q === pul) b.classList.add('sec');
      if (goes.has(q)) b.classList.add('git');
      if (tip && tip.indexOf(q) >= 0) b.classList.add('ipucu');
      if (trail(q)) b.classList.add('son');
      grab(b, q);
      return b;
    };
    const half = (a, b) => row('tv-yari', row('tv-sira', ...a.map((q) => point(q, true))), row('tv-sira', ...b.map((q) => point(q, false))));
    const barB = btn('tv-kirik' + (pul === 25 ? ' sec' : ''), undefined, press(25), 'z25'); barB.setAttribute('aria-label', `${t('bar')} ${me[25]}`);
    if (me[25]) barB.append(discs(me[25], true, 3));
    grab(barB, 25);
    const bar = row('tv-orta', op[25] ? discs(op[25], false, 3) : el('span'), barB);
    const offB = btn('tv-cep' + (goes.has(0) ? ' git' : ''), undefined, press(0), 'z0'); offB.dataset.q = 0; offB.setAttribute('aria-label', `${t('off')} ${me[0]}`);
    const flat = (n, own) => { const x = el('span', 'tv-toplanan ' + (own ? 'ben' : 'o')); for (let i = 0; i < n; i++) x.appendChild(el('i')); return x; };
    offB.append(flat(me[0], true));
    const range = (a, b) => Array.from({ length: Math.abs(b - a) + 1 }, (_, i) => a + (b > a ? i : -i));
    const board = row('tv-tahta', row('tv-cepler', flat(op[0], false)), half(range(13, 18), range(12, 7)), bar, half(range(19, 24), range(6, 1)), row('tv-cepler', offB));
    const left = s.left.slice(), dice = s.dice[0] === s.dice[1] ? [0, 1, 2, 3].map(() => s.dice[0]) : s.dice, shown = s.phase === 'at' ? (s.open || []) : dice;
    // kullanilan zar soluklasir
    const faces = shown.map((d) => { const i = left.indexOf(d); if (i >= 0) left.splice(i, 1); return D.die(d, s.phase !== 'at' && i < 0); });
    board.append(row('tv-zarlar ' + (s.turn === 0 ? 'ben' : 'o') + (s.phase === 'oyna' && !s.past.length ? ' at' : ''), ...faces));
    ui.table.append(tag(`${t('coliez')}: ${G.pips(op)} ${t('pips')}`), board, tag(`${t('you')}: ${G.pips(me)} ${t('pips')}`));
    if (!mine) { ui.acts.append(tag(t('thinking'))); return; }
    if (s.phase === 'at') { ui.acts.append(btn('oy-go tv-at', t('zar'), () => play(0, { t: 'roll' }), 'zar')); return; }
    if (s.phase === 'pas') { ui.acts.append(tag(t('noMove')), btn('oy-go', t('pass'), () => play(0, { t: 'pass' }), 'pas')); return; }
    const undo = btn('', t('undo'), () => play(0, { t: 'undo' }), 'undo'); undo.disabled = !s.past.length;
    ui.acts.append(undo);
    if (s.phase === 'tamam') ui.acts.append(btn('oy-go', t('endTurn'), () => play(0, { t: 'done' }), 'done'));
    else ui.acts.append(btn('', t('hint'), () => { const m = G.hint(state()); if (!m) return; pul = -1; tip = [m.from, m.to]; render(); tip = null; }, 'hint'), tag(t('yourTurn')));
  }

  // ---------- dama ----------
  function drawDama(s) {
    const G = window.ACODAMA, mine = G.turn(s) === 0, legal = mine ? G.legal(s) : [], from = new Set(legal.map((m) => m.from)), must = legal.length && legal[0].caps.length > 0;
    if (!from.has(picks)) picks = -1;
    if (way && (way[0].from !== picks || !mine)) way = null;
    const goes = legal.filter((m) => m.from === picks), trail = s.last ? s.last.path : [];
    const left = (p) => s.board.split('').filter((c) => G.own(c, p)).length;
    ui.score.textContent = t(s.level);
    // Ayni yere giden iki yol baska taslari yiyorsa hangisi oldugu sorulur: oyuncu yiyecegi tasa dokunur
    const settle = (list) => { if (window.ACODAMA.routes(list).length < 2) return play(0, { t: 'move', from: list[0].from, to: list[0].to, path: list[0].path }); picks = list[0].from; way = list; render(); return true; };
    const move = (a, b) => { const l = legal.filter((m) => m.from === a && m.to === b); return l.length ? settle(l) : false; };
    const ask = way ? G.differ(way) : [];
    const board = el('div', 'oy-board dm-tahta');
    for (let i = 0; i < 64; i++) {
      const c = s.board[i], sq = btn(`oy-sq ${((i >> 3) + (i & 7)) & 1 ? 'koyu' : 'acik'}`, undefined, () => {
        if (swallow) return;
        if (ask.indexOf(i) >= 0) { settle(way.filter((m) => m.caps.indexOf(i) >= 0)); return; }
        way = null;
        if (goes.some((m) => m.to === i)) { move(picks, i); return; }
        picks = from.has(i) && picks !== i ? i : -1; render();
      }, 'q' + i);
      sq.dataset.sq = i;
      sq.setAttribute('aria-label', `${window.ACOSATRANC.name(i)}${c === '.' ? '' : ` ${t(G.own(c, 0) ? 'you' : 'coliez')} ${t(G.king(c) ? 'king' : 'man')}`}`);
      if (trail.indexOf(i) >= 0) sq.classList.add('son');
      if (i === picks) sq.classList.add('sec');
      if (tip && tip.indexOf(i) >= 0) sq.classList.add('ipucu');
      if (goes.some((m) => m.to === i)) sq.classList.add('git');
      if (way ? ask.indexOf(i) >= 0 : goes.some((m) => m.caps.indexOf(i) >= 0)) sq.classList.add('al');
      if (must && from.has(i)) sq.classList.add('yemeli');
      if (c !== '.') sq.appendChild(D.disc(c));
      if (from.has(i)) sq.addEventListener('pointerdown', (e) => startDrag(e, (at) => { const to = at.closest('[data-sq]'); if (to && !move(i, +to.dataset.sq)) { picks = i; render(); } }));
      board.appendChild(sq);
    }
    ui.table.append(tag(`${t('coliez')}: ${left(1)}`), board, tag(`${t('you')}: ${left(0)}`));
    if (s.phase === 'done') { ui.acts.append(el('b', 'oy-end', s.status === 'bitti' ? t(s.winner === 0 ? 'youWon' : 'iWon') : t(s.status)), btn('oy-go', t('newGame'), () => play(0, { t: 'new' }), 'next')); return; }
    const undo = btn('', t('undo'), () => play(0, { t: 'undo' }), 'undo'); undo.disabled = !mine || !s.past.some((x) => x.side === 0);
    const help = btn('', t('hint'), () => {
      const q = G.search(Object.assign(G.view(s), { level: 'zor' }), () => 0, { budget: 700 });
      clearTimeout(tipJob);
      const step = () => { if (game !== 'dama' || state() !== s) return; if (!q.step(12)) { tipJob = setTimeout(step, 0); return; } const m = q.action(); picks = -1; tip = [m.from, m.to]; render(); tip = null; };
      step();
    }, 'hint'); help.disabled = !mine;
    ui.acts.append(undo, help, tag(t(!mine ? 'thinking' : way ? 'whichWay' : must ? 'mustEat' : 'yourTurn')));
  }

  // ---------- cay ve basarimlar ----------
  const at2 = (pair) => pair[lang() === 'en' ? 1 : 0];
  function drawBadges() {
    const w = data.purse, x = row('oy-basarim', el('p', 'oy-caynot', t('teaNote')));
    for (const g of [''].concat(W.GAMES)) {
      const list = W.LIST.filter((a) => a.game === g), have = list.filter((a) => w.got.indexOf(a.id) >= 0).length;
      x.append(row('oy-bbas', el('h3', '', t(g || 'common')), el('span', '', `${have} / ${list.length}`)));
      x.append(row('oy-bliste', ...list.map((a) => {
        const done = w.got.indexOf(a.id) >= 0, n = done ? a.n : W.progress(w, a), bar = el('i'); bar.style.width = Math.round((n / a.n) * 100) + '%';
        return row('oy-rozet' + (done ? ' var' : ''), D.cup(), row('oy-byazi', el('b', '', at2(a.name)), el('small', '', at2(a.text)), a.n > 1 && !done ? row('oy-ilerleme', row('oy-cubuk', bar), el('span', '', `${num(n)} / ${num(a.n)}`)) : null), a.prize && !done ? row('oy-odul', D.tea(), el('span', '', num(LV.grow(a.prize, data.purse)))) : null);
      })));
    }
    ui.table.append(x);
  }
  // Oyun secme ekraninin ustu: solda basarimlar, sagda cay dukkani
  const TAKVIM = '<rect x="3" y="5" width="18" height="16" rx="3" fill="none" stroke="#ffd36b" stroke-width="2"/><path d="M3 10h18M8 2.500v4M16 2.500v4" stroke="#ffd36b" stroke-width="2" stroke-linecap="round"/><path d="M8 17v-3M12 17v-4.500M16 17v-2" stroke="#7fb0ff" stroke-width="2.200" stroke-linecap="round"/>';
  function runs() {
    const w = data.purse, n = S.count(w), who = window.ACSTUDIO && window.ACSTUDIO.channelInfo && window.ACSTUDIO.channelInfo();
    const b = btn('oy-ozet', undefined, () => { badges = true; render(); box.scrollTop = 0; }, 'rozetler'), d = btn('oy-ozet', undefined, () => openShop('masa'), 'dukkan'), cup = row('oy-ozkupa', D.cup());
    b.append(cup, row('oy-byazi', el('b', '', t('badges')), el('small', '', `${w.got.length}\u00a0/\u00a0${W.LIST.length}`)));
    d.append(D.tea(), row('oy-byazi', el('b', '', t('shop')), el('small', '', `${t('collection')}: ${n.n}\u00a0/\u00a0${n.all}`)));
    const o = btn('oy-ozet oz-dugme', undefined, () => { ozet = true; ozetAy = ''; render(); box.scrollTop = 0; }, 'ozet');
    o.append(D.art('oz-simge', '0 0 24 24', TAKVIM), row('oy-byazi', el('b', '', t('monthly')), el('small', '', monthName(thisMonth()))));
    return row('oy-ust', V.card(w, { t, num, row, btn, en: lang() === 'en', name: who && (who.ad || who.kulp), badges: W.LIST.length, levels: () => { lvPage = true; render(); box.scrollTop = 0; } }), row('oy-ikili', b, d, o));
  }

  // ---------- cay dukkani ----------
  function openShop(page) { const fromMenu = !shop; shop = page; wish = ''; badges = lvPage = ozet = false; clearTimeout(timer); clearTimeout(nag); render(); box.scrollTop = 0; if (fromMenu) speak('dukkan'); }
  // next: yeni cuzdan (olmadiysa null); ev: soylenecek laf
  // slot: ses ya da kutlama takildi, hemen denenir
  function bought(next, ev, slot) {
    wish = '';
    if (next) { data.purse = next; syncTea(); save(); }
    const top = box.scrollTop; render(); box.scrollTop = top;
    if (ev) speak(ev);
    SES.play(!next ? 'yetmez' : ev === 'ikram_cay' ? 'cay' : /^ikram_/.test(ev) ? 'ye' : ev && ev !== 'kediad' ? 'kasa' : 'tik');
    if (slot === 'ses') ['kart', 'tas', 'zar', 'elkazan'].forEach((n, i) => SES.play(n, { ms: 450 + i * 550 + (i > 2 ? 700 : 0) }));
    if (slot === 'kutlama') V.celebrate(box, S.worn(data.purse, 'kutlama'));
    const s = ui.face.querySelector('svg'), kind = next && /^ikram_/.test(ev) && ev.slice(6), cat = kind && S.IKRAM_YER.kedi.indexOf(kind) >= 0;
    if (cat && window.ACKEDI) return window.ACKEDI.eat();
    if (s && window.ACMASCOT.treat && next && (kind || ev === 'giydi')) window.ACMASCOT.treat(s, kind);
  }
  function drawShop() {
    ui.table.append(V.draw({ purse: data.purse, page: shop, wish, go: openShop, want: (k) => { const top = box.scrollTop; wish = k; render(); box.scrollTop = top; }, set: bought, t, en: lang() === 'en', num, btn, row, make: MAKE }));
  }

  // ---------- masa ----------
  function menu() {
    const list = el('div', 'oy-menu');
    Object.keys(GAMES).forEach((k) => {
      const b = btn('oy-kapi k-' + k, undefined, () => start(k), 'm' + k), half = begun(k);
      b.append(D.scene(k, MAKE), row('oy-kapiyazi', el('b', '', t(k)), el('small', '', t(k + 'Sub')), half || played(k) ? row('oy-durum', half && el('i', '', t('half')), played(k) && el('span', '', record(k))) : null));
      list.appendChild(b);
    });
    ui.table.append(runs(), list);
  }
  const played = (k) => { const w = data.wins[k]; return !!w && w[0] + w[1] > 0; };
  const record = (k) => { const w = data.wins[k], run = data.purse.streak[k] || 0; return (lang() === 'en' ? `Won ${w[0]} · Lost ${w[1]}` : `${w[0]} ${t('wins')} · ${w[1]} ${t('losses')}`) + (run > 1 ? ` · ${t('run')} ${run}` : ''); };
  // Gercekten oynanmis (yalnizca acilmis degil) yarim oyun var mi
  function begun(k) {
    const s = data.games[k];
    if (!s) return false;
    if (k === 'satranc') return s.phase === 'play' && !GAMES[k].canSwap(s);
    if (k === 'dama') return s.phase === 'play' && s.past.some((x) => x.side === 0);
    if (k === 'pisti') return s.phase !== 'match' && (s.hand > 1 || s.seen.length > 1);
    if (k === 'b21') return s.phase !== 'bet' && s.phase !== 'done';
    if (k === 'tavla') return s.phase !== 'match' && (s.hand > 1 || s.phase !== 'at' || s.rolls > 1000);
    return s.phase !== 'match' && (s.hand > 1 || s.piles.some((p) => p.length > 0));
  }
  // ---------- oyuna giris ----------
  function enter() {
    const s = state();
    if (s.phase === 'match' || ((game === 'satranc' || game === 'dama') && s.phase === 'done')) { delete undone[game]; data.games[game] = GAMES[game].act(s, 0, { t: 'new' }).state; if (game === 'okey') { data.rack = []; sortRack(); } save(); }   // bitmis macin sonucu yerine yenisi
    gate = false; dealing = true; arm = false; seen = new Set(); render(); dealing = false; speak('start'); SES.enter(game); schedule(); }
  function fresh1() {   // bastan: seviye, renk ve bitis puani korunur
    delete undone[game];
    const G = GAMES[game], s = state();
    if (begun(game) && data.purse.streak[game]) data.purse = Object.assign({}, data.purse, { streak: Object.assign({}, data.purse.streak, { [game]: 0 }) });   // yarim birakilan mac seriyi korumaz
    data.games[game] = game === 'dama' ? G.create(newSeed(), s.level) : game === 'satranc' ? G.create(newSeed(), s.level, G.mine(s)) : G.TARGETS ? G.create(newSeed(), G.goal(s)) : G.create(newSeed());
    syncTea();
    if (game === 'okey') { data.rack = []; sortRack(); }
    arm = false; picks = -1; promo = null; save(); render();
  }
  // "Nasil oynanir" ozeti; acikken rakip bekler
  function help(on) {
    ui.help.hidden = !on; ui.help.textContent = '';
    if (!on) { schedule(); const q = box.querySelector('[data-k="nasil"]') || ui.ask; if (!q.hidden) q.focus(); return; }
    clearTimeout(timer); clearTimeout(nag);
    const ok = btn('oy-go', t('gotIt'), () => help(false), 'anladim');
    ui.help.append(row('oy-kural', el('h2', '', `${t(game)}: ${t('how')}`), ...window.ACOYARDIM.steps(game, lang()).map((x) => row('oy-kuralsatir', el('b', '', x.head), el('p', '', x.text))), ok));
    ok.focus();
  }
  // Ses dugmesi: her tur yuzdeyle ayarlanir (js/volume.js)
  function sounds() {
    const X = window.ACVOL, T = window.ACF.T, x = row('oy-kural oy-sesayar', el('h2', '', T('Sesler')), el('p', '', T('Her sesi ayrı ayarla. Sıfırda o ses kapalıdır.')));
    clearTimeout(timer); clearTimeout(nag);
    ui.help.hidden = false; ui.help.textContent = '';
    X.rows(x, X.GAME.concat('tel'), T, (k) => { ui.sound.classList.toggle('kapali', !X.get('oyun')); X.sample(k); });
    const ok = btn('oy-go', t('gotIt'), () => help(false), 'anladim');
    x.append(ok); ui.help.append(x); ok.focus();
  }
  function drawGate(s) {
    const P = GAMES[game], half = begun(game), x = row('oy-giris', D.scene(game, MAKE), el('h2', '', t(game)), el('p', '', t(game + 'How')));
    if (played(game)) x.append(el('small', 'oy-karne', record(game)));
    if (game === 'satranc') x.append(...chessOptions(s).filter(Boolean));
    if (game === 'dama') x.append(levels(s));
    if (P.TARGETS && P.canGoal(s)) x.append(row('oy-levels', tag(t('goal')), ...P.TARGETS.map((v) => { const b = btn(v === P.goal(s) ? 'oy-go' : '', String(v), () => play(0, { t: 'goal', v }), 'goal' + v); b.setAttribute('aria-pressed', v === P.goal(s)); return b; })));
    const again = half && btn(arm ? 'oy-emin' : '', t(arm ? 'sure' : 'restartGame'), () => { if (!arm) { arm = true; render(); return; } fresh1(); }, 'bastan');
    x.append(row('oy-girdugme', btn('oy-go oy-basla', t(half ? 'goOn' : 'begin'), enter, 'basla'), btn('', t('how'), () => help(true), 'nasil'), again));
    ui.table.append(x);
  }
  function render() {
    if (!ui) return;
    const at = document.activeElement && box.contains(document.activeElement) ? document.activeElement.dataset.k : '';
    ui.table.textContent = ''; ui.mine.textContent = ''; ui.acts.textContent = ''; ui.score.textContent = '';
    fresh = new Set();
    ui.title.textContent = game ? t(game) : t(shop ? 'shop' : badges ? 'badges' : ozet ? 'monthly' : lvPage ? 'levels' : 'title');
    ui.tea.textContent = ''; ui.tea.append(D.tea(), el('b', '', num(data.purse.tea))); ui.tea.setAttribute('aria-label', `${num(data.purse.tea)} ${t('tea')}`);
    ui.menu.textContent = t('menu'); ui.menu.hidden = !game && !badges && !shop && !lvPage && !ozet; ui.sound.classList.toggle('kapali', !window.ACVOL.get('oyun')); ui.sound.title = window.ACF.T('Sesler'); ui.sound.setAttribute('aria-label', ui.sound.title); SES.use(S.worn(data.purse, 'ses')); ui.ask.hidden = !game || gate; ui.ask.title = t('how'); ui.ask.setAttribute('aria-label', t('how')); ui.close.textContent = t('close');
    box.dataset.game = game || 'menu'; box.classList.toggle('kapida', !game || gate);
    V.skins(box, data.purse); V.dress(data.purse); box.classList.toggle('dukkanda', !!shop && !game);
    if (!game && shop) drawShop(); else if (!game && ozet) drawOzet(); else if (!game && lvPage) ui.table.append(V.levels({ purse: data.purse, go: openShop, t, en: lang() === 'en', num, btn, row, make: MAKE })); else if (!game && badges) drawBadges(); else if (!game) menu(); else if (gate) drawGate(state()); else ({ pisti: drawPisti, b21: draw21, okey: drawOkey, satranc: drawSatranc, tavla: drawTavla, dama: drawDama })[game](state());
    seen = fresh;
    // oyuna girerken kartlar / taslar sirayla dagitilir
    if (dealing) box.querySelectorAll('.gir').forEach((n, i) => { n.style.animationDelay = Math.min(i * 35, 700) + 'ms'; });
    const f = at && box.querySelector(`[data-k="${at}"]`);
    if (f && !f.disabled) f.focus();
    else if (open && !box.contains(document.activeElement)) box.focus();
  }
  function build() {
    box = el('div', 'oyun'); box.id = 'oyun'; box.tabIndex = -1; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Chat Coliez');
    ui = { menu: btn('oy-back', '', () => { ui.help.hidden = true; game = ''; gate = badges = lvPage = ozet = false; shop = wish = ''; pul = -1; clearTimeout(timer); clearTimeout(nag); render(); speak('opened'); }), title: el('b'), score: el('span', 'oy-score'), tea: btn('oy-caylar', undefined, () => { if (gate || !game) { clearTimeout(timer); clearTimeout(nag); game = ''; gate = false; openShop('masa'); } }), paid: el('div', 'oy-odeme'), sound: btn('oy-soru oy-sesac', undefined, () => sounds(), 'ses'), ask: btn('oy-soru', '?', () => help(true)), help: el('div', 'oy-yardim'), close: btn('oy-x', '', () => show(false)),
      job: IS.make(t, () => { show(false); if (window.ACBOT) window.ACBOT.show(false); }), strip: btn('oy-strip', ''), face: el('div', 'oy-face'), say: el('p', 'oy-say'), table: el('div', 'oy-table'), mine: el('div', 'oy-mine'), acts: el('div', 'oy-acts') };
    ui.sound.append(D.art('oy-sesim', '0 0 24 24', '<path d="M3 9h4l5-4.500v15L7 15H3z" fill="currentColor"/><path class="dalga" d="M15 9q2.500 3 0 6M17.800 6.500q5 5.500 0 11" fill="none" stroke="currentColor" stroke-width="1.900" stroke-linecap="round"/><path class="carpi" d="M15.500 9.500l5 5M20.500 9.500l-5 5" stroke="currentColor" stroke-width="1.900" stroke-linecap="round"/>'));
    ui.help.hidden = true;
    ui.say.setAttribute('aria-live', 'polite'); ui.paid.setAttribute('aria-live', 'polite'); ui.strip.hidden = true;
    ui.strip.onclick = () => { const asks = ui.strip.dataset.asks === '1'; show(false); if (asks && window.ACBOT) window.ACBOT.show(false); };
    if (window.ACMASCOT) ui.face.appendChild(window.ACMASCOT.make(64));
    box.append(row('oy-top', ui.menu, ui.title, ui.score, ui.tea, ui.sound, ui.ask, ui.close), ui.job.box, ui.strip, ui.paid, ui.help, row('oy-foe', ui.face, window.ACKEDI ? window.ACKEDI.make(54) : null, ui.say), ui.table, ui.mine, ui.acts);
    box.addEventListener('keydown', keys); box.addEventListener('pointerdown', () => { held = Date.now(); }, true);
    document.body.appendChild(box);
  }
  const KEYS = { dama: { g: 'undo', u: 'undo', i: 'hint', h: 'hint' }, tavla: { z: 'zar', r: 'zar', b: 'done', e: 'done', g: 'undo', u: 'undo', i: 'hint', h: 'hint', p: 'pas' }, satranc: { u: 'undo', g: 'undo' }, b21: { c: 'hit', h: 'hit', k: 'stand', s: 'stand', i: 'double', d: 'double', a: 'split' }, okey: { d: 'sort', i: 'pairs', c: 'draw', a: 'take', t: 'discard', b: 'finish' } };
  function keys(e) {
    e.stopPropagation();
    if (e.key === 'Escape') { e.preventDefault(); if (ui.help.hidden) show(false); else help(false); return; }
    if (!ui.help.hidden) return;
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    const k = String(e.key).toLowerCase();
    let name = game === 'pisti' && /^[1-4]$/.test(k) ? 'h' + (k - 1) : (KEYS[game] || {})[k];
    const here = document.activeElement, slot = here && here.dataset.slot;
    const step = { arrowleft: -1, arrowright: 1, arrowup: -ROW, arrowdown: ROW }[k];
    if (slot !== undefined && step) { e.preventDefault(); const n = ui.mine.querySelector(`[data-slot="${(+slot + step + SLOTS) % SLOTS}"]`); if (n) n.focus(); return; }
    const sq = here && here.dataset.sq, move = { arrowleft: -1, arrowright: 1, arrowup: -8, arrowdown: 8 }[k];
    if (sq !== undefined && move) { e.preventDefault(); const n = ui.table.querySelector(`[data-sq="${(+sq + (game === 'dama' || window.ACOSATRANC.mine(state()) === 'w' ? move : -move) + 64) % 64}"]`); if (n) n.focus(); return; }
    const b = name && box.querySelector(`[data-k="${name}"]`);
    if (b && !b.disabled) { e.preventDefault(); b.click(); }
  }
  // Is bitince ya da panel onay isteyince masa kapanmaz, ustte ince bir serit cikar
  function check() {
    const asks = $('modal') && $('modal').classList.contains('show'), busy = IS.going();
    if (busy) wasBusy = true;
    ui.job.paint(); box.classList.toggle('isli', !ui.job.box.hidden);
    if (busy && !ticker) ticker = setInterval(check, IS.TICK_MS); else if (!busy && ticker) { clearInterval(ticker); ticker = 0; }
    const text = asks ? t('jobAsks') : wasBusy && !busy ? t('jobDone') : '';
    if (ui.strip.textContent !== text) ui.strip.textContent = text;
    ui.strip.hidden = !text; ui.strip.dataset.asks = asks ? '1' : '';
  }
  function start(k) {
    clearTimeout(timer); clearTimeout(nag);   // baska masada bekleyen rakip hamlesi burada oynanmasin
    game = k; badges = lvPage = ozet = false; shop = wish = ''; pul = -1; syncTea(); picked = null; picks = -1; promo = null; arm = false; seen = new Set(); said = '';
    const first = !data.games[k];
    if (first) { data.games[k] = GAMES[k].create(newSeed()); if (k === 'okey') data.rack = []; save(); }
    syncTea(); gate = true; render(); speak('gir');
    if (first && k === 'okey') sortRack();
  }
  function show(on, which) {
    if (!box) { if (!on) return; build(); }
    open = on;
    box.style.display = on ? 'flex' : 'none';
    document.body.classList.toggle('oyun-acik', on);
    if (!on) {
      clearTimeout(timer); clearTimeout(nag); stopDrag(); SES.rest(); V.still();
      if (watcher) { watcher.disconnect(); watcher = null; }
      if (ticker) { clearInterval(ticker); ticker = 0; }
      if (back && back.isConnected) back.focus();
      profile();
      return;
    }
    back = document.activeElement;
    wasBusy = false;
    if (!watcher && window.MutationObserver) {
      watcher = new MutationObserver(check);
      for (const id of ['busy', 'modal']) if ($(id)) watcher.observe($(id), { attributes: true, attributeFilter: ['class'] });
    }
    check(); V.pace(box, () => job().busy);
    if (which && GAMES[which]) { start(which); return; }
    if (which === 'menu' || which === 'ozet') { game = ''; gate = badges = lvPage = false; shop = wish = ''; ozet = which === 'ozet'; ozetAy = ''; }
    if (ozet && !AY.summary(data.purse, thisMonth()).any && AY.summary(data.purse, AY.before(thisMonth())).any) ozetAy = AY.before(thisMonth());   // ay yeni basladi: biten ay gosterilir
    render(); if (!game) speak('opened'); schedule();
  }
  document.addEventListener('visibilitychange', () => { if (open) schedule(); });
  [['bot_oyun', 'menu'], ['boyun', 'menu']].forEach(([id, which]) => { if ($(id)) $(id).onclick = () => show(true, which); });
  V.dress(data.purse);   // kiyafet panel acilir acilmaz, oyunlar acilmadan da gorunur
  window.ACOYUN = { work, did, lastMonth: () => { const k = AY.before(thisMonth()); return Object.assign(AY.summary(data.purse, k), { name: monthName(k) }); }, open: (which) => show(true, which || 'menu'), close: () => show(false), isOpen: () => open,
    me: () => ({ purse: data.purse, title: V.titleEl(data.purse, lang() === 'en'), frame: S.worn(data.purse, 'cerceve'), meters: LV.KINDS.map((k) => V.meter(data.purse, k, { t, num })), tea: num(data.purse.tea), cup: D.tea() }),
    shop: () => { show(true, 'menu'); openShop('coliez'); } };
})();
