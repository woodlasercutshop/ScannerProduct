// Кабинет владельца: вход, редактор сайта, сообщения посетителей, прежние версии.
// Правки лежат в черновике на этом устройстве. Посетители видят их после кнопки «Опубликовать».
import { $, $$, esc, ic, store, toast, sheet, sure, date } from './ui.js';
import { api, why, Off } from './api.js';
import { clean, pub, SECTIONS } from './shape.js';
import { HOL, SEASON, theme, today, spans, current } from './holidays.js';
import { badge } from './scene.js';
import { S, draw, TITLES } from './site.js';
let E = null, D = null, V = 0, tab = 'apps', dirty = false, un = 0, openId = '', timer = 0;
const TABS = [['apps', 'grid', 'Приложения'], ['ban', 'pic', 'Баннеры'], ['pos', 'cal', 'Афиша'], ['ads', 'ad', 'Реклама'], ['hol', 'star', 'Праздники'], ['text', 'text', 'Тексты и разделы'], ['bot', 'chat', 'Бот'], ['msg', 'send', 'Сообщения'], ['ver', 'hist', 'Версии']];
const err = e => { if (e.status === 401) { V = 0; login(); } toast(why(e, 'ru'), true); }, rid = () => 'x' + Math.random().toString(36).slice(2, 9);
const at = (p, o = D) => p.split('.').reduce((a, k) => a?.[k], o), put = (p, v) => { const k = p.split('.'), l = k.pop(), o = k.reduce((a, x) => a[x] ??= {}, D); o[l] = v; touch(); };
function touch() { dirty = true; clearTimeout(timer); timer = setTimeout(() => store.set('draft', JSON.stringify({ v: V, site: D })), 400); bar(); }
const bar = () => { const b = $('.ed .state', E); if (b) b.textContent = dirty ? 'Есть неопубликованные правки' : 'Опубликовано'; const p = $('[data-a=publish]', E); if (p) p.disabled = !dirty; };

// ---------- поля ----------
const two = (p, label, n, rows) => { const v = at(p) || ['', '']; return `<fieldset><legend>${label}</legend>${['Русский', 'Қазақша'].map((l, i) => `<label><span>${l}</span>${rows ? `<textarea rows="${rows}" maxlength="${n}" data-p="${p}.${i}">${esc(v[i])}</textarea>` : `<input maxlength="${n}" data-p="${p}.${i}" value="${esc(v[i])}">`}</label>`).join('')}</fieldset>`; };
const one = (p, label, n, x = '') => `<label class="f"><span>${label}</span><input maxlength="${n}" data-p="${p}" value="${esc(at(p) ?? '')}" ${x}></label>`;
const col = (p, label) => `<label class="f c"><span>${label}</span><input type="color" data-p="${p}" value="${esc(at(p) || '#1b6ec2')}"></label>`;
const day = (p, label) => `<label class="f"><span>${label}</span><input type="date" data-p="${p}" value="${esc(at(p) || '')}"></label>`;
const sw = (p, label) => `<label class="sw"><input type="checkbox" data-p="${p}" data-bit ${at(p) ? 'checked' : ''}><span>${label}</span></label>`;
const sel = (p, label, l, x = '') => `<label class="f"><span>${label}</span><select data-p="${p}" ${x}>${l.map(([v, t]) => `<option value="${esc(v)}" ${at(p) === v ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
const img = (p, label, max = 1600) => { const v = at(p); return `<div class="im"><span>${label}</span><div class="row">${v ? `<img src="${esc(v)}" alt="">` : ''}<label class="btn line s">${ic('pic')}${v ? 'Заменить' : 'Выбрать файл'}<input type="file" accept="image/*" data-img="${p}" data-max="${max}"></label>${v ? `<button class="btn line s" data-noimg="${p}">Убрать</button>` : ''}</div></div>`; };
const act = p => { const v = at(p) || '', web = v.startsWith('https://') || v === 'url'; return `${sel(p, 'Что открывает кнопка', [['', 'Ничего, кнопки нет'], ...D.apps.map(a => ['app:' + a.id, 'Приложение: ' + a.n[0] + (a.on ? '' : ' (скрыто)')]), ['sec:apps', 'Раздел «Приложения»'], ['sec:pos', 'Раздел «Афиша»'], ['sec:ads', 'Раздел «Реклама»'], ['chat', 'Чат с ботом'], ['install', 'Установка сайта'], [web ? v : 'url', 'Своя ссылка']], 'data-act')}${web ? `<label class="f"><span>Ссылка. Она начинается с https://</span><input type="url" data-p="${p}" data-url value="${esc(v === 'url' ? '' : v)}" placeholder="https://"></label>` : ''}`; };
const LIST = {
  apps: { add: 'Добавить приложение', name: a => a.n[0] || 'Новое приложение', ic: a => a.ic, make: () => ({ on: 1, n: ['', ''], s: ['', ''], d: ['', ''], f: ['', ''], kw: '', ic: '', c1: '#1b6ec2', c2: '#123f7a', cat: D.cats[0]?.id || '', url: '', apk: '', sz: '', tag: ['', ''], big: 0, shots: [] }),
    html: (p, a) => `${two(p + '.n', 'Название', 40)}${one(p + '.url', 'Ссылка на приложение. Она начинается с https://', 400, 'type="url" placeholder="https://"')}${one(p + '.apk', 'Ссылка на файл APK. Файла нет: оставьте поле пустым', 400, 'type="url" placeholder="https://"')}${img(p + '.ic', 'Значок', 320)}${two(p + '.s', 'Короткое описание', 120)}${two(p + '.d', 'Полное описание', 1200, 4)}${two(p + '.f', 'Возможности. Каждая с новой строки', 600, 4)}<div class="g">${sel(p + '.cat', 'Группа', [['', 'Без группы'], ...D.cats.map(c => [c.id, c.n[0]])])}${one(p + '.sz', 'Размер APK', 20)}${col(p + '.c1', 'Цвет сверху')}${col(p + '.c2', 'Цвет снизу')}</div>${two(p + '.tag', 'Метка на карточке, например «Новое»', 24)}${one(p + '.kw', 'Слова для поиска и бота, через пробел', 400)}${sw(p + '.big', 'Широкая карточка')}<div class="im"><span>Снимки экрана, до 6</span><div class="row">${a.shots.map((s, i) => `<button class="sh" data-noshot="${p}.shots.${i}" aria-label="Убрать снимок"><img src="${esc(s)}" alt="">${ic('x')}</button>`).join('')}${a.shots.length < 6 ? `<label class="btn line s">${ic('plus')}Добавить<input type="file" accept="image/*" data-shot="${p}.shots" data-max="1400"></label>` : ''}</div></div>` },
  ban: { add: 'Добавить баннер', name: a => a.h[0] || 'Новый баннер', ic: a => a.im, make: () => ({ on: 1, h: ['', ''], p: ['', ''], im: '', c1: '#e6334a', c2: '#8b1230', bt: ['Открыть', 'Ашу'], act: '', from: '', to: '' }),
    html: p => `${two(p + '.h', 'Заголовок', 90)}${two(p + '.p', 'Текст', 220, 2)}${img(p + '.im', 'Картинка. Лучше широкая, например 1600 на 700')}<div class="g">${col(p + '.c1', 'Цвет слева')}${col(p + '.c2', 'Цвет справа')}${day(p + '.from', 'Показывать с')}${day(p + '.to', 'Показывать до')}</div>${two(p + '.bt', 'Текст кнопки', 30)}${act(p + '.act')}` },
  pos: { add: 'Добавить событие', name: a => a.h[0] || 'Новое событие', ic: a => a.im, make: () => ({ on: 1, h: ['', ''], p: ['', ''], im: '', c1: '#1480b3', day: today(), till: '', time: '', place: ['', ''], bt: ['Подробнее', 'Толығырақ'], act: '' }),
    html: p => `${two(p + '.h', 'Название события', 90)}${two(p + '.p', 'Описание', 600, 3)}${img(p + '.im', 'Афиша, картинка', 1200)}<div class="g">${day(p + '.day', 'Дата')}${day(p + '.till', 'Последний день, если дней несколько')}<label class="f"><span>Время</span><input type="time" data-p="${p}.time" value="${esc(at(p + '.time'))}"></label>${col(p + '.c1', 'Цвет')}</div>${two(p + '.place', 'Место', 90)}${two(p + '.bt', 'Текст кнопки', 30)}${act(p + '.act')}<p class="hint">После последнего дня событие само уходит с сайта.</p>` },
  ads: { add: 'Добавить рекламу', name: a => a.h[0] || 'Новая реклама', ic: a => a.im, make: () => ({ on: 1, h: ['', ''], p: ['', ''], im: '', c1: '#ffc933', bt: ['Открыть', 'Ашу'], act: '', from: '', to: '' }),
    html: p => `${two(p + '.h', 'Заголовок', 90)}${two(p + '.p', 'Текст', 300, 2)}${img(p + '.im', 'Картинка', 1000)}<div class="g">${col(p + '.c1', 'Цвет')}${day(p + '.from', 'Показывать с')}${day(p + '.to', 'Показывать до')}</div>${two(p + '.bt', 'Текст кнопки', 30)}${act(p + '.act')}` },
  cats: { add: 'Добавить группу', name: a => a.n[0] || 'Новая группа', make: () => ({ n: ['', ''] }), html: p => two(p + '.n', 'Название группы', 30), plain: 1 },
  'bot.qa': { add: 'Добавить ответ', name: a => a.q || 'Новый ответ', make: () => ({ q: '', a: ['', ''] }), html: p => `${one(p + '.q', 'Вопрос посетителя. Несколько видов: через запятую', 300)}${two(p + '.a', 'Ответ бота', 800, 3)}`, plain: 1 },
  'hol.own': { add: 'Добавить свой праздник', name: a => a.n[0] || 'Новый праздник', make: () => ({ on: 1, n: ['', ''], h: ['', ''], p: ['', ''], from: today(), to: today(), year: 1, look: 'spring', c1: '', c2: '', c3: '', fx: 'confetti' }),
    html: p => `${two(p + '.n', 'Название праздника', 60)}${two(p + '.h', 'Поздравление', 90)}${two(p + '.p', 'Текст под поздравлением', 240, 2)}<div class="g">${day(p + '.from', 'Первый день')}${day(p + '.to', 'Последний день')}${sel(p + '.look', 'Рисунок', [...Object.entries(HOL), ...Object.entries(SEASON)].map(([k, h]) => [k, h.n[0]]))}${sel(p + '.fx', 'Что летит по экрану', FX)}</div>${sw(p + '.year', 'Повторять каждый год')}<div class="g">${[['c1', 'Небо сверху', 0], ['c2', 'Небо снизу', 1], ['c3', 'Цвет кнопок', 6]].map(([k, l, i]) => `<label class="f c"><span>${l}</span><input type="color" data-p="${p}.${k}" value="${esc(at(p + '.' + k) || theme(at(p + '.look'), D.hol).pal[i])}"></label>`).join('')}</div>` }
};
const FX = [['', 'Ничего'], ['snow', 'Снег'], ['petals', 'Лепестки'], ['hearts', 'Сердца'], ['leaves', 'Листья'], ['confetti', 'Конфетти'], ['sparks', 'Искры'], ['notes', 'Ноты'], ['coins', 'Монеты'], ['fire', 'Салют']];
function list(k) {
  const c = LIST[k], l = at(k); return `<div class="ls" data-list="${k}">${l.map((a, i) => { const p = `${k}.${i}`, o = openId === k + a.id; return `<article class="it ${o ? 'o' : ''} ${c.plain || a.on ? '' : 'h'}"><div class="hd"><button class="nm" data-open="${esc(k + a.id)}" aria-expanded="${o}">${c.ic ? (c.ic(a) ? `<img src="${esc(c.ic(a))}" alt="">` : `<i style="background:${esc(a.c1)}"></i>`) : ''}<b>${esc(c.name(a))}</b>${c.plain || a.on ? '' : '<em>скрыто</em>'}</button><button data-mv="${p}" data-d="-1" aria-label="Выше" ${i ? '' : 'disabled'}>${ic('up')}</button><button data-mv="${p}" data-d="1" aria-label="Ниже" ${i < l.length - 1 ? '' : 'disabled'}>${ic('dn')}</button></div>${o ? `<div class="bd">${c.plain ? '' : sw(p + '.on', 'Показывать на сайте')}${c.html(p, a)}<div class="row"><button class="btn line s" data-dup="${p}">${ic('copy')}Копия</button><button class="btn line s" data-del="${p}">${ic('bin')}Удалить</button></div></div>` : ''}</article>`; }).join('')}<button class="btn" data-add="${k}">${ic('plus')}${c.add}</button></div>`;
}
// ---------- разделы ----------
const VIEW = {
  apps: () => `<h2>Приложения</h2><p class="hint">Порядок здесь такой же, как на сайте. Скрытую карточку посетители не видят.</p>${list('apps')}<h3>Группы приложений</h3>${list('cats')}`,
  ban: () => `<h2>Баннеры</h2><p class="hint">Баннеры стоят под первым экраном и меняются сами.</p>${list('ban')}`,
  pos: () => `<h2>Афиша</h2>${list('pos')}`,
  ads: () => `<h2>Реклама</h2>${list('ads')}`,
  hol: () => { const d = today(), all = spans(d, { ...D.hol, off: [] }), next = k => all.filter(x => x.k === k && x.to >= d).sort((a, b) => a.on < b.on ? -1 : 1)[0]; const cur = current(D.hol, d);
    return `<h2>Праздники</h2><div class="card">${sel('hol.m', 'Оформление сайта', [['auto', 'Само: праздник по календарю, иначе время года'], ['off', 'Только время года'], ...Object.entries(HOL).map(([k, h]) => [k, 'Всегда: ' + h.n[0]]), ...Object.entries(SEASON).map(([k, h]) => [k, 'Всегда: ' + h.n[0]]), ...D.hol.own.map(o => ['own:' + o.id, 'Всегда: ' + (o.n[0] || 'свой праздник')])], 'data-re')}<p class="hint">Сейчас на сайте: <b>${esc(theme(cur, D.hol).n?.[0] || '')}</b></p>${sw('hol.fx', 'Снег, лепестки и салют летят по экрану')}</div>
<h3>Свои праздники</h3><p class="hint">Например, день рождения магазина. Свой праздник важнее календаря.</p>${list('hol.own')}
<h3>Календарь Казахстана</h3><p class="hint">Снимите отметку, и сайт пропустит этот праздник. Даты айтов на 2027 год взяты из календаря ДУМК. На следующие годы даты расчётные: измените их, когда выйдет календарь.</p><div class="ls">${Object.entries(HOL).map(([k, h]) => { const n = next(k), o = openId === 'h' + k, t = D.hol.txt[k] || { h: ['', ''], p: ['', ''] }; return `<article class="it ${o ? 'o' : ''} ${D.hol.off.includes(k) ? 'h' : ''}"><div class="hd"><button class="nm" data-open="h${k}" aria-expanded="${o}"><i class="bg" style="background:linear-gradient(${h.pal[0]},${h.pal[1]})">${badge(k)}</i><b>${esc(h.n[0])}<small>${n ? date(n.on, 1) : 'дата не известна'}${h.st ? ', государственный' : ''}</small></b></button><label class="sw tg"><input type="checkbox" data-hol="${k}" ${D.hol.off.includes(k) ? '' : 'checked'} aria-label="Включить: ${esc(h.n[0])}"></label></div>${o ? `<div class="bd"><fieldset><legend>Поздравление</legend>${['Русский', 'Қазақша'].map((l, i) => `<label><span>${l}</span><input maxlength="90" data-ht="${k}.h.${i}" value="${esc(t.h[i])}" placeholder="${esc(h.h[i])}"></label>`).join('')}</fieldset><fieldset><legend>Текст под поздравлением</legend>${['Русский', 'Қазақша'].map((l, i) => `<label><span>${l}</span><input maxlength="240" data-ht="${k}.p.${i}" value="${esc(t.p[i])}"></label>`).join('')}</fieldset>${h.near ? `<label class="f"><span>Точная дата в этом или следующем году</span><input type="date" data-hd="${k}" value="${esc(D.hol.day[k] || '')}"></label>` : ''}<button class="btn line s" data-try="${k}">${ic('eye')}Посмотреть оформление</button></div>` : ''}</article>`; }).join('')}</div>`; },
  text: () => `<h2>Тексты и разделы</h2><div class="card">${two('brand.n', 'Название сайта', 40)}${img('brand.logo', 'Знак сайта', 320)}${two('hero.h', 'Главная фраза', 90)}${two('hero.p', 'Текст под ней', 260, 2)}${sw('hero.greet', 'Праздничное поздравление крупно вверху')}${sw('hero.hang', 'Значки приложений висят на первом экране')}${two('brand.by', 'Строка внизу сайта', 80)}</div><h3>Порядок разделов</h3><div class="ls">${D.sec.map(([k, on], i) => `<article class="it ${on ? '' : 'h'} ${openId === 's' + k ? 'o' : ''}"><div class="hd"><button class="nm" data-open="s${k}"><b>${esc(D.tit[k]?.[0] || TITLES[k][0])}</b></button><label class="sw tg"><input type="checkbox" data-sec="${i}" ${on ? 'checked' : ''} aria-label="Показывать раздел"></label><button data-mv="sec.${i}" data-d="-1" aria-label="Выше" ${i ? '' : 'disabled'}>${ic('up')}</button><button data-mv="sec.${i}" data-d="1" aria-label="Ниже" ${i < SECTIONS.length - 1 ? '' : 'disabled'}>${ic('dn')}</button></div>${openId === 's' + k ? `<div class="bd"><fieldset><legend>Заголовок раздела</legend>${[0, 1].map(j => `<label><span>${['Русский', 'Қазақша'][j]}</span><input maxlength="60" data-st="${k}.${j}" value="${esc(D.tit[k]?.[j] || '')}" placeholder="${esc(TITLES[k][j])}"></label>`).join('')}</fieldset></div>` : ''}</article>`).join('')}</div><h3>Контакты</h3><div class="card"><div class="g">${one('con.tel', 'Телефон', 24, 'inputmode="tel"')}${one('con.wa', 'WhatsApp, номер', 24, 'inputmode="tel"')}${one('con.tg', 'Telegram, имя без @', 40)}${one('con.ig', 'Instagram, имя без @', 40)}${one('con.mail', 'Почта', 120, 'inputmode="email"')}</div>${two('con.addr', 'Адрес', 160)}${two('con.hours', 'Время работы', 80)}</div>`,
  bot: () => `<h2>Бот</h2><div class="card">${sw('bot.on', 'Бот работает на сайте')}${sw('bot.ask', 'Посетитель может написать вам')}${two('bot.n', 'Имя бота', 30)}${two('bot.hi', 'Первые слова бота. Пусто: бот здоровается сам', 300, 2)}</div><h3>Свои ответы</h3><p class="hint">Бот сначала ищет ответ здесь. Приложения, праздники, афишу и контакты он берёт с сайта сам.</p>${list('bot.qa')}`,
  msg: () => `<h2>Сообщения</h2><p class="hint">Здесь вопросы посетителей и ответы бота. Видите их только вы.</p><div id="chats"><p>Загрузка…</p></div>`,
  ver: () => `<h2>Версии</h2><p class="hint">Сервер хранит последние 30 версий. Старая версия сначала открывается как черновик.</p><div id="vers"><p>Загрузка…</p></div>`
};
function view() {
  const m = $('main', E), y = m.scrollTop; m.innerHTML = VIEW[tab](); m.scrollTop = y; $$('.tabs button', E).forEach(b => b.setAttribute('aria-current', b.dataset.tab === tab)); const u = $('[data-tab=msg] b', E); u.hidden = !un; u.textContent = un; bar();
  if (tab === 'msg') chats(); if (tab === 'ver') vers();
}
// ---------- сообщения ----------
const when = s => new Intl.DateTimeFormat('ru', { timeZone: 'Asia/Almaty', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(s));
async function chats() {
  try { const r = await api('owner/chats'); un = r.unread; const b = $('#chats', E); if (!b) return; const u = $('[data-tab=msg] b', E); u.hidden = !un; u.textContent = un;
    b.innerHTML = r.list.map(c => `<button class="ct ${c.unread ? 'u' : ''}" data-chat="${c.id}"><b>${esc(c.name || 'Посетитель ' + c.id)}${c.need ? '<em>ждёт ответа</em>' : ''}</b><span>${esc(c.last)}</span><small>${when(c.at)}</small></button>`).join('') || '<p class="hint">Сообщений ещё нет.</p>'; } catch (e) { err(e); }
}
async function chat(id) {
  let r; try { r = await api('owner/chat', { id }); } catch (e) { return err(e); }
  const d = sheet(`<h3>${esc(r.name || 'Посетитель ' + id)}</h3>${r.contact ? `<p data-copy-ok>${esc(r.contact)}</p>` : ''}<div class="log" style="border-radius:14px;margin:14px 0;max-height:48vh">${r.list.map(m => `<div class="msg ${m.w === 'me' ? '' : m.w === 'own' ? 'own' : 'me'}"><small>${m.w === 'me' ? 'Посетитель' : m.w === 'own' ? 'Вы' : 'Бот'}, ${when(m.at)}</small>${esc(m.t)}</div>`).join('')}</div><label class="f"><span>Ваш ответ. Посетитель увидит его в чате на сайте</span><textarea rows="3" maxlength="1000" id="re"></textarea></label><div class="row" style="margin-top:12px"><button class="btn acc" data-s>${ic('send')}Ответить</button><button class="btn line" data-k>${ic('bin')}Удалить переписку</button></div>`, 'edf'); const l = $('.log', d); l.scrollTop = l.scrollHeight;
  $('[data-s]', d).onclick = async () => { const t = $('#re', d).value.trim(); if (!t) return; try { await api('owner/reply', { id, t }); d.close(); toast('Ответ отправлен.'); chats(); } catch (e) { toast(why(e, 'ru'), true); } };
  $('[data-k]', d).onclick = async () => { if (!await sure('Удалить эту переписку? Вернуть её нельзя.', 'Удалить')) return; try { await api('owner/drop', { id }); d.close(); chats(); } catch (e) { toast(why(e, 'ru'), true); } }; chats();
}
async function vers() {
  try { const r = await api('owner/versions'), b = $('#vers', E); if (b) b.innerHTML = r.list.map((v, i) => `<div class="ct"><b>Версия ${v.v}${i ? '' : ', сейчас на сайте'}</b><small>${when(v.at)}</small>${i ? `<button class="btn line s" data-ver="${v.v}">Открыть как черновик</button>` : ''}</div>`).join('') || '<p class="hint">Вы ещё ничего не публиковали.</p>'; } catch (e) { err(e); }
}
// ---------- картинки ----------
async function upload(file, max) {
  if (!/^image\//.test(file.type)) throw new Error('bad'); let src; try { src = await createImageBitmap(file); } catch { throw new Error('bad'); }
  const k = Math.min(1, max / Math.max(src.width, src.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(src.width * k)); c.height = Math.max(1, Math.round(src.height * k)); c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
  let b = await new Promise(r => c.toBlob(r, 'image/webp', .86)); if (!b || b.type !== 'image/webp') b = await new Promise(r => c.toBlob(r, 'image/png')); return (await api('owner/pic', undefined, { raw: b, ms: 60000 })).f;
}
// ---------- вход ----------
function shell(html, cls) { if (!E) { E = document.createElement('section'); E.className = 'ed'; document.body.append(E); wire(); } E.className = 'ed ' + (cls || ''); E.innerHTML = html; document.documentElement.style.overflow = 'hidden'; }
function leave() { E?.remove(); E = null; document.documentElement.style.overflow = ''; if (location.hash === '#vhod') history.replaceState(null, '', location.pathname + location.search); }
function login() {
  shell(`<form class="in"><h2>Вход владельца</h2><p class="hint">Пароль задаёт команда на ноутбуке: <b data-copy-ok>sudo vitrina parol</b></p><input type="text" name="username" autocomplete="username" value="owner" hidden><label class="f"><span>Пароль</span><input type="password" name="password" autocomplete="current-password" required></label><button class="btn acc">${ic('lock')}Войти</button><button type="button" class="btn line" data-a="exit">Вернуться на сайт</button></form>`, 'lg');
  const f = $('form', E); $('[name=password]', f).focus(); f.onsubmit = async e => { e.preventDefault(); const b = $('.btn', f); b.disabled = true; try { await api('login', { p: f.password.value }); await start(); const t = $('#toast'); if (t) t.className = ''; } catch (x) { b.disabled = false; f.password.value = ''; toast(why(x, 'ru'), true); } };
}
async function start() {
  const r = await api('owner/site'); V = r.v; un = r.unread; const k = store.json('draft'); dirty = false; D = clean(r.site);
  if (k?.site && JSON.stringify(clean(k.site)) !== JSON.stringify(D)) { if (k.v === V || await sure('На этом устройстве есть черновик от другой версии. Продолжить его?', 'Продолжить черновик', 'Взять версию с сайта')) { D = clean(k.site); dirty = true; } else store.set('draft', null); }
  paintShell();
}
function paintShell() {
  S.draft = false; shell(`<header><b>Редактор</b><span class="state"></span><button class="btn line s" data-a="see">${ic('eye')}Посмотреть</button><button class="btn acc s" data-a="publish">${ic('ok')}Опубликовать</button><button class="q" data-a="more" aria-label="Ещё">${ic('out')}</button></header><nav class="tabs">${TABS.map(([k, i, t]) => `<button data-tab="${k}">${ic(i)}<span>${t}</span>${k === 'msg' ? '<b hidden></b>' : ''}</button>`).join('')}</nav><main></main>`); view();
}
async function publish(force) {
  const miss = D.apps.find(a => a.on && !a.n[0] && !a.n[1]); if (miss) { tab = 'apps'; openId = 'apps' + miss.id; paintShell(); return toast('Введите название приложения.', true); }
  try { const r = await api('owner/publish', { v: V, site: D, force: force ? 1 : 0 }); V = r.v; D = clean(r.site); dirty = false; clearTimeout(timer); store.set('draft', null); S.draft = false; S.site = clean(pub(D, today())); store.set('site', JSON.stringify({ v: V, site: S.site })); $('.sb')?.remove(); draw(); if (E) paintShell(); toast('Опубликовано. Посетители видят новый вид.'); }
  catch (e) { if (e.message === 'old') { if (await sure('Сайт уже изменён на другом устройстве. Заменить его вашим черновиком?', 'Заменить')) return publish(true); return; } err(e); }
}
function see(k) {
  const site = clean(pub(D, today())); if (k) site.hol.m = k; S.draft = true; S.site = site; E.hidden = true; document.documentElement.style.overflow = ''; draw(); scrollTo(0, 0); $('.sb')?.remove();
  const b = document.createElement('div'); b.className = 'sb'; b.innerHTML = `<b>${k ? 'Так выглядит праздник' : 'Черновик. Посетители его не видят'}</b><button class="btn white">Вернуться в редактор</button>${!k && dirty ? '<button class="btn acc">Опубликовать</button>' : ''}`; document.body.append(b);
  $('.white', b).onclick = () => { b.remove(); S.draft = false; E.hidden = false; document.documentElement.style.overflow = 'hidden'; }; const p = $('.acc', b); if (p) p.onclick = () => { E.hidden = false; publish(); };
}
async function exit() { S.draft = false; leave(); const { fresh } = await import('./app.js'); const k = store.json('site'); if (k?.site) { S.site = clean(k.site); draw(); } fresh(); }
function wire() {
  E.addEventListener('input', e => {
    const t = e.target, p = t.dataset.p; if (p && t.type !== 'checkbox' && !('act' in t.dataset)) { put(p, t.value); const b = t.closest('.it')?.querySelector('.nm b'); if (b && /\.(n|h)\.0$|\.q$/.test(p)) b.textContent = t.value || '…'; }
    if (t.dataset.ht) { const [k, f, i] = t.dataset.ht.split('.'), o = D.hol.txt[k] ||= { h: ['', ''], p: ['', ''] }; o[f][i] = t.value; touch(); }
    if (t.dataset.st) { const [k, i] = t.dataset.st.split('.'); (D.tit[k] ||= ['', ''])[i] = t.value; touch(); }
  });
  E.addEventListener('change', async e => {
    const t = e.target, s = t.dataset; if ('bit' in s) { put(s.p, t.checked ? 1 : 0); if (s.p.endsWith('.on')) view(); } if ('act' in s) { put(s.p, t.value); view(); } if ('re' in s) view();
    if (s.hol) { D.hol.off = t.checked ? D.hol.off.filter(x => x !== s.hol) : [...D.hol.off, s.hol]; touch(); view(); } if (s.hd) { if (t.value) D.hol.day[s.hd] = t.value; else delete D.hol.day[s.hd]; touch(); view(); } if (s.sec) { D.sec[s.sec][1] = t.checked ? 1 : 0; touch(); view(); }
    if ((s.img || s.shot) && t.files[0]) { toast('Картинка загружается…'); try { const f = await upload(t.files[0], +s.max); if (s.img) put(s.img, f); else { at(s.shot).push(f); touch(); } view(); toast('Картинка загружена.'); } catch (x) { err(x); } t.value = ''; }
  });
  E.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return; const s = b.dataset;
    if (s.tab) { tab = s.tab; openId = ''; view(); $('main', E).scrollTop = 0; } else if (s.open) { openId = openId === s.open ? '' : s.open; view(); }
    else if (s.add) { const l = at(s.add), o = { id: rid(), ...LIST[s.add].make() }; l.push(o); openId = s.add + o.id; touch(); view(); $('.it.o', E)?.scrollIntoView({ block: 'start' }); }
    else if (s.mv) { const i = s.mv.lastIndexOf('.'), l = at(s.mv.slice(0, i)), n = +s.mv.slice(i + 1), m = n + +s.d; if (m >= 0 && m < l.length) { [l[n], l[m]] = [l[m], l[n]]; touch(); view(); } }
    else if (s.dup) { const i = s.dup.lastIndexOf('.'), k = s.dup.slice(0, i), l = at(k), n = +s.dup.slice(i + 1), o = structuredClone(l[n]); o.id = rid(); l.splice(n + 1, 0, o); openId = k + o.id; touch(); view(); }
    else if (s.del) { const i = s.del.lastIndexOf('.'), k = s.del.slice(0, i), l = at(k), n = +s.del.slice(i + 1); if (await sure(`Удалить «${LIST[k].name(l[n])}»?`, 'Удалить')) { l.splice(n, 1); openId = ''; touch(); view(); } }
    else if (s.noimg) { put(s.noimg, ''); view(); } else if (s.noshot) { const i = s.noshot.lastIndexOf('.'); at(s.noshot.slice(0, i)).splice(+s.noshot.slice(i + 1), 1); touch(); view(); }
    else if (s.try) see(s.try); else if (s.chat) chat(+s.chat);
    else if (s.ver) { try { const r = await api('owner/version', { v: +s.ver }); D = clean(r.site); dirty = true; touch(); tab = 'apps'; view(); toast('Версия открыта как черновик. Проверьте её и опубликуйте.'); } catch (x) { err(x); } }
    else if (s.a === 'see') see(); else if (s.a === 'publish') publish(); else if (s.a === 'exit') exit();
    else if (s.a === 'more') { const d = sheet(`<h3>Выйти из редактора?</h3><p class="hint">${dirty ? 'Черновик останется на этом устройстве.' : ''}</p><div class="row"><button class="btn" data-1>На сайт</button><button class="btn line" data-2>${ic('lock')}Закончить вход</button>${dirty ? '<button class="btn line" data-3>Удалить черновик</button>' : ''}</div>`, 'small'); $('[data-1]', d).onclick = () => { d.close(); exit(); }; $('[data-2]', d).onclick = async () => { d.close(); try { await api('owner/logout', {}); } catch { /* связи нет */ } exit(); }; const c = $('[data-3]', d); if (c) c.onclick = async () => { d.close(); store.set('draft', null); try { await start(); } catch (x) { err(x); } }; }
  });
}
export async function open() {
  if (E) { E.hidden = false; return; } if (!$('#edcss')) { const l = document.createElement('link'); l.id = 'edcss'; l.rel = 'stylesheet'; l.href = 'css/editor.css'; document.head.append(l); await new Promise(r => { l.onload = l.onerror = r; }); }
  try { await start(); } catch (e) { if (e instanceof Off) { toast('Нет связи с сервером. Включите ноутбук и повторите вход.', true); history.replaceState(null, '', location.pathname); return; } login(); }
}
