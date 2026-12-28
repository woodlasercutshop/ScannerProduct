# Сканер Жасмин
Отдельное приложение: штрихкод → карточка товара → магазин «Жасмин».
- Свой id `/JasminScanner/`, своя область, свои ключи `jscan_`, свой кэш `jscan-`. Другим приложениям сайта не мешает.
- Источники: Национальный каталог товаров РК (nct.gov.kz, только названия, через функцию `jasmin-barcode`), Open Food Facts и сестринские базы (данные ODbL), перевод MyMemory.
- Чтение кода: BarcodeDetector телефона или ZXing (Apache 2.0, zxing.LICENSE.txt).
- Функция Supabase лежит в `supabase/functions/jasmin-barcode/index.ts`. Она только читает каталог.
