# Scanner Product на домашнем сервере

```
sudo curl -fsSL https://raw.githubusercontent.com/woodlasercutshop/ScannerProduct/home-server/scanner.py -o /usr/local/bin/scanner && sudo python3 /usr/local/bin/scanner install
```

Сканер работает отдельно от других приложений: своя программа `shop-scanner`. Базы у него нет.
Страницы ноутбук берёт из ветки `main`. Паролей и номеров здесь нет.

## Боты магазинов

Каждый магазин имеет своего бота: своя программа, своя база, свой токен Telegram. Папка `bot` хранит общий код.

| Магазин | Команда |
|---|---|
| «Жасмин» | `jasminbot` |
| Rise | `risebot` |
| WoodLasercut | `woodbot` |
| «Свой магазин» | `marketbot` |

```
sudo curl -fsSL https://raw.githubusercontent.com/woodlasercutshop/ScannerProduct/home-server/jasminbot.py -o /usr/local/bin/jasminbot && sudo python3 /usr/local/bin/jasminbot install
```

Прежний общий бот `sitebot` заменён. Новая программа останавливает его сама.
