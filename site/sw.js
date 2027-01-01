// Сайт открывается без сети. Меняйте номер при каждом обновлении.
// Свой кэш vitrina-*. Кэши других приложений на этом же адресе остаются на месте.
const V = 'vitrina-4', PICS = 'vitrina-pics', FILES = ['./', 'index.html', 'protect.js', 'manifest.webmanifest', 'css/app.css', 'css/editor.css', ...['holidays', 'scene', 'shape', 'seed', 'ui', 'api', 'fx', 'site', 'bot', 'chat', 'app', 'editor'].map(f => `js/${f}.js`), ...['rubik', 'onest'].flatMap(f => ['cyrillic-ext', 'cyrillic', 'latin'].map(s => `fonts/${f}-${s}.woff2`)), 'icons/icon-192.png', ...['wlc', 'rise', 'jasmin', 'market', 'nurgul', 'diamond', 'zharnama', 'scanner'].map(a => `apps/${a}.webp`)];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('vitrina-') && x !== V && x !== PICS).map(x => caches.delete(x)))).then(() => self.clients.claim())));
const limit = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('ждать долго')), ms))]);
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url), root = new URL(registration.scope).pathname; if (q.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(root)) return; const p = u.pathname.slice(root.length);
  if (p.startsWith('api/')) return;
  // Картинки владельца имеют постоянное имя: одна загрузка, потом память телефона.
  if (p.startsWith('files/')) return e.respondWith(caches.open(PICS).then(async c => await c.match(q) || fetch(q).then(async r => { if (r.ok) { await c.put(q, r.clone()); const k = await c.keys(); if (k.length > 120) await c.delete(k[0]); } return r; })));
  e.respondWith(caches.open(V).then(async c => { const old = () => c.match(q, { ignoreSearch: true }).then(r => r || (q.mode === 'navigate' ? c.match('index.html') : undefined)); try { const r = await limit(fetch(q, { cache: 'no-cache' }), 6000); if (r.ok) { c.put(q, r.clone()); return r; } return r.status >= 500 ? await old() || r : r; } catch (x) { const r = await old(); if (r) return r; throw x; } }));
});
