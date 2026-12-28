// Belgeler'deki calisma klasoru: eski adi ColiezAutoCut, yeni adi Coliez Studio.
// Premiere projeleri eski klasordeki altyazi / sansur dosyalarini tam yoluyla hatirlar: klasor tasininca eski ad,
// yeni klasoru gosteren gizli bir baglanti olarak kalir, projelerde "medya cevrimdisi" olmaz.
(function () {
  const NEW = 'Coliez Studio', OLD = 'ColiezAutoCut', SETUP_LOG = 'kurulum_log.txt';
  const stat = (fs, p) => { try { return fs.lstatSync(p); } catch (e) { return null; } };
  // Donus: kullanilacak klasor. Tasinamazsa (dosya acik, disk baglanti desteklemiyor) her sey oldugu gibi kalir, sonraki acilista yine denenir
  function workFolder(fs, path, docs, hide) {
    const now = path.join(docs, NEW), old = path.join(docs, OLD), was = stat(fs, old);
    if (!was || was.isSymbolicLink() || !was.isDirectory()) return now;
    if (stat(fs, now)) {
      // kurulum programi panelden once kendi kaydini yeni klasore yazmis olabilir
      const names = fs.readdirSync(now);
      if (names.some((n) => n !== SETUP_LOG)) return now;
      try { names.forEach((n) => fs.copyFileSync(path.join(now, n), path.join(old, n))); names.forEach((n) => fs.unlinkSync(path.join(now, n))); fs.rmdirSync(now); } catch (e) { return old; }
    }
    try { fs.renameSync(old, now); } catch (e) { return old; }
    try { fs.symlinkSync(now, old, 'junction'); } catch (e) {
      try { fs.renameSync(now, old); return old; } catch (e2) { return now; }
    }
    if (hide) hide(old);
    return now;
  }
  if (typeof module !== 'undefined' && module.exports && typeof window === 'undefined') { module.exports = { workFolder }; return; }
  window.ACWORKDIR = { workFolder };
})();
