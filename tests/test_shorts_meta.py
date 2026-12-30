import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'scripts'))
import shorts_meta as m  # noqa: E402

ITEMS = [{'olay': 'Kamyon nehre düştü.', 'text': 'kamyon nehre düştü lan kamyon gitti'}, {'olay': 'Köprüde fren tutmadı.', 'text': 'köprüde fren tutmadı kamyon kaydı'}]
RAW = json.dumps({'aciklama': 'Kamyonla köprüden geçiyoruz. Fren tutmayınca kamyon nehre düşüyor.', 'etiketler': ['kamyon', 'köprü'], 'turler': [], 'soru': 'Sen olsan o köprüden geçer miydin?'})


def req(**kw):
    return dict({'game': 'Kamyon Oyunu', 'aliases': [], 'channel': 'Deneme', 'handle': '@denemekanal', 'linkler': False, 'items': ITEMS}, **kw)


def test_one_text_for_all_without_chapters():
    d = m.build(RAW, req())
    assert 'BÖLÜM' not in d['aciklama'] and '{' not in d['aciklama']
    assert 'nehre düşüyor' in d['aciklama'] and 'geçer miydin?' in d['aciklama']
    assert '#shorts' in d['aciklama'] and '#deneme' in d['aciklama'] and '#denemekanal' in d['aciklama']


def test_no_links_or_specs_from_the_long_video():
    tpl = '{ACIKLAMA}\n---\nSİSTEM\n---\nKart: X\nInstagram: https://www.instagram.com/deneme\nDonate: https://donate.example.com/x\n---\n{ETIKETLER}'
    assert m.build(RAW, req(template=tpl)) == m.build(RAW, req()), 'uzun videonun sablonu dikey metni degistirmez'
    d = m.build(RAW, req(linkler=True))
    for k in ('aciklama', 'reels'):
        assert 'http' not in d[k] and 'Kart' not in d[k] and 'linkler' in d[k] and 'profilde' in d[k] and '{L}' not in d[k], d[k]
        assert 'linkler' not in m.build(RAW, req())[k] and '{L}' not in m.build(RAW, req())[k]


def test_shorts_and_reels_have_their_own_text():
    d = m.build(RAW, req())
    assert d['aciklama'] != d['reels']
    assert '#shorts' in d['aciklama'] and 'abone ol' in d['aciklama'] and '#reels' not in d['aciklama']
    assert '#reels' in d['reels'] and '#shorts' not in d['reels'] and 'abone' not in d['reels'] and 'youtube' not in d['reels'].lower()
    for k in ('aciklama', 'reels'):
        assert d[k].count('#') <= m.MARKS_MAX and '#deneme' in d[k].split() and '#denemekanal' in d[k].split(), d[k]


def test_short_and_clear():
    long = dict(json.loads(RAW), aciklama='Kamyonla köprüden geçiyoruz. Fren tutmayınca kamyon nehre düşüyor. ' + 'Kamyon köprüde kaydı ve nehre düştü, fren tutmadı. ' * 4)
    d = m.build(json.dumps(long, ensure_ascii=False), req(linkler=True))
    for k in ('aciklama', 'reels'):
        first, call, tags = d[k].split('\n\n')
        assert len(first) <= m.SHORT_MAX and first[-1] in '.!?' and len(d[k]) <= 330 and len(call.split('\n')) == 2, d[k]


def test_a_cooking_channel_gets_no_game_tags():
    items = [{'olay': 'Kek fırında çöktü.', 'text': 'kek çöktü kabartma tozunu unutmuşum'}, {'olay': 'Krema duvara sıçradı.', 'text': 'mikseri açtım krema duvara sıçradı'}]
    raw = json.dumps({'aciklama': 'Kekin çöküşünü izliyor, kremanın sıçradığını görüyoruz.', 'etiketler': ['kek', 'krema'], 'turler': ['kek oyunu'], 'soru': 'Kek neden çöker?'}, ensure_ascii=False)
    d = m.build(raw, req(game='', channel='Mutfakta Ayşe', handle='@mutfakta.ayse', items=items))
    assert 'oyun' not in (d['aciklama'] + d['reels'] + d['etiket_metni']).lower() and '#kek' in d['aciklama'].split(), d
    assert 'Kek fırında çöktü.' in d['aciklama'] and 'görüyoruz' not in d['aciklama'], d


def test_handle_with_dots_is_one_whole_hashtag():
    for h, tag in (('@ali.veli', '#aliveli'), ('@a-b_c', '#ab_c'), ('@İsim', '#isim')):
        d = m.build(RAW, req(handle=h))
        assert tag in d['aciklama'].split() and tag in d['reels'].split(), d


def test_broken_answer_uses_the_moments():
    t = m.build('', req())['aciklama']
    assert 'nehre düştü' in t and 'hangisiydi?' in t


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
