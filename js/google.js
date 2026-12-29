// Google ile giris ve kisinin kendi Drive'indaki gizli uygulama klasoru. Sunucumuz yoktur: panel dogrudan Google ile konusur.
// Sifre eklentiye hic girmez: giris kisinin kendi tarayicisinda yapilir, donus yalnizca bu bilgisayardaki gecici kapiya gelir (PKCE).
(function (root) {
  'use strict';
  const DRIVE = 'https://www.googleapis.com/auth/drive.appdata', YOUTUBE = 'https://www.googleapis.com/auth/youtube.readonly';
  const AUTH = 'https://accounts.google.com/o/oauth2/v2/auth', TOKEN = 'https://oauth2.googleapis.com/token', REVOKE = 'https://oauth2.googleapis.com/revoke';
  const FILES = 'https://www.googleapis.com/drive/v3/files', UPLOAD = 'https://www.googleapis.com/upload/drive/v3/files', CHANNELS = 'https://www.googleapis.com/youtube/v3/channels';
  const NAME = 'coliez-studio.json', WAIT_MS = 300000, TIMEOUT = 30000, MAX_BYTES = 16 * 1048576, EARLY_S = 60;
  const ID = /^\d+-[a-z0-9]+\.apps\.googleusercontent\.com$/;
  const form = (o) => Object.keys(o).map((k) => `${encodeURIComponent(k)}=${encodeURIComponent(o[k])}`).join('&');
  const json = (s) => { try { return JSON.parse(s); } catch (e) { return null; } };
  const fault = (code, detail) => Object.assign(new Error(detail || code), { code });
  const b64 = (b) => b.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

  // send(method, url, headers, body) -> {status, text}; open(url): varsayilan tarayici
  function make({ id, send, open, http, crypto, page, wait }) {
    const auth = (t) => ({ Authorization: 'Bearer ' + t });
    async function ask(method, url, headers, body) {
      const r = await send(method, url, headers || {}, body);
      if (r.status >= 200 && r.status < 300) return r.text;
      const d = json(r.text), e = d && d.error, why = (e && e.errors && e.errors[0] && e.errors[0].reason) || (typeof e === 'string' ? e : '') || '';
      throw fault(why === 'invalid_grant' ? 'bitti' : r.status === 401 ? 'yetki' : /quotaExceeded/i.test(why) && /storage/i.test(why) ? 'dolu' : 'google', `Google ${r.status} ${why}`.trim());
    }
    const token = async (o) => {
      const d = json(await ask('POST', TOKEN, { 'Content-Type': 'application/x-www-form-urlencoded' }, form(Object.assign({ client_id: id }, o))));
      if (!d || typeof d.access_token !== 'string') throw fault('google', 'Google: token');
      return { access: d.access_token, refresh: d.refresh_token || '', until: Date.now() + (Math.max(0, +d.expires_in || 0) - EARLY_S) * 1000, scope: String(d.scope || '') };
    };
    let live = null;   // suren giris
    function login(scopes) {
      if (live) live.stop();
      return new Promise((ok, no) => {
        const verifier = b64(crypto.randomBytes(48)), state = b64(crypto.randomBytes(24)); let done = false, back = '', limit = 0;
        const srv = http.createServer((q, r) => {
          const u = new URL(q.url, 'http://127.0.0.1'), code = u.searchParams.get('code'), err = u.searchParams.get('error');
          if (u.pathname !== '/' || (!code && !err) || u.searchParams.get('state') !== state) { r.writeHead(404, { Connection: 'close' }); r.end(); return; }   // baska bir programin ya da sayfanin istegi
          r.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', Connection: 'close' });
          r.end(page(!err));
          if (err) return end(fault(err === 'access_denied' ? 'vazgecti' : 'google', err));
          token({ grant_type: 'authorization_code', code, code_verifier: verifier, redirect_uri: back }).then((t) => end(null, t), end);
        });
        const end = (e, t) => { if (done) return; done = true; clearTimeout(limit); srv.close(); live = null; if (e) no(e); else ok(t); };
        live = { stop: () => end(fault('vazgecti')) };
        srv.on('error', () => end(fault('kapi')));
        srv.listen(0, '127.0.0.1', () => {
          back = `http://127.0.0.1:${srv.address().port}`;
          limit = setTimeout(() => end(fault('gecikti')), wait || WAIT_MS);
          try { open(`${AUTH}?${form({ client_id: id, redirect_uri: back, response_type: 'code', scope: scopes.join(' '), state, code_challenge: b64(crypto.createHash('sha256').update(verifier).digest()), code_challenge_method: 'S256', access_type: 'offline', prompt: 'consent select_account' })}`); } catch (e) { end(e); }
        });
      });
    }
    const cancel = () => { if (live) live.stop(); };
    const refresh = (r) => token({ grant_type: 'refresh_token', refresh_token: r });
    const revoke = (r) => ask('POST', REVOKE, { 'Content-Type': 'application/x-www-form-urlencoded' }, form({ token: r }));
    // Hesabin YouTube kanali; yoksa null
    async function channel(t) {
      const d = json(await ask('GET', `${CHANNELS}?part=snippet,statistics&mine=true&maxResults=1`, auth(t))), c = d && d.items && d.items[0];
      if (!c || !/^UC[\w-]{22}$/.test(c.id)) return null;
      const s = c.snippet || {}, n = c.statistics || {}, kulp = /^@[^\s/?#<>"']{1,100}$/.test(s.customUrl || '') ? s.customUrl : '';
      return { id: c.id, ad: String(s.title || '').slice(0, 200), kulp, abone: n.hiddenSubscriberCount || !/^\d+$/.test(n.subscriberCount || '') ? null : +n.subscriberCount, resim: '' };
    }
    async function find(t) {
      const d = json(await ask('GET', `${FILES}?${form({ spaces: 'appDataFolder', q: `name = '${NAME}' and trashed = false`, orderBy: 'modifiedTime desc', fields: 'files(id,md5Checksum,modifiedTime)' })}`, auth(t)));
      if (!d || !Array.isArray(d.files)) throw fault('google', 'Google: files');
      const f = d.files[0];
      return f && /^[\w-]+$/.test(f.id) ? { id: f.id, md5: String(f.md5Checksum || ''), t: f.modifiedTime } : null;
    }
    const read = (t, fid) => ask('GET', `${FILES}/${fid}?alt=media`, auth(t));
    // fid bossa yeni dosya acilir -> {id, md5}
    async function write(t, fid, text) {
      const cut = 'coliez' + crypto.randomBytes(16).toString('hex'), head = JSON.stringify(fid ? {} : { name: NAME, parents: ['appDataFolder'] });
      const body = `--${cut}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${head}\r\n--${cut}\r\nContent-Type: application/json\r\n\r\n${text}\r\n--${cut}--`;
      const d = json(await ask(fid ? 'PATCH' : 'POST', `${UPLOAD}${fid ? '/' + fid : ''}?uploadType=multipart&fields=id,md5Checksum`, Object.assign({ 'Content-Type': `multipart/related; boundary=${cut}` }, auth(t)), body));
      if (!d || !d.id) throw fault('google', 'Google: write');
      return { id: d.id, md5: String(d.md5Checksum || '') };
    }
    // Ikinci hesaptaki kopya: oradaki dosyayi en son biz yazmadiysak dokunulmaz (o hesapla baska bilgisayar calisiyor olabilir) -> null
    async function mirror(t, md5, text) {
      const f = await find(t);
      return f && f.md5 !== md5 ? null : write(t, f ? f.id : '', text);
    }
    const erase = (t, fid) => ask('DELETE', `${FILES}/${fid}`, auth(t));
    return { login, cancel, refresh, revoke, channel, find, read, write, mirror, erase };
  }

  // Yalnizca Google adreslerine gider
  function sender(https) {
    return (method, url, headers, body) => new Promise((ok, no) => {
      const u = new URL(url);
      if (u.protocol !== 'https:' || !/^(?:www|oauth2)\.googleapis\.com$/.test(u.hostname)) return no(fault('google', 'adres'));
      const data = body == null ? null : Buffer.from(body, 'utf8'); let req = null;
      const fail = () => { clearTimeout(limit); if (req) req.destroy(); no(fault('internet')); }, limit = setTimeout(fail, TIMEOUT);
      req = https.request({ method, hostname: u.hostname, path: u.pathname + u.search, headers: Object.assign({}, headers, data ? { 'Content-Length': data.length } : method === 'POST' ? { 'Content-Length': 0 } : {}) }, (r) => {
        const parts = []; let size = 0;
        r.on('data', (d) => { size += d.length; if (size > MAX_BYTES) fail(); else parts.push(d); });
        r.on('error', fail); r.on('aborted', fail);
        r.on('end', () => { clearTimeout(limit); ok({ status: r.statusCode, text: Buffer.concat(parts).toString('utf8') }); });
      });
      req.on('error', fail);
      if (data) req.write(data);
      req.end();
    });
  }
  const api = { make, sender, ID, DRIVE, YOUTUBE, NAME };
  root.ACGOOGLE = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
