// Coliez Studio - ACIKLAMA AYARI: sablon metnini ac/kapa dugmeleri ve kutularla duzenler (kod yazmak gerekmez).
// Kaynak yine sablon metnidir (#m_tpl): parse -> parcalar, build -> ayni metin. Birebir geri kurulamayan elle yazilmis
// sablon BOZULMAZ: kolay kurulum kapali kalir, metin oldugu gibi kullanilir. Test: tests/sablon.test.js
(function (root) {
  'use strict';
  const RULE = /^\s*[-=_*]{3,}\s*$/, LINE = '-------------------------------------', TEXT = '{ACIKLAMA}';
  const ORDER = ['bolum', 'pc', 'link', 'yazi', 'etiket'];
  const TITLES = { bolum: 'BÖLÜMLER', pc: 'SİSTEM BİLGİLERİM', link: 'İLETİŞİM BİLGİLERİM', etiket: 'ETİKETLER' };
  const PC = [['gpu', 'EKRAN KARTI', /^\s*EKRAN\s*KARTI?\s*:/i], ['board', 'ANA KART', /^\s*ANA\s*KART\s*:/i], ['cpu', 'İŞLEMCİ', /^\s*[İI]ŞLEMC[İI]\s*:/i], ['ram', 'RAM', /^\s*RAM\s*:/i]];
  const KNOWN = [
    { name: 'Instagram', rx: /nstagram/i, hint: 'Kullanıcı adın', url: 'https://www.instagram.com/' },
    { name: 'TikTok', rx: /tik ?tok/i, hint: 'Kullanıcı adın', url: 'https://www.tiktok.com/@' },
    { name: 'Discord', rx: /discord/i, hint: 'Davet linkin' },
    { name: 'Bağış', rx: /donate|ba[ğg][ıi]ş|destek/i, hint: 'Bağış linkin' },
    { name: 'İş birliği için', rx: /posta|mail|sponsor|[iİ]ş ?birli/i, hint: 'E-posta adresin' }];

  const kindOf = (title, body) => {
    const b = body.join('\n').trim();
    if (b === '{BOLUMLER}') return 'bolum';
    if (b === '{ETIKETLER}') return 'etiket';
    if (body.some((l) => PC.some((p) => p[2].test(l)))) return 'pc';
    return /[İIiı]LET[İIiı]Ş[İIiı]M|SOSYAL|BA[ĞG]LANTI|L[İIiı]NK|CONTACT/i.test(title) ? 'link' : 'yazi';
  };
  const rowOf = (l) => { const m = /^([^:/]{1,60}): (.*)$/.exec(l); return m ? { name: m[1], value: m[2] } : { name: '', value: l }; };
  const rowText = (r) => (r.name ? r.name + ': ' + r.value : r.value);

  function parse(tpl) {
    const text = String(tpl || '').replace(/\r/g, '').trim(), l = text.split('\n'), heads = [];
    for (let i = 0; i + 2 < l.length; i++) if (RULE.test(l[i]) && l[i + 1].trim() && !RULE.test(l[i + 1]) && !/[{}]/.test(l[i + 1]) && RULE.test(l[i + 2])) { heads.push(i); i += 2; }
    const intro = l.slice(0, heads.length ? heads[0] : l.length).join('\n'), cut = intro.split(TEXT);
    if (cut.length !== 2 || /\{(?:BOLUMLER|ETIKETLER)\}/.test(intro)) return null;
    const d = { before: cut[0], after: cut[1], parts: heads.map((h, i) => {
      const body = l.slice(h + 3, i + 1 < heads.length ? heads[i + 1] : l.length), kind = kindOf(l[h + 1], body);
      const p = { kind, title: l[h + 1], rules: [l[h], l[h + 2]], body };
      if (kind === 'link') p.rows = body.map(rowOf);
      return p;
    }) };
    const count = (k) => text.split(k).length - 1;
    if (count('{BOLUMLER}') !== d.parts.filter((p) => p.kind === 'bolum').length || count('{ETIKETLER}') !== d.parts.filter((p) => p.kind === 'etiket').length) return null;
    if (ORDER.some((k) => k !== 'yazi' && d.parts.filter((p) => p.kind === k).length > 1)) return null;
    return build(d) === text ? d : null;
  }
  function build(d) {
    const out = [d.before + TEXT + d.after];
    d.parts.forEach((p) => out.push(p.rules[0], p.title, p.rules[1], ...(p.rows ? p.rows.filter((r) => r.keep || r.value.trim() || !r.fresh).map(rowText) : p.body)));
    return out.join('\n').trim();
  }
  // Cizgisiz hali: basligin ustundeki ve altindaki cizgi kalkar, bolumler bos satirla ayrilir. Elle yazilmis sablona dokunulmaz.
  function plain(tpl) {
    const d = parse(tpl);
    if (!d) return String(tpl || '');
    return [build(Object.assign({}, d, { parts: [] }))].concat(d.parts.map((p) => build({ before: '', after: '', parts: [p] }).split('\n').slice(4).join('\n').trim()).map((body, i) => d.parts[i].title + '\n' + body)).join('\n\n');
  }
  const part = (d, kind) => d.parts.find((p) => p.kind === kind);
  // old: bu bolumun kapatilmadan onceki hali; kullanicinin kendi basligi, cizgisi ve satirlari aynen geri gelir
  function add(d, kind, body, old) {
    if (part(d, kind)) return part(d, kind);
    const p = old && old.kind === kind ? old : { kind, title: TITLES[kind], rules: [LINE, LINE], body: body || [kind === 'bolum' ? '{BOLUMLER}' : '{ETIKETLER}'] };
    if (kind === 'link' && !p.rows) { p.rows = []; p.body = []; }
    let at = d.parts.findIndex((q) => ORDER.indexOf(q.kind) > ORDER.indexOf(kind));
    if (at < 0) at = d.parts.length;
    d.parts.splice(at, 0, p);
    return p;
  }
  const drop = (d, kind) => { d.parts = d.parts.filter((p) => p.kind !== kind); };
  const pcRows = (info) => PC.filter(([k]) => info && info[k]).map(([k, label]) => label + ': ' + info[k]);

  // 'ad' ya da '@ad' yazana tam adresi kurar; hazir adres ve taninmayan yazi aynen kalir
  function tidyLink(name, value) {
    const v = String(value || '').trim(), k = KNOWN.find((x) => x.url && x.rx.test(name));
    return k && /^@?[\w.]{2,30}$/.test(v) && !k.rx.test(v) ? k.url + v.replace(/^@/, '') : v;
  }
  // Ekrandaki satirlar: sablonda olanlar kendi adiyla, olmayan bilinen yerler bos kutuyla
  function linkRows(d) {
    const p = part(d, 'link'), have = p ? p.rows : [];
    return have.concat(KNOWN.filter((k) => !have.some((r) => k.rx.test(r.name))).map((k) => ({ name: k.name, value: '', fresh: true })));
  }
  function setLink(d, row, value) {
    row.value = value;
    let p = part(d, 'link');
    if (value.trim() && (!p || !p.rows.includes(row))) { p = p || add(d, 'link'); p.rows.push(row); }
    if (p && !value.trim()) p.rows = p.rows.filter((r) => r !== row);
    if (p && !p.rows.length) drop(d, 'link');
  }
  const SAMPLE = { ACIKLAMA: 'Bu videoda neler olduğunu Chat Coliez buraya kendisi yazar.', BOLUMLER: '0:00 Başlangıç\n2:10 Eve giriyoruz\n5:45 Kaçış', ETIKETLER: '#oyun #komik', BASLIK: 'Videonun başlığı' };
  const preview = (tpl, T) => String(tpl || '').replace(/\r/g, '').replace(/\{(ACIKLAMA|BOLUMLER|ETIKETLER|BASLIK)\}/g, (m, k) => (T || String)(SAMPLE[k]));

  // o: { T, get(): sablon, set(metin), base: varsayilan sablon, lines: { get, set } (cizgi olsun mu), kept: { get, set } (kapatilan bolumler, metin), old: { get, set }, readPc(), log }
  function mount(box, o) {
    const doc = box.ownerDocument, T = o.T;
    const el = (tag, cls, text) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
    let d = null, look = null, own = false;
    const show = () => {
      if (!look) return;
      look.textContent = '';
      preview(o.lines.get() ? o.get() : plain(o.get()), T).split('\n').forEach((l) => look.appendChild(el('div', RULE.test(l) ? 'cizgi' : '', RULE.test(l) ? '' : l || '\u00a0')));
    };
    const kept = () => { try { return JSON.parse(o.kept.get()) || {}; } catch (e) { return {}; } };
    const off = (kind) => { const p = part(d, kind); if (p) o.kept.set(JSON.stringify(Object.assign(kept(), { [kind]: p }))); drop(d, kind); save(); };
    const save = () => { own = true; try { o.set(build(d)); } finally { own = false; } show(); };
    function step(title, hint, on, change) {
      const l = el('label', 'ac-satir'), c = el('input'), s = el('span'); c.type = 'checkbox'; c.checked = on;
      s.append(el('b', '', T(title)), el('small', '', T(hint))); l.append(s, c); c.onchange = () => change(c.checked, c); return l;
    }
    const button = (text, fn) => { const b = el('button', 'sec', T(text)); b.type = 'button'; b.onclick = fn; return b; };
    function field(name, value, hint, change, done) {
      const r = el('label', 'ac-kutu'), i = el('input'); i.type = 'text'; i.value = value; i.placeholder = hint ? T(hint) : '';
      i.oninput = () => change(i.value); i.onchange = () => { if (done) i.value = done(i.value); };
      r.append(el('span', '', name), i); return r;
    }
    function draw() {
      if (own) return;
      d = parse(o.get()); box.textContent = '';
      if (!d) {
        box.append(el('div', 'hint', T('Kendi yazdığın şablon kullanılıyor. İstersen düğmelerle kurulana geçebilirsin, yazdığın saklanır.')), button('Kolay kuruluma geç', () => { o.old.set(o.get()); o.set(o.base); draw(); }));
      } else {
        box.append(el('div', 'hint', T('İstediklerini aç, kutuları bir kez doldur. Her videonun açıklaması böyle hazırlanır.')));
        const auto = (kind, title, hint) => step(title, hint, !!part(d, kind), (on) => { if (on) { add(d, kind, null, kept()[kind]); save(); } else off(kind); });
        box.append(auto('bolum', 'Bölümler', 'Hangi dakikada ne olduğu, kendiliğinden yazılır'));
        box.append(step('Bilgisayarımın özellikleri', 'Açınca kendiliğinden okunur', !!part(d, 'pc'), async (on, c) => {
          if (!on) { off('pc'); draw(); return; }
          if (kept().pc) { add(d, 'pc', null, kept().pc); save(); draw(); return; }
          c.disabled = true;
          const at = d;
          try { const rows = pcRows(await o.readPc()); if (!rows.length) throw new Error('0'); if (at === d) { add(d, 'pc', rows); save(); } } catch (e) { o.log('⚠ ' + T('Bilgisayar bilgileri okunamadı') + ': ' + e.message); }
          draw();
        }));
        const pc = part(d, 'pc');
        if (pc) pc.body.forEach((l, i) => { const r = rowOf(l); if (r.name) box.append(field(r.name, r.value, '', (v) => { r.value = v; pc.body[i] = rowText(r); save(); })); });
        box.append(el('b', 'ac-bas', T('Bağlantıların')), el('div', 'hint', T('Boş bıraktığın yazılmaz.')));
        linkRows(d).forEach((r) => {
          const k = KNOWN.find((x) => x.rx.test(r.name));
          box.append(field(r.name ? (r.fresh ? T(r.name) : r.name) : T('Diğer'), r.value, k && k.hint, (v) => { setLink(d, r, v); save(); }, (v) => { const t = tidyLink(r.name, v); if (t !== v) { setLink(d, r, t); save(); } return t; }));
        });
        box.append(auto('etiket', 'Etiketler', 'Videonun bulunmasını kolaylaştırır, kendiliğinden yazılır'), step('Aralara çizgi koy', 'Başlıkların altına ve üstüne', o.lines.get(), (on) => { o.lines.set(on); show(); }));
        box.append(el('b', 'ac-bas', T('Eklemek istediğin yazı')));
        const note = el('textarea'); note.rows = 2; note.placeholder = T('Örnek: Beğenmeyi ve abone olmayı unutma!'); note.value = d.after.replace(/^\n+/, '');
        note.oninput = () => { d.after = note.value.trim() ? '\n\n' + note.value.replace(/[{}]/g, '').trim() : ''; save(); };
        box.append(note);
        if (o.old.get()) box.append(button('Eski şablonuma dön', () => { const was = o.old.get(); o.old.set(''); o.set(was); draw(); }));
      }
      look = el('div', 'ac-onizle');
      box.append(el('b', 'ac-bas', T('Açıklaman böyle görünecek')), look); show();
    }
    draw();
    return { draw };
  }

  const api = { parse, build, plain, add, drop, part, pcRows, tidyLink, linkRows, setLink, preview, mount };
  root.ACSABLON = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
