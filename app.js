// Экран сканера. Порядок: код → поиск → проверка карточки → запись в магазин по кнопке.
const CL = !!window.claude, C0 = window.JSCAN || {};
const F0 = {c: '', n: '', k: '', d: '', dk: '', sp: '', sk: '', p: '', q: '', nb: true, nu: false, np: ''}; // nb, nu, np — только для Nurgul Cleaning Almaty
const NEW = () => ({owns: {}, os: '', to: {}, tm: {}, hand: {}, auto: {}, base: null, by: '', none: 0, only: false, hint: '', phs: [], main: '', nks: '', no: {}, tr: {}, same: [], dup: 0, link: {}, ocr: null});
let S = {v: 'start', code: '', f: {...F0}, res: [], pick: -1, msg: '', busy: '', from: '', src: [], facts: [], bad: 0, pics: [], mk: '', ...NEW()}, PHS = [], JOBS = new Map(), SHOTS = [], RUN = 0, LIVE = null;
const noPh = () => { PHS = []; JOBS = new Map(); };
const AIP = CL ? AI.init() : Promise.resolve(false); // просмотрщик claude.ai отвечает не сразу
let TT; const toast = s => { const x = $('#toast'); x.textContent = s; x.classList.add('on'); clearTimeout(TT); TT = setTimeout(() => x.classList.remove('on'), 4500); };
const money = n => Math.round(+n || 0).toLocaleString('ru-RU') + ' ₸';
const hist = () => ld('hist', []);
const draft = () => sv('draft', {at: Date.now(), s: {...S, busy: '', msg: S.busy ? '' : S.msg}});
function remember(done) { if (!S.code) return; const L = hist().filter(x => x.code != S.code), old = hist().find(x => x.code == S.code) || {}; L.unshift({code: S.code, f: S.f, from: S.from, at: Date.now(), done: done || old.done || false}); sv('hist', L.slice(0, 60)); }
/* ===== Магазины =====
   S.owns[id] — товар с этим кодом в магазине (null — нет, undefined — не проверено). S.os — магазин, из которого открыта карточка.
   S.to[id] — писать ли в магазин. S.tm[id] — продавец решил это сам. S.hand[ck] — раздел выбрал продавец. */
let LG = null, CT = {}; // LG — магазин, в который входит продавец
const CLS = {id: '', ck: 'c'}; // личная страница Claude: магазинов нет, раздел один
const fits = x => !x.one || !isMan(S.code); // Nurgul Cleaning Almaty принимает только товары со штрихкодом
const shops = () => CL ? [CLS] : Shop.list.filter(fits);
const catsOf = x => x.ck == 'c' ? ALLC : CT[x.id] || [];
const names = L => L.map(x => '«' + x.name + '»').join(', ');
const aims = () => Shop.list.filter(x => S.to[x.id] && fits(x));
async function loadCats() { if (CL) return; oneCheck(); await Promise.all(Shop.list.filter(x => x.ck != 'c' && !CT[x.id]).map(async x => { try { CT[x.id] = await x.cats(); } catch (e) { console.warn(e); } })); if (S.v == 'card') { read(); draw(); autoCat(); } }
// Магазин отмечается сам, если товар в нём уже есть или у магазина есть подходящий раздел. «Жасмин» продаёт всё. Nurgul Cleaning Almaty продаёт средства для уборки.
function autoTo() { if (CL) return; const any = Shop.list.some(x => x.in); Shop.list.forEach(x => { if (!S.tm[x.id]) S.to[x.id] = x.ck == 'c' ? x.in || !any : x.in && !!(S.owns[x.id] || (x.one ? S.f.c == 'clean' : S.f[x.ck])); }); }
// Раздел выбирается по названию одним правилом для всех путей: каталог, поиск по названию, Claude. Выбор продавца не меняется.
// Экран не меняется, пока палец или мышь нажаты: иначе нажатие на кнопку теряется.
let DOWN = false; for (const [e, v] of [['pointerdown', true], ['pointerup', false], ['pointercancel', false]]) addEventListener(e, () => { DOWN = v; }, true);
const calm = async () => { const end = Date.now() + 3000; do await new Promise(r => setTimeout(r, DOWN ? 60 : 0)); while (DOWN && Date.now() < end); };
async function autoCat(hint) {
  const n = RUN, name = S.f.n || S.f.k; if (hint !== undefined) S.hint = hint; if (S.v != 'card') return; const L = shops().filter(x => !S.owns[x.id] && !S.hand[x.ck]);
  const got = [];
  if (name) for (const x of L) { const was = S.f[x.ck], c = x.ck == 'c' ? await Kinds.base(name, S.hint || '') : x.one ? '1' : Kinds.store(name, catsOf(x)); if (n != RUN) return; got.push([x, was, c]); }
  await calm(); if (n != RUN || S.v != 'card' || SAVING) return; read();
  for (const [x, was, c] of got) if (!S.owns[x.id] && !S.hand[x.ck] && S.f[x.ck] === was) { S.f[x.ck] = c; S.auto[x.ck] = !!c; }
  autoTo(); draft(); draw();
}
// Проверка кода в магазинах, куда продавец вошёл.
const owned = c => Promise.all(Shop.list.filter(x => x.in).map(async x => { try { return [x.id, await x.find(c)]; } catch (e) { console.warn(e); return [x.id, undefined]; } })).then(Object.fromEntries);
const oneCheck = () => { if (!CL) Shop.list.filter(x => x.many && ONE[x.id] === undefined).forEach(x => x.many().then(v => { ONE[x.id] = !v; drawPh(); }).catch(() => {})); };
async function ownCheck() { const c = S.code; if (CL || !c) return; const o = await owned(c); if (S.code != c || S.v != 'card') return; read(); S.owns = {...S.owns, ...o}; const x = Shop.list.find(x => S.owns[x.id]); if (x && !S.os && !S.f.n && !S.f.k) { RUN++; S.busy = ''; return mine(x.id); } autoTo(); draft(); draw(); }
function mine(id) { const f = Shop.get(id).form(S.owns[id]); S.os = id; S.phs = f.photos; S.by = f.by || ''; PHS = PHS.filter(p => !p.auto || p.o >= skipN(S.by, S.phs.length)); delete f.photos; delete f.by; S.f = {...F0, ...f}; Shop.list.forEach(x => { const o = S.owns[x.id]; if (o) S.f[x.ck] = x.form(o)[x.ck]; }); S.base = {...S.f}; S.msg = ''; autoTo(); draft(); draw(); autoCat(); }
const stat = x => { const o = S.owns[x.id]; if (!x.in) return t('Нужен вход|Кіру керек'); if (o === undefined) return S.busy ? t('Проверяю…|Тексерілуде…') : t('Магазин не ответил|Дүкен жауап бермеді'); if (!o) return t('Товара ещё нет|Тауар әлі жоқ'); const f = x.form(o); return t('Уже есть|Бар') + ': ' + money(f.p) + ', ' + (f.q === '' ? t('количество не указано|саны көрсетілмеген') : f.q + ' ' + t('шт.|дана')); };
const sel = x => { if (x.one) return ''; const f = S.f, L = catsOf(x), id = 'c' + (x.id && '-' + x.id); return `<label for="${id}">${t('Раздел|Бөлім')}${x.name ? ' «' + E(x.name) + '»' : ''}</label><select id="${id}" data-ck="${x.ck}"><option value="">${L.length ? t('Выберите раздел|Бөлімді таңдаңыз') : t('Разделы загружаются…|Бөлімдер жүктелуде…')}</option>${L.map(c => `<option value="${E(c.id)}" ${c.id == f[x.ck] ? 'selected' : ''}>${E(t(c.n))}</option>`).join('')}</select>${(f.n || f.k) && !S.busy && !S.owns[x.id] ? `<p class="m">${!f[x.ck] ? t('Раздел не определён. Выберите раздел сами.|Бөлім анықталмады. Бөлімді өзіңіз таңдаңыз.') : S.auto[x.ck] ? t('Раздел выбран по названию. Проверьте его.|Бөлім атауы бойынша таңдалды. Тексеріңіз.') : ''}</p>` : ''}`; };
// Товар для уборки: клиент покупает его, выбирает для своей уборки, или и то и другое. Настройки товара, который уже есть, берутся из приложения один раз.
function useBox(x) {
  const o = S.owns[x.id], f = S.f; if (o && S.nks !== o.id) { S.nks = o.id; const g = x.form(o); f.nb = g.nb; f.nu = g.nu; f.np = g.np; }
  const sw = (id, l) => `<label class="ck"><input type="checkbox" id="${id}" ${f[id] ? 'checked' : ''}><span><b>${l}</b></span></label>`;
  return sw('nb', t('Продавать клиенту|Клиентке сату')) + sw('nu', t('Использовать в уборке|Тазалауда қолдану')) + (f.nu ? `<label for="np">${t('Цена за одну уборку, ₸ (0: без доплаты)|Бір тазалау бағасы, ₸ (0: қосымша ақысыз)')}</label><input id="np" inputmode="numeric" value="${E(f.np)}">` : '') + `<p class="m">${t('Приложение хранит одно фото и до 500 знаков описания.|Қолданба бір фото және 500 таңбаға дейін сипаттама сақтайды.')}</p>`;
}
const stores = () => `<h2>${t('Куда записать товар|Тауарды қайда жазу керек')}</h2><p class="m">${t('Отметьте магазины. Кнопка внизу запишет товар только в них.|Дүкендерді белгілеңіз. Төмендегі түйме тауарды тек соларға жазады.')}</p>${Shop.list.filter(fits).map(x => { const o = S.owns[x.id], on = !!S.to[x.id]; return `<div class="sw" data-on="${on}"><label><input type="checkbox" data-to="${x.id}" ${on ? 'checked' : ''}><span><b>${E(x.name)}</b><small>${E(stat(x))}</small></span></label>${on && !x.in ? `<button class="b o" type="button" data-in="${x.id}">${t('Войти|Кіру')}</button>` : ''}${on && o ? `<p class="m">${S.os == x.id ? t('Кнопка обновит этот товар.|Түйме осы тауарды жаңартады.') : t('Кнопка обновит цену, количество и то, что вы здесь исправите.|Түйме бағасын, санын және осында түзеткеніңізді жаңартады.')}</p>` : ''}${on ? sel(x) + (x.one ? useBox(x) : '') : ''}</div>`; }).join('')}`;
const accts = () => `<h2>${t('Магазины|Дүкендер')}</h2><p class="m">${t('Войдите в каждый магазин один раз. Сканер будет связан с ними.|Әр дүкенге бір рет кіріңіз. Сканер солармен байланысады.')}</p><div class="st">${Shop.list.map(x => `<button type="button" ${x.in ? `data-out="${x.id}"` : `data-in="${x.id}"`} aria-pressed="${!!x.in}">${E(x.name)}<small>${x.in ? t('связан · выйти|байланысты · шығу') : t('войти|кіру')}</small></button>`).join('')}</div>`;
/* ===== Рисунок: прочитанный штрихкод ===== */
const ART = (() => { const w = [3, 1, 2, 5, 1, 3, 1, 4, 2, 1, 5, 2, 1, 3, 4, 1, 2, 2, 5, 1, 3, 1, 4, 1, 2, 3, 1, 5, 2, 1, 3, 2]; let x = 10, s = ''; w.forEach((a, i) => { if (i % 2 == 0) s += `<rect x="${x}" y="${i % 6 ? 26 : 18}" width="${a * 3}" height="${i % 6 ? 108 : 124}"/>`; x += a * 3 + 1; }); return `<svg class="art" viewBox="0 0 300 160" role="img" aria-label="${t('Штрихкод прочитан|Штрихкод оқылды')}"><rect x="0" y="6" width="300" height="148" rx="16" fill="#fff"/><g fill="#2b1216">${s}</g><g transform="translate(246 100)"><circle r="46" fill="#fff"/><circle r="37" fill="#c8102e"/><path d="M-17 1 -5 13 18 -12" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/></g><rect x="-4" y="76" width="308" height="5" rx="2" fill="#ffc928"/></svg>`; })();
/* ===== Экраны ===== */
const fileB = (l, id, cam, cls = 'o', many) => `<label class="b ${cls}" style="margin-top:0">${l}<input type="file" accept="image/*" ${cam ? 'capture="environment"' : ''} ${many ? 'multiple' : ''} id="${id}" hidden></label>`;
const V = {
  start: () => `<div class="top">${ART}<h1>${t('Один скан. Готовая карточка.|Бір скан. Дайын карточка.')}</h1><p>${t('Наведите камеру на штрихкод. Проверьте карточку. Добавьте товар в магазин.|Камераны штрихкодқа бағыттаңыз. Карточканы тексеріңіз. Тауарды дүкенге қосыңыз.')}</p><button class="b sun" id="scan" type="button">${t('Сканировать штрихкод|Штрихкодты сканерлеу')}</button><div class="r">${fileB(t('Снять код|Кодты түсіру'), 'shot', 1)}${fileB(t('Из галереи|Галереядан'), 'gal')}</div><form class="r" id="nf"><input id="num" inputmode="numeric" maxlength="14" aria-label="${t('Цифры под кодом|Код астындағы сандар')}" placeholder="${t('Цифры под кодом|Код астындағы сандар')}"><button class="b sun fit">${t('Найти|Табу')}</button></form></div>${CL ? '' : `<section><h2>${t('Товар без штрихкода|Штрихкодсыз тауар')}</h2><p class="m">${t('Снимите товар и введите название. Второй язык заполнится сам.|Тауарды түсіріп, атауын енгізіңіз. Екінші тіл өзі толтырылады.')}</p><div class="r">${fileB(t('Снять товар|Тауарды түсіру'), 'man', 1, '')}<button class="b o" type="button" id="mano">${t('Ввести без фото|Фотосыз енгізу')}</button></div></section>`}
${window.Svc && Svc.on ? Svc.start() : ''}${Shop.on ? `<section>${accts()}</section>` : ''}
${CL && C0.APP ? `<section><div class="note"><b>${t('Сканируйте в приложении Scanner Product|Scanner Product қолданбасында сканерлеңіз')}</b><p>${t('Там поиск идёт по базам штрихкодов. Эта страница пишет описание.|Онда іздеу штрихкод базалары бойынша жүреді. Бұл бет сипаттама жазады.')}</p><a class="b" target="_blank" rel="noopener" href="${E(C0.APP)}">${t('Открыть приложение|Қолданбаны ашу')}</a></div></section>` : ''}${hist().length ? `<section><h2>${t('Последние карточки|Соңғы карточкалар')}</h2>${hist().slice(0, 10).map((h, i) => `<button class="v" type="button" data-h="${i}">${E(h.f.n || h.f.k || t('Без названия|Атаусыз'))}<small>${E(h.code)}${h.done ? ' · ' + (h.done === true ? t('добавлен в магазин|дүкенге қосылды') : t('в магазинах|дүкендерде') + ': ' + E(h.done)) : ''}</small></button>`).join('')}</section>` : ''}`,
  login: () => LGC ? `<section><h2>${t('Код из Google Authenticator|Google Authenticator коды')}</h2><p class="m">${t('Пароль верный. Введите 6 цифр для|Құпиясөз дұрыс. 6 санды енгізіңіз:')} «${E(LG.name)}».</p><form id="cf"><label for="cd0">${t('Код из 6 цифр|6 саннан тұратын код')}</label><input id="cd0" inputmode="numeric" autocomplete="one-time-code" maxlength="7"><div class="r"><button class="b">${t('Войти|Кіру')}</button></div></form><div class="r"><button class="b o" type="button" id="back">${t('Назад|Артқа')}</button></div></section>` : `<section><h2>${t('Вход продавца|Сатушының кіруі')}</h2><p class="m">${t('Номер и пароль такие же, как в магазине|Нөмір мен құпиясөз мына дүкендегідей:').replace('как в магазине', LG.one ? 'как в приложении' : 'как в магазине')} «${E(LG.name)}».</p><form id="lf"><label for="ph0">${t('Номер телефона|Телефон нөмірі')}</label><input id="ph0" type="tel" autocomplete="username" placeholder="+7"><label for="pw0">${t('Пароль|Құпиясөз')}</label><input id="pw0" type="password" autocomplete="current-password"><div class="r"><button class="b">${t('Войти|Кіру')}</button></div></form><div class="r"><button class="b o" type="button" id="back">${t('Назад|Артқа')}</button></div></section>`,
  card: () => {
    const f = S.f, man = isMan(S.code), o = S.os ? S.owns[S.os] : null, cp = CL ? id => `<button type="button" data-cp="${id}">${t('Копировать|Көшіру')}</button>` : () => '';
    const inp = (id, l, a) => `<div class="lh"><label for="${id}">${t(l)}</label>${cp(id)}</div>${a ? `<textarea id="${id}">${E(f[id])}</textarea>` : `<input id="${id}" value="${E(f[id])}">`}${CL ? '' : `<p class="m tr" data-tr="${id}">${trHint(id)}</p>`}`;
    // Без штрихкода продавец начинает с фото и названия, поэтому порядок другой.
    const B = {st: CL ? '' : stores(), ph: `${!CL ? `<div id="phx">${phBox()}</div><div class="r">${fileB(t('Снять товар|Тауарды түсіру'), 'pp1', 1)}${fileB(t('Из галереи|Галереядан'), 'pp2', 0, 'o', 1)}</div><div id="ocr">${ocrBox()}</div>` : ''}`, pr: `${!CL ? `<div class="r"><div><label for="p">${t('Цена, ₸|Бағасы, ₸')}</label><input id="p" inputmode="decimal" value="${E(f.p)}"></div><div><label for="q">${t('Количество|Саны')}</label><input id="q" inputmode="numeric" value="${E(f.q)}"></div></div>` : ''}`, nm: `${inp('n', 'Название (рус.)|Атауы (орыс.)')}${!CL && !o && !man ? `<div class="r"><button class="b o" type="button" id="byname">${t('Найти описание по названию|Сипаттаманы атауы бойынша табу')}</button></div>` : ''}${inp('k', 'Название (қаз.)|Атауы (қаз.)')}`, tx: `${inp('d', 'Описание (рус.)|Сипаттама (орыс.)', 1)}${inp('dk', 'Описание (қаз.)|Сипаттама (қаз.)', 1)}${inp('sp', 'Характеристики (рус.)|Сипаттамалары (орыс.)', 1)}${inp('sk', 'Характеристики (қаз.)|Сипаттамалары (қаз.)', 1)}${''}
${!CL ? `<div class="r"><button class="b o" type="button" id="trn">${man ? t('Перевести пустые поля|Бос өрістерді аудару') : t('Перевести на казахский|Қазақшаға аудару')}</button></div>` : ''}`};
    return `<section>${man ? `<h2>${t('Товар без штрихкода|Штрихкодсыз тауар')}</h2><p class="m">${t('Код магазина|Дүкен коды')}: ${E(S.code)}</p>` : `<p class="m">${t('Штрихкод|Штрихкод')}</p><p class="code">${E(S.code)}</p>`}
${S.busy ? `<div class="note"><span class="sp"></span>${E(S.busy)}${CL ? `<div class="r"><button class="b o" type="button" id="stop">${t('Остановить|Тоқтату')}</button></div>` : ''}</div>` : S.msg ? `<div class="note"><p>${E(S.msg)}</p>${!CL && C0.CLAUDE && !o && f.n && S.only ? `<div class="r"><a class="b" target="_blank" rel="noopener" href="${E(clink())}">${t('Собрать описание с Claude|Сипаттаманы Claude-пен жинау')}</a></div>` : ''}</div>` : ''}
${o ? `<div class="note ok"><b>${t('Этот товар уже есть в магазине|Бұл тауар дүкенде бар')} ${E(names(Shop.list.filter(x => S.owns[x.id])))}</b><p>${E(o.name || o.title_ru)}</p><p>${t('Измените цену или остаток. Затем сохраните.|Бағаны немесе қалдықты өзгертіңіз. Содан кейін сақтаңыз.')}</p></div>` : ''}
${CL && !S.busy ? `<h2>${t('Снимок упаковки|Қаптама суреті')}</h2><p class="m">${t('Снимите лицевую сторону с названием. Затем снимите состав.|Атауы бар алдыңғы бетін түсіріңіз. Содан кейін құрамын түсіріңіз.')}</p><div class="r">${fileB(t('Снять|Түсіру'), 'pk1', 1)}${fileB(t('Из галереи|Галереядан'), 'pk2')}</div><div class="ph">${SHOTS.map(x => `<img src="${x.u}" alt="${t('Снимок упаковки|Қаптама суреті')}">`).join('')}</div><div class="r"><button class="b" type="button" id="ask">${f.n ? t('Собрать заново|Қайта жинау') : t('Собрать карточку|Карточканы жинау')}</button></div>` : ''}
${!S.busy && !o && !man ? `<div class="r"><a class="b o" target="_blank" rel="noopener" href="https://www.google.com/search?q=${encodeURIComponent(S.code)}">${t('Код в Google|Код Google-де')}</a>${f.n ? `<a class="b o" target="_blank" rel="noopener" href="https://www.google.com/search?q=${encodeURIComponent(f.n)}">${t('Название в Google|Атауы Google-де')}</a>` : ''}</div>` : ''}
${!CL && S.none && !S.busy && !o && !f.n ? `<div class="note"><b>${t('Составьте карточку по названию|Карточканы атауы бойынша жасаңыз')}</b><p>${t('Введите товар, марку и размер с упаковки.|Қаптамадан тауарды, маркасын және өлшемін енгізіңіз.')}</p><form id="nmf"><input id="n2" aria-label="${t('Название с упаковки|Қаптамадағы атауы')}" placeholder="${t('Например: чай Tess 100 г|Мысалы: Tess шайы 100 г')}"><div class="r"><button class="b">${t('Составить карточку|Карточка жасау')}</button></div></form>${C0.CLAUDE ? `<p>${t('Или снимите надпись. Снимок нужен только для чтения. В магазин он не попадёт.|Немесе жазуын түсіріңіз. Сурет тек оқу үшін керек. Дүкенге ол түспейді.')}</p><a class="b o" target="_blank" rel="noopener" href="${E(clink())}">${t('Снять надпись на упаковке|Қаптамадағы жазуды түсіру')}</a>` : ''}</div>` : ''}${S.res.length > 1 ? `<h2 style="margin-top:16px">${t('Варианты|Нұсқалар')}</h2><p class="m">${t('Сравните с упаковкой. В базах бывают ошибки.|Қаптамамен салыстырыңыз. Базаларда қате болады.')}</p>${S.res.map((r, i) => `<button class="v" type="button" data-r="${i}" aria-pressed="${i == S.pick}">${E(r.title)}<small>${E(r.from)}</small></button>`).join('')}` : ''}</section>
<section>${man ? B.ph + B.nm + `<div id="same">${sameBox()}</div>` + B.pr + B.st + B.tx : B.st + B.ph + B.pr + (CL ? sel(CLS) : '') + B.nm + B.tx}
${S.from ? `<p class="m">${t('Источник|Дереккөз')}: ${E(S.from)}</p>` : ''}
${S.facts.length ? `<h2 style="margin-top:16px">${t('Откуда факты|Деректер қайдан')}</h2><ul class="src">${S.facts.map(x => `<li>${E(x.k)}: ${E(x.v)}<br><small>${x.src == 'pack' ? t('с упаковки|қаптамадан') : /^https:\/\//.test(x.url || '') ? `<a href="${E(x.url)}" target="_blank" rel="noopener">${E(x.url.split('/')[2])}</a>` : t('из интернета, страница не указана|интернеттен, бет көрсетілмеген')}</small></li>`).join('')}</ul>` : ''}
${S.src.length ? `<h2 style="margin-top:16px">${t('Страницы поиска|Іздеу беттері')}</h2><ul class="src">${S.src.map(x => `<li><a href="${E(x.url)}" target="_blank" rel="noopener">${E(x.title || x.url)}</a></li>`).join('')}</ul>` : ''}
${!CL && C0.CLAUDE && !o && f.n && !S.only ? `<div class="r"><a class="b" target="_blank" rel="noopener" href="${E(clink())}">${t('Собрать описание с Claude|Сипаттаманы Claude-пен жинау')}</a></div>` : ''}</section>
<div class="bar">${CL ? (C0.APP ? `<a class="b" id="move" target="_blank" rel="noopener" href="#">${t('Перенести в магазин|Дүкенге жіберу')}</a>` : `<button class="b" type="button" id="cpall">${t('Скопировать карточку|Карточканы көшіру')}</button>`) : `<button class="b" type="button" id="save" ${S.busy ? 'disabled' : ''}>${aims().length ? t('Записать в|Жазу') + ' ' + E(names(aims())) : t('Отметьте магазин|Дүкенді белгілеңіз')}</button>`}<div class="r"><button class="b o" type="button" id="next">${t('Сканировать следующий|Келесісін сканерлеу')}</button></div></div>`;
  }
};
const link = () => C0.APP + '#card=' + b64(JSON.stringify({code: S.code, c: S.f.c, n: S.f.n, k: S.f.k, d: S.f.d, dk: S.f.dk, sp: S.f.sp, sk: S.f.sk, mk: S.mk}));
function draw(top) { DRAWING = true; try { draw0(top); } finally { DRAWING = false; } }
function draw0(top) {
  const y = scrollY, ae = document.activeElement, fid = !top && ae && /^(INPUT|TEXTAREA)$/.test(ae.tagName) && ae.type != 'file' && ae.type != 'checkbox' ? ae.id : '', sel0 = fid ? [ae.selectionStart, ae.selectionEnd] : 0; $('#v').dataset.v = S.v; $('#v').innerHTML = (V[S.v] || V.start)(); $('#hd').innerHTML = `<button type="button" id="lng">${lang == 'ru' ? 'ҚАЗ' : 'РУС'}</button>`; document.documentElement.lang = lang;
  const mv = $('#move'); if (mv) mv.href = link(); scrollTo(0, top ? 0 : y);
  const fe = fid && $('#' + fid); if (fe) { fe.focus({preventScroll: true}); try { fe.setSelectionRange(...sel0); } catch (e) {} } // клавиатура телефона не закрывается
}
const go = v => { S.v = v; draw(1); };
const read = () => { if (S.v != 'card') return; ['n', 'k', 'd', 'dk', 'sp', 'sk', 'p', 'q'].forEach(i => { const e = $('#' + i); if (e) S.f[i] = e.value; }); ['nb', 'nu'].forEach(i => { const e = $('#' + i); if (e) S.f[i] = e.checked; }); if ($('#np')) S.f.np = $('#np').value; document.querySelectorAll('[data-ck]').forEach(e => { if (e.options.length > 1) S.f[e.dataset.ck] = e.value; }); };
/* ===== Камера и снимок ===== */
function closeCam() { clearTimeout(HT); if (LIVE) LIVE.stop(); LIVE = null; $('#cam').hidden = true; }
// В приложении Claude живой камеры нет. Там кнопка сразу открывает камеру телефона для снимка.
let NOCAM = false, HT; const byShot = () => { const x = $('#shot'); if (x) x.click(); };
async function openCam() {
  if (NOCAM || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return byShot();
  $('#cam').hidden = false; $('#camt').textContent = t('Наведите рамку на штрихкод|Жақтауды штрихкодқа бағыттаңыз'); $('#camx').textContent = t('Закрыть|Жабу'); $('#caml').textContent = t('Свет|Жарық'); $('#caml').hidden = true; $('#camz').innerHTML = '';
  clearTimeout(HT); HT = setTimeout(() => { if (LIVE) $('#camt').textContent = t('Держите телефон в 15–20 см от кода. Или закройте камеру и нажмите «Снять код».|Телефонды кодтан 15–20 см ұстаңыз. Немесе камераны жауып, «Кодты түсіру» түймесін басыңыз.'); }, 9000);
  try {
    const l = await ScanCore.live($('#vid'), (c, pic) => { LIVE = null; clearTimeout(HT); $('#cam').hidden = true; got(c, pic); }); if ($('#cam').hidden) return l.stop(); LIVE = l; let on = false;
    if (l.torch) { $('#caml').hidden = false; $('#caml').onclick = () => l.torch(on = !on).catch(() => {}); }
    if (l.zooms.length) { const Z = v => { l.zoom(v).catch(() => {}); $('#camz').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x.dataset.z == v)); }; $('#camz').innerHTML = l.zooms.map(v => `<button type="button" data-z="${v}">${v}×</button>`).join(''); $('#camz').onclick = e => { const x = e.target.closest('[data-z]'); if (x) Z(+x.dataset.z); }; Z(l.zooms.includes(2) ? 2 : 1); }
  } catch (e) { console.warn(e); closeCam(); NOCAM = true; toast(t('Живая камера здесь закрыта. Снимите код: приложение прочитает его со снимка.|Тікелей камера мұнда жабық. Кодты түсіріңіз: қолданба оны суреттен оқиды.')); byShot(); }
}
const shrink = (file, max = 1000) => new Promise((ok, no) => { const u = URL.createObjectURL(file), i = new Image(); i.onload = () => { const k = Math.min(1, max / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(i.naturalWidth * k)); c.height = Math.max(1, Math.round(i.naturalHeight * k)); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(u); c.toBlob(b => b ? ok({b, u: URL.createObjectURL(b)}) : no(), 'image/jpeg', .84); }; i.onerror = () => { URL.revokeObjectURL(u); no(); }; i.src = u; });
async function shot(f) { toast(t('Читаю код…|Код оқылуда…')); let c = ''; try { c = await ScanCore.image(f); } catch (e) {} c ? got(c, f) : toast(t('Код не прочитан. Снимите код с 15–20 см, чтобы полосы были резкими. Или введите цифры.|Код оқылмады. Кодты 15–20 см қашықтан, жолақтары анық болатындай түсіріңіз. Немесе сандарды енгізіңіз.')); }
/* ===== Поиск ===== */
// Одни цифры поиск в интернете почти не находит. Товар находится по названию с упаковки.
const NEED = 'Снимите лицевую сторону упаковки. Поиск начнётся сам.';
async function got(c, pic, auto = true, name = '') {
  c = ScanCore.norm(c); if (!ScanCore.valid(c)) return toast(t('В коде ошибка. Проверьте цифры.|Кодта қате бар. Сандарды тексеріңіз.'));
  $('#toast').classList.remove('on'); RUN++; noPh(); SHOTS = []; Kinds.load(); S = {v: 'card', code: c, f: {...F0, sp: skBar('', c), sk: skBar('', c, 1)}, res: [], pick: -1, msg: '', busy: '', from: '', src: [], facts: [], bad: 0, pics: [], mk: '', ...NEW()}; draw(1); loadCats();
  if (!CL) return isMan(c) ? manBack() : look();
  const h = hist().find(x => x.code == c && (x.f.n || x.f.k)); if (h) { S.f = {...F0, ...h.f}; S.from = h.from || ''; S.none = 0; S.msg = 'Карточка этого кода уже есть. Проверьте её или соберите заново.'; draft(); return draw(); }
  if (name) { S.f.n = name; draft(); draw(); return ask(); } // название пришло из приложения: поиск начинается сам
  if (!auto) { S.msg = NEED; draft(); return draw(); }
  if (pic) try { SHOTS = [await shrink(pic, 1600)]; } catch (e) {}
  if (S.code != c) return; if (SHOTS.length) return ask(); S.msg = NEED; draft(); draw();
}
/* ===== Товар без штрихкода =====
   Продавец снимает товар и вводит название на любом языке. Код магазина создаёт приложение: по нему товар находится снова. */
async function hand(files) {
  const c = newMan(); $('#toast').classList.remove('on'); RUN++; noPh(); SHOTS = []; Kinds.load();
  S = {v: 'card', code: c, f: {...F0, sp: skBar('', c), sk: skBar('', c, 1)}, res: [], pick: -1, msg: '', busy: '', from: '', src: [], facts: [], bad: 0, pics: [], mk: '', ...NEW()}; Shop.list.forEach(x => { if (x.in) S.owns[x.id] = null; }); autoTo(); draft(); draw(1); loadCats();
  if (files) await addFiles(files); else { const e = $('#n'); if (e) e.focus({preventScroll: true}); }
}
async function manBack() {
  const c = S.code, h = hist().find(x => x.code == c); if (h) S.f = {...S.f, ...h.f}; S.busy = t('Ищу товар в магазинах…|Тауар дүкендерден ізделуде…'); draw(); const o = await owned(c); if (S.code != c || S.v != 'card') return; read(); S.busy = ''; S.owns = o; const x = Shop.list.find(x => o[x.id]); if (x) return mine(x.id); autoTo(); draft(); draw();
}
// Похожий товар в магазине: продавец открывает его и не создаёт второй.
const codeOf = f => { const m = ((f.sp || '') + '\n' + (f.sk || '')).match(/(?:Штрих-?код|Код магазина|Дүкен коды)\s*:\s*(\d{8,14})/i), c = m && ScanCore.norm(m[1]); return c && ScanCore.valid(c) ? c : ''; };
const sameBox = () => !isMan(S.code) || S.os || !S.same.length ? '' : `<div class="note"><b>${t('Похожий товар уже есть|Ұқсас тауар бар')}</b><p>${t('Нажмите товар, чтобы открыть его. Второй товар не появится.|Тауарды ашу үшін оны басыңыз. Екінші тауар пайда болмайды.')}</p>${S.same.map((a, i) => { const f = Shop.get(a.id).form(a.o); return `<button class="v" type="button" data-sm="${i}">${E(f.n || f.k)}<small>${E(Shop.get(a.id).name)} · ${E(money(f.p))}${f.q === '' ? '' : ' · ' + E(f.q) + ' ' + t('шт.|дана')}</small></button>`; }).join('')}</div>`;
const nameKey = f => [f.n, f.k].map(x => fNorm(x)).filter(Boolean);
async function findSame(L, exact) {
  const f = S.f, Q = [...new Set([f.n.trim(), f.k.trim()])].filter(x => x.length > 2), out = [];
  for (const x of L) for (const q of Q) for (const o of await x.like(q) || []) { const k = x.form(o); if ((!exact || nameKey(k).some(z => nameKey(f).includes(z))) && !out.some(a => a.id == x.id && a.o.id == o.id)) out.push({id: x.id, o}); }
  return out.slice(0, 5);
}
async function same() {
  if (!isMan(S.code) || S.os) return; const c = S.code, k = S.f.n + '|' + S.f.k; if (k == S.sk0) return; S.sk0 = k; let L = []; try { L = await findSame(Shop.list.filter(x => x.in && fits(x))); } catch (e) { console.warn(e); return; }
  await calm(); if (S.code != c || S.os || S.sk0 != k) return; S.same = L; const e = $('#same'); if (e) e.innerHTML = sameBox();
}
async function openSame(i) {
  const a = S.same[i]; if (!a) return; read(); const c = codeOf(Shop.get(a.id).form(a.o)), n = ++RUN; if (c) S.code = c; S.same = []; S.link = c ? {} : {[a.id]: a.o.id}; const o = c ? await owned(c) : S.owns; if (n != RUN) return; S.owns = {...o, [a.id]: o[a.id] || a.o}; S.tr = {}; mine(a.id);
}
/* ===== Автоматический перевод =====
   Поле второго языка заполняется само, когда продавец закончил ввод. S.tr[поле] — текст, который поставил перевод. Текст продавца перевод не меняет. */
const PR = {n: ['k', 'ru', 'kk'], k: ['n', 'kk', 'ru'], d: ['dk', 'ru', 'kk'], dk: ['d', 'kk', 'ru'], sp: ['sk', 'ru', 'kk'], sk: ['sp', 'kk', 'ru']}, TRS = new Map(); // TRS — переводы, которые ещё идут
const bare = s => String(s || '').split('\n').filter(l => l.trim() && !BARX.test(l)).join('\n');
const trHint = b => TRS.has(b) ? t('Перевожу…|Аударылуда…') : S.trBad && S.trBad[b] && !bare(S.f[b]) ? t('Перевод не получен. Введите текст сами.|Аударма алынбады. Мәтінді өзіңіз енгізіңіз.') : S.tr[b] !== undefined && S.tr[b] === S.f[b] && bare(S.f[b]) ? t('Переведено автоматически. Проверьте текст.|Автоматты түрде аударылды. Мәтінді тексеріңіз.') : '';
const showF = b => { const e = $('#' + b); if (e && e.value !== S.f[b]) e.value = S.f[b]; document.querySelectorAll('[data-tr]').forEach(h => { h.textContent = trHint(h.dataset.tr); }); };
function autoTr(a) {
  if (CL || S.v != 'card' || S.busy || !PR[a]) return; read(); const f = S.f; if (S.tr[a] !== undefined) { if (S.tr[a] === f[a]) return; delete S.tr[a]; }
  if (/^[nd]$/.test(a) && KK.test(f[a]) && !f[PR[a][0]].trim()) { const b = PR[a][0]; f[b] = f[a]; f[a] = ''; showF(a); showF(b); toast(t('Это казахский текст. Он перенесён в казахское поле.|Бұл қазақша мәтін. Ол қазақша өріске көшірілді.')); a = b; }
  const [b, from, to] = PR[a], v = f[a], c = S.code; if (bare(f[b]) && f[b] !== S.tr[b]) return showF(a);
  if (!bare(v)) { if (S.tr[b] !== undefined) { f[b] = b[0] == 's' ? skBar('', c, b == 'sk') : ''; delete S.tr[b]; } return showF(b); }
  const me = (async () => {
    await null; try { const r = await tr(v, from, to); if (S.code != c || S.v == 'start' || TRS.get(b) != me) return; read(); if (S.f[a] !== v || (bare(S.f[b]) && S.f[b] !== S.tr[b])) return; S.f[b] = S.tr[b] = b[0] == 's' ? skBar(r, c, b == 'sk') : r; if (S.trBad) delete S.trBad[b]; }
    catch (e) { console.warn(e); if (S.code == c) S.trBad = {...S.trBad, [b]: 1}; } finally { if (TRS.get(b) == me) TRS.delete(b); if (S.code == c && S.v == 'card') { showF(b); draft(); if (!SAVING && /^[nk]$/.test(a)) { same(); if (!S.busy && a == 'k') autoCat(); } } }
  })(); TRS.set(b, me); showF(b); return me;
}
const trEmpty = () => { read(); for (const [a, b] of [['n', 'k'], ['d', 'dk'], ['sp', 'sk']]) { if (bare(S.f[a]) && !bare(S.f[b])) autoTr(a); else if (bare(S.f[b]) && !bare(S.f[a])) autoTr(b); } };
/* ===== Надпись с фото =====
   Текст читает модуль Tesseract прямо в телефоне. Фото никуда не отправляется. Продавец сам выбирает нужные строки. */
let OCRW = null; const jsAdd = u => new Promise((ok, no) => { const x = document.createElement('script'); x.src = u; x.onload = ok; x.onerror = no; document.head.appendChild(x); });
const ocrBox = () => CL || !PHS.some(p => p.f) ? '' : `${S.ocr && S.ocr.busy ? `<div class="note"><span class="sp"></span>${t('Читаю надпись. В первый раз это дольше.|Жазу оқылуда. Бірінші рет ұзағырақ болады.')}</div>` : `<div class="r"><button class="b o" type="button" id="ocrb">${t('Прочитать надпись с фото|Фотодағы жазуды оқу')}</button></div>`}${S.ocr && S.ocr.L ? S.ocr.L.length ? `<p class="m">${t('Нажмите строки для названия.|Атауға керек жолдарды басыңыз.')}</p>${S.ocr.L.map((x, i) => `<button class="v" type="button" data-oc="${i}" aria-pressed="${!!x.on}">${E(x.s)}</button>`).join('')}<div class="r"><button class="b o" type="button" id="ocrd">${t('Добавить все строки в описание|Барлық жолды сипаттамаға қосу')}</button></div>` : `<p class="m">${t('Надпись не прочитана. Снимите её ближе и ровно.|Жазу оқылмады. Оны жақыннан, түзу түсіріңіз.')}</p>` : ''}`;
const drawOcr = () => { const e = $('#ocr'); if (e && S.v == 'card') e.innerHTML = ocrBox(); };
async function ocr() {
  const c = S.code, P = PHS.filter(p => p.f).slice(-3); if (!P.length || (S.ocr && S.ocr.busy)) return; S.ocr = {busy: 1}; drawOcr(); const L = [];
  try {
    if (!window.Tesseract) await jsAdd('https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js');
    OCRW = OCRW || Tesseract.createWorker('rus+kaz+eng', 1, C0.OCR || {}).then(async w => { await w.setParameters({tessedit_pageseg_mode: '11'}); return w; }); const w = await OCRW;
    for (const p of P) { const {data} = await w.recognize((await shrink(p.f, 1600)).b); (data.lines || []).forEach(l => { const s = l.text.replace(/\s+/g, ' ').replace(/^[^\p{L}\d«"]+|[^\p{L}\d»"%.)]+$/gu, '').trim(); if (l.confidence >= 60 && /\p{L}{3}/u.test(s) && s.length < 90 && !L.some(x => fNorm(x.s) == fNorm(s))) L.push({s}); }); }
    if (S.code == c) S.ocr = {L: L.slice(0, 12)};
  } catch (e) { console.warn(e); OCRW = null; if (S.code == c) { S.ocr = null; toast(t('Модуль чтения не открылся. Введите название сами.|Оқу модулі ашылмады. Атауын өзіңіз енгізіңіз.')); } } if (S.code == c) { drawOcr(); draft(); }
}
let OCT; function ocrTap(i) {
  const x = S.ocr && S.ocr.L && S.ocr.L[i]; if (!x) return; read(); x.on = !x.on; const a = KK.test(x.s) ? 'k' : 'n', cur = S.f[a] === S.tr[a] ? '' : S.f[a]; S.f[a] = x.on ? (cur + ' ' + x.s).trim() : cur.replace(x.s, '').replace(/\s+/g, ' ').trim(); delete S.tr[a]; showF(a); drawOcr(); draft(); clearTimeout(OCT); const c = S.code; OCT = setTimeout(() => { if (S.code == c) { autoTr(a); if (!S.busy) autoCat(); } }, 900);
}
const ocrAll = () => { read(); const L = S.ocr.L.map(x => x.s), ru = L.filter(x => !KK.test(x)), kk = L.filter(x => KK.test(x)); for (const [a, X] of [['d', ru], ['dk', kk]]) if (X.length && (a == 'd' || !ru.length)) { S.f[a] = [S.f[a] === S.tr[a] ? '' : S.f[a], X.join('. ') + '.'].filter(Boolean).join('\n'); delete S.tr[a]; showF(a); autoTr(a); } draft(); toast(t('Строки добавлены в описание.|Жолдар сипаттамаға қосылды.')); };
async function look() {
  const n = ++RUN, c = S.code; S.busy = t('Ищу товар в базах…|Тауар базалардан ізделуде…'); draw(); NETBAD = 0; let nctBad = false;
  const [own, p, nct, uh] = await Promise.all([owned(c), ScanCore.own(c) ? null : byCode(c), !ScanCore.own(c) ? Shop.nct(c).then(j => skNames(j.items || [])).catch(e => { console.warn(e); nctBad = true; return null; }) : null, ScanCore.own(c) ? null : Uhtt.find(c).catch(e => { console.warn('uhtt', e); return null; })]);
  if (n != RUN) return; read(); S.busy = '';
  S.owns = own; if (p) S.pics = offPics(p); const has0 = Shop.list.find(x => own[x.id]); if (has0) { mine(has0.id); return autoPic(); } autoTo(); autoPic();
  const kk = nct && nct.kk[0] || '', L = [];
  if (p) L.push({kind: 'off', src: p._src, code: c, title: [p.product_name_ru || p.product_name || c, p.quantity].filter(Boolean).join(', '), brand: p.brands || '', qty: p.quantity || '', from: p._src[3], kk, nct: nct && nct.ru[0]});
  if (nct) (nct.ru.length ? nct.ru.slice(0, p ? 3 : 5) : nct.kk.slice(0, 1)).forEach(x => L.push({kind: 'nct', title: x, kk, from: t('Национальный каталог товаров РК|ҚР Ұлттық тауарлар каталогы')}));
  if (uh && !L.some(x => fNorm(x.title) == fNorm(uh.name))) L.push({kind: 'uht', title: uh.name, brand: uh.brand, kk, from: t('Открытый справочник UHTT|UHTT ашық анықтамалығы')});
  S.hint = uh ? uh.path : ''; S.res = L; if (L.length) return pick(0); S.none = 1;
  S.msg = ScanCore.own(c) ? t('Это внутренний код магазина. В интернете его нет. Заполните карточку сами.|Бұл дүкеннің ішкі коды. Интернетте ол жоқ. Карточканы өзіңіз толтырыңыз.') : NETBAD >= OFF.length ? t('Базы не ответили. Проверьте интернет и сканируйте снова.|Базалар жауап бермеді. Интернетті тексеріп, қайта сканерлеңіз.') : t('Кода нет в базах.|Код базаларда жоқ.');
  if (nctBad) S.msg += ' ' + t('Каталог Казахстана не ответил.|Қазақстан каталогы жауап бермеді.'); draft(); draw();
}
async function pick(i) {
  const r = S.res[i], n = ++RUN; if (!r) return; read(); S.pick = i; S.busy = t('Заполняю карточку…|Карточка толтырылуда…'); draw(); let o;
  try {
    if (r.kind == 'nct' || r.kind == 'uht') { const k0 = fKind(r.title), k = k0 && fToks(k0[1]).every(w => fHit(w, r.title)) ? k0 : null; o = {name: r.title, d: r.title + '.', sp: [...(r.kind == 'uht' && r.brand ? ['Бренд: ' + r.brand] : []), ...(k ? k[4].split(';').map(x => x + ': ' + fVal(r.title, x)) : [])]}; }
    else { o = await findData(r, S.f.n || r.title); if (r.byname) o.name = S.f.n; if (r.nct && !has(o.name)) { o.name = r.nct; o.d = r.nct + '.'; } }
  } catch (e) { console.error(e); if (n == RUN) { S.busy = ''; S.msg = t('Источник не ответил. Выберите другой вариант.|Дереккөз жауап бермеді. Басқа нұсқаны таңдаңыз.'); draw(); } return; }
  if (n != RUN) return; read(); const f = S.f; f.n = o.name || f.n; f.d = o.d || f.d; f.sp = skBar((o.sp || []).join('\n'), S.code); if (o.pics && o.pics.length) { const same = r.kind == 'off' && r.code == S.code, a = o.pics.map(x => ({...x, auto: x.auto && same})); S.pics = same || !S.pics.some(x => x.auto) ? a : S.pics; } shops().forEach(x => { if (!S.hand[x.ck] && !S.owns[x.id]) f[x.ck] = ''; }); S.none = 0; f.k = r.kk || ''; f.dk = ''; f.sk = '';
  S.from = r.from; S.only = r.kind == 'nct' || r.kind == 'uht'; draw(); await autoCat(r.kind == 'off' && r.src && r.src[2] == 'food' ? 'Продукты питания ' + (S.hint || '') : r.kind == 'off' && r.src && r.src[2] == 'beauty' ? 'Косметика ' + (S.hint || '') : S.hint || ''); if (n != RUN) return; S.msg = r.kind == 'nct' || r.kind == 'uht' ? (C0.CLAUDE ? t('В базе есть только название. Нажмите «Собрать описание с Claude»: он найдёт описание в интернете.|Базада тек атауы бар. «Сипаттаманы Claude-пен жинау» түймесін басыңыз: ол сипаттаманы интернеттен табады.') : t('В базе есть только название. Остальное заполните по упаковке.|Базада тек атауы бар. Қалғанын қаптамадан толтырыңыз.')) : t('Сравните текст с упаковкой.|Мәтінді қаптамамен салыстырыңыз.'); await kaz(n);
}
// Казахский текст переводит бесплатный сервис. Название из каталога не заменяется.
async function kaz(n, force) {
  const f = S.f; S.busy = t('Перевожу на казахский…|Қазақшаға аударылуда…'); draw(); let ok = true;
  const out = {}, was = {}; for (const [a, b] of [['n', 'k'], ['d', 'dk'], ['sp', 'sk']]) if (f[a] && (force || !f[b])) { was[b] = f[b]; try { out[b] = await tr(f[a], 'ru', 'kk'); if (n != RUN) return; } catch (e) { ok = false; } }
  if (n != RUN) return; read(); for (const b in out) if (f[b] === was[b]) S.tr[b] = f[b] = out[b]; // текст, который продавец ввёл за это время, остаётся
  if (!f.sk) f.sk = skBar('', S.code, 1); S.busy = ''; if (!ok) S.msg += ' ' + t('Перевод не получен. Введите казахский текст сами.|Аударма алынбады. Қазақша мәтінді өзіңіз енгізіңіз.'); draft(); draw();
}
async function byName() {
  read(); const q = S.f.n.trim(); if (!q) return toast(t('Введите название.|Атауын енгізіңіз.')); const n = ++RUN; S.busy = t('Ищу описание…|Сипаттама ізделуде…'); draw(); let r; try { r = await findAll(q); } catch (e) { r = {list: [], ok: false}; } if (n != RUN) return; read(); S.busy = '';
  const nm1 = {wd: 'Викиданные', wp: 'Википедия', tpl: t('список характеристик|сипаттамалар тізімі')}; S.res = r.list.map(x => ({...x, byname: 1, from: [x.brand, x.src ? x.src[3] : nm1[x.kind]].filter(Boolean).join(' · ')})); S.pick = -1;
  S.msg = r.list.length ? t('Выберите подходящий вариант.|Сәйкес нұсқаны таңдаңыз.') : r.ok ? t('Описание не найдено. Заполните карточку по упаковке.|Сипаттама табылмады. Карточканы қаптамадан толтырыңыз.') : t('Нет связи с источниками.|Дереккөздермен байланыс жоқ.');
  if (S.res.length == 1) S.res.push({kind: 'keep', title: q, from: t('оставить как есть|өзгеріссіз қалдыру')}); draft(); draw();
}
/* ===== Фото товара =====
   S.phs — фото, которые уже есть в магазине. PHS — новые фото: {b, u, src, credit, o, up}. S.main — главное фото. S.no — фото, которые продавец убрал.
   Фото из открытой базы скачиваются, уменьшаются и хранятся вместе с именем автора. Нажатие на выбранное фото убирает его. */
const MINP = 3, MAXP = 12, ONE = {}; // ONE[id] — база магазина хранит только одно фото
const gal = () => { const L = [...S.phs.map(u => ({own: 1, id: u, u})), ...PHS.map(p => ({...p, p, id: p.src || p.u}))], i = L.findIndex(x => x.id == S.main); if (i > 0) L.unshift(L.splice(i, 1)[0]); return L; };
const phBox = () => {
  const f = S.f, o = S.os ? S.owns[S.os] : null, G = gal(), n = G.length;
  return `<h2 style="margin-top:16px">${t('Фото|Фото')}: ${n}</h2>${JOBS.size ? `<p class="m">${t('Добавляю фото из интернета…|Интернеттен фото қосылуда…')}</p>` : n && n < MINP ? `<div class="note"><p>${t('Нужно 3 фото или больше. Снимите товар с другой стороны.|3 немесе одан көп фото керек. Тауарды басқа жағынан түсіріңіз.')}</p></div>` : ''}
${n > 1 ? aims().filter(x => ONE[x.id]).map(x => `<p class="m">«${E(x.name)}» ${t('пока принимает только главное фото.|әзірге тек басты фотоны қабылдайды.')}</p>`).join('') : ''}${n ? `<div class="gl">${G.map((x, i) => `<div>${/^(https:\/\/|blob:)/.test(x.u) ? `<img src="${E(x.u)}" alt="${t('Фото товара|Тауар фотосы')} ${i + 1}" referrerpolicy="no-referrer">` : `<img alt="${t('Фото из магазина|Дүкендегі фото')}">`}${x.own ? '' : `<button type="button" class="dl" data-del="${E(x.id)}" aria-label="${t('Убрать фото|Фотоны алып тастау')} ${i + 1}">×</button>`}${i ? `<button type="button" data-mn="${E(x.id)}">${t('Сделать главным|Басты ету')}</button>` : `<small>${t('Главное фото|Басты фото')}</small>`}</div>`).join('')}</div>${PHS.some(x => x.credit) ? `<p class="m">${t('Автор фото|Фото авторы')}: ${E(credits('', PHS))}</p>` : ''}` : ''}
${S.pics.length ? `<p class="m">${t('Фото из интернета. Сравните их с товаром. Нажмите фото, чтобы добавить или убрать его.|Интернеттегі фото. Тауармен салыстырыңыз. Қосу немесе алып тастау үшін фотоны басыңыз.')}</p><div class="pics">${S.pics.map((x, i) => `<button type="button" data-pic="${i}" aria-pressed="${PHS.some(p => p.src == x.u)}"><img src="${E(x.u)}" alt="${E(t(x.l))}" loading="lazy" referrerpolicy="no-referrer"><small>${E(t(x.l))}</small></button>`).join('')}</div>` : f.n && !S.busy && !o && !isMan(S.code) ? `<p class="m">${t('Свободного фото этого товара нет. Фото других магазинов нельзя брать без разрешения.|Бұл тауардың еркін фотосы жоқ. Басқа дүкендердің фотосын рұқсатсыз алуға болмайды.')}</p><div class="r">${S.mk ? `<a class="b o" target="_blank" rel="noopener" href="${E(S.mk)}">${t('Сайт производителя|Өндіруші сайты')}</a>` : ''}<a class="b o" target="_blank" rel="noopener" href="https://www.google.com/search?udm=2&q=${encodeURIComponent(f.n)}">${t('Фото в Google|Google-дегі фото')}</a></div>` : ''}`;
};
// Обновляется только блок фото: текст, который вводит продавец, не теряет курсор.
const drawPh = () => { const e = $('#phx'); if (e && S.v == 'card') e.innerHTML = phBox(); };
const credits = (was, L) => [...new Set([...String(was || '').split('; '), ...L.map(x => x.credit)].filter(Boolean))].join('; ');
const picBlob = async u => { const c = new AbortController(), i = setTimeout(() => c.abort(), 20000); try { const r = await fetch(u, {referrerPolicy: 'no-referrer', signal: c.signal}); if (!r.ok) throw new Error('HTTP ' + r.status); return await r.blob(); } finally { clearTimeout(i); } };
const dropPh = id => { const i = PHS.findIndex(p => (p.src || p.u) == id); if (i < 0) return; if (PHS[i].src) S.no[PHS[i].src] = 1; PHS.splice(i, 1); if (S.main == id) S.main = ''; read(); draft(); drawPh(); };
const addPh = p => { if (gal().length >= MAXP) return false; PHS.push({up: {}, o: 100 + PHS.length, ...p}); PHS.sort((a, b) => a.o - b.o); return true; };
const full12 = () => toast(t('В карточке может быть не больше 12 фото.|Карточкада 12 фотодан көп болмайды.'));
// Сколько первых фото из базы магазин уже имеет.
const skipN = (by, n) => n >= MINP ? 99 : /Facts/.test(by || '') ? n : 0;
function takePic(i, auto) {
  const x = S.pics[i], c = S.code; if (!x || JOBS.has(x.u)) return; if (PHS.some(p => p.src == x.u)) return auto ? undefined : dropPh(x.u);
  if (!auto) { if (gal().length >= MAXP) return full12(); delete S.no[x.u]; toast(t('Открываю фото…|Фото ашылуда…')); } const J = JOBS;
  const me = (async () => {
    try { let p; try { p = await shrink(await picBlob(x.hd || x.u)); } catch (e) { p = await shrink(await picBlob(x.u)); } if (JOBS != J || S.code != c || S.v == 'start' || (auto && (S.no[x.u] || i < skipN(S.by, S.phs.length)))) return; addPh({...p, src: x.u, credit: x.by, o: i, auto: !!auto}); if (!auto) $('#toast').classList.remove('on'); }
    catch (e) { console.warn(e); if (JOBS == J && S.code == c && !auto) toast(t('Фото не открылось. Выберите другое.|Фото ашылмады. Басқасын таңдаңыз.')); } finally { J.delete(x.u); if (JOBS == J && !SAVING) drawPh(); }
  })(); J.set(x.u, me); drawPh(); return me;
}
// Фото этого кода ставятся сами, пока в карточке меньше трёх фото. Фото, которые магазин уже получил из этой базы, второй раз не берутся.
function autoPic() {
  if (CL) return; const A = S.pics.map((x, i) => ({x, i})).filter(a => a.x.auto && a.i >= skipN(S.by, S.phs.length));
  A.forEach(a => { if (!S.no[a.x.u]) takePic(a.i, true); });
}
const b64 = s => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), unb64 = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), x => x.charCodeAt(0)));
// Ссылка на страницу Claude: код и название. С названием поиск начинается сам.
const clink = () => C0.CLAUDE + '#c' + S.code + (S.f.n.trim() ? '~' + b64(S.f.n.trim().slice(0, 200)) : '');
/* ===== Claude ===== */
const ERR = c => ({not_granted: 'Доступ к Claude не разрешён. Откройте страницу снова и нажмите «Разрешить».', rate_limited: 'Лимит Claude закончился. Попробуйте позже.', no_web: 'Поиск в интернете здесь выключен. Снимите упаковку.', session_expired: 'Войдите в Claude снова.', image_rejected: 'Снимок не подходит. Сделайте другой.', images_unavailable: 'Снимки здесь не работают. Нажмите «Собрать карточку» без снимка.', invalid_json: 'Ответ получен не полностью. Нажмите кнопку ещё раз.', sampling_disabled: 'Claude недоступен для этого аккаунта.'})[c] || 'Поиск не удался. Нажмите кнопку ещё раз.';
async function ask() {
  read(); const n = ++RUN, c = S.code; S.msg = ''; S.busy = 'Открываю поиск…'; draw(); if (!(await AIP)) { if (n != RUN) return; read(); S.busy = ''; S.msg = 'Поиск с Claude здесь недоступен. Откройте страницу на claude.ai и войдите в свой аккаунт.'; return draw(); } if (n != RUN) return;
  try {
    const {j, pack, sources} = await AI.card(c, SHOTS.map(x => x.b), S.f.n, k => { if (n != RUN) return; read(); S.busy = k == 'pack' ? 'Читаю упаковку…' : 'Ищу товар в интернете. Это занимает до двух минут.'; draw(); });
    if (n != RUN) return; read(); S.busy = ''; const s = (v, m) => String(v ?? '').trim().slice(0, m), L = (Array.isArray(j.specs) ? j.specs : []).filter(x => x && s(x.k_ru, 60) && s(x.v_ru, 600)).slice(0, 25), pc = pack && ScanCore.norm(pack.code);
    S.src = sources.map(x => ({url: s(x.url, 500), title: s(x.title, 160)}));
    if (!j.found && !(pack && s(pack.name, 200))) { S.msg = pack ? 'На снимке нет названия товара. ' + NEED : S.f.n ? 'По этому названию точный товар не найден. ' + s(j.note, 300) + ' Снимите надпись с маркой и размером. Снимок нужен только для чтения.' : 'По одним цифрам товар не найден. Введите название и нажмите «Собрать карточку». Или снимите лицевую сторону упаковки.'; S.src = []; draft(); return draw(); }
    const f = S.f; f.n = s(j.name_ru, 200) || s(pack && pack.name, 200) || f.n; f.k = s(j.name_kk, 200) || f.k; f.dk = s(j.desc_kk, 3000); S.mk = /^https:\/\/[^\s"<>]+$/.test(j.maker || '') ? s(j.maker, 500) : ''; f.c = await Kinds.base(f.n) || (ALLC.some(x => x.id == j.cat) ? j.cat : ''); if (n != RUN) return;
    const R = L.length ? L : (pack && pack.facts || []).filter(x => x && x.k && x.v).map(x => ({k_ru: s(x.k, 60), v_ru: s(x.v, 600), src: 'pack'}));
    f.d = s(j.desc_ru, 3000) || [f.n + '.', ...R.filter(x => !/штрих|срок/i.test(x.k_ru)).slice(0, 4).map(x => s(x.k_ru, 60) + ': ' + s(x.v_ru, 200) + '.')].join(' '); // описание не остаётся пустым
    f.sp = skBar(R.map(x => s(x.k_ru, 60) + ': ' + s(x.v_ru, 600)).join('\n'), c); f.sk = skBar(R.filter(x => x.k_kk && x.v_kk).map(x => s(x.k_kk, 60) + ': ' + s(x.v_kk, 600)).join('\n'), c, 1);
    S.facts = R.map(x => ({k: s(x.k_ru, 60), v: s(x.v_ru, 600), src: x.src == 'pack' && pack ? 'pack' : 'web', url: s(x.url, 500)})); S.from = pack ? 'упаковка и поиск Claude' : 'поиск Claude';
    S.msg = pc && ScanCore.valid(pc) && pc != c ? 'На снимке другой штрихкод: ' + pc + '. Проверьте товар.' : !j.found ? 'В интернете товар не найден. Карточка собрана только по упаковке.' : j.sure == 'high' ? 'Карточка готова. Сравните её с упаковкой.' : 'Совпадение неточное. Проверьте каждую строку. ' + s(j.note, 300);
    remember(); draft(); draw();
  } catch (e) { if (n != RUN) return; read(); S.busy = ''; console.warn(e); S.msg = e && e.code == 'cancelled' ? 'Поиск остановлен.' : ERR(e && e.code); draw(); }
}
/* ===== Запись в магазин ===== */
const num = s => { const v = String(s).replace(/\s/g, '').replace(',', '.'); return /^\d+(\.\d+)?$/.test(v) ? +v : NaN; };
let SAVING = false;
let LGC = ''; // номер телефона, который ждёт код второго шага
const toLogin = (x, back) => { LG = x; LGC = ''; S.back = back; go('login'); };
// Запись: сначала проверка всех отмеченных магазинов, затем запись по очереди. В неотмеченные магазины ничего не пишется.
async function save() {
  read(); if (SAVING) return; const f = S.f, L = aims(), p = num(f.p), q = f.q.trim() === '' ? NaN : num(f.q); if (!L.length) return toast(t('Отметьте магазин.|Дүкенді белгілеңіз.'));
  const out = L.find(x => !x.in); if (out) { draft(); toast(t('Войдите как продавец. Карточка сохранится.|Сатушы ретінде кіріңіз. Карточка сақталады.')); return toLogin(out, 'card'); }
  if (!f.n.trim() && !f.k.trim()) return toast(t('Введите название.|Атауын енгізіңіз.')); const nc = L.find(x => !x.one && !f[x.ck]); if (nc) return toast(t('Выберите раздел магазина|Мына дүкеннің бөлімін таңдаңыз:') + ' «' + nc.name + '».');
  if (!(p > 0) || (L.some(x => x.ck != 'c') && !Number.isInteger(p))) return toast(p > 0 ? t('Укажите цену целым числом.|Бағасын бүтін санмен көрсетіңіз.') : t('Укажите цену.|Бағасын көрсетіңіз.')); if (!Number.isInteger(q)) return toast(t('Укажите количество целым числом.|Санын бүтін санмен көрсетіңіз.'));
  if (L.some(x => x.one)) { if (!f.nb && !f.nu) return toast(t('Для Nurgul Cleaning Almaty отметьте «Продавать клиенту» или «Использовать в уборке».|Nurgul Cleaning Almaty үшін «Клиентке сату» немесе «Тазалауда қолдану» белгілеңіз.')); if (f.nu && f.np.trim() && !Number.isInteger(num(f.np))) return toast(t('Укажите цену за одну уборку целым числом.|Бір тазалау бағасын бүтін санмен көрсетіңіз.')); }
  if (TRS.size) { const b = $('#save'); b.disabled = true; toast(t('Жду перевод…|Аударма күтілуде…')); await Promise.all([...TRS.values()]); b.disabled = false; if (S.v != 'card') return; return toast(t('Перевод готов. Проверьте его и нажмите «Записать» снова.|Аударма дайын. Оны тексеріп, «Жазу» түймесін қайта басыңыз.')); }
  if (isMan(S.code) && !S.os && !S.dup) { $('#save').disabled = true; let D = []; try { D = await findSame(L, true); } catch (e) { console.warn(e); } if (S.v != 'card') return; if ($('#save')) $('#save').disabled = false; if (D.length) { S.same = D; S.dup = 1; draft(); draw(); $('#same').scrollIntoView({block: 'center'}); return toast(t('Такое название уже есть. Откройте товар. Если это другой товар, нажмите «Записать» снова.|Мұндай атау бар. Тауарды ашыңыз. Басқа тауар болса, «Жазу» түймесін қайта басыңыз.')); } }
  if (SAVING) return; SAVING = true; if (JOBS.size) { $('#save').disabled = true; toast(t('Жду фото…|Фото күтілуде…')); await Promise.all([...JOBS.values()]); } const b = $('#save'); b.disabled = true; b.innerHTML = `<span class="sp"></span>${t('Сохраняю…|Сақталуда…')}`; const ok = []; let cur = null;
  const code = S.code, all = {...f, code, n: f.n.trim(), k: f.k.trim(), d: f.d.trim(), dk: f.dk.trim(), sp: skBar(skFull(f.sp), code), sk: skBar(skFull(f.sk), code, 1), p, q, np: f.nu ? num(f.np) || 0 : 0}, ch = {}; if (S.base) ['n', 'k', 'd', 'dk', 'sp', 'sk'].forEach(k => { if (f[k] !== S.base[k]) ch[k] = all[k]; });
  try {
    // Свежая копия товара из каждого магазина: код не создаёт второй товар, чужие правки не теряются.
    const now = {}; for (const x of L) { cur = x; now[x.id] = await x.find(code) || (S.link[x.id] ? await x.byId(S.link[x.id]) : null); }
    const nw = L.filter(x => now[x.id] && !S.owns[x.id]); if (nw.length) { S.owns = {...S.owns, ...now}; RUN++; SAVING = false; toast(t('Этот код уже есть в магазине. Проверьте карточку.|Бұл код дүкенде бар. Карточканы тексеріңіз.')); if (!S.os && !S.base) { const pq = [S.f.p, S.f.q]; if (nw.length == L.length && !S.f.n) return mine(nw[0].id); [S.f.p, S.f.q] = pq; } draft(); return draw(); }
    for (const x of L) {
      cur = x; const o = now[x.id], had = o ? x.form(o).photos : [], G = gal(), src = S.os == x.id; let by = o ? x.form(o).by || '' : '', ph = null;
      const N0 = src || !o ? G : G.filter(a => !a.own && !(a.auto && a.o < skipN(by, had.length))), N = x.one ? o && !src && had.length ? [] : N0.slice(0, 1) : N0, put = async a => { if (a.own) { if (o) return had.includes(a.u) ? a.u : null; const c = /^https:\/\//.test(a.u) ? await copyPic(a.u) : null; return c && x.upload(c); } return a.p.up[x.id] || (a.p.up[x.id] = await x.upload(a.b)); };
      if (N.some(a => !a.own) || (N.length && (!o || (src && S.main && N[0].u != had[0])))) {
        const U = (await Promise.all(N.map(put))).filter(Boolean); ph = [...new Set(src ? [...U, ...had] : [...had, ...U])].slice(0, MAXP); if (!ph.length) ph = null; else by = credits(o ? by : N.some(a => a.own) ? S.by : '', N.filter(a => !a.own));
      }
      const base = o && S.os != x.id ? {...x.form(o), ...ch, code, p, q, [x.ck]: f[x.ck], ...(x.one ? {nb: f.nb, nu: f.nu, np: f.nu ? num(f.np) || 0 : 0} : {})} : all; if (o) { base.sp = skBar(skFull(base.sp), code); base.sk = skBar(skFull(base.sk), code, 1); }
      const r = await x.save(o, {...base, by}, ph); S.owns[x.id] = r || o || {}; ok.push(x);
    }
    const one = gal().length > 1 && ok.find(x => ONE[x.id]); remember(ok.map(x => x.name).join(', ')); sv('draft', null); S = {...S, v: 'start', code: ''}; noPh(); go('start'); toast(t('Товар записан в|Тауар жазылды:') + ' ' + names(ok) + '.' + (one ? ' «' + one.name + '» ' + t('принимает только одно фото.|тек бір фото қабылдайды.') : ''));
  } catch (e) {
    console.error(e); const done = ok.length ? t('Товар записан в|Тауар жазылды:') + ' ' + names(ok) + '. ' : ''; ok.forEach(x => { S.to[x.id] = false; S.tm[x.id] = 1; }); if (ok.length) remember(ok.map(x => x.name).join(', ')); draft();
    if (cur && !cur.in) { toast(done + t('Вход устарел. Войдите снова.|Кіру мерзімі өтті. Қайта кіріңіз.')); toLogin(cur, 'card'); } else { S.msg = done + (cur ? '«' + cur.name + '»: ' : '') + (/row-level|permission|role/i.test(e.message) ? t('Нет прав на запись.|Жазуға құқық жоқ.') : t('товар не записан. Проверьте интернет и нажмите снова.|тауар жазылмады. Интернетті тексеріп, қайта басыңыз.')); draft(); draw(1); toast(S.msg); }
  } finally { SAVING = false; }
}
const copyPic = async u => { try { const r = await fetch(u, {referrerPolicy: 'no-referrer'}); return r.ok ? (await shrink(await r.blob())).b : null; } catch (e) { return null; } };
async function login() {
  let d = $('#ph0').value.replace(/\D/g, ''); if (d.length == 11 && d[0] == '8') d = '7' + d.slice(1); if (d.length == 10) d = '7' + d; const w = $('#pw0').value; if (d.length != 11 || !w) return toast(t('Введите номер и пароль.|Нөмір мен құпиясөзді енгізіңіз.')); const b = $('#lf button'); b.disabled = true;
  try { if (await LG.login(d, w) == 'code') { LGC = d; draw(1); return $('#cd0').focus(); } entered(); } catch (e) { b.disabled = false; toast(LERR(e)); }
}
const entered = () => { const bk = S.back || 'start'; S.back = ''; LGC = ''; if (bk == 'card' && !S.tm[LG.id]) { S.to[LG.id] = true; S.tm[LG.id] = 1; } if (bk == 'svl' || bk == 'svc') return Svc.back(bk); go(bk); loadCats(); if (bk == 'card') { if (!S.res.length && !S.f.n && !S.none) look(); else ownCheck(); } };
const LERR = e => e.message == 'locked' ? t('Много неверных попыток. Подождите 15 минут.|Қате әрекет көп. 15 минут күтіңіз.') : e.message == 'wrong' ? LGC ? t('Неверный код. Введите новый код из Google Authenticator.|Код қате. Google Authenticator-дағы жаңа кодты енгізіңіз.') : t('Неверный номер или пароль.|Нөмір немесе құпиясөз қате.') : e.message == 'first' ? t('Сначала войдите в приложение Nurgul Cleaning Almaty. Задайте там пароль и подключите Google Authenticator.|Алдымен Nurgul Cleaning Almaty қолданбасына кіріңіз. Сонда құпиясөз қойып, Google Authenticator қосыңыз.') : e.message == 'expired' ? t('Время кода закончилось. Нажмите «Назад» и войдите снова.|Код уақыты бітті. «Артқа» түймесін басып, қайта кіріңіз.') : e.message == 'role' ? LG.one ? t('Войдите с номером администратора или разработчика.|Әкімші немесе әзірлеуші нөмірімен кіріңіз.') : t('Этот номер не продавец этого магазина.|Бұл нөмір осы дүкеннің сатушысы емес.') : LG.one ? t('Сервер Nurgul Cleaning Almaty не отвечает. Проверьте, что ноутбук включён. Если телефон спросит о доступе к локальной сети, разрешите его.|Nurgul Cleaning Almaty сервері жауап бермейді. Ноутбук қосулы екенін тексеріңіз. Телефон жергілікті желіге рұқсат сұраса, рұқсат беріңіз.') : t('Нет связи с магазином.|Дүкенмен байланыс жоқ.');
async function loginCode() {
  const v = $('#cd0').value.replace(/\D/g, ''); if (v.length != 6) return toast(t('Введите 6 цифр.|6 санды енгізіңіз.')); const b = $('#cf button'); b.disabled = true;
  try { await LG.code(LGC, v); entered(); } catch (e) { b.disabled = false; $('#cd0').value = ''; toast(LERR(e)); }
}
const copy = async (x, m1) => { try { await navigator.clipboard.writeText(x); toast(m1); } catch (e) { toast(t('Копирование не сработало. Выделите текст сами.|Көшіру болмады. Мәтінді өзіңіз белгілеңіз.')); } };
/* ===== События ===== */
document.addEventListener('click', e => {
  const b = e.target.closest('button,a'); if (!b) return; const d = b.dataset, id = b.id;
  if (d.h !== undefined) { const h = hist()[+d.h]; if (!h) return; if (!CL) return got(h.code); S = {v: 'card', code: h.code, f: {...F0, ...h.f}, res: [], pick: -1, msg: '', busy: '', from: h.from || '', src: [], facts: [], bad: 0, pics: [], mk: '', ...NEW()}; SHOTS = []; return draw(1); }
  if (d.r !== undefined) { const r = S.res[+d.r]; if (r && r.kind == 'keep') { S.res = []; S.msg = ''; read(); return draw(); } return pick(+d.r); }
  if (window.Svc && Svc.click(b)) return;
  if (d.in) { read(); return toLogin(Shop.get(d.in), S.v); }
  if (d.out) { Shop.get(d.out).out(); toast(t('Вы вышли из магазина|Дүкеннен шықтыңыз:') + ' «' + Shop.get(d.out).name + '».'); return go('start'); }
  if (d.pic !== undefined) return takePic(+d.pic);
  if (d.del) { dropPh(d.del); return drawOcr(); }
  if (d.sm !== undefined) return openSame(+d.sm);
  if (d.oc !== undefined) return ocrTap(+d.oc);
  if (d.mn) { S.main = d.mn; read(); draft(); return drawPh(); }
  if (d.cp) { read(); return copy(S.f[d.cp], t('Скопировано.|Көшірілді.')); }
  const A = {scan: openCam, next: () => { read(); remember(hist().some(h => h.code == S.code && h.done)); RUN++; AI.stop(); sv('draft', null); go('start'); }, camx: closeCam, back: () => { LGC = ''; go(S.back == 'svl' ? 'start' : S.back || 'start'); }, save, ask, stop: () => { AI.stop(); }, byname: byName, mano: () => hand(), ocrb: ocr, ocrd: ocrAll, trn: () => { if (isMan(S.code)) return trEmpty(); read(); kaz(++RUN, true); }, lng: () => { read(); if (S.v == 'svc') Svc.keep(); lang = lang == 'ru' ? 'kk' : 'ru'; sv('lang', lang); draw(); }, cpall: () => { read(); const f = S.f; copy([f.n, f.k, f.d, f.dk, f.sp, f.sk].filter(Boolean).join('\n\n'), t('Карточка скопирована.|Карточка көшірілді.')); }, move: () => { read(); b.href = link(); }}[id]; if (A) A();
});
document.addEventListener('submit', e => { e.preventDefault(); if (e.target.id == 'nf') got($('#num').value); if (e.target.id == 'lf') login(); if (e.target.id == 'cf') loginCode(); if (e.target.id == 'nmf') { const q = $('#n2').value.trim(); if (!q) return toast(t('Введите название.|Атауын енгізіңіз.')); $('#n').value = q; S.f.d = q + '.'; $('#d').value = S.f.d; S.none = 0; byName().then(() => autoCat()); } });
// Экран может обновиться, пока открыта камера. Тогда снимок принимает само поле, и он не теряется.
document.addEventListener('click', e => { const x = e.target; if (x.type == 'file' && !x._h) { x._h = 1; x.addEventListener('change', () => onFile(x)); } }, true);
document.addEventListener('change', e => { const x = e.target; if (window.Svc && !DRAWING && Svc.change(x)) return; if (x.type == 'file') { if (!x._h) onFile(x); return; } if (DRAWING) return; if (S.v == 'card') { const ck = x.dataset.ck; read(); if (ck) { S.hand[ck] = !!x.value; S.auto[ck] = false; } if (x.dataset.to) { S.to[x.dataset.to] = x.checked; S.tm[x.dataset.to] = 1; } draft(); if (ck || x.dataset.to || x.id == 'nu') draw(); if (PR[x.id]) { if (FV.id == x.id) FV.v = x.value; edited(x.id); } } });
// Если экран обновился во время ввода, браузер сообщает об изменении слишком рано, на старом экране. Поэтому изменение видно по значению до и после ввода.
let FV = {}, DRAWING = false;
const edited = id => { if (id == 'n') { S.dup = 0; if (!S.busy) autoCat(); } autoTr(id); if (id == 'n' || id == 'k') same(); };
document.addEventListener('focusin', e => { if (!DRAWING && PR[e.target.id]) FV = {id: e.target.id, v: e.target.value}; });
document.addEventListener('focusout', e => { const x = e.target; if (DRAWING || S.v != 'card' || FV.id != x.id || !x.isConnected) return; const old = FV.v; FV = {}; if (x.value !== old) { read(); draft(); edited(x.id); } });
async function onFile(x) {
  const L = [...x.files], id = x.id; x.value = ''; if (!L.length) return; if (id == 'svp1' || id == 'svp2') return Svc.files(L); if (id == 'shot' || id == 'gal') return shot(L[0]); if (id == 'man') return hand(L); return addFiles(L, id[1] == 'k');
}
async function addFiles(L, pack) {
  const c = S.code; for (const f of L) try {
    const r = await shrink(f, pack ? 1600 : 1000); if (S.code != c || S.v != 'card') return; read(); if (pack) { SHOTS.push(r); SHOTS = SHOTS.slice(-3); draw(); if (!S.busy && !S.src.length) ask(); return; } if (!addPh({...r, f})) return full12(); drawPh(); drawOcr();
  } catch (er) { toast(t('Этот формат фото не открывается. Выберите JPG или PNG.|Бұл фото пішімі ашылмайды. JPG немесе PNG таңдаңыз.')); }
}
document.addEventListener('input', e => { if (S.v == 'svc') return Svc.keep(); if (S.v == 'card' && e.target.type != 'file') { read(); draft(); } });
document.addEventListener('visibilitychange', () => { if (document.hidden) closeCam(); });
/* ===== Запуск: код или карточка из ссылки, черновик ===== */
function hash() {
  const h = location.hash, a = h.match(/^#c(\d{8,14})(?:~([\w-]{2,1200}))?$/), b = !CL && h.match(/^#card=([\w-]{8,24000})$/); if (!a && !b) return false; if (!CL) history.replaceState(null, '', location.pathname);
  if (a) { let nm = ''; try { nm = a[2] ? unb64(a[2]).slice(0, 200) : ''; } catch (e) {} got(a[1], null, false, nm); return true; }
  try { const c = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(b[1].replace(/-/g, '+').replace(/_/g, '/')), x => x.charCodeAt(0)))), s = (v, n) => String(v ?? '').slice(0, n), code = ScanCore.norm(c.code); if (!ScanCore.valid(code)) throw 0; RUN++; noPh(); S = {v: 'card', code, f: {...F0, c: ALLC.some(x => x.id == c.c) ? c.c : '', n: s(c.n, 200), k: s(c.k, 200), d: s(c.d, 3000), dk: s(c.dk, 3000), sp: skBar(s(c.sp, 3000), code), sk: skBar(s(c.sk, 3000), code, 1)}, res: [], pick: -1, msg: t('Карточка получена от Claude. Проверьте её. Добавьте фото, цену и количество.|Карточка Claude-тен алынды. Тексеріңіз. Фото, баға және санын қосыңыз.'), busy: '', from: 'Claude', src: [], facts: [], bad: 0, pics: [], ...NEW()}; S.mk = /^https:\/\/[^\s"<>]+$/.test(c.mk || '') ? s(c.mk, 500) : ''; draft(); draw(1); loadCats(); ownCheck(); const n = RUN, keep = S.f.c; autoCat().then(() => { if (n == RUN && !S.f.c && keep) { S.f.c = keep; draw(); } }); byCode(code).then(p => { if (p && n == RUN && S.code == code) { read(); S.pics = offPics(p); draw(); autoPic(); } }); return true; }
  catch (e) { toast(t('Карточка в ссылке повреждена.|Сілтемедегі карточка бүлінген.')); return false; }
}
addEventListener('hashchange', hash);
if (window.Svc) Object.assign(V, Svc.views);
if (!hash()) { const d = ld('draft', null); if (d && d.s && d.s.code && Date.now() - d.at < 36e5) { S = {...S, ...d.s, v: 'card', busy: ''}; draw(1); loadCats(); ownCheck(); autoPic(); toast(t('Черновик открыт снова.|Жоба қайта ашылды.')); } else draw(1); }
if (!CL &&  'serviceWorker' in navigator && /^https:$|^http:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => {});
