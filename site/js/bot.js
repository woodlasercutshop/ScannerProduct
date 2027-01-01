// Бот без платного ИИ. Он знает приложения, афишу, рекламу, праздники, установку и ответы владельца.
// Сначала бот ищет ответ владельца, потом приложение, потом тему. Ответа нет: бот предлагает написать владельцу.
import { coming, theme, current } from './holidays.js';
import { live } from './shape.js';
const norm = s => String(s || '').toLowerCase().replace(/ё/g, 'е').replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
const STOP = new Set('и в на с по за к о у а но же ли бы не мне вы вас ваш ваша мой как что это где когда какой какая какие есть для из от до или про то так ну да нужно нужен нужна надо хочу можно пожалуйста подскажите скажите я мы ты он она они мен сіз бар ма ме ба бе па пе және үшін не қалай қайда керек болады the a is'.split(' '));
const words = s => norm(s).split(' ').filter(w => w.length > 1 && !STOP.has(w));
function near(a, b) { if (a === b) return 1; if (Math.min(a.length, b.length) < 4) return 0; const n = Math.max(4, Math.floor(Math.min(a.length, b.length) * .72)); if (n >= Math.max(a.length, b.length) * .58 && a.slice(0, n) === b.slice(0, n)) return .9; if (Math.abs(a.length - b.length) > 1 || a.length < 5) return 0;
  let i = 0, j = 0, d = 0; while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; continue; } if (++d > 1) return 0; if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; } } return d + (a.length - i) + (b.length - j) <= 1 ? .8 : 0; }
const hit = (ws, key) => { const k = words(key); let n = 0; for (const w of ws) n += Math.max(0, ...k.map(x => near(w, x))); return n; };
const TOPIC = [
  ['human', /владел|оператор|человек|менеджер|админ|живо[йм]|связаться|написать вам|позвон|жалоб|сотруднич|иесі|адаммен|әкімші|хабарлас|шағым/],
  ['down', /не (откр|работ|груз|запуск|захо)|завис|ошибк|сломал|ашылмай|істемей|жұмыс істемей|қате/],
  ['ios', /iphone|айфон|ios|ipad|айпад|сафари|safari/],
  ['apk', /apk|апк|андроид|android|скача|жүкте|play ?market|плей ?маркет/],
  ['inst', /установ|поставить|на экран|на рабоч|значок|ярлык|pwa|орнат|экранға/],
  ['list', /приложени|что (у вас )?есть|список|все (ваши )?(сайты|приложения)|каталог|что (ты )?уме|помощь|помоги|қосымша|тізім|не істей|көмек/],
  ['hol', /праздник|выходн|нов(ый|ого|ым) год|наурыз|айт|мереке|демалыс|оформлени|безенд/],
  ['pos', /афиш|событи|меропри|новост|что нового|концерт|жаңалық|іс шара/],
  ['ads', /акци|скидк|реклам|предложени|выгод|жеңілдік|жарнама|ұсыныс/],
  ['price', /цен[аыу]|стоит|стоимост|сколько|дорого|бесплатн|плат(но|ить|а)|баға|қанша|тегін|төлем/],
  ['con', /телефон|номер|адрес|контакт|whatsapp|ватсап|вацап|телеграм|инстаграм|график|часы|режим работы|мекенжай|байланыс|нөмір/],
  ['lang', /казахск|қазақша|по русски|орысша|язык|тіл/],
  ['who', /кто ты|ты кто|ты (бот|робот|человек)|как тебя|имя|сен кім|атың/],
  ['bye', /^(пока|до свидания|всего|сау бол|көріскенше)/],
  ['thx', /спасибо|благодар|рахмет|рақмет|супер|отлично|класс|круто|керемет/],
  ['hey', /привет|здравств|добр(ый|ое|ого)|салам|сәлем|hello|hi\b|ассалау|хай/]
];
/** Ответ: {t: текст, apps: [ключи], chips: [[текст, вопрос или действие]], ask: показать форму}. */
export function reply(q, c) {
  const { site, d, lang } = c, L = (a, b) => lang === 'kk' ? b : a, T = p => p ? (lang === 'kk' ? p[1] || p[0] : p[0] || p[1]) || '' : '', apps = site.apps.filter(a => a.on), n = norm(q), ws = words(q);
  const human = [L('Написать владельцу', 'Иесіне жазу'), '!ask'], all = [L('Все приложения', 'Барлық қосымша'), L('Какие есть приложения?', 'Қандай қосымшалар бар?')], dflt = [all, [L('Как установить?', 'Қалай орнатамын?'), L('Как установить?', 'Қалай орнатамын?')], ...(site.bot.ask ? [human] : [])];
  if (!n) return { t: L('Напишите вопрос словами.', 'Сұрағыңызды сөзбен жазыңыз.'), chips: dflt };
  // 1. Ответы владельца: вопрос можно записать через запятую в нескольких видах.
  let best = null, top = 0; for (const x of site.bot.qa) for (const v of x.q.split(/[,;\n]/)) { const k = words(v); if (!k.length) { if (norm(v) && norm(v) === n) { best = x; top = 9; } continue; } const s = hit(k, ws.join(' ')) / k.length; if (s > top && s >= .75) { top = s; best = x; } }
  if (best && T(best.a)) return { t: T(best.a), chips: dflt.slice(0, 1) };
  const buy = /куп|прода|заказ|сат|алу/.test(n), topic = TOPIC.find(x => x[1].test(n) && !(x[0] === 'con' && buy))?.[0];
  // 2. Приложение по названию или по делу.
  const by = apps.map(a => ({ a, s: hit(ws, a.n.join(' ')) * 2 + hit(ws, a.kw) + hit(ws, a.s.join(' ')) * .4 })).filter(x => x.s >= .8).sort((x, y) => y.s - x.s), found = by.filter(x => x.s >= by[0].s * .6).slice(0, 3).map(x => x.a), one = found.length === 1 ? found[0] : null, last = apps.find(a => a.id === c.last);
  const card = l => l.map(a => a.id);
  if (topic === 'human') return { t: L('Оставьте сообщение. Владелец ответит здесь, в этом чате.', 'Хабарлама қалдырыңыз. Иесі осы чатта жауап береді.'), ask: !!site.bot.ask, chips: site.bot.ask ? [] : [all] };
  if (topic === 'down') return { t: L('Попробуйте так:\n1. Проверьте интернет.\n2. Закройте приложение и откройте его снова.\n3. Подождите 10 минут: сервер может обновляться.\nНе помогло? Напишите владельцу.', 'Былай жасап көріңіз:\n1. Интернетті тексеріңіз.\n2. Қосымшаны жауып, қайта ашыңыз.\n3. 10 минут күтіңіз: сервер жаңарып жатуы мүмкін.\nКөмектеспеді ме? Иесіне жазыңыз.'), apps: card(found), chips: [human, all], last: one?.id };
  if (topic === 'ios') return { t: L('На iPhone установка идёт через Safari:\n1. Откройте приложение в Safari.\n2. Нажмите «Поделиться».\n3. Выберите «На экран „Домой“».\nФайл APK для iPhone не подходит.', 'iPhone-да орнату Safari арқылы:\n1. Қосымшаны Safari-де ашыңыз.\n2. «Бөлісу» түймесін басыңыз.\n3. «Үй экранына» тармағын таңдаңыз.\nAPK файлы iPhone-ға жарамайды.'), apps: card(found), chips: [all, human] };
  if (topic === 'apk') { const l = found.length ? found : last ? [last] : []; return { t: L('Установка на Android:\n1. Откройте карточку приложения.\n2. Нажмите «Скачать APK».\n3. Откройте файл и разрешите установку.', 'Android-қа орнату:\n1. Қосымша карточкасын ашыңыз.\n2. «APK жүктеу» түймесін басыңыз.\n3. Файлды ашып, орнатуға рұқсат беріңіз.') + (l.length ? '' : L('\nКакое приложение вам нужно?', '\nСізге қай қосымша керек?')), apps: card(l), chips: l.length ? [all, human] : apps.filter(a => a.apk).slice(0, 8).map(a => [T(a.n), 'APK ' + T(a.n)]), last: one?.id }; }
  if (topic === 'inst') return { t: L('Сайт и приложения ставятся на экран телефона и на рабочий стол компьютера. Какое у вас устройство?', 'Сайт пен қосымшалар телефон экранына және компьютердің жұмыс үстеліне орнатылады. Сізде қандай құрылғы?'), apps: card(found), chips: [['Android', 'Установить на Android'], ['iPhone', 'iPhone'], [L('Поставить этот сайт', 'Осы сайтты орнату'), '!install']] };
  if (topic === 'price') return { t: found.length ? L('Точные цены стоят в приложении. Откройте его:', 'Нақты бағалар қосымшада. Оны ашыңыз:') : L('Открыть и установить приложения можно бесплатно. Цены товаров и услуг стоят в каждом приложении. Что вас интересует?', 'Қосымшаларды ашу және орнату тегін. Тауар мен қызмет бағасы әр қосымшада бар. Сізді не қызықтырады?'), apps: card(found.length ? found : last ? [last] : []), chips: found.length ? [all, human] : apps.slice(0, 6).map(a => [T(a.n), T(a.n)]), last: one?.id };
  if (found.length && !['hol', 'pos', 'con', 'lang', 'who'].includes(topic)) return one ? { t: `${T(one.n)}: ${T(one.s)}.\n${T(one.d)}`, apps: card(found), chips: [...(one.apk ? [[L('Скачать APK', 'APK жүктеу'), 'APK ' + T(one.n)]] : []), all, human], last: one.id } : { t: L('Вам подходят эти приложения:', 'Сізге мына қосымшалар сай келеді:'), apps: card(found), chips: [all, human] };
  if (topic === 'list') return { t: L(`На витрине ${apps.length} ${[11, 12, 13, 14].includes(apps.length % 100) ? 'приложений' : apps.length % 10 === 1 ? 'приложение' : [2, 3, 4].includes(apps.length % 10) ? 'приложения' : 'приложений'}. Нажмите на нужное:`, `Витринада ${apps.length} қосымша бар. Керегін басыңыз:`), apps: card(apps), chips: [[L('Помоги выбрать', 'Таңдауға көмектес'), '!pick'], human] };
  if (topic === 'hol') { const k = current(site.hol, d), l = coming(site.hol, 4, d), cur = theme(k, site.hol); return { t: (cur.h ? L(`Сейчас на сайте: ${T(cur.n)}. ${T(cur.h)}`, `Қазір сайтта: ${T(cur.n)}. ${T(cur.h)}`) + '\n' : '') + L('Ближайшие праздники:', 'Жақын мерекелер:') + '\n' + l.map(x => `${c.date(x.on)}: ${T(theme(x.k, site.hol).n)}`).join('\n'), chips: dflt }; }
  if (topic === 'pos') { const l = site.pos.filter(p => p.on && !((p.till || p.day) && (p.till || p.day) < d)); return { t: l.length ? l.slice(0, 4).map(p => `${p.day ? c.date(p.day) + ': ' : ''}${T(p.h)}. ${T(p.p)}`).join('\n\n') : L('Сейчас событий нет.', 'Қазір іс-шара жоқ.'), chips: l.length ? [[L('Открыть афишу', 'Афишаны ашу'), '!sec:pos'], all] : dflt }; }
  if (topic === 'ads') { const l = [...site.ban, ...site.ads].filter(x => live(x, d)); return { t: l.length ? L('Сейчас на витрине:', 'Қазір витринада:') + '\n' + l.slice(0, 5).map(x => '• ' + T(x.h)).join('\n') : L('Сейчас предложений нет.', 'Қазір ұсыныс жоқ.'), apps: [...new Set(l.map(x => x.act).filter(x => x.startsWith('app:')).map(x => x.slice(4)))].filter(i => apps.some(a => a.id === i)).slice(0, 4), chips: [all, human] }; }
  if (topic === 'con') { const k = site.con, l = [k.tel && `${L('Телефон', 'Телефон')}: ${k.tel}`, k.wa && `WhatsApp: ${k.wa}`, k.tg && `Telegram: @${k.tg}`, k.ig && `Instagram: @${k.ig}`, k.mail && `${L('Почта', 'Пошта')}: ${k.mail}`, T(k.addr) && `${L('Адрес', 'Мекенжай')}: ${T(k.addr)}`, T(k.hours) && `${L('Время работы', 'Жұмыс уақыты')}: ${T(k.hours)}`].filter(Boolean); return { t: l.length ? l.join('\n') : L('Общего телефона на сайте пока нет. Контакты каждого магазина стоят в его приложении. Владельцу можно написать здесь.', 'Сайтта ортақ телефон әзірге жоқ. Әр дүкеннің байланысы өз қосымшасында. Иесіне осында жазуға болады.'), apps: card(found), chips: [human, all] }; }
  if (topic === 'lang') return { t: L('Я понимаю русский и казахский. Кнопка языка стоит вверху сайта.', 'Мен орысша және қазақша түсінемін. Тіл түймесі сайттың жоғарғы жағында.'), chips: [['Қазақша', '!kk'], ['Русский', '!ru']] };
  if (topic === 'who') return { t: L('Я бот этого сайта. Я отвечаю сам. Сложный вопрос я передаю владельцу.', 'Мен осы сайттың ботымын. Өзім жауап беремін. Қиын сұрақты иесіне жеткіземін.'), chips: dflt };
  if (topic === 'bye') return { t: L('До свидания! Возвращайтесь.', 'Сау болыңыз! Қайта келіңіз.'), chips: [] };
  if (topic === 'thx') return { t: L('Пожалуйста! Спросите ещё, если нужно.', 'Оқасы жоқ! Керек болса, тағы сұраңыз.'), chips: dflt };
  if (topic === 'hey') return hello(c);
  return { t: L('Я пока не знаю ответа. Выберите тему или напишите владельцу.', 'Жауабын әзірге білмеймін. Тақырыпты таңдаңыз немесе иесіне жазыңыз.'), chips: dflt, miss: 1 };
}
export function hello(c) {
  const { site, d, lang } = c, L = (a, b) => lang === 'kk' ? b : a, T = p => (lang === 'kk' ? p[1] || p[0] : p[0] || p[1]) || '', t = theme(current(site.hol, d), site.hol), own = T(site.bot.hi);
  return { t: (t.h ? T(t.h) + '\n' : L('Здравствуйте!\n', 'Сәлеметсіз бе!\n')) + (own || L('Я помогу выбрать приложение, установить его и найти акции. Что вам нужно?', 'Қосымша таңдауға, оны орнатуға және акция табуға көмектесемін. Сізге не керек?')), chips: [[L('Помоги выбрать', 'Таңдауға көмектес'), '!pick'], [L('Все приложения', 'Барлық қосымша'), L('Какие есть приложения?', 'Қандай қосымшалар бар?')], [L('Что нового?', 'Не жаңалық?'), L('Что нового?', 'Қандай жаңалық бар?')], [L('Как установить?', 'Қалай орнатамын?'), L('Как установить?', 'Қалай орнатамын?')]] };
}
/** Помощь в выборе: разделы, потом приложения раздела. */
export function pick(c, cat) {
  const { site, lang } = c, L = (a, b) => lang === 'kk' ? b : a, T = p => (lang === 'kk' ? p[1] || p[0] : p[0] || p[1]) || '', apps = site.apps.filter(a => a.on);
  if (!cat) { const l = site.cats.filter(k => apps.some(a => a.cat === k.id)); return l.length ? { t: L('Что вы ищете?', 'Не іздейсіз?'), chips: l.map(k => [T(k.n), '!pick:' + k.id]) } : { t: L('Выберите приложение:', 'Қосымшаны таңдаңыз:'), apps: apps.map(a => a.id), chips: [] }; }
  const l = apps.filter(a => a.cat === cat); return { t: L('Вот что есть в этом разделе:', 'Бұл бөлімде мыналар бар:'), apps: l.map(a => a.id), chips: [[L('Другой раздел', 'Басқа бөлім'), '!pick'], [L('Написать владельцу', 'Иесіне жазу'), '!ask']] };
}
