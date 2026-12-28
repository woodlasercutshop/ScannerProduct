// Поиск с Claude. Работает только на личной странице claude.ai и расходует лимит владельца.
const AI = (() => {
  let s = null, lim = null, ctl = null;
  const parse = x => { const a = x.indexOf('{'), b = x.lastIndexOf('}'); if (a < 0 || b <= a) throw {code: 'invalid_json'}; return JSON.parse(x.slice(a, b + 1)); };
  const PACK = `На снимках упаковка или сам товар. Прочитай только то, что видно. На снимке может быть только сторона со штрихкодом: тогда возьми название из текста рядом. Ничего не додумывай.
Ответь одним объектом JSON без другого текста:
{"name":"вид товара, марка, вариант, вес или размер по-русски","brand":"","qty":"","code":"цифры под штрихкодом, если видны","facts":[{"k":"Состав","v":"…"}],"unclear":"что не удалось прочитать"}
В facts добавь видимые характеристики: состав, вес, объём, размер, материал, мощность, страна, производитель, условия хранения, срок годности. Пустое поле оставь пустой строкой.`;
  const CARD = (code, pack, name) => `Ты составляешь карточку товара для интернет-магазина в Казахстане. Магазин продаёт товары для дома и продукты.
Штрихкод: ${isMan(code) ? 'нет' : code}
${pack ? 'Данные с упаковки (продавец снял её сам, им верь больше всего): ' + JSON.stringify(pack) : 'Снимка упаковки нет.'}${name ? '\nНазвание от продавца: ' + JSON.stringify(name) : ''}
Найди товар в интернете. Сделай несколько поисков: 1) название, марка, вариант и вес с упаковки; 2) то же по-английски или латиницей; 3) цифры штрихкода. Ищи страницы производителя и магазинов.
Правила:
1. Не выдумывай. Факт без источника не пиши. Не указывай цену.
2. Если товар не найден или страницы описывают разные товары, верни "found": false и объясни причину в "note". Если название общее и под него подходит много товаров, это тоже "found": false: напиши в "note", какой надписи не хватает.
3. Характеристики бери у того же товара: та же марка, модель и вес.
4. Описание напиши своими словами: 2–3 коротких предложения. Чужой текст не копируй. Не обещай пользу для здоровья. Описание нужно всегда, когда есть данные с упаковки, даже при "found": false: тогда опиши товар только по этим данным.
5. Казахский текст пиши грамотно, казахскими буквами.
Категория — одно значение или пустая строка, если ни одна не подходит. Газовые баллоны для плиток и горелок — tools. Значения: ${ALLC.map(c => c.id + ' (' + c.n.split('|')[0] + ')').join(', ')}.
Ответь одним объектом JSON без другого текста:
{"found":true,"sure":"high|medium|low","name_ru":"","name_kk":"","desc_ru":"","desc_kk":"","cat":"","maker":"адрес страницы производителя с этим товаром или пустая строка","specs":[{"k_ru":"Вес","v_ru":"270 г","k_kk":"Салмағы","v_kk":"270 г","src":"pack|web","url":"адрес страницы, если src = web"}],"note":""}`;
  const run = (p, o) => s([{role: 'user', content: p}], {...o, signal: ctl.signal});
  return {
    async init() { try { s = window.claude ? await window.claude.use('sample') : null; if (s) lim = await s.limits().catch(() => null); } catch (e) { s = null; } return !!s; },
    get ready() { return !!s; }, get images() { return !!(lim && lim.images); }, get web() { return !!(lim && lim.webSearch); },
    stop() { ctl && ctl.abort(); },
    async card(code, shots, name, say) {
      ctl = new AbortController(); let pack = null;
      if (shots.length && this.images) { say('pack'); pack = parse((await run(PACK, {images: shots.slice(0, lim.images.maxCount || 3)})).text); }
      if (!this.web && !pack) throw {code: 'no_web'};
      // Без названия поиск только тратит лимит: страницы по одним цифрам почти не находятся.
      if (pack && !String(pack.name || '').trim() && !name) return {j: {found: false}, pack: {...pack, name: ''}, sources: []};
      say('web'); const r = await run(CARD(code, pack, name), this.web ? {webSearch: true} : {}), j = parse(r.text);
      return {j, pack, sources: (r.sources || []).filter(x => /^https:\/\//.test(x.url)).slice(0, 8)};
    }
  };
})();
