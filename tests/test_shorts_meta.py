import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'scripts'))
import shorts_meta as m  # noqa: E402

ITEMS = [{'olay': 'Kamyon nehre düştü.', 'text': 'kamyon nehre düştü lan kamyon gitti'}, {'olay': 'Köprüde fren tutmadı.', 'text': 'köprüde fren tutmadı kamyon kaydı'}]
RAW = json.dumps({'aciklama': 'Kamyonla köprüden geçiyoruz. Fren tutmayınca kamyon nehre düşüyor.', 'etiketler': ['kamyon', 'köprü'], 'turler': [], 'soru': 'Sen olsan o köprüden geçer miydin?'})


def req(**kw):
    return dict({'game': 'Kamyon Oyunu', 'aliases': [], 'channel': 'Deneme', 'handle': '@denemekanal', 'template': '', 'items': ITEMS}, **kw)


def test_one_text_for_all_without_chapters():
    d = m.build(RAW, req())
    assert 'BÖLÜM' not in d['aciklama'] and '{' not in d['aciklama']
    assert 'nehre düşüyor' in d['aciklama'] and 'geçer miydin?' in d['aciklama']
    assert '#shorts' in d['aciklama'] and '#deneme' in d['aciklama'] and '#denemekanal' in d['aciklama']


def test_own_template_is_kept():
    for tpl in ('{ACIKLAMA}\n---\nBÖLÜMLER\n---\n{BOLUMLER}\n---\nSİSTEM\n---\nKart: X\n---\nETİKETLER\n---\n{ETIKETLER}', '-\n---\nBÖLÜMLER\n---\n-\n---\nSİSTEM\n---\nKart: X\n---\nETİKETLER\n---\n-'):
        t = m.build(RAW, req(template=tpl))['aciklama']
        assert 'BÖLÜM' not in t and 'Kart: X' in t and '#shorts' in t and '---\n---' not in t, t


def test_broken_answer_uses_the_moments():
    t = m.build('', req())['aciklama']
    assert 'nehre düştü' in t and 'hangisiydi?' in t


def test_fits_every_vertical_platform():
    t = m.build(RAW, req())['aciklama']
    assert '#reels' in t and 'takip et' in t and ', ' not in t.split('ETİKETLER')[-1]
    long = m.build(RAW, req(template='{ACIKLAMA}\n' + 'x' * 3000 + '\n{ETIKETLER}'))['aciklama']
    assert len(long) <= m.CAPTION_MAX and '#shorts' in long and 'nehre' in long


def test_text_never_says_this_video():
    raw = json.dumps(dict(json.loads(RAW), aciklama="Bu videoda köprüde bu videoda arabayı nehre düşürdük."), ensure_ascii=False)
    for g in ({}, {'game': '', 'aliases': []}):
        assert 'bu videoda' not in m.build(raw, req(**g))['aciklama'].lower()


def test_unknown_game_and_channel():
    t = m.build(RAW, req(game='', channel='', handle=''))['aciklama']
    assert 'Ben ' not in t and '#shorts' in t


if __name__ == '__main__':
    for n, f in list(globals().items()):
        if n.startswith('test_'):
            f()
    print('shorts_meta: tamam')
