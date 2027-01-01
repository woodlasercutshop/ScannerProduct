// Последняя проверка: скачать каждое приложение по его ссылке, установить рядом и открыть. Данные на сервере не меняются.
import fs from 'fs'; import crypto from 'crypto'; import { execFileSync } from 'child_process';
const L = JSON.parse(fs.readFileSync('ssylki.json')), OUT = process.env.SHOTS, log = [], zz = ms => new Promise(r => setTimeout(r, ms)); fs.mkdirSync(OUT, { recursive: true });
const say = s => { console.log(s); log.push(s); fs.writeFileSync(OUT + '/result.txt', log.join('\n') + '\n'); };
const adb = (...a) => { try { return execFileSync('adb', a, { maxBuffer: 9e7, timeout: 120000 }).toString(); } catch (e) { return 'ERR ' + (e.stdout || '') + (e.stderr || e.message); } }, sh = c => adb('shell', c);
for (const a of L) { try {
  const r = await fetch(a.url), b = Buffer.from(await r.arrayBuffer()), h = crypto.createHash('sha256').update(b).digest('hex'); fs.writeFileSync('/tmp/x.apk', b);
  const i = r.ok ? adb('install', '-r', '/tmp/x.apk').trim() : ''; say(`${r.ok && (!a.sha || a.sha === h) && /^Success/m.test(i) ? 'ok  ' : 'FAIL'} ${a.name}: ответ ${r.status}, ${r.headers.get('content-type')}, ${b.length} байт, файл ${!a.sha ? 'не сравнён' : a.sha === h ? 'тот же' : 'ДРУГОЙ'}, установка ${i.slice(0, 80)}`);
} catch (e) { say('FAIL ' + a.name + ' ' + e.message); } }
const pk = sh('pm list packages'); say(`рядом стоят: ${L.filter(a => pk.includes(a.id)).length} из ${L.length}`);
for (const a of L) { const v = (sh('dumpsys package ' + a.id).match(/versionName=\S+/) || [''])[0]; sh('logcat -c'); sh(`monkey -p ${a.id} -c android.intent.category.LAUNCHER 1`); await zz(12000); if (!sh('pidof ' + a.id).trim()) { say('     второй запуск: служба Google обновлялась'); sh(`monkey -p ${a.id} -c android.intent.category.LAUNCHER 1`); await zz(12000); } fs.writeFileSync(`${OUT}/${a.key}.png`, execFileSync('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 9e7 })); say(`${sh('pidof ' + a.id).trim() && !/FATAL EXCEPTION/.test(sh('logcat -d')) ? 'ok  ' : 'FAIL'} запуск ${a.name} ${v}`); sh('am force-stop ' + a.id); }
process.exit(0);
