// Связь с сервером владельца. Сервер выключен: сайт показывает сохранённый вид.
export class Off extends Error {}
const say = { pass: ['Пароль неверный.', 'Құпиясөз қате.'], wait: ['Слишком много попыток. Повторите через 15 минут.', 'Әрекет тым көп. 15 минуттан кейін қайталаңыз.'], nopass: ['Пароль владельца ещё не задан на сервере.', 'Иесінің құпиясөзі серверде әлі қойылмаған.'], auth: ['Войдите ещё раз.', 'Қайта кіріңіз.'], old: ['Сайт изменён на другом устройстве.', 'Сайт басқа құрылғыда өзгертілді.'], big: ['Файл слишком большой.', 'Файл тым үлкен.'], bad: ['Сервер не принял данные.', 'Сервер деректерді қабылдамады.'], many: ['Слишком много сообщений. Подождите минуту.', 'Хабарлама тым көп. Бір минут күтіңіз.'] };
export const why = (e, l) => e instanceof Off ? (l === 'kk' ? 'Сервермен байланыс жоқ.' : 'Нет связи с сервером.') : (say[e.message] || ['Ошибка. Повторите ещё раз.', 'Қате. Қайталап көріңіз.'])[l === 'kk' ? 1 : 0];
export async function api(path, body, o = {}) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), o.ms || 20000); let r;
  try { r = await fetch('api/' + path, { method: o.raw ? 'POST' : body === undefined ? 'GET' : 'POST', headers: { 'X-Vitrina': '1', ...(o.raw ? { 'Content-Type': o.raw.type } : body === undefined ? {} : { 'Content-Type': 'application/json' }), ...o.head }, body: o.raw || (body === undefined ? undefined : JSON.stringify(body)), signal: c.signal, cache: 'no-store', credentials: 'same-origin' }); }
  catch { throw new Off('off'); } finally { clearTimeout(t); }
  let j; try { j = await r.json(); } catch { throw new Off('off'); }
  if (!r.ok) { const e = new Error(j.error || 'bad'); e.status = r.status; e.data = j; throw e; }
  return j;
}
