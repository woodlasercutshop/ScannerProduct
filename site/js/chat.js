// Окно чата: бот отвечает сразу, владелец отвечает позже в этом же окне.
// Ключ переписки лежит только на этом устройстве. Переписку видят посетитель и владелец.
import { $, $$, esc, ic, L, T, lang, setLang, store, date, toast } from './ui.js';
import { today } from './holidays.js';
import { reply, hello, pick } from './bot.js';
import { api, Off, why } from './api.js';
import { S, draw, install, openApp, face } from './site.js';
let box = null, log = store.json('chat') || [], last = '', timer = 0, seen = +store.get('seen') || 0, got = +store.get('got') || 0, queue = store.json('queue') || [], busy = false;
const key = () => { let k = store.get('key'); if (!/^[0-9a-f]{48}$/.test(k || '')) { k = [...crypto.getRandomValues(new Uint8Array(24))].map(x => x.toString(16).padStart(2, '0')).join(''); store.set('key', k); } return k; };
const ctx = () => ({ site: S.site, d: today(), lang, last, date: x => date(x) }), save = () => { log = log.slice(-120); store.set('chat', JSON.stringify(log)); };
const add = m => { log.push(m); save(); if (box) { paint(m); end(); } };
const end = () => { const l = $('.log', box); l.scrollTop = l.scrollHeight; };
export const unread = () => { const n = log.filter(m => m.w === 'own' && m.id > seen).length; $$('[data-un]').forEach(b => { b.hidden = !n; b.textContent = n; }); };
function paint(m) {
  const l = $('.log', box); $$('.sug', l).forEach(x => x.remove()); const el = document.createElement('div'); el.className = 'msg ' + m.w; el.innerHTML = (m.w === 'own' ? `<small>${L('Владелец', 'Иесі')}</small>` : '') + esc(m.t); l.append(el);
  for (const id of m.apps || []) { const a = S.site.apps.find(x => x.id === id && x.on); if (!a) continue; const b = document.createElement('button'); b.className = 'mini'; b.style = `--c1:${a.c1};--c2:${a.c2}`; b.innerHTML = `<img src="${esc(a.ic || 'icons/icon-192.png')}" alt=""><div><b>${esc(T(a.n))}</b><span>${esc(T(a.s))}</span></div>`; b.onclick = () => openApp(id); l.append(b); }
}
function chips(l) { if (!l?.length || !box) return; const d = document.createElement('div'); d.className = 'sug'; d.innerHTML = l.map(c => `<button data-c="${esc(c[1])}">${esc(c[0])}</button>`).join(''); $('.log', box).append(d); end(); }
function bot(r, q) { if (r.last) last = r.last; add({ w: 'bot', t: r.t, apps: r.apps }); if (r.ask) form(); else chips(r.chips); if (q) push({ t: q, b: r.t, miss: r.miss ? 1 : 0 }); }
/** Сообщение уходит владельцу. Связи нет: оно ждёт на устройстве. */
async function push(m) { queue.push(m); queue = queue.slice(-40); store.set('queue', JSON.stringify(queue)); await flush(); }
async function flush() {
  if (busy) return false; busy = true; let ok = true;
  try { while (queue.length) { await api('say', { key: key(), lang, ...queue[0] }); queue.shift(); store.set('queue', JSON.stringify(queue)); store.set('talk', '1'); } } catch (e) { ok = false; if (!(e instanceof Off) && e.message !== 'many') { queue.shift(); store.set('queue', JSON.stringify(queue)); } }
  busy = false; return ok;
}
async function poll() {
  if (!store.get('talk') || document.hidden) return; await flush();
  try { const r = await api('chat', { key: key(), after: got }); for (const m of r.list) { got = Math.max(got, m.id); add({ w: 'own', t: m.t, id: m.id }); if (box) { seen = m.id; store.set('seen', seen); } } store.set('got', got); unread(); } catch { /* сервер выключен: спросим позже */ }
}
export function watch() { clearInterval(timer); timer = setInterval(poll, box ? 8000 : 45000); poll(); }
document.addEventListener('visibilitychange', () => { if (!document.hidden) poll(); }); addEventListener('online', poll);
function ask(q) { add({ w: 'me', t: q }); setTimeout(() => bot(reply(q, ctx()), q), 260); }
function act(c, text) {
  if (!c.startsWith('!')) return ask(c); const k = c.slice(1);
  if (k === 'ask') { add({ w: 'me', t: text }); return form(); } if (k === 'install') return install(); if (k === 'kk' || k === 'ru') { setLang(k); draw(); close(); return openChat(); }
  if (k.startsWith('sec:')) { close(); return document.getElementById(k.slice(4))?.scrollIntoView(); } if (k.startsWith('pick')) { add({ w: 'me', t: text }); return bot(pick(ctx(), k.split(':')[1])); }
}
function form() {
  const l = $('.log', box), f = document.createElement('div'); $$('.leave,.sug', l).forEach(x => x.remove()); f.className = 'leave'; f.innerHTML = `<label for="lt"><b>${L('Сообщение владельцу', 'Иесіне хабарлама')}</b></label><textarea id="lt" rows="3" maxlength="1000"></textarea><input id="ln" maxlength="60" autocomplete="name" placeholder="${L('Имя, если хотите', 'Атыңыз, қаласаңыз')}"><input id="lc" maxlength="80" autocomplete="tel" placeholder="${L('Телефон или почта, если хотите', 'Телефон немесе пошта, қаласаңыз')}"><button class="btn">${L('Отправить', 'Жіберу')}</button>`; l.append(f); end();
  $('button', f).onclick = async e => { const t = $('#lt', f).value.trim(), n = $('#ln', f).value.trim(), c = $('#lc', f).value.trim(); if (!t) return $('#lt', f).focus(); e.target.disabled = true;
    try { await flush(); await api('say', { key: key(), lang, t, name: n, contact: c, need: 1 }); store.set('talk', '1'); f.remove(); add({ w: 'me', t }); add({ w: 'bot', t: L('Сообщение отправлено. Ответ придёт в этот чат. Открывайте сайт на этом же устройстве.', 'Хабарлама жіберілді. Жауап осы чатқа келеді. Сайтты осы құрылғыда ашыңыз.') }); watch(); }
    catch (x) { e.target.disabled = false; toast(why(x, lang), true); } };
}
export function close() { box?.remove(); box = null; $('.fab')?.removeAttribute('hidden'); watch(); }
export function openChat() {
  if (box || !S.site.bot.on) return; box = document.createElement('section'); box.className = 'chat'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', T(S.site.bot.n));
  box.innerHTML = `<header>${face()}<div><b>${esc(T(S.site.bot.n))}</b><small>${L('Бот отвечает сразу', 'Бот бірден жауап береді')}</small></div><button data-clear aria-label="${L('Очистить чат', 'Чатты тазалау')}">${ic('bin')}</button><button data-close aria-label="${L('Закрыть чат', 'Чатты жабу')}">${ic('x')}</button></header><div class="log" aria-live="polite"></div><form><textarea rows="1" maxlength="1000" placeholder="${L('Ваш вопрос', 'Сұрағыңыз')}" aria-label="${L('Ваш вопрос', 'Сұрағыңыз')}"></textarea><button aria-label="${L('Отправить', 'Жіберу')}">${ic('send')}</button></form>`;
  document.body.append(box); $('.fab')?.setAttribute('hidden', ''); const ta = $('textarea', box), send = e => { e?.preventDefault(); const q = ta.value.trim(); if (!q) return; ta.value = ''; ta.style.height = ''; ask(q); };
  const note = document.createElement('p'); note.className = 'msg'; note.style.cssText = 'font-size:14px;max-width:100%;border-radius:12px'; note.textContent = L('Эту переписку видят только вы и владелец сайта. Не пишите пароли и номера карт.', 'Бұл хатты тек сіз және сайт иесі көреді. Құпиясөз бен карта нөмірін жазбаңыз.'); $('.log', box).append(note);
  log.slice(-60).forEach(paint); if (!log.length) bot(hello(ctx())); else chips([[L('Помоги выбрать', 'Таңдауға көмектес'), '!pick'], [L('Все приложения', 'Барлық қосымша'), L('Какие есть приложения?', 'Қандай қосымшалар бар?')], ...(S.site.bot.ask ? [[L('Написать владельцу', 'Иесіне жазу'), '!ask']] : [])]);
  seen = Math.max(seen, ...log.filter(m => m.id).map(m => m.id)); store.set('seen', seen); unread(); end(); watch(); if (matchMedia('(min-width:761px)').matches) ta.focus();
  $('form', box).onsubmit = send; ta.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey) send(e); }; ta.oninput = () => { ta.style.height = ''; ta.style.height = Math.min(120, ta.scrollHeight) + 'px'; };
  box.addEventListener('click', e => { const c = e.target.closest('[data-c]'); if (c) return act(c.dataset.c, c.textContent); if (e.target.closest('[data-close]')) return close(); if (e.target.closest('[data-clear]')) { log = []; save(); close(); openChat(); } });
  box.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
}
