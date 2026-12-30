// Открытые данные проекта. Секретные ключи (service role, sb_secret_) сюда НЕ вставляйте.
// Все магазины работают на домашнем сервере, Supabase не используется. Поле api — адрес магазина на сервере.
// Новый магазин: добавьте строку в STORES. type: "jasmin" — таблицы магазина «Жасмин», "rpc" — магазины на основе Rise, "bridge" — страница связи bridge.html на сайте приложения.
// off: true скрывает магазин. Nurgul Cleaning Almaty принимает только товары со штрихкодом. svc: true открыл бы карточки услуг, они скрыты по решению пользователя.
window.JSCAN = (() => {
  return {
    STORES: [
      {id: "jasmin", name: "Жасмин", type: "jasmin", url: "https://admin-home-pc.tail1934ef.ts.net:10000/Jasmin", key: "home"},
      {id: "rise", name: "Rise", type: "rpc", api: "https://admin-home-pc.tail1934ef.ts.net/Rise"},
      {id: "wlc", name: "WoodLasercut", type: "rpc", api: "https://admin-home-pc.tail1934ef.ts.net:10000/WoodLasercutQazaqstan", rel: true},
      {id: "nurgul", name: "Nurgul Cleaning Almaty", type: "bridge", url: "https://admin-home-pc.tail1934ef.ts.net:8443/NurgulCleaningAlmaty/bridge.html", img: "https://admin-home-pc.tail1934ef.ts.net:8443/api/nurgul?img="}
    ],
    APP: "",    // адрес приложения-сканера. Нужен только личной странице Claude.
    CLAUDE: "https://claude.ai/artifact/11PYtNGgNQvpmGwt95uv7J"  // личная страница «Scanner Product» на claude.ai. Пусто: кнопка «Собрать с Claude» скрыта.
  };
})();
