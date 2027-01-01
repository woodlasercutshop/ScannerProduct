// Общие части: язык, текст, значки, окна, сообщения.
export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = x => String(x ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const mem = { get: k => { try { return localStorage.getItem('vitrina_' + k); } catch { return null; } }, set: (k, v) => { try { v == null ? localStorage.removeItem('vitrina_' + k) : localStorage.setItem('vitrina_' + k, v); } catch { /* память закрыта */ } } };
export const store = { get: mem.get, set: mem.set, json: k => { try { return JSON.parse(mem.get(k)); } catch { return null; } } };
export let lang = store.get('lang') || (/^kk/i.test(navigator.language || '') ? 'kk' : 'ru');
export const setLang = l => { lang = l; store.set('lang', l); document.documentElement.lang = l; };
/** Текст страницы на выбранном языке. */
export const L = (ru, kk) => lang === 'kk' ? kk : ru;
/** Текст владельца: [русский, казахский]. Перевода нет: второй язык. */
export const T = p => p ? (lang === 'kk' ? p[1] || p[0] : p[0] || p[1]) || '' : '';
export const date = (s, long) => { const [y, m, d] = s.split('-').map(Number), M = lang === 'kk' ? ['қаңтар', 'ақпан', 'наурыз', 'сәуір', 'мамыр', 'маусым', 'шілде', 'тамыз', 'қыркүйек', 'қазан', 'қараша', 'желтоқсан'] : ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря']; return `${d} ${M[m - 1]}${long ? ' ' + y : ''}`; };
const I = {
  open: 'M7 17L17 7M9 7h8v8', down: 'M12 4v11M7 11l5 5 5-5M5 20h14', chat: 'M4 5h16v11H10l-5 4v-4H4z', grid: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z', cal: 'M5 6h14v14H5zM5 10h14M9 3v4M15 3v4', x: 'M6 6l12 12M18 6L6 18', find: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16.5 16.5L21 21', phone: 'M8 3h8v18H8zM11 18h2', share: 'M12 15V4M8 8l4-4 4 4M5 13v7h14v-7', left: 'M15 5l-7 7 7 7', right: 'M9 5l7 7-7 7', send: 'M4 12l16-8-6 16-3-7z', lock: 'M6 11h12v9H6zM9 11V8a3 3 0 0 1 6 0v3', up: 'M6 15l6-6 6 6', dn: 'M6 9l6 6 6-6', bin: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13', copy: 'M8 8h11v12H8zM5 16V4h11', plus: 'M12 5v14M5 12h14', eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z', back: 'M19 12H5M11 6l-6 6 6 6', pic: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15 9h.01', ok: 'M5 13l4 4L19 7', out: 'M14 4h5v16h-5M4 12h11M11 8l4 4-4 4', ad: 'M4 10v4h4l7 5V5l-7 5zM18 9c1.3 2 1.3 4 0 6', home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', star: 'M12 3l2.7 5.8 6.3.8-4.6 4.3 1.2 6.2L12 17l-5.6 3.1 1.2-6.2L3 9.6l6.3-.8z', text: 'M5 5h14M12 5v14M9 19h6', hist: 'M4 12a8 8 0 1 0 3-6.2L4 8M4 4v4h4M12 8v4l3 2', pin: 'M12 21s7-6.5 7-12a7 7 0 0 0-14 0c0 5.500 7 12 7 12zM12 7a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5z'
};
export const ic = k => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${I[k] || ''}"/></svg>`;
let tt; export function toast(t, bad) { let b = $('#toast'); if (!b) { b = document.createElement('div'); b.id = 'toast'; b.setAttribute('role', 'status'); document.body.append(b); } b.textContent = t; b.className = 'on' + (bad ? ' bad' : ''); clearTimeout(tt); tt = setTimeout(() => b.className = '', 4200); const d = $$('dialog[open]').pop(); (d || document.body).append(b); }
/** Окно. Закрывается крестиком, фоном и кнопкой «Назад» телефона. */
export function sheet(html, cls = '') {
  const d = document.createElement('dialog'); d.className = 'sheet ' + cls; d.innerHTML = `<button class="x" data-x aria-label="${L('Закрыть', 'Жабу')}">${ic('x')}</button><div class="in">${html}</div>`;
  document.body.append(d); d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-x]')) d.close(); }); d.addEventListener('close', () => d.remove()); d.showModal(); return d;
}
export const sure = (q, yes, no = L('Отмена', 'Бас тарту')) => new Promise(r => { const d = sheet(`<h3>${esc(q)}</h3><div class="row"><button class="btn bad" data-y>${esc(yes)}</button><button class="btn line" data-x>${esc(no)}</button></div>`, 'small'); let v = false; $('[data-y]', d).onclick = () => { v = true; d.close(); }; d.addEventListener('close', () => r(v)); });
const lum = c => { const n = [1, 3, 5].map(i => { const v = parseInt(c.slice(i, i + 2), 16) / 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }), l = .2126 * n[0] + .7152 * n[1] + .0722 * n[2]; return l; };
export const ratio = (a, b) => { const x = lum(a) + .05, y = lum(b) + .05; return x > y ? x / y : y / x; };
/** Светлый или тёмный текст на цвете. */
export const on = c => ratio(c, '#ffffff') >= 4.2 || ratio(c, '#ffffff') > ratio(c, '#17161c') ? '#ffffff' : '#17161c';
