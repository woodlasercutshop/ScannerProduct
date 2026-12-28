# Scanner Product
Отдельное приложение: штрихкод → карточка товара → магазин.
- Свой id `/ScannerProduct/`, своя область, свои ключи `jscan_`, свой кэш `scanner-product-`. Другим приложениям сайта не мешает.
- Чтение кода (`scancore.js`): сканер телефона (BarcodeDetector) и zxing-cpp (`zxing-cpp.js`, сборка zxing-wasm 3.1.9, MIT и Apache 2.0, zxing.LICENSE.txt). Код принимается после двух одинаковых чтений.
- Источники: Национальный каталог товаров РК (nct.gov.kz, только названия, через функцию `jasmin-barcode`), Open Food Facts и сестринские базы (данные ODbL), перевод MyMemory.
- Функция Supabase лежит в `supabase/functions/jasmin-barcode/index.ts`. Она только читает каталог.
