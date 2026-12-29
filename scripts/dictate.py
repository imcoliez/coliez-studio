"""Chat Coliez'e sesle yazma: varsayilan mikrofonu dinler, konusma bitince yaziya doker.

Ses yalnizca bellekte durur, dosyaya yazilmaz. Konusma modeli dinlerken yuklenir ki yazi hemen ciksin.
--loop: sesli arama (js/botcall.js). Model acik kalir; stdin'den gelen her satir (dur dosyasinin yolu) yeni bir dinleme baslatir.
'BEKLE <dosya>' satiri: Chat Coliez konusurken mikrofon acik bekler. Dosya bos olusursa vazgecilir; icinde yol varsa son KEEP_BACK sn ile normal dinlemeye donulur, o yol dur dosyasidir.
Olaylar: {"asama": "bekliyor", "db": siddet, "konusma": bool}, {"asama": "ses", "seviye": 0-100}, {"asama": "ses_metin", "metin": o ana kadarki soz}, {"asama": "ses_yaziliyor"} (sustu), {"asama": "tamam", "metin": "..."}; mikrofon yoksa {"asama": "hata", "mesaj": ...}
"""
import argparse
import ctypes
import json
import os
import re
import sys
import threading
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

SR = 16000
CHUNK = 1600                 # 0.1 sn
BUFFERS = 8
MAX_SEC = 60
PAUSE = 0.45                 # bu kadar susunca o ana kadarki soz arkada yaziya dokulmeye baslar; konusma surerse atilir
LIVE_EVERY = 0.5             # konusma surerken yazinin yenilenme araligi (sn); yavas PC'de onceki okuma bitince
QUIET_END = 1.2              # konusma bittikten bu kadar sonra kendisi durur
NO_SPEECH = 8.0              # bu surede konusma yoksa durur
CHECK_EVERY = 0.25
LOOK_BACK = 12               # sn; konusma aranan son bolum
MIN_SEC = 0.3
KEEP_BACK = 0.9              # sn; laf kesilince sozun basi bu kadar geriden alinir
CUT_QUIET = 1.5              # sn; laf kesildi sanildi ama konusan yoksa bu kadar beklenir, Chat Coliez kaldigi yerden surer
WAIT_LOOK = 1.5              # beklerken konusma aranan son bolum
# Kodlayiciya kisa pencere VERILMEZ (denendi): gercek konusmada kelimeler bozuluyor ("Ne bileyim farkli mi" -> "Ne viri parkli miydi")
SURE_MIN = -0.9              # aramada: model duydugundan bu kadar emin degilse soz uydurulmaz, 'duyamadim' denir (dogru cumleler -0,75'in ustunde)
SURE_LOW = -1.3              # emin olunan sozun yanindaki belirsiz parca bundan kotu degilse yazilir: cumlenin ortasi kaybolmasin
SILENT_MAX = 0.6             # model bu parcada buyuk ihtimalle konusma yok diyorsa kisa veda / tesekkur uydurmadir
POLITE = re.compile(r'(hadi )?(g[öo]r[üu][şs][üu]r[üu]z|te[şs]ekk[üu]rler|te[şs]ekk[üu]r ederim|ho[şs][çc]a ?kal[ıi]n|bye|thank you)\W*', re.I)
KEYS = re.compile(r'\bkontrol (zet|z|es)\b(?! et)', re.I)      # "Ctrl+Z", "Ctrl+S" okundugu gibi yaziliyordu
HUM_HZ, CLEAR, GAIN_MAX = 80, 0.5, 30
REPEAT_MAX = 2.4             # ayni sozu tekrar tekrar yazan cikti
# Sessizlikte / gurultude uydurulan YouTube kaliplari: mikrofona soylenmez
MADE_UP = re.compile(r'altyaz[ıi]\s*m\W*k|altyaz[ıi]\w*\s*(:|haz[ıi]rlayan|\S+ \S+ taraf[ıi]ndan)|izledi[ğg]iniz i[çc]in te[şs]ekk[üu]r|abone olmay[ıi] (ve .*)?unutmay[ıi]n\W*$|(sonraki|di[ğg]er) videoda g[öo]r[üu][şs]mek [üu]zere|subtitles? by|thanks? (you )?for watching', re.I)
WAVE_MAPPER = 0xFFFFFFFF     # Windows'ta secili varsayilan mikrofon
WHDR_DONE = 1
NO_MIC = 'Mikrofon açılamadı. Mikrofonun takılı olduğunu ve Windows Ayarlar > Gizlilik > Mikrofon izninin açık olduğunu kontrol et.'
MUTED = 'Mikrofondan hiç ses gelmiyor. Kapalı olabilir ya da Windows Ayarlar > Gizlilik > Mikrofon izni verilmemiş olabilir.'
NO_VOICE = 'Ses duyulmadı. Mikrofona biraz daha yakın konuşup yeniden dene.'


NO_MODEL = 'Ses yazıya dökülemedi: konuşma modeli açılmadı. Kurulumu çalıştır.'
WAIT = 'BEKLE '


def say(**kw):
    sys.stdout.write('PROGRESS ' + json.dumps(kw, ensure_ascii=False) + '\n')
    sys.stdout.flush()


class Format(ctypes.Structure):
    _pack_ = 1
    _fields_ = [('tag', ctypes.c_uint16), ('channels', ctypes.c_uint16), ('rate', ctypes.c_uint32), ('bytes', ctypes.c_uint32), ('align', ctypes.c_uint16), ('bits', ctypes.c_uint16), ('extra', ctypes.c_uint16)]


class Header(ctypes.Structure):
    _fields_ = [('data', ctypes.c_void_p), ('size', ctypes.c_uint32), ('got', ctypes.c_uint32), ('user', ctypes.c_void_p), ('flags', ctypes.c_uint32), ('loops', ctypes.c_uint32), ('next', ctypes.c_void_p), ('reserved', ctypes.c_void_p)]


class Mic:
    """Windows'un kendi ses arayuzu (winmm): ek program ya da izin penceresi gerekmez."""

    def __init__(self):
        self.mm = ctypes.WinDLL('winmm')
        self.h = ctypes.c_void_p()
        for f in ('waveInPrepareHeader', 'waveInUnprepareHeader', 'waveInAddBuffer'):
            getattr(self.mm, f).argtypes = [ctypes.c_void_p, ctypes.c_void_p, ctypes.c_uint32]
        for f in ('waveInStart', 'waveInReset', 'waveInClose'):
            getattr(self.mm, f).argtypes = [ctypes.c_void_p]
        self.mm.waveInOpen.argtypes = [ctypes.c_void_p, ctypes.c_uint32, ctypes.c_void_p, ctypes.c_void_p, ctypes.c_void_p, ctypes.c_uint32]
        fmt = Format(1, 1, SR, SR * 2, 2, 16, 0)
        if self.mm.waveInOpen(ctypes.byref(self.h), WAVE_MAPPER, ctypes.byref(fmt), None, None, 0):
            raise OSError(NO_MIC)
        self.bufs = [ctypes.create_string_buffer(CHUNK * 2) for _ in range(BUFFERS)]
        self.hdrs = [Header(ctypes.addressof(b), CHUNK * 2) for b in self.bufs]
        for h in self.hdrs:
            self.mm.waveInPrepareHeader(self.h, ctypes.byref(h), ctypes.sizeof(h))
            self.mm.waveInAddBuffer(self.h, ctypes.byref(h), ctypes.sizeof(h))
        self.at = 0
        if self.mm.waveInStart(self.h):
            self.close()
            raise OSError(NO_MIC)

    def read(self):
        """Hazir olan parcalar (bytes); henuz yoksa bos."""
        out = b''
        while self.hdrs[self.at].flags & WHDR_DONE:
            h = self.hdrs[self.at]
            out += self.bufs[self.at].raw[:h.got]
            h.flags &= ~WHDR_DONE
            self.mm.waveInAddBuffer(self.h, ctypes.byref(h), ctypes.sizeof(h))
            self.at = (self.at + 1) % BUFFERS
        return out

    def close(self):
        self.mm.waveInReset(self.h)
        for h in self.hdrs:
            self.mm.waveInUnprepareHeader(self.h, ctypes.byref(h), ctypes.sizeof(h))
        self.mm.waveInClose(self.h)


DEAF_SEC = 3.0      # sn: mikrofon bu kadar hic ses vermezse (kablosu cikti, uyku) dinleme biter; sessiz oda bunu tetiklemez, sessizlik de ses verisidir


class Fed:
    """Mikrofondan en son ne zaman veri geldi"""

    def __init__(self):
        self.at = time.monotonic()

    def dry(self, got):
        if got:
            self.at = time.monotonic()
        return not got and time.monotonic() - self.at > DEAF_SEC


def loudness(np, x):
    return round(20 * float(np.log10(max(1e-5, float(np.sqrt(np.mean(x * x)))))), 1) if len(x) else -100.0


def wait_for_cut(mic, np, flag, speech, tell, nap=time.sleep):
    """Chat Coliez konusurken bekler. (dur dosyasi, o ana kadarki ses) ya da vazgecildiyse None"""
    fed = Fed()
    raw, since, talking, look, back = b'', 0, False, int(WAIT_LOOK * SR) * 2, int(KEEP_BACK * SR) * 2
    while True:
        got = mic.read()
        raw = (raw + got)[-max(look, back):]
        if os.path.exists(flag):
            for _ in range(5):          # yazan taraf dosyayi olusturup sonra doldurur
                with open(flag, encoding='utf-8') as f:
                    to = f.read().strip()
                if to:
                    return to, raw[-back:]
                nap(0.01)
            return None
        if fed.dry(got):
            raise Failed(NO_MIC)
        if not got:
            nap(0.03)
            continue
        since += len(got)
        if since >= int(CHECK_EVERY * SR) * 2:
            since, talking = 0, speech(raw[-look:])
        tell(asama='bekliyor', db=loudness(np, np.frombuffer(got, np.int16).astype(np.float32) / 32768), konusma=talking)


def level(np, x):
    """Ekrandaki ses cubugu icin 0-100"""
    if not len(x):
        return 0
    db = 20 * np.log10(max(1e-5, float(np.sqrt(np.mean(x * x)))))
    return int(max(0, min(100, (db + 55) * 2.2)))


def ended(spans, total, quiet=QUIET_END, none=NO_SPEECH):
    """spans: [(bas, son)] sn. Konusma oldu ve QUIET_END kadardir sustuysa ya da hic konusulmadiysa True."""
    if spans:
        return total - spans[-1][1] >= quiet
    return total >= none


def kept(segs, strict):
    """Gercekten soylenen kisim. strict (arama): emin olunmayan soz yazilmaz"""
    segs, out = list(segs), []
    sure = any(s.avg_logprob >= SURE_MIN and s.text.strip() and not MADE_UP.search(s.text) for s in segs)
    for s in segs:
        text = ' '.join(t for t in re.split(r'(?<=[.!?])\s+', s.text.strip()) if not MADE_UP.search(t))     # yalnizca uydurma cumle atilir, yanindaki gercek soz kalir
        if not text or s.compression_ratio > REPEAT_MAX or (strict and s.avg_logprob < (SURE_LOW if sure else SURE_MIN)):
            continue
        if getattr(s, 'no_speech_prob', 0) > SILENT_MAX and POLITE.fullmatch(text):
            continue
        out.append(text)
    return KEYS.sub(lambda m: 'Ctrl+' + ('S' if m.group(1).lower() == 'es' else 'Z'), ' '.join(out))


def tidy_sound(np, x):
    """Masa / fan ugultusu (80 Hz alti) atilir, kisik ses okunabilir duzeye cikarilir: gurultulu ve kisik kayitta daha az sozcuk yanlis duyuluyor (178 sozcukte 45 -> 42, 19 -> 18)"""
    if len(x) < SR // 10:
        return x
    f = np.fft.rfftfreq(len(x), 1 / SR)
    y = np.fft.irfft(np.fft.rfft(x) / (1 + (HUM_HZ / np.maximum(f, 1)) ** 6), len(x))
    top = float(np.percentile(np.abs(y), 99))
    return np.clip(y * min(GAIN_MAX, CLEAR / max(top, 1e-4)), -1, 1).astype(np.float32)


class Failed(Exception):
    pass


class Ahead:
    """Susma anindan baslayan on yazim. take(son) ayni konusma icin baslamis yazimi verir, yoksa None."""

    def __init__(self, write, show=None):
        self.write, self.show, self.mark, self.job, self.text = write, show, None, None, None

    def idle(self):
        return not (self.job and self.job.is_alive())

    def start(self, mark, audio):
        if self.mark is not None and abs(self.mark - mark) < 0.15 or self.job and self.job.is_alive():
            return
        self.mark, self.text = mark, None

        def work():
            self.text = self.write(audio)
            if self.text and self.show:
                self.show(self.text)      # konusma surerken yazi ekranda belirir
        self.job = threading.Thread(target=work, daemon=True)
        self.job.start()

    def take(self, mark):
        if self.job:
            self.job.join()
        return self.text if self.mark is not None and mark is not None and abs(self.mark - mark) < 0.15 else None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--model', required=True)
    ap.add_argument('--lang', default='tr')
    ap.add_argument('--stop', default='')
    ap.add_argument('--loop', action='store_true')
    ap.add_argument('--cpu', action='store_true')
    ap.add_argument('--quiet', type=float, default=QUIET_END)
    a = ap.parse_args()
    import job_object
    job_object.watch_panel()
    box = {}
    if a.loop:
        sys.stdin.reconfigure(encoding='utf-8')
        prepare(a, box).join()      # model ilk sozden once yuklenir. Beklenir: stdin okunurken baska is parcaciginda DLL yuklemek Windows'ta kilitleniyor
        for line in sys.stdin:
            try:
                hear(a, line.strip(), box)
            except Failed as e:
                say(asama='hata', mesaj=str(e))
            except BaseException as e:  # noqa: BLE001
                if box.get('error') is not e:
                    raise
                print(e, file=sys.stderr, flush=True)     # panel sessizce yeniden yeniden baslatiyordu: soylenir, sonraki denemede model bastan yuklenir
                say(asama='hata', mesaj=NO_MODEL)
                return
        return
    try:
        hear(a, a.stop, box)
    except Failed as e:
        say(asama='hata', mesaj=str(e))
        sys.exit(1)


def prepare(a, box):
    if 'loading' in box:
        return box['loading']

    def load():
        try:
            import gpu_encoder
            card = None if a.cpu else gpu_encoder.ready(a.model, a.loop)      # kart varsa her okuma ~0,5 sn: soz konusurken yazilir
            import fw_transcribe as F
            from faster_whisper.vad import VadOptions, get_speech_timestamps
            box['spans'] = lambda x: [(s['start'] / SR, s['end'] / SR) for s in get_speech_timestamps(x, VadOptions(min_silence_duration_ms=400))]
            model = F.open_model(a.model)
            if card and model.model.device == 'cpu':
                gpu_encoder.attach(model, card)
            box['model'] = model
            box['lang'] = F.lang_arg(a.lang)
        except BaseException as e:  # noqa: BLE001 - ana akista bildirilir
            box['error'] = e

    th = box['loading'] = threading.Thread(target=load, daemon=True)
    th.start()
    return th


def hear(a, flag, box):
    wait = flag[len(WAIT):] if flag.startswith(WAIT) else ''
    if wait and os.path.exists(wait):      # model yuklenirken konusma bitmis
        say(asama='tamam', metin='')
        return
    try:
        mic = Mic()       # agir kutuphanelerden once: ilk kelime kacmasin
    except OSError:
        raise Failed(NO_MIC) from None
    import numpy as np
    th = prepare(a, box)
    raw, checked, heard, last, live = b'', 0.0, False, None, 0.0
    floats = lambda b: np.frombuffer(b, np.int16).astype(np.float32) / 32768
    if wait:
        th.join()
        cut = None
        try:
            if 'error' not in box:
                cut = wait_for_cut(mic, np, wait, lambda b: bool(box['spans'](floats(b))), say)
        finally:
            if not cut:
                mic.close()
        if not cut:
            say(asama='tamam', metin='')
            return
        flag, raw = cut

    def write(x):
        segs, _ = box['model'].transcribe(tidy_sound(np, x), language=box['lang'], beam_size=5, without_timestamps=True, condition_on_previous_text=False, vad_filter=True)
        return kept(segs, a.loop)
    ahead = Ahead(write, lambda t: say(asama='ses_metin', metin=t))
    fed = Fed()
    try:
        while len(raw) < MAX_SEC * SR * 2 and not (flag and os.path.exists(flag)) and 'error' not in box:
            got = mic.read()
            if fed.dry(got):
                if heard:
                    break           # soylenen kisim yaziya dokulur
                raise Failed(NO_MIC)
            if not got:
                time.sleep(0.03)
                continue
            raw += got
            say(asama='ses', seviye=level(np, floats(got)))
            total = len(raw) / 2 / SR
            if 'spans' in box and total - checked >= CHECK_EVERY:
                checked = total
                skip = max(0.0, total - LOOK_BACK)
                spans = [(s + skip, e + skip) for s, e in box['spans'](floats(raw[int(skip * SR) * 2:]))]
                heard = heard or bool(spans)
                last = spans[-1][1] if spans else last
                if spans and 'lang' in box and total - last >= PAUSE:
                    ahead.start(last, floats(raw))
                elif spans and 'lang' in box and total - live >= LIVE_EVERY and ahead.idle():
                    live = total
                    ahead.start(total, floats(raw))
                if ended(spans, total, a.quiet, NO_SPEECH if not wait else KEEP_BACK + CUT_QUIET) if spans or not heard else True:
                    break
    finally:
        mic.close()
    if heard:
        say(asama='ses_yaziliyor')
    th.join()
    if 'error' in box:
        raise box['error']
    if not any(raw):
        raise Failed(MUTED)
    x = floats(raw)
    if len(x) < MIN_SEC * SR or not (heard or box['spans'](x)):
        raise Failed(NO_VOICE)
    text = ahead.take(last)
    if text is None:
        text = write(x)
    if not text and not a.loop:      # aramada bos soz 'duyamadim' demektir
        raise Failed(NO_VOICE)
    say(asama='tamam', metin=text)


if __name__ == '__main__':
    main()
