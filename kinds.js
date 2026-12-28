// Раздел магазина по названию товара. Если уверенности нет, раздел остаётся пустым и его выбирает продавец.
// kinds.json: веса слов. Они посчитаны по 1 млн названий открытого справочника UHTT.
const Kinds = (() => {
  let M = null, P = null;
  const load = () => P || (P = fetch('kinds.json?v=10').then(r => { if (!r.ok) throw 0; return r.json(); }).then(j => { const b = atob(j.b), W = new Map(); j.w.split(' ').forEach((w, i) => W.set(w, i)); M = {c: j.c, W, b}; }).catch(e => { P = null; console.warn('kinds', e); }));
  // Правила важнее весов. Газовый баллон для плитки идёт в «Ремонт и инструменты»: так решил владелец магазина.
  const RULE = [[/баллон\S*(\s\S+){0,3}\s*газ|газ\S*(\s\S+){0,3}\s*баллон|газ\S*(\s\S+){0,3}\s*портатив|газ\S* универсальн/, 'tools'], [/газ\S* для зажигал/, 'home'], [/зажигалк|спички|(^|\s)розжиг/, 'home'], [/(^|\s)фен(\s|$)|щипцы для волос|плойка/, 'tech'], [/чайник.*(scarlett|bosch|tefal|philips|braun|polaris|redmond|vitek|maxwell|электр|\d\s*к?вт)|электр\S* шәйнек/, 'tech'], [/(^|\s)замок\s+(навес|врез|дверн|велосип)/, 'tools'], [/(^|\s)(мангал|грунт)(\s|$)/, 'garden'], [/стеклоочист/, 'auto'], [/(^|\s)корм\s+(сух|влаж|для)/, 'pets']];
  const toks = s => [...new Set((String(s).toLowerCase().replace(/ё/g, 'е').match(/[a-zа-яәғқңөұүһі]{2,}/g) || []).map(w => w.slice(0, 6)))];
  const rule = name => { const s = String(name || '').toLowerCase().replace(/ё/g, 'е'), r = RULE.find(x => x[0].test(s)); return r ? r[1] : ''; };
  async function base(name, hint = '') {
    if (!String(name || '').trim()) return ''; const r = rule(name); if (r) return r;
    await load(); const k = fKind(name), full = k && [k[1], k[2]].some(x => fToks(x).every(w => fHit(w, name))) ? k[3] : ''; if (!M) return full;
    const n = M.c.length, z = new Array(n).fill(0); let seen = 0;
    toks(name + ' ' + hint.replace(/\(folder\)|неклассифицированные|default/gi, ' ')).forEach(w => { const i = M.W.get(w); if (i === undefined) return; seen++; for (let j = 0; j < n; j++) z[j] += (M.b.charCodeAt(i * n + j) << 24 >> 24) / 12; });
    if (!seen) return full; const m = Math.max(...z), e = z.map(v => Math.exp(v - m)), p = 1 / e.reduce((a, b) => a + b, 0), id = M.c[z.indexOf(m)];
    return p >= .8 || (p >= .5 && full == id) ? id : '';
  }
  // Разделы Rise и WoodLasercut: слова раздела ищутся в названии.
  const SYN = {beds: /кроват/, sofas: /диван|софа/, tables: /(^|\s)стол(а|ы|ик\S*)?(\s|$)/, wardrobes: /шкаф|гардероб/, 'mirror-cabinets': /зеркал/, nightstands: /тумб|комод/, shelving: /стеллаж|полк/, 'shoe-storage': /обувниц|для обуви/, 'tv-stands': /(тумб|подставк)\S*.*(тв|телевизор|tv)/, kitchens: /кухонн\S* гарнитур|(^|\s)кухня/, office: /офисн/, clocks: /(^|\s)часы/, caskets: /шкатулк/, candy: /конфетниц/, banks: /копилк/, trays: /поднос/, napkins: /салфетниц/, stands: /подставк/, clutch: /клатч/, easter: /пасх/};
  function store(name, cats) {
    const s = ' ' + fNorm(name) + ' ', L = cats.map(c => ({id: c.id, v: SYN[c.id] && SYN[c.id].test(s) ? (c.id == 'tv-stands' || c.id == 'mirror-cabinets' ? 3 : 2) : c.n.split('|').some(n => { const T = fToks(n); return T.length && T.every(w => fHit(w, name)); }) ? 1 : 0})).filter(x => x.v).sort((a, b) => b.v - a.v);
    return L.length && (L.length < 2 || L[0].v > L[1].v) ? L[0].id : '';
  }
  return {base, rule, store, load};
})();
