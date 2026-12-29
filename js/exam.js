// "Her şeyi dene": butun ozellikler kucuk birer isle denenir (scripts/exam.py), calismayan parca kurulumla onarilir.
(function () {
  'use strict';
  const NAMES = { kesim: 'Kesim ve video okuma', altyazi: 'Altyazı', yazi: 'Başlık, açıklama ve Chat Coliez', kapak: 'Kapak çizimi', ses: 'Metni sese çevirme', kanal: 'Kanal bağlama' };
  const SAYS = { '': 'sırada', now: 'deneniyor', tamam: 'çalışıyor', yok: 'kurulu değil', bozuk: 'çalışmadı' };
  // Kayitli sonuc -> satirlar; hic denenmediyse bos
  const rows = (saved) => Object.keys(NAMES).filter((k) => saved && saved.isler && saved.isler[k]).map((k) => ({ id: k, st: SAYS[saved.isler[k].sonuc] ? saved.isler[k].sonuc : 'bozuk', sec: saved.isler[k].sn, why: saved.isler[k].neden || '' }));
  const broken = (list) => list.filter((r) => r.st === 'bozuk').map((r) => r.id);
  if (typeof module !== 'undefined' && module.exports) module.exports = { NAMES, SAYS, rows, broken };
  if (typeof document === 'undefined') return;
  const A = window.ACF, st = window.ACSTUDIO, box = document.getElementById('exam');
  if (!A || !box) return;
  const { T, log } = A, fs = require('fs'), path = require('path');
  const rt = () => path.join(process.env.LOCALAPPDATA || '', 'ColiezAutoCut', 'runtime');
  const saved = () => { try { return JSON.parse(fs.readFileSync(path.join(rt(), 'exam.json'), 'utf8')); } catch (e) { return null; } };
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  let going = false;
  function draw(list) {
    box.textContent = '';
    list.forEach((r) => {
      const x = el('div', r.st), s = SAYS[r.st];
      x.append(el('i'), el('b', '', T(NAMES[r.id])), el('span', '', T(s) + (r.st === 'tamam' && r.sec ? ` · ${r.sec} ${T('sn')}` : '')));
      if (r.why) x.title = r.why;
      box.appendChild(x);
    });
    if (going || !broken(list).length) return;
    const b = el('button', '', T('Çalışmayanı onar'));
    b.onclick = repair; box.appendChild(b);
  }
  const free = () => {
    const on = (x) => !!(x && x.isRunning());   // duraklatilan 'Hepsini yap' ve toplu is de sayilir
    if (!going && !A.isBusy() && !st.isRunning() && !on(window.ACALL) && !on(window.ACBATCH)) return true;
    log('ℹ ' + T('Panelde bir iş sürüyor, bitince dene.'));
    return false;
  };
  async function start() {
    if (!st || !st.P.mainPy() || !free()) return;
    going = true;
    let stopped = false;
    const list = Object.keys(NAMES).map((id) => ({ id, st: '' }));
    draw(list);
    try {
      await st.run(st.P.mainPy(), [st.P.script('exam.py'), '--rt', rt(), '--mend'], null, null, (ev) => {
        const r = list.find((x) => x.id === ev.is);
        if (!r) return;
        if (ev.asama === 'sinav_basla') r.st = 'now';
        else if (ev.asama === 'sinav') Object.assign(r, { st: ev.sonuc, sec: ev.sn, why: ev.neden || '' });
        draw(list);
      });
    } catch (e) { stopped = !!(e && e.cancelled); if (!stopped && !broken(list).length && e && e.message) log('⚠ ' + T('Deneme yarıda kaldı') + ': ' + e.message); }      // bozuk varken cikis kodu 1'dir
    going = false;
    if (stopped) { draw(rows(saved())); return; }      // kisi durdurdu: denenmeyen parca bozuk sayilmaz
    list.forEach((r) => { if (r.st === '' || r.st === 'now') r.st = 'bozuk'; });
    draw(list);
    list.filter((r) => r.st === 'bozuk').forEach((r) => log(`⚠ ${T(NAMES[r.id])}: ${T('çalışmadı')}${r.why ? ' · ' + r.why : ''}`));
  }
  async function repair() {
    if (!free()) return;
    going = true;
    box.textContent = ''; box.appendChild(el('div', 'now')).append(el('i'), el('b', '', T('Onarılıyor, bozuk dosyalar yeniden iniyor')));
    try { await st.alone(() => A.runPs('setup-ai.ps1', ['-Panel'])); } catch (e) { log('⚠ ' + e.message); }
    going = false;
    draw(rows(saved()));
  }
  draw(rows(saved()));
  window.ACEXAM = { start, repair, isRunning: () => going };
})();
