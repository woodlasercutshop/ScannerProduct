// Проверка приложений на эмуляторе Android. Запускает GitHub Actions. Данные на сервере не меняются: проверка только открывает страницы.
import http from 'http'; import fs from 'fs'; import { execFileSync } from 'child_process';
const PART = process.argv[2] || 'okno', apps = JSON.parse(fs.readFileSync('apps.json')), PORT = 5810, zz = ms => new Promise(r => setTimeout(r, ms)), OUT = process.env.SHOTS || 'shots', log = []; fs.mkdirSync(OUT, { recursive: true });
const say = s => { console.log(s); log.push(s); fs.writeFileSync(OUT + '/result.txt', log.join('\n') + '\n'); };
const adb = (...a) => { try { return execFileSync('adb', a, { maxBuffer: 9e7, timeout: 120000 }).toString(); } catch (e) { return 'ERR ' + (e.stdout || '') + (e.stderr || e.message); } };
const sh = c => adb('shell', c), shot = n => { try { fs.writeFileSync(`${OUT}/${n}.png`, execFileSync('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 9e7 })); } catch { say('нет снимка ' + n); } };
let bad = 0; const ok = (n, c, x = '') => { say((c ? 'ok   ' : 'FAIL ') + n + (x ? ' | ' + x : '')); if (!c) bad++; return c; };
const check = async (n, f, ms = 20000) => { const t = Date.now(); let r; while (Date.now() - t < ms) { try { r = await f(); } catch { r = 0; } if (r) { ok(n, 1); return r; } await zz(300); } ok(n, 0); return null; };
http.createServer((q, s) => { const js = q.url.includes('protect.js'); s.setHeader('Content-Type', js ? 'text/javascript' : 'text/html; charset=utf-8'); s.end(fs.readFileSync(js ? 'test/protect.js' : 'test/page.html')); }).listen(PORT);
const MAIN = 'kz.prilozhenie.okno.MainActivity', apk = (k, t) => `android/app/build/outputs/apk/${k}/${t}/app-${k}-${t}${t === 'release' ? '-unsigned' : ''}.apk`;
let ws, n = 0; const waits = new Map(), cons = [];
const attach = async id => { const pid = sh(`pidof ${id}`).trim(); if (!pid) return false; adb('forward', 'tcp:9333', 'localabstract:webview_devtools_remote_' + pid); const l = await (await fetch('http://127.0.0.1:9333/json')).json(), p = l.find(x => x.type === 'page' && /^http/.test(x.url)); if (!p) return false; try { ws?.close(); } catch {} ws = new WebSocket(p.webSocketDebuggerUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; }); ws.onmessage = e => { const m = JSON.parse(e.data); if (m.method === 'Runtime.exceptionThrown') cons.push(m.params.exceptionDetails.exception?.description?.slice(0, 200) || m.params.exceptionDetails.text); waits.get(m.id)?.(m); }; cmd('Runtime.enable').catch(() => {}); return true; };
const cmd = (method, params = {}) => new Promise((r, j) => { const id = ++n, t = setTimeout(() => j(new Error('cdp')), 20000); waits.set(id, m => { clearTimeout(t); r(m); }); ws.send(JSON.stringify({ id, method, params })); });
const ev = async js => { const m = await cmd('Runtime.evaluate', { expression: js, awaitPromise: true, returnByValue: true, userGesture: true }); if (m.result?.exceptionDetails) throw new Error(m.result.exceptionDetails.exception?.description); return m.result?.result?.value; };
const starts = () => sh('logcat -d -s ActivityTaskManager:I ActivityManager:I').split('\n').filter(l => / START u0/.test(l)).join('\n'), clr = () => sh('logcat -c'), top = () => (sh('dumpsys activity activities').match(/(?:topResumedActivity|mResumedActivity|ResumedActivity)[:=][^\n]*/) || [''])[0];
const ui = () => { sh('uiautomator dump /sdcard/u.xml'); return sh('cat /sdcard/u.xml'); }, tap = async re => { const x = ui(), m = [...x.matchAll(/<node[^>]*>/g)].map(a => a[0]).find(a => re.test(a)); if (!m) return false; const [, a, b, c, d] = m.match(/bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/).map(Number); sh(`input tap ${(a + c) >> 1} ${(b + d) >> 1}`); await zz(1500); return true; };
const go = id => sh(`am start -W -n ${id}/${MAIN}`);
try {
  const ver = sh('getprop ro.build.version.sdk').trim(); say('Android SDK ' + ver + ', WebView ' + (sh('dumpsys webviewupdate').match(/Current WebView package[^\n]*/) || [''])[0]);
  sh('settings put global window_animation_scale 0'); sh('settings put global transition_animation_scale 0'); sh('settings put system screen_off_timeout 1800000'); adb('reverse', `tcp:${PORT}`, `tcp:${PORT}`);
  if (PART === 'okno') {
    // 1. Функции окна. Учебная страница на своём адресе.
    const id = apps.find(a => a.key === 'scanner').id; say(adb('install', '-r', apk('scanner', 'debug')).trim().split('\n').at(-1));
    fs.writeFileSync('/tmp/d.xml', `<map><string name="site">http://localhost:${PORT}/P/</string></map>`); adb('push', '/tmp/d.xml', '/data/local/tmp/d.xml'); sh('chmod 644 /data/local/tmp/d.xml'); sh(`run-as ${id} mkdir -p shared_prefs`); sh(`run-as ${id} cp /data/local/tmp/d.xml shared_prefs/debug.xml`);
    go(id); await zz(5000); await check('учебная страница открылась', () => attach(id)); shot('0-page');
    ok('режим приложения', await ev(`navigator.standalone===true&&matchMedia('(display-mode: standalone)').matches&&!matchMedia('(display-mode: browser) and (max-width:1px)').matches`));
    await ev(`navigator.clipboard.writeText('Код 123456')`); ok('буфер обмена', await ev(`navigator.clipboard.readText()`) === 'Код 123456');
    clr(); await ev(`document.querySelector('#wa').click()`); await zz(2500); ok('WhatsApp: ссылка target=_blank ушла наружу', /dat=https:\/\/wa\.me/.test(starts()), (starts().match(/act=[^}]*wa\.me[^}]*/) || [''])[0]); go(id); await zz(1500);
    clr(); await ev(`void window.open('https://wa.me/77001112233?text=a','_blank')`); await zz(2500); ok('WhatsApp: window.open ушёл наружу', /dat=https:\/\/wa\.me/.test(starts())); go(id); await zz(1500);
    clr(); await ev(`void window.open('https://kaspi.kz/','_blank','noopener')`); await zz(2500); ok('Kaspi: noopener ушёл наружу', /dat=https:\/\/kaspi\.kz/.test(starts())); go(id); await zz(1500);
    clr(); await ev(`new Promise(r=>setTimeout(()=>{window.open('https://wa.me/7','_blank');r()},6500))`); await zz(2500); ok('ссылка после ожидания', /dat=https:\/\/wa\.me/.test(starts())); go(id); await zz(1500);
    clr(); await ev(`document.querySelector('#tel').click()`); await zz(2500); ok('телефон: набор номера', /act=android\.intent\.action\.DIAL/.test(starts())); go(id); await zz(1500);
    await ev(`location.href='kaspi://'`); await zz(1500); ok('kaspi:// без приложения: страница на месте', await ev(`location.pathname`) === '/P/');
    await ev(`document.querySelector('#same').click()`); await zz(2500); await attach(id); ok('своя ссылка target=_blank открыта здесь', (await ev(`location.search`)) === '?two'); sh('input keyevent KEYCODE_BACK'); await zz(1500); await attach(id); ok('«Назад» вернул страницу', (await ev(`location.search`)) === '');
    await ev(`location.hash='a1'`); await ev(`history.pushState({},'','#a2')`); sh('input keyevent KEYCODE_BACK'); await zz(1000); ok('«Назад» внутри страницы', (await ev(`location.hash`)) === '#a1', await ev(`location.hash`));
    sh('input keyevent KEYCODE_BACK'); await zz(800); sh('input keyevent KEYCODE_BACK'); await zz(1500); ok('«Назад» на первом экране сворачивает приложение', !top().includes(id) && !!sh(`pidof ${id}`).trim(), top()); go(id); await zz(1500);
    // Долгое нажатие не выделяет текст.
    const box = JSON.parse(await ev(`(()=>{const r=document.querySelector('#p').getBoundingClientRect(),d=devicePixelRatio;return JSON.stringify([(r.left+60)*d,(r.top+r.height/2)*d])})()`)); const y0 = 80; sh(`input swipe ${box[0] | 0} ${(box[1] + y0) | 0} ${box[0] | 0} ${(box[1] + y0) | 0} 1200`); await zz(800); ok('текст не выделяется', (await ev(`getSelection().toString()`)) === ''); shot('1-long');
    // Сохранение файла, который создала страница.
    await ev(`(()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['a;b'],{type:'text/csv'}));a.download='проба-1.csv';a.click();URL.revokeObjectURL(a.href)})()`); await check('файл сохранён в «Загрузки»', () => sh('ls /sdcard/Download').includes('проба-1.csv'), 8000);
    // Печать и окно печати.
    clr(); await ev(`print()`); await zz(4000); ok('печать страницы', /printspooler/.test(starts() + top())); shot('2-print'); sh('input keyevent KEYCODE_BACK'); await zz(1500); go(id); await zz(1000);
    clr(); await ev(`(()=>{const w=window.open('','_blank');w.document.write('<!doctype html><meta charset=utf-8><h1>Накладная 77</h1><script>onload=()=>setTimeout(print,1500)<\\/script>');w.document.close();return !!w})()`); await zz(1200); shot('3-popup'); await zz(4500); ok('окно печати само открыло печать', /printspooler/.test(starts() + top())); shot('4-popup-print'); sh('input keyevent KEYCODE_BACK'); await zz(2000); ok('окно печати закрывается', await tap(/text="(Закрыть|Жабу)"|text="Закрыть"/) && !/text="Закрыть"/.test(ui()));
    clr(); await ev(`navigator.share({title:'Т',text:'Привет',url:'#p/1'})`); await zz(2500); ok('«Поделиться»', /act=android\.intent\.action\.CHOOSER/.test(starts())); shot('5-share'); sh('input keyevent KEYCODE_BACK'); await zz(1500); go(id); await zz(800);
    clr(); await ev(`navigator.share({files:[new File([new Uint8Array([1,2])],'product.jpg',{type:'image/jpeg'})]})`); await zz(2500); ok('«Поделиться» файлом', /CHOOSER/.test(starts())); sh('input keyevent KEYCODE_BACK'); await zz(1500); go(id); await zz(800);
    // Камера страницы: вопрос телефона, потом видео.
    const cam = ev(`navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1080}}}).then(s=>{const v=document.querySelector('#v');v.srcObject=s;return v.play().then(()=>new Promise(r=>setTimeout(()=>{const w=v.videoWidth;s.getTracks().forEach(t=>t.stop());r(w)},1500)))}).catch(e=>'ERR '+e.name)`).catch(e => 'ERR ' + e.message); await zz(3000); shot('6-ask'); ok('телефон спросил о камере', await tap(/While using the app|permission_allow_foreground|permission_allow_button/)); const cw = await cam; ok('камера даёт видео', +cw > 100, String(cw));
    // Фото из галереи.
    sh('input keyevent KEYCODE_HOME'); adb('push', `${OUT}/0-page.png`, '/sdcard/Download/foto-proba.png'); sh('am broadcast -a android.intent.action.MEDIA_SCANNER_SCAN_FILE -d file:///sdcard/Download/foto-proba.png'); go(id); await zz(1500);
    clr(); await ev(`document.querySelector('#f').click()`); await zz(3500); shot('7-choose'); ok('выбор фото: галерея и камера', /CHOOSER/.test(starts())); await tap(/text="(Media|Files|Photos)"/); await zz(3500); shot('8-files'); let got = 0; for (let k = 0; k < 4 && !got; k++) { await tap(/content-desc="Photo taken[^"]*"|foto-proba/); await tap(/text="(Add|Open|Select|Done)[^"]*"/); await zz(1500); got = await ev(`document.querySelector('#f').files.length`).catch(() => 0); } shot('9-picked'); ok('фото попало на страницу', got > 0, await ev(`[...document.querySelector('#f').files].map(f=>f.name+' '+f.size).join()`).catch(() => '')); go(id); await zz(1000);
    // Снимок камерой.
    clr(); await ev(`document.querySelector('#c').click()`); await zz(6000); ok('кнопка снимка открыла камеру', /IMAGE_CAPTURE/.test(starts())); for (let k = 0; k < 3; k++) await tap(/text="(NEXT|Next|OK|Got it|While using the app)"/); sh('input keyevent KEYCODE_CAMERA'); await zz(5000); shot('10-camera'); await tap(/content-desc="(Done|Готово)"|done_button|text="OK"/); await zz(3000); ok('снимок попал на страницу', (await ev(`document.querySelector('#c').files[0]?.size||0`).catch(() => 0)) > 1000); shot('11-camera');
    // Нет связи.
    sh(`am force-stop ${id}`); adb('reverse', '--remove-all'); go(id); await zz(5000); shot('12-offline'); const x = ui(); ok('нет связи: понятное сообщение', /(Нет связи с сервером|байланыс)/.test(x)); adb('reverse', `tcp:${PORT}`, `tcp:${PORT}`); await tap(/text="(Повторить|Қайталау)"/); await check('«Повторить» открывает страницу', () => attach(id)); adb('uninstall', id);
  }
  // 2. Готовые сборки: семь приложений рядом, настоящий сервер.
  if (PART === 'ryadom') {
  execFileSync('bash', ['-c', '[ -f /tmp/t.jks ] || keytool -genkeypair -keystore /tmp/t.jks -storepass 123456 -keypass 123456 -alias t -keyalg RSA -validity 9 -dname CN=t']);
  for (const a of apps) { execFileSync('bash', ['-c', `B=$(ls -d $ANDROID_HOME/build-tools/* | tail -1) && $B/zipalign -f -p 4 ${apk(a.key, 'release')} /tmp/r.apk && $B/apksigner sign --ks /tmp/t.jks --ks-pass pass:123456 /tmp/r.apk`]); const r = adb('install', '/tmp/r.apk').trim(); ok('установка ' + a.name, /^Success/m.test(r), r.slice(0, 200)); }
  const pk = sh('pm list packages'); ok('все семь стоят рядом', apps.every(a => pk.includes('package:' + a.id + '\n') || pk.includes('package:' + a.id)));
  for (const a of apps) { clr(); go(a.id); await zz(14000); shot('r-' + a.key); ok('запуск ' + a.name, !!sh(`pidof ${a.id}`).trim() && top().includes(a.id) && !/FATAL EXCEPTION/.test(sh('logcat -d'))); sh(`am force-stop ${a.id}`); }
  sh('input keyevent KEYCODE_HOME'); await zz(800); sh('input swipe 540 1900 540 500 300'); await zz(2000); shot('launcher');
  }
  // 3. То же с проверкой содержания страницы.
  if (PART === 'server') for (const a of apps) {
    adb('install', apk(a.key, 'debug')); cons.length = 0; go(a.id); await zz(9000); if (!await check(a.name + ': страница с сервера', () => attach(a.id), 25000)) { shot('l-' + a.key); continue; } await zz(6000);
    say('     ' + await ev(`JSON.stringify({адрес:location.href,имя:document.title,текст:document.body.innerText.replace(/\\s+/g,' ').slice(0,260),мост:!!window.__apk,sw:!!navigator.serviceWorker,защита:getComputedStyle(document.body).userSelect||getComputedStyle(document.documentElement).webkitUserSelect})`)); ok(a.name + ': ошибок страницы нет', !cons.length, cons.join(' / ')); shot('l-' + a.key);
  }
} catch (e) { bad++; say('FAIL ' + e.stack); shot('fail'); }
fs.writeFileSync(OUT + '/log.txt', sh('logcat -d').split('\n').filter(l => /AndroidRuntime|FATAL|chromium|prilozhenie/i.test(l)).slice(-250).join('\n')); say(bad ? `Ошибок: ${bad}` : 'ВСЕ ПРОВЕРКИ ПРОШЛИ'); process.exit(0);
