import json
import os
import sys
import tempfile

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'scripts'))
import cpu_tune as c  # noqa: E402

# secim: belirgin kazanc varsa cok, yoksa az cekirdek; yazma ve okuma ayri
assert c.pick([(6, True, 24.8), (6, False, 4.17), (12, True, 31.0), (12, False, 4.67)], 6) == (12, 12)
assert c.pick([(8, True, 30.0), (8, False, 6.0), (24, True, 45.0), (24, False, 3.0)], 8) == (8, 24)
assert c.pick([(6, True, 30.0), (6, False, 4.0), (12, True, 30.5), (12, False, 4.05)], 6) == (6, 6)
assert c.pick([(12, True, 30.0)], 6) is None

with tempfile.TemporaryDirectory() as d:
    old = dict(os.environ)
    try:
        os.environ['LOCALAPPDATA'] = d
        os.environ.pop('COLIEZ_POWER', None)
        os.makedirs(os.path.join(d, 'ColiezAutoCut', 'runtime'))
        exe, model = os.path.join(d, 'llama-server.exe'), os.path.join(d, 'm.gguf')
        for p in (exe, model):
            with open(p, 'w') as f:
                f.write('x')
        total, calls = 12, []
        c.os.cpu_count, real_count = (lambda: total), c.os.cpu_count
        real, c.measure = c.measure, lambda e, m, few, t: calls.append((few, t)) or (12, 6)
        try:
            assert c.threads(exe, model, 6) == ['-t', '12', '-tb', '6']
            assert c.threads(exe, model, 6) == ['-t', '12', '-tb', '6'] and calls == [(6, 12)]     # bir kez olculur
            with open(model, 'w') as f:
                f.write('yeni surum')
            c.threads(exe, model, 6)
            assert len(calls) == 2                                                             # parca degisince yeniden
            os.environ['COLIEZ_POWER'] = 'nazik'
            assert c.threads(exe, model, 6) == ['-t', '6', '-tb', '6'] and len(calls) == 2
            os.environ.pop('COLIEZ_POWER')
            path = os.path.join(d, 'ColiezAutoCut', 'runtime', c.FILE)
            with open(path) as f:
                k = list(json.load(f))[0]
            with open(path, 'w') as f:
                json.dump({k: [9999, 'x']}, f)
            assert c.threads(exe, model, 6)[1] == '12' and len(calls) == 3                      # bozuk kayit
            c.measure = lambda *a: (_ for _ in ()).throw(OSError('olmadi'))
            os.remove(path)
            assert c.threads(exe, model, 6) == []                                              # olculemedi: llama.cpp secer
            c.measure = real
            assert c.threads(exe, model, 6) == []                                              # olcum araci yok
            say = []
            c.measure = lambda *a: say.append(1) or (_ for _ in ()).throw(c.subprocess.TimeoutExpired('x', 90))
            os.remove(path)
            assert c.threads(exe, model, 6) == [] and c.threads(exe, model, 6) == [] and len(say) == 1   # yavas islemcide bir kez beklenir
            iki = os.path.join(d, 'iki.gguf')
            with open(iki, 'w') as f:
                f.write('y')
            c.measure = lambda *a: say.append(1) or (12, 6)
            for m in (iki, model, iki):
                c.threads(exe, m, 6)
            assert len(say) == 2                                                               # iki model birbirinin kaydini silmez
            assert c.threads(exe, model, 12) == []
        finally:
            c.measure, c.os.cpu_count = real, real_count
    finally:
        os.environ.clear()
        os.environ.update(old)
print('ok')
