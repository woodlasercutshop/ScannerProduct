// Устройство сайта. Этот файл работает и на странице, и на сервере.
// Сервер собирает каждое поле заново: чужие поля, код страниц, опасные ссылки и слишком длинный текст не проходят.
import { HOL, SEASON } from './holidays.js';
const HEX = /^#[0-9a-fA-F]{6}$/, DAY = /^\d{4}-\d\d-\d\d$/, MD = /^\d\d-\d\d$/, WEB = /^https:\/\/[^\s"'<>\\`]{3,400}$/, IMG = /^(files\/[0-9a-f]{32}\.(webp|png|jpg)|apps\/[a-z0-9-]{1,30}\.webp)$/;
export const SECTIONS = ['ban', 'apps', 'pos', 'days', 'ads', 'how', 'con'], FX = ['', 'snow', 'petals', 'hearts', 'leaves', 'confetti', 'sparks', 'notes', 'coins', 'fire'];
const str = (x, n) => typeof x === 'string' ? x.replace(/[\u0000-\u0009\u000b-\u001f\u007f\u2028\u2029]/g, '').trim().slice(0, n) : '';
const obj = x => x && typeof x === 'object' && !Array.isArray(x) ? x : {}, arr = (x, n) => Array.isArray(x) ? x.slice(0, n).map(obj) : [], lst = (x, n) => Array.isArray(x) ? x.slice(0, n) : [];
const T = (x, n) => [str(lst(x, 2)[0], n), str(lst(x, 2)[1], n)], one = (x, l, d = '') => l.includes(x) ? x : d, bit = x => x ? 1 : 0, hex = (x, d = '') => HEX.test(x) ? x.toLowerCase() : d;
const day = x => typeof x === 'string' && DAY.test(x) && !isNaN(Date.parse(x)) ? x : '', img = x => typeof x === 'string' && IMG.test(x) ? x : '', web = x => typeof x === 'string' && WEB.test(x.trim()) ? x.trim() : '';
const id = (x, i, seen) => { let v = typeof x === 'string' && /^[a-z0-9]{1,20}$/.test(x) ? x : 'n' + i; while (seen.has(v)) v += 'x'; seen.add(v); return v; };
const span = o => ({ from: day(o.from), to: day(o.to) });
/** Что делает кнопка: '' ничего, app:ключ, sec:раздел, chat, install или ссылка https. */
export const act = x => { x = str(x, 420); return /^(app:[a-z0-9]{1,20}|sec:[a-z]{2,6}|chat|install)$/.test(x) ? x : web(x); };
export function clean(x) {
  x = obj(x); const b = obj(x.brand), h = obj(x.hero), hol = obj(x.hol), bot = obj(x.bot), con = obj(x.con), cats = new Set(), L = [...Object.keys(HOL), ...Object.keys(SEASON)];
  const list = (k, n, f) => { const s = new Set(); return arr(x[k], n).map((o, i) => ({ id: id(o.id, i, s), on: bit(o.on), ...f(o) })); };
  const o = {
    brand: { n: T(b.n, 40), logo: img(b.logo), by: T(b.by, 80) },
    hero: { h: T(h.h, 90), p: T(h.p, 260), greet: h.greet === 0 ? 0 : 1, hang: h.hang === 0 ? 0 : 1 },
    hol: { m: '', fx: hol.fx === 0 ? 0 : 1, off: lst(hol.off, 60).filter(k => HOL[k]), day: {}, txt: {}, own: [] },
    sec: [], tit: {},
    cats: arr(x.cats, 12).map((c, i) => ({ id: id(c.id, i, cats), n: T(c.n, 30) })),
    apps: list('apps', 60, a => ({ n: T(a.n, 40), s: T(a.s, 120), d: T(a.d, 1200), f: T(a.f, 600), kw: str(a.kw, 400), ic: img(a.ic), c1: hex(a.c1, '#1b6ec2'), c2: hex(a.c2, '#123f7a'), cat: str(a.cat, 20), url: web(a.url), apk: web(a.apk), sz: str(a.sz, 20), tag: T(a.tag, 24), big: bit(a.big), shots: lst(a.shots, 6).map(img).filter(Boolean) })),
    ban: list('ban', 12, a => ({ h: T(a.h, 90), p: T(a.p, 220), im: img(a.im), c1: hex(a.c1, '#e6334a'), c2: hex(a.c2, '#8b1230'), bt: T(a.bt, 30), act: act(a.act), ...span(a) })),
    pos: list('pos', 30, a => ({ h: T(a.h, 90), p: T(a.p, 600), im: img(a.im), c1: hex(a.c1, '#1480b3'), day: day(a.day), till: day(a.till), time: /^\d\d:\d\d$/.test(a.time) ? a.time : '', place: T(a.place, 90), bt: T(a.bt, 30), act: act(a.act) })),
    ads: list('ads', 20, a => ({ h: T(a.h, 90), p: T(a.p, 300), im: img(a.im), c1: hex(a.c1, '#ffc933'), bt: T(a.bt, 30), act: act(a.act), ...span(a) })),
    bot: { on: bot.on === 0 ? 0 : 1, n: T(bot.n, 30), hi: T(bot.hi, 300), ask: bot.ask === 0 ? 0 : 1, qa: arr(bot.qa, 60).map((q, i) => ({ id: str(q.id, 20).replace(/[^a-z0-9]/g, '') || 'q' + i, q: str(q.q, 300), a: T(q.a, 800) })) },
    con: { tel: str(con.tel, 24).replace(/[^\d+() -]/g, ''), wa: str(con.wa, 24).replace(/[^\d+() -]/g, ''), tg: str(con.tg, 40).replace(/^@|^https:\/\/t\.me\//, '').replace(/[^\w]/g, ''), ig: str(con.ig, 40).replace(/^@|^https:\/\/(www\.)?instagram\.com\//, '').replace(/[^\w.]/g, ''), mail: /^[^\s@<>"']{1,60}@[^\s@<>"']{3,60}$/.test(str(con.mail, 120)) ? str(con.mail, 120) : '', addr: T(con.addr, 160), hours: T(con.hours, 80) }
  };
  const os = new Set(); o.hol.own = arr(hol.own, 20).map((w, i) => ({ id: id(w.id, i, os), on: bit(w.on), n: T(w.n, 60), h: T(w.h, 90), p: T(w.p, 240), ...span(w), year: bit(w.year), look: one(w.look, L, 'spring'), c1: hex(w.c1), c2: hex(w.c2), c3: hex(w.c3), fx: one(w.fx, FX, '') }));
  o.hol.m = one(hol.m, ['auto', 'off', ...L, ...o.hol.own.map(w => 'own:' + w.id)], 'auto');
  for (const k of Object.keys(HOL)) { const d = obj(hol.day)[k], t = obj(obj(hol.txt)[k]), a = T(t.h, 90), p = T(t.p, 240); if (day(d) || MD.test(d)) o.hol.day[k] = d; if (a.join('') || p.join('')) o.hol.txt[k] = { h: a, p }; }
  const seen = new Set(); for (const s of lst(x.sec, 20)) if (Array.isArray(s) && SECTIONS.includes(s[0]) && !seen.has(s[0])) { seen.add(s[0]); o.sec.push([s[0], bit(s[1])]); }
  for (const s of SECTIONS) { if (!seen.has(s)) o.sec.push([s, 1]); const t = T(obj(x.tit)[s], 60); if (t.join('')) o.tit[s] = t; }
  for (const a of o.apps) if (!cats.has(a.cat)) a.cat = '';
  return o;
}
/** Все картинки, которые использует сайт. */
export const pics = x => [...new Set(JSON.stringify(x).match(/files\/[0-9a-f]{32}\.(?:webp|png|jpg)/g) || [])];
/** Показывать ли запись сегодня. */
export const live = (o, d) => o.on && (!o.from || o.from <= d) && (!o.to || o.to >= d);
/** Что посетитель получает с сервера: скрытых приложений, баннеров и рекламы там нет. */
export function pub(x, d) {
  const y = structuredClone(x); for (const k of ['apps', 'ban', 'pos', 'ads']) y[k] = y[k].filter(o => o.on && (!o.to || o.to >= addDay(d, -1)) && (k !== 'pos' || !(o.till || o.day) || (o.till || o.day) >= addDay(d, -1)));
  y.hol.own = y.hol.own.filter(o => o.on); return y;
}
const addDay = (s, n) => new Date(Date.parse(s + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
