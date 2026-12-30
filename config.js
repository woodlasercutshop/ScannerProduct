// Открытые данные проекта. Секретные ключи (service role, sb_secret_) сюда НЕ вставляйте.
// Новый магазин: добавьте строку в STORES. type: "jasmin" — таблицы магазина «Жасмин», "rpc" — магазины на основе Rise, "bridge" — страница связи bridge.html на сайте приложения.
// off: true скрывает магазин. Nurgul Cleaning Almaty откроется, когда на его сайте появится bridge.html.
window.JSCAN = (() => {
  const URL = "https://diolhyjjjkvzlnxosvpb.supabase.co", PUB = "sb_publishable_H8IQTCIM6fjS68jElRstng_bqMXc_MR";
  return {
    STORES: [
      {id: "jasmin", name: "Жасмин", type: "jasmin", url: URL, key: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRpb2xoeWpqamt2emxueG9zdnBiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY0MDM4NTAsImV4cCI6MjExMTk3OTg1MH0.L9mUFRtmmfgIHy6oS2oIXGmQdswMI8CvRCZd8TanX5o"},
      {id: "rise", name: "Rise", type: "rpc", url: URL, key: PUB, rpc: "api", fn: "rise"},
      {id: "wlc", name: "WoodLasercut", type: "rpc", url: URL, key: PUB, rpc: "wlc_api", fn: "wlc"},
      {id: "nurgul", name: "Nurgul Cleaning Almaty", type: "bridge", url: "https://admin-home-pc.tail1934ef.ts.net:8443/NurgulCleaningAlmaty/bridge.html", img: "https://admin-home-pc.tail1934ef.ts.net:8443/api/nurgul?img=", off: true}
    ],
    APP: "",    // адрес приложения-сканера. Нужен только личной странице Claude.
    CLAUDE: "https://claude.ai/artifact/11PYtNGgNQvpmGwt95uv7J"  // личная страница «Scanner Product» на claude.ai. Пусто: кнопка «Собрать с Claude» скрыта.
  };
})();
