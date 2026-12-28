'use strict';
// Bir dosyadaki yazim hatasi (ayni adin iki kez tanimlanmasi gibi) o ekrani komple bosaltir: butun panel dosyalari okunabilir olmali
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const dir = path.join(__dirname, '../js');
test('butun js dosyalari okunur', () => {
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.js'))) assert.doesNotThrow(() => new vm.Script(fs.readFileSync(path.join(dir, f), 'utf8'), { filename: f }), f);
});
