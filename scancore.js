// Чтение штрихкода: живая камера, снимок, проверка контрольной цифры. Без сервера.
const ScanCore = (() => {
  const FM = ['ean_13', 'ean_8', 'upc_a'];
  // Последняя цифра кода проверяет остальные. Ошибку чтения она отсекает.
  const valid = c => { if (!/^(\d{8}|\d{12,14})$/.test(c)) return false; const d = [...c].map(Number), k = d.pop(); return (10 - d.reverse().reduce((s, x, i) => s + x * (i % 2 ? 1 : 3), 0) % 10) % 10 === k; };
  const norm = c => { c = String(c || '').replace(/\D/g, ''); return c.length == 12 ? '0' + c : c.length == 14 && c[0] == '0' ? c.slice(1) : c; };
  // Коды 20–29 магазин печатает сам. В интернете их нет.
  const own = c => c.length == 13 && c[0] == '2';
  let zx = null, bd, busy = 0;
  const script = u => new Promise((ok, no) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
  async function native() { if (bd !== undefined) return bd; try { const f = 'BarcodeDetector' in window ? await BarcodeDetector.getSupportedFormats() : []; bd = f.includes('ean_13') ? new BarcodeDetector({formats: FM.filter(x => f.includes(x))}) : null; } catch (e) { bd = null; } return bd; }
  async function zxing() { if (zx) return zx; if (!window.ZXing) await script(api.zxingUrl); const Z = window.ZXing, h = new Map(), r = new Z.MultiFormatReader(); h.set(Z.DecodeHintType.POSSIBLE_FORMATS, [Z.BarcodeFormat.EAN_13, Z.BarcodeFormat.EAN_8, Z.BarcodeFormat.UPC_A]); h.set(Z.DecodeHintType.TRY_HARDER, true); r.setHints(h); return zx = cv => { try { return r.decodeWithState(new Z.BinaryBitmap(new Z.HybridBinarizer(new Z.HTMLCanvasElementLuminanceSource(cv)))).getText(); } catch (e) { return ''; } finally { r.reset(); } }; }
  const good = c => { c = norm(c); return valid(c) ? c : ''; };
  async function canvas(cv) {
    const n = await native(); if (n) try { for (const r of await n.detect(cv)) { const c = good(r.rawValue); if (c) return c; } } catch (e) {}
    return good((await zxing())(cv));
  }
  const draw = (src, w, h, k, rot) => { const c = document.createElement('canvas'), W = Math.round(w * k), H = Math.round(h * k); c.width = rot ? H : W; c.height = rot ? W : H; const g = c.getContext('2d', {willReadFrequently: true}); if (rot) { g.translate(H, 0); g.rotate(Math.PI / 2); } g.drawImage(src, 0, 0, W, H); return c; };
  // Снимок проверяется в нескольких размерах и с поворотом.
  async function image(blob) {
    const u = URL.createObjectURL(blob), i = new Image(); try { await new Promise((ok, no) => { i.onload = ok; i.onerror = no; i.src = u; }); const w = i.naturalWidth, h = i.naturalHeight; for (const m of [1000, 1800, 600]) for (const rot of [0, 1]) { const c = await canvas(draw(i, w, h, Math.min(1, m / Math.max(w, h)), rot)); if (c) return c; } return ''; } finally { URL.revokeObjectURL(u); }
  }
  // Живая камера. Код принимается после двух одинаковых чтений подряд.
  async function live(video, onCode) {
    const st = await navigator.mediaDevices.getUserMedia({audio: false, video: {facingMode: {ideal: 'environment'}, width: {ideal: 1280}, height: {ideal: 720}}}), tr = st.getVideoTracks()[0]; let on = true, last = '', id;
    const stop = () => { on = false; clearTimeout(id); st.getTracks().forEach(t => t.stop()); video.srcObject = null; };
    video.setAttribute('playsinline', ''); video.muted = true; video.srcObject = st; try { await video.play(); } catch (e) { stop(); throw e; }
    try { tr.applyConstraints({advanced: [{focusMode: 'continuous'}]}).catch(() => {}); } catch (e) {}
    let turn = 0; const loop = async () => {
      if (!on) return; const w = video.videoWidth, h = video.videoHeight;
      if (w && h) { const c = await canvas(draw(video, w, h, Math.min(1, 960 / Math.max(w, h)), ++turn % 3 == 0)).catch(() => ''); if (!on) return; if (c) { if (c === last) { stop(); try { navigator.vibrate && navigator.vibrate(120); } catch (e) {} return onCode(c); } last = c; } }
      id = setTimeout(loop, 90);
    }; loop();
    const cap = tr.getCapabilities ? tr.getCapabilities() : {};
    return {stop, torch: cap.torch ? v => tr.applyConstraints({advanced: [{torch: v}]}) : null};
  }
  const api = {valid, norm, own, image, live, zxingUrl: 'zxing.min.js'};
  return api;
})();
