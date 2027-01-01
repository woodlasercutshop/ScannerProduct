// Замена Tailscale для проверки: убирает /Vitrina из пути и передаёт запрос в файл-сокет. Порт 9971 внешний (Funnel), порт 9970 сеть владельца.
import http from 'node:http';
const SOCK = process.argv[2];
for (const [port, pub] of [[9970, 0], [9971, 1]]) http.createServer((q, s) => { if (!q.url.startsWith('/Vitrina')) { s.writeHead(404); return s.end('чужой адрес'); } const u = q.url.slice(8); const r = http.request({ socketPath: SOCK, path: u.startsWith('/') ? u : '/' + u, method: q.method, headers: { ...q.headers, 'x-forwarded-for': q.headers['x-test-ip'] || '203.0.113.7', ...(pub ? { 'tailscale-funnel-request': '?1' } : {}) } }, a => { s.writeHead(a.statusCode, a.headers); a.pipe(s); }); r.on('error', () => { s.writeHead(502); s.end(); }); q.pipe(r); }).listen(port, '127.0.0.1');
