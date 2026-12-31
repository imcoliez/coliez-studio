"""python -I tests/test_fareler.py: hareket, gorunurluk kurali ve gercek cizim (ekran disinda, one pencere gelmez)."""
import ctypes
import os
import random
import subprocess
import sys
import threading

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'scripts')
sys.path.insert(0, ROOT)
import fareler as f  # noqa: E402


def test_mice_stay_on_screen_move_and_click():
    ms = [f.Mouse(random.Random(i), i) for i in range(50)]
    first, rings = [(m.x, m.y) for m in ms], 0
    for _ in range(600):
        for m in ms:
            m.step(1 / 30)
            assert 0 <= m.x <= 1 and 0 <= m.y <= 1 and 0 <= m.trail <= 1
            a = m.ring()
            assert a is None or 0 <= a < 1
            rings += a is not None
    assert rings > 500 and sum(p != (m.x, m.y) for p, m in zip(first, ms)) == 50


def test_only_premiere_counts():
    assert f.is_ours('adobe premiere pro.exe') and f.is_ours('adobe premiere pro (beta).exe')
    assert not any(map(f.is_ours, ('league of legends.exe', 'chrome.exe', 'explorer.exe', '')))


def test_window_never_takes_focus_or_clicks():
    if sys.platform != 'win32':
        return
    u, got, asked = ctypes.WinDLL('user32'), {}, []
    u.GetWindowLongW.argtypes = [ctypes.c_void_p, ctypes.c_int]
    u.GetForegroundWindow.restype = ctypes.c_void_p

    def shot(cv, n, win):
        got.update(n=n, style=u.GetWindowLongW(win, -20), seen=u.IsWindowVisible(ctypes.c_void_p(win)), front=u.GetForegroundWindow() == win,
                   ink=got.get('ink') or any(ctypes.string_at(cv.bits, cv.w * cv.h * 4)))

    def find():      # yarisinda baska programa gecilir: gizlenir, donunce yine cizer
        asked.append(1)
        return None if len(asked) == 5 else (-9000, -9000, 800, 500, 1.0 if len(asked) < 10 else 1.5)
    n = f.run(['Şöyle bir iş', 'Çay'], 12, 1.5, threading.Event(), find, shot)
    assert n > 10 and got['ink'] and got['seen'] and not got['front'], (n, got)
    assert got['style'] & 0x080800A8 == 0x080800A8, hex(got['style'])     # saydam, tiklama gecirir, odak almaz, gorev cubugunda yok, ustte


def test_ends_when_the_panel_goes_away():
    if sys.platform != 'win32':
        return
    p = subprocess.Popen([sys.executable, '-I', '-X', 'utf8', os.path.join(ROOT, 'fareler.py')], stdin=subprocess.PIPE, stderr=subprocess.PIPE)
    _, err = p.communicate('{"etiketler": ["Çay"], "sayi": 2}\n'.encode('utf-8'), timeout=20)     # stdin kapanir
    assert p.returncode == 0, err.decode('utf-8', 'replace')


if __name__ == '__main__':
    n = 0
    for name, fn in sorted(globals().items()):
        if name.startswith('test_') and callable(fn):
            fn()
            n += 1
    print('fareler: %d test gecti' % n)
