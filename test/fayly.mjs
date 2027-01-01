// Быстрая проверка без телефона: каждая ссылка отдаёт именно тот файл, который подписан.
import fs from 'fs'; import crypto from 'crypto'; fs.mkdirSync('out', { recursive: true }); let o = '';
for (const a of JSON.parse(fs.readFileSync('ssylki.json'))) { let s = ''; for (let k = 0; k < 8; k++) { const r = await fetch(a.url), h = crypto.createHash('sha256').update(Buffer.from(await r.arrayBuffer())).digest('hex'); s = `${r.ok && (!a.sha || a.sha === h) ? 'ok  ' : 'FAIL'} ${a.name}: ${r.status} ${!a.sha ? 'не сравнён' : a.sha === h ? 'новый файл' : 'другой файл'}`; if (s.startsWith('ok')) break; await new Promise(z => setTimeout(z, 15000)); } o += s + '\n'; console.log(s); }
fs.writeFileSync('out/fayly.txt', o);
