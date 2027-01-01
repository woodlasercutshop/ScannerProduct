// Связь страницы с телефоном. Приложение ставит этот код до запуска страницы, только на своём адресе.
(function () {
  'use strict';
  var H = window.ApkHost; if (!H || window.top !== window || window.__apk) return;
  Object.defineProperty(window, '__apk', { value: 1 });
  var n = 0, wait = {};
  H.onmessage = function (e) { var d = JSON.parse(e.data), f = wait[d.id]; if (!f) return; delete wait[d.id]; if (d.ok) f[0](d.v); else f[1](new DOMException(d.v || 'Отменено', 'AbortError')); };
  function call(m, a) { return new Promise(function (ok, no) { var id = ++n; wait[id] = [ok, no]; H.postMessage(JSON.stringify({ id: id, m: m, a: a || {} })); }); }
  function def(o, k, v) { try { Object.defineProperty(o, k, { value: v, configurable: true, writable: true }); } catch (e) { /* поле закрыто */ } }
  function b64(b) { return new Promise(function (ok, no) { var r = new FileReader(); r.onload = function () { ok(String(r.result).split(',')[1] || ''); }; r.onerror = no; r.readAsDataURL(b); }); }

  // Страница знает, что она уже приложение.
  def(navigator, 'standalone', true);
  var mm = window.matchMedia; window.matchMedia = function (q) { return mm.call(window, /^\s*\(\s*display-mode:\s*standalone\s*\)\s*$/.test(q) ? 'all' : q); };

  // Буфер обмена и «Поделиться».
  if (navigator.clipboard) { def(navigator.clipboard, 'writeText', function (t) { return call('copy', { t: String(t) }); }); def(navigator.clipboard, 'readText', function () { return call('paste'); }); }
  def(navigator, 'canShare', function (d) { return !!d && (!d.files || d.files.length > 0); });
  def(navigator, 'share', function (d) {
    d = d || {}; var f = Array.prototype.slice.call(d.files || []);
    return Promise.all(f.map(function (x) { return b64(x).then(function (b) { return { name: x.name, mime: x.type, b64: b }; }); })).then(function (l) { return call('share', { title: d.title || '', text: d.text || '', url: d.url ? new URL(d.url, location.href).href : '', files: l }); });
  });

  // Файлы, которые страница создаёт сама: таблицы, PDF, картинки.
  var blobs = {}, mk = URL.createObjectURL, rm = URL.revokeObjectURL;
  URL.createObjectURL = function (b) { var u = mk.call(URL, b); if (b instanceof Blob) blobs[u] = b; return u; };
  URL.revokeObjectURL = function (u) { setTimeout(function () { delete blobs[u]; }, 60000); return rm.call(URL, u); };
  function save(a) {
    if (!a || !a.hasAttribute('download') || !/^(blob|data):/.test(a.href)) return false;
    var name = a.getAttribute('download') || 'file', b = blobs[a.href];
    (b ? Promise.resolve(b) : fetch(a.href).then(function (r) { return r.blob(); })).then(function (x) { return b64(x).then(function (s) { return call('save', { name: name, mime: x.type, b64: s }); }); }).catch(function () {});
    return true;
  }
  var click = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { if (!save(this)) click.call(this); };
  document.addEventListener('click', function (e) { var a = e.target && e.target.closest && e.target.closest('a[download]'); if (a && !e.defaultPrevented && save(a)) e.preventDefault(); });

  // Печать и окна для печати.
  def(window, 'print', function () { call('print'); });
  var wo = window.open; window.open = function (u) {
    var w = wo.apply(window, arguments);
    if (w && (!u || u === 'about:blank')) try { w.print = function () { call('print2'); }; } catch (e) { /* чужое окно */ }
    return w;
  };
})();
