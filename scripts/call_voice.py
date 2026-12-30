"""Sesli arama: Chat Coliez'in serbest cevaplarini okuyan kalici surec (js/botcall.js). Okuma yolu scripts/tts.py ile ayni, erkek ses.

stdin'den satir satir {"id": "a1", "metin": "..."} okur; ses uretildikce akar: PROGRESS {"asama":"tel_parca","id","ses": base64 int16 48 kHz},
bitince {"asama":"tel_ses","id"} (okunamazsa {"asama":"tel_yok","id"}). Bos metin modeli yukleyip isitir: {"asama":"tel_hazir"}.
Ilk olay {"asama":"tel_yer","dar": bool}: dar ise kart ikisini ancak ses modeli once yerlesirse alir; panel yazi modelini kapatir, sonra yeniden acar.
--beside (telefon modeli kuruluysa): panel karti onceden bosaltmistir. "dolu": oteki programlar + bu ses + (sigiyorsa) kulak (MiB, 0: olculemedi); yazi modeli kalan yere sigdirilir. "kulak": dinleyen model karta sigar mi.
stdin kapaninca kapanir. --cpu ya da kucuk kartta islemcide okur.
"""
import argparse
import base64
import io
import json
import os
import re
import shutil
import subprocess
import sys
import time
import urllib.request
import wave

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import llm  # noqa: E402
import tts  # noqa: E402
import voice_small  # noqa: E402
import vram  # noqa: E402
from job_object import watch_panel  # noqa: E402

VOICE, SEED = 'erkek', 1
SEEDS = (SEED, 5000)          # tonu tutmayan cumle ikinci tohumla bir kez daha okunur
TONE = (115.0, 165.0)        # Hz: ornek sesin tonu 140 dolayinda; ayni ses bazi cumlelerde 180-210'a cikip baska biri gibi duyuluyordu
TONE_LOOK = 0.7              # sn: ton bu kadar seste olculur, o ana kadar calinmaz
MARGIN = 1.15                # uretim hizina pay: yazi modeli ya da Premiere araya girince ses kopmasin
REF_SEC = 3.05               # ses orneginin basi (cumle arasinda kesilir): her cumlede bastan islenir, kisa olan daha cabuk
TOGETHER = 11000             # MiB: bundan buyuk kart iki modeli rahat alir
SHARED = 7500                # MiB: bundan buyuk kart ikisini, ses parcasinin kucuk kopyasi ve yazi modelinin sigan katmanlariyla alir
VOICE_ROOM = 2600            # MiB: kucuk kopya + okurken aldigi yer + pay
VOICE_TAKES = 1700           # MiB: payi olmadan
EAR_TAKES = 850              # MiB: dinleyen modelin kucuk kopyasi (gpu_encoder.SMALL)
TEXT_LEAST = 2520            # MiB: yazi modeline bundan az kalacaksa kulak islemcide calisir
FREE_WAIT = 8                # sn: panelin kapattigi yazi modeli karti bosaltsin
DISK_FREE = 3 << 30
SMALL = 'voxcpm2-ses-q8.gguf'
LETTERS_PER_SEC = 14
LEAD_SEC = 0.35              # calmadan once biriken ses: 0,12 iken yogun kartta kelime ortasinda takiliyordu
START_LEVEL = 0.006          # bundan sessiz bas ve son atilir
HOP = tts.RATE // 100
LOUD_WINDOW = 20             # 10 ms'lik dilim
ONE_WORD = re.compile(r'\W*[^\W\d]{2,12}\W*')
WORD_LEVEL, WORD_GAP, WORD_LEAST, WORD_TAIL = 0.012, 15, 9, 6      # 10 ms'lik dilim: bundan uzun susunca sozcuk bitmistir; bundan kisaysa okunmamistir; sonunda kalan nefes payi
WORD_SEC, WORD_LETTER = 0.4, 0.08
ID = re.compile(r'\w{1,40}', re.ASCII)
# Model Ingilizce adlari harf harf okuyor: soylendigi gibi yazilir (yalnizca modele giden yazida)
SOUNDS = [(re.compile(a, re.I), b) for a, b in (
    (r'\bx+d+\b', ''), (r'(?<!\w)[:;]-?[()DPp](?!\w)', ''), (r'(?<=\d)\s*\+\s*(?=\d)', ' artı '), (r'\b(16|9|4|3|1|21):(9|16|3|4|1|5)\b(?!\d)', r'\1 \2'), (r'\b([01]?\d|2[0-3]):([0-5]\d)\b', r'\1 \2'), (r'\bGTA\s+V\b', 'GTA 5'),
    (r'\b(\d+)\s*GB\s*/\s*(?:sn|s)\b', r'saniyede \1 gigabayt'), (r'\b(\d+)\s*MB\s*/\s*(?:sn|s)\b', r'saniyede \1 megabayt'), (r'\bfps\b', 'ef pi es'),
    (r'\btimeline', 'taymlayn'), (r'\brender', 'rendır'), (r'\bthumbnail', 'tamneyl'), (r'\bsequence', 'sikuens'), (r'\bcoliez', 'Koliyez'), (r'\bstudio', 'Stüdyo'), (r'\bpremiere', 'Premiyır'), (r'\byoutube', 'Yutub'), (r'\bchat\b', 'Çet'),
    (r'\bbynogame', 'Bay no geym'), (r'\bdiscord', 'Diskord'), (r'\bshorts', 'Şorts'), (r'\bctrl\s*\+\s*z\b', 'kontrol zet'), (r'\bctrl\s*\+\s*s\b', 'kontrol es'), (r'\bctrl\s*\+\s*k\b', 'kontrol ke'), (r'\bctrl\s*\+\s*', 'kontrol '), (r'\bshift\s*\+\s*', 'şift '), (r'\balt\s*\+\s*', 'alt '))]


def say_as(text):
    for pattern, sound in SOUNDS:
        text = pattern.sub(sound, str(text))
    return text


def tone(x):
    """Konusma sesinin orta tonu (Hz); bulunamazsa 0"""
    x = x[:len(x) // 6 * 6].reshape(-1, 6).mean(1)      # 8 kHz yeter
    rate, n, got = tts.RATE // 6, 320, []
    for i in range(0, len(x) - 2 * n, n // 2):
        w = x[i:i + 2 * n] - x[i:i + 2 * n].mean()
        if float(np.sqrt((w ** 2).mean())) < START_LEVEL:
            continue
        a = np.fft.irfft(np.abs(np.fft.rfft(w, 4 * n)) ** 2)[:n]
        k = rate // 300 + int(np.argmax(a[rate // 300:rate // 65]))
        if a[k] > 0.5 * a[0]:
            got.append(rate / k)
    return float(np.median(got)) if len(got) >= 6 else 0.0


class Smooth:
    """Akan sesi tts.tidy gibi duzeltir: bastaki/sondaki sessizlik atilir, ses yuksekligi esitlenir, ani yukselme kisilir"""

    def __init__(self, usual=0.0):
        self.usual = usual      # onceki cumlenin ham siddeti: ilk hecenin kisikligina bakip sesi firlatmasin
        self.rest, self.quiet, self.levels, self.gain, self.begun = np.zeros(0, np.float32), [], [], None, False

    def feed(self, x):
        x = np.concatenate([self.rest, x])
        n = len(x) // HOP
        self.rest = x[n * HOP:].copy()
        out = []
        for hop in x[:n * HOP].reshape(n, HOP):
            level = float(np.sqrt((hop ** 2).mean()))
            if level < START_LEVEL:
                self.quiet.append(hop)
                continue
            if not self.begun:
                self.begun, self.quiet = True, self.quiet[-int(tts.PAD_SEC * 100):]
            out += [q * (self.gain or 1.0) for q in self.quiet]
            self.quiet = []
            out.append(self._even(hop, level))
        return np.concatenate(out).astype(np.float32) if out else np.zeros(0, np.float32)

    def raw(self):
        """Bu cumlenin ham siddeti"""
        lev = np.array(self.levels)
        return float(np.sqrt((lev[lev > lev.max() * 0.1] ** 2).mean())) if len(lev) >= LOUD_WINDOW else 0.0

    def end(self):
        tail = self.quiet[:int(tts.PAD_SEC * 100)] if self.begun else []
        return np.concatenate([q * (self.gain or 1.0) for q in tail]).astype(np.float32) if tail else np.zeros(0, np.float32)

    def _even(self, hop, level):
        self.levels.append(level)
        lev = np.array(self.levels)
        loud = lev[lev > lev.max() * 0.1]
        few = LOUD_WINDOW - len(loud) if self.usual else 0
        known = np.concatenate([loud, np.full(few, self.usual)]) if few > 0 else loud
        want = tts.LEVEL / float(np.sqrt((known ** 2).mean()))
        now = 20 * np.log10(float(np.sqrt((lev[-LOUD_WINDOW:] ** 2).mean())))
        over = max(0.0, now - 20 * np.log10(float(np.median(loud))) - tts.CALM_DB) * tts.CALM_RATIO if len(lev) > LOUD_WINDOW else 0.0
        want = min(want * 10 ** (-over / 20), tts.PEAK / max(1e-4, float(np.abs(hop).max())))
        old = want if self.gain is None else self.gain
        new = want if want < old * 0.7 else old + (want - old) * 0.15     # tepe kesilmez, yukselis yavas
        self.gain = new
        return np.clip(hop * np.linspace(old, new, HOP, dtype=np.float32), -0.99, 0.99)


class Reader(tts.Reader):
    """Kartta yer yoksa islemcide acilir. ready: dar kartta yerin bosalmasi beklenmeden once panele haber verir"""
    beside = fell = False

    def __init__(self, exe, root, cpu=False, ready=None, beside=False):
        self.forced, self.both, self.ready, self.beside, self.speed = cpu, False, ready, beside, 1.0
        super().__init__(exe, root)

    def _room(self):
        dev = [] if self.forced else vram.devices(self.exe)
        total = max((d[0] for d in dev), default=0)
        self.both = total >= TOGETHER
        one = len(dev) == 1 and vram.used_mib() is not None
        tight = total >= SHARED and not self.both and one
        if self.beside:
            used = vram.used_mib() if one else None
            self.free = dev[0][0] - used if one else max((d[1] for d in dev), default=0)
            fits = total >= SHARED and self.free >= VOICE_ROOM
            self.both = self.both and fits
            left = self.free - (VOICE_TAKES if fits else 0) - EAR_TAKES
            self.ready(tight, total - left if used is not None and left >= TEXT_LEAST else used + (VOICE_TAKES if fits else 0) if used is not None else 0, left >= TEXT_LEAST)
            return fits
        if self.ready:
            self.ready(tight)
        if not (self.both or tight):
            return False
        until = time.monotonic() + (FREE_WAIT if tight else 0)
        while True:
            self.free = dev[0][0] - (vram.used_mib() or 0) if one else max(d[1] for d in dev)
            # dar kartta yazi modeli kapanip yer acilana kadar beklenir (o da VOICE_ROOM'dan cok yer ister)
            if self.free >= (tts.ROOMY if self.both else VOICE_ROOM * 2):
                return True
            if time.monotonic() > until:
                return tight and self.free >= VOICE_ROOM
            time.sleep(0.3)

    def _open(self, cpu):
        self.close()
        self.cpu, self.port, self.speed = cpu, llm.free_port(), 2.8 if cpu else 1.0
        small = None if cpu or self.both else self._small()
        cmd = [llm.cpu_server(self.exe) if cpu else self.exe, '-m', os.path.join(self.root, tts.MODEL), '-mm', small or os.path.join(self.root, tts.MMPROJ),
               '--host', '127.0.0.1', '--port', str(self.port), '-c', '1024', '-b', '256', '-ub', '128', '-np', '1', '--no-webui', '--no-warmup', '--prio', '1',
               '-ngl', '99' if self.both and not cpu else '0'] + (['--no-mmproj-offload'] if cpu else [])
        self._launch(cmd, cpu)

    def _small(self):
        """Ses parcasinin 0,8 GB kucuk kopyasi; ilk aramada bir kez uretilir (~6 sn). Olmazsa asli kullanilir"""
        path = os.path.join(self.root, SMALL)
        if os.path.isfile(path):
            return path
        try:
            if shutil.disk_usage(self.root).free < DISK_FREE:
                return None
            voice_small.shrink(os.path.join(self.root, tts.MMPROJ), path)
            return path
        except (OSError, ValueError, KeyError, IndexError) as e:
            print('kucuk kopya olmadi:', e, file=sys.stderr, flush=True)
            return None

    def flow(self, text, voice, seed=SEED):
        """Ses parcalari (float32) uretildikce. Bozulursa model kartta bir kez, yine olmazsa islemcide yeniden acilir; hic ses gelmediyse cumle de bastan okunur"""
        body = json.dumps({'input': text, 'speaker_ref_b64': voice, 'seed': seed, 'response_format': 'pcm', 'stream': True}).encode('utf-8')
        revived = False
        while True:
            some, left = False, b''
            try:
                req = urllib.request.Request('http://127.0.0.1:%d/tts' % self.port, body, {'Content-Type': 'application/json'})
                with llm.LOCAL.open(req, timeout=tts.ASK_CPU_SEC if self.cpu else tts.ASK_SEC) as r:
                    if 'rate=%d' % tts.RATE not in (r.headers.get('Content-Type') or ''):
                        raise ValueError('ses bicimi')
                    while True:
                        raw = r.read1(1 << 20)
                        if not raw:
                            return
                        left += raw
                        n = len(left) // 4 * 4
                        some = some or n > 0
                        yield np.nan_to_num(np.frombuffer(left[:n], np.float32))
                        left = left[n:]
            except (OSError, llm.http.client.HTTPException, ValueError) as e:
                if not self.cpu:
                    again, self.fell = self.fell, True
                    self._open(again)
                    if not some:
                        continue
                elif not revived and self._dead():      # islemcide de cokebiliyor: yeniden acilmazsa aramanin kalani sessiz kalirdi
                    revived = True
                    self._open(True)
                    if not some:
                        continue
                raise RuntimeError('Ses modeli cevap vermedi: %s' % e) from e

    def _dead(self):
        try:
            self.proc.wait(2)      # baglanti koptugu anda surec henuz kapanmamis olabilir
        except (OSError, subprocess.TimeoutExpired):
            return False
        return True


def hold_for(text, speed):
    """Takilmadan calmak icin calmadan once birikmesi gereken ses (sn). speed: 1 sn'lik sesi uretme suresi"""
    return LEAD_SEC + max(0.0, len(text) / LETTERS_PER_SEC * (1 - 1 / max(speed, 0.1)))


def speak(mouth, key, text, voice):
    for last, seed in enumerate(SEEDS, 1 - len(SEEDS)):
        if once(mouth, key, text, voice, seed, not last):
            return


def one_word(x, done):
    """Tek sozcuklu cevapta model sozcugu soyleyip susuyor, sonra uyduruyor ("Evet. Evet.", "Hayır ... ") ya da saniyelerce sessiz kaliyor.
    Ilk sozcugun bittigi yer (ornek sayisi); henuz bilinmiyorsa None, okunmadiysa 0"""
    n = len(x) // HOP
    lev = np.sqrt((x[:n * HOP].reshape(n, HOP) ** 2).mean(1)) if n else np.zeros(0)
    on = np.flatnonzero(lev >= WORD_LEVEL)
    if not len(on):
        return 0 if done else None
    gaps = np.flatnonzero(np.diff(on) > WORD_GAP)
    if not len(gaps) and not done and n - 1 - on[-1] <= WORD_GAP:
        return None
    end = on[gaps[0]] if len(gaps) else on[-1]
    return min(n, end + 1 + WORD_TAIL) * HOP if end - on[0] + 1 >= WORD_LEAST else 0


def word_only(mouth, text, voice, seed, last):
    """Tek sozcugun sesi; bozuk ya da bir sozcuk icin fazla uzun okunduysa (ve baska hak varsa) None"""
    flow, x, end = mouth.flow(text, voice, seed), np.zeros(0, np.float32), None
    for part in flow:
        x = np.concatenate([x, part])
        end = one_word(x, False)
        if end is not None:
            flow.close()      # gerisi uydurma: beklenmez
            break
    if end is None:
        end = one_word(x, True)
    if end and (last or end <= tts.RATE * (WORD_SEC + WORD_LETTER * len(text))):
        return x[:end]
    return x if last else None


def once(mouth, key, text, voice, seed, last):
    """Bir okuma. Ton tutmazsa (ve baska hak varsa) hic calinmadan False doner"""
    smooth, held, raw, made, sent, first = Smooth(getattr(mouth, 'usual', 0.0)), [], [], 0, False, None
    checked = last or mouth.speed > 2      # yavas bilgisayarda ikinci okuma cok bekletir

    def send(x):
        nonlocal sent
        if len(x):
            sent = True
            tts.progress(asama='tel_parca', id=key, ses=base64.b64encode((x * 32767).astype('<i2').tobytes()).decode('ascii'))

    def strange():
        hz = tone(np.concatenate(raw)) if raw else 0
        return hz and not TONE[0] <= hz <= TONE[1]
    if ONE_WORD.fullmatch(text):
        x = word_only(mouth, text, voice, seed, last)
        if x is None:
            return False
        flow = iter([x])
    else:
        flow = mouth.flow(text, voice, seed)
    for part in flow:
        now = time.monotonic()
        first = first or now
        made += len(part)
        held.append(smooth.feed(part))
        if not checked:
            raw.append(part)
        ready = sum(map(len, held)) / tts.RATE
        if not checked and ready >= TONE_LOOK:
            checked = True
            if strange():
                flow.close()
                return False
        pace = max(mouth.speed, (now - first) / (made / tts.RATE)) * MARGIN      # o anki hiz da sayilir: yuk sonradan binmis olabilir
        if checked and (sent or ready >= hold_for(text, pace)):
            send(np.concatenate(held))
            held = []
    if not checked and strange():
        return False
    send(np.concatenate(held + [smooth.end()]))
    if not sent:
        raise RuntimeError('ses bos')
    mouth.usual = smooth.raw() or smooth.usual
    if made > tts.RATE:
        mouth.speed = 0.5 * mouth.speed + 0.5 * (time.monotonic() - first) / (made / tts.RATE)
    return True


def serve(lines, voice, make):
    mouth = None
    try:
        for line in lines:
            try:
                job = json.loads(line)
                key, text = str(job['id']), tts.stretch(tts.spoken(say_as(job['metin'])))
            except (ValueError, KeyError, TypeError):
                continue
            if not ID.fullmatch(key):
                continue
            try:
                if mouth is None:
                    mouth = make()
                if job['metin'] == '':
                    first = Smooth()
                    for part in mouth.flow('Selam, nasılsın?', voice):     # ilk okuma 3-4 sn gec baslar: arama acilirken yapilir
                        first.feed(part)
                    mouth.usual = first.raw()
                    tts.progress(asama='tel_hazir')
                    continue
                if not text:
                    raise RuntimeError('metin bos')
                speak(mouth, key, text, voice)
                tts.progress(asama='tel_ses', id=key)
            except (RuntimeError, OSError) as e:
                print('okunamadi:', e, file=sys.stderr, flush=True)
                tts.progress(asama='tel_yok', id=key)
    finally:
        if mouth is not None:
            mouth.close()


def sample(path):
    """Ses orneginin ilk REF_SEC saniyesi, base64 wav"""
    with wave.open(path, 'rb') as w:
        kind, raw = w.getparams(), w.readframes(int(REF_SEC * w.getframerate()))
    f = io.BytesIO()
    with wave.open(f, 'wb') as o:
        o.setparams(kind)
        o.writeframes(raw)
    return base64.b64encode(f.getvalue()).decode('ascii')


def main(argv=None):
    a = argparse.ArgumentParser()
    for k in ('root', 'llama'):
        a.add_argument('--' + k, required=True)
    a.add_argument('--cpu', action='store_true')
    a.add_argument('--beside', action='store_true')
    o = a.parse_args(argv)
    watch_panel()
    voice = sample(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'sounds', 'ses_%s.wav' % VOICE))
    sys.stdin.reconfigure(encoding='utf-8')
    serve(sys.stdin, voice, lambda: Reader(o.llama, o.root, o.cpu, lambda tight, used=0, ear=False: tts.progress(asama='tel_yer', dar=tight, dolu=used, kulak=ear), o.beside))
    return 0


if __name__ == '__main__':
    sys.exit(main())
