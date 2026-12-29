'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const { needed, mayskip } = require('../js/karsila.js');
const ls = (o) => ({ getItem: (k) => (k in o ? o[k] : null) });
test('ilk acilista yalnizca YouTube kanali sorulur; bagli olan bir daha gormez', () => {
  assert.equal(needed(ls({})), true); assert.equal(needed(ls({ coliez_channel_info: '{}' })), false);
  assert.equal(needed(ls({ coliez_channel: '@eski' })), false);
  assert.equal(mayskip(false, 'x'), false, 'kanal zorunlu'); assert.equal(mayskip(true, ' '), false); assert.equal(mayskip(true, '@ad'), true, 'internet yoksa kapida kalinmaz');
});
test('Google girisi geri gelmez', () => {
  const kok = path.join(__dirname, '..'), html = fs.readFileSync(path.join(kok, 'index.html'), 'utf8');
  assert.ok(!/Google ile giriş|js\/hesap\.js|js\/google\.js/.test(html)); assert.ok(/id="v_channel"/.test(html) && /id="k_kapi"/.test(html));
});
