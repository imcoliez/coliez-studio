"""Metin yardimcilari (saf, modelsiz): zaman damgasi, dokum parcalama, istem doldurma, kanal adindan isim."""
import re

WINDOW_SEC = 15.0
CHUNK_CHARS = 4500   # kucuk parca: model videonun sonunu da atlamadan olay cikarir
NAME_MAX = 24
# emoji/simge, tirnak, parantez/koseli/suslu ayraclar: selam cumlesi aynen gececegi icin denetimi bozmasinlar
NAME_DROP_RE = re.compile('[\U0001F000-\U0001FAFF\u2600-\u27BF\u2B00-\u2BFF\uFE0F\u200D\u20E3'
                          '"“”„«»‘’`´()\\[\\]{}<>]')
NAME_SEP_RE = re.compile(r'\s*[|•·/!?]\s*')     # 'Coliez | Oyun Kanali', 'Ben Coliez! resmi' -> 'Coliez'
BEN_RE = re.compile(r'^(?:ben\s+)+(?=[^\W\d_])', re.I)  # 'Ben Coliez' -> 'Coliez'; 'Ben 10' oldugu gibi


def lower_tr(s):
    return str(s or '').replace('İ', 'i').replace('I', 'ı').lower()


def creator_name(raw):
    """Kanal adindan anlatimda gececek isim: 'Ben Coliez!' -> 'Coliez'. Bos ya da yoksa ''.
    Emoji, tirnak ve ayraclar atilir; en fazla NAME_MAX harf (kelime sinirinda). @kulp ya da link isim sayilmaz."""
    s = NAME_DROP_RE.sub(' ', str(raw or ''))
    s = re.sub(r'\s+', ' ', s).strip()
    if not s or s.startswith('@') or re.search(r'https?:|www\.', s, re.I):
        return ''
    s = next((p for p in NAME_SEP_RE.split(s) if p.strip(" !.,'-")), '')
    s = BEN_RE.sub('', s.strip(" !.,'-")).strip(" !.,'-")
    if s.lower() == 'ben':  # yalnizca 'Ben!': isim yok
        return ''
    if len(s) > NAME_MAX:
        cut = s[:NAME_MAX + 1].rsplit(' ', 1)[0] if ' ' in s[:NAME_MAX + 1] else s[:NAME_MAX]
        s = cut[:NAME_MAX].strip(" !.,'-")
    return s
PLACEHOLDER_RE = re.compile(r'\{([A-Z][A-Z0-9_]*)\}')


def fill(template, values):
    """Istem sablonunu TEK GECISTE doldurur: degerin icindeki '{GAME}' gibi yazilar yeniden degistirilmez.
    values'ta olmayan yer tutucular oldugu gibi kalir."""
    return PLACEHOLDER_RE.sub(lambda m: str(values[m.group(1)]) if m.group(1) in values else m.group(0), template)


def mmss(t):
    t = int(t)
    return '%d:%02d:%02d' % (t // 3600, t // 60 % 60, t % 60) if t >= 3600 else '%d:%02d' % (t // 60, t % 60)


def parse_mmss(s):
    p = [int(x) for x in s.strip().split(':')]
    v = 0
    for x in p:
        v = v * 60 + x
    return v


def timeline(segs, window=WINDOW_SEC):
    """Kelime zamanli transkripti '[m:ss] metin' satirlarina indirger (model icin kisa ve zamanli)."""
    out, cur, start = [], [], None
    for s in segs:
        t = (s.get('t') or s.get('text') or '').strip()
        if not t:
            continue
        if start is None:
            start = s['s']
        if s['s'] - start >= window and cur:
            out.append((start, ' '.join(cur)))
            cur, start = [], s['s']
        cur.append(t)
    if cur:
        out.append((start, ' '.join(cur)))
    return ['[%s] %s' % (mmss(a), b) for a, b in out]


def each(llm, fn, items):
    """Birbirinden bagimsiz model isleri: sunucu ayni anda birkac cevap yazabiliyorsa birlikte, yoksa sirayla."""
    run = getattr(llm, 'map', None)
    return run(fn, items) if run else [fn(x) for x in items]


SERIAL_DRAFTS = 2      # sirayla yazilirken her taslak dakikaya yakin surer (olcum: RX 7600, 3 GB bos)


def best_draft(llm, draft, n, points, enough):
    """n taslagin en iyisi. Sunucu ayni anda tek cevap yazabiliyorsa (kart dar ya da islemci) taslaklar sirayla yazilir ve
    puani 'enough'a ulasan ilk taslak alinir, en cok SERIAL_DRAFTS taslak yazilir: kusursuz taslaktan sonra dakikalarca yenisi yazdirilmaz."""
    slots = getattr(llm, 'slots', None)
    if not slots or slots() > 1:
        return max(each(llm, draft, range(n)), key=points)
    done = []
    for i in range(min(n, SERIAL_DRAFTS)):
        done.append(draft(i))
        if points(done[-1]) >= enough:
            break
    return max(done, key=points)


def chunks(lines, limit=CHUNK_CHARS):
    """Satirlari model baglamina sigacak parcalara boler (satir bolunmez)."""
    out, cur, n = [], [], 0
    for ln in lines:
        if cur and n + len(ln) > limit:
            out.append(cur)
            cur, n = [], 0
        cur.append(ln)
        n += len(ln) + 1
    if cur:
        out.append(cur)
    return out


def clean(text, creator=''):
    text = re.sub(r'<think>.*?</think>', '', text, flags=re.S)
    text = re.sub(r'\s+', ' ', text.replace('*', '')).strip()
    name = creator_name(creator)
    lead = ('Ben %s!?|' % re.escape(name)) if name else ''
    text = re.sub(r'^(%sMerhaba!?)\s+(?=\S)' % lead, '', text.strip('"“” '))
    return text
KIND_WEIGHT = {'komik': 3, 'dramatik': 3, 'aksiyon': 2, 'normal': 1}


def key_events(events, n=10):
    """Girise girecek olaylar: videonun tamamina yayilmis, komik/dramatik agirlikli, zaman sirali."""
    if len(events) <= n:
        return list(events)
    end = max(e['t'] for e in events) + 1
    bins = [[] for _ in range(n)]
    for e in events:
        bins[min(n - 1, int(e['t'] * n / end))].append(e)
    picked = [max(b, key=lambda e: KIND_WEIGHT.get(e['tur'], 1)) for b in bins if b]
    rest = sorted((e for e in events if e not in picked), key=lambda e: -KIND_WEIGHT.get(e['tur'], 1))
    picked += rest[:n - len(picked)]
    return sorted(picked, key=lambda e: e['t'])


def lev(a, b):
    d = list(range(len(b) + 1))
    for i in range(1, len(a) + 1):
        prev, d[0] = d[0], i
        for j in range(1, len(b) + 1):
            cur = min(d[j] + 1, d[j - 1] + 1, prev + (a[i - 1] != b[j - 1]))
            prev, d[j] = d[j], cur
    return d[len(b)]


# ---------- yazim: modelin sik yaptigi, kurali kesin hatalar ----------
# Sondaki sert unsuz unluyle baslayan ekten once yumusar: 'araçı' -> 'aracı', 'kitapı' -> 'kitabı', 'bıçakı' -> 'bıçağı'.
# Yalnizca bu adlar: 'saçı', 'maçı', 'topu' gibi yumusamayanlara dokunulmaz
SOFT_STEMS = {'ç': ('araç', 'ağaç', 'ilaç', 'amaç', 'kılıç', 'sonuç', 'kazanç', 'ihtiyaç', 'çekiç', 'borç'),
              'p': ('kitap', 'dolap', 'cevap', 'mektup', 'kasap', 'çorap', 'şarap', 'hesap'),
              'k': ('bıçak', 'sokak', 'çocuk', 'uçak', 'köpek', 'tabak', 'yatak', 'tüfek', 'bebek', 'toprak', 'bacak', 'parmak')}
SOFT_TO = {'ç': 'c', 'p': 'b', 'k': 'ğ'}
SOFT_TAIL = r'(?:(?:[ıiuü](?:m[ıiuü]z|n[ıiuü]z)?|[ıiuü][mn])(?:n?[ıiuü]n?|n?[ae]|n?[dt][ae]n?|yl[ae])?|[ae]|[ıiuü]n)'
UP = str.maketrans('iı', 'İI')
SOFT_RE = re.compile(r'(?<![^\W_])(%s)(%s)(?![^\W_])' % ('|'.join(w for ws in SOFT_STEMS.values() for w in ws), SOFT_TAIL))
LOST_SYLLABLE = re.compile(r'(?<![^\W_])mücade(?=(?:si|m|miz|ye|de|den|yi|nin)?(?:n[ied]\w*)?(?![^\W_]))')    # 'mücadesi' -> 'mücadelesi'
WORD_RE = re.compile(r'[^\W\d_]+')


def spelling(text):
    """Kesin kurali olan yazim hatalarini duzeltir; buyuk / kucuk harf bicimi korunur."""
    def one(m):
        w = m.group(0)
        low = lower_tr(w)
        new = LOST_SYLLABLE.sub('mücadele', SOFT_RE.sub(lambda x: x.group(1)[:-1] + SOFT_TO[x.group(1)[-1]] + x.group(2), low))
        if new == low:
            return w
        if len(w) > 1 and w[1:] != lower_tr(w[1:]):
            return new.translate(UP).upper()
        return (new[0].translate(UP).upper() if w[0] != low[0] else new[0]) + new[1:]
    return WORD_RE.sub(one, text)


# ---------- gunluk agiz ----------
# Ayni sozun yazi dili ve gunluk hali: 'geliyorsun' / 'geliyosun' / 'geliyon', 'yapacağım' / 'yapıcam', 'bir' / 'bi'
STREET = [(re.compile(a), b) for a, b in (
    (r'y([oö])r', r'y\1'), (r'yoru', 'yo'), (r'you(?=[mz])', 'yo'), (r'yosun(?!uz)', 'yon'), (r'acağ?[ıi]?(?=[mz])', 'ıca'), (r'eceğ?[ıi]?(?=[mz])', 'ice'), (r'yeyi(?=[mn])', 'yi'),
    (r'([uo])radan', r'\1rdan'), (r'([uo])rada', r'\1rda'), (r'neo(?=lu|ld)', 'no'), (r'neya(?=p)', 'na'), (r'oğlu(?=m)', 'olu'), (r'değilmi', 'dimi'))]


def street(text):
    """Karsilastirma bicimi: yalnizca agiz farki olan iki yazi ayni cikar (hata degildir, duzeltilmez)."""
    ws = ['bi' if w == 'bir' else w for w in re.findall(r'[^\W_]+', re.sub(r"['’]", '', lower_tr(text)))]
    s = ''.join(ws)
    for rx, to in STREET:
        s = rx.sub(to, s)
    return s


# ---------- oyun adi bilinmeyebilir ----------
NO_GAME = {'oyun', 'game', 'bilinmiyor', 'unknown'}   # eski paneller ad bulamayinca 'oyun' yolluyordu
NO_GAME_LINE = 'Oyunun adı bilinmiyor: tahmin etme, hiçbir oyun adı yazma.'


def game_name(raw):
    """Oyunun adi; kesin bilinmiyorsa bos."""
    s = ' '.join(str(raw or '').split())
    return '' if lower_tr(s) in NO_GAME else s


def game_line(game):
    """Istemdeki oyun satiri."""
    return 'Oyun: %s.' % game if game else NO_GAME_LINE


# ---------- hitap sozleri ----------
ADDRESS_NOTE = '"Kral", "baba", "dayı", "kardeşim", "abi", "hocam", "lan" gibi sözler hitaptır, kişi değildir; şarkı sözü, ses taklidi ve şaka da olay değildir.'
ADDRESS = ('kral', 'baba', 'dayı', 'kardeş', 'abi', 'kanka', 'hoca', 'usta', 'reis', 'aga', 'moruk', 'birader')
ADDRESS_BARE = {'lan', 'ulan', 'oğlum', 'bro', 'babuş'}
CALL_RE = re.compile(r'(?:%s)(?:[ıiuü]?m|c[ıiuü](?:ğ[ıiuü])?m|l[ae]r)?$' % '|'.join(ADDRESS))
NOUN_RE = re.compile(r'(%s)(?:l[ae]r)?(?:[ıiuü]?[mn][ıiuü]z|[ıiuü]?m|s?[ıiuü])?(?:n?[ıiuü]n|[ny]?[ıiuü]|[ny]?[ae]|n?[dt][ae]n?|y?l[ae])?$' % '|'.join(ADDRESS))


def letters(text):
    """Kucuk harfli kelimeler; kesme isareti kelimeyi bolmez ("Kral'dan" -> 'kraldan')."""
    return re.findall(r'[^\W\d_]+', re.sub(r"['’]", '', lower_tr(text)))


def address_as_person(text, speech):
    """Metin bir hitap sozunu kisi sanmis mi ("Kral'dan mesaj aldik")? Konusmada soz hep yalin hitap olarak geciyorsa evet;
    'krala', 'kralın' gibi cekimli gecen soz gercekten bir kisidir."""
    said = None
    for w in letters(text):
        m = NOUN_RE.match(w)
        if w in ADDRESS_BARE:
            return True
        if not m:
            continue
        if said is None:
            said = {x.group(1) for x in (NOUN_RE.match(v) for v in letters(speech) if not CALL_RE.match(v)) if x}
        if m.group(1) not in said:
            return True
    return False
