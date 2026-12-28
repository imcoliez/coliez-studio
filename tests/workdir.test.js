const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path');
const { workFolder } = require('../js/workdir.js');
function docs(t) { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'coliez-test-')); t.after(() => fs.rmSync(d, { recursive: true, force: true })); return d; }
const put = (d, ...p) => { const f = path.join(d, ...p); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, p[p.length - 1]); return f; };

test('eski klasör yeni ada taşınır, projelerin eski yolu çalışmaya devam eder, ikinci açılış bir şey değiştirmez', (t) => {
  const d = docs(t), mov = put(d, 'ColiezAutoCut', 'sansur_sesleri', 'a.wav'), hidden = [];
  put(d, 'Coliez Studio', 'kurulum_log.txt');   // kurulum programi once yazmis
  for (let i = 0; i < 2; i++) assert.equal(workFolder(fs, path, d, (p) => hidden.push(p)), path.join(d, 'Coliez Studio'));
  assert.ok(fs.existsSync(path.join(d, 'Coliez Studio', 'sansur_sesleri', 'a.wav')));
  assert.equal(fs.readFileSync(mov, 'utf8'), 'a.wav');
  assert.ok(fs.lstatSync(path.join(d, 'ColiezAutoCut')).isSymbolicLink());
  assert.ok(fs.existsSync(path.join(d, 'Coliez Studio', 'kurulum_log.txt')));
  assert.deepEqual(hidden, [path.join(d, 'ColiezAutoCut')]);
});
test('yeni kullanıcıda doğrudan yeni ad kullanılır, eski ad hiç oluşmaz', (t) => {
  const d = docs(t);
  assert.equal(workFolder(fs, path, d), path.join(d, 'Coliez Studio')); assert.deepEqual(fs.readdirSync(d), []);
});
test('taşınamazsa ya da bağlantı kurulamazsa eski klasör olduğu gibi kullanılır', (t) => {
  const d = docs(t), old = path.join(d, 'ColiezAutoCut'), no = () => { throw new Error('EPERM'); };
  put(d, 'ColiezAutoCut', 'log.txt');
  assert.equal(workFolder(Object.assign({}, fs, { renameSync: no }), path, d), old);
  assert.equal(workFolder(Object.assign({}, fs, { symlinkSync: no }), path, d), old);
  assert.ok(fs.existsSync(path.join(old, 'log.txt'))); assert.equal(fs.existsSync(path.join(d, 'Coliez Studio')), false);
});
