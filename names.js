// Названия из Национального каталога товаров РК. На один код бывает несколько записей разного качества.
const KK = /[әғқңөұүһіӘҒҚҢӨҰҮҺІ]/;
// Старая кодировка каталога: «жїгерісі» становится «жүгерісі».
const OLDK = {'ї': 'ү', 'Ї': 'Ү', 'ќ': 'қ', 'Ќ': 'Қ', 'ѓ': 'ғ', 'Ѓ': 'Ғ', 'ў': 'ұ', 'Ў': 'Ұ', 'ѕ': 'ң', 'Ѕ': 'Ң', 'ґ': 'ө', 'Ґ': 'Ө', 'є': 'ә', 'Є': 'Ә', 'ћ': 'һ', 'Ћ': 'Һ'};
const skName = s => {
  s = String(s || '').replace(/[їЇќЌѓЃўЎѕЅґҐєЄћЋ]/g, c => OLDK[c]).replace(/\s+/g, ' ').trim().replace(/\s*(Казахстан|Қазақстан|Россия|Ресей|Турция|Китай)?\s*\d{1,2}\/\d{1,3}\s*$/i, '').replace(/\s\d{10}(\s+Штука)?$/i, '').trim();
  // Название из одних заглавных букв становится обычным. Марки и модели латиницей сохраняются.
  if (s.length > 8 && s === s.toUpperCase()) s = s.split(' ').map((w, i) => /[A-Z]/.test(w) ? (/\d/.test(w) || w.length < 4 ? w : w[0] + w.slice(1).toLowerCase()) : i ? w.toLowerCase() : w[0] + w.slice(1).toLowerCase()).join(' ');
  return s && s[0].toUpperCase() + s.slice(1);
};
// Казахские слова в каталоге часто написаны русскими буквами: «ШАЙНЕК». Их узнаёт список видов товаров.
const skFold = s => fNorm(s).replace(/ә/g, 'а').replace(/ғ/g, 'г').replace(/қ/g, 'к').replace(/ң/g, 'н').replace(/ө/g, 'о').replace(/[ұү]/g, 'у').replace(/һ/g, 'х').replace(/і/g, 'и');
let KKW = null;
const skIsKk = s => { if (KK.test(s)) return true; if (!KKW) { const W = i => PROD.flatMap(p => skFold(p[i]).split(/[^а-яa-z]+/)).filter(w => w.length > 3), ru = new Set(W(1)); KKW = new Set(W(2).filter(w => !ru.has(w))); } return skFold(s).split(/[^а-яa-z]+/).some(w => KKW.has(w)); };
function skNames(a) {
  const ru = [], kk = [];
  a.forEach(x => [x.ru, x.kk].forEach(s => { const n = skName(s); if (n.length < 4) return; const L = skIsKk(n) ? kk : /[а-яёa-z]/i.test(n) ? ru : null; if (L && !L.some(y => fNorm(y.n) == fNorm(n))) L.push({n, b: (String(s) != String(s).toUpperCase() ? 2 : 0) - (n.length > 80 ? 2 : 0) - (/(^|\s)[а-я]{1,3}\.[а-я]|\d{6,}/i.test(n) ? 1 : 0)}); }));
  const o = L => L.sort((p, q) => q.b - p.b).map(x => x.n);
  return {ru: o(ru), kk: o(kk)};
}
// Пустые строки вида «Срок годности:» в магазин не попадают.
const skFull = s => String(s || '').split('\n').filter(x => x.trim() && !/^[^:]{1,40}:\s*$/.test(x)).join('\n');
// Товар без штрихкода получает свой код магазина: 299, девять цифр времени и контрольная цифра.
const isMan = c => /^299\d{10}$/.test(c || '');
const newMan = () => { const b = '299' + String(Math.floor(Date.now() / 1000) - 1767225600).padStart(9, '0').slice(-9); return b + [...'0123456789'].find(d => ScanCore.valid(b + d)); };
const barL = c => isMan(c) ? ['Код магазина', 'Дүкен коды'] : ['Штрихкод', 'Штрихкод'];
const BARX = /^\s*(Штрих-?код|Код магазина|Дүкен коды)\s*:/i;
const skBar = (s, c, kk) => { const L = String(s || '').split('\n').filter(x => x.trim() && !BARX.test(x)); return L.concat(barL(c)[kk ? 1 : 0] + ': ' + c).join('\n'); };
