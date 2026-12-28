"""Sesli arama icin ses parcasinin kucuk kopyasi: yaklasik 0,8 GB daha az ekran karti bellegi (voxcpm2-ses.gguf -> voxcpm2-ses-q8.gguf).

Yazi modeliyle ayni anda 8 GB karta sigsin diye bir kez, bu bilgisayarda uretilir; indirme yoktur. 'Metni sese cevir' asil dosyayi kullanir.
Kullanim: voice_small.py <asil.gguf> <kucuk.gguf>
"""
import os
import struct
import sys

import numpy as np

F16, Q8, BF16, ROW, BLOCK_BYTES = 1, 8, 30, 32, 34
SIZES = {0: 1, 1: 1, 2: 2, 3: 2, 4: 4, 5: 4, 6: 4, 7: 1, 10: 8, 11: 8, 12: 8}
TEXT, LIST = 8, 9
CHUNK = 1 << 16              # bir seferde cevrilen satir parcasi (32'lik)


def _u(f, kind):
    return struct.unpack('<' + kind, f.read(struct.calcsize('<' + kind)))[0]


def _skip(f, t):
    if t == TEXT:
        f.seek(_u(f, 'Q'), 1)
    elif t == LIST:
        et, n = _u(f, 'I'), _u(f, 'Q')
        if et in SIZES:
            f.seek(SIZES[et] * n, 1)
        else:
            for _ in range(n):
                _skip(f, et)
    else:
        f.seek(SIZES[t], 1)


def quantize(x):
    """float32 [n, 32] -> q8_0 bloklari (float16 olcek + 32 int8)"""
    big = np.abs(x).max(axis=1)
    scale = big / 127.0
    inv = np.divide(1.0, scale, out=np.zeros_like(scale), where=scale > 0)
    out = np.zeros(len(x), np.dtype([('d', '<f2'), ('q', 'i1', (ROW,))]))
    out['d'], out['q'] = scale, np.rint(x * inv[:, None]).astype(np.int8)
    return out.tobytes()


def shrink(src, dst):
    with open(src, 'rb') as f:
        if f.read(4) != b'GGUF':
            raise ValueError('gguf degil')
        _u(f, 'I')
        nt, nk, align = _u(f, 'Q'), _u(f, 'Q'), 32
        for _ in range(nk):
            key = f.read(_u(f, 'Q'))
            t = _u(f, 'I')
            if key == b'general.alignment':
                align = _u(f, 'I')
            else:
                _skip(f, t)
        head = f.tell()
        rows = []
        for _ in range(nt):
            name = f.read(_u(f, 'Q'))
            dims = [_u(f, 'Q') for _ in range(_u(f, 'I'))]
            rows.append((name, dims, _u(f, 'I'), _u(f, 'Q')))
        base = -(-f.tell() // align) * align
        total = os.path.getsize(src) - base
        starts = sorted(r[3] for r in rows) + [total]
        plan, at = [], 0
        for name, dims, kind, off in rows:
            n = int(np.prod(dims))
            small = kind == BF16 and len(dims) == 2 and dims[0] % ROW == 0
            size = n // ROW * BLOCK_BYTES if small else (n * 2 if kind in (F16, BF16) else starts[starts.index(off) + 1] - off)
            plan.append((name, dims, Q8 if small else kind, off, at, size, n, small))
            at = -(-(at + size) // align) * align
        tmp = dst + '.part'
        with open(tmp, 'wb') as o:
            f.seek(0)
            o.write(f.read(head))
            for name, dims, kind, _, new, _, _, _ in plan:
                o.write(struct.pack('<Q', len(name)) + name + struct.pack('<I%dQIQ' % len(dims), len(dims), *dims, kind, new))
            start = -(-o.tell() // align) * align
            for _, _, _, off, new, size, n, small in plan:
                o.write(b'\0' * (start + new - o.tell()))
                f.seek(base + off)
                if not small:
                    o.write(f.read(size))
                    continue
                left = n // ROW
                while left:
                    k = min(CHUNK, left)
                    raw = np.frombuffer(f.read(k * ROW * 2), '<u2').astype(np.uint32) << 16
                    o.write(quantize(raw.view(np.float32).reshape(k, ROW)))
                    left -= k
        os.replace(tmp, dst)


if __name__ == '__main__':
    shrink(sys.argv[1], sys.argv[2])
