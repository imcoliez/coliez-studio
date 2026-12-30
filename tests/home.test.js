// Edit bilmeyene gore ana sayfa: kartlar dogru adimlari isaretler, ust menu sade kalir, her sayfaya ulasilir
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const H = require('../js/home.js'), html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
test('kart: işaretli adımlardan hangisinin seçili olduğu bulunur', () => {
  for (const k of ['hepsi', 'uzun', 'shorts']) assert.equal(H.which(H.SETS[k].slice().reverse()), k);
  assert.equal(H.which(H.SETS.hepsi.concat('tlsubs')), 'kendim'); assert.equal(H.which([]), 'kendim'); assert.equal(H.which(['cut']), 'kendim');
});
test('kartlardaki adımlar panelde var, "Her şey" kutuların ilk hâliyle aynı', () => {
  const all = [...html.matchAll(/<label class="stepx"[^>]*><input id="all_(\w+)" type="checkbox"( checked)?/g)];
  assert.deepEqual(all.map((m) => m[1]).sort(), H.STEPS.concat(H.EXTRA).sort());
  assert.equal(H.which(all.filter((m) => m[2]).map((m) => m[1])), 'hepsi');
  assert.deepEqual([...html.matchAll(/data-set="(\w+)"/g)].map((m) => m[1]), Object.keys(H.SETS).concat('kendim'));
});
test('üstte dört sekme var, kalan her sayfa "Diğer"de', () => {
  const at = html.indexOf('<div class="tabs">'), top = [...html.slice(at, html.indexOf('</div>', at)).matchAll(/data-tab="(\w+)"/g)].map((m) => m[1]);
  assert.deepEqual(top, ['home', 'shorts', 'pub', 'more']);
  const panes = new Set([...html.matchAll(/data-pane="(\w+)"/g)].map((m) => m[1])), tabs = [...html.matchAll(/class="tab[^"]*" data-tab="(\w+)"/g)].map((m) => m[1]);
  assert.deepEqual([...panes].sort(), tabs.slice().sort());
  const more = html.slice(html.indexOf('data-pane="more"'), html.indexOf('data-pane="cut"'));
  assert.equal((more.match(/<button[^>]*class="[^"]*kutu/g) || []).length, 6, 'simetrik: altı kutu');
  assert.ok(/youtube/i.test(more) && /discord/i.test(more), 'yapımcı bağlantıları "Diğer"in altında');
});
