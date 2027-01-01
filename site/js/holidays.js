// Праздники Казахстана: государственные и другие. Один файл для сайта и для сервера.
// Даты айтов и Рамазана на 2027 год: календарь ДУМК. Дальше даты расчётные, владелец меняет их в редакторе.
const sun = (y, m, n) => { const d = new Date(Date.UTC(y, m - 1, 1)), f = 1 + (7 - d.getUTCDay()) % 7; if (n > 0) return f + (n - 1) * 7; const last = new Date(Date.UTC(y, m, 0)); return last.getUTCDate() - last.getUTCDay(); };
const p2 = n => String(n).padStart(2, '0'), iso = (y, m, d) => `${y}-${p2(m)}-${p2(d)}`;
export const addDays = (s, n) => new Date(Date.parse(s + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const ORAZA = { 2027: '03-09', 2028: '02-26', 2029: '02-14', 2030: '02-04' }, KURBAN = { 2027: '05-16', 2028: '05-05', 2029: '04-24', 2030: '04-13' };
const fri = y => { const d = new Date(Date.UTC(y, 11, 0)); return d.getUTCDate() - (d.getUTCDay() + 2) % 7; };
// pal: небо сверху, небо снизу, дальние горы, холмы, земля, тёмный фон, акцент, светлый фон
// day: дата праздника в году; b и a: за сколько дней до и после оформление включено; fx: что летит; st: государственный
export const HOL = {
  newyear: { st: 1, day: y => iso(y, 1, 1), b: 16, a: 5, fx: 'snow fire', pal: ['#0d2159', '#4a74c9', '#6d93dc', '#2c4b96', '#f3f7ff', '#8b1230', '#ffc933', '#e9f0ff'], n: ['Новый год', 'Жаңа жыл'], h: ['С Новым годом!', 'Жаңа жылыңыз құтты болсын!'], sc: 'tree gifts snowman yurt', hang: 'ball' },
  christmas: { day: y => iso(y, 1, 7), b: 1, a: 1, fx: 'snow', pal: ['#1b1f5e', '#6a62c4', '#8d86dd', '#3d3a8f', '#eef1ff', '#2c2f7d', '#ffd24a', '#eeefff'], n: ['Рождество', 'Рождество'], h: ['С Рождеством!', 'Рождество мейрамы құтты болсын!'], sc: 'tree house star gifts', hang: 'ball' },
  oldny: { day: y => iso(y, 1, 14), b: 1, a: 0, fx: 'snow', pal: ['#123f63', '#58a7cf', '#8cc6e2', '#2d6f98', '#f2fbff', '#0e4a63', '#ff7a3d', '#e4f4fb'], n: ['Старый Новый год', 'Ескі Жаңа жыл'], h: ['Со Старым Новым годом!', 'Ескі Жаңа жыл құтты болсын!'], sc: 'snowman tree gifts house', hang: 'ball' },
  valentine: { day: y => iso(y, 2, 14), b: 4, a: 0, fx: 'hearts', pal: ['#b3124f', '#ff8fa8', '#ffb3c1', '#e0517d', '#ffd9e1', '#7c0c3a', '#ffe14d', '#ffe9ee'], n: ['День всех влюблённых', 'Ғашықтар күні'], h: ['С Днём влюблённых!', 'Ғашықтар күні құтты болсын!'], sc: 'hearts house tulips gifts', hang: 'heart' },
  thanks: { day: y => iso(y, 3, 1), b: 0, a: 0, fx: 'petals', pal: ['#0a7f86', '#7fd6c8', '#a5e3d8', '#3aa99b', '#8fce7a', '#075a60', '#ffb52e', '#e3f7f2'], n: ['День благодарности', 'Алғыс айту күні'], h: ['С Днём благодарности!', 'Алғыс айту күні құтты болсын!'], sc: 'yurt tulips bloom house' },
  women: { st: 1, day: y => iso(y, 3, 8), b: 4, a: 0, fx: 'petals', pal: ['#8a1f7c', '#f59ac4', '#f7b9d5', '#c9559c', '#9ed48a', '#6a1560', '#ffd23f', '#fdebf5'], n: ['Международный женский день', 'Халықаралық әйелдер күні'], h: ['С 8 Марта!', '8 Наурыз құтты болсын!'], sc: 'bouquet tulips bloom gifts' },
  oraza: { day: y => ORAZA[y] && `${y}-${ORAZA[y]}`, near: 1, b: 1, a: 2, fx: 'sparks', pal: ['#053f45', '#1f9c8c', '#3fb3a1', '#0f6a67', '#0b4f50', '#06393e', '#ffce4a', '#e2f5f0'], n: ['Ораза айт', 'Ораза айт'], h: ['С праздником Ораза айт!', 'Ораза айт қабыл болсын!'], sc: 'mosque lantern yurt house', moon: 1, hang: 'lantern' },
  amal: { day: y => iso(y, 3, 14), b: 0, a: 0, fx: 'petals', pal: ['#0b6ea8', '#8fd3ee', '#b7e3f2', '#4fa6c9', '#8fce7a', '#0a4f7c', '#ff9f2e', '#e6f5fc'], n: ['Амал, день Көрісу', 'Амал мерекесі, Көрісу күні'], h: ['С праздником Көрісу!', 'Көрісу күні құтты болсын!'], sc: 'yurt dombra tulips bloom' },
  constitution: { st: 1, day: y => iso(y, 3, 15), b: 0, a: 0, fx: 'confetti', pal: ['#006f9a', '#58c6dd', '#8fdbe8', '#1f94b3', '#7cc47c', '#00506f', '#ffd028', '#e2f6fb'], n: ['День Конституции', 'Конституция күні'], h: ['С Днём Конституции!', 'Конституция күні құтты болсын!'], sc: 'book baiterek flags tulips', hang: 'flag' },
  nauryz: { st: 1, day: y => iso(y, 3, 22), b: 6, a: 3, fx: 'petals', pal: ['#0087b8', '#a4e3dc', '#cdeee4', '#58b36a', '#8ed05f', '#b8271f', '#ffcb2f', '#ecf9ea'], n: ['Наурыз мейрамы', 'Наурыз мейрамы'], h: ['С праздником Наурыз!', 'Наурыз мейрамы құтты болсын!'], sc: 'yurt tulips bloom dombra swing', sunny: 1 },
  space: { day: y => iso(y, 4, 12), b: 0, a: 0, fx: 'sparks', pal: ['#0e1140', '#4b3fa8', '#6f5fd0', '#2c2878', '#c78a52', '#17154f', '#ff6b4a', '#eceaff'], n: ['День космонавтики', 'Ғарышкерлер күні'], h: ['С Днём космонавтики!', 'Ғарышкерлер күні құтты болсын!'], sc: 'rocket planet yurt star' },
  unity: { st: 1, day: y => iso(y, 5, 1), b: 2, a: 1, fx: 'confetti', pal: ['#0a76bd', '#a2e0f5', '#c9eef9', '#55b08a', '#7ccc62', '#0a4f86', '#ff5a5a', '#e7f7fd'], n: ['Праздник единства народа Казахстана', 'Қазақстан халқының бірлігі мерекесі'], h: ['С праздником единства!', 'Бірлік мерекесі құтты болсын!'], sc: 'balloons yurt bloom tulips flags', sunny: 1, hang: 'flag' },
  defender: { st: 1, day: y => iso(y, 5, 7), b: 2, a: 0, fx: 'confetti', pal: ['#17563f', '#8fc79a', '#b4dcb4', '#3f8a5d', '#6fae58', '#123f31', '#ffcf3a', '#e9f6ea'], n: ['День защитника Отечества', 'Отан қорғаушылар күні'], h: ['С Днём защитника Отечества!', 'Отан қорғаушылар күні құтты болсын!'], sc: 'shield flags stele tulips', hang: 'flag' },
  victory: { st: 1, day: y => iso(y, 5, 9), b: 1, a: 0, fx: 'fire', pal: ['#5a0f1c', '#e8743b', '#f0a05a', '#9c2a2a', '#5e7d3a', '#430a15', '#ffd04a', '#fdeee6'], n: ['День Победы', 'Жеңіс күні'], h: ['С Днём Победы!', 'Жеңіс күні құтты болсын!'], sc: 'flame stele tulips flags', hang: 'flag' },
  mothers: { day: y => iso(y, 5, sun(y, 5, 2)), b: 0, a: 0, fx: 'petals', pal: ['#a3246b', '#ffb0a0', '#ffc9bb', '#dc6b86', '#9ed48a', '#7a1650', '#ffdb4d', '#ffeeea'], n: ['День матерей', 'Аналар күні'], h: ['С Днём матерей!', 'Аналар күні құтты болсын!'], sc: 'bouquet house hearts tulips', hang: 'heart' },
  kurban: { st: 1, day: y => KURBAN[y] && `${y}-${KURBAN[y]}`, near: 1, b: 1, a: 2, fx: 'sparks', pal: ['#0b4a2f', '#5fb87a', '#86cd97', '#2c8255', '#5d9f43', '#093a26', '#ffd34f', '#e6f6ea'], n: ['Құрбан айт', 'Құрбан айт'], h: ['С праздником Құрбан айт!', 'Құрбан айт қабыл болсын!'], sc: 'mosque yurt lantern bloom', moon: 1, hang: 'lantern' },
  children: { day: y => iso(y, 6, 1), b: 0, a: 1, fx: 'confetti', pal: ['#0086d1', '#9be5f7', '#c5f1fb', '#4fbf8b', '#83d35c', '#6a2bb3', '#ff5c8a', '#e8f8ff'], n: ['День защиты детей', 'Балаларды қорғау күні'], h: ['С Днём защиты детей!', 'Балалар күні құтты болсын!'], sc: 'balloons kite swing bloom gifts', sunny: 1 },
  symbols: { day: y => iso(y, 6, 4), b: 0, a: 0, fx: 'confetti', pal: ['#0091b3', '#7fdcea', '#b0eaf2', '#36a9be', '#84c95f', '#006a86', '#ffd000', '#e3f8fb'], n: ['День государственных символов', 'Мемлекеттік рәміздер күні'], h: ['С Днём государственных символов!', 'Мемлекеттік рәміздер күні құтты болсын!'], sc: 'flags baiterek yurt bloom', sunny: 1, hang: 'flag' },
  fathers: { day: y => iso(y, 6, sun(y, 6, 3)), b: 1, a: 0, fx: 'confetti', pal: ['#0c4f8a', '#8cc8ec', '#b5ddf3', '#3f8fb8', '#74b85a', '#0a3a68', '#ff9a2e', '#e6f2fb'], n: ['День отцов', 'Әкелер күні'], h: ['С Днём отцов!', 'Әкелер күні құтты болсын!'], sc: 'house cup bloom gifts' },
  capital: { st: 1, day: y => iso(y, 7, 6), b: 3, a: 0, fx: 'fire', pal: ['#1a1f6b', '#ff9a76', '#ffb999', '#6d4aa8', '#2f7f8f', '#1d1a5a', '#ffd23f', '#eeecff'], n: ['День столицы', 'Астана күні'], h: ['С Днём столицы!', 'Астана күні құтты болсын!'], sc: 'baiterek city flags balloons', hang: 'flag' },
  dombra: { day: y => iso(y, 7, sun(y, 7, 1)), b: 0, a: 0, fx: 'notes', pal: ['#8a3d10', '#ffc46b', '#ffd894', '#cf7c33', '#a9b24a', '#5f280a', '#00a6a6', '#fff3df'], n: ['Национальный день домбры', 'Ұлттық домбыра күні'], h: ['С Днём домбры!', 'Домбыра күні құтты болсын!'], sc: 'dombra yurt bloom swing', sunny: 1 },
  abai: { day: y => iso(y, 8, 10), b: 0, a: 0, fx: 'petals', pal: ['#5b3a1e', '#f2c078', '#f6d6a0', '#b98646', '#c7b04e', '#402611', '#1f9c8c', '#fbf1de'], n: ['День Абая', 'Абай күні'], h: ['С Днём Абая!', 'Абай күні құтты болсын!'], sc: 'book dombra yurt bloom' },
  sport: { day: y => iso(y, 8, sun(y, 8, 3)), b: 0, a: 0, fx: 'confetti', pal: ['#00695a', '#8fe0b0', '#b8edca', '#37a673', '#6ccb4f', '#004d44', '#ff7b2e', '#e4f8ec'], n: ['День спорта', 'Спорт күні'], h: ['С Днём спорта!', 'Спорт күні құтты болсын!'], sc: 'cup ball flags balloons', sunny: 1 },
  knowledge: { day: y => iso(y, 9, 1), b: 2, a: 1, fx: 'leaves', pal: ['#12508f', '#ffcf80', '#ffdfa6', '#5a93b5', '#c9a13a', '#0d3b6e', '#ff5c39', '#fff4e0'], n: ['День знаний', 'Білім күні'], h: ['С Днём знаний!', 'Білім күні құтты болсын!'], sc: 'book bell autumn balloons' },
  languages: { day: y => iso(y, 9, 5), b: 0, a: 0, fx: 'leaves', pal: ['#175c8c', '#f7c98b', '#fadcae', '#4f97ad', '#b9a848', '#0f4268', '#ff6b4a', '#fcf2e2'], n: ['День языков народа Казахстана', 'Қазақстан халқының тілдері күні'], h: ['С Днём языков!', 'Тілдер күні құтты болсын!'], sc: 'talk book yurt autumn' },
  family: { day: y => iso(y, 9, sun(y, 9, 2)), b: 1, a: 0, fx: 'leaves', pal: ['#a23b2a', '#ffc27a', '#ffd69e', '#d37a3c', '#b6a23a', '#73261b', '#1aa6a0', '#fff0df'], n: ['День семьи', 'Отбасы күні'], h: ['С Днём семьи!', 'Отбасы күні құтты болсын!'], sc: 'house hearts autumn swing', hang: 'heart' },
  labour: { day: y => iso(y, 9, sun(y, 9, -1)), b: 0, a: 0, fx: 'leaves', pal: ['#32506b', '#f6b56a', '#f9cf98', '#6f8b8c', '#b99a3b', '#22384d', '#ff7a2e', '#fbf0e0'], n: ['День труда', 'Еңбек күні'], h: ['С Днём труда!', 'Еңбек күні құтты болсын!'], sc: 'city cup autumn house' },
  elders: { day: y => iso(y, 10, 1), b: 0, a: 0, fx: 'leaves', pal: ['#7a2f4a', '#f9b98c', '#fbd0ae', '#b96a5e', '#b89c40', '#561f33', '#ffce3d', '#fdefe6'], n: ['День пожилых людей', 'Қарттар күні'], h: ['С Днём пожилых людей!', 'Қарттар күні құтты болсын!'], sc: 'house bouquet autumn yurt' },
  teachers: { day: y => iso(y, 10, 5), b: 1, a: 0, fx: 'leaves', pal: ['#1c5b4a', '#f3c56f', '#f7d898', '#6a9a5a', '#c08a35', '#134236', '#ff5f4a', '#f9f3de'], n: ['День учителя', 'Мұғалімдер күні'], h: ['С Днём учителя!', 'Мұғалімдер күні құтты болсын!'], sc: 'book bouquet bell autumn' },
  republic: { st: 1, day: y => iso(y, 10, 25), b: 4, a: 0, fx: 'confetti fire', pal: ['#00718f', '#ffcf6b', '#ffe0a0', '#2a9bb0', '#c99a35', '#00526b', '#ffcc00', '#e5f7fa'], n: ['День Республики', 'Республика күні'], h: ['С Днём Республики!', 'Республика күні құтты болсын!'], sc: 'baiterek yurt flags autumn', hang: 'flag' },
  tenge: { day: y => iso(y, 11, 15), b: 0, a: 0, fx: 'coins', pal: ['#0f5f5a', '#a6d9a0', '#c5e7c0', '#4c9f7c', '#a89a45', '#0b4441', '#ffc527', '#eaf6e6'], n: ['День национальной валюты, тенге', 'Ұлттық валюта, теңге күні'], h: ['С Днём тенге!', 'Теңге күні құтты болсын!'], sc: 'coin city autumn house' },
  blackfriday: { day: y => iso(y, 11, fri(y)), b: 3, a: 1, fx: 'confetti', pal: ['#17131f', '#7a2be2', '#9a5cf0', '#3a2160', '#221a2e', '#0f0c15', '#ff3d7f', '#f3ecff'], n: ['Чёрная пятница', 'Қара жұма'], h: ['Чёрная пятница началась!', 'Қара жұма басталды!'], sc: 'bag gifts city balloons', hang: 'tag' },
  independence: { st: 1, day: y => iso(y, 12, 16), b: 4, a: 0, fx: 'snow fire', pal: ['#003f73', '#4fb6d8', '#86cfe5', '#1c7ba6', '#f1faff', '#002f57', '#ffd028', '#e3f3fb'], n: ['День Независимости', 'Тәуелсіздік күні'], h: ['С Днём Независимости!', 'Тәуелсіздік күні құтты болсын!'], sc: 'stele baiterek flags yurt', hang: 'flag' }
};
export const SEASON = {
  winter: { fx: 'snow', pal: ['#1f5fa6', '#a5d3ee', '#c6e2f3', '#6ba3cf', '#f6fbff', '#143f70', '#ff8b2e', '#e6f2fb'], n: ['Зима', 'Қыс'], sc: 'house snowman yurt city' },
  spring: { fx: 'petals', pal: ['#0089b5', '#b2e8e2', '#d2f2ea', '#5cb879', '#90d463', '#0a6b70', '#ff5f8f', '#eaf8ee'], n: ['Весна', 'Көктем'], sc: 'bloom tulips yurt house', sunny: 1 },
  summer: { fx: '', pal: ['#0078c4', '#8fe0f5', '#bdeefa', '#3fae7a', '#74cc4f', '#00538a', '#ff7a2b', '#e5f6fd'], n: ['Лето', 'Жаз'], sc: 'yurt bloom kite swing', sunny: 1 },
  autumn: { fx: 'leaves', pal: ['#8a3a1f', '#ffc46e', '#ffd996', '#c77a35', '#b99a34', '#5e2412', '#0fa3a3', '#fff2dd'], n: ['Осень', 'Күз'], sc: 'autumn yurt house city' }
};
export const season = d => ['winter', 'winter', 'spring', 'spring', 'spring', 'summer', 'summer', 'summer', 'autumn', 'autumn', 'autumn', 'winter'][+d.slice(5, 7) - 1];
/** Сегодня в Казахстане. */
export const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Almaty', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const MD = /^\d\d-\d\d$/;
/** Все праздники рядом с датой: ключ, дата, начало и конец оформления. hol: настройки владельца. */
export function spans(d, hol = {}) {
  const y = +d.slice(0, 4), out = [], off = new Set(hol.off || []), fix = hol.day || {};
  for (const yy of [y - 1, y, y + 1]) {
    for (const [k, h] of Object.entries(HOL)) {
      if (off.has(k)) continue; const f = fix[k], on = f && (f.length === 10 ? (f.startsWith(yy) ? f : h.day(yy)) : MD.test(f) ? `${yy}-${f}` : '') || h.day(yy);
      if (on) out.push({ k, on, from: addDays(on, -h.b), to: addDays(on, h.a), st: h.st || 0 });
    }
    for (const o of hol.own || []) { if (!o.on || !o.from) continue; const fy = +o.from.slice(0, 4); if (o.year) { const s = yy - fy, sh = x => `${+x.slice(0, 4) + s}${x.slice(4)}`; out.push({ k: 'own:' + o.id, on: sh(o.from), from: sh(o.from), to: sh(o.to || o.from), st: 2 }); } else if (fy === yy) out.push({ k: 'own:' + o.id, on: o.from, from: o.from, to: o.to || o.from, st: 2 }); }
  }
  return out;
}
/** Какое оформление действует: праздник или время года. Свой праздник важнее всех, точный день важнее периода. */
export function current(hol = {}, d = today()) {
  const m = hol.m || 'auto'; if (m === 'off') return season(d); if (m !== 'auto' && (HOL[m] || SEASON[m] || (hol.own || []).some(o => 'own:' + o.id === m))) return m;
  const l = spans(d, hol).filter(x => x.from <= d && x.to >= d), w = x => (x.st === 2 ? 100 : 0) + (x.on === d ? 10 : 0) + (x.st === 1 ? 5 : 0) - Math.abs(Date.parse(x.on) - Date.parse(d)) / 864e5 / 20;
  return l.length ? l.sort((a, b) => w(b) - w(a))[0].k : season(d);
}
/** Ближайшие праздники: для афиши и для бота. */
export const coming = (hol, n = 4, d = today()) => spans(d, hol).filter(x => x.on >= d).sort((a, b) => a.on < b.on ? -1 : a.on > b.on ? 1 : b.st - a.st).slice(0, n);
export function theme(k, hol = {}) {
  if (k.startsWith('own:')) { const o = (hol.own || []).find(x => 'own:' + x.id === k); if (!o) return theme(season(today())); const b = HOL[o.look] || SEASON[o.look] || SEASON[season(today())], pal = [...b.pal]; if (o.c1) { pal[0] = o.c1; pal[5] = o.c1; } if (o.c2) pal[1] = o.c2; if (o.c3) pal[6] = o.c3; return { ...b, pal, fx: o.fx ?? b.fx, n: o.n, h: o.h, p: o.p, own: 1 }; }
  return HOL[k] || SEASON[k] || SEASON.winter;
}
