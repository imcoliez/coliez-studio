const test = require('node:test'), assert = require('node:assert/strict'), Q = require('../js/botquick.js');
test('greetings and thanks are answered at once, in the language they were written in', () => {
  for (const q of ['selam', 'Selam naber?', 'selam aga', 'naber', 'NASILSIN', 'günaydın', 'iyi geceler', 'sağ ol', 'canım sıkıldı komik bi şey söyle', 'fıkra anlat', 'beni güldür', 'teşekkürler aga', 'eyvallah']) assert.ok(Q.reply(q, 'tr', 0.3), q);
  for (const q of ['hi', 'Hello!', 'thank you', 'good night']) assert.match(Q.reply(q, 'en', 0.3), /^[\x20-\x7e]+$/, q);
});
test('anything with a real question or request goes to the model', () => {
  for (const q of ['', 'selam 10 kapak yap', 'naber warband oynadın mı', 'teşekkürler ama yanlış yazdın', 'premiere çöktü', 'canım sıkıldı', 'komik bir başlık yaz', 'hi make 5 shorts', 'sa bu video kaç dakika']) assert.equal(Q.reply(q, 'tr', 0), '', q);
});
test('the same reply never comes twice in a row, no line insults or swears', () => {
  let old = '';
  for (let i = 0; i < 60; i++) { const r = Q.reply('selam', 'tr', (i * 0.37) % 1); assert.notEqual(r, old); old = r; }
  for (const s of Q.SETS) for (const [a, b] of s.say) { assert.ok(a && b); assert.ok(!/salak|aptal|gerizekal|\p{Extended_Pictographic}/iu.test(a), a); }
});

test('who made you, links and contact are answered at once with the right buttons', () => {
  const keys = (q, after) => { const r = Q.about(q, 'tr', after); return r ? r.keys.join() : null; };
  const all = 'bynogame,youtube,discord,instagram';
  for (const q of ['seni kim yaptı', 'Seni kim yapti aga?', 'seni kim yazdı', 'yapımcın kim', 'yapimcin kim', 'coliez kim', "Coliez kimdir?", 'bu programı kim yazdı', 'bu eklentiyi kim geliştirdi', "Coliez Studio'yu kim yaptı", 'kim yaptı seni', 'who made you', 'Who created this app?', 'who is your developer', 'who is coliez']) assert.equal(keys(q), all, q);
  for (const q of ['sen kimsin', 'kimsin', 'sen kimsn', 'adın ne', 'who are you', "what's your name", 'kendini tanıt', 'seni neden yaptı']) assert.equal(keys(q), all, q);   // tanitimda butun baglantilar
  for (const q of ['youtube kanalı ne', 'youtube kanalin ne', 'kanalın ne', 'senin kanalın', 'coliez kanalı', "Coliez'in kanalı ne", 'yapımcının kanalı', 'yapimcinin youtube kanali', 'youtube', "what's your youtube channel", "coliez's youtube"]) assert.equal(keys(q), 'youtube', q);
  for (const q of ['instagramı var mı', 'instagram', 'insta adresin ne', 'do you have instagram', 'senin instagramın']) assert.equal(keys(q), 'instagram', q);
  for (const q of ['discord', 'discord linki ver', 'diskord', 'discord sunucun var mı', 'discord kanalın']) assert.equal(keys(q), 'discord', q);
  for (const q of ['nereden bağış yaparım', 'nereden destek yaparım', 'bağış', 'sana nasıl destek olurum', 'bagis yapmak istiyorum', 'bynogame', 'how can I support you', 'where can i donate']) assert.equal(keys(q), 'bynogame', q);
  for (const q of ['iletişim', 'iletisim bilgileri', "Coliez'e nasıl ulaşırım", 'how can i contact you']) assert.equal(keys(q), 'discord,instagram', q);
  for (const q of ['sosyal medya hesapların', 'linklerin', "Coliez'in linkleri", 'your links']) assert.equal(keys(q), all, q);
  assert.equal(keys('discord ve instagram'), 'discord,instagram');
  assert.equal(keys('hepsini ver', true), all);
  assert.equal(keys('hepsini ver', false), null);
  for (const q of ["Coliez'in e-postası ne", 'yapımcının gerçek adı ne', 'coliez kaç yaşında', 'senin mail adresin', "what's your real name", 'coliez nereli']) { const r = Q.about(q, 'tr'); assert.equal(r.keys.join(), 'discord,instagram', q); assert.match(r.text, /bilmiyorum|do not know/, q); }
});
test('the person\'s own channel and ordinary requests are not about the maker', () => {
  for (const q of ['', 'kanalım', 'benim kanalım', 'kanalımın abonesi kaç', 'kanalımın youtube linki', 'videolarım', 'benim youtube kanalım ne', "what's my youtube channel", 'kanalım Coliez, abonem kaç', 'kanalıma bakıp fikir ver', 'kanalımı bağla Coliez', 'kanal ekle', 'diğer kanala geç', 'discord botu nasıl yapılır', 'instagram hesabı nasıl açılır', 'youtube için başlık öner', 'bu videoyu kim kazandı', 'bana destek olur musun', 'nasıl destek olursun', 'link ver', 'linkleri ver', 'kaynak ver', 'warband kim yaptı', '10 kapak yap', 'iletişim becerimi nasıl geliştiririm', 'abonem kaç', 'adresi ne']) assert.equal(Q.about(q, 'tr'), null, q);
});
test('identity answers are short, in both languages, without emoji and without an address in the text', () => {
  for (const [q, lang] of [['seni kim yaptı', 'tr'], ['who made you', 'tr'], ['discord', 'en'], ['nereden bağış yaparım', 'tr']]) {
    const t = Q.about(q, lang).text;
    assert.ok(t.length < 420 && !/https?:|bağış|\p{Extended_Pictographic}/u.test(t), t);
  }
  assert.match(Q.about('who made you', 'tr').text, /^Coliez made/);
  assert.match(Q.about('discord', 'en').text, /Discord server/);
  assert.match(Q.about('yapımcın kim', 'en').text, /Coliez yaptı/);
});

test('why was it made: the real story of the maker and a thank you, in both languages', () => {
  const Q = require('../js/botquick.js');
  for (const q of ['seni neden yaptı', 'Coliez seni niye yaptı?', 'bu uygulama ne sebeple yapıldı', 'neden ücretsiz', 'coliez studio neden yapıldı', 'Coliez\'i anlat', 'hikayen ne']) {
    const a = Q.about(q, 'tr', false);
    assert.ok(a && /teşekkürler Coliez/.test(a.text) && /ücretsiz/.test(a.text), q);
  }
  assert.match(Q.about('why were you made', 'en', false).text, /thank you, Coliez/);
  for (const q of ['seni kim yaptı', 'seni yapan adam nasıl biri', 'yapımcın nasıl biri']) assert.match(Q.about(q, 'tr', false).text, /iyi ki geliştirdin/);
  for (const q of ['neden yapmadın', 'bunu neden yaptın', 'kanalımı neden yaptım', 'altyazıyı neden yanlış yazdın', 'videom neden izlenmiyor']) assert.strictEqual((Q.about(q, 'tr', false) || {}).text, undefined, q);
});
