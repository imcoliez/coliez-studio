"""python -I tests/test_vram.py"""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'scripts'))
import vram  # noqa: E402

# surucu oteki programlari saymiyor (AMD): Premiere 3600 MiB kullanirken modele 8176-720-200-3600 = 3656 kalir
assert vram.target(8176, 7365, 3600) == 7365 - 3556
# kart neredeyse bos: 12 GB kartta model yine tamamen sigar
assert 11500 - vram.target(12288, 11500, 1500) == 12288 - 720 - 300 - 1500
# surucu gercek bos yeri soyluyor: iki kez dusulmez
assert vram.target(8176, 4576, 3600) == 1020
# kart dolu: hic yer kalmaz, negatif olmaz
assert vram.target(4096, 3900, 5000) == 3900

out = 'Available devices:\n  Vulkan0: AMD Radeon RX 7600 (8176 MiB, 7365 MiB free)\n  CUDA1: NVIDIA (x) (8188 MiB, 7100 MiB free)\n'
assert vram.DEVICE.findall(out) == [('8176', '7365'), ('8188', '7100')]

vram.used_mib = lambda: 3600
for dev, want in (([(8176, 7365)], (['--fit-target', '3809'], 3556)), ([(8176, 7365), (4096, 4000)], ([], None)), ([], ([], None))):
    vram.devices = lambda exe, d=dev: d
    assert vram.plan('x') == want
vram.used_mib = lambda: None
vram.devices = lambda exe: [(8176, 7365)]
assert vram.plan('x') == ([], None)
# Premiere fragmandan sonra 390 buyudu, 533 bos kaldi: model yer birakir; kucuk oynama ve bol yer modeli yeniden acmaz
assert vram.moved(8176, 7253, 7643, True) == 'full'
# 30.12.2026 olcumu: 'Hepsini yap'ta fragmandan sonra kart 7241'den 7542'ye cikti, 634 MiB kaldi. Ayrilan pay bunu karsilamali, daralinca model kuculmeli
assert vram.moved(8176, 7241, 7542, True) == 'full' and 8176 - (8176 - vram.MARGIN - vram.GROWTH) - (7542 - 7241) >= 718
assert vram.moved(8176, 7300, 7420, True) == 'same'
assert vram.moved(12288, 7000, 7900, False) == 'same'
assert vram.moved(8176, 7300, 6200, True) == 'more'
# is surerken: 670-700'e inmek (30.12.2026 olcumu) modeli yeniden acmaz, gercekten dolunca acar; kimse buyumediyse kuculmek bosuna
assert not vram.cramped(8176, 7156, 7506) and vram.cramped(8176, 7156, 7800)
assert not vram.cramped(8176, 7700, 7800) and not vram.cramped(None, None, 7800) and not vram.cramped(8176, 7156, None)
print('test_vram: OK')
