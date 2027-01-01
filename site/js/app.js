// Запуск: сначала сохранённый вид, потом свежий вид с сервера.
import { store, setLang, lang } from './ui.js';
import { api } from './api.js';
import { clean, pub } from './shape.js';
import { SEED } from './seed.js';
import { today } from './holidays.js';
import { S, draw } from './site.js';
import { watch } from './chat.js';
const keep = store.json('site'); let v = keep?.v ?? -1, day = today();
try { S.site = clean(keep?.site || pub(SEED, day)); } catch { S.site = clean(pub(SEED, day)); }
export async function fresh() {
  try { const r = await api('content', undefined, { ms: 9000 }), was = S.off; S.off = false; if (r.v !== v || was) { v = r.v; if (!S.draft) { S.site = clean(r.site); draw(); } store.set('site', JSON.stringify({ v: r.v, site: r.site })); } }
  catch { if (!S.off) { S.off = true; if (!S.draft) draw(); } }
}
setLang(lang); draw(); if (location.hash.length > 1) document.getElementById(location.hash.slice(1))?.scrollIntoView();
fresh(); watch();
// Вид меняется сам: новый праздник или новая версия от владельца.
setInterval(() => { if (document.hidden) return; fresh(); if (today() !== day) { day = today(); if (!S.draft) draw(); } }, 120000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) fresh(); });
const owner = async () => { if (location.hash === '#vhod') (await import('./editor.js')).open(); }; addEventListener('hashchange', owner); owner();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js', { scope: './' }).catch(() => {});
