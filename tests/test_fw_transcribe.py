"""python -X utf8 -I tests/test_fw_transcribe.py : ekran karti denemesi ve islemciye donus (model acilmaz)"""
import json
import os
import sys
import tempfile
import time
import unittest
from unittest import mock

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'scripts'))
import fw_transcribe as fw  # noqa: E402
import gpu_encoder as ge  # noqa: E402


class Card(unittest.TestCase):
    def test_a_failed_card_is_tried_again_after_a_day(self):
        with tempfile.TemporaryDirectory() as d, mock.patch.object(fw, '_runtime_dir', lambda: d):
            def cached(**k):
                with open(os.path.join(d, fw.CUDA_PROBE_FILE), 'w', encoding='utf-8') as f:
                    json.dump(dict({'ct2': '4'}, **k), f)
                return fw._read_probe_cache('4') is not None
            now = time.time()
            self.assertTrue(cached(compute_type='float16'))
            self.assertTrue(cached(compute_type=None, t=now - 60))
            self.assertFalse(cached(compute_type=None, t=now - 2 * fw.CUDA_RETRY_SEC))
            self.assertFalse(cached(compute_type=None))
            self.assertFalse(cached(compute_type=None, t='bozuk'))
            fw._write_probe_cache('4', None)
            self.assertIsNotNone(fw._read_probe_cache('4'))

    def test_work_goes_on_without_the_card(self):
        seen = []

        def job(x):
            seen.append(fw.CPU_ONLY)
            if not fw.CPU_ONLY:
                raise RuntimeError('CUDA out of memory')
            return x
        with mock.patch.object(fw, 'ON_CUDA', True):
            self.assertEqual(fw.cpu_retry(job)(7), 7)
        self.assertEqual((seen, fw.CPU_ONLY), ([False, True], False))
        with mock.patch.object(fw, 'ON_CUDA', False), self.assertRaises(RuntimeError):
            fw.cpu_retry(job)(7)
        self.assertEqual(len(seen), 3)

    def test_a_full_card_is_not_pushed(self):
        with tempfile.TemporaryDirectory() as d, mock.patch.dict(os.environ, {'LOCALAPPDATA': d}):
            self.assertTrue(ge.fits())      # olculemiyor
            rt = os.path.join(d, 'ColiezAutoCut', 'runtime')
            os.makedirs(rt)
            with open(os.path.join(rt, 'llama.txt'), 'w') as f:
                f.write('x')
            for used, ok in ((None, True), (2000, True), (8192 - ge.ROOM, True), (7000, False)):
                now = [0.0]
                with mock.patch.object(ge.vram, 'devices', lambda x: [(8192, 8000)]), mock.patch.object(ge.vram, 'used_mib', lambda: used), \
                        mock.patch.object(ge.time, 'monotonic', lambda: now[0]), mock.patch.object(ge.time, 'sleep', lambda s: now.__setitem__(0, now[0] + s)):
                    self.assertEqual(ge.fits(), ok, used)


if __name__ == '__main__':
    unittest.main()
