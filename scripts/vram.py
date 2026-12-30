"""Ekran kartinda gercekten bos olan bellek.

Vulkan surucusu (ozellikle AMD) bos bellegi soylerken oteki programlari (Premiere, tarayici) saymaz: model olmayan yere
yuklenir, Windows bellegi surekli tasir ve yazma 3-7 kat yavaslar. Burada kullanilan miktar Windows sayaclarindan okunur;
llama-server'a sigmayan katmanlari islemciye birakacak pay (--fit-target) hesaplanir.
Olculemezse [] doner: llama-server kendi varsayilan ayariyla acilir.
"""
import ctypes
import os
import re
import subprocess
import sys

MARGIN = 720         # MiB; olcum (RX 7600, 8 GB): bu kadar yer bos kalmazsa Windows bellegi tasimaya basliyor
GROWTH = 300         # MiB; model acildiktan sonra Premiere biraz daha buyur (olcum: 70-110, fragmanli tam iste 290): o yer bastan ayrilir ki MARGIN hep bos kalsin
COUNTER = r'\GPU Adapter Memory(*)\Dedicated Usage'
PROCESS = r'\GPU Process Memory(pid_%d_*)\Dedicated Usage'
TIGHTER = 200        # MiB; otekiler bu kadar buyudu ve pay FEWEST'in altina indiyse model kuculerek yeniden acilir (olcum: Premiere fragmandan sonra 390 buyudu)
FEWEST = 700         # MiB
CRAMPED = 500        # MiB; is SURERKEN bos yer bunun altina inip orada kalirsa model beklemeden kuculur (olcum: 670-700'e inmek zararsiz, ona dokunulmaz)
GREW = 400           # MiB; bundan az degisen yer icin model yeniden acilmaz (acilis ~8 sn)
WINDOWS_HOG = 1800   # MiB; Windows'un pencere yoneticisi (dwm.exe) normalde 100-900 tutar, gunlerce acik kalan bilgisayarda sizip 3 GB'i gecebiliyor
PDH_FMT_LARGE = 0x00000400
PDH_MORE_DATA = 0x800007D2
DEVICE = re.compile(r'^\s*\w+\d+:.*\((\d+) MiB, (\d+) MiB free\)', re.M)


class _Value(ctypes.Structure):
    _fields_ = [('status', ctypes.c_uint32), ('large', ctypes.c_longlong)]


class _Item(ctypes.Structure):
    _fields_ = [('name', ctypes.c_wchar_p), ('value', _Value)]


def windows_hog():
    """Pencere yoneticisi ekran karti bellegini sisirmis mi? Yalnizca bilgisayar yeniden baslayinca geri verir."""
    if sys.platform != 'win32':
        return False
    try:
        r = subprocess.run(['tasklist', '/FI', 'IMAGENAME eq dwm.exe', '/FO', 'CSV', '/NH'], capture_output=True, timeout=15, creationflags=0x08000000)
        pids = [int(x) for x in re.findall(r'"dwm\.exe","(\d+)"', r.stdout.decode('latin-1'), re.I)]
    except (OSError, subprocess.SubprocessError):
        return False
    return any((used_mib(PROCESS % p) or 0) > WINDOWS_HOG for p in pids)


def used_mib(counter_path=COUNTER):
    """En dolu ekran kartinda butun programlarin kullandigi bellek (MiB); olculemezse None. Sayac adi Ingilizce verilir: her Windows dilinde calisir."""
    if sys.platform != 'win32':
        return None
    try:
        pdh = ctypes.WinDLL('pdh')
        query, counter = ctypes.c_void_p(), ctypes.c_void_p()
        if pdh.PdhOpenQueryW(None, None, ctypes.byref(query)):
            return None
        try:
            if pdh.PdhAddEnglishCounterW(query, counter_path, None, ctypes.byref(counter)) or pdh.PdhCollectQueryData(query):
                return None
            size, count = ctypes.c_uint32(0), ctypes.c_uint32(0)
            args = (counter, PDH_FMT_LARGE, ctypes.byref(size), ctypes.byref(count))
            if pdh.PdhGetFormattedCounterArrayW(*args, None) & 0xFFFFFFFF != PDH_MORE_DATA:
                return None
            buf = ctypes.create_string_buffer(size.value)
            if pdh.PdhGetFormattedCounterArrayW(*args, buf):
                return None
            items = ctypes.cast(buf, ctypes.POINTER(_Item))
            vals = [items[i].value.large for i in range(count.value) if items[i].value.status in (0, 1)]
            return max(vals) // (1024 * 1024) if vals else None
        finally:
            pdh.PdhCloseQuery(query)
    except (OSError, AttributeError):
        return None


def devices(exe):
    """[(toplam, surucunun bos dedigi)] MiB"""
    try:
        r = subprocess.run([exe, '--list-devices'], capture_output=True, timeout=20, creationflags=0x08000000 if sys.platform == 'win32' else 0)
    except (OSError, subprocess.SubprocessError):
        return []
    return [(int(a), int(b)) for a, b in DEVICE.findall(r.stdout.decode('utf-8', 'replace'))]


def target(total, free, used):
    """llama-server'in, surucunun bos dedigi yerden kullanmadan birakacagi miktar."""
    real = max(0, total - MARGIN - GROWTH - used)
    return max(MARGIN, free - real)


def moved(total, before, now, tight):
    """Model acildigindan beri oteki programlarin yeri degisti mi? 'more': kart bosaldi, model daha cok sigar;
    'full': kart doldu, model yer birakmali (yoksa Windows bellegi tasir, bilgisayar agirlasir); 'same': degismedi."""
    if None in (total, before, now):
        return 'same'
    if tight and before - now >= GREW and total - now >= MARGIN + GREW:
        return 'more'
    return 'full' if now - before >= TIGHTER and total - now < FEWEST else 'same'


def cramped(total, before, now):
    """Is surerken baska program (oyun, tarayici) karti doldurdu mu? Kart zaten doluysa (model acildigindan beri buyuyen yok) kuculmek ise yaramaz."""
    return None not in (total, before, now) and now - before >= TIGHTER and total - now < CRAMPED


def plan(exe):
    """(--fit-target ayari, modele kalan MiB ya da None). Birden cok kart varsa hangisinin sayaci oldugu bilinemez: varsayilan ayar kalir."""
    known = os.environ.get('COLIEZ_LLM_USED', '')      # sesli arama: oteki modellere ayrilan yerle birlikte dolu sayilan miktar (js/botcall.js)
    dev, used = devices(exe), int(known) if known.isdigit() else used_mib()
    if known[:1] == '+' and known[1:].isdigit() and used is not None:      # birazdan acilacak modelin yeri
        used += int(known[1:])
    if len(dev) != 1 or used is None:
        return [], None
    keep = target(dev[0][0], dev[0][1], used)
    return ['--fit-target', str(keep)], max(0, dev[0][1] - keep)
