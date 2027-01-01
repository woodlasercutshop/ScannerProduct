// Сервер витрины: страницы, вид сайта, вход владельца, картинки, переписка с посетителями.
// База: PostgreSQL через файл-сокет. Картинки: папка на диске. Наружу сервер ничего не отправляет.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import zlib from 'node:zlib'; import { promisify } from 'node:util';
import postgres from 'postgres';
import { clean, pub, pics } from '../site/js/shape.js'; import { SEED } from '../site/js/seed.js'; import { today, current, theme } from '../site/js/holidays.js'; import { HIDDEN } from './private.mjs';
const E = process.env, WWW = E.SHOP_WWW, SOCK = E.SHOP_SOCK, FILES = E.SHOP_FILES, br = promisify(zlib.brotliCompress), gz = promisify(zlib.gzip), scrypt = promisify(crypto.scrypt), PACK = new Map();
const sql = postgres({ host: E.SHOP_PGHOST || '/var/run/postgresql', port: +E.SHOP_PGPORT || 5432, database: E.SHOP_DB, username: E.SHOP_DB, onnotice: () => {}, max: 6, idle_timeout: 120, connection: { statement_timeout: 15000 } });
const MIME = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json; charset=utf-8', webmanifest: 'application/manifest+json; charset=utf-8', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', woff2: 'font/woff2', txt: 'text/plain; charset=utf-8' };
const BASE = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin', 'X-Frame-Options': 'SAMEORIGIN' }, KEEP = 30, COOKIE = 'vitrina_in';
const sha = x => crypto.createHash('sha256').update(x).digest('hex'), str = (x, n) => typeof x === 'string' ? x.replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, '').trim().slice(0, n) : '';
class Bad extends Error { constructor(s, m) { super(m); this.status = s; } }
let LIVE = false, SITE = null;      // SITE: {v, full, pub, day}
const START = clean({ ...SEED, apps: [...SEED.apps, ...HIDDEN] });
async function site() {
  const d = today(); if (!SITE) { const [r] = await sql`select v, body from vit.site order by v desc limit 1`; SITE = { v: r?.v || 0, full: r ? clean(r.body) : START, day: '' }; }
  if (SITE.day !== d) { SITE.pub = pub(SITE.full, d); SITE.day = d; } return SITE;
}
// ---------- защита от перебора и спама ----------
const HITS = new Map(); setInterval(() => { const n = Date.now(); for (const [k, v] of HITS) if (v.end < n) HITS.delete(k); }, 60000).unref();
const hits = (k, max, ms) => { const n = Date.now(); let v = HITS.get(k); if (!v || v.end < n) HITS.set(k, v = { n: 0, end: n + ms }); return ++v.n <= max; };
const full = (k, max) => { const v = HITS.get(k); return v && v.end > Date.now() && v.n >= max; };
// ---------- вход владельца ----------
const cookie = q => new RegExp('(?:^|;\\s*)' + COOKIE + '=([\\w-]{43})(?:;|$)').exec(q.headers.cookie || '')?.[1];
async function owner(q) { const t = cookie(q); if (!t) throw new Bad(401, 'auth'); const [r] = await sql`select 1 from vit.sess s join vit.owner o on o.ver = s.ver where s.hash = ${sha(t)} and s.until > now()`; if (!r) throw new Bad(401, 'auth'); }
async function right(p, h) { const [, salt, want] = h.split('$'); const got = await scrypt(p.normalize('NFC'), Buffer.from(salt, 'base64url'), 32, { N: 32768, r: 8, p: 3, maxmem: 80 << 20 }), w = Buffer.from(want, 'base64url'); return w.length === got.length && crypto.timingSafeEqual(w, got); }
const setCookie = (v, age) => ({ 'Set-Cookie': `${COOKIE}=${v}; Path=/Vitrina/; Max-Age=${age}; HttpOnly; Secure; SameSite=Strict` });
// ---------- картинки ----------
const kind = b => b.length > 12 && b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP' ? 'webp' : b.length > 8 && b.readUInt32BE(0) === 0x89504e47 ? 'png' : b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff ? 'jpg' : '';
// Картинка не нужна ни одной сохранённой версии и старше двух дней: файл удаляется.
async function sweep() { const used = new Set(); for (const r of await sql`select body from vit.site`) for (const f of pics(r.body)) used.add(f.slice(6)); for (const f of await fs.promises.readdir(FILES)) { if (!/^[0-9a-f]{32}\.\w+$/.test(f) || used.has(f)) continue; const p = path.join(FILES, f), s = await fs.promises.stat(p); if (Date.now() - s.mtimeMs > 1728e5) await fs.promises.rm(p, { force: true }); } }
const KEY = x => { if (!/^[0-9a-f]{48}$/.test(x || '')) throw new Bad(400, 'bad'); return sha(x); };
const news = async () => (await sql`select count(*)::int n from vit.chat c where exists (select 1 from vit.msg m where m.chat = c.id and m.w = 'me' and m.id > c.seen)`)[0].n;
// ---------- запросы ----------
const API = {
  content: async () => { const s = await site(); return { v: s.v, site: s.pub }; },
  // Посетитель: вопрос боту и ответ бота, или сообщение владельцу.
  say: async (b, c) => {
    const s = await site(), k = KEY(b.key), t = str(b.t, 1000), a = str(b.b, 2000); if (!t || !s.full.bot.on) throw new Bad(400, 'bad'); if (b.need && !s.full.bot.ask) throw new Bad(400, 'bad');
    if (!hits('say' + c.ip, 20, 60000) || !hits('day' + c.ip, 300, 864e5) || !hits('all', 6000, 864e5)) throw new Bad(429, 'many');
    await sql.begin(async q => {
      const [r] = await q`insert into vit.chat(key, lang) values (${k}, ${b.lang === 'kk' ? 'kk' : 'ru'}) on conflict (key) do update set lang = excluded.lang, at = now() returning id, (select count(*)::int from vit.msg m where m.chat = vit.chat.id) n`;
      if (r.n > 600) throw new Bad(429, 'many'); if (b.need) await q`update vit.chat set need = true, name = coalesce(nullif(${str(b.name, 60)}, ''), name), contact = coalesce(nullif(${str(b.contact, 80)}, ''), contact) where id = ${r.id}`;
      await q`insert into vit.msg(chat, w, t) values (${r.id}, 'me', ${t})`; if (a && !b.need) await q`insert into vit.msg(chat, w, t) values (${r.id}, 'bot', ${a})`;
    }); return { ok: true };
  },
  // Посетитель получает только ответы владельца в своей переписке.
  chat: async (b, c) => { if (!hits('poll' + c.ip, 90, 60000)) throw new Bad(429, 'many'); const n = Number.isSafeInteger(b.after) && b.after > 0 ? b.after : 0; return { list: (await sql`select m.id::float8 id, m.t from vit.msg m join vit.chat c on c.id = m.chat where c.key = ${KEY(b.key)} and m.w = 'own' and m.id > ${n} order by m.id limit 50`).map(x => ({ id: x.id, t: x.t })) }; },
  login: async (b, c) => {
    const [o] = await sql`select hash, ver from vit.owner`; if (!o) throw new Bad(409, 'nopass'); if (full('in' + c.ip, 5) || full('in', 60)) throw new Bad(429, 'wait');
    const p = typeof b.p === 'string' ? b.p.trim().slice(0, 200) : ''; hits('in' + c.ip, 5, 9e5); hits('in', 60, 9e5); if (!p || !await right(p, o.hash)) throw new Bad(403, 'pass'); HITS.delete('in' + c.ip);
    const t = crypto.randomBytes(32).toString('base64url'); await sql`delete from vit.sess where until < now() or ver <> ${o.ver}`; await sql`insert into vit.sess values (${sha(t)}, ${o.ver}, now() + interval '30 days')`; c.head = setCookie(t, 2592000); return { ok: true };
  },
  'owner/logout': async (b, c) => { await sql`delete from vit.sess where hash = ${sha(cookie(c.q))}`; c.head = setCookie('', 0); return { ok: true }; },
  'owner/site': async () => { const s = await site(); return { v: s.v, site: s.full, unread: await news() }; },
  'owner/publish': async b => {
    const n = clean(b.site); for (const f of pics(n)) try { await fs.promises.access(path.join(FILES, f.slice(6))); } catch { throw new Bad(400, 'bad'); }
    const v = await sql.begin(async q => { await q`select pg_advisory_xact_lock(77)`; const [l] = await q`select coalesce(max(v), 0) v from vit.site`; if (!b.force && l.v !== b.v) throw new Bad(409, 'old'); const [r] = await q`insert into vit.site(body) values (${q.json(n)}) returning v`; await q`delete from vit.site where v in (select v from vit.site order by v desc offset ${KEEP})`; return r.v; });
    SITE = null; sweep().catch(e => console.error('Картинки:', e.message)); return { v, site: n };
  },
  'owner/versions': async () => ({ list: await sql`select v, at from vit.site order by v desc` }),
  'owner/version': async b => { const [r] = await sql`select body from vit.site where v = ${Number.isInteger(b.v) ? b.v : 0}`; if (!r) throw new Bad(404, 'bad'); return { site: clean(r.body) }; },
  'owner/chats': async () => ({ unread: await news(), list: (await sql`select c.id, c.name, c.need, c.at, l.t "last", coalesce((select max(m.id) from vit.msg m where m.chat = c.id and m.w = 'me'), 0) > c.seen unread from vit.chat c join lateral (select t from vit.msg m where m.chat = c.id and m.w <> 'bot' order by id desc limit 1) l on true order by c.need desc, c.at desc limit 200`).map(x => ({ ...x, last: x.last.slice(0, 160) })) }),
  'owner/chat': async b => { const i = Number.isInteger(b.id) ? b.id : 0, [c] = await sql`select id, name, contact from vit.chat where id = ${i}`; if (!c) throw new Bad(404, 'bad'); const list = (await sql`select w, t, at from (select * from vit.msg where chat = ${i} order by id desc limit 200) q order by id`); await sql`update vit.chat set seen = coalesce((select max(id) from vit.msg where chat = ${i}), 0) where id = ${i}`; return { ...c, list }; },
  'owner/reply': async b => { const i = Number.isInteger(b.id) ? b.id : 0, t = str(b.t, 1000); if (!t) throw new Bad(400, 'bad'); const r = await sql`update vit.chat set need = false where id = ${i} returning id`; if (!r.length) throw new Bad(404, 'bad'); await sql`insert into vit.msg(chat, w, t) values (${i}, 'own', ${t})`; return { ok: true }; },
  'owner/drop': async b => { await sql`delete from vit.chat where id = ${Number.isInteger(b.id) ? b.id : 0}`; return { ok: true }; }
};
const read = (q, max) => new Promise((ok, no) => { const a = []; let n = 0; q.on('data', d => { n += d.length; if (n > max) { no(new Bad(413, 'big')); q.resume(); q.removeAllListeners('data'); } else a.push(d); }); q.on('end', () => ok(Buffer.concat(a))); q.on('error', no); });
async function api(q, s, p) {
  const send = (c, o, h = {}) => { s.writeHead(c, { ...BASE, 'Content-Type': MIME.json, 'Cache-Control': 'no-store', ...h }); s.end(JSON.stringify(o)); };
  try {
    const name = p.slice(5), c = { q, ip: String(q.headers['x-forwarded-for'] || '').split(',').pop().trim() || 'local' };
    if (name === 'content') { if (q.method !== 'GET' && q.method !== 'HEAD') throw new Bad(405, 'bad'); return send(200, await API.content()); }
    // Запрос с чужого сайта не имеет этого заголовка, поэтому он не меняет данные.
    if (q.headers['x-vitrina'] !== '1' || /^(cross-site|same-site)$/.test(q.headers['sec-fetch-site'] || '')) throw new Bad(403, 'bad'); if (name.startsWith('owner/')) await owner(q);
    if (name === 'owner/pic') { if (q.method !== 'POST') throw new Bad(405, 'bad'); const b = await read(q, 6 << 20), k = kind(b); if (!k) throw new Bad(400, 'bad'); const f = sha(b).slice(0, 32) + '.' + k, to = path.join(FILES, f); try { await fs.promises.utimes(to, new Date(), new Date()); } catch { await fs.promises.writeFile(to + '.tmp', b); await fs.promises.rename(to + '.tmp', to); } return send(200, { f: 'files/' + f }); }
    const f = Object.hasOwn(API, name) && API[name]; if (!f) throw new Bad(404, 'bad'); let b = {}; if (q.method === 'POST') { const r = await read(q, name === 'owner/publish' ? 2 << 20 : 16384); try { b = JSON.parse(r.toString('utf8') || '{}'); } catch { throw new Bad(400, 'bad'); } if (!b || typeof b !== 'object') throw new Bad(400, 'bad'); } else if (!/^owner\/(site|chats|versions)$/.test(name)) throw new Bad(405, 'bad');
    send(200, await f(b, c), c.head);
  } catch (e) { if (!(e instanceof Bad)) console.error('Ошибка:', e.message); if (!s.headersSent) send(e.status || 500, { error: e instanceof Bad ? e.message : 'server' }, e.status === 413 ? { Connection: 'close' } : {}); }
}
const csp = t => "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self'" + [...t.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => ` 'sha256-${crypto.createHash('sha256').update(m[1]).digest('base64')}'`).join('') + "; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'self'";
async function serve(q, s) {
  let p; try { p = decodeURIComponent(new URL(q.url, 'http://home').pathname); } catch { p = '/?'; }
  const out = (c, b, h = {}) => { s.writeHead(c, { ...BASE, ...h, ...(c === 304 ? {} : { 'Content-Length': Buffer.byteLength(b) }) }); s.end(q.method === 'HEAD' ? undefined : b); };
  if (p === '/health') { await sql`select 1`; return out(200, '{"ok":true}', { 'Content-Type': MIME.json, 'Cache-Control': 'no-store' }); }
  // До команды live сайт видит только владелец в своей сети Tailscale.
  if (!LIVE && q.headers['tailscale-funnel-request']) return out(503, 'Сайт ещё не открыт.', { 'Content-Type': MIME.txt, 'Cache-Control': 'no-store' });
  if (p.startsWith('/api/')) return api(q, s, p);
  if (q.method !== 'GET' && q.method !== 'HEAD') return out(405, '');
  if (p === '/') p = '/index.html'; const type = MIME[p.split('.').pop()], none = () => out(404, 'Страница не найдена', { 'Content-Type': MIME.txt }); if (!type || !/^(\/[\w-]+)*\/[\w-][\w.-]*$/.test(p)) return none();
  const own = /^\/files\/([0-9a-f]{32}\.(?:webp|png|jpg))$/.exec(p); if (p.startsWith('/files/') && !own) return none();
  const f = own ? path.join(FILES, own[1]) : WWW + p; let st; try { st = await fs.promises.stat(f); } catch { return none(); } if (!st.isFile()) return none();
  // Имя и текст сайта из редактора: в установке, в поиске и в пересылке ссылки.
  if (p === '/manifest.webmanifest' || p === '/index.html') {
    const w = (await site()).full, n = w.brand.n[0] || w.brand.n[1] || 'Витрина', d = w.hero.p[0] || w.hero.p[1] || '', sky = theme(current(w.hol), w.hol).pal[0]; let t = await fs.promises.readFile(f, 'utf8');
    if (p === '/index.html') { const h = x => x.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]); t = t.replace(/<title>[^<]*/, () => '<title>' + h(n)).replace(/(<meta property="og:title" content=")[^"]*/, (_, a) => a + h(n)).replace(/(<meta (?:name="|property="og:)description" content=")[^"]*/g, (_, a) => a + h(d)).replace(/(<meta name="theme-color" content=")[^"]*/, (_, a) => a + sky); }
    else { const m = JSON.parse(t); m.name = n; m.short_name = n.length > 14 ? n.split(' ')[0].slice(0, 14) : n; m.description = d; m.theme_color = m.background_color = sky; t = JSON.stringify(m); }
    const tag = `"${sha(t).slice(0, 20)}"`, h = { 'Content-Type': type, ETag: tag, 'Cache-Control': 'no-cache', ...(p === '/index.html' ? { 'Content-Security-Policy': csp(t) } : {}) }; return (q.headers['if-none-match'] || '').includes(tag) ? out(304, '', h) : out(200, t, h);
  }
  const tag = `"${st.ino.toString(36)}-${st.size.toString(36)}-${Math.floor(st.mtimeMs).toString(36)}"`, bin = /\.(png|jpg|webp|woff2)$/.test(p), h = { 'Content-Type': type, ETag: tag, Vary: 'Accept-Encoding', 'Cache-Control': own ? 'public, max-age=31536000, immutable' : bin ? 'public, max-age=86400' : 'no-cache' };
  if ((q.headers['if-none-match'] || '').split(/\s*,\s*/).some(x => x.replace(/^W\//, '') === tag)) return out(304, '', h);
  if (st.size > 900 && !bin) { const ae = String(q.headers['accept-encoding'] || ''), e = /\bbr\b/.test(ae) ? 'br' : /\bgzip\b/.test(ae) ? 'gzip' : ''; if (e) { const k = e + f + tag; let b = PACK.get(k); if (!b) { const d = await fs.promises.readFile(f); b = await (e === 'br' ? br(d, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 6 } }) : gz(d)); if (PACK.size > 100) PACK.clear(); PACK.set(k, b); } return out(200, b, { ...h, 'Content-Encoding': e }); } }
  s.writeHead(200, { ...BASE, ...h, 'Content-Length': st.size }); if (q.method === 'HEAD') return s.end(); fs.createReadStream(f).on('error', () => s.destroy()).pipe(s);
}
fs.mkdirSync(FILES, { recursive: true, mode: 0o700 }); fs.rmSync(SOCK, { force: true });
const mode = async () => { LIVE = (await sql`select value from home.kv where key = 'mode'`)[0]?.value === 'live'; }; await mode(); await site();
// Переписка старше года уходит сама.
const tidy = () => sql`delete from vit.chat where at < now() - interval '1 year'`.catch(e => console.error('Уборка:', e.message)); tidy(); setInterval(tidy, 864e5).unref(); setInterval(() => mode().catch(() => {}), 15000).unref();
const srv = http.createServer((q, s) => serve(q, s).catch(e => { console.error('Запрос:', e.message); if (!s.headersSent) s.writeHead(500); s.end(); }));
srv.requestTimeout = 90000; srv.headersTimeout = 15000; srv.keepAliveTimeout = 65000; srv.listen(SOCK, () => { fs.chmodSync(SOCK, 0o600); console.log(`Сервер витрины готов. Режим: ${LIVE ? 'рабочий' : 'проверка'}.`); });
for (const x of ['SIGTERM', 'SIGINT']) process.on(x, () => { srv.close(); srv.closeIdleConnections(); setTimeout(() => process.exit(0), 4000).unref(); sql.end({ timeout: 3 }).finally(() => process.exit(0)); });
