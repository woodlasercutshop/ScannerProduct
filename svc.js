// Карточки услуг Nurgul Cleaning Almaty. У услуги нет штрихкода: продавец снимает фото и вводит текст. Второй язык заполняет перевод.
// Правила сервера: «Уборка» хранит фото, текст, время и цену за м². «Дополнительная работа» и «Чистка мебели» хранят только название, цену, время и единицу.
window.Svc = (() => {
  const X = window.claude ? null : Shop.list.find(x => x.one), KINDS = [['area', 'Уборка|Тазалау'], ['extras', 'Дополнительная работа к уборке|Тазалауға қосымша жұмыс'], ['furniture', 'Чистка мебели и ковров|Жиһаз бен кілем тазалау']];
  const F1 = {n: '', k: '', d: '', dk: '', l: '', lk: '', p: '', m: '', b: '', h1: '2', h2: '4', cr: '1', mx: '1', u: 'pc', on: true}, PR = {n: ['k', 'ru', 'kk'], k: ['n', 'kk', 'ru'], d: ['dk', 'ru', 'kk'], dk: ['d', 'kk', 'ru'], l: ['lk', 'ru', 'kk'], lk: ['l', 'kk', 'ru']};
  const MAX = {n: 80, k: 80, d: 120, dk: 120};
  let V1 = null, PH = [], CATN = null, ERRN = false, BUSY = false, TRN = new Map(); // V1 — открытая карточка, PH — фото: {u} из приложения или {b, u} новое, CATN — каталог приложения
  const $v = i => $('#sv-' + i), on = () => S.v == 'svc' && V1;
  const blank = () => ({id: '', list: 'area', kind: 'area', f: {...F1}, tr: {}, bad: {}, dup: 0, key: Math.random()});
  const read1 = () => { if (!on()) return; for (const i in F1) { const e = $v(i); if (e) V1.f[i] = e.type == 'checkbox' ? e.checked : e.value; } };
  const keep = () => { read1(); if (V1) sv('svc', {at: Date.now(), v: {...V1, bad: {}}, ph: PH.filter(p => !p.b)}); };
  const base = () => CATN ? CATN.settings.baseArea : 40;
  const lost = e => e.message == 'login' || !X.in;
  const why = e => ({price: t('Сервер не принял цену. Введите целое число.|Сервер бағаны қабылдамады. Бүтін сан енгізіңіз.'), hours: t('Время работы: от 0,5 до 13 часов.|Жұмыс уақыты: 0,5-тен 13 сағатқа дейін.'), file: t('Сервер не принял фото. Выберите другое фото.|Сервер фотоны қабылдамады. Басқа фото таңдаңыз.'), many: t('В приложении уже слишком много записей или фото.|Қолданбада жазба немесе фото тым көп.'), missing: t('Этой услуги уже нет в приложении.|Бұл қызмет қолданбада жоқ.')})[e.code] || t('Сервер Nurgul Cleaning Almaty не ответил. Проверьте ноутбук и интернет. Затем нажмите снова.|Nurgul Cleaning Almaty сервері жауап бермеді. Ноутбук пен интернетті тексеріңіз. Содан кейін қайта басыңыз.');
  async function load() { ERRN = false; try { CATN = await X.cat(); } catch (e) { console.warn(e); ERRN = true; } if (S.v == 'svl') draw(); }
  const need = b => { if (X.in) return false; toLogin(X, b); return true; };
  const back = b => { if (b == 'svc' && !V1) b = 'svl'; go(b); if (!CATN || b == 'svl') load(); };
  const list = () => { V1 = null; if (need('svl')) return; go('svl'); load(); };
  function open(L, o) {
    V1 = blank(); PH = []; TRN = new Map();
    if (o) { const j = a => (o.list || []).map(x => x[a]).join('\n'), same = (a, b) => a === b ? '' : b || ''; V1.id = o.id; V1.list = L; V1.kind = L == 'area' ? o.kind : L; V1.old = o; PH = L == 'area' ? X.pics(o).map(u => ({u})) : [];
      V1.f = {...F1, n: o.title.ru, k: same(o.title.ru, o.title.kk), d: o.short ? o.short.ru : '', dk: o.short ? same(o.short.ru, o.short.kk) : '', l: j('ru'), lk: j('kk') == j('ru') ? '' : j('kk'), p: String(o.price), m: String(o.perM2 ?? ''), b: String(o.bath ?? ''), h1: String(Array.isArray(o.hours) ? o.hours[0] : o.hours ?? ''), h2: String(Array.isArray(o.hours) ? o.hours[1] : ''), cr: String(o.crew || 1), mx: String(o.max || 1), u: o.unit || 'pc', on: o.on !== false}; }
    keep(); go('svc'); if (!CATN) load();
  }
  /* ===== Перевод ===== */
  const hint = b => TRN.has(b) ? t('Перевожу…|Аударылуда…') : V1.bad[b] && !V1.f[b].trim() ? t('Перевод не получен. Введите текст сами.|Аударма алынбады. Мәтінді өзіңіз енгізіңіз.') : V1.tr[b] !== undefined && V1.tr[b] === V1.f[b] && V1.f[b].trim() ? t('Переведено автоматически. Проверьте текст.|Автоматты түрде аударылды. Мәтінді тексеріңіз.') : '';
  const show = b => { const e = $v(b); if (e && e.value !== V1.f[b]) e.value = V1.f[b]; document.querySelectorAll('[data-svt]').forEach(h => { h.textContent = hint(h.dataset.svt); }); };
  function auto(a) {
    read1(); const v1 = V1, f = V1.f; if (V1.tr[a] !== undefined) { if (V1.tr[a] === f[a]) return; delete V1.tr[a]; }
    if (/^[ndl]$/.test(a) && KK.test(f[a]) && !f[PR[a][0]].trim()) { const b = PR[a][0]; f[b] = f[a]; f[a] = ''; show(a); show(b); a = b; toast(t('Это казахский текст. Он перенесён в казахское поле.|Бұл қазақша мәтін. Ол қазақша өріске көшірілді.')); }
    const [b, from, to] = PR[a], x = f[a]; if (f[b].trim() && f[b] !== V1.tr[b]) return show(a); if (!x.trim()) { if (V1.tr[b] !== undefined) { f[b] = ''; delete V1.tr[b]; } return show(b); }
    const me = (async () => { await null; try { const r = await tr(x, from, to); if (V1 !== v1 || TRN.get(b) != me) return; read1(); if (f[a] !== x || (f[b].trim() && f[b] !== V1.tr[b])) return; f[b] = V1.tr[b] = MAX[b] ? r.slice(0, MAX[b]) : r; delete V1.bad[b]; } catch (e) { console.warn(e); if (V1 === v1) V1.bad[b] = 1; } finally { if (V1 === v1 && TRN.get(b) == me) { TRN.delete(b); if (S.v == 'svc') { show(b); keep(); } } } })();
    TRN.set(b, me); show(b);
  }
  /* ===== Фото ===== */
  const maxP = () => CATN && CATN.scan === 1 ? 12 : 1;
  const phs = () => `<h2>${t('Фото|Фото')}: ${PH.length}</h2><p class="m">${maxP() == 1 ? t('Приложение хранит одно фото услуги.|Қолданба қызметтің бір фотосын сақтайды.') : t('Первое фото главное. Можно добавить 12 фото.|Бірінші фото басты. 12 фото қосуға болады.')}</p>${PH.length ? `<div class="gl">${PH.map((p, i) => `<div><img src="${E(p.u)}" alt="${t('Фото услуги|Қызмет фотосы')} ${i + 1}"><button class="dl" type="button" data-svx="${i}" aria-label="${t('Убрать фото|Фотоны алып тастау')} ${i + 1}">×</button>${i ? `<button type="button" data-svm="${i}">${t('Сделать главным|Басты ету')}</button>` : `<small>${t('Главное фото|Басты фото')}</small>`}</div>`).join('')}</div>` : ''}`;
  const drawPh1 = () => { const e = $('#svph'); if (e) e.innerHTML = phs(); };
  async function files(L) { const v = V1; for (const x of L) try { const r = await shrink(x, 1200); if (V1 !== v) return; if (maxP() == 1) PH = [r]; else if (PH.length >= 12) { toast(t('Можно добавить 12 фото.|12 фото қосуға болады.')); break; } else PH.push(r); drawPh1(); } catch (e) { toast(t('Этот формат фото не открывается. Выберите JPG или PNG.|Бұл фото пішімі ашылмайды. JPG немесе PNG таңдаңыз.')); } keep(); }
  /* ===== Запись ===== */
  const N = (s, min, max) => { const v = num(s); return v >= min && v <= max ? v : NaN; };
  async function save1() {
    read1(); if (BUSY) return; const f = V1.f, v1 = V1, area = V1.list == 'area', b = $('#svsave'), I = (x, m = 1) => { const v = N(x, m, 9999999); return Number.isInteger(v) ? v : NaN; };
    if (need('svc')) return; if (!f.n.trim() && !f.k.trim()) return toast(t('Введите название.|Атауын енгізіңіз.')); if ((f.n.trim() || f.k.trim()).length < 2) return toast(t('Название слишком короткое.|Атауы тым қысқа.'));
    const p = I(f.p), m = f.m.trim() ? I(f.m, 0) : 0, ba = f.b.trim() ? I(f.b, 0) : 0; if (!p) return toast(t('Укажите цену целым числом.|Бағасын бүтін санмен көрсетіңіз.')); if (area && (Number.isNaN(m) || Number.isNaN(ba))) return toast(t('Укажите цену за м² и санузел целым числом.|М² пен санторап бағасын бүтін санмен көрсетіңіз.'));
    const h1 = N(f.h1, area ? .5 : 0, area ? 13 : 12), h2 = area ? N(f.h2, h1 || .5, 13) : 0; if (Number.isNaN(h1) || Number.isNaN(h2)) return toast(area ? t('Проверьте время: от 0,5 до 13 часов. Второе число не меньше первого.|Уақытты тексеріңіз: 0,5-тен 13 сағатқа дейін. Екінші сан біріншіден кем емес.') : t('Время работы: от 0 до 12 часов.|Жұмыс уақыты: 0-ден 12 сағатқа дейін.'));
    const cr = N(f.cr, 1, 10), mx = N(f.mx, 1, 50); if (area && !Number.isInteger(cr)) return toast(t('Работников: от 1 до 10.|Қызметкерлер: 1-ден 10-ға дейін.')); if (V1.list == 'extras' && !Number.isInteger(mx)) return toast(t('Самое большое количество: от 1 до 50.|Ең көп саны: 1-ден 50-ге дейін.'));
    if (TRN.size) { b.disabled = true; toast(t('Жду перевод…|Аударма күтілуде…')); await Promise.all([...TRN.values()]); b.disabled = false; if (V1 === v1 && S.v == 'svc') toast(t('Перевод готов. Проверьте его и нажмите «Записать» снова.|Аударма дайын. Оны тексеріп, «Жазу» түймесін қайта басыңыз.')); return; }
    const R = x => x.split('\n').map(y => y.trim()).filter(Boolean), A = R(f.l), B = R(f.lk); if (area && A.length && B.length && A.length != B.length) return toast(t('В списке работ разное число строк. Сделайте строки одинаково на двух языках.|Жұмыс тізімінде жол саны әртүрлі. Екі тілде жолдарды бірдей етіңіз.'));
    BUSY = true; b.disabled = true; b.innerHTML = `<span class="sp"></span>${t('Сохраняю…|Сақталуда…')}`; let made = false;
    try {
      const L = () => area ? CATN.services : CATN[V1.list], T2 = (x, y) => ({ru: (x || y).trim(), kk: (y || x).trim()}), title = T2(f.n, f.k); CATN = await X.cat();
      // Одинаковое название не создаёт вторую услугу без второго нажатия.
      const twin = !V1.id && !V1.dup && L().find(o => [o.title.ru, o.title.kk].some(z => [f.n, f.k].some(q => q.trim() && fNorm(q) == fNorm(z)))); if (twin) { V1.dup = 1; return toast(t('Такая услуга уже есть. Откройте её в списке. Если это другая услуга, нажмите «Записать» снова.|Мұндай қызмет бар. Оны тізімнен ашыңыз. Басқа қызмет болса, «Жазу» түймесін қайта басыңыз.')); }
      const old = V1.id ? L().find(o => o.id == V1.id) : null, had = new Set(L().map(o => o.id)); if (V1.id && !old) throw Object.assign(new Error('missing'), {code: 'missing'});
      if (area) {
        for (const x of PH) if (x.b && !x.src) x.src = await X.image(x.b); const P = PH.map(x => x.src || X.rel(x.u)).filter(Boolean);
        const q = {title, short: T2(f.d, f.dk), perk: old ? old.perk : {ru: '', kk: ''}, list: (A.length ? A : B).map((y, i) => ({ru: A[i] || B[i], kk: B[i] || A[i]})), hours: [h1, h2], photo: P[0] || '', crew: cr, crewArea: old ? old.crewArea : 110, price: p}; if (old) q.id = old.id; if (CATN.scan === 1) q.photos = P.slice(1, 12);
        await X.ask('a_service_save', q);
      } else { const q = {list: V1.list, title, price: p, hours: h1, max: mx, unit: f.u}; if (old) q.id = old.id; await X.ask('a_item_save', q); }
      CATN = await X.cat(); const o = old ? L().find(x => x.id == old.id) : L().find(x => !had.has(x.id) && x.title.ru == title.ru); if (!o) throw new Error('net'); made = true; V1.id = o.id; V1.old = o; if (area) V1.kind = o.kind;
      if (area ? o.price != p || (o.kind == 'area' && (o.perM2 != m || o.bath != ba)) || (o.on !== false) != f.on : (o.on !== false) != f.on) { const y = {services: {}, extras: {}, furniture: {}}; y[area ? 'services' : V1.list][o.id] = area ? {price: p, on: f.on, ...(o.kind == 'area' ? {perM2: m, bath: ba} : {})} : {price: p, on: f.on}; await X.ask('a_prices', y); CATN = await X.cat(); }
      V1 = null; PH = []; sv('svc', null); go('svl'); toast(t('Услуга записана в|Қызмет жазылды:') + ' «' + X.name + '». ' + (f.on ? t('Клиенты её видят.|Клиенттер оны көреді.') : t('Клиенты её не видят.|Клиенттер оны көрмейді.')));
    } catch (e) { console.error(e); keep(); if (lost(e)) { toast(t('Вход устарел. Войдите снова. Карточка сохранится.|Кіру мерзімі өтті. Қайта кіріңіз. Карточка сақталады.')); toLogin(X, 'svc'); } else toast((made ? t('Название записано, цена не записана.|Атауы жазылды, бағасы жазылмады.') + ' ' : '') + why(e)); }
    finally { BUSY = false; const y = $('#svsave'); if (y) { y.disabled = false; y.textContent = LBL(); } }
  }
  /* ===== Экраны ===== */
  const LBL = () => V1 && V1.id ? t('Записать изменения|Өзгерісті жазу') : t('Записать услугу|Қызметті жазу');
  const price = (L, o) => (L == 'area' ? t('от |бастап ') : '') + money(o.price) + (L == 'furniture' ? (o.unit == 'm2' ? t(' за м²| / м²') : t(' за штуку| / дана')) : L == 'extras' ? t(' за штуку| / дана') : '');
  const pend = () => { const d = ld('svc', null); return d && d.v && (d.v.f.n || d.v.f.k) && Date.now() - d.at < 864e5 ? d : null; };
  const views = {
    svl: () => { const c = CATN; return `<section><h2>${t('Услуги|Қызметтер')} ${E(X.name)}</h2><div class="r"><button class="b" type="button" data-sv="new">${t('Добавить услугу|Қызмет қосу')}</button></div>${pend() ? `<div class="r"><button class="b o" type="button" data-sv="draft">${t('Продолжить черновик|Жобаны жалғастыру')}: ${E(pend().v.f.n || pend().v.f.k || t('без названия|атаусыз'))}</button></div>` : ''}
${!c ? ERRN ? `<div class="note"><p>${E(why({}))}</p><div class="r"><button class="b o" type="button" data-sv="again">${t('Попробовать снова|Қайталап көру')}</button></div></div>` : `<div class="note"><span class="sp"></span>${t('Открываю список…|Тізім ашылуда…')}</div>` : KINDS.map(([L, n]) => `<h2 class="svh">${t(n)}</h2>${(L == 'area' ? c.services : c[L]).map(o => `<button class="v" type="button" data-svo="${L}:${E(o.id)}">${L == 'area' && o.photo ? `<img class="t" src="${E(X.abs(o.photo))}" alt="">` : ''}${E(o.title[lang] || o.title.ru)}<small>${E(price(L, o))}${o.on === false ? ' · ' + t('скрыта|жасырын') : ''}</small></button>`).join('')}`).join('')}</section><div class="bar"><button class="b o" type="button" data-sv="home">${t('На главный экран|Басты экранға')}</button></div>`; },
    svc: () => {
      const f = V1.f, area = V1.list == 'area', two1 = (a, l, box) => [[a, 'рус.', 'орыс.'], [PR[a][0], 'каз.', 'қаз.']].map(([i, r, k]) => `<label for="sv-${i}">${t(l)} (${lang == 'ru' ? r : k})</label>${box ? `<textarea id="sv-${i}">${E(f[i])}</textarea>` : `<input id="sv-${i}" maxlength="${MAX[i]}" value="${E(f[i])}">`}<p class="m tr" data-svt="${i}">${hint(i)}</p>`).join('');
      const inp = (i, l, mode = 'numeric') => `<div><label for="sv-${i}">${l}</label><input id="sv-${i}" inputmode="${mode}" value="${E(f[i])}"></div>`;
      return `<section><h2>${V1.id ? t('Услуга|Қызмет') : t('Новая услуга|Жаңа қызмет')}</h2><p class="m">${E(X.name)}</p>
${V1.id ? `<p class="m"><b>${t(KINDS.find(k => k[0] == V1.list)[1])}</b></p>` : `<label for="svkind">${t('Вид услуги|Қызмет түрі')}</label><select id="svkind">${KINDS.map(([i, n]) => `<option value="${i}" ${i == V1.list ? 'selected' : ''}>${t(n)}</option>`).join('')}</select>`}
${area ? `<div id="svph">${phs()}</div><div class="r">${fileB(t('Снять фото|Фотоға түсіру'), 'svp1', 1)}${fileB(t('Из галереи|Галереядан'), 'svp2', 0, 'o', 1)}</div>` : ''}
${two1('n', 'Название|Атауы')}
<div class="r">${inp('p', area ? V1.kind == 'area' ? t('Цена за первые|Алғашқы бағасы:') + ' ' + base() + ' м², ₸' : t('Цена от, ₸|Бастапқы бағасы, ₸') : t('Цена за единицу, ₸|Бірлік бағасы, ₸'))}${V1.list == 'furniture' ? `<div><label for="sv-u">${t('Единица|Бірлік')}</label><select id="sv-u"><option value="pc" ${f.u != 'm2' ? 'selected' : ''}>${t('штука|дана')}</option><option value="m2" ${f.u == 'm2' ? 'selected' : ''}>м²</option></select></div>` : ''}${V1.list == 'extras' ? inp('mx', t('Самое большое количество|Ең көп саны')) : ''}</div>
${area && V1.kind == 'area' ? `<div class="r">${inp('m', t('Каждый следующий м², ₸|Әр келесі м², ₸'))}${inp('b', t('Второй санузел, ₸|Екінші санторап, ₸'))}</div>` : ''}
${area ? two1('d', 'Коротко об услуге|Қызмет туралы қысқаша') + two1('l', 'Что входит, каждая работа с новой строки|Не кіреді, әр жұмыс жаңа жолдан', 1) : ''}
<div class="r">${area ? inp('h1', t('Часов, от|Сағат, бастап'), 'decimal') + inp('h2', t('Часов, до|Сағат, дейін'), 'decimal') + inp('cr', t('Работников|Қызметкер')) : inp('h1', t('Часов на единицу|Бірлікке сағат'), 'decimal')}</div>
<div class="sw" data-on="${f.on}"><label><input type="checkbox" id="sv-on" ${f.on ? 'checked' : ''}><span><b>${t('Показывать клиентам|Клиенттерге көрсету')}</b><small>${t('Без отметки клиенты не видят услугу.|Белгісіз клиенттер қызметті көрмейді.')}</small></span></label></div>
</section><div class="bar"><button class="b" type="button" id="svsave">${LBL()}</button><div class="r"><button class="b o" type="button" data-sv="list">${t('К списку услуг|Қызметтер тізіміне')}</button></div></div>`;
    }
  };
  function click(b) {
    if (!X) return false; const d = b.dataset;
    if (b.id == 'svsave') { save1(); return true; }
    if (d.svx !== undefined) { PH.splice(+d.svx, 1); drawPh1(); keep(); return true; }
    if (d.svm !== undefined) { PH.unshift(PH.splice(+d.svm, 1)[0]); drawPh1(); keep(); return true; }
    if (d.svo) { const [L, i] = [d.svo.slice(0, d.svo.indexOf(':')), d.svo.slice(d.svo.indexOf(':') + 1)], o = CATN && (L == 'area' ? CATN.services : CATN[L]).find(x => x.id == i); if (o) open(L, o); return true; }
    if (!d.sv) return false;
    ({new: () => { if (X.in) open('area'); else { V1 = blank(); PH = []; toLogin(X, 'svc'); } }, list: () => { keep(); list(); }, again: () => { ERRN = false; draw(); load(); }, home: () => go('start'), draft: () => { const p = pend(); if (!p) return; V1 = {...p.v, bad: {}, key: Math.random()}; PH = p.ph || []; TRN = new Map(); go('svc'); }})[d.sv]();
    return true;
  }
  function change(x) {
    if (!on() || x.type == 'file') return false; read1(); const i = x.id.slice(3);
    if (x.id == 'svkind') { V1.list = V1.kind = x.value; if (x.value != 'area' && V1.f.h1 == '2') V1.f.h1 = '1'; if (x.value == 'area' && V1.f.h1 == '1') V1.f.h1 = '2'; keep(); draw(); return true; }
    if (i == 'on') draw(); if (i == 'n' || i == 'k') V1.dup = 0; if (PR[i]) auto(i); keep(); return true;
  }
  const start = () => `<section><h2>${t('Услуги|Қызметтер')} ${E(X.name)}</h2><p class="m">${t('Введите название, цену и единицу. Добавьте фото. Второй язык заполнится сам.|Атауын, бағасын және бірлігін енгізіңіз. Фото қосыңыз. Екінші тіл өзі толтырылады.')}</p><div class="r"><button class="b" type="button" data-sv="new">${t('Добавить услугу|Қызмет қосу')}</button><button class="b o" type="button" data-sv="list">${t('Список услуг|Қызметтер тізімі')}</button></div></section>`;
  return {on: !!X, start, views, click, change, files, keep, back, load};
})();
