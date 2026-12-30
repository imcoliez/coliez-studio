"""Yerel yazi modeli (llama.cpp + gguf): kapak yazisi, aciklama ve an secimi bunu kullanir. Internet gerekmez.

Llm: sunucuyu acar, istek yollar, ekran karti olmazsa islemciye duser. extract_events: dokumden olay listesi.
Ilerleme: "PROGRESS {json}".
"""
import http.client
import json
import os
import re
import socket
import subprocess
import sys
import tempfile
import threading
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor

try:
    sys.stdout.reconfigure(encoding='utf-8'); sys.stderr.reconfigure(encoding='utf-8')
except Exception:  # noqa: BLE001
    pass

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import compact_json  # noqa: E402
from job_object import start  # noqa: E402
import text_tools as st  # noqa: E402
import vram  # noqa: E402
import cpu_tune  # noqa: E402
from cores import physical_cores  # noqa: E402

# Sunucu yalnizca bu bilgisayarda: Windows'ta vekil sunucu (proxy) acik olsa da istek (konusma metni) disari cikmaz
LOCAL = urllib.request.build_opener(urllib.request.ProxyHandler({}))
SLOTS = 3                    # ekran kartinda ayni anda yazilan cevap (olcum: 3 parca 36 -> 24 sn); islemcide faydasi yok
CTX = 16384                  # butun cevaplarin ortak hafizasi (-kvu)
CTX_TIGHT = 12288            # kartta yer dar: tek cevap, kucuk hafiza; modelin daha cok katmani kartta kalir
CTX_CALL = 4096              # sesli arama (--call): kucuk model, tek cevap, kisa gecmis
ROOM_FULL = 5200             # MiB; model + SLOTS cevap bu kadar yere tamamen sigiyor (olcum: 5133)
GPU_ARGS = ('-kvu', '-ub', '256')   # -ub 256: hesap bellegi yari yariya, hiz ayni
CACHE_RAM = ('-cram', '1024')   # MiB; eski cevaplarin RAM'de saklanan kismi: varsayilani 8 GB, 16 GB'lik bilgisayarda Premiere'i bogar
CTX_CPU = 8192               # CPU'da kucuk baglam: RAM ve hiz icin
# 8 GB kartta hafiza (KV) sikistirilmazsa modelin bir kismi islemciye tasiyor: RX 7600'de yazma 19 -> 32, okuma 192 -> 787 birim/sn
KV_Q8 = ('-ctk', 'q8_0', '-ctv', 'q8_0')
SERVER_WAIT_SEC = 300        # ekran kartinda modelin acilmasi icin duvar saati siniri
SERVER_WAIT_CPU_SEC = 900    # CPU'da buyuk model RAM'e yavas yuklenir
FROZEN_GAP_SEC = 10          # tek turda bundan uzun gecen sure: surec (nazik mod) dondurulmus, sayilmaz
WAIT_HARD_FACTOR = 3         # donma sayilmasa da acilis toplamda limitin 3 katini gecemez
REQ_TIMEOUT = 900
REQ_RETRIES = 3
LOOK_SEC = 5                 # is surerken kart bu aralikla yoklanir
LOOKS = 3                    # ust uste bu kadar yoklamada dar kalirsa model kuculur: anlik dolma sayilmaz
MOST_REFITS = 2              # bir acilista en cok bu kadar kuculur: kart surekli oynuyorsa is ilerlemeye devam etsin
REFIT_WAIT_SEC = 120         # kuculen sunucuyu bekleme siniri
EVENT_SCHEMA = {
    'type': 'object',
    'properties': {'olaylar': {'type': 'array', 'items': {
        'type': 'object',
        'properties': {'t': {'type': 'string'}, 'olay': {'type': 'string'},
                       'tur': {'type': 'string', 'enum': ['komik', 'dramatik', 'aksiyon', 'normal']}},
        'required': ['t', 'olay', 'tur']}}},
    'required': ['olaylar']}
EVENT_PROMPT = """Aşağıda bir Türk oyun YouTube videosunun zaman damgalı konuşma dökümünün bir parçası var.{WHO}
{GAME}{INFO}
Bu parçada GERÇEKTEN olan oyun olaylarını çıkar: ne yapıldı, ne oldu, kime ne oldu. Maç tabanlı oyunlarda (PUBG gibi) iniş, eşya toplama, çatışma, daire, final gibi maç akışını yakala.
Kurallar: yalnızca dökümde geçenleri yaz, uydurma. Yalnızca o anda EKRANDA olanı yaz: plan, niyet, dilek, genel yorum olay değildir. Döküm otomatik ses tanımadan gelir; anlamsız kelimeleri kullanma, ne olduğu anlaşılmayan yerden olay çıkarma. {ADDRESS} Her olay tek kısa cümle, "biz" dili, şimdiki zaman, ETKEN fiil: kimin kime yaptığı açık olsun ("Haydutlar bize saldırıyor", "Düşmanın kafasına ok atıyoruz"; "vurulur", "gidilir" gibi edilgen yazma). Zaman damgasını dökümdeki satırdan al (m:ss).
tur: komik (gülünç an, saçma hata, espri), dramatik (kayıp, ihanet, gerilim), aksiyon (çatışma, kaçış), normal.
En fazla {N} olay.

DÖKÜM:
{TEXT}"""


def cpu_build():
    """Kurulumun yazdigi CPU derlemesi (llama_cpu.txt) ya da ''."""
    la = os.environ.get('LOCALAPPDATA') or os.path.join(os.path.expanduser('~'), 'AppData', 'Local')
    try:
        with open(os.path.join(la, 'ColiezAutoCut', 'runtime', 'llama_cpu.txt'), encoding='utf-8-sig') as f:
            p = f.read().strip()
        return p if p and os.path.isfile(p) else ''
    except OSError:
        return ''


def only_cpu(exe):
    """Uygun ekran karti olmayan bilgisayarda kurulum asil sunucu olarak CPU derlemesini secer: kart ayarlariyla acilmasin."""
    p = cpu_build()
    return bool(p) and os.path.normcase(os.path.abspath(p)) == os.path.normcase(os.path.abspath(exe))


def cpu_server(exe):
    """CPU yedegi: kurulumun yazdigi llama_cpu.txt (CPU derlemesi) varsa o, yoksa ayni exe -ngl 0 ile."""
    return cpu_build() or exe


EYES = 'mmproj-gemma-4-12b-F16.gguf'


def eyes(model):
    """Sohbete atilan gorselleri okuyan parca; kurulu degilse '' (yalnizca yazi)."""
    p = os.path.join(os.path.dirname(model), EYES)
    return p if os.path.basename(model).startswith('gemma-4-12b') and os.path.isfile(p) and os.path.isfile(p + '.ok') else ''


def free_port():
    s = socket.socket()
    s.bind(('127.0.0.1', 0))
    p = s.getsockname()[1]
    s.close()
    return p


def refit_mark(port):
    """Bu dosya duruyorsa o kapidaki sunucu kuculerek yeniden aciliyor: betikler yanina ikinci bir model acmaz, bekler."""
    return os.path.join(tempfile.gettempdir(), 'coliez_llm_%d.yer' % int(port))


def back_soon(port):
    """Kapidaki sunucu kuculuyorsa acilmasini bekler. True: yeniden hazir. False: kuculme yok ya da olmadi."""
    end = time.monotonic() + REFIT_WAIT_SEC
    while os.path.exists(refit_mark(port)) and time.monotonic() < end:
        time.sleep(0.3)
        try:
            with LOCAL.open('http://127.0.0.1:%d/health' % int(port), timeout=3) as r:
                if r.status == 200:
                    return True
        except Exception:  # noqa: BLE001 - henuz aciliyor
            pass
    return False


class Llm:
    """llama-server'i baslatir; ekran kartinda (Vulkan) acilmazsa bir kez CPU ile yeniden dener."""
    cpu = tight = call = False
    blind = False                # gorsel parcasiyla acilamadi: onsuz acilir

    def __init__(self, exe, model, gpu_layers=-1, call=False):
        self.call = call
        self.proc = None
        self.shared = False
        self.lock = threading.Lock()
        self.exe, self.model = exe, model
        if gpu_layers < 0 and only_cpu(exe):
            gpu_layers = 0
        self.cpu = gpu_layers == 0
        if self._attach():
            return
        try:
            self._start_gpu(exe, model, gpu_layers)
        except Exception as first:  # noqa: BLE001 - surucu/bellek sorunu: CPU yedegi
            if self.cpu:
                raise
            try:
                self._to_cpu()
            except Exception as second:  # noqa: BLE001
                raise RuntimeError('%s CPU ile de olmadi: %s' % (first, second)) from second

    def _attach(self):
        """Panelin acik tuttugu sunucu (COLIEZ_LLM_PORT) calisiyorsa ona baglanir: model yeniden yuklenmez."""
        port, _, kind = os.environ.get('COLIEZ_LLM_PORT', '').partition(':')
        if not port.isdigit():
            return False
        try:
            with LOCAL.open('http://127.0.0.1:%s/health' % port, timeout=5) as r:
                if r.status != 200:
                    return False
        except Exception:  # noqa: BLE001 - kapanmis: kendi sunucusunu acar
            if not back_soon(port):
                return False
        self.port, self.shared, self.cpu, self.tight = int(port), True, kind in ('cpu', 'telcpu'), kind in ('dar', 'pencere')
        self.call = kind.startswith('tel')
        return True

    def _shared_gone(self):
        """Ortak sunucu istek sirasinda kapandiysa bu is kendi sunucusuyla surer."""
        if not self.shared:
            return False
        try:
            LOCAL.open('http://127.0.0.1:%d/health' % self.port, timeout=5).close()
            return False
        except Exception:  # noqa: BLE001
            if back_soon(self.port):
                return True
            self.shared, self.cpu, self.call = False, only_cpu(self.exe), False
            progress(asama='model_yukleniyor')
            try:
                self._start_gpu(self.exe, self.model, 0 if self.cpu else -1)
            except Exception:  # noqa: BLE001
                self._to_cpu()
            return True

    def _start_gpu(self, exe, model, gpu_layers):
        """Once sikistirilmis kisa sureli hafiza (KV_Q8) ile; kart/surucu desteklemezse duz ayarla."""
        if self.cpu:
            return self._start(exe, model, gpu_layers)
        fit, room = vram.plan(exe) if gpu_layers < 0 else ([], None)
        self.tight = room is not None and room < ROOM_FULL
        try:
            return self._start(exe, model, gpu_layers, KV_Q8 + type(KV_Q8)(fit))
        except Exception:  # noqa: BLE001
            self.blind = True
            return self._start(exe, model, gpu_layers, *([tuple(fit)] if fit else []))      # bos birakilacak pay ikinci denemede de gecerli: kart tasarsa bilgisayar donar

    def _to_cpu(self):
        """Ekran kartindaki sunucuyu birakip CPU derlemesiyle yeniden acar."""
        self.close()
        self.cpu = True
        progress(asama='model_yukleniyor', cpu=True)
        self._start(cpu_server(self.exe), self.model, 0)

    def refit(self):
        """Is surerken kart doldu: sunucu ayni kapida, daha az katmani kartta tutarak yeniden acilir. Hafizanin boyu degismez, yazan betik kaldigi istekten surer."""
        mark = refit_mark(self.port)
        with open(mark, 'w'):
            pass
        try:
            self.close()
            fit, _ = vram.plan(self.exe)
            self._start(self.exe, self.model, -1, KV_Q8 + type(KV_Q8)(fit), self.port)
        finally:
            try:
                os.remove(mark)
            except OSError:
                pass

    def _start(self, exe, model, gpu_layers, extra=(), port=0):
        self.port = port or free_port()
        env = dict(os.environ, GGML_VK_DISABLE_HOST_VISIBLE_VIDMEM='1')
        ctx = self.context()
        cmd = [exe, '-m', model, '--port', str(self.port), '--host', '127.0.0.1', '-c', str(ctx), '--no-webui']
        # bir yer fazla: panelde is surerken sohbet sira beklemez ve okudugu rehber hafizada kalir (js/studio.js 'talk')
        cmd += ['-np', str(self.slots() + (0 if self.cpu or self.call else 1))]
        tune = list(CACHE_RAM) + (cpu_tune.threads(exe, model, physical_cores()) if self.cpu else list(GPU_ARGS))
        if gpu_layers >= 0:  # verilmezse llama.cpp ekran kartinin bos bellegine gore katmanlari kendisi sigdirir
            cmd += ['-ngl', str(gpu_layers)]
        cmd += usable(exe, tune + list(extra))
        if eyes(model) and not self.blind:   # islemcide durur: kartta yer tutmaz, yazi hizini degistirmez
            cmd += ['--mmproj', eyes(model), '--no-mmproj-offload']
        flags = getattr(subprocess, 'CREATE_NO_WINDOW', 0)
        self.proc, self._job = start(cmd, env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, creationflags=flags)
        try:
            self._wait(SERVER_WAIT_CPU_SEC if self.cpu else SERVER_WAIT_SEC)
        except BaseException:
            self.close()  # acilamadiysa sunucu arkada asili kalmasin
            raise

    def _wait(self, limit):
        # duvar saati siniri; ama nazik modda surecler oyun sirasinda dondurulursa (tek turda FROZEN_GAP_SEC'ten uzun
        # bosluk) o sure sayilmaz, yoksa oyundan donunce bosuna zaman asimi olurdu
        # mutlak ust sinir: donma sayilmasa bile toplam duvar saati WAIT_HARD_FACTOR x limit'i gecemez
        waited, last = 0.0, time.monotonic()
        hard_end = last + limit * WAIT_HARD_FACTOR
        while waited < limit and time.monotonic() < hard_end:
            if self.proc.poll() is not None:
                raise RuntimeError('Yazi modeli baslatilamadi.')
            try:
                with LOCAL.open('http://127.0.0.1:%d/health' % self.port, timeout=3) as r:
                    if r.status == 200:
                        return
            except Exception:  # noqa: BLE001 - model yuklenirken 503 / baglanti reddi
                time.sleep(0.2)
            now = time.monotonic()
            step, last = now - last, now
            waited += step if step < FROZEN_GAP_SEC else 1.0
        raise RuntimeError('Yazi modeli zamaninda acilmadi.')

    def slots(self):
        return 1 if self.cpu or self.tight or self.call else SLOTS

    def context(self):
        return CTX_CALL if self.call else CTX_CPU if self.cpu else CTX_TIGHT if self.tight else CTX

    def map(self, fn, items):
        """fn'i parcalara ayni anda uygular, sonuclar sirali doner."""
        with ThreadPoolExecutor(self.slots()) as ex:
            return list(ex.map(fn, items))

    def chat(self, prompt, temp, max_tokens, schema=None, seed=0, repeat=1.05):
        return self._ask(prompt, temp, max_tokens, schema, seed, repeat)['message']['content']

    def chat_words(self, prompt, temp, max_tokens, schema=None, seed=0, repeat=1.05):
        """(metin, {kelime: eminlik}): model kelimenin devamini yazarken ne kadar emindi (log olasilik, 0 = tam emin)."""
        c = self._ask(prompt, temp, max_tokens, schema, seed, repeat, logprobs=True)
        return c['message']['content'], word_confidence((c.get('logprobs') or {}).get('content') or [])

    def _ask(self, prompt, temp, max_tokens, schema, seed, repeat, logprobs=False):
        body = {'messages': [{'role': 'user', 'content': prompt}], 'temperature': temp, 'top_p': 0.92,
                'repeat_penalty': repeat, 'max_tokens': max_tokens, 'seed': seed,
                'chat_template_kwargs': {'enable_thinking': False}}
        if logprobs:
            body.update(logprobs=True, top_logprobs=1)
        if schema:
            try:
                body['grammar'] = compact_json.grammar(schema)
            except (KeyError, ValueError):   # kisa yazim bu semayi bilmiyor: sunucunun kendi yolu
                body['response_format'] = {'type': 'json_schema', 'json_schema': {'name': 'x', 'schema': schema}}
        data = json.dumps(body).encode('utf-8')
        attempt = 0
        while True:
            port = self.port
            req = urllib.request.Request('http://127.0.0.1:%d/v1/chat/completions' % port, data,
                                         {'Content-Type': 'application/json'})
            try:
                with LOCAL.open(req, timeout=REQ_TIMEOUT) as r:
                    return json.load(r)['choices'][0]
            except (OSError, http.client.HTTPException):   # HTTPException: sunucu cevabin ortasinda kapandi
                with self.lock:   # ayni anda yazan isler sunucuyu bir kez yeniden acar
                    if self.port != port or self._shared_gone():
                        continue
                    if self.proc is not None and self.proc.poll() is not None:
                        # sunucu yazarken oldu (ekran karti bellegi/surucu): CPU'da yeniden acip ayni istegi dene
                        if self.cpu:
                            raise
                        self._to_cpu()
                        continue
                # nazik mod surecleri uzun sure dondurduysa istek zaman asimina dusebilir: yeniden dene
                attempt += 1
                if attempt >= REQ_RETRIES:
                    raise

    def close(self):
        if self.proc is not None and self.proc.poll() is None:
            self.proc.terminate()
            try:
                self.proc.wait(10)
            except subprocess.TimeoutExpired:
                self.proc.kill()


_KNOWN = {}


def known_flags(exe):
    """Bu llama-server surumunun tanidigi ayarlar; okunamazsa None (o zaman hicbir ayar elenmez)."""
    if exe not in _KNOWN:
        try:
            r = subprocess.run([exe, '--help'], capture_output=True, timeout=20, stdin=subprocess.DEVNULL, creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))
            got = set(re.findall(r'(?<![\w-])--?[a-z][\w-]*', (r.stdout + r.stderr).decode('utf-8', 'replace')))
        except (OSError, subprocess.SubprocessError):
            got = set()
        _KNOWN[exe] = got if '--port' in got else None
    return _KNOWN[exe]


def usable(exe, args):
    """Hiz ayarlarindan bu surumun tanimadiklarini (degeriyle birlikte) atar: ileride parca yenilenip bir ayarin adi degisirse
    model yine acilir, yalnizca o ayar olmadan calisir."""
    known, out, keep = known_flags(exe), [], True
    for a in args:
        if re.match(r'--?[a-z]', a):
            keep = known is None or a in known
        if keep:
            out.append(a)
    return out


WORD = re.compile(r'[^\W\d_]{3,}')


def word_confidence(tokens):
    """Jetonlardan {kucuk harfli kelime: en dusuk olasilikli DEVAM jetonu}. Ilk jeton sayilmaz: hangi kelimenin
    secildigi serbesttir; uydurma kelime ise ortasinda belli olur."""
    raw, marks = b'', []
    for t in tokens:
        marks.append((len(raw), t.get('logprob') or 0.0))
        raw += bytes(t['bytes']) if t.get('bytes') else str(t.get('token', '')).encode('utf-8')
    text, out = raw.decode('utf-8', 'replace'), {}
    for m in WORD.finditer(text):
        a, b = len(text[:m.start()].encode('utf-8')), len(text[:m.end()].encode('utf-8'))
        low = min([p for o, p in marks if a < o < b] or [0.0])
        key = st.lower_tr(m.group())
        out[key] = min(low, out.get(key, 0.0))
    return out


def progress(**kw):
    sys.stdout.write('PROGRESS ' + json.dumps(kw, ensure_ascii=False) + '\n')   # tek parca: ayni anda yazan isler satiri bolmesin
    sys.stdout.flush()


EVENT_OBJ = re.compile(r'\{[^{}]*?"t"\s*:\s*"([^"]+)"[^{}]*?"olay"\s*:\s*"((?:[^"\\]|\\.)*)"[^{}]*?"tur"\s*:\s*"(\w+)"[^{}]*\}')


def parse_events(raw):
    """Model ciktisindan olaylar; cikti yarida kesilse bile tamamlanmis olaylar kurtarilir."""
    try:
        return json.loads(raw).get('olaylar', [])
    except ValueError:
        return [{'t': t, 'olay': o.replace('\\"', '"'), 'tur': k} for t, o, k in EVENT_OBJ.findall(raw)]
STAMP = re.compile(r'^\W*(\d+(?::\d{2}){1,2})\b')


def event_schema(part):
    """Olayin zamani yalnizca bu parcadaki gercek damgalardan biri olabilir. Serbest metinken model zaman yerine olayin
    turunu ('normal') yaziyor, o olaylar sessizce atiliyordu."""
    stamps = [m.group(1) for m in map(STAMP.match, part) if m]
    if not stamps:
        return EVENT_SCHEMA
    s = json.loads(json.dumps(EVENT_SCHEMA))
    s['properties']['olaylar']['items']['properties']['t'] = {'type': 'string', 'enum': list(dict.fromkeys(stamps))}
    return s


def extract_events(llm, lines, game, info, creator=''):
    parts = st.chunks(lines)
    name = st.creator_name(creator)
    who = (' Videoyu çeken kişi %s.' % name) if name else ''
    events, speech = [], ' '.join(lines)
    per = 8

    def one(i):
        progress(asama='olaylar', sira=i + 1, toplam=len(parts))
        p = st.fill(EVENT_PROMPT, {'WHO': who, 'GAME': st.game_line(st.game_name(game)), 'INFO': '\n' + info if info else '', 'ADDRESS': st.ADDRESS_NOTE, 'N': per, 'TEXT': '\n'.join(parts[i])})
        return parse_events(llm.chat(p, 0.2, 2600, schema=event_schema(parts[i])))
    for got in st.each(llm, one, range(len(parts))):
        for e in got:
            try:
                ev = {'t': st.parse_mmss(e['t']), 'olay': st.clean(e['olay'], creator), 'tur': e['tur']}
            except (ValueError, KeyError, TypeError, AttributeError):
                continue
            if ev['olay'] and not st.address_as_person(ev['olay'], speech):   # hitap sozunden uydurulan kisi: olay supheli
                events.append(ev)
    events.sort(key=lambda e: e['t'])
    return events


def room_now(llm):
    """(kartin toplami, model acikken dolu yer) MiB; birden cok kart ya da islemci: (None, None), yer izlenmez."""
    dev = [] if llm.cpu or llm.call else vram.devices(llm.exe)
    return (dev[0][0], vram.used_mib()) if len(dev) == 1 else (None, None)


def watch_room(llm, seen, lock):
    """Is surerken karti yoklar; baska program doldurduysa modeli kucultur ki bilgisayar agirlasmasin. seen: {'total', 'base', 'small'}"""
    tight = done = 0
    while done < MOST_REFITS:
        time.sleep(LOOK_SEC)
        tight = tight + 1 if vram.cramped(seen['total'], seen['base'], vram.used_mib()) else 0
        if tight < LOOKS:
            continue
        with lock:
            try:
                llm.refit()
            except Exception:  # noqa: BLE001 - acilamadi: panel ve betikler kendi yolundan surer
                os._exit(1)
            seen['base'], seen['small'] = vram.used_mib(), True
        tight, done = 0, done + 1


def watch_server(llm, lock):
    """Model sunucusu cokerse (surucu, bellek) bu surec de biter: panel olu kapiyi dagitmaz, sonraki iste yenisini acar."""
    while True:
        p = llm.proc
        p.wait()
        with lock:   # kuculme suruyorsa bitmesini bekler
            if llm.proc is p:
                os._exit(1)


def serve(argv):
    """llm.py --serve <llama-server> <model> [--call]: sunucuyu acar, "PORT n" (":cpu" islemcide, ":dar" kartta yer az) yazar, stdin kapanana (panel birakana) kadar acik tutar."""
    os.environ.pop('COLIEZ_LLM_PORT', None)
    llm = Llm(argv[0], argv[1], call=argv[2:3] == ['--call'])
    try:
        print('PORT %d%s' % (llm.port, (':telcpu' if llm.cpu else ':tel') if llm.call else ':cpu' if llm.cpu else (':pencere' if vram.windows_hog() else ':dar') if llm.tight else ''), flush=True)
        lock = threading.Lock()
        threading.Thread(target=watch_server, args=(llm, lock), daemon=True).start()
        total, base = room_now(llm)
        seen = {'total': total, 'base': base, 'small': False}
        if None not in (total, base):
            threading.Thread(target=watch_room, args=(llm, seen, lock), daemon=True).start()
        for line in sys.stdin:   # panel is baslatmadan once sorar (js/warm.js fresh)
            if line.strip() == 'room':
                print('ROOM ' + vram.moved(total, seen['base'], vram.used_mib(), llm.tight or seen['small']), flush=True)
    finally:
        llm.close()


if __name__ == '__main__' and sys.argv[1:2] == ['--serve']:
    serve(sys.argv[2:5])
