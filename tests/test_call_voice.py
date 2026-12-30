"""scripts/call_voice.py: satir satir okuma, ad soyleyisleri, kartta yer kontrolu (model gerekmez)"""
import base64
import contextlib
import io
import json
import os
import sys
import tempfile
import unittest
from unittest import mock

import numpy as np

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'scripts'))
import call_voice as C  # noqa: E402


RATE = C.tts.RATE


def tone(sec, level=0.2):
    return (level * np.sin(2 * np.pi * 150 * np.arange(int(RATE * sec)) / RATE)).astype(np.float32)


class Mouth:
    def __init__(self):
        self.said, self.closed, self.speed = [], False, 1.0

    def flow(self, text, voice, seed=1):
        self.said.append(text)
        if 'patla' in text:
            raise RuntimeError('ses modeli')
        yield np.zeros(RATE // 2, np.float32)
        yield tone(0.5)
        yield tone(0.5)
        yield np.zeros(RATE, np.float32)

    def close(self):
        self.closed = True


def sound(events, key):
    raw = b''.join(base64.b64decode(e['ses']) for e in events if e.get('ses') and e['id'] == key)
    return np.frombuffer(raw, '<i2').astype(np.float32) / 32767


class Call(unittest.TestCase):
    def test_a_crashed_model_on_the_processor_is_opened_again(self):
        opened = []

        class Answer(io.BytesIO):
            headers = {'Content-Type': 'audio/pcm;rate=%d' % RATE}

        def ask(*a, **k):
            if not opened:
                raise ConnectionResetError(10054, 'koptu')
            return Answer(np.zeros(4, np.float32).tobytes())
        r = C.Reader.__new__(C.Reader)
        r.cpu, r.port, r.proc = True, 1, mock.Mock()
        r._open = lambda cpu: opened.append(cpu)
        with mock.patch.object(C.llm, 'LOCAL', mock.Mock(open=ask)):
            self.assertEqual(sum(map(len, r.flow('Selam.', 'ses'))), 4)
        self.assertEqual(opened, [True])

    def test_signs_are_never_read_as_they_are_written(self):
        read = lambda t: C.tts.stretch(C.tts.spoken(C.say_as(t)))
        self.assertEqual(read('2+2=4 eder.'), 'iki artı iki eşittir dört eder.')      # 'iki+iki' diye modele gidiyordu
        self.assertEqual(read('Tabii :) hallederiz'), 'Tabii hallederiz.')
        self.assertEqual(read('Oran 16:9 olsun.'), 'Oran on altı dokuz olsun.')
        self.assertEqual(read('GTA V güzel.'), read('GTA 5 güzel.'))
        self.assertEqual(read("GTA 5'te yarış."), 'GTA beşte yarış.')      # 'ge te a' ve 'GeTeA' diye giden adi model yutuyordu
        self.assertEqual(read('RX 7600 ile 60 FPS.'), 'ar iks yedi bin altı yüz ile altmış ef pi es.')
        self.assertEqual(read('Saat 19:05.'), 'Saat on dokuz sıfır beş.')

    def serve(self, lines, mouth=None):
        mouth, made, out = mouth or Mouth(), [], io.StringIO()
        with contextlib.redirect_stdout(out), contextlib.redirect_stderr(io.StringIO()):
            C.serve(lines, 'ses', lambda: made.append(1) or mouth)
        return mouth, made, [json.loads(x[9:]) for x in out.getvalue().splitlines() if x.startswith('PROGRESS ')]

    def test_sound_streams_in_parts_and_the_model_opens_once(self):
        mouth, made, events = self.serve(['{"id":"a1","metin":"Selam Coliez Studio"}\n', 'bozuk\n', '{"id":"../x","metin":"kaçak"}\n', '{"id":"a2","metin":"patla"}\n'])
        kinds = [(e['asama'], e['id']) for e in events]
        self.assertEqual(kinds[-2:], [('tel_ses', 'a1'), ('tel_yok', 'a2')])
        self.assertGreaterEqual(kinds.count(('tel_parca', 'a1')), 2)
        self.assertEqual((len(made), mouth.closed), (1, True))
        self.assertIn('Koliyez Stüdyo', mouth.said[0])
        self.assertLess(abs(len(sound(events, 'a1')) / RATE - 1.0), 0.3)       # bastaki ve sondaki sessizlik atildi

    def test_empty_text_only_warms_the_model(self):
        mouth, made, events = self.serve(['{"id":"isin","metin":""}\n'])
        self.assertEqual((len(made), len(mouth.said), events), (1, 1, [{'asama': 'tel_hazir'}]))

    def test_nothing_asked_nothing_loaded(self):
        mouth, made, events = self.serve([])
        self.assertEqual((made, events, mouth.closed), ([], [], False))

    def test_slow_computer_collects_sound_first_so_it_never_stutters(self):
        self.assertAlmostEqual(C.hold_for('a' * 42, 0.8), C.LEAD_SEC)
        self.assertGreater(C.hold_for('a' * 42, 3.0), 1.9)
        mouth = Mouth()
        mouth.speed = 50.0
        _, _, events = self.serve([json.dumps({'id': 'a1', 'metin': 'uzun bir cümle ' * 6})], mouth)
        self.assertEqual([e['asama'] for e in events], ['tel_parca', 'tel_ses'])

    def test_a_voice_that_drifts_is_read_again_before_it_is_heard(self):
        def voice(hz, sec=1.2):
            t = np.arange(int(RATE * sec)) / RATE
            return (0.15 * sum(np.sin(2 * np.pi * hz * k * t) / k for k in (1, 2, 3, 4))).astype(np.float32)
        for hz in (90, 140, 200):
            self.assertAlmostEqual(C.tone(voice(hz)), hz, delta=4)
        self.assertEqual(C.tone(np.zeros(RATE, np.float32)), 0.0)
        for tones, seeds in (((140, 140), [1]), ((200, 140), [1, 5000]), ((200, 210), [1, 5000])):
            class Drift(Mouth):
                asked = []

                def flow(self, text, voice_, seed=1):
                    self.asked.append(seed)
                    yield from np.array_split(voice(tones[len(self.asked) - 1]), 4)
            m = Drift()
            m.asked = []
            _, _, events = self.serve(['{"id":"a1","metin":"Bir söz"}\n'], m)
            self.assertEqual((m.asked, events[-1]['asama']), (seeds, 'tel_ses'))
            self.assertLess(len(sound(events, 'a1')) / RATE, 1.4)       # iki okuma ust uste calinmaz

    def test_a_one_word_answer_ends_with_the_word_and_a_swallowed_one_is_read_again(self):
        gap = np.zeros(int(RATE * 0.25), np.float32)
        for parts, seeds, sec in (((tone(0.4), gap, tone(0.4), gap), [1], 0.4),                          # "Evet. Evet."
                                  ((tone(0.4), np.zeros(RATE * 4, np.float32)), [1], 0.4),              # sozcukten sonra saniyelerce sessizlik
                                  ((tone(0.03), gap, tone(0.5)), [1, 5000], 0.4),                       # sozcuk yutuldu
                                  ((tone(1.1), gap), [1, 5000], 0.4)):                                  # tek sozcuk icin fazla uzun: uydurma
            class One(Mouth):
                asked, ended = [], []

                def flow(self, text, voice, seed=1):
                    self.asked.append(seed)
                    yield from (parts if seed == 1 else (tone(0.4), gap))
                    self.ended.append(seed)
            m = One()
            m.asked, m.ended = [], []
            _, _, events = self.serve(['{"id":"a1","metin":"Evet."}\n'], m)
            self.assertEqual((m.asked, events[-1]['asama']), (seeds, 'tel_ses'))
            self.assertNotIn(1, m.ended)       # gerisi beklenmez
            self.assertAlmostEqual(len(sound(events, 'a1')) / RATE, sec, delta=0.12)
        for t, one in (('Evet.', True), ('Tamam!', True), ('Evet, olur.', False), ('60', False)):
            self.assertEqual(bool(C.ONE_WORD.fullmatch(t)), one, t)

    def test_a_reading_that_slows_down_waits_longer_before_it_starts(self):
        now = [0.0]

        class Slow(Mouth):
            def flow(self, text, voice, seed=1):
                for _ in range(12):
                    now[0] += 0.5
                    yield tone(0.25)
        old, C.time.monotonic = C.time.monotonic, lambda: now[0]
        try:
            _, _, events = self.serve([json.dumps({'id': 'a1', 'metin': 'a' * 42})], Slow())
        finally:
            C.time.monotonic = old
        first = len(base64.b64decode(events[0]['ses'])) / 2 / RATE
        self.assertGreater(first, 1.2)      # hiz 2 kat dusmus: 3 sn'lik soz icin yaklasik yarisi birikir

    def test_quiet_first_syllable_is_not_blown_up(self):
        def ratio(usual):
            s = C.Smooth(usual)
            y = np.concatenate([s.feed(p) for p in np.array_split(np.concatenate([tone(0.1, 0.02), tone(1.0, 0.2)]), 9)])
            return float(np.abs(y[:RATE // 10]).max()) / float(np.abs(y[RATE // 2:]).max())
        self.assertGreater(ratio(0.0), 0.8)
        self.assertLess(ratio(0.14), 0.35)

    def test_screen_words_are_read_as_spoken(self):
        for text, want in (('Ctrl+K ile kes', 'kontrol ke ile kes'), ('120 GB/sn', 'saniyede 120 gigabayt'), ('render bitti xD', 'rendır bitti '), ('timeline boş', 'taymlayn boş')):
            self.assertEqual(C.say_as(text), want)

    def test_sudden_shout_is_softened_and_nothing_clips(self):
        s = C.Smooth()
        y = np.concatenate([s.feed(p) for p in np.array_split(np.concatenate([tone(1.5, 0.1), tone(0.6, 0.6)]), 13)])
        calm, loud = (float(np.sqrt((a ** 2).mean())) for a in (y[RATE:int(1.4 * RATE)], y[int(1.8 * RATE):int(2.0 * RATE)]))
        self.assertLess(loud / calm, 3.0)
        self.assertLess(float(np.abs(y).max()), 1.0)

    def test_card_is_shared_when_it_fits(self):
        devices, used = C.vram.devices, C.vram.used_mib
        C.FREE_WAIT = 0
        try:
            for total, taken, forced, want, tight in ((16000, 800, False, True, False), (16000, 12000, False, False, False), (16000, 800, True, False, False),
                                                      (8192, 800, False, True, True), (8192, 6400, False, False, True), (6144, 500, False, False, False)):
                C.vram.devices = lambda exe, t=total: [(t, t - 900)]
                C.vram.used_mib = lambda: taken
                told = []
                r = C.Reader.__new__(C.Reader)
                r.exe, r.forced, r.free, r.ready = 'x', forced, 0, told.append
                self.assertEqual((r._room(), told), (want, [tight]), (total, taken, forced))
            # telefon modeli kuruluysa: dolu yer ses (ve sigiyorsa kulak) ile birlikte bildirilir, toplam hicbir zaman karti asmaz
            for total, taken, want, told_want in ((8176, 2235, True, (True, 2235 + 1700 + 850, True)), (8176, 4400, True, (True, 4400 + 1700, False)),
                                                  (6144, 1800, False, (False, 1800 + 850, True)), (4096, 1500, False, (False, 1500, False)), (16000, 2000, True, (False, 2000 + 1700 + 850, True))):
                C.vram.devices = lambda exe, t=total: [(t, t - 900)]
                C.vram.used_mib = lambda: taken
                told = []
                r = C.Reader.__new__(C.Reader)
                r.exe, r.forced, r.free, r.beside, r.ready = 'x', False, 0, True, lambda *a: told.append(a)
                self.assertEqual((r._room(), told), (want, [told_want]), (total, taken))
        finally:
            C.vram.devices, C.vram.used_mib = devices, used


class Small(unittest.TestCase):
    def test_small_copy_keeps_every_weight_within_a_step(self):
        import struct
        rng = np.random.default_rng(1)
        big, vec = rng.normal(0, 1, (4, 64)).astype(np.float32), rng.normal(0, 1, 5).astype(np.float32)
        text = lambda t: struct.pack('<Q', len(t)) + t
        bf16 = (big.view(np.uint32) >> 16).astype('<u2').tobytes()
        head = b'GGUF' + struct.pack('<IQQ', 3, 2, 1) + text(b'ad') + struct.pack('<I', 8) + text(b'x')
        head += text(b'a.weight') + struct.pack('<IQQIQ', 2, 64, 4, 30, 0) + text(b'b') + struct.pack('<IQIQ', 1, 5, 0, 512)
        head += b'\0' * (-len(head) % 32)
        with tempfile.TemporaryDirectory() as d:
            a, b = os.path.join(d, 'a'), os.path.join(d, 'b')
            with open(a, 'wb') as f:
                f.write(head + bf16 + vec.tobytes())
            C.voice_small.shrink(a, b)
            with open(b, 'rb') as f:
                raw = f.read()
            self.assertEqual(os.listdir(d), ['a', 'b'])
        body = raw[len(head):]
        q = np.frombuffer(body[:4 * 2 * 34], np.dtype([('d', '<f2'), ('q', 'i1', (32,))]))
        back = (q['d'].astype(np.float32)[:, None] * q['q']).reshape(4, 64)
        self.assertLess(float(np.abs(back - big).max()), float(np.abs(big).max()) / 127 + 0.02)
        self.assertEqual(body[-20:], vec.tobytes())


if __name__ == '__main__':
    unittest.main()
