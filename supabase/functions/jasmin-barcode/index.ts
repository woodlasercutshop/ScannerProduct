// Поиск названия товара по штрихкоду в Национальном каталоге товаров РК (nct.gov.kz, открытый поиск без ключа).
// Функция только читает. В базу магазина она ничего не пишет. Доступ: продавец и разработчик.
const URL0 = Deno.env.get("SUPABASE_URL")!, KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
const NCT = Deno.env.get("NCT_URL") ?? "https://nct.gov.kz/api/integration/ofd/search_ofd/";
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type", "Access-Control-Allow-Methods": "GET, OPTIONS" };
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, "content-type": "application/json; charset=utf-8" } });

// Защита от массовых запросов: открытый ключ сайта не подходит, с одного адреса не больше 40 запросов в минуту.
const hits = new Map<string, number[]>();
function busy(ip: string) {
  const now = Date.now(), a = (hits.get(ip) ?? []).filter((t) => now - t < 60_000);
  if (hits.size > 2000) hits.clear();
  a.push(now); hits.set(ip, a);
  return a.length > 40;
}
const role = (auth: string) => { try { return JSON.parse(atob(auth.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).role; } catch { return ""; } };

async function staff(auth: string) {
  if (!/^Bearer \S+$/.test(auth) || role(auth) === "anon") return false;
  const r = await fetch(URL0 + "/rest/v1/rpc/is_staff", { method: "POST", headers: { apikey: KEY, Authorization: auth, "content-type": "application/json" }, body: "{}", signal: AbortSignal.timeout(8000) });
  if (r.status === 401) return null; // вход устарел: приложение обновит его и повторит запрос
  return r.ok && (await r.json()) === true;
}
// Неизвестный код каталог отдаёт как 404 или пустой список.
async function find(tin: string) {
  const r = await fetch(NCT + "?tin=" + tin, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(12000) });
  if (r.status === 404) return [];
  if (!r.ok) throw new Error("nct " + r.status);
  const a = await r.json();
  return Array.isArray(a) ? a : [];
}
export async function handler(req: Request) {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "GET") return json({ error: "method" }, 405);
  const code = new URL(req.url).searchParams.get("code") ?? "";
  if (!/^(\d{8}|\d{12,14})$/.test(code)) return json({ error: "bad code" }, 400);
  if (busy((req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "?")) return json({ error: "too many requests" }, 429);
  try {
    const who = await staff(req.headers.get("Authorization") ?? "");
    if (who === null) return json({ error: "expired" }, 401);
    if (!who) return json({ error: "forbidden" }, 403);
    let rows = await find(code);
    if (!rows.length && code.length === 13 && code[0] === "0") rows = await find(code.slice(1));
    const live = rows.filter((x) => x && !x.ntin_isdeactivated), use = live.length ? live : rows;
    const s = (v: unknown) => (typeof v === "string" ? v.slice(0, 300) : null);
    return json({ source: "nct.gov.kz", items: use.slice(0, 12).map((x) => ({ ru: s(x.name_ru), kk: s(x.name_kk), ntin: s(x.ntin_code) })) });
  } catch (e) {
    console.error("jasmin-barcode", e);
    return json({ error: "source unavailable" }, 502);
  }
}
Deno.serve(handler);
