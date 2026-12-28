"""Kurulum sinavi: sonuc okuma, takilan / coken deneme, onarma isaretleri. Gercek model acilmaz."""
import json
import os
import subprocess
import sys
import tempfile
import types
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'scripts'))
import exam as X  # noqa: E402


def out(text, code=0):
    return lambda *a, **k: types.SimpleNamespace(stdout=text.encode('utf-8'), returncode=code)


class ExamTest(unittest.TestCase):
    def test_results_crashes_and_hangs(self):
        self.assertEqual(X.examine('kesim', '.', out('x\nSONUC tamam\n'))['sonuc'], 'tamam')
        self.assertEqual(X.examine('ses', '.', out('SONUC yok\n'))['sonuc'], 'yok')
        r = X.examine('yazi', '.', out('SONUC bozuk RuntimeError: olmadı\n'))
        self.assertEqual((r['sonuc'], r['neden']), ('bozuk', 'RuntimeError: olmadı'))
        self.assertIn('kapandı', X.examine('yazi', '.', out('', 3221225477))['neden'])

        def hang(*a, **k):
            raise subprocess.TimeoutExpired('x', k['timeout'])
        self.assertEqual(X.examine('kapak', '.', hang)['sonuc'], 'bozuk')

    def test_missing_part_is_not_a_fault(self):
        with tempfile.TemporaryDirectory() as rt:
            for n in ('yazi', 'kapak', 'ses', 'kanal'):
                self.assertRaises(X.Missing, X.one, n, rt)

    def test_mend_makes_setup_check_the_files_again(self):
        with tempfile.TemporaryDirectory() as rt:
            os.makedirs(os.path.join(rt, 'tts'))
            os.makedirs(os.path.join(rt, 'paint', 'bin'))
            keep = os.path.join(rt, 'tts', 'voxcpm2-q8.gguf')
            unpacked = os.path.join(rt, 'paint', 'bin', '.kurulum-tamam')
            for p in (keep, keep + '.ok', unpacked):
                open(p, 'w').close()
            X.mend(rt, 'ses')
            self.assertTrue(os.path.exists(keep) and not os.path.exists(keep + '.ok') and os.path.exists(unpacked))
            X.mend(rt, 'kapak')
            self.assertFalse(os.path.exists(unpacked))

    def test_every_file_of_the_setup_is_covered(self):
        with open(os.path.join(X.HERE, 'ai', 'manifest.json'), encoding='utf-8') as f:
            ids = {x['id'] for x in json.load(f)['files']}
        known = {i for t in X.TESTS.values() for i in t[1]}
        self.assertEqual(known - ids, set())
        self.assertEqual(ids - known, {'gemma-phone'})      # ayni programla acilir, dosyasi kurulumda dogrulanir

    def test_heard_words(self):
        self.assertGreater(X.same(X.SAMPLE, 'render da bende sohbet de bende her işi birden yaparım'), 0.99)
        self.assertLess(X.same(X.SAMPLE, 'İzlediğiniz için teşekkürler'), 0.1)
        with open(os.path.join(X.HERE, '..', 'sounds', 'tel', 'liste.json'), encoding='utf-8') as f:
            self.assertIn(X.SAMPLE, json.load(f))


if __name__ == '__main__':
    unittest.main()
