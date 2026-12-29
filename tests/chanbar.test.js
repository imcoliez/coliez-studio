// Gercek panelde (benzetim): ikinci kanal listede gorunur, basinca gecis hazirlanir; is surerken gecilmez
const test = require('node:test'), assert = require('node:assert');
const fs = require('fs'), path = require('path'), vm = require('vm');
const { panel } = require('./flow-kit.test.js');
test('kanal listesi, ustteki resim ve gecis', async (t) => {
  const k = await panel(t, { channel: 'Bir', mains: [{ dur: 20 }] }), { win, $, store } = k, C = win.ACCHANNELS;
  for (const f of ['bot-acts', 'chanbar']) new vm.Script(fs.readFileSync(path.join(__dirname, '..', 'js', f + '.js'), 'utf8')).runInContext(win);   // kit yalnizca is akisini yukler
  let reloads = 0; win.location.reload = () => { reloads++; };
  assert.notEqual($('chan_now').style.display, 'none');
  const id = C.add({ id: 'UC2', ad: 'İkinci', kulp: '@iki' }, '@iki');
  win.ACCHANBAR.draw();
  const rows = $('ch2_all').children;
  assert.equal(rows.length, 2);
  let menu = null; win.ACCTX = { open: (x, y, l) => { menu = l; } };   // menude tik yerine kanalin resmi, adi ve abonesi
  $('chan_now').onclick({ currentTarget: { getBoundingClientRect: () => ({ left: 0, bottom: 0 }) } });
  assert.deepEqual(Array.from(menu, (m) => [m.t, !!m.pic, !!m.on]), [['Bir', true, true], ['İkinci', true, false], ['Kanal ekle', true, false]]);
  assert.match(menu[1].sub, /@iki/);
  win.document.body.classList.add('allrun');
  assert.throws(() => win.ACCHANBAR.go(id), /iş bitince/);
  assert.throws(() => win.ACCHANBAR.byName('ikinci'), /iş bitince/, 'Hepsini yap adimlari arasinda sohbetten de gecilmez');
  assert.throws(() => win.ACCHANBAR.free(), /iş bitince/);
  win.document.body.classList.remove('allrun');
  assert.throws(() => win.ACCHANBAR.byName('yok boyle'), /İkinci/);
  win.ACCHANBAR.byName('ikinci');
  assert.equal(JSON.parse(store.get('coliez_profile_next')).to, id);
  await new Promise((r) => setTimeout(r, 150));
  assert.equal(reloads, 1);
});

test('ana sayfadaki profil: takili cerceve, unvan, level ve cay gorunur, degisince yenilenir', async (t) => {
  const k = await panel(t, { channel: 'Bir', mains: [{ dur: 20 }] }), { win, $ } = k, doc = win.document;
  const el = (x) => { const s = doc.createElement('span'); s.textContent = x; return s; };
  let frame = 'altin', title = 'Çay Baronu', shops = 0;
  win.ACOYUN = { me: () => ({ frame, title: title ? el(title) : null, meters: [el('Oyun leveli 5'), el('İş leveli 9')], tea: '1.250', cup: el('') }), shop: () => { shops++; } };
  win.ACOCERCEVE = { svg: () => { const s = doc.createElement('i'); s.className = 'oy-cer'; return s; } };
  win.ACOVITRIN = {};
  new vm.Script(fs.readFileSync(path.join(__dirname, '..', 'js', 'chanbar.js'), 'utf8')).runInContext(win);
  assert.equal($('kisi_ad').textContent, 'Bir');
  assert.equal($('kisi_un').children.length, 1);
  assert.equal($('kisi_lv').children.length, 2);
  assert.ok($('kisi').classList.contains('sk-cerceve-altin'));
  frame = 'bronz'; title = ''; win.ACCHANBAR.show();
  assert.ok($('kisi').classList.contains('sk-cerceve-bronz') && !$('kisi').classList.contains('sk-cerceve-altin'));
  assert.equal($('kisi_un').children.length, 0);
  $('kisi_dukkan').onclick(); assert.equal(shops, 1);
});

test('kanal resmi yalnizca ana sayfadaki profilde: sohbet basliginda ve ust cubukta yok', () => {
  const h = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8'), at = h.indexOf('id="chan_now"');
  assert.ok(!h.includes('bot_chan')); assert.equal(h.split('id="chan_now"').length, 2);
  assert.ok(at > h.indexOf('data-pane="home"') && at < h.indexOf('id="all_box"'));
});
