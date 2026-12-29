"""Dikey video aciklamasi: bir videodan cikan BUTUN Shorts / Reels / TikTok videolarinda kullanilacak tek aciklama, kisinin kendi sablonuyla (bolumler olmadan).

istek: {"game", "aliases": [...], "channel", "handle", "template", "items": [{"olay", "text"}]}
sonuc: {"aciklama", "etiket_metni", "hashtagler", "sure_sn"}
"""
import argparse
import json
import os
import re
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import text_tools  # noqa: E402
import video_meta as vm  # noqa: E402

ITEM_CHARS = 350
EVENTS_MAX = 12
SENTENCES = 3
DRAFTS = 3                  # en somut ve bos sozsuz olan secilir
HOLLOW = re.compile(r'karşınıza|sizlerle|sizi bekliyor|diyalog|tartışma|macera|bu videoda|bu shorts|izle')
PROMPT = """Sen Türk oyun YouTube kanalı{CHANNEL} için Shorts açıklaması yazan editörsün. {GAME}
Aynı videodan çıkan kısa videolar (Shorts) ve içlerinde olanlar:
{EVENTS}

Bu açıklama yukarıdaki BÜTÜN kısa videoların altına aynen yapıştırılacak: tek bir kısa videoyu değil, hepsini birlikte anlatsın. "Bu Shorts'ta", "bu videoda" deme.
Şunları yaz:
1) "aciklama": birbirine bağlı, kısa 2 cümle (toplam 120-220 harf), "{FIRST}" diye başla. İlk cümle oyunda genel olarak ne yaptığımızı, ikincisi yaşanan en eğlenceli 2-3 şeyi somut söylesin. "Ben/biz" diliyle, şimdiki zamanla, arkadaşına anlatır gibi. Yukarıda olmayan şeyi yazma; "aksiyon dolu", "macera", "heyecan", "karşınızda", "komik diyaloglar" gibi boş söz yok, ne olduğunu söyle; beğeni/abone isteme (onu biz ekleriz).
2) "etiketler": 6 etiket: yukarıda geçen somut şeyler; 1-2 kelimelik, birinin arayacağı İSİM. Kişi adı ve oyun adı YAZMA (oyun adını biz ekleriz).
3) "turler": oyunun adını bilmeyen birinin arayacağı, "oyunu" ile biten 2 kısa arama. Yalnızca yukarıdaki sözcüklerle.
4) "soru": izleyiciye bu anlarla ilgili TEK kısa, doğal soru (en fazla 10 kelime), soru işaretiyle bitir. Bir arkadaşı küçük düşüren soru sorma.
{ADDRESS}
Emoji, küfür, argo YOK. Sadece JSON döndür."""
SCHEMA = {'type': 'object', 'required': ['aciklama', 'etiketler', 'turler', 'soru'], 'properties': {
    'aciklama': {'type': 'string', 'maxLength': 420}, 'etiketler': {'type': 'array', 'maxItems': 8, 'items': {'type': 'string', 'maxLength': 40}},
    'turler': {'type': 'array', 'maxItems': 3, 'items': {'type': 'string', 'maxLength': 40}}, 'soru': {'type': 'string', 'maxLength': vm.QUESTION_MAX}}}
# Ayni metin YouTube Shorts, Instagram Reels ve TikTok'a yapisir: hicbirine ozel soz yok
ASK_SUPPORT = ("Videonun tamamı YouTube kanalımda. Beğenmeyi, abone olmayı ve takip etmeyi unutma!", "Uzun hâli YouTube'da; beğen, takip et, sıradakini kaçırma!",
               'Hoşuna gittiyse beğen, devamı için abone ol ve takip et!')
FORMATS = ['#shorts', '#reels', '#keşfet']
CAPTION_MAX = 2200          # Instagram siniri (YouTube 5000)


def call_text(question, seed):
    q = vm.clean_line(question, vm.QUESTION_MAX)
    n = sum(ord(c) * (i + 1) for i, c in enumerate(seed))
    return (q if q.endswith('?') else 'En komik an sence hangisiydi?') + ' ' + vm.ASK_COMMENT[n % len(vm.ASK_COMMENT)] + '\n' + ASK_SUPPORT[n // 3 % len(ASK_SUPPORT)]


def build(raw, req):
    """Model cevabini denetler ve kisinin sablonuna yerlestirir; cevap bozuksa anlarin kendi cumleleri kullanilir."""
    try:
        d = json.loads(raw)
    except ValueError:
        d = {}
    d = d if isinstance(d, dict) else {}
    game, channel, handle, aliases = req['game'], req.get('channel') or '', req.get('handle') or '', req.get('aliases') or []
    events = [str(x.get('olay') or '').strip() for x in req['items']]
    speech = ' '.join(str(x.get('text') or '') for x in req['items'])
    evidence = ' '.join([speech] + events)
    guard = vm.Guard(game, [], speech, evidence)
    good = lambda t: guard.clean(t) and not guard.invented(t)  # noqa: E731
    # ayni metin baska videolarin altina da yapisir: 'bu videoda' denmez
    said = re.sub(r'\s*\bbu (?:videoda|shorts\w*)\b[,]?', '', str(d.get('aciklama') or ''), flags=re.I)
    text = vm.describe(said, vm.first_line_start(channel, vm.shown_name(game, aliases, speech)), game, [{'olay': ''}] + [{'olay': e} for e in events if e][:SENTENCES], guard)
    text = re.sub(r'(^|! )Bu videoda (\w)', lambda m: m.group(1) + vm.upper_tr(m.group(2)), text)
    ask = str(d.get('soru') or '')
    text += '\n\n' + call_text(ask if good(ask) else '', text)
    tags = vm.make_tags([t for t in map(str, d.get('etiketler') or []) if guard.clean(t)], game, aliases, evidence, channel, None, False,
                        [t for t in map(str, d.get('turler') or []) if good(t)], None, handle)
    own = vm.make_hashtags(game, aliases, channel, tags, handle)
    marks = own[:3] + FORMATS + own[3:]     # YouTube basligin ustunde ilk ucunu gosterir: oyun ve kanal
    line = ' '.join(marks)      # virgullu etiketler yalnizca YouTube'un etiket kutusuna gider, altyazi metnine yazilmaz
    whole = vm.link_up(re.sub(r'\n{3,}', '\n\n', vm.fill_template(req.get('template') or vm.DEFAULT_TEMPLATE, text, '', line, ''))).strip()
    if len(whole) > CAPTION_MAX:
        whole = text + '\n\n' + line
    return {'aciklama': whole, 'etiket_metni': vm.tag_line(tags), 'hashtagler': marks}


def write(llm, req):
    name = text_tools.creator_name(req.get('channel') or '')
    speech = ' '.join(str(x.get('text') or '') for x in req['items'])
    rows = '\n'.join('- %s Konuşma: %s' % (x.get('olay') or '', vm.clean_speech(x.get('text'))[:ITEM_CHARS]) for x in req['items'][:EVENTS_MAX])
    prompt = text_tools.fill(PROMPT, {'CHANNEL': (' "%s"' % name) if name else '', 'GAME': text_tools.game_line(req['game']), 'EVENTS': rows, 'ADDRESS': text_tools.ADDRESS_NOTE,
                                      'FIRST': vm.first_line_start(req.get('channel') or '', vm.shown_name(req['game'], req.get('aliases') or [], speech)).replace('Bu videoda', '')})
    known = set(re.findall(r'[^\W\d_]+', vm.low_tr(speech + ' ' + rows)))

    def draft(i):
        raw, sure = vm.ask_words(llm, prompt, 0.4, 700, SCHEMA, seed=i, repeat=1.0)
        try:
            return vm.drop_shaky(json.dumps(dict(json.loads(raw), basliklar=[]), ensure_ascii=False), sure, known, 0)
        except (ValueError, TypeError):
            return '{}', False
    points = lambda x: vm.draft_score(x, known, rows, 2) - 3 * len(HOLLOW.findall(vm.low_tr(str(json.loads(x[0]).get('aciklama') or ''))))  # noqa: E731
    raw = text_tools.best_draft(llm, draft, DRAFTS, points, vm.DRAFT_ENOUGH)[0]
    return build(vm.no_slang(vm.spell_check(llm, raw)), req)


def main():
    from llm import Llm
    ap = argparse.ArgumentParser()
    for k in ('input', 'out', 'llama', 'model'):
        ap.add_argument('--' + k, required=True)
    ap.add_argument('--gpu-layers', type=int, default=-1)
    a = ap.parse_args()
    t0 = time.time()
    with open(a.input, encoding='utf-8') as f:
        req = json.load(f)
    req = dict(req, game=text_tools.game_name(req.get('game')))
    vm.progress(asama='model_yukleniyor')
    llm = Llm(a.llama, a.model, a.gpu_layers)
    try:
        vm.progress(asama='yaziliyor')
        try:
            out = write(llm, req)
        except ValueError:      # yarim kalan cevap: anlarin kendi cumleleriyle yazilir
            out = build('', req)
    finally:
        llm.close()
    with open(a.out, 'w', encoding='utf-8') as f:
        json.dump(dict(out, sure_sn=round(time.time() - t0, 1)), f, ensure_ascii=False, indent=1)
    vm.progress(asama='tamam', sure_sn=round(time.time() - t0, 1))


if __name__ == '__main__':
    try:
        main()
    except Exception as e:  # noqa: BLE001
        vm.progress(asama='hata', mesaj=str(e)[-600:])
        sys.exit(1)
