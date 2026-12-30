// Coliez Studio - cikti klasorundeki yardimci dosyalar: eklentiye gerekli ama kisiye gereksiz olanlar Windows'ta gizlenir.
// Kisi klasorde yalnizca kendi ciktilarini (video, kapak, altyazi, aciklama) gorur; kapak sonradan yine duzenlenebilir.
(function () {
  'use strict';
  const HELPERS = ['kaynak.json', 'shorts.json', '*_kapak.json', '*_kapak_kare.jpg', '*_kapak_resim.jpg', '*_kapak_kalip.png'];
  const LEFT = /^kisi_.+\.json$/i;   // eski surumlerin sildirmeyi unuttugu ara dosya: hicbir ise yaramaz
  const test = (name, pat) => (pat[0] === '*' ? name.length >= pat.length && name.toLowerCase().endsWith(pat.slice(1)) : name.toLowerCase() === pat);
  const patternOf = (name) => HELPERS.find((p) => test(name, p)) || '';

  // Windows gizli dosyanin ustune yeni dosya actirmaz (EPERM): var olan dosyanin ici degistirilir
  function write(fs, file, data) {
    let fd;
    try { fd = fs.openSync(file, 'r+'); } catch (e) { if (e.code !== 'ENOENT') throw e; fs.writeFileSync(file, data); return; }
    try {
      const buf = Buffer.isBuffer(data) ? data : Buffer.from(data, 'utf8');
      fs.ftruncateSync(fd, 0);
      for (let at = 0; at < buf.length;) at += fs.writeSync(fd, buf, at, buf.length - at, at);
    } finally { fs.closeSync(fd); }
  }

  // Klasorde (ve bir alt klasorlerinde) kalan gereksiz ara dosyalari siler. Donus: silinen sayi
  function dropLeft(fs, path, root) {
    const names = (d) => { try { return fs.readdirSync(d, { withFileTypes: true }); } catch (e) { return []; } };
    let n = 0;
    for (const v of names(root)) if (v.isDirectory()) for (const s of names(path.join(root, v.name))) if (s.isDirectory()) {
      const d = path.join(root, v.name, s.name);
      for (const f of names(d)) if (f.isFile() && LEFT.test(f.name)) { try { fs.unlinkSync(path.join(d, f.name)); n++; } catch (e) { /* kullanimda */ } }
    }
    return n;
  }

  function make(fs, path, run, waitMs) {
    const due = new Set();
    let timer = null, chain = Promise.resolve();
    const hide = (spec, deep) => { chain = chain.then(() => new Promise((ok) => run(['+h', spec].concat(deep ? ['/S'] : []), ok))); return chain; };
    function flush() { timer = null; const all = [...due]; due.clear(); all.forEach((s) => hide(s)); return chain; }
    return {
      // Yardimci dosyayi yazar ve gizler; baska dosya (kapagin kendisi gibi) yalnizca yazilir
      write(file, data) {
        write(fs, file, data);
        const pat = patternOf(path.basename(file));
        if (!pat) return;
        due.add(path.join(path.dirname(file), pat));
        if (!timer) timer = setTimeout(flush, waitMs);
      },
      // Eski ciktilar: klasordeki butun yardimci dosyalar
      sweep(root) { if (!fs.existsSync(root)) return chain; dropLeft(fs, path, root); HELPERS.forEach((p) => hide(path.join(root, p), true)); return chain; },
      flush,
    };
  }

  if (typeof module !== 'undefined' && module.exports && typeof window === 'undefined') { module.exports = { HELPERS, patternOf, write, dropLeft, make }; return; }
  const cp = require('child_process'), path = require('path'), WAIT_MS = 1000;
  const exe = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'attrib.exe');
  window.ACGIZLI = make(require('fs'), path, (args, done) => { try { cp.execFile(exe, args, { windowsHide: true }, () => done()); } catch (e) { done(); } }, WAIT_MS);   // gizlenemezse dosya gorunur kalir, is bozulmaz
})();
