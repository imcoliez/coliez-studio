"""Sesle yazma: ne zaman durulacagi, on yazimin dogru konusmaya ait olmasi."""
import os
import sys
import threading
import unittest
from unittest import mock

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'scripts'))
import dictate as D  # noqa: E402


class DictateTest(unittest.TestCase):
    def test_stops_after_speech_or_long_silence(self):
        self.assertFalse(D.ended([], 3))
        self.assertTrue(D.ended([], D.NO_SPEECH))
        self.assertFalse(D.ended([(1, 4)], 4.5))
        self.assertTrue(D.ended([(1, 4)], 4 + D.QUIET_END))
        self.assertFalse(D.ended([(1, 4), (6, 9)], 9.2))

    def test_unsaid_words_are_dropped_in_calls(self):
        from types import SimpleNamespace as S
        seg = lambda text, sure=-0.3, again=1.2: S(text=text, avg_logprob=sure, compression_ratio=again)
        self.assertEqual(D.kept([seg(' Kapak yapalım.'), seg(' İzlediğiniz için teşekkür ederim.'), seg(' Altyazı M.K.')], True), 'Kapak yapalım.')
        self.assertEqual(D.kept([seg('Konuştana lad.', -1.3)], True), '')
        self.assertEqual(D.kept([seg('Alçak sesle söylendi', -1.3)], False), 'Alçak sesle söylendi')      # yazma kutusunda kisi gorup duzeltir
        self.assertEqual(D.kept([seg('ha ha ha ha', -0.2, 5.0)], True), '')

    def test_only_the_made_up_sentence_is_dropped(self):
        from types import SimpleNamespace as S
        seg = lambda text, sure=-0.3, none=0.0: S(text=text, avg_logprob=sure, compression_ratio=1.2, no_speech_prob=none)
        self.assertEqual(D.kept([seg('Yeni başlık yaz. Abone olmayı unutmayın.')], True), 'Yeni başlık yaz.')
        for said in ('Altyazı hazırla.', 'Altyazıyı hazırlar mısın?', 'Abone olmayı unutmayın yazısını ekle.', 'Görüşürüz.'):
            self.assertEqual(D.kept([seg(said)], True), said)
        self.assertEqual(D.kept([seg('Görüşürüz.', -0.4, 0.8)], True), '')
        self.assertEqual(D.kept([seg('Bana bir'), seg('kapak çiz', -1.1), seg('şimdi.')], True), 'Bana bir kapak çiz şimdi.')      # ortasi kaybolmaz
        self.assertEqual(D.kept([seg('Önce kontrol es, sonra kontrol z yap, sesi kontrol et.')], True), 'Önce Ctrl+S, sonra Ctrl+Z yap, sesi kontrol et.')
        self.assertTrue(D.ended([], 2.5, D.QUIET_END, D.KEEP_BACK + D.CUT_QUIET))

    def test_quiet_and_humming_sound_is_cleaned(self):
        import numpy as np
        t = np.arange(D.SR * 2) / D.SR
        voice, hum = 0.01 * np.sin(2 * np.pi * 300 * t), 0.02 * np.sin(2 * np.pi * 50 * t)
        y = D.tidy_sound(np, (voice + hum).astype(np.float32))
        f = np.abs(np.fft.rfft(y))
        self.assertEqual((len(y), y.dtype), (len(t), np.float32))
        self.assertGreater(f[600], 5 * f[100])
        self.assertGreater(np.abs(y).max(), 0.25)
        self.assertLessEqual(np.abs(D.tidy_sound(np, np.ones(3200, np.float32) * 0.9)).max(), 1)
        self.assertEqual(np.abs(D.tidy_sound(np, np.zeros(3200, np.float32))).max(), 0)

    def test_waiting_mic_keeps_the_start_of_the_words(self):
        import tempfile
        import numpy as np
        flag, told = os.path.join(tempfile.mkdtemp(), 'kes'), []

        class Mic:
            n = 0

            def read(self):
                self.n += 1
                if self.n == 30:
                    with open(flag, 'w') as f:
                        f.write(self.to)
                return np.full(D.CHUNK, self.n * 100, np.int16).tobytes()
        m = Mic()
        m.to = 'C:/dur'
        to, raw = D.wait_for_cut(m, np, flag, lambda b: len(b) > 30000, lambda **k: told.append(k), lambda s: None)
        self.assertEqual((to, len(raw)), ('C:/dur', int(D.KEEP_BACK * D.SR) * 2))
        self.assertEqual(np.frombuffer(raw, np.int16)[-1], 3000)
        self.assertEqual(len(told), 29)
        self.assertTrue(told[-1]['konusma'] and not told[0]['konusma'])
        self.assertAlmostEqual(told[-1]['db'], 20 * np.log10(2900 / 32768), 1)
        m.to = ''
        m.n = 29
        self.assertIsNone(D.wait_for_cut(m, np, flag, lambda b: False, lambda **k: None, lambda s: None))

    def test_a_silent_cable_ends_the_wait(self):
        class Dead:
            def read(self):
                return b''
        now = [0.0]
        nap = lambda s: now.__setitem__(0, now[0] + s)
        with mock.patch.object(D.time, 'monotonic', lambda: now[0]), self.assertRaises(D.Failed):
            D.wait_for_cut(Dead(), None, 'yok-boyle-dosya', lambda b: False, lambda **k: None, nap)
        self.assertLess(now[0], D.DEAF_SEC + 1)
        fed = D.Fed()
        self.assertFalse(fed.dry(b'0'))
        self.assertFalse(fed.dry(b''))

    def test_early_text_is_used_only_for_the_same_ending(self):
        a = D.Ahead(lambda x: x + '!')
        self.assertIsNone(a.take(1.0))
        a.start(2.0, 'merhaba')
        self.assertEqual(a.take(2.05), 'merhaba!')
        self.assertIsNone(a.take(5.0))      # konusma surmus: bastan yazilir
        a.start(5.0, 'merhaba dunya')
        self.assertEqual(a.take(5.0), 'merhaba dunya!')

    def test_one_early_text_at_a_time(self):
        gate, seen = threading.Event(), []
        a = D.Ahead(lambda x: (seen.append(x), gate.wait(5))[0] or x)
        a.start(1.0, 'a')
        a.start(3.0, 'b')
        gate.set()
        self.assertIsNone(a.take(3.0))
        self.assertEqual(seen, ['a'])

    def test_a_model_that_cannot_load_is_reported_in_a_call(self):
        import contextlib
        import io
        import job_object

        class Mic:
            def read(self):
                return b''

            def close(self):
                pass

        def prepare(a, box):
            box['error'] = OSError('bozuk model')
            t = threading.Thread(target=lambda: None)
            t.start()
            return t
        out = io.StringIO()
        with mock.patch.object(D, 'prepare', prepare), mock.patch.object(D, 'Mic', Mic), mock.patch.object(job_object, 'watch_panel'), \
                mock.patch.object(sys, 'argv', ['dictate.py', '--model', 'm', '--loop']), mock.patch.object(sys, 'stdin', mock.MagicMock(__iter__=lambda s: iter(['dur\n']))), \
                contextlib.redirect_stdout(out):
            D.main()
        self.assertIn('"asama": "hata"', out.getvalue())


if __name__ == '__main__':
    unittest.main()
