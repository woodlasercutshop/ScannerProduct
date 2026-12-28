// Словарь, список видов товаров и перевод. Код взят из магазина «Жасмин». Хранилище своё: ключи начинаются с jscan_.
const $ = s => document.querySelector(s);
const E = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
function ld(k, d) { try { const v = localStorage.getItem('jscan_' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
function sv(k, v) { try { localStorage.setItem('jscan_' + k, JSON.stringify(v)); return true; } catch (e) { return false; } }
let lang = ld('lang', 'ru');
const t = s => { const a = String(s ?? '').split('|'); return a.length > 1 && lang == 'kk' ? a[1] : a[0]; };
const ALLC = [['food','Продукты питания|Азық-түлік'],['clean','Бытовая химия|Тұрмыстық химия'],['home','Товары для дома|Үй тауарлары'],['furn','Мебель|Жиһаз'],['tech','Бытовая техника|Тұрмыстық техника'],['pc','Компьютеры и телефоны|Компьютерлер мен телефондар'],['dish','Посуда|Ыдыс-аяқ'],['tools','Ремонт и инструменты|Жөндеу, құралдар'],['garden','Сад и дача|Бақ және саяжай'],['kids','Детям|Балаларға'],['beauty','Красота и здоровье|Сұлулық, денсаулық'],['wear','Одежда и обувь|Киім, аяқ киім'],['pets','Для животных|Жануарларға'],['stat','Канцтовары|Кеңсе тауарлары'],['auto','Автотовары|Автотауарлар'],['pharm','Аптечка|Дәрі қобдишасы'],['gift','К празднику|Мерекеге']].map(([id, n]) => ({id, n}));
const EM={food:'🍎',clean:'🧴',home:'🛋️',furn:'🪑',tech:'📺',pc:'💻',dish:'🍳',tools:'🔧',garden:'🌿',kids:'🧸',beauty:'💄',pets:'🐾',stat:'✏️',auto:'🚗',pharm:'💊',wear:'👕',gift:'🎁'};
const PROD=`rice bag|Рис|Күріш|food|Вес;Сорт;Срок годности
sunflower oil bottle|Масло подсолнечное|Күнбағыс майы|food|Объём;Тип масла;Срок годности
tea box|Чай|Шай|food|Вид чая;Количество пакетиков;Вес
coffee jar|Кофе|Кофе|food|Вид;Вес;Обжарка
sugar bag|Сахар|Қант|food|Вес;Тип;Срок годности
flour bag|Мука|Ұн|food|Вес;Сорт;Срок годности
pasta package|Макароны|Макарондар|food|Вес;Тип;Состав
canned food|Консервы|Консервілер|food|Вес;Состав;Срок годности
mayonnaise pack|Майонез|Майонез|food|Вес;Жирность;Срок годности
ketchup bottle|Кетчуп|Кетчуп|food|Вес;Вкус;Срок годности
milk carton|Молоко|Сүт|food|Объём;Жирность;Срок годности
juice bottle|Сок|Шырын|food|Объём;Вкус;Срок годности
bottled water|Вода питьевая|Ауыз су|food|Объём;Газация
chocolate bar|Шоколад|Шоколад|food|Вес;Вид;Срок годности
cookies pack|Печенье|Печенье|food|Вес;Вкус;Срок годности
bread loaf|Хлеб|Нан|food|Вес;Вид
eggs carton|Яйца|Жұмыртқа|food|Количество;Категория
snack bag|Снеки|Снектер|food|Вес;Вкус;Срок годности
cereal box|Крупа, хлопья|Жарма|food|Вес;Вид;Срок годности
honey jar|Мёд|Бал|food|Вес;Вид
laundry detergent|Стиральный порошок|Кір жуғыш ұнтақ|clean|Вес;Тип стирки
dish soap bottle|Средство для посуды|Ыдыс жуғыш зат|clean|Объём;Аромат
cleaning spray|Чистящее средство|Тазалағыш зат|clean|Объём;Назначение
toilet paper|Туалетная бумага|Дәретхана қағазы|clean|Количество рулонов;Слойность
sponges|Губки|Губкалар|clean|Количество;Материал
trash bags|Пакеты для мусора|Қоқыс пакеттері|clean|Объём;Количество
bed linen set|Постельное бельё|Төсек жапқыш|home|Размер;Состав
towel|Полотенце|Орамал|home|Размер;Состав
pillow|Подушка|Жастық|home|Размер;Наполнитель
blanket|Одеяло, плед|Жамылғы|home|Размер;Наполнитель
curtains|Шторы|Перделер|home|Размер;Ткань
carpet rug|Ковёр|Кілем|home|Размер;Материал
table lamp|Лампа|Шам|home|Мощность;Тип цоколя
storage box|Контейнер для хранения|Сақтау қорабы|home|Объём;Размер
photo frame|Фоторамка|Фотожақтау|home|Размер
flower vase|Ваза|Ваза|home|Высота
wall clock|Часы настенные|Қабырға сағаты|home|Диаметр;Механизм
chair|Стул|Орындық|furn|Высота;Нагрузка
table|Стол|Үстел|furn|Размер
sofa|Диван|Диван|furn|Размер;Обивка
wardrobe|Шкаф|Шкаф|furn|Размер
shelf|Полка|Сөре|furn|Размер
vacuum cleaner|Пылесос|Шаңсорғыш|tech|Мощность;Тип;Объём пылесборника
electric kettle|Электрочайник|Электр шәйнек|tech|Объём;Мощность
microwave oven|Микроволновая печь|Микротолқынды пеш|tech|Объём;Мощность
blender|Блендер|Блендер|tech|Мощность;Объём чаши
clothes iron|Утюг|Үтік|tech|Мощность;Подошва
space heater|Обогреватель|Жылытқыш|tech|Мощность;Режимы
television|Телевизор|Теледидар|tech|Диагональ;Разрешение
washing machine|Стиральная машина|Кір жуғыш машина|tech|Загрузка;Класс
refrigerator|Холодильник|Тоңазытқыш|tech|Объём;Класс
air fryer|Аэрогриль|Аэрогриль|tech|Объём;Мощность
rice cooker|Мультиварка|Мультипісіргіш|tech|Объём;Мощность
laptop computer|Ноутбук|Ноутбук|pc|Диагональ экрана;Процессор;Оперативная память;Накопитель;Видеокарта;Операционная система
desktop computer|Компьютер (системный блок)|Компьютер (жүйелік блок)|pc|Процессор;Оперативная память;Накопитель;Видеокарта;Тип корпуса
all-in-one computer|Моноблок|Моноблок|pc|Диагональ экрана;Процессор;Оперативная память;Накопитель
tablet computer|Планшет|Планшет|pc|Диагональ экрана;Память;Оперативная память;Операционная система;Связь (Wi-Fi / LTE)
smartphone|Смартфон|Смартфон|pc|Диагональ экрана;Память;Оперативная память;Основная камера;Аккумулятор;Операционная система
mobile phone with buttons|Кнопочный телефон|Батырмалы телефон|pc|Стандарт связи;Аккумулятор;Количество SIM
smartwatch|Смарт-часы|Смарт-сағат|pc|Диагональ экрана;Совместимость;Аккумулятор
laser printer|Принтер|Принтер|pc|Тип печати;Формат;Скорость печати;Интерфейсы
multifunction printer scanner copier|МФУ|КФҚ (көпфункциялы құрылғы)|pc|Функции;Тип печати;Формат;Интерфейсы
document scanner|Сканер|Сканер|pc|Разрешение;Формат;Интерфейс
printer ink cartridge|Картридж|Картридж|pc|Цвет;Совместимость;Ресурс печати
computer monitor|Монитор|Монитор|pc|Диагональ;Разрешение;Тип матрицы;Частота обновления
computer keyboard|Клавиатура|Пернетақта|pc|Тип подключения;Тип клавиш;Раскладка
computer mouse|Мышь компьютерная|Компьютер тінтуірі|pc|Тип подключения;Разрешение (dpi);Количество кнопок
headphones|Наушники|Құлаққап|pc|Тип;Подключение;Микрофон
webcam|Веб-камера|Веб-камера|pc|Разрешение;Подключение
wifi router|Wi-Fi роутер|Wi-Fi роутер|pc|Стандарт Wi-Fi;Скорость;Количество портов
usb flash drive|USB-флешка|USB-флешка|pc|Объём;Интерфейс
external hard drive|Внешний жёсткий диск|Сыртқы қатты диск|pc|Объём;Интерфейс;Размер
solid state drive ssd|SSD-накопитель|SSD-жинақтағыш|pc|Объём;Интерфейс;Форм-фактор
ram memory module|Оперативная память|Жедел жад|pc|Объём;Тип памяти;Частота
graphics card gpu|Видеокарта|Бейнекарта|pc|Графический чип;Объём видеопамяти;Интерфейс
motherboard|Материнская плата|Аналық плата|pc|Сокет;Чипсет;Форм-фактор;Тип памяти
cpu processor chip|Процессор|Процессор|pc|Сокет;Количество ядер;Тактовая частота
computer power supply unit|Блок питания|Қуат блогы|pc|Мощность;Сертификат 80 Plus;Форм-фактор
computer case|Корпус для ПК|ДК корпусы|pc|Форм-фактор;Материал;Количество вентиляторов
cpu cooler fan|Кулер для процессора|Процессор кулері|pc|Тип;Сокеты;Уровень шума
uninterruptible power supply ups|ИБП (источник бесперебойного питания)|ҮҚК (үздіксіз қуат көзі)|pc|Мощность;Время работы;Количество розеток
projector|Проектор|Проектор|pc|Яркость;Разрешение;Интерфейсы
power bank|Внешний аккумулятор (powerbank)|Сыртқы аккумулятор (powerbank)|pc|Ёмкость;Количество портов;Мощность зарядки
phone charger and cable|Зарядное устройство и кабель|Зарядтағыш және кабель|pc|Тип разъёма;Длина кабеля;Мощность
laptop bag|Сумка для ноутбука|Ноутбук сөмкесі|pc|Диагональ;Материал
frying pan|Сковорода|Табаға|dish|Диаметр;Покрытие
cookware pot set|Набор кастрюль|Кәстрөл жиынтығы|dish|Предметов;Объём
dinner plates set|Набор тарелок|Тәрелке жиынтығы|dish|Предметов
coffee mug|Кружка|Кесе|dish|Объём
cutlery set|Столовые приборы|Ас құралдары|dish|Предметов
kitchen knife set|Набор ножей|Пышақтар жиынтығы|dish|Предметов;Материал лезвия
drinking glasses|Стаканы|Стакандар|dish|Количество;Объём
lunch box|Ланч-бокс|Ланч-бокс|dish|Объём
thermos flask|Термос|Термос|dish|Объём
cutting board|Разделочная доска|Тақтай|dish|Размер
hammer|Молоток|Балға|tools|Вес
screwdriver set|Набор отвёрток|Бұрағыштар жиынтығы|tools|Предметов;Тип
electric drill|Дрель|Бұрғы|tools|Мощность;Тип патрона
paint can|Краска|Бояу|tools|Объём;Тип
tape measure|Рулетка|Рулетка|tools|Длина
toolbox|Ящик для инструментов|Құрал жәшігі|tools|Размер
flower pot|Горшок для цветов|Гүл құмырасы|garden|Диаметр
garden hose|Шланг|Шланг|garden|Длина;Диаметр
garden tools|Садовый инвентарь|Бақ құралдары|garden|Предметов
plant seeds|Семена|Тұқым|garden|Вид;Вес
teddy bear|Плюшевый мишка|Ойыншық аю|kids|Высота
toy car|Игрушечная машинка|Ойыншық көлік|kids|Размер
building blocks|Конструктор|Конструктор|kids|Деталей;Возраст
doll|Кукла|Қуыршақ|kids|Высота;Возраст
baby bottle|Детская бутылочка|Бөбек бөтелкесі|kids|Объём
diapers|Подгузники|Жөргектер|kids|Размер;Количество
cosmetic set|Набор косметики|Косметика жиынтығы|beauty|Предметов;Назначение
perfume bottle|Парфюм|Әтір|beauty|Объём;Тип
shampoo bottle|Шампунь|Шампунь|beauty|Объём;Тип волос
face cream jar|Крем|Крем|beauty|Объём;Назначение
lipstick|Помада|Далаптар|beauty|Оттенок
toothpaste|Зубная паста|Тіс пастасы|beauty|Объём
soap bar|Мыло|Сабын|beauty|Вес
hair dryer|Фен|Шаш кептіргіш|beauty|Мощность;Режимы
pet food bag|Корм для животных|Жануарларға жем|pets|Вес;Для кого;Вкус
pet toy|Игрушка для питомца|Үй жануарының ойыншығы|pets|Размер
cat litter|Наполнитель для туалета|Толтырғыш|pets|Объём;Тип
notebook|Тетрадь, блокнот|Дәптер|stat|Листов;Формат
pens|Ручки|Қаламсаптар|stat|Количество;Цвет чернил
backpack|Рюкзак|Рюкзак|stat|Объём
car air freshener|Автоароматизатор|Автокөлік хош иістендіргіші|auto|Аромат
car care product|Автохимия|Автохимия|auto|Объём;Назначение
medicine box|Лекарство|Дәрі|pharm|Дозировка;Количество;Срок годности
bandages|Бинты, пластыри|Таңғыштар|pharm|Количество;Размер
thermometer|Термометр|Термометр|pharm|Тип
t-shirt|Футболка|Футболка|wear|Размер;Состав
winter jacket|Куртка|Күртеше|wear|Размер;Состав;Сезон
shoes|Обувь|Аяқ киім|wear|Размер;Материал;Сезон
socks|Носки|Шұлық|wear|Размер;Состав
winter hat|Шапка|Бөрік|wear|Размер;Состав
gift box|Подарочный набор|Сыйлық жиынтығы|gift|Состав;Размер
christmas ornament|Новогодняя игрушка|Жаңа жылдық ойыншық|gift|Размер;Материал
christmas tree|Новогодняя ёлка|Жаңа жылдық шырша|gift|Высота;Тип
balloons|Воздушные шары|Әуе шарлары|gift|Количество;Размер
candles|Свечи|Шамдар|gift|Количество;Аромат
souvenir figurine|Сувенир|Кәдесый|gift|Размер;Материал`.split('\n').map(l=>l.split('|'));
/* ===== Перевод ru <-> kk: сначала словарь, затем бесплатный сервис MyMemory ===== */
const DIC = `Штрихкод|Штрихкод;Код магазина|Дүкен коды;Вес|Салмағы;Объём|Көлемі;Вес/объём|Салмағы/көлемі;Размер|Өлшемі;Размеры|Өлшемдері;Материал|Материалы;Цвет|Түсі;Состав|Құрамы;Срок годности|Жарамдылық мерзімі;Срок хранения|Сақтау мерзімі;Количество|Саны;Предметов|Зат саны;Мощность|Қуаты;Высота|Биіктігі;Длина|Ұзындығы;Ширина|Ені;Глубина|Тереңдігі;Диаметр|Диаметрі;Бренд|Бренд;Страна|Елі;Страна продажи|Сатылатын елі;Производитель|Өндіруші;Гарантия|Кепілдік;Модель|Моделі;Тип|Түрі;Вид|Түрі;Вид чая|Шай түрі;Сорт|Сорты;Вкус|Дәмі;Жирность|Майлылығы;Аромат|Хош иісі;Назначение|Мақсаты;Наполнитель|Толтырғышы;Ткань|Матасы;Покрытие|Жабыны;Возраст|Жасы;Деталей|Бөлшек саны;Упаковка|Қаптамасы;Сезон|Маусымы;Дозировка|Дозасы;Нагрузка|Жүктемесі;Обивка|Қаптамасы;Режимы|Режимдері;Энергетическая ценность|Энергетикалық құндылығы;Белки / жиры / углеводы|Ақуыз / май / көмірсу;Диагональ|Диагоналі;Диагональ экрана|Экран диагоналі;Разрешение|Ажыратымдылығы;Процессор|Процессоры;Оперативная память|Жедел жады;Память|Жады;Накопитель|Жинақтағышы;Видеокарта|Бейнекартасы;Операционная система|Операциялық жүйесі;Аккумулятор|Аккумуляторы;Основная камера|Негізгі камерасы;Интерфейс|Интерфейсі;Интерфейсы|Интерфейстері;Подключение|Қосылуы;Совместимость|Үйлесімділігі;Формат|Форматы;Количество пакетиков|Пакеттер саны;Количество рулонов|Орам саны;Слойность|Қабат саны;Объём пылесборника|Шаң жинағыш көлемі;Объём чаши|Тостаған көлемі;Загрузка|Жүктемесі;Класс|Класы;Подошва|Табаны;Оттенок|Реңкі;Длина кабеля|Кабель ұзындығы;Тип разъёма|Ажыратқыш түрі;Тип печати|Басып шығару түрі;Тип матрицы|Матрица түрі;Частота обновления|Жаңарту жиілігі;Микрофон|Микрофоны;красный|қызыл;оранжевый|қызғылт сары;жёлтый|сары;зелёный|жасыл;синий|көк;голубой|көгілдір;фиолетовый|күлгін;розовый|қызғылт;белый|ақ;чёрный|қара;серый|сұр;коричневый|қоңыр;бежевый|ақшыл сары;золотой|алтын түсті;серебристый|күміс түсті;прозрачный|мөлдір;металл|металл;пластик|пластик;стекло|шыны;керамика|керамика;дерево|ағаш;ткань|мата;бумага, картон|қағаз, картон;резина|резеңке;кожа|былғары;сталь|болат;нержавеющая сталь|тот баспайтын болат;хлопок|мақта;да|иә;нет|жоқ;Казахстан|Қазақстан;Россия|Ресей;Китай|Қытай;Турция|Түркия;шт|дана;шт.|дана;мес.|ай;лет|жыл;пакетиков|пакет;Источник|Дереккөз;Википедия, CC BY-SA 4.0|Уикипедия, CC BY-SA 4.0;Подсветка|Жарықтандыру;есть|бар;Год выпуска|Шыққан жылы;Толщина|Қалыңдығы;Дизайн|Дизайны;Комплектация|Жиынтығы;Комплект|Жиынтық;Управление|Басқару;Напряжение|Кернеуі;Уровень шума|Шу деңгейі;Дополнительно|Қосымша;Особенности|Ерекшеліктері;Форма|Пішіні;Форма выпуска|Шығарылу түрі;Количество в упаковке|Қаптамадағы саны;Вес упаковки|Қаптама салмағы;Беспроводная связь|Сымсыз байланыс;Камера|Камера;Экран|Экран;Ёмкость|Сыйымдылығы;Емкость|Сыйымдылығы;Ёмкость аккумулятора|Аккумулятор сыйымдылығы;Пол|Жынысы;Размер упаковки|Қаптама өлшемі;Условия хранения|Сақтау шарттары;Способ применения|Қолдану тәсілі;Скидка|Жеңілдік;Акция|Акция;Новинка|Жаңа;Распродажа|Жаппай сатылым`.split(';').map(x => x.split('|'));
const lc = s => String(s).toLocaleLowerCase('ru-RU').trim();
let DM = null, TC = null;
function dict(s, to) {
  if (!DM) { DM = {kk: {}, ru: {}}; const put = (a, b) => { if (!DM.kk[lc(a)]) DM.kk[lc(a)] = b; if (!DM.ru[lc(b)]) DM.ru[lc(b)] = a; }; DIC.forEach(([a, b]) => put(a, b)); PROD.forEach(p => put(p[1], p[2])); }
  const v = DM[to][lc(s)]; if (!v) return null; const f = s.trim()[0]; return f == f.toUpperCase() ? v[0].toUpperCase() + v.slice(1) : v;
}
const HASL = /[A-Za-zА-Яа-яЁёӘәҒғҚқҢңӨөҰұҮүҺһІі]/, UNITS = /^[\d\s.,×xх*\/%+–-]*(кг|г|гр|л|мл|см|мм|м|Вт|кВт|В|Гц|ГБ|ТБ|мАч|ккал|₸)?\.?$/i;
async function mm(s, from, to) {
  const c = new AbortController(), id = setTimeout(() => c.abort(), 9000);
  try { const r = await fetch('https://api.mymemory.translated.net/get?q=' + encodeURIComponent(s) + '&langpair=' + from + '|' + to, {signal: c.signal}), j = await r.json(), mt = ((j && j.matches) || []).find(x => x['created-by'] == 'MT!'), v = (mt && mt.translation) || (j && j.responseData && j.responseData.translatedText);
    if (+j.responseStatus != 200 || !v || /MYMEMORY WARNING|QUERY LENGTH LIMIT|INVALID/i.test(v)) throw new Error('limit');
    const e = document.createElement('textarea'); e.innerHTML = v; let z = e.value.replace(/^[\s&#*:;,.–—-]+/, '').trim(); if (!/[.!?:]$/.test(s)) z = z.replace(/[.:;]$/, ''); if (!z) throw new Error('empty'); const f = s.trim()[0]; return f != f.toLowerCase() ? z[0].toUpperCase() + z.slice(1) : z;
  } finally { clearTimeout(id); }
}
async function trPiece(s, from, to) {
  const m0 = s.match(/^(\s*)([\s\S]*?)(\s*)$/), b = m0[2]; if (!b || !HASL.test(b) || UNITS.test(b)) return s;
  let v = dict(b, to); if (!v && !/[А-Яа-яЁёӘәҒғҚқҢңӨөҰұҮүҺһІі]{3}/.test(b)) return s; // марки и модели не переводятся
  if (!v) { TC = TC || ld('tr', {}); const k = to + ':' + b; v = TC[k]; if (!v) { v = await mm(b, from, to); const ks = Object.keys(TC); if (ks.length > 300) ks.slice(0, 100).forEach(x => delete TC[x]); TC[k] = v; sv('tr', TC); } }
  return m0[1] + v + m0[3];
}
async function trLine(l, from, to) {
  if (MEM[to + ':' + l.trim()]) return MEM[to + ':' + l.trim()];
  const c = l.match(/^([^:]{1,40}):\s*(.*)$/);
  if (c) { const a = await trPiece(c[1], from, to); if (!c[2]) return a + ': '; const n = c[2].match(/^([\d\s.,×xх]+)\s*([^\d\s]+)$/), un = n && dict(n[2], to); return a + ': ' + (un ? n[1].trim() + ' ' + un.toLowerCase() : await trPiece(c[2], from, to)); }
  const w = dict(l, to); if (w) return w;
  const pt = l.trim().replace(/\.$/, '').split(/,\s+/); if (pt.length > 1) { const D = pt.map(x => dict(x, to)); if (D.every(Boolean)) return D.join(', ') + (/\.\s*$/.test(l) ? '.' : ''); }
  // Название из списка товаров плюс хвост: «Рис 5 кг» -> «Күріш 5 кг»
  const x = l.match(/^(\D{2,}?)\s+(\d.*)$/); if (x) { const a = dict(x[1], to); if (a) { const u2 = x[2].match(/^([\d.,\s×xх]+)\s*(\D+)$/), un = u2 && dict(u2[2], to); if (un || UNITS.test(x[2])) return a + ' ' + (un ? u2[1].trim() + ' ' + un.toLowerCase() : x[2]); } }
  const out = []; let cur = ''; for (const p of l.split(/(?<=[.!?;])\s+/).flatMap(q => q.length > 230 ? q.match(/.{1,230}(?:\s|$)|.{1,230}/g) : [q])) { if ((cur + ' ' + p).length > 230) { out.push(cur); cur = p; } else cur = cur ? cur + ' ' + p : p; } if (cur) out.push(cur);
  const r = []; for (const p of out) r.push(await trPiece(p, from, to)); return r.join(' ');
}
async function tr(s, from, to) { const r = []; for (const l of String(s || '').split('\n')) r.push(l.trim() ? await trLine(l, from, to) : l); return r.join('\n'); }
/* Пары полей. Поле, которое заполнил перевод, меняется вместе с исходным. Поле, исправленное человеком, не меняется. */
let PAIR = {}, AUTO = {}, TOUCH = {}, MEM = {}, LAST = {}, TRT = {}, TRJ = 0;
function pairs(o) { PAIR = {}; AUTO = {}; TOUCH = {}; MEM = {}; LAST = {}; TRJ++; const j = TRJ; for (const a in o) { PAIR[a] = [o[a], 'ru', 'kk']; PAIR[o[a]] = [a, 'kk', 'ru']; } setTimeout(() => { if (j == TRJ) for (const a in o) memo(a); }); }
// Строки, которые не менялись, сохраняют свой прежний перевод
function memo(a) { const e = $('#' + a), k = $('#' + PAIR[a][0]); if (!e || !k) return; const x = e.value.split('\n'), y = k.value.split('\n'); if (e.value.trim() && k.value.trim() && x.length == y.length) x.forEach((l, i) => { if (l.trim() && y[i].trim()) { MEM['kk:' + l.trim()] = y[i]; MEM['ru:' + y[i].trim()] = l; } }); }
const pairKey = id => { const p = PAIR[id]; return p[1] == 'ru' ? id : p[0]; };

/* Открытые базы Open Food Facts, Open Beauty Facts, Open Products Facts. Лицензия данных: ODbL. */
const OFF = [['off', 'world.openfoodfacts.org', 'food', 'Open Food Facts'], ['obf', 'world.openbeautyfacts.org', 'beauty', 'Open Beauty Facts'], ['opf', 'world.openproductsfacts.org', 'home', 'Open Products Facts']];
const FLD = 'code,product_name,product_name_ru,product_name_kk,generic_name,generic_name_ru,brands,quantity,ingredients_text,ingredients_text_ru,nutriments,image_front_url,image_packaging_url,image_ingredients_url,selected_images,images';
// Ответ «такого кода нет» и ошибка связи различаются: NETBAD считает источники, которые не ответили.
let NETBAD = 0;
async function one(o, code) { const c = new AbortController(), i = setTimeout(() => c.abort(), 12000); try { const r = await fetch('https://' + o[1] + '/api/v2/product/' + code + '.json?fields=' + FLD, {signal: c.signal}); if (r.status == 404) return null; if (!r.ok) throw new Error('HTTP ' + r.status); const j = await r.json(); return j.status == 1 && j.product ? {...j.product, code, _src: o} : null; } catch (e) { NETBAD++; return null; } finally { clearTimeout(i); } }
async function byCode(code, only) { const L = OFF.filter(o => !only || o[0] == only); return (await Promise.all(L.map(o => one(o, code)))).find(Boolean) || null; }
