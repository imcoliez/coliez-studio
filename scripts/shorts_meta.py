"""Dikey video aciklamalari: bir videodan cikan BUTUN dikey videolarda kullanilir. Biri YouTube Shorts, biri Instagram Reels / TikTok icin.
Uzun videonun sablonu (baglantilar, bilgisayar ozellikleri) buraya girmez: Shorts aciklamasinda baglantilar 31.08.2023'ten beri tiklanmaz, Reels altyazisinda da tiklanmaz ve
kalabalik durur; Instagram Aralik 2025'ten beri gonderi basina en cok 5 hashtag alir. Baglantilar profilde durur, sablonda baglanti varsa oraya yonlendirilir.

istek: {"game", "aliases": [...], "channel", "handle", "template", "items": [{"olay", "text"}]}
sonuc: {"aciklama", "reels", "etiket_metni", "hashtagler", "sure_sn"}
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
WATCHING = re.compile(r'(?:izli|görü|şahit|tanık)\w*yor|şahit ol')      # olani anlatmaz, seyreder: cumle bozuk cikar
DRAFTS = 3                  # en somut ve bos sozsuz olan secilir
HOLLOW = re.compile(r'karşınıza|sizlerle|sizi bekliyor|diyalog|tartışma|macera|bu videoda|bu shorts|izle|izliyor|görüyor|şahit|tanık|yaşıyoruz|yaşanan|gerçekleş')
PROMPT = """Sen Türk {KIND}YouTube kanalı{CHANNEL} için Shorts açıklaması yazan editörsün. {GAME}
Aynı videodan çıkan kısa videolar (Shorts) ve içlerinde olanlar:
{EVENTS}

Bu açıklama yukarıdaki BÜTÜN kısa videoların altına aynen yapıştırılacak: tek bir kısa videoyu değil, hepsini birlikte anlatsın. "Bu Shorts'ta", "bu videoda" deme.
Şunları yaz:
1) "aciklama": TEK kısa cümle (en çok 110 harf), "{FIRST}" diye başla. Yaşanan en eğlenceli bir iki şeyi somut söylesin; fiiller çekimli olsun ("-dik, -du, -yoruz"), adları yan yana dizme ("atlayışına, düşüşe şahit oluyoruz" KÖTÜ; "balık tutarken kayığı devirdik, sandviç suya gitti" İYİ). Yazımı kusursuz olsun. "Ben/biz" diliyle, şimdiki zamanla, arkadaşına anlatır gibi. Yukarıda olmayan şeyi yazma; "izliyoruz", "görüyoruz" deme, yapan sizsiniz; "aksiyon dolu", "macera", "heyecan", "karşınızda", "komik diyaloglar" gibi boş söz yok, ne olduğunu söyle; beğeni/abone isteme (onu biz ekleriz).
2) "etiketler": 6 etiket: yukarıda geçen somut şeyler; 1-2 kelimelik, birinin arayacağı İSİM. Kişi adı ve oyun adı YAZMA (oyun adını biz ekleriz).
3) "turler": oyunun adını bilmeyen birinin arayacağı, "oyunu" ile biten 2 kısa arama. Yalnızca yukarıdaki sözcüklerle.
4) "soru": izleyiciye bu anlarla ilgili TEK kısa, doğal soru (en fazla 7 kelime), soru işaretiyle bitir. Bir arkadaşı küçük düşüren soru sorma.
{ADDRESS}
Emoji, küfür, argo YOK. Sadece JSON döndür."""
SCHEMA = {'type': 'object', 'required': ['aciklama', 'etiketler', 'turler', 'soru'], 'properties': {
    'aciklama': {'type': 'string', 'maxLength': 420}, 'etiketler': {'type': 'array', 'maxItems': 8, 'items': {'type': 'string', 'maxLength': 40}},
    'turler': {'type': 'array', 'maxItems': 3, 'items': {'type': 'string', 'maxLength': 40}}, 'soru': {'type': 'string', 'maxLength': vm.QUESTION_MAX}}}
SUPPORT = {
    'shorts': ('Devamı kanalda, {L}abone ol!', 'Uzun hâli kanalda, {L}abone ol!', 'Tamamı kanalda, {L}abone ol!'),
    'reels': ('Devamı {L}profilde, takip et!', 'Uzun hâli {L}profilde, takip et!', 'Tamamı {L}profilde, takip et!')}
LINKS = {'shorts': 'linkler profilde, ', 'reels': 've linkler '}
SHORT_MAX = 150             # dikey videonun aciklamasi kisa ve net: "Ben X! ..." + bir iki kisa cumle
HAS_LINK = re.compile(r'https?://|www\.|\b[\w-]+\.(?:com|gg|tv|net|me)/', re.I)
FORMATS = {'shorts': ['#shorts'], 'reels': ['#reels', '#keşfet']}
MARKS_MAX = 5               # Instagram siniri; YouTube'da da az ve ilgili etiket yeter


def pick_n(seed):
    return sum(ord(c) * (i + 1) for i, c in enumerate(seed))


def brief(text):
    """Yarim cumle birakmadan kisaltir: sigdigi kadar tam cumle, en az bir tane."""
    out, said = '', 0
    for s in vm.SENTENCE_END.split(text):
        hello = s.startswith('Ben ') and s.endswith('!') and len(s.split()) <= 6
        if said and len(out) + len(s) + 1 > SHORT_MAX:
            break
        out, said = (out + ' ' + s).strip(), said + (not hello)
    return out


def call_text(question, seed, where, links):
    q, n = vm.clean_line(question, vm.QUESTION_MAX), pick_n(seed)
    return (q if q.endswith('?') else 'En komik an sence hangisiydi?') + '\n' + SUPPORT[where][n % 3].replace('{L}', LINKS[where] if links else '')


def marks(own, names, where):
    """Oyun, kanalin adi ve kulpu her zaman; kalan yere yerin kendi etiketi ve videodan bir etiket"""
    mine = ['#' + h for h in (re.sub(r'[^\w]', '', n) for n in names) if h and not h.isdigit()]     # '@ali.veli' -> '#aliveli': nokta etiketi keser
    out = [t for t in own if t not in mine][:1] + mine + FORMATS[where] + [t for t in own if t not in mine][1:]
    return list(dict.fromkeys(out))[:MARKS_MAX]


def build(raw, req):
    """Model cevabini denetler; cevap bozuksa anlarin kendi cumleleri kullanilir."""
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
    said = '' if WATCHING.search(vm.low_tr(said)) and any(events) else said
    text = vm.describe(said, vm.first_line_start(channel, vm.shown_name(game, aliases, speech)), game, [{'olay': ''}] + [{'olay': e} for e in events if e][:SENTENCES], guard)
    text = re.sub(r'(^|! )Bu videoda (\w)', lambda m: m.group(1) + vm.upper_tr(m.group(2)), text)
    text = brief(text)
    ask = str(d.get('soru') or '')
    tags = vm.make_tags([t for t in map(str, d.get('etiketler') or []) if guard.clean(t)], game, aliases, evidence, channel, None, False,
                        [t for t in map(str, d.get('turler') or []) if good(t)], None, handle)
    own = vm.make_hashtags(game, aliases, channel, tags, handle)
    names, links = vm.own_names(channel, handle), bool(HAS_LINK.search(req.get('template') or ''))
    whole = {w: text + '\n\n' + call_text(ask if good(ask) else '', text, w, links) + '\n\n' + ' '.join(marks(own, names, w)) for w in SUPPORT}
    whole = {w: vm.safe_marks(t) for w, t in whole.items()}
    return {'aciklama': whole['shorts'], 'reels': whole['reels'], 'etiket_metni': vm.tag_line(tags), 'hashtagler': marks(own, names, 'shorts')}


def write(llm, req):
    name = text_tools.creator_name(req.get('channel') or '')
    speech = ' '.join(str(x.get('text') or '') for x in req['items'])
    rows = '\n'.join('- %s Konuşma: %s' % (x.get('olay') or '', vm.clean_speech(x.get('text'))[:ITEM_CHARS]) for x in req['items'][:EVENTS_MAX])
    prompt = text_tools.fill(PROMPT, {'KIND': 'oyun ' if vm.is_gaming(req['game'], ' '.join((speech, rows, name))) else '', 'CHANNEL': (' "%s"' % name) if name else '', 'GAME': text_tools.game_line(req['game']), 'EVENTS': rows, 'ADDRESS': text_tools.ADDRESS_NOTE,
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
