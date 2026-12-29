"""Islemcide yazi modelinin en hizli cekirdek sayisi: o bilgisayarda bir kez (~15 sn) olculur ve saklanir.

Her islemci farkli: bazisinda butun is parcaciklari, bazisinda yalnizca gercek cekirdekler hizlidir. Sabit sayi yazilmaz.
Islemci, llama surumu ya da model degisirse kendiliginden yeniden olculur; olculemezse llama.cpp'nin kendi secimi kullanilir.
"""
import json
import os
import subprocess

BENCH_SEC = 90          # yavas islemcide olcum bundan uzun surerse birakilir
KEEP = 7              # saklanan eski olcum sayisi
MIN_GAIN = 1.03         # bundan az fark olcum gurultusudur: az cekirdek secilir, bilgisayar rahat kalir
FILE = 'islemci.json'


def _runtime():
    la = os.environ.get('LOCALAPPDATA') or os.path.join(os.path.expanduser('~'), 'AppData', 'Local')
    return os.path.join(la, 'ColiezAutoCut', 'runtime')


def _stamp(path):
    st = os.stat(path)
    return '%d-%d' % (st.st_size, int(st.st_mtime))


def key(exe, model, total):
    return '|'.join([os.environ.get('PROCESSOR_IDENTIFIER', ''), str(total), _stamp(exe), _stamp(model)])


def pick(rows, few):
    """rows: [(cekirdek, okuma mi, hiz)] -> (yazma, okuma) icin cekirdek sayisi; eksik olcum: None."""
    out = []
    for reading in (False, True):
        speed = {n: v for n, r, v in rows if r == reading and v > 0}
        if few not in speed:
            return None
        best = max(speed, key=lambda n: speed[n])
        out.append(best if speed[best] >= speed[few] * MIN_GAIN else few)
    return tuple(out)


def measure(exe, model, few, total):
    bench = os.path.join(os.path.dirname(exe), 'llama-bench.exe')
    if not os.path.isfile(bench):
        return None
    r = subprocess.run([bench, '-m', model, '-ngl', '0', '-p', '64', '-n', '8', '-r', '1', '-t', '%d,%d' % (few, total), '-o', 'json'],
                       capture_output=True, timeout=BENCH_SEC, stdin=subprocess.DEVNULL, creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))
    rows = json.loads(r.stdout.decode('utf-8', 'replace'))
    return pick([(int(x['n_threads']), int(x['n_gen']) == 0, float(x['avg_ts'])) for x in rows], few)


def _args(pair):
    return ['-t', str(pair[0]), '-tb', str(pair[1])]


def threads(exe, model, cores):
    """llama-server icin cekirdek ayarlari; cores: gercek cekirdek sayisi. Bilinmiyorsa [] (llama.cpp kendisi secer)."""
    total = os.cpu_count() or 0
    if total < 2:
        return []
    if os.environ.get('COLIEZ_POWER') == 'nazik':     # nazik mod islemcinin yarisini verir (js/power.js): fazlasi yavaslatir
        return _args((max(1, total // 2),) * 2)
    if not 0 < cores < total:
        return []                                     # iki sayi ayni: secilecek bir sey yok
    try:
        path, k = os.path.join(_runtime(), FILE), key(exe, model, total)
        try:
            with open(path, encoding='utf-8') as f:
                saved = json.load(f)
        except (OSError, ValueError):
            saved = {}
        saved = saved if isinstance(saved, dict) else {}
        pair = saved.get(k)
        if pair == []:                                # bu parcalarla olculemedi: her acilista yeniden bekletmez
            return []
        if not (isinstance(pair, list) and len(pair) == 2 and all(isinstance(n, int) and 0 < n <= total for n in pair)):
            try:
                pair = measure(exe, model, cores, total) or []
            except (ValueError, KeyError, TypeError, subprocess.SubprocessError):
                pair = []
            tmp = '%s.%d' % (path, os.getpid())
            with open(tmp, 'w', encoding='utf-8') as f:
                json.dump(dict(list(saved.items())[-KEEP:], **{k: list(pair)}), f)     # ana model ile telefon modeli ayri kayit
            os.replace(tmp, path)
        return _args(pair) if pair else []
    except (OSError, ValueError, KeyError, TypeError, subprocess.SubprocessError):
        return []
