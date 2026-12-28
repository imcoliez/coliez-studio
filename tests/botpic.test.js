// Sohbete gorsel atma: kucultme, secme, temizlik ve modele giden mesaj
const test = require('node:test'), assert = require('node:assert');
const P = require('../js/botpic.js'), B = require('../js/bot-core.js');

test('big pictures are scaled down, small ones are left alone', () => {
  assert.deepStrictEqual(P.fit(3840, 2160), [1280, 720]);
  assert.deepStrictEqual(P.fit(1080, 1920), [720, 1280]);
  assert.deepStrictEqual(P.fit(200, 100), [200, 100]);
  assert.deepStrictEqual(P.fit(90000, 3), [1280, 1]);
});
test('only real pictures are taken', () => {
  assert.strictEqual(P.pick([{ type: 'text/plain' }, { type: 'image/svg+xml' }]), null);
  assert.strictEqual(P.pick([{ type: 'text/plain' }, { type: 'image/png', n: 1 }]).n, 1);
  assert.strictEqual(P.pick(null), null);
});
test('cleaning only removes our own pictures no chat uses', () => {
  assert.deepStrictEqual(P.orphans(['resim_a1.jpg', 'resim_b2.jpg', 'tatil.jpg', 'soru_x.json'], '{"pic":"resim_a1.jpg"}'), ['resim_b2.jpg']);
});
test('only the newest recent picture goes to the model', () => {
  const file = (n) => 'C:/x/' + n, u = (content, pic) => Object.assign({ role: 'user', content }, pic ? { pic } : {}), a = { role: 'assistant', content: 'tamam' };
  let r = B.recent([u('bak', 'resim_a.jpg'), a, u('bu nasıl', 'resim_b.jpg'), a, u('peki yazısı')], file);
  assert.deepStrictEqual(r.map((m) => m.pic || ''), ['', '', 'C:/x/resim_b.jpg', '', '']);
  r = B.recent([u('bak', 'resim_a.jpg'), a, u('1'), a, u('2'), a, u('3'), a, u('4')], file);
  assert.ok(r.every((m) => !m.pic));
  assert.ok(B.recent([u('bak', 'resim_a.jpg')], () => '').every((m) => !('pic' in m)));
});
