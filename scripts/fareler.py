"""Fare kalabaligi: edit surerken Premiere'in ustunde gezip tiklar gibi yapan renkli fareler. Yalnizca goruntudur, hicbir seye basmaz.

Saydam, tiklamayi gecirgen ve odak almayan bir pencereye cizer. Yalnizca one gelen pencere Premiere ise gorunur (oyuna ya da baska
programa gecilince kaybolur). Kullanici gercek faresini oynatinca soluklasir. stdin kapaninca (panel kapandi / is bitti) biter.
Girdi: tek satir JSON {"etiketler": [...], "sayi": 50, "sure": 0}. Yalnizca Python'un kendi kitapligi kullanilir.
"""
import ctypes as c
import json
import math
import os
import random
import sys
import threading
import time
from ctypes import wintypes as w

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import job_object  # noqa: E402

COLORS = [0xFF4D8D, 0xA259FF, 0xFFC700, 0x18A0FB, 0xFF7262, 0x0ACF83, 0xF24E1E, 0x00C2FF, 0xFF8A00, 0x7B61FF]
FPS, IDLE_WAIT = 30, 0.4
DIM, DIM_FOR = 0.3, 1.5          # gercek fare oynarken saydamlik ve ne kadar surdugu (sn)
MIN_W, MIN_H = 500, 350          # bundan kucuk pencere (soru kutusu) alan sayilmaz
OWN = ('adobe premiere pro', 'cephtmlengine')


class Mouse:
    """Bir hedefe suzulur, tiklar, biraz bekler, yeni hedef secer. Konumlar 0..1."""

    def __init__(self, rnd, i):
        self.rnd, self.color = rnd, COLORS[i % len(COLORS)]
        self.x, self.y = rnd.random(), rnd.random()
        self.hot = (self.x, self.y)
        self.aim(rnd.random() * 1.2)

    def aim(self, wait):
        r = self.rnd
        self.x0, self.y0 = self.x, self.y
        if r.random() < 0.35:    # yakinda kucuk bir is
            nx, ny = self.x + r.uniform(-.12, .12), self.y + r.uniform(-.12, .12)
        else:
            nx, ny = r.random(), r.random()
        self.x1, self.y1 = min(.97, max(.01, nx)), min(.96, max(.02, ny))
        self.bend = r.uniform(-.12, .12)
        self.t, self.wait = 0.0, wait
        self.dur = .35 + math.hypot(self.x1 - self.x0, self.y1 - self.y0) * r.uniform(.7, 1.3)
        self.rest, self.clicks = r.uniform(.25, 1.1), r.choice((1, 1, 1, 2))

    def step(self, dt):
        self.t += dt
        k = min(1.0, max(0.0, (self.t - self.wait) / self.dur))
        e = k * k * (3 - 2 * k)
        arc = math.sin(math.pi * e) * self.bend
        self.x = min(.99, max(0.0, self.x0 + (self.x1 - self.x0) * e - (self.y1 - self.y0) * arc))
        self.y = min(.98, max(0.0, self.y0 + (self.y1 - self.y0) * e + (self.x1 - self.x0) * arc))
        self.after = self.t - self.wait - self.dur      # varistan beri (sn)
        self.trail = 1.0 if self.after < 0 else max(0.0, 1 - self.after / .35)
        if k <= 0:
            self.trail = 0.0
        if self.after > self.rest:
            self.aim(0.0)
            self.after = -1.0
            self.trail = 0.0

    def ring(self):
        """Tiklama halkasi 0..1; yoksa None."""
        for n in range(self.clicks):
            a = (self.after - n * .22) / .3
            if 0 <= a < 1:
                return a
        return None


# ---------- Windows ----------
class BLEND(c.Structure):
    _fields_ = [('op', c.c_byte), ('flags', c.c_byte), ('alpha', c.c_ubyte), ('fmt', c.c_byte)]


class BMI(c.Structure):
    _fields_ = [('size', w.DWORD), ('w', w.LONG), ('h', w.LONG), ('planes', w.WORD), ('bits', w.WORD), ('comp', w.DWORD), ('img', w.DWORD),
                ('xp', w.LONG), ('yp', w.LONG), ('used', w.DWORD), ('imp', w.DWORD), ('colors', w.DWORD * 3)]


class RECTF(c.Structure):
    _fields_ = [('x', c.c_float), ('y', c.c_float), ('w', c.c_float), ('h', c.c_float)]


class POINTF(c.Structure):
    _fields_ = [('x', c.c_float), ('y', c.c_float)]


def api():
    """DLL'ler: tutamaclar 64 bit, bu yuzden kullanilan her islevin turleri bildirilir."""
    u, g, k = c.WinDLL('user32'), c.WinDLL('gdi32'), c.WinDLL('kernel32')
    m, d, p = c.WinDLL('msimg32'), c.WinDLL('dwmapi'), c.WinDLL('gdiplus')
    V, I = c.c_void_p, c.c_int
    for lib, name, res, args in (
            (u, 'GetForegroundWindow', V, []), (u, 'GetAncestor', V, [V, w.UINT]), (u, 'IsIconic', w.BOOL, [V]), (u, 'GetDC', V, [V]),
            (u, 'GetWindowThreadProcessId', w.DWORD, [V, c.POINTER(w.DWORD)]), (u, 'DestroyWindow', w.BOOL, [V]), (u, 'GetDpiForWindow', w.UINT, [V]),
            (u, 'CreateWindowExW', V, [w.DWORD, w.LPCWSTR, w.LPCWSTR, w.DWORD, I, I, I, I, V, V, V, V]),
            (u, 'SetWindowPos', w.BOOL, [V, V, I, I, I, I, w.UINT]), (u, 'ShowWindow', w.BOOL, [V, I]),
            (u, 'UpdateLayeredWindow', w.BOOL, [V, V, V, V, V, V, w.DWORD, V, w.DWORD]), (u, 'GetCursorPos', w.BOOL, [V]),
            (u, 'PeekMessageW', w.BOOL, [V, V, w.UINT, w.UINT, w.UINT]), (u, 'DispatchMessageW', V, [V]),
            (g, 'CreateCompatibleDC', V, [V]), (g, 'CreateDIBSection', V, [V, V, w.UINT, V, V, w.DWORD]), (g, 'SelectObject', V, [V, V]),
            (g, 'DeleteObject', w.BOOL, [V]), (g, 'DeleteDC', w.BOOL, [V]),
            (m, 'AlphaBlend', w.BOOL, [V, I, I, I, I, V, I, I, I, I, BLEND]), (d, 'DwmGetWindowAttribute', c.c_long, [V, w.DWORD, V, w.DWORD]),
            (k, 'OpenProcess', V, [w.DWORD, w.BOOL, w.DWORD]), (k, 'CloseHandle', w.BOOL, [V]), (k, 'GetCurrentProcess', V, []),
            (k, 'SetPriorityClass', w.BOOL, [V, w.DWORD]), (k, 'QueryFullProcessImageNameW', w.BOOL, [V, w.DWORD, w.LPWSTR, c.POINTER(w.DWORD)])):
        f = getattr(lib, name)
        f.restype, f.argtypes = res, args
    return u, g, k, m, d, p


class Canvas:
    """Saydam bellek resmi: GDI (hizli kopya) ve GDI+ (yumusak cizgi, yazi) ayni piksellere cizer."""

    def __init__(self, sys_, width, height):
        self.u, self.g, self.p = sys_[0], sys_[1], sys_[5]
        self.w, self.h = width, height
        self.dc = self.g.CreateCompatibleDC(None)
        info, self.bits = BMI(40, width, -height, 1, 32, 0), c.c_void_p()
        self.bmp = self.g.CreateDIBSection(self.dc, c.byref(info), 0, c.byref(self.bits), None, 0)
        if not self.bmp or not self.bits:
            raise OSError('cizim bellegi acilamadi')
        self.old = self.g.SelectObject(self.dc, self.bmp)
        self.img, self.gr = c.c_void_p(), c.c_void_p()
        self.p.GdipCreateBitmapFromScan0(width, height, width * 4, 0xE200B, self.bits, c.byref(self.img))
        self.p.GdipGetImageGraphicsContext(self.img, c.byref(self.gr))
        self.p.GdipSetSmoothingMode(self.gr, 4)
        self.p.GdipSetTextRenderingHint(self.gr, 4)

    def clear(self):
        c.memset(self.bits, 0, self.w * self.h * 4)

    def brush(self, argb):
        b = c.c_void_p()
        self.p.GdipCreateSolidFill(c.c_uint32(argb), c.byref(b))
        return b

    def pen(self, argb, width):
        q = c.c_void_p()
        self.p.GdipCreatePen1(c.c_uint32(argb), c.c_float(width), 2, c.byref(q))
        return q

    def line(self, argb, width, x0, y0, x1, y1):
        q = self.pen(argb, width)
        self.p.GdipDrawLine(self.gr, q, c.c_float(x0), c.c_float(y0), c.c_float(x1), c.c_float(y1))
        self.p.GdipDeletePen(q)

    def circle(self, argb, width, x, y, r):
        q = self.pen(argb, width)
        self.p.GdipDrawEllipse(self.gr, q, c.c_float(x - r), c.c_float(y - r), c.c_float(2 * r), c.c_float(2 * r))
        self.p.GdipDeletePen(q)

    def flush(self):
        self.p.GdipFlush(self.gr, 1)

    def close(self):
        self.p.GdipDeleteGraphics(self.gr)
        self.p.GdipDisposeImage(self.img)
        self.g.SelectObject(self.dc, self.old)
        self.g.DeleteObject(self.bmp)
        self.g.DeleteDC(self.dc)


ARROW = ((0, 0), (0, 16.5), (4.4, 12.6), (7.4, 19), (10.4, 17.6), (7.5, 11.4), (13.2, 11))


def sprite(sys_, text, rgb, s):
    """Fare oku + altinda adi yazan renkli etiket."""
    p = sys_[5]
    fam, font = c.c_void_p(), c.c_void_p()
    p.GdipCreateFontFamilyFromName(c.c_wchar_p('Segoe UI'), None, c.byref(fam))
    if not fam:
        p.GdipGetGenericFontFamilySansSerif(c.byref(fam))
    p.GdipCreateFont(fam, c.c_float(11.5 * s), 1, 2, c.byref(font))
    probe, box, room = Canvas(sys_, 4, 4), RECTF(), RECTF(0, 0, 2000, 200)
    p.GdipMeasureString(probe.gr, c.c_wchar_p(text), -1, font, c.byref(room), None, c.byref(box), None, None)
    probe.close()
    tw, th = box.w, box.h
    lx, ly, lw, lh = 13 * s, 17 * s, tw + 8 * s, th + 4 * s
    cv = Canvas(sys_, int(lx + lw + 3), int(ly + lh + 3))
    cv.clear()
    solid, r = 0xFF000000 | rgb, lh / 2
    path = c.c_void_p()
    p.GdipCreatePath(0, c.byref(path))
    p.GdipAddPathArc(path, c.c_float(lx), c.c_float(ly), c.c_float(2 * r), c.c_float(2 * r), c.c_float(90), c.c_float(180))
    p.GdipAddPathArc(path, c.c_float(lx + lw - 2 * r), c.c_float(ly), c.c_float(2 * r), c.c_float(2 * r), c.c_float(270), c.c_float(180))
    p.GdipClosePathFigure(path)
    fill, white = cv.brush(solid), cv.brush(0xFF1A1A1A if light(rgb) else 0xFFFFFFFF)
    p.GdipFillPath(cv.gr, fill, path)
    at = RECTF(lx + 4 * s, ly + 2 * s, tw + 6, th + 2)
    p.GdipDrawString(cv.gr, c.c_wchar_p(text), -1, font, c.byref(at), None, white)
    pts = (POINTF * len(ARROW))(*[POINTF(1.5 * s + x * s, 1.5 * s + y * s) for x, y in ARROW])
    edge = cv.pen(0xFFFFFFFF, 1.6 * s)
    p.GdipFillPolygon(cv.gr, fill, pts, len(ARROW), 0)
    p.GdipDrawPolygon(cv.gr, edge, pts, len(ARROW))
    cv.flush()
    for f, x in ((p.GdipDeletePath, path), (p.GdipDeleteBrush, fill), (p.GdipDeleteBrush, white), (p.GdipDeletePen, edge), (p.GdipDeleteFont, font), (p.GdipDeleteFontFamily, fam)):
        f(x)
    return cv


def light(rgb):
    return (rgb >> 16) * .299 + (rgb >> 8 & 255) * .587 + (rgb & 255) * .114 > 165


def draw(cv, mice, pics, s, blend):
    """Bir kare: izler, tiklama halkalari, fareler."""
    cv.clear()
    for m in mice:
        x, y, rgb = m.x * cv.w, m.y * cv.h, m.color
        if m.trail > 0:
            cv.line(int(150 * m.trail) << 24 | rgb, 1.6 * s, m.x0 * cv.w, m.y0 * cv.h, x, y)
        a = m.ring()
        if a is not None:
            cv.circle(int(230 * (1 - a)) << 24 | rgb, 2.4 * s, x, y, (4 + 17 * a) * s)
    cv.flush()
    for m, q in zip(mice, pics):
        x, y = int(m.x * cv.w), int(m.y * cv.h)
        ww, hh = min(q.w, cv.w - x), min(q.h, cv.h - y)      # kenardan tasan kisim kesilir
        if ww > 0 and hh > 0:
            blend(cv.dc, x, y, ww, hh, q.dc, 0, 0, ww, hh, BLEND(0, 0, 255, 1))


def exe_of(k, pid):
    h = k.OpenProcess(0x1000, False, pid)
    if not h:
        return ''
    try:
        buf, n = c.create_unicode_buffer(1024), w.DWORD(1024)
        return os.path.basename(buf.value).lower() if k.QueryFullProcessImageNameW(h, 0, buf, c.byref(n)) else ''
    finally:
        k.CloseHandle(h)


def is_ours(name):
    return name.startswith(OWN)


class Finder:
    """One gelen pencere Premiere mi, nerede? Degilse None."""

    def __init__(self, sys_):
        self.s, self.names, self.last = sys_, {}, None

    def rect(self):
        u, k, d = self.s[0], self.s[2], self.s[4]
        fg, pid = u.GetForegroundWindow(), w.DWORD()
        if not fg:
            return None
        u.GetWindowThreadProcessId(fg, c.byref(pid))
        name = self.names.get(pid.value)
        if name is None:
            if len(self.names) > 200:      # kimlikler yeniden kullanilir: liste buyumesin
                self.names.clear()
            name = self.names[pid.value] = exe_of(k, pid.value)
        if not is_ours(name):
            return None
        top, r = u.GetAncestor(fg, 3) or fg, w.RECT()
        if u.IsIconic(top) or d.DwmGetWindowAttribute(top, 9, c.byref(r), 16):
            return self.last
        if r.right - r.left >= MIN_W and r.bottom - r.top >= MIN_H:
            self.last = (r.left, r.top, r.right - r.left, r.bottom - r.top, max(1.0, u.GetDpiForWindow(top) / 96))
        return self.last


def run(labels, count, seconds, stop, find=None, shot=None):
    c.WinDLL('user32').SetProcessDpiAwarenessContext(c.c_void_p(-4))
    sys_ = api()
    u, _g, k, msimg, _d, p = sys_
    k.SetPriorityClass(k.GetCurrentProcess(), 0x4000)     # edit her zaman once gelir
    token, start = c.c_void_p(), (c.c_uint32 * 6)(1)
    if p.GdiplusStartup(c.byref(token), start, None):
        raise OSError('cizim baslatilamadi')
    # katmanli + tiklama gecirir + gorev cubugunda yok + odak almaz + hep ustte
    win = u.CreateWindowExW(0x80000 | 0x20 | 0x80 | 0x8000000 | 0x8, 'Static', 'Coliez Studio fareler', 0x80000000, 0, 0, 1, 1, None, None, None, None)
    if not win:
        raise OSError('pencere acilamadi')
    rnd = random.Random()
    mice = [Mouse(rnd, i) for i in range(count)]
    names = [labels[i % len(labels)] for i in range(count)]
    find = find or Finder(sys_).rect
    cv, pics, scale, shown, place = None, [], 0, False, None
    msg, cur, was = (c.c_byte * 64)(), w.POINT(), None
    moved, power, begun, before, frames = -9.0, 0.0, time.perf_counter(), time.perf_counter(), 0
    try:
        while True:
            now = time.perf_counter()
            dt, before = min(.1, now - before), now
            ending = stop.is_set() or (seconds and now - begun > seconds)
            while u.PeekMessageW(msg, None, 0, 0, 1):
                u.DispatchMessageW(msg)
            r = find()
            if not r:
                if shown:
                    u.ShowWindow(win, 0)
                    shown, power = False, 0.0
                if ending:
                    return frames
                stop.wait(IDLE_WAIT)
                continue
            x, y, ww, hh, s = r
            if s != scale:
                for q in pics:
                    q.close()
                pics, scale = [sprite(sys_, t, m.color, s) for t, m in zip(names, mice)], s
            if not cv or (cv.w, cv.h) != (ww, hh):
                if cv:
                    cv.close()
                cv = None
                cv = Canvas(sys_, ww, hh)
            u.GetCursorPos(c.byref(cur))
            here = (cur.x, cur.y)
            if was is not None and here != was:
                moved = now
            was = here
            goal = 0.0 if ending else DIM if now - moved < DIM_FOR else 1.0
            power += max(-dt * 4, min(dt * 4, goal - power))
            if ending and power <= .01:
                return frames
            for m in mice:
                m.step(dt)
            draw(cv, mice, pics, s, msimg.AlphaBlend)
            pos, size, src = w.POINT(x, y), w.SIZE(ww, hh), w.POINT(0, 0)
            bl = BLEND(0, 0, int(255 * max(0.0, min(1.0, power))), 1)
            u.UpdateLayeredWindow(win, None, c.byref(pos), c.byref(size), cv.dc, c.byref(src), 0, c.byref(bl), 2)
            if not shown or place != r:
                u.SetWindowPos(win, c.c_void_p(-1), 0, 0, 0, 0, 0x1 | 0x2 | 0x10 | 0x40)      # yerini ve boyunu ellemeden, odaksiz, ustte goster
                shown, place = True, r
            frames += 1
            if shot:
                shot(cv, frames, win)
            time.sleep(max(.001, 1 / FPS - (time.perf_counter() - now)))
    finally:
        u.DestroyWindow(win)
        for q in pics + ([cv] if cv else []):
            q.close()
        p.GdiplusShutdown(token)


def main():
    job = json.loads(sys.stdin.readline() or '{}')
    labels = [str(t)[:40] for t in job.get('etiketler') or [] if str(t).strip()] or ['Coliez']
    stop = threading.Event()

    def listen():      # panel kapaninca ya da is bitince stdin kapanir
        try:
            while sys.stdin.readline():
                pass
        except (OSError, ValueError):
            pass
        stop.set()
    threading.Thread(target=listen, daemon=True).start()
    job_object.watch_panel()
    run(labels, max(1, min(100, int(job.get('sayi') or 50))), float(job.get('sure') or 0), stop)


if __name__ == '__main__':
    main()
