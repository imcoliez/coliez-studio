"""baglantilar.json'daki adresleri README dosyalarina yazar. GitHub'da dosya degisince kendiliginden calisir (.github/workflows/baglantilar.yml).
Eski adres, simgesinin yanindaki baglantidan okunur; ayni dosyada gectigi her yerde degisir."""
import json
import os
import re
from urllib.parse import urlsplit

KEYS = ('bynogame', 'youtube', 'discord', 'instagram')
FILES = ('README.md', 'README.en.md')


def good(url):
    if not isinstance(url, str) or len(url) >= 300 or re.search(r'["\'<>\s`|^\\()]', url):
        return False
    u = urlsplit(url)
    return u.scheme == 'https' and '.' in (u.hostname or '') and '@' not in u.netloc


def update(text, links):
    for key in KEYS:
        new = links.get(key)
        m = re.search(r'<a href="([^"]+)"><img src="installer/icons/%s\.png"' % key, text)
        if m and good(new) and m.group(1) != new:
            text = re.sub(re.escape(m.group(1)) + r'(?=["\')\s]|$)', lambda _: new, text)
    return text


def main(root):
    with open(os.path.join(root, 'baglantilar.json'), encoding='utf-8-sig') as f:
        links = json.load(f)['baglantilar']
    for name in FILES:
        path = os.path.join(root, name)
        with open(path, encoding='utf-8', newline='') as f:
            old = f.read()
        new = update(old, links)
        if new != old:
            with open(path, 'w', encoding='utf-8', newline='') as f:
                f.write(new)
            print(name)


if __name__ == '__main__':
    main(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
