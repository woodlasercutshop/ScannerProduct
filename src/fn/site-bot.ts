// Бот контроля сайтов. Edge Function «site-bot». Параметр «Verify JWT» выключен: функция сама проверяет вход.
// Секрет TELEGRAM_BOT_TOKEN хранится только в Supabase: Edge Functions -> Secrets.
// deno-lint-ignore-file no-explicit-any
type Any = any;
const env = (k: string) => Deno.env.get(k) ?? "";
const URL_ = env("SUPABASE_URL");
const KEYS = env("SUPABASE_SECRET_KEYS");
const KEY: string = (KEYS ? JSON.parse(KEYS).default : "") || env("SUPABASE_SERVICE_ROLE_KEY");
const H: Record<string, string> = { apikey: KEY, "Content-Type": "application/json" };
if (!KEY.startsWith("sb_")) H.Authorization = `Bearer ${KEY}`;
const TG = env("TELEGRAM_API") || "https://api.telegram.org";
const WAIT = Number(env("RETRY_MS") || 5000);
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info" };
const reply = (x: unknown, status = 200) => new Response(JSON.stringify(x), { status, headers: { ...CORS, "Content-Type": "application/json" } });

async function svc(a: string, p: unknown = {}): Promise<Any> {
  const r = await fetch(`${URL_}/rest/v1/rpc/botsvc`, { method: "POST", headers: H, body: JSON.stringify({ a, p }) });
  if (!r.ok) throw new Error(`botsvc ${a}: ${r.status} ${await r.text()}`);
  return r.json();
}
const enc = new TextEncoder();
async function mac(key: string, text: string) {
  const k = await crypto.subtle.importKey("raw", enc.encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return [...new Uint8Array(await crypto.subtle.sign("HMAC", k, enc.encode(text)))].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 40);
}
const esc = (s: unknown) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const cut = (s: unknown, n: number) => { const t = String(s ?? "").trim(); return t.length > n ? t.slice(0, n - 1) + "…" : t; };
const money = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, " ") + " ₸";
// Номера карт бот не хранит. Технические сообщения теряют телефоны, почту и ключи.
const noCard = (s: string) => s.replace(/\d(?:[ -]?\d){12,18}/g, "[номер скрыт]");
const noData = (s: string) => s.replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, "[почта]").replace(/eyJ[\w.-]+|sb_\w+|[0-9a-f]{24,}/gi, "[ключ]").replace(/\+?\d(?:[ ()-]?\d){6,}/g, "[номер]");

// ---------- Правила: что случилось, кому писать, что делать ----------
const CHECKS = ["down", "files", "api", "empty", "blind"];
type Rule = { icon: string; title: string; to: "seller" | "dev" | "both"; todo: string; esc: number; air?: string };
export const RULES: Record<string, Rule> = {
  // События магазина. Бот закрывает их сам, когда продавец ответил.
  order: { icon: "🛒", title: "Новый заказ №{no}", to: "seller", todo: "Подтвердите заказ в кабинете.", esc: 60 },
  custom: { icon: "✂️", title: "Новый заказ на изготовление №{no}", to: "seller", todo: "Назначьте цену в кабинете.", esc: 60 },
  pay: { icon: "💳", title: "Оплата заказа №{no} ждёт проверки", to: "seller", todo: "Проверьте поступление денег. Подтвердите оплату в кабинете.", esc: 60 },
  code: { icon: "🔑", title: "Покупатель ждёт код входа. Заявка №{no}", to: "seller", todo: "Откройте заявки. Отправьте код покупателю.", esc: 15 },
  code_late: { icon: "⌛", title: "Код входа истёк. Заявка №{no}", to: "seller", todo: "Напишите покупателю. Покупатель должен запросить новый код.", esc: 60 },
  chat: { icon: "💬", title: "Покупатель ждёт ответа. Чат №{no}", to: "seller", todo: "Ответьте в чате магазина.", esc: 30 },
  review: { icon: "⭐", title: "Плохой отзыв. Оценка: {no}", to: "seller", todo: "Прочитайте отзыв. Ответьте покупателю.", esc: 240 },
  // Жалоба покупателя: из формы на сайте или из Telegram.
  complaint: { icon: "🆘", title: "Жалоба покупателя", to: "seller", todo: "Свяжитесь с покупателем.", esc: 30 },
  // Технические проблемы. Их исправляет разработчик.
  down: { icon: "🔴", title: "Сайт не открывается", to: "both", todo: "Разработчик уже получил вызов.", esc: 0, air: "сайт временно не работает" },
  files: { icon: "🔴", title: "Сайт загружается не полностью", to: "both", todo: "Разработчик уже получил вызов.", esc: 0, air: "сайт временно не работает" },
  api: { icon: "🔴", title: "Сервер магазина не отвечает", to: "both", todo: "Разработчик уже получил вызов.", esc: 0, air: "магазин временно не работает" },
  empty: { icon: "🟠", title: "Каталог пустой", to: "both", todo: "Проверьте товары в кабинете.", esc: 0 },
  blind: { icon: "👁", title: "Бот не видит заказы этого сайта", to: "dev", todo: "Проверьте подключение сайта к боту.", esc: 0 },
  page: { icon: "🐞", title: "Ошибка на странице", to: "dev", todo: "Исправьте ошибку в коде страницы.", esc: 0 },
  step_order: { icon: "🚫", title: "Покупатель не смог оформить заказ", to: "both", todo: "Проверьте товар. Потом сделайте пробный заказ.", esc: 0, air: "заказ временно не оформляется" },
  step_pay: { icon: "🚫", title: "Покупатель не смог подтвердить оплату", to: "both", todo: "Проверьте новые заказы и оплату.", esc: 0, air: "оплата временно не проходит" },
  step_login: { icon: "🚫", title: "Покупатель не смог войти", to: "both", todo: "Проверьте новые заявки на вход.", esc: 0, air: "вход временно не работает" },
  step_photo: { icon: "🚫", title: "Покупатель не смог загрузить фото", to: "both", todo: "Попросите фото в чате или в WhatsApp.", esc: 0 },
  step_chat: { icon: "🚫", title: "Покупатель не смог написать в чат", to: "both", todo: "Проверьте чат магазина.", esc: 0 },
  step_other: { icon: "🚫", title: "Сервер ответил покупателю ошибкой", to: "dev", todo: "Проверьте журнал сервера.", esc: 0 },
};

// ---------- Анализ жалобы: бот находит тему и готовый ответ ----------
type Topic = { id: string; name: string; re: RegExp; ru: string; kk: string };
export const TOPICS: Topic[] = [
  { id: "cheat", name: "Обман или грубость", re: /обман|мошен|развод|кидал|хам(ств|ит|ят)|груб(о|ость|ят)|жалоб|полици|суд(ом|е)? |алдад|алаяқ/i, ru: "", kk: "" },
  { id: "code", name: "Вход и код", re: /код[а-яё]* |код$|sms|смс|парол|войти|вход|зарегистр|регистрац|аккаунт|тіркел|құпиясөз|кіре алма/i,
    ru: "Код присылает продавец в WhatsApp. Код действует ограниченное время. Если код не подошёл, запросите новый код.", kk: "Кодты сатушы WhatsApp арқылы жібереді. Код шектеулі уақыт жарамды. Код жарамаса, жаңа код сұраңыз." },
  { id: "refund", name: "Возврат", re: /возврат|верн(ите|уть|у) |обмен|қайтар|айырбаст/i,
    ru: "Продавец рассмотрит возврат. Подготовьте номер заказа и фото товара.", kk: "Қайтаруды сатушы қарайды. Тапсырыс нөмірі мен тауар фотосын дайындаңыз." },
  { id: "defect", name: "Товар с дефектом", re: /брак|дефект|слома|разбит|повреж|трещин|не тот (товар|цвет|размер)|ошибк[а-я]* в (надпис|гравиров)|ақау|сынған|сынық/i,
    ru: "Сделайте фото товара. Подготовьте номер заказа. Продавец свяжется с вами.", kk: "Тауарды суретке түсіріңіз. Тапсырыс нөмірін дайындаңыз. Сатушы сізге хабарласады." },
  { id: "pay", name: "Оплата", re: /оплат|оплач|плат[её]ж|kaspi|каспи|чек|qr|деньги|списал|перев[её]л|төле|ақша/i,
    ru: "Не платите второй раз. Сохраните чек Kaspi. Продавец проверит оплату.", kk: "Екінші рет төлемеңіз. Kaspi чегін сақтаңыз. Сатушы төлемді тексереді." },
  { id: "delivery", name: "Доставка", re: /доставк|достав(ят|или|ите)|курьер|привез|посылк|жеткіз/i,
    ru: "Статус заказа есть в разделе «Заказы». Продавец уточнит время доставки.", kk: "Тапсырыс күйі «Тапсырыстар» бөлімінде. Сатушы жеткізу уақытын нақтылайды." },
  { id: "order", name: "Оформление заказа", re: /заказ|корзин|оформ|купить|тапсырыс|себет/i,
    ru: "Обновите страницу. Проверьте корзину. Повторите заказ. Продавец тоже получил ваше сообщение.", kk: "Бетті жаңартыңыз. Себетті тексеріңіз. Тапсырысты қайталаңыз. Сатушы да хабарламаңызды алды." },
  { id: "site", name: "Работа сайта", re: /не (открыва|работа|загружа|груз|нажима|отправля|показыва)|ошибк|завис|виснет|белый экран|пуст(ая|ой) (страниц|экран)|глюч|ашылма|істемей|жұмыс істеме|қате/i,
    ru: "Закройте приложение. Откройте приложение снова. Проверьте интернет.", kk: "Қолданбаны жабыңыз. Қайта ашыңыз. Интернетті тексеріңіз." },
];
export const topicOf = (t: string) => TOPICS.find((x) => x.re.test(` ${t} `));
// В чате магазина бот ищет только явную проблему. Обычный вопрос не является жалобой.
const TROUBLE = /не (при(шёл|шел|ходит|шло|шла|везли)|могу|работа|открыва|получа|загружа|груз|отвеча|подош|подходит)|нет (кода|ответа|связи)|ошибк|завис|брак|дефект|слома|разбит|повреж|трещин|обман|мошен|жалоб|проблем|верн(ите|уть)|возврат|списал|где (мой|моя|мои|заказ|товар)|почему|келмеді|ашылма|істемей|алдад|ақау|сынған|қате|мәселе|шағым|қайтар/i;
export const isTrouble = (t: string) => TROUBLE.test(t);
const isKk = (t: string, code = "") => /[әғқңөұүһі]/i.test(t) || code === "kk";
export function answerFor(text: string, code = "") {
  const kk = isKk(text, code), t = topicOf(text);
  return { topic: t, ready: !!t?.ru, kk, text: t?.ru ? (kk ? t.kk : t.ru) : (kk ? "Мен хабарламаңызды жауапты адамға жібердім. Сізге жауап береді." : "Я передал ваше сообщение ответственному. Вы получите ответ.") };
}

// ---------- Telegram ----------
async function tg(method: string, body: unknown): Promise<Any> {
  try {
    const r = await fetch(`${TG}/bot${env("TELEGRAM_BOT_TOKEN")}/${method}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(10000) });
    return await r.json();
  } catch (e) { return { ok: false, error_code: 0, description: (e as Error).name }; } // Текст ошибки может содержать токен.
}
type Out = { chat: number; body: Any; problem?: number };
const msg = (chat: number, text: string, buttons?: Any[][], problem?: number): Out => ({ chat, problem, body: { text, parse_mode: "HTML", link_preview_options: { is_disabled: true }, ...(buttons?.length ? { reply_markup: { inline_keyboard: buttons } } : {}) } });
async function send(list: Out[]) { if (list.length) await svc("queue", { list }); await flush(); }
// Чат с темами: ответ идёт в ту тему, где стоит сообщение человека. Иначе ответ и кнопки попадают в другую тему.
const topic = (list: Out[], chat: number, t?: number): Out[] => t ? list.map((o) => o.chat === chat ? { ...o, body: { ...o.body, message_thread_id: t } } : o) : list;
const lost = (r: Any) => !r.ok && r.error_code === 400 && /thread|topic/i.test(r.description ?? "");
// Служебное сообщение (тема создана, сообщение закреплено) не содержит слов человека. Бот на него не отвечает.
const CONTENT = ["text", "caption", "contact", "photo", "video", "video_note", "voice", "audio", "animation", "document", "sticker", "location", "venue", "poll", "dice"];
async function flush() {
  if (!env("TELEGRAM_BOT_TOKEN")) return 0;
  let n = 0;
  for (const m of await svc("claim") as Any[]) {
    let r = await tg("sendMessage", { chat_id: m.chat, ...m.body });
    if (m.body.message_thread_id && lost(r)) { const { message_thread_id: _, ...body } = m.body; r = await tg("sendMessage", { chat_id: m.chat, ...body }); } // Темы больше нет.
    if (r.ok) n++;
    const dead = r.error_code === 403 || r.error_code === 400;
    if (r.error_code === 403 && m.chat > 0) await svc("person", { tg: m.chat, blocked: true });
    await svc("sent", { id: m.id, ok: !!r.ok, message: r.result?.message_id, dead, error: r.ok ? "" : `${r.error_code} ${r.description}`, ...(r.parameters?.retry_after ? { after: r.parameters.retry_after + 1 } : {}) });
  }
  return n;
}

// ---------- Сообщения о проблеме ----------
let mode = "test", sites: Record<string, Any> = {};
async function begin() { const [s, l] = await Promise.all([svc("settings"), svc("sites", { all: true })]); mode = s.mode; sites = Object.fromEntries(l.map((x: Any) => [x.id, x])); return s; }
function view(p: Any, dev: boolean) {
  const r = RULES[p.kind] ?? RULES.page, s = sites[p.site];
  return [`${r.icon} <b>${esc(s?.name ?? p.site)}</b>`, `<b>${esc(p.title)}</b>`,
    p.text && `${p.kind === "complaint" || p.kind === "chat" || p.kind === "review" ? "Покупатель пишет" : "Подробно"}: ${esc(p.text)}`,
    p.contact && `Связь: ${esc(p.contact)}`, p.buyer && "Ответьте на это сообщение. Бот передаст ваш ответ покупателю.",
    p.answer && `Бот ответил покупателю: ${esc(p.answer)}`,
    dev && p.details && `<code>${esc(cut(p.details, 700))}</code>`, `Что сделать: ${esc(r.todo)}`].filter(Boolean).join("\n");
}
function buttons(p: Any, dev: boolean) {
  // Сбой сайта бот закрывает сам после удачной проверки. Кнопка «Решено» там не нужна.
  if (["down", "files", "api"].includes(p.kind) && !p.key.startsWith("test:")) return [];
  const s = sites[p.site], row: Any[] = CHECKS.includes(p.kind) && !p.key.startsWith("test:") ? [] : [{ text: "✅ Решено", callback_data: `s:${p.id}` }];
  if (!dev) row.push({ text: "🛠 Позвать разработчика", callback_data: `d:${p.id}` });
  return [...(s?.cabinet?.startsWith("https://") ? [[{ text: "Открыть кабинет", url: s.cabinet }]] : []), ...(row.length ? [row] : [])];
}
async function notify(p: Any, unknown = false): Promise<Out[]> {
  const r = RULES[p.kind] ?? RULES.page, t = await svc("targets", { site: p.site }), out: Out[] = [], test = mode === "test" || p.key.startsWith("test:");
  const devs: number[] = t.developer, sellers: number[] = t.seller.filter((x: number) => !devs.includes(x));
  if (test && (r.to !== "seller" || p.key.startsWith("test:"))) await svc("escalate", { id: p.id });
  if (test) return devs.map((c) => msg(c, `🧪 ТЕСТ. ${r.to === "dev" ? "Для разработчика" : "Для продавца"}\n${view(p, r.to !== "seller")}`, buttons(p, r.to === "dev"), p.id));
  if (r.to !== "dev") for (const c of sellers) out.push(msg(c, view(p, false), buttons(p, false), p.id));
  const call = r.to !== "seller" || unknown, nobody = r.to !== "dev" && !sellers.length;
  if (call || nobody) {
    if (call) await svc("escalate", { id: p.id });
    const head = nobody ? "Продавец ещё не подключил бота. Сообщение пришло вам.\n" : unknown ? "🛠 Бот не знает ответа и зовёт вас.\n" : "";
    for (const c of devs) out.push(msg(c, head + view(p, true), buttons(p, true), p.id));
  }
  return out;
}
// Открытый канал: только общее сообщение. Имён, телефонов, адресов и заказов там нет.
async function onAir(p: Any, back = false): Promise<Out[]> {
  const r = RULES[p.kind]; if (!r?.air || p.key.startsWith("test:")) return [];
  const list = (await svc("channels") as Any[]).filter((c) => c.on_air), name = esc(sites[p.site]?.name ?? "");
  if (!list.length || mode === "test") return [];
  if (!back && !(await svc("public", { id: p.id }))) return [];
  const t = back ? `✅ <b>${name}</b>\nВсё снова работает.` : `⚠️ <b>${name}</b>: ${r.air}.\nМы уже исправляем. Мы сообщим, когда всё заработает.`;
  return list.map((c) => msg(c.chat, t));
}
async function solved(p: Any, by: string): Promise<Out[]> {
  const out: Out[] = p.public ? await onAir(p, true) : [];
  if (CHECKS.includes(p.kind) && by === "bot") {
    const t = await svc("targets", { site: p.site }), who: number[] = [...new Set<number>(mode === "test" || RULES[p.kind].to === "dev" ? t.developer : [...t.seller, ...t.developer])];
    for (const c of who) out.push(msg(c, `✅ <b>${esc(sites[p.site]?.name)}</b>\nРаботает снова: ${esc(p.title.toLowerCase())} — исправлено.`));
  }
  return out;
}
async function raise(x: Any, unknown = false): Promise<{ out: Out[]; problem: Any }> {
  const r = RULES[x.kind], o = await svc("open", { title: r.title, esc: r.esc || 5, ...x }), p = o.problem;
  if (!p) return { out: [], problem: null };
  const out = o.fresh ? await notify(p, unknown) : [];
  // Сбой сайта бот проверяет сам и сразу показывает в канале.
  if (CHECKS.includes(p.kind) && !p.public) out.push(...await onAir(p));
  // Сбой заказа, оплаты и входа у трёх разных покупателей: разработчик решает, писать ли в канал.
  else if (r.air && p.visitors.length === 3 && p.count === 3 && /код 5\d\d|нет ответа сервера/.test(p.details)) {
    const t = await svc("targets", { site: p.site });
    for (const c of t.developer) out.push(msg(c, `📣 Проблема у трёх покупателей.\n${view(p, true)}`, [[{ text: "Сообщить в канал", callback_data: `a:${p.id}` }]], p.id));
  }
  return { out, problem: p };
}

// ---------- Проверка сайтов ----------
async function get(url: string, o: RequestInit = {}) { return await fetch(url, { cache: "no-store", redirect: "follow", signal: AbortSignal.timeout(12000), ...o }); }
async function probe(s: Any): Promise<Record<string, string>> {
  const bad: Record<string, string> = {};
  const page = (async () => {
    try {
      const r = await get(s.url), t = await r.text();
      if (!r.ok) { bad.down = `Страница ответила кодом ${r.status}`; return; }
      if (s.marker && !t.includes(s.marker)) { bad.down = "Открылась чужая или пустая страница"; return; }
      const base = r.url || s.url, src = [...t.matchAll(/<script[^>]+src=["']([^"']+)["']/gi)].map((m) => new URL(m[1], base)).filter((u) => u.origin === new URL(base).origin).slice(0, 15);
      const res = await Promise.all(src.map(async (u) => { try { const q = await get(u.href); await q.body?.cancel(); return q.ok ? "" : `${u.pathname.split("/").pop()}: код ${q.status}`; } catch { return `${u.pathname.split("/").pop()}: нет ответа`; } }));
      const miss = res.filter(Boolean); if (miss.length) bad.files = "Не загрузились файлы: " + miss.join(", ");
    } catch (e) { bad.down = (e as Error).name === "TimeoutError" ? "Нет ответа 12 секунд" : "Нет связи с сайтом"; }
  })();
  const api = (async () => {
    if (!s.api) return;
    try {
      const h: Record<string, string> = { "Content-Type": "application/json" }; if (s.api.key) { h.apikey = s.api.key; if (s.api.key.startsWith("eyJ")) h.Authorization = `Bearer ${s.api.key}`; }
      const r = await get(s.api.url, { method: s.api.method ?? "GET", headers: h, ...(s.api.body ? { body: JSON.stringify(s.api.body) } : {}) });
      if (!r.ok) { await r.body?.cancel(); bad.api = `Сервер ответил кодом ${r.status}`; return; }
      const j = await r.json(), l = s.api.list ? j?.[s.api.list] : null;
      if (j?.error) bad.api = "Сервер вернул ошибку";
      else if (s.api.list && !(Array.isArray(l) && l.length >= (s.api.min ?? 1))) bad.empty = "Сервер вернул 0 товаров";
    } catch (e) { bad.api = (e as Error).name === "TimeoutError" ? "Нет ответа 12 секунд" : "Нет связи с сервером"; }
  })();
  await Promise.all([page, api]);
  return bad;
}
async function inspect(s: Any): Promise<Out[]> {
  let bad = await probe(s);
  if (Object.keys(bad).length) { await new Promise((r) => setTimeout(r, WAIT)); const again = await probe(s); bad = Object.fromEntries(Object.entries(again).filter(([k]) => k in bad)); }
  const out: Out[] = [];
  await svc("check", { site: s.id, ok: !Object.keys(bad).length, note: Object.values(bad).join(". ") });
  for (const k of ["down", "files", "api", "empty"]) {
    if (bad[k]) out.push(...(await raise({ site: s.id, key: k, kind: k, text: bad[k] })).out);
    else { const p = await svc("solve", { site: s.id, key: k, by: "bot" }); if (p) out.push(...await solved(p, "bot")); }
  }
  return out;
}

// ---------- Чтение заказов, заявок и чатов ----------
async function watch(s: Any): Promise<Out[]> {
  let w: Any = null;
  if (s.remote) {
    try {
      const h: Record<string, string> = { apikey: s.remote.key, "Content-Type": "application/json" }; if (s.remote.key.startsWith("eyJ")) h.Authorization = `Bearer ${s.remote.key}`;
      const r = await get(s.remote.url, { method: "POST", headers: h, body: JSON.stringify({ p_key: s.remote.secret }) }); w = r.ok ? await r.json() : { error: `код ${r.status}` };
    } catch { w = { error: "нет связи" }; }
  } else if (s.watch) w = await svc("watch", { site: s.id });
  else return [];
  if (!w || w.error || !Array.isArray(w.items)) return (await raise({ site: s.id, key: "blind", kind: "blind", details: noData(String(w?.error ?? "нет данных")) })).out;
  const out: Out[] = [], back = await svc("solve", { site: s.id, key: "blind", by: "bot" }); if (back) out.push(...await solved(back, "bot"));
  await svc("staff", { site: s.id, list: w.staff ?? [] });
  const items = [];
  for (const i of w.items) {
    const r = RULES[i.kind]; if (!r) continue;
    let title = r.title.replace("{no}", i.no ?? ""), text = noCard(String(i.text ?? ""));
    if (i.kind === "chat") { if (!i.wait && !isTrouble(text)) continue; const t = isTrouble(text) && topicOf(text); if (t) title = `Жалоба в чате №${i.no}. Тема: ${t.name}`; }
    if (i.sum) text = [text, `Сумма: ${money(i.sum)}`].filter(Boolean).join(". ");
    items.push({ key: i.key, kind: i.kind, at: i.at, title, text, esc: r.esc });
  }
  for (const p of (await svc("sync", { site: s.id, items })).fresh) out.push(...await notify(p));
  return out;
}

// ---------- Запуск каждую минуту ----------
export async function tick(now = new Date(), force = false) {
  if (!force && !(await svc("lock"))) return { ok: true, busy: true };
  const set = await begin(), out: Out[] = [], list = Object.values(sites).filter((s) => s.active);
  if (env("TELEGRAM_BOT_TOKEN")) await hook(set);
  const five = force || now.getUTCMinutes() % 5 === 0;
  const jobs = list.flatMap((s) => [watch(s), ...(five ? [inspect(s)] : [])]);
  for (const r of await Promise.allSettled(jobs)) { if (r.status === "fulfilled") out.push(...r.value); else console.error("tick", (r.reason as Error).message); }
  for (const p of await svc("quiet") as Any[]) out.push(...await solved(p, "quiet"));
  // Никто не ответил вовремя: бот зовёт разработчика.
  for (const p of await svc("due") as Any[]) {
    const t = await svc("targets", { site: p.site });
    for (const c of t.developer) out.push(msg(c, `🛠 Проблема без ответа. Бот зовёт вас.\n${view(p, true)}`, buttons(p, true), p.id));
  }
  // Утренний отчёт в 9:00 по времени Алматы. Нет отчёта: бот не работает.
  const local = new Date(now.getTime() + 5 * 3600e3), day = local.toISOString().slice(0, 10);
  if (local.getUTCHours() >= 9 && set.report_day !== day) {
    await svc("settings", { set: { report_day: day } }); await svc("clean");
    const t = await svc("targets"), text = await status(); for (const c of t.developer) out.push(msg(c, `☀️ Бот работает. Отчёт за сутки.\n${text}`));
  }
  await send(out);
  return { ok: true, sent: out.length };
}
async function status() {
  const l = await svc("report") as Any[];
  return l.length ? l.map((x) => `${x.ok === false ? "🔴" : x.ok ? "🟢" : "⚪"} <b>${esc(x.name)}</b>: за сутки ${x.fresh}, открыто ${x.open}`).join("\n") : "Сайты ещё не подключены.";
}
async function hook(set: Any) {
  const token = env("TELEGRAM_BOT_TOKEN"), url = `${URL_}/functions/v1/site-bot?tg=1`, mark = await mac(token, url);
  if (set.hook === mark) return;
  const r = await tg("setWebhook", { url, secret_token: await mac(token, "webhook"), allowed_updates: ["message", "callback_query", "my_chat_member"] });
  if (!r.ok) { console.error("setWebhook", r.error_code, r.description); return; }
  await tg("setMyCommands", { commands: [{ command: "start", description: "Сообщить о проблеме" }] });
  const me = await tg("getMe", {}); await svc("settings", { set: { hook: mark, username: me.result?.username ?? "" } });
}

// ---------- Разговор в Telegram ----------
// Бот одного магазина сразу называет свой магазин и не спрашивает, какой это сайт.
const only = () => { const l = Object.values(sites).filter((s) => s.active); return l.length === 1 ? l[0] : null; };
const HELLO = (kk: boolean) => { const n = only()?.name; return kk ? `Сәлеметсіз бе! ${n ? `Мен «${esc(n)}» дүкенінің көмекшісімін. ` : ""}Мәселені жазыңыз. Мен оны бірден жеткіземін.` : `Здравствуйте! ${n ? `Я помощник магазина «${esc(n)}». ` : ""}Опишите проблему. Я сразу передам её.`; };
async function pickSite(chat: number, kk: boolean) {
  const l = Object.values(sites).filter((s) => s.active);
  return msg(chat, kk ? "Қай сайт?" : "Какой это сайт?", l.map((s) => [{ text: s.name, callback_data: `w:${s.id}` }]));
}
async function menu(chat: number): Promise<Out> {
  const ch = await svc("channels") as Any[];
  return msg(chat, `<b>Управление ботом</b>\nРежим: ${mode === "live" ? "рабочий" : "тестовый. Все сообщения приходят только вам"}.\n\n${await status()}\n\nКаналы: ${ch.length ? ch.map((c) => `${esc(c.title)} (${c.on_air ? "включён" : "выключен"})`).join(", ") : "нет"}.`,
    [[{ text: mode === "live" ? "Включить тестовый режим" : "Включить рабочий режим", callback_data: mode === "live" ? "m:test" : "m:live" }], [{ text: "Пробные проблемы", callback_data: "t:all" }],
      ...ch.map((c) => [{ text: `${c.on_air ? "Выключить" : "Включить"} канал ${cut(c.title, 20)}`, callback_data: `c:${c.chat}` }]), ...(ch.some((c) => c.on_air) ? [[{ text: "Ответы на частые вопросы → в канал", callback_data: "f:ask" }]] : [])]);
}
async function trial(): Promise<Out[]> {
  const s = Object.values(sites).filter((x) => x.active)[0]; if (!s) return [];
  const T = Date.now(), out: Out[] = [], l = [["order", "Шкатулка с гравировкой × 1. Сумма: 7 500 ₸", "1005"], ["code", "", "12"], ["complaint", "Код не приходит, не могу войти", ""], ["step_pay", "", ""], ["down", "Нет ответа 12 секунд", ""]];
  for (const [k, text, no] of l) out.push(...(await raise({ site: s.id, key: `test:${k}:${T}`, kind: k, title: k === "complaint" ? "Жалоба покупателя. Тема: Вход и код" : RULES[k].title.replace("{no}", no), text, ...(k === "complaint" ? { answer: answerFor(text).text } : {}) })).out);
  return out;
}
async function complaint(x: { site: string; text: string; contact?: string; buyer?: number; visitor?: string; code?: string; page?: string }) {
  const a = answerFor(x.text, x.code), key = `complaint:${crypto.randomUUID()}`;
  const r = await raise({ site: x.site, key, kind: "complaint", title: `Жалоба покупателя. Тема: ${a.topic?.name ?? "не определена"}`, text: noCard(cut(x.text, 1000)), answer: a.ready ? a.text : "", contact: x.contact, buyer: x.buyer, visitor: x.visitor, details: x.page ? `Страница: ${noData(x.page)}` : "" }, !a.ready);
  return { ...a, ...r };
}

async function onMessage(m: Any) {
  if (m.chat.type !== "private" || m.from?.is_bot || !CONTENT.some((k) => m[k] !== undefined)) return;
  const T: number | undefined = m.message_thread_id, say = (l: Out[]) => send(topic(l, m.chat.id, T));
  if (m.reply_to_message?.forum_topic_created) delete m.reply_to_message; // Сообщение в теме не является ответом на сообщение бота.
  const chat: number = m.chat.id, text = String(m.text ?? m.caption ?? "").trim(), code = m.from.language_code ?? "", kk = isKk(text, code);
  if (!(await svc("hit", { bucket: `tg:${chat}`, max: 60 }))) return;
  const start = /^\/start(?:@\w+)?(?:\s+(\S+))?/.exec(text), me = await svc("person", { tg: chat, blocked: false, ...(start && sites[start[1]]?.active ? { site: start[1] } : {}) });
  const staff: Any[] = me.staff, dev = staff.some((s) => s.role === "developer");

  // Вход продавца и разработчика: бот сверяет номер Telegram с номером в кабинете магазина.
  if (/^\/staff/.test(text) || start?.[1] === "staff") return say([{ chat, body: { text: "Нажмите кнопку «Отправить мой номер». Кнопка стоит внизу экрана, под полем «Сообщение».\nКнопки нет: нажмите значок клавиатуры справа в этом поле.", reply_markup: { keyboard: [[{ text: "📱 Отправить мой номер", request_contact: true }]], resize_keyboard: true, is_persistent: true, input_field_placeholder: "Нажмите кнопку ниже" } } }]);
  if (m.contact) {
    if (m.contact.user_id !== m.from.id) return say([msg(chat, "Это чужой номер. Отправьте свой номер кнопкой.")]);
    const p = await svc("person", { tg: chat, phone: m.contact.phone_number }), isDev = p.staff.some((s: Any) => s.role === "developer");
    if (isDev) await svc("channels", { enable: chat });
    const t = p.staff.length ? `Номер найден. Вы получаете сообщения: ${p.staff.map((s: Any) => `${s.name} (${s.role === "developer" ? "разработчик" : "продавец"})`).join(", ")}.` : "Этого номера нет в списке. Проверьте номер в кабинете сайта. Потом отправьте номер снова.";
    const wait = p.staff.length ? (await svc("list", { tg: chat })).length : 0; // Проблемы, которые бот нашёл до входа.
    return say([{ chat, body: { text: wait ? `${t}\nОткрытых проблем: ${wait}. Команда /problems покажет их.` : t, reply_markup: { remove_keyboard: true } } }, ...(isDev ? [await menu(chat)] : [])]);
  }
  if (staff.length) {
    // Ответ продавца на сообщение бота уходит покупателю.
    if (m.reply_to_message && text && !text.startsWith("/")) {
      const p = await svc("by_message", { chat, message: m.reply_to_message.message_id });
      if (!p || !staff.some((s) => s.site === p.site)) return say([msg(chat, "Бот не нашёл эту проблему.")]);
      if (!p.buyer) return say([msg(chat, p.contact ? `Покупатель писал с сайта. Свяжитесь с покупателем: ${esc(p.contact)}` : "Покупатель писал не из Telegram. Ответьте в кабинете сайта.")]);
      if (mode === "test" && p.buyer !== chat) return say([msg(chat, "Тестовый режим. Ответ покупателю не отправлен.")]);
      return say([msg(p.buyer, `<b>${esc(sites[p.site]?.name)}</b>\n${esc(cut(text, 2000))}`), msg(chat, "Ответ отправлен покупателю.")]);
    }
    if (/^\/problems/.test(text)) {
      const l = await svc("list", { tg: chat }) as Any[];
      return say(l.length ? l.reverse().map((p) => msg(chat, view(p, dev), buttons(p, dev), p.id)) : [msg(chat, "Открытых проблем нет.")]);
    }
    if (start || text.startsWith("/")) return say([dev ? await menu(chat) : msg(chat, `${await sellerStatus(staff)}\n\n/problems — открытые проблемы`)]);
    if (dev && mode === "test" && text) return fromBuyer(); // Разработчик проверяет разговор как покупатель.
    return say([msg(chat, "Ответьте на сообщение о проблеме. Команда /problems показывает открытые проблемы.")]);
  }
  if (start || text.startsWith("/")) return say([msg(chat, HELLO(kk)), ...(me.site || Object.values(sites).filter((s) => s.active).length < 2 ? [] : [await pickSite(chat, kk)])]);
  return fromBuyer();

  async function fromBuyer() {
    if (!text) return say([msg(chat, kk ? "Мәселені мәтінмен жазыңыз." : "Опишите проблему текстом.")]);
    if (!(await svc("hit", { bucket: `buyer:${chat}`, max: 10 }))) return say([msg(chat, kk ? "Хабарлама тым көп. Кейін жазыңыз." : "Слишком много сообщений. Напишите позже.")]);
    const on = Object.values(sites).filter((s) => s.active), site = sites[me.site]?.active ? me.site : on.length === 1 ? on[0].id : "";
    if (!site) { await svc("person", { tg: chat, waiting: cut(text, 1000) }); return say([await pickSite(chat, kk)]); }
    return answer(chat, site, text, code, T);
  }
}
async function answer(chat: number, site: string, text: string, code: string, T?: number) {
  const r = await complaint({ site, text, buyer: chat, code }), kk = r.kk;
  const b = r.problem && r.ready ? [[{ text: kk ? "Көмектесті" : "Помогло", callback_data: `h:${r.problem.id}` }, { text: kk ? "Көмектеспеді" : "Не помогло", callback_data: `n:${r.problem.id}` }]] : undefined;
  return send([...topic([msg(chat, esc(r.text), b)], chat, T), ...r.out]);
}
const sellerStatus = async (staff: Any[]) => { const l = await svc("report") as Any[]; return l.filter((x) => staff.some((s) => s.site === x.site)).map((x) => `${x.ok === false ? "🔴 Не работает" : "🟢 Работает"}: <b>${esc(x.name)}</b>. Открытых проблем: ${x.open}.`).join("\n"); };

async function onButton(q: Any) {
  const chat: number = q.from.id, [k, id] = String(q.data ?? "").split(/:(.*)/s), me = await svc("person", { tg: chat }), dev = me.staff.some((s: Any) => s.role === "developer");
  const T: number | undefined = q.message?.message_thread_id, say = (l: Out[]) => send(topic(l, chat, T));
  const ok = (text = "") => tg("answerCallbackQuery", { callback_query_id: q.id, text });
  const note = (t: string) => q.message?.chat?.type === "private" ? tg("editMessageReplyMarkup", { chat_id: q.message.chat.id, message_id: q.message.message_id, reply_markup: { inline_keyboard: t ? [[{ text: t, callback_data: "x:" }]] : [] } }) : null;
  if (k === "w") { // покупатель выбрал сайт
    if (!sites[id]?.active) return ok();
    await svc("person", { tg: chat, site: id, waiting: "" }); await ok(sites[id].name); await note(`✓ ${sites[id].name}`);
    return me.waiting ? answer(chat, id, me.waiting, q.from.language_code ?? "", T) : say([msg(chat, isKk("", q.from.language_code) ? "Мәселені жазыңыз." : "Опишите проблему.")]);
  }
  if (/^[hnsd]$/.test(k)) {
    const p = await svc("problem", { id: Number(id) || 0 }); if (!p) return ok();
    if (k === "h" || k === "n") {
      if (p.buyer !== chat) return ok();
      const kk = isKk(p.text, q.from.language_code); await note(k === "h" ? (kk ? "✓ Көмектесті" : "✓ Помогло") : (kk ? "Жауап күтіңіз" : "Ждите ответа"));
      if (k === "h") { await svc("solve", { id: p.id, by: `buyer` }); return ok(kk ? "Рақмет!" : "Спасибо!"); }
      await ok(); return say([msg(chat, kk ? "Мен адамды шақырдым. Сізге жауап береді." : "Я позвал человека. Вы получите ответ."), ...await call(p, "Готовый ответ не помог покупателю.")]);
    }
    if (!me.staff.some((s: Any) => s.site === p.site)) return ok("Нет доступа");
    if (k === "s") {
      const r = await svc("solve", { id: p.id, by: `tg${chat}` }); await ok(r ? "Проблема закрыта" : "Проблема уже закрыта"); await note("✅ Решено");
      return r ? say(await solved(r, "human")) : null;
    }
    await ok("Разработчик получил вызов"); await note("🛠 Разработчик вызван"); return say(await call(p, "Продавец зовёт вас."));
  }
  if (!dev) return ok();
  if (k === "m" && (id === "live" || id === "test")) { await svc("settings", { set: { mode: id } }); mode = id; await ok(id === "live" ? "Рабочий режим" : "Тестовый режим"); return say([await menu(chat)]); }
  if (k === "a") { const p = await svc("problem", { id: Number(id) || 0 }); await ok(); if (!p || p.status !== "open") return note("Проблема уже закрыта"); const l = await onAir(p); await note(l.length ? "✓ Отправлено в канал" : "Канал выключен"); return say(l); }
  if (k === "t") { await ok("Бот создаёт пробные проблемы"); return say(await trial()); }
  if (k === "c") { await svc("channels", { toggle: Number(id) }); await ok(); return say([await menu(chat)]); }
  if (k === "f") {
    const text = `❓ <b>Частые проблемы</b>\n\n${TOPICS.filter((t) => t.ru).map((t) => `<b>${t.name}.</b> ${t.ru}`).join("\n\n")}`;
    if (id === "ask") { await ok(); return say([msg(chat, `Этот текст увидят все в канале:\n\n${text}`, [[{ text: "Отправить в канал", callback_data: "f:go" }]])]); }
    if (id === "go") { await ok("Текст отправлен"); await note("✓ Отправлено"); return say((await svc("channels") as Any[]).filter((c) => c.on_air).map((c) => msg(c.chat, text))); }
  }
  return ok();
}
async function call(p: Any, why: string): Promise<Out[]> {
  await svc("escalate", { id: p.id });
  const t = await svc("targets", { site: p.site }); return t.developer.map((c: number) => msg(c, `🛠 ${why}\n${view(p, true)}`, buttons(p, true), p.id));
}
// Канал включает только разработчик. Бот в чужом канале молчит.
async function onChannel(u: Any) {
  if (u.chat.type !== "channel") { if (u.chat.type === "private") await svc("person", { tg: u.chat.id, blocked: u.new_chat_member.status === "kicked" }); return; }
  if (u.new_chat_member.status !== "administrator") return svc("channel", { chat: u.chat.id, gone: true });
  const me = await svc("person", { tg: u.from.id }), dev = me.staff.some((s: Any) => s.role === "developer");
  await svc("channel", { chat: u.chat.id, title: u.chat.title, open: !!u.chat.username, by: u.from.id, ...(dev ? { on: true } : {}) });
  if (dev) await send([msg(u.from.id, `Канал «${esc(u.chat.title)}» подключён.\nВ канал идут только общие сообщения о сбоях. Данных покупателей там нет.`)]);
}

// ---------- Сообщения с сайтов ----------
async function fromSite(req: Request, p: Any) {
  const s = Object.values(sites).find((x) => x.active && x.id === p.site);
  if (!s || req.headers.get("origin") !== new URL(s.url).origin) return reply({ error: "site" }, 403);
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim(), day = new Date().toISOString().slice(0, 10), visitor = (await mac(env("TELEGRAM_BOT_TOKEN") || KEY, `${day}|${ip}`)).slice(0, 16);
  const free = async (kind: string, one: number, all: number) => (await svc("hit", { bucket: `${kind}:${visitor}`, max: one })) && (await svc("hit", { bucket: `${kind}:${s.id}`, max: all }));
  if (p.action === "complaint") {
    const text = String(p.text ?? "").trim(); if (text.length < 3 || text.length > 2000) return reply({ error: "text" });
    if (!(await free("c", 5, 60))) return reply({ error: "too_many" });
    const r = await complaint({ site: s.id, text, contact: cut(p.contact, 60), visitor, code: p.lang, page: cut(p.page, 200) });
    await send(r.out);
    return reply({ ok: true, ready: r.ready, answer: r.text, id: r.problem?.id, sign: r.problem ? await mac(KEY, `help:${r.problem.id}`) : "" });
  }
  if (p.action === "helped") {
    const id = Number(p.id); if (!id || p.sign !== await mac(KEY, `help:${id}`)) return reply({ error: "bad" }, 403);
    if (p.yes) await svc("solve", { id, by: "buyer" }); else { const x = await svc("problem", { id }); if (x && x.status === "open" && !x.escalated) await send(await call(x, "Готовый ответ не помог покупателю.")); }
    return reply({ ok: true });
  }
  if (p.action === "error") {
    const kind = Object.hasOwn(RULES, p.kind) && (p.kind === "page" || String(p.kind).startsWith("step_")) ? p.kind : "page";
    if (!(await free("e", 20, 300))) return reply({ ok: true });
    const why = noData(cut(p.message, 300)), where = noData(cut(p.where, 200)), key = `${kind}:${(await mac("k", kind === "page" ? `${why}|${where}` : why)).slice(0, 12)}`;
    const text = kind === "page" ? "" : noData(cut(p.reason, 200));
    const r = await raise({ site: s.id, key, kind, text, visitor, details: [why, where, `Страница: ${noData(cut(p.page, 200))}`, noData(cut(p.agent, 120))].filter(Boolean).join("\n") });
    await send(r.out); return reply({ ok: true });
  }
  return reply({ error: "unknown" }, 400);
}

export async function handle(req: Request): Promise<Response> {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST" || Number(req.headers.get("content-length") ?? 0) > 200_000) return reply({ error: "bad" }, 400);
  try {
    const p = await req.json().catch(() => null); if (!p || typeof p !== "object") return reply({ error: "bad" }, 400);
    if (new URL(req.url).searchParams.has("tg")) {
      const token = env("TELEGRAM_BOT_TOKEN"); if (!token || req.headers.get("x-telegram-bot-api-secret-token") !== await mac(token, "webhook")) return reply({ error: "denied" }, 403);
      await begin();
      // Ответ 200 всегда: иначе Telegram повторяет одно сообщение много раз.
      try { if (p.message) await onMessage(p.message); else if (p.callback_query) await onButton(p.callback_query); else if (p.my_chat_member) await onChannel(p.my_chat_member); } catch (e) { console.error("tg", (e as Error).message); }
      return reply({ ok: true });
    }
    if (p.action === "tick") {
      const set = await svc("settings"); if (req.headers.get("x-bot-key") !== set.tick_key) return reply({ error: "denied" }, 403);
      return reply(await tick());
    }
    await begin(); return await fromSite(req, p);
  } catch (e) { console.error((e as Error).message); return reply({ error: "server" }, 500); }
}
if ((import.meta as Any).main) Deno.serve(handle);
