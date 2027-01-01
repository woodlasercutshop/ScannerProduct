// Витрина: первый экран, баннеры, контейнеры приложений, афиша, праздники, реклама, установка, контакты.
import { $, $$, esc, ic, L, T, lang, setLang, date, sheet, toast, on, ratio } from './ui.js';
import { current, theme, today, coming } from './holidays.js';
import { scene, badge } from './scene.js';
import { run } from './fx.js';
import { live } from './shape.js';
import { openChat, unread } from './chat.js';
export const S = { site: null, off: false, draft: false, cat: '', q: '' };
let stop = () => {}, tick = 0, prompt_ = null, keyNow = '';
export const shown = () => S.site.apps.filter(a => a.on);
const pic = a => a.ic ? esc(a.ic) : 'icons/icon-192.png', appOf = act => act?.startsWith('app:') && S.site.apps.find(a => a.id === act.slice(4));
/** Кнопка по действию владельца. Приложение скрыто: кнопки нет. */
function go(act, text, cls) {
  if (!act || !text) return ''; if (act.startsWith('https://')) return `<a class="btn ${cls}" href="${esc(act)}" target="_blank" rel="noopener">${esc(text)}${ic('open')}</a>`;
  if (act.startsWith('app:')) { const a = appOf(act); return a?.on ? `<button class="btn ${cls}" data-app="${esc(a.id)}">${esc(text)}</button>` : ''; }
  if (act.startsWith('sec:')) return `<a class="btn ${cls}" href="#${esc(act.slice(4))}">${esc(text)}</a>`;
  return `<button class="btn ${cls}" data-do="${esc(act)}">${esc(text)}</button>`;
}
export const greeting = (k, hol) => { const t = theme(k, hol), x = (hol.txt || {})[k] || {}; return { h: T(x.h) || T(t.h), p: T(x.p) || T(t.p) }; };
export const TITLES = { ban: ['Сейчас на витрине', 'Қазір витринада'], apps: ['Приложения', 'Қосымшалар'], pos: ['Афиша', 'Афиша'], days: ['Ближайшие праздники', 'Жақын мерекелер'], ads: ['Реклама', 'Жарнама'], how: ['Поставьте сайт на экран', 'Сайтты экранға орнатыңыз'], con: ['Контакты', 'Байланыс'] };
const title = k => T(S.site.tit[k]) || T(TITLES[k]);
function paint(k) {
  const p = theme(k, S.site.hol).pal, r = document.documentElement.style, w = '#ffffff', v = { sky: p[0], sky2: p[1], mid: [p[3], p[0], p[5]].find(c => ratio(c, w) >= 4.5) || '#2c4b96', say: ratio(p[6], p[0]) >= 3 ? p[6] : on(p[0]), deep: p[5], acc: p[6], paper: p[7], osky: on(p[0]), odeep: on(p[5]), oacc: on(p[6]) };
  for (const x in v) r.setProperty('--' + x, v[x]); $('meta[name=theme-color]')?.setAttribute('content', p[0]);
}
const art = act => { const a = appOf(act); return a ? `<img class="big" src="${pic(a)}" alt="">` : ''; };
const box = a => `<article class="box ${a.big ? 'wide' : ''}" style="--c1:${a.c1};--c2:${a.c2}"><button class="who" data-app="${esc(a.id)}"><img src="${pic(a)}" alt="" loading="lazy" width="78" height="78"><h3>${esc(T(a.n))}</h3></button>${T(a.tag) ? `<span class="new">${esc(T(a.tag))}</span>` : ''}<p>${esc(T(a.s))}</p><div class="row">${a.url ? `<a class="btn white" href="${esc(a.url)}" target="_blank" rel="noopener">${L('Открыть', 'Ашу')}${ic('open')}</a>` : ''}${a.apk ? `<a class="btn line" href="${esc(a.apk)}" download>${ic('down')}APK</a>` : ''}</div></article>`;
function grid() {
  const q = S.q.trim().toLowerCase(), l = shown().filter(a => (!S.cat || a.cat === S.cat) && (!q || [...a.n, ...a.s, a.kw].join(' ').toLowerCase().includes(q)));
  // Пустое место в последнем ряду занимает приглашение к боту.
  const all = !q && !S.cat, cells = l.reduce((n, a) => n + (all && a.big ? 2 : 1), 0), f3 = (3 - cells % 3) % 3, f2 = cells % 2, more = all && S.site.bot.on && l.length && (f3 || f2) ? `<button class="help f3-${f3} f2-${f2}" data-do="chat">${face()}<b>${L('Не знаете, что выбрать?', 'Не таңдарыңызды білмейсіз бе?')}</b><span>${L('Спросите бота. Он найдёт нужное приложение.', 'Боттан сұраңыз. Ол керек қосымшаны табады.')}</span></button>` : '';
  $('#grid').innerHTML = l.map(a => box(all ? a : { ...a, big: 0 })).join('') + more || `<p class="none">${L('Такого приложения нет. Измените поиск или спросите бота.', 'Мұндай қосымша жоқ. Іздеуді өзгертіңіз немесе боттан сұраңыз.')}</p>`;
}
const SEC = {
  ban: d => { const l = S.site.ban.filter(b => live(b, d)); return l.length ? `<section class="band ban" id="ban" aria-label="${esc(title('ban'))}"><div class="slides" tabindex="0">${l.map(b => `<article class="slide ${b.im ? 'has' : ''}" style="--c1:${b.c1};--c2:${b.c2}">${b.im ? `<img class="pic" src="${esc(b.im)}" alt="">` : ''}<div class="t"><h3>${esc(T(b.h))}</h3><p>${esc(T(b.p))}</p>${go(b.act, T(b.bt), 'white')}</div>${b.im ? '' : art(b.act)}</article>`).join('')}</div>${l.length > 1 ? `<div class="dots"><button data-sl="-1" aria-label="${L('Назад', 'Артқа')}">${ic('left')}</button>${l.map((_, i) => `<button data-to="${i}" aria-label="${L('Баннер', 'Баннер')} ${i + 1}"><i></i></button>`).join('')}<button data-sl="1" aria-label="${L('Дальше', 'Келесі')}">${ic('right')}</button></div>` : ''}</section>` : ''; },
  apps: () => { const used = S.site.cats.filter(c => shown().some(a => a.cat === c.id)); return `<section class="band" id="apps"><div class="top"><h2>${esc(title('apps'))}</h2><label class="find">${ic('find')}<input id="find" type="search" placeholder="${L('Найти приложение', 'Қосымша іздеу')}" aria-label="${L('Найти приложение', 'Қосымша іздеу')}" value="${esc(S.q)}"></label></div>${used.length > 1 ? `<div class="chips"><button class="chip" data-cat="" aria-pressed="${!S.cat}">${L('Все', 'Барлығы')}</button>${used.map(c => `<button class="chip" data-cat="${esc(c.id)}" aria-pressed="${S.cat === c.id}">${esc(T(c.n))}</button>`).join('')}</div>` : ''}<div class="grid" id="grid"></div></section>`; },
  pos: d => { const l = S.site.pos.filter(p => p.on && !((p.till || p.day) && (p.till || p.day) < d)).sort((a, b) => (a.day || '9') < (b.day || '9') ? -1 : 1); return l.length ? `<section class="band pos" id="pos"><div class="top"><h2>${esc(title('pos'))}</h2></div><div class="posters ${l.length < 3 ? 'few' : ''}">${l.map(p => { const a = appOf(p.act), when = p.day ? (p.till && p.till !== p.day ? (p.day <= d ? `${L('до', '')} ${date(p.till)}${lang === 'kk' ? ' дейін' : ''}` : `${date(p.day)} – ${date(p.till)}`) : date(p.day)) + (p.time ? ', ' + p.time : '') : ''; return `<article class="poster" style="--c1:${p.c1};--o:${on(p.c1)}">${p.im ? `<img class="pic" src="${esc(p.im)}" alt="" loading="lazy">` : `<div class="drw">${a ? `<img class="pic" src="${pic(a)}" alt="" style="object-fit:contain;padding:22px;height:100%">` : badge(keyNow, S.site.hol)}</div>`}<div class="t">${when ? `<span class="d">${esc(when.trim())}</span>` : ''}<h3>${esc(T(p.h))}</h3><p>${esc(T(p.p))}</p>${T(p.place) ? `<small>${ic('pin')}${esc(T(p.place))}</small>` : ''}${go(p.act, T(p.bt), on(p.c1) === '#ffffff' ? 'white' : '')}</div></article>`; }).join('')}</div></section>` : ''; },
  days: d => { const l = coming(S.site.hol, 5, d); return l.length ? `<section class="band days" id="days"><div class="top"><h2>${esc(title('days'))}</h2></div><ul class="cal">${l.map(x => { const t = theme(x.k, S.site.hol), n = Math.round((Date.parse(x.on) - Date.parse(d)) / 864e5); return `<li><div class="drw" style="--a:${t.pal[0]};--b:${t.pal[1]}">${badge(x.k, S.site.hol)}</div><div><b>${esc(T(t.n))}</b><span>${date(x.on)}, ${n ? L(`через ${n} ${plural(n, 'день', 'дня', 'дней')}`, `${n} күннен кейін`) : L('сегодня', 'бүгін')}</span></div></li>`; }).join('')}</ul></section>` : ''; },
  ads: d => { const l = S.site.ads.filter(b => live(b, d) && (!b.act.startsWith('app:') || appOf(b.act)?.on)); return l.length ? `<section class="band" id="ads"><div class="top"><h2>${esc(title('ads'))}</h2></div><div class="adv">${l.map(b => { const a = appOf(b.act); return `<article class="ad" style="--c1:${b.c1};--o:${on(b.c1)}">${b.im ? `<img class="full" src="${esc(b.im)}" alt="" loading="lazy">` : ''}<small>${L('Реклама', 'Жарнама')}</small><h3>${esc(T(b.h))}</h3><p>${esc(T(b.p))}</p>${go(b.act, T(b.bt), on(b.c1) === '#ffffff' ? 'white' : '')}${a && !b.im ? `<img src="${pic(a)}" alt="" loading="lazy">` : ''}</article>`; }).join('')}</div></section>` : ''; },
  how: () => `<section class="band how" id="how"><div class="top"><h2>${esc(title('how'))}</h2><button class="btn" data-do="install">${ic('phone')}${L('Установить', 'Орнату')}</button></div><div class="ways">${ways().map(w => `<div><h3>${w[0]}</h3><ol>${w[1].map(x => `<li>${x}</li>`).join('')}</ol></div>`).join('')}</div></section>`,
  con: () => { const c = S.site.con, n = x => x.replace(/[^\d+]/g, ''), l = [c.tel && `<a href="tel:${esc(n(c.tel))}">${ic('phone')}${esc(c.tel)}</a>`, c.wa && `<a href="https://wa.me/${esc(n(c.wa).replace(/^\+/, '').replace(/^8(?=\d{10}$)/, '7'))}" target="_blank" rel="noopener">${ic('chat')}WhatsApp</a>`, c.tg && `<a href="https://t.me/${esc(c.tg)}" target="_blank" rel="noopener">${ic('send')}Telegram</a>`, c.ig && `<a href="https://instagram.com/${esc(c.ig)}" target="_blank" rel="noopener">${ic('pic')}Instagram</a>`, c.mail && `<a href="mailto:${esc(c.mail)}">${ic('text')}${esc(c.mail)}</a>`].filter(Boolean);
    return `<div><h3>${esc(title('con'))}</h3>${T(c.addr) ? `<p>${esc(T(c.addr))}</p>` : ''}${T(c.hours) ? `<p>${esc(T(c.hours))}</p>` : ''}${l.map(x => `<div>${x}</div>`).join('')}${S.site.bot.on ? `<div><button class="a" data-do="chat">${ic('chat')}${L('Написать в чат', 'Чатқа жазу')}</button></div>` : ''}</div>`; }
};
const plural = (n, a, b, c) => { const x = n % 10, y = n % 100; return x === 1 && y !== 11 ? a : x > 1 && x < 5 && (y < 12 || y > 14) ? b : c; };
export const ways = () => [
  ['Android', L(['Откройте сайт в Chrome.', 'Нажмите «Установить».', 'Подтвердите установку. Значок появится на экране.'], ['Сайтты Chrome-да ашыңыз.', '«Орнату» түймесін басыңыз.', 'Орнатуды растаңыз. Белгіше экранда пайда болады.'])],
  ['iPhone', L(['Откройте сайт в Safari.', 'Нажмите «Поделиться».', 'Выберите «На экран „Домой“».'], ['Сайтты Safari-де ашыңыз.', '«Бөлісу» түймесін басыңыз.', '«Үй экранына» тармағын таңдаңыз.'])],
  [L('Компьютер', 'Компьютер'), L(['Откройте сайт в Chrome или Edge.', 'Нажмите значок установки в строке адреса.', 'Сайт откроется в своём окне.'], ['Сайтты Chrome немесе Edge-де ашыңыз.', 'Мекенжай жолындағы орнату белгісін басыңыз.', 'Сайт өз терезесінде ашылады.'])]
];
export function draw() {
  const s = S.site, d = today(), k = keyNow = current(s.hol, d), hol = s.hol, g = greeting(k, hol), t = theme(k, hol), name = T(s.brand.n), logo = s.brand.logo || 'icons/icon-192.png', apps = shown(), have = x => s.sec.find(y => y[0] === x)?.[1];
  document.documentElement.lang = lang; document.title = name; paint(k); stop(); clearInterval(tick);
  const fest = s.hero.greet && g.h, h1 = fest ? g.h : T(s.hero.h), small = fest ? T(s.hero.h) : '', LEN = [70, 24, 96, 44, 82, 14, 60, 30];
  const nav = [['apps', title('apps')], ['pos', title('pos')], ['ads', title('ads')], ['how', L('Установка', 'Орнату')]].filter(x => have(x[0]) && (x[0] === 'apps' || SEC[x[0]](d)));
  $('#app').innerHTML = `${S.off ? `<p class="off" role="status">${L('Нет связи с сервером. Показан сохранённый вид.', 'Сервермен байланыс жоқ. Сақталған көрініс көрсетілді.')}</p>` : ''}
<div class="hero" id="top"><header class="head"><a class="logo" href="#top"><img src="${esc(logo)}" alt="" width="40" height="40">${esc(name)}</a><nav>${nav.map(x => `<a href="#${x[0]}">${esc(x[1])}</a>`).join('')}</nav><button class="pill" data-do="lang" lang="${lang === 'kk' ? 'ru' : 'kk'}">${lang === 'kk' ? 'Русский' : 'Қазақша'}</button><button class="pill" data-do="install" aria-label="${L('Установить', 'Орнату')}">${ic('down')}<span>${L('Установить', 'Орнату')}</span></button></header>
<div class="say"><h1>${esc(h1)}</h1><p>${small ? `<span class="greet">${esc(small)}</span>` : ''}${esc(g.p || T(s.hero.p))}</p><div class="row"><a class="btn acc" href="#apps">${L('Выбрать приложение', 'Қосымша таңдау')}</a>${s.bot.on ? `<button class="btn white" data-do="chat">${ic('chat')}${L('Спросить бота', 'Боттан сұрау')}</button>` : ''}</div></div>
${s.hero.hang && apps.length ? `<div class="hang ${t.hang || ''}">${apps.slice(0, 8).map((a, i) => `<button data-app="${esc(a.id)}" style="--i:${i};--l:${LEN[i % 8]}" aria-label="${esc(T(a.n))}"><i style="background-image:url(${pic(a)})"></i></button>`).join('')}</div>` : ''}
<div class="art">${scene(k, hol)}</div><canvas aria-hidden="true"></canvas></div>
<main>${s.sec.filter(x => x[1] && x[0] !== 'con').map(x => SEC[x[0]](d)).join('')}</main>
<footer class="band foot" id="con"><div class="cols"><div><a class="logo" href="#top"><img src="${esc(logo)}" alt="" width="40" height="40">${esc(name)}</a><p style="margin-top:10px">${esc(T(s.hero.h))}</p></div><div><h3>${esc(title('apps'))}</h3>${apps.map(a => `<div><button class="a" data-app="${esc(a.id)}">${esc(T(a.n))}</button></div>`).join('')}</div>${have('con') ? SEC.con() : ''}</div><div class="end"><span>${esc(T(s.brand.by))}</span><button class="a" data-do="owner">${ic('lock')}${L('Вход владельца', 'Иесінің кіруі')}</button></div></footer>
<nav class="dock"><a href="#apps">${ic('grid')}${L('Приложения', 'Қосымша')}</a>${nav.some(x => x[0] === 'pos') ? `<a href="#pos">${ic('cal')}${L('Афиша', 'Афиша')}</a>` : ''}${s.bot.on ? `<button data-do="chat">${ic('chat')}${L('Чат', 'Чат')}<b data-un hidden></b></button>` : ''}<button data-do="install">${ic('down')}${L('Установить', 'Орнату')}</button></nav>
${s.bot.on ? `<button class="fab" data-do="chat">${face()}<span>${esc(T(s.bot.n))}</span><b data-un hidden></b></button>` : ''}`;
  if ($('#grid')) grid(); if (hol.fx && t.fx) stop = run($('.hero canvas'), t.fx); slides(); unread();
}
/** Лицо бота: весёлый контейнер. */
export const face = () => `<svg class="f" viewBox="0 0 48 48" aria-hidden="true"><rect x="3" y="9" width="42" height="33" rx="8" fill="#17161c"/><rect x="3" y="9" width="42" height="7" rx="3.500" fill="#fff"/><path d="M24 9V4" stroke="#17161c" stroke-width="3" stroke-linecap="round"/><circle cx="24" cy="4" r="3" fill="#ff4b6b"/><circle cx="16" cy="26" r="4.500" fill="#7fe3ff"/><circle cx="32" cy="26" r="4.500" fill="#7fe3ff"/><path d="M17 34c4 4 10 4 14 0" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>`;
function slides() {
  const b = $('.slides'); if (!b) return; const n = b.children.length, now = () => Math.round(b.scrollLeft / b.clientWidth), mark = () => $$('.dots [data-to]').forEach((x, i) => x.setAttribute('aria-current', i === now())), to = i => b.scrollTo({ left: ((i + n) % n) * b.clientWidth, behavior: 'smooth' });
  b.addEventListener('scroll', mark, { passive: true }); mark(); $('.dots')?.addEventListener('click', e => { const x = e.target.closest('button'); if (!x) return; clearInterval(tick); to(x.dataset.to ? +x.dataset.to : now() + +x.dataset.sl); });
  b.addEventListener('pointerdown', () => clearInterval(tick)); b.addEventListener('keydown', e => { if (/^Arrow(Left|Right)$/.test(e.key)) { e.preventDefault(); clearInterval(tick); to(now() + (e.key === 'ArrowLeft' ? -1 : 1)); } });
  if (n > 1 && !matchMedia('(prefers-reduced-motion:reduce)').matches) tick = setInterval(() => { if (!document.hidden && !$('dialog[open]')) to(now() + 1); }, 7000);
}
export function openApp(id) {
  const a = S.site.apps.find(x => x.id === id && x.on); if (!a) return;
  const d = sheet(`<div class="one" style="--c1:${a.c1};--c2:${a.c2}"><img src="${pic(a)}" alt=""><div><h2>${esc(T(a.n))}</h2><p>${esc(T(a.s))}</p></div></div><p>${esc(T(a.d))}</p>${T(a.f) ? `<ul class="feat">${T(a.f).split('\n').filter(x => x.trim()).map(x => `<li>${ic('ok')}${esc(x)}</li>`).join('')}</ul>` : ''}${a.shots.length ? `<div class="shots">${a.shots.map(x => `<img src="${esc(x)}" alt="" loading="lazy">`).join('')}</div>` : ''}<div class="row" style="margin-top:20px">${a.url ? `<a class="btn acc" href="${esc(a.url)}" target="_blank" rel="noopener">${L('Открыть', 'Ашу')}${ic('open')}</a>` : ''}${a.apk ? `<a class="btn" href="${esc(a.apk)}" download>${ic('down')}${L('Скачать APK', 'APK жүктеу')}${a.sz ? `, ${esc(a.sz)}` : ''}</a>` : ''}${a.url ? `<button class="btn line" data-share>${ic('share')}${L('Поделиться', 'Бөлісу')}</button>` : ''}</div>${a.apk ? `<p class="note">${L('APK подходит только для Android. Откройте скачанный файл и разрешите установку. На iPhone и компьютере нажмите «Открыть».', 'APK тек Android үшін. Жүктелген файлды ашып, орнатуға рұқсат беріңіз. iPhone мен компьютерде «Ашу» түймесін басыңыз.')}</p>` : ''}`);
  $('[data-share]', d)?.addEventListener('click', () => share(T(a.n), a.url));
}
export async function share(title, url) { try { if (navigator.share) return await navigator.share({ title, url }); await navigator.clipboard.writeText(url); toast(L('Ссылка скопирована.', 'Сілтеме көшірілді.')); } catch (e) { if (e.name !== 'AbortError') toast(url); } }
addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt_ = e; });
addEventListener('appinstalled', () => { prompt_ = null; toast(L('Сайт установлен.', 'Сайт орнатылды.')); });
export async function install() {
  if (matchMedia('(display-mode:standalone)').matches || navigator.standalone) return toast(L('Сайт уже установлен.', 'Сайт орнатылған.'));
  if (prompt_) { const p = prompt_; prompt_ = null; p.prompt(); await p.userChoice.catch(() => {}); return; }
  const i = /iphone|ipad|ipod/i.test(navigator.userAgent) ? 1 : /android/i.test(navigator.userAgent) ? 0 : 2, w = ways()[i];
  sheet(`<h3>${L('Установка', 'Орнату')}: ${w[0]}</h3><ol class="steps" style="margin-top:14px;padding-left:22px;list-style:decimal;display:grid;gap:8px">${w[1].map(x => `<li>${x}</li>`).join('')}</ol>`, 'small');
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-app],[data-do],[data-cat]'); if (!b || b.closest('.ed')) return;
  if (b.dataset.app) return openApp(b.dataset.app);
  if ('cat' in b.dataset) { S.cat = b.dataset.cat; $$('.chip').forEach(x => x.setAttribute('aria-pressed', x === b)); return grid(); }
  const k = b.dataset.do; if (k === 'chat') { $$('dialog[open]').forEach(d => d.close()); openChat(); } else if (k === 'install') install(); else if (k === 'lang') { setLang(lang === 'kk' ? 'ru' : 'kk'); draw(); } else if (k === 'owner') location.hash = 'vhod';
});
document.addEventListener('input', e => { if (e.target.id === 'find') { S.q = e.target.value; grid(); } });
// Картинки нет на сервере или нет связи: остаётся цвет.
document.addEventListener('error', e => { if (e.target.tagName === 'IMG') e.target.style.visibility = 'hidden'; }, true);
