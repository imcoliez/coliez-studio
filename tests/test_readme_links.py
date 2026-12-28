import json, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'tools'))
import readme_links as R
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
links = json.load(open(os.path.join(ROOT, 'baglantilar.json'), encoding='utf-8'))['baglantilar']
for name in R.FILES:
    text = open(os.path.join(ROOT, name), encoding='utf-8', newline='').read()
    assert R.update(text, links) == text, name + ': baglantilar.json ile ayni degil'
    new = {k: 'https://yeni.example/%s?a=1' % k for k in R.KEYS}
    out = R.update(text, new)
    for k in R.KEYS:
        assert links[k] not in out and out.count(new[k]) == text.count(links[k]), (name, k)
    assert R.update(text, {'youtube': 'http://x.com', 'discord': 'https://a b.com', 'bynogame': None}) == text
print('OK')
