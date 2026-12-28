"""Kurulum sinavi: her ozellik kucuk bir isle gercekten denenir (kurulumun son adimi ve paneldeki "Her şeyi dene").

Her deneme ayri surecte ve sureli calisir: biri cokse ya da takilsa da otekiler denenir. Ayni anda tek deneme: ekran karti dolmaz.
Cikti: her deneme icin PROGRESS {"asama": "sinav", "is": ad, "sonuc": "tamam" | "yok" | "bozuk", "sn": sure, "neden": ...}
Sonuc runtime/exam.json'a yazilir. --mend: bozuk cikan ozelligin dosya isaretleri silinir ki kurulum o dosyalari bastan denetlesin.
"""
import argparse
import json
import os
import subprocess
import sys
import tempfile
import time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
NO_WINDOW = getattr(subprocess, 'CREATE_NO_WINDOW', 0)
SAMPLE = 'Render da bende, sohbet de bende, her işi birden yaparım.'      # sounds/tel icindeki hazir ses
HEARD_MIN = 0.6              # sozcuklerin en az bu kadari dogru duyulmali
# ad: (en uzun sure sn, bozuksa bastan denetlenecek dosyalar: scripts/ai/manifest.json kimlikleri)
TESTS = {
    'kesim': (90, ()),
    'altyazi': (420, ('speech-runtime', 'speech-encoder', 'speech-encoder-small')),
    'yazi': (420, ('gemma', 'gemma-fast', 'gemma-eyes', 'llama-vulkan', 'llama-cpu')),
    'kapak': (120, ('paint-engine', 'paint-model', 'paint-text', 'paint-vae', 'paint-people')),
    'ses': (420, ('tts-model', 'tts-ses')),
    'kanal': (90, ('yt-dlp',)),
}


class Missing(Exception):
    """Kurulmamis (yer yok, uygun kart yok): hata sayilmaz"""


def say(**kw):
    sys.stdout.write('PROGRESS ' + json.dumps(kw, ensure_ascii=False) + '\n')
    sys.stdout.flush()


def pointer(rt, name):
    try:
        with open(os.path.join(rt, name), encoding='utf-8-sig') as f:
            return f.read().strip()
    except OSError:
        return ''


def existing(path):
    if not path or not os.path.exists(path):
        raise Missing()
    return path


def run(args, sec=60):
    r = subprocess.run(args, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, timeout=sec, creationflags=NO_WINDOW)
    text = r.stdout.decode('utf-8', 'replace')
    if r.returncode:
        raise RuntimeError('%s: %s' % (os.path.basename(args[0]), (text.strip().splitlines() or ['kod %d' % r.returncode])[-1][:200]))
    return text


def words(s):
    return ''.join(c if c.isalnum() else ' ' for c in s.replace('İ', 'i').replace('I', 'ı').lower()).split()


def same(want, got):
    got = set(words(got))
    w = words(want)
    return sum(1 for x in w if x in got) / max(1, len(w))


def test_kesim(rt, tmp):
    ff = pointer(rt, 'ffmpeg.txt') or 'ffmpeg'
    video, wav = os.path.join(tmp, 'v.mp4'), os.path.join(tmp, 's.wav')
    run([ff, '-y', '-v', 'error', '-f', 'lavfi', '-i', 'testsrc2=s=320x180:r=30:d=2', '-f', 'lavfi', '-i', 'sine=440:d=2', '-c:v', 'libx264', '-c:a', 'aac', video])
    run([ff, '-y', '-v', 'error', '-i', video, '-ac', '1', '-ar', '16000', wav])
    if os.path.getsize(wav) < 60000:
        raise RuntimeError('ses alınamadı')


def test_altyazi(rt, tmp):
    import fw_transcribe as F
    tel = os.path.join(HERE, '..', 'sounds', 'tel')
    with open(os.path.join(tel, 'liste.json'), encoding='utf-8') as f:
        sound = os.path.join(tel, json.load(f)[SAMPLE])
    wav = os.path.join(tmp, 's.wav')
    run([pointer(rt, 'ffmpeg.txt') or 'ffmpeg', '-y', '-v', 'error', '-i', sound, '-ac', '1', '-ar', '16000', '-c:a', 'pcm_s16le', wav])
    segs, _ = F.open_model('large-v3-turbo').transcribe(F.load_wav(wav), language='tr', beam_size=5)
    got = ' '.join(s.text for s in segs)
    if same(SAMPLE, got) < HEARD_MIN:
        raise RuntimeError('yanlış duydu: ' + got[:120])


def test_yazi(rt, tmp):
    import llm
    m = llm.Llm(existing(pointer(rt, 'llama.txt')), existing(pointer(rt, 'llm_model.txt')))
    try:
        got = m.chat('Türkiye\'nin başkenti neresi? Yalnızca şehrin adını yaz.', 0, 12)
    finally:
        m.close()
    if 'ankara' not in ' '.join(words(got)):
        raise RuntimeError('anlamsız cevap: ' + got[:120])


def test_kapak(rt, tmp):
    exe = existing(os.path.join(rt, 'paint', 'bin', 'sd-cli.exe'))
    for n in ('flux2-klein-4b-Q4_K_M.gguf', 'qwen3-4b-Q4_K_M.gguf', 'flux2-vae.safetensors'):
        if not os.path.exists(os.path.join(rt, 'paint', 'models', n + '.ok')):
            raise RuntimeError('eksik dosya: ' + n)
    run([exe, '--version'])
    import numpy as np
    import onnxruntime as ort
    net = ort.InferenceSession(existing(os.path.join(rt, 'paint', 'models', 'yolox_s.onnx')), providers=['CPUExecutionProvider'])
    net.run(None, {net.get_inputs()[0].name: np.full((1, 3, 640, 640), 114, np.float32)})


def test_ses(rt, tmp):
    import base64
    llama = existing(pointer(rt, 'llama.txt'))
    import numpy as np
    import tts
    root = os.path.join(rt, 'tts')
    existing(os.path.join(root, tts.MODEL))
    existing(os.path.join(root, tts.MMPROJ))
    with open(os.path.join(HERE, '..', 'sounds', 'ses_kadin.wav'), 'rb') as f:
        voice = base64.b64encode(f.read()).decode('ascii')
    with tts.Reader(llama, root) as r:
        x = r.say('Merhaba, her şey hazır.', voice, 1)
    if len(x) < tts.RATE * 0.8 or float(np.sqrt(np.mean(x * x))) < 0.003:
        raise RuntimeError('ses çıkmadı')


def test_kanal(rt, tmp):
    run([existing(pointer(rt, 'ytdlp.txt')), '--version'], 80)


def one(name, rt):
    with tempfile.TemporaryDirectory(prefix='coliez-sinav-') as tmp:
        globals()['test_' + name](rt, tmp)


def examine(name, rt, spawn=subprocess.run):
    t0 = time.monotonic()
    state, why = 'bozuk', ''
    try:
        r = spawn([sys.executable, '-I', '-X', 'utf8', os.path.abspath(__file__), '--rt', rt, '--one', name], stdin=subprocess.DEVNULL,
                  stdout=subprocess.PIPE, stderr=subprocess.STDOUT, timeout=TESTS[name][0], creationflags=NO_WINDOW)
        out = r.stdout.decode('utf-8', 'replace')
        last = [x for x in out.splitlines() if x.startswith('SONUC ')]
        if last:
            state, _, why = last[-1][6:].partition(' ')
        else:
            why = 'program kapandı (%s)' % r.returncode
    except subprocess.TimeoutExpired:
        why = '%d saniyede bitmedi' % TESTS[name][0]
    return {'is': name, 'sonuc': state, 'sn': round(time.monotonic() - t0, 1), 'neden': why[:240]}


def mend(rt, name, manifest=None):
    """Bozuk ozelligin 'dogrulandi' isaretlerini siler: kurulum SHA256'yi bastan hesaplar, bozuk olani yeniden indirir"""
    with open(manifest or os.path.join(HERE, 'ai', 'manifest.json'), encoding='utf-8') as f:
        files = {x['id']: x for x in json.load(f)['files']}
    for i in TESTS[name][1]:
        f = files.get(i)
        if not f:
            continue
        marks = [os.path.join(rt, f['dest'] + '.ok')]
        if f['kind'].startswith('zip:'):
            marks.append(os.path.join(rt, f['kind'][4:], '.kurulum-tamam'))
        for m in marks:
            try:
                os.remove(m)
            except OSError:
                pass


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument('--rt', required=True)
    ap.add_argument('--one', choices=list(TESTS))
    ap.add_argument('--only', default='')
    ap.add_argument('--mend', action='store_true')
    a = ap.parse_args(argv)
    if a.one:
        try:
            one(a.one, a.rt)
            print('SONUC tamam')
        except Missing:
            print('SONUC yok')
        except Exception as e:  # noqa: BLE001 - neden kaydedilir
            print('SONUC bozuk ' + ' '.join(('%s: %s' % (type(e).__name__, e)).split()))
        sys.stdout.flush()
        os._exit(0)          # yuklenmis modeller kapanirken takilmasin
    import job_object
    job_object.watch_panel()
    file, done = os.path.join(a.rt, 'exam.json'), {}
    names = [n for n in TESTS if not a.only or n in a.only.split(',')]
    if a.only:
        try:
            with open(file, encoding='utf-8') as f:
                done = json.load(f)['isler']
        except (OSError, ValueError, KeyError):
            pass
    for n in names:
        say(asama='sinav_basla', **{'is': n})
        r = examine(n, a.rt)
        done[n] = r
        if a.mend and r['sonuc'] == 'bozuk':
            mend(a.rt, n)
        say(asama='sinav', **r)
    with open(file + '.tmp', 'w', encoding='utf-8') as f:
        json.dump({'t': int(time.time()), 'isler': done}, f, ensure_ascii=False)
    os.replace(file + '.tmp', file)
    bad = [n for n in names if done[n]['sonuc'] == 'bozuk']
    say(asama='sinav_bitti', bozuk=bad)
    return 1 if bad else 0


if __name__ == '__main__':
    sys.exit(main())
