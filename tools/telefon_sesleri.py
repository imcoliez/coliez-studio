"""Sesli aramanin hazir sozlerini bir kez okutur: sounds/tel/*.mp3 + sounds/tel/liste.json (metin -> dosya).

Metinler js/botcall.js'ten (prepared) gelir; botquick.js'te bir cevap degisirse test duser, bu arac yeniden calistirilir.
Okuma scripts/tts.py'nin dinleyip denetleyen yoluyla yapilir, tutmayan soz atilir. Yalnizca eksikler okunur.
Kullanim: <eklentinin python'u> -X utf8 -I tools/telefon_sesleri.py --node <node.exe> [--work <klasor>]
"""
import argparse
import base64
import hashlib
import json
import os
import re
import subprocess
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'scripts'))
import numpy as np  # noqa: E402
import call_voice  # noqa: E402
import tts  # noqa: E402

OUT = os.path.join(ROOT, 'sounds', 'tel')
RUNTIME = os.path.join(os.environ.get('LOCALAPPDATA', ''), 'ColiezAutoCut', 'runtime')
CHUNK, GAP = 200, 0.28
SEEDS = (1, 5000, 9000, 13000, 21000, 33000, 47000)   # tutmayan soz baska tohumlarla yeniden denenir


def pointer(name):
    with open(os.path.join(RUNTIME, name), encoding='utf-8-sig') as f:
        return f.read().strip()


def texts(node):
    code = "process.stdout.write(JSON.stringify(require(process.argv[1]).prepared()))"
    r = subprocess.run([node, '-e', code, os.path.join(ROOT, 'js', 'botcall.js')], capture_output=True, check=True)
    return json.loads(r.stdout.decode('utf-8'))


def chunks(text):
    out = []
    for s in re.split(r'(?<=[.!?…])\s+', text.strip()):
        if out and len(out[-1]) + len(s) < CHUNK:
            out[-1] += ' ' + s
        elif s:
            out.append(s)
    return out


def fold(text):
    """Dinlenen yazida da ayni adlar ayni bicime gelsin"""
    t = re.sub(r'\bbi\b', 'bir', call_voice.say_as(text), flags=re.I)   # dinleme "bi"yi "bir" yazar
    t = re.sub(r'\b15\.?si\b', 'on beşincisi', t)   # sıra sayısı rakamla yazılıyor
    for a, b in ((r'\bk[oö]l[iıy]+[ae]?[zs]\b', 'Koliyez'), (r'\bk[oö]l[iıy]+[ae]?[zs](?=\W)', 'Koliyez'), (r'\bpremi[yie]*[rı]+\b', 'Premiyır'), (r'\b[çc][ea]t\b', 'Çet')):
        t = re.sub(a, b, t, flags=re.I)
    return t


class Ear(tts.Listener):
    def misses(self, text, x):
        if self.model is None:
            return -1
        k = tts.RATE // 16000
        y = x[:len(x) // k * k].reshape(-1, k).mean(1)
        segs, _ = self.model.transcribe(y, language='tr', beam_size=5, condition_on_previous_text=False)
        heard = ' '.join(s.text for s in segs)
        got = tts.misses(fold(text), fold(heard))
        if got:
            print('  duyulan (%d): %s | istenen: %s' % (got, heard.strip(), text), file=sys.stderr, flush=True)
        return got


def fine(text, miss):
    """Uzun parcada tek kelimelik dinleme farki hos gorulur"""
    return miss == 0 or (miss == 1 and len(text.split()) >= 10)


def steady(ffmpeg, path):
    """Ton canli sesle ayni aralikta mi: degilse telefonda iki ayri kisi konusuyor gibi duyuluyor"""
    r = subprocess.run([ffmpeg, '-loglevel', 'error', '-i', path, '-f', 'f32le', '-ac', '1', '-ar', str(tts.RATE), '-'], capture_output=True, stdin=subprocess.DEVNULL, check=True)
    return call_voice.TONE[0] <= call_voice.tone(np.frombuffer(r.stdout, np.float32)) <= call_voice.TONE[1]


def main():
    a = argparse.ArgumentParser()
    a.add_argument('--node', required=True)
    a.add_argument('--cpu', action='store_true', help='ekran kartina dokunmaz (yavas)')
    a.add_argument('--work', default=os.path.join(tempfile.gettempdir(), 'coliez_tel'))
    o = a.parse_args()
    llama, root, ffmpeg = pointer('llama.txt'), os.path.join(RUNTIME, 'tts'), pointer('ffmpeg.txt')
    with open(os.path.join(ROOT, 'sounds', 'ses_%s.wav' % call_voice.VOICE), 'rb') as f:
        voice = base64.b64encode(f.read()).decode('ascii')
    want = texts(o.node)
    if o.cpu:
        import gpu_encoder
        gpu_encoder.ready = lambda *_: None
    os.makedirs(OUT, exist_ok=True)
    index = os.path.join(OUT, 'liste.json')
    have = {}
    if os.path.isfile(index):
        with open(index, encoding='utf-8') as f:
            have = {t: n for t, n in json.load(f).items() if t in want and os.path.isfile(os.path.join(OUT, n)) and steady(ffmpeg, os.path.join(OUT, n))}

    def save():
        with open(index, 'w', encoding='utf-8', newline='\n') as f:
            json.dump(have, f, ensure_ascii=False, indent=1)
            f.write('\n')

    for seed in SEEDS:
        todo = [t for t in want if t not in have]
        if not todo:
            break
        print('%d soz okunacak (tohum %d)' % (len(todo), seed), flush=True)
        work = os.path.join(o.work, 't%d' % seed)
        os.makedirs(work, exist_ok=True)
        for f in os.listdir(work):
            os.remove(os.path.join(work, f))
        items, parts = [], {}
        for t in todo:
            for c in chunks(t):
                parts.setdefault(t, []).append(len(items))
                items.append({'i': len(items), 's': tts.spoken(call_voice.say_as(c)), 'tohum': seed, 'okundu': False})
        best = tts.run(items, voice, work, lambda: call_voice.Reader(llama, root, True) if o.cpu else tts.Reader(llama, root), lambda: Ear(llama))
        for t in todo:
            if not all(fine(items[i]['s'], best.get(i, 9)) for i in parts[t]):
                continue
            wav = os.path.join(work, 'soz.wav')
            tts.join([{'f': 'c%d.wav' % i, 'bosluk': GAP} for i in parts[t]], wav, work)
            if not steady(ffmpeg, wav):
                print('ton tutmadi (tohum %d): %s' % (seed, t), flush=True)
                continue
            name = hashlib.sha1(t.encode('utf-8')).hexdigest()[:12] + '.mp3'
            subprocess.run([ffmpeg, '-y', '-loglevel', 'error', '-i', wav, '-ac', '1', '-ar', '32000', '-codec:a', 'libmp3lame', '-b:a', '48k', os.path.join(OUT, name)], check=True)
            have[t] = name
        save()
    for f in os.listdir(OUT):
        if f.endswith('.mp3') and f not in have.values():
            os.remove(os.path.join(OUT, f))
    save()
    size = sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT))
    print('hazir: %d / %d, toplam %.2f MB' % (len(have), len(want), size / 1e6))
    for t in want:
        if t not in have:
            print('OKUNAMADI:', t)


if __name__ == '__main__':
    main()
