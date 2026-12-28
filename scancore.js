// Чтение штрихкода: живая камера, снимок, проверка контрольной цифры. Без сервера.
const ScanCore = (() => {
  const FM = ['ean_13', 'ean_8', 'upc_a', 'upc_e'];
  // Последняя цифра кода проверяет остальные. Ошибку чтения она отсекает.
  const valid = c => { if (!/^(\d{8}|\d{12,14})$/.test(c)) return false; const d = [...c].map(Number), k = d.pop(); return (10 - d.reverse().reduce((s, x, i) => s + x * (i % 2 ? 1 : 3), 0) % 10) % 10 === k; };
  // Короткий код UPC-E становится полным кодом. Базы знают только полный.
  const upce = c => { const b = c.slice(1, 7), n = c[0], l = b[5]; const x = l < 3 ? b.slice(0, 2) + l + '0000' + b.slice(2, 5) : l == 3 ? b.slice(0, 3) + '00000' + b.slice(3, 5) : l == 4 ? b.slice(0, 4) + '00000' + b[4] : b.slice(0, 5) + '0000' + l; return '0' + n + x + c[7]; };
  const norm = c => { c = String(c || '').replace(/\D/g, ''); return c.length == 12 ? '0' + c : c.length == 14 && c[0] == '0' ? c.slice(1) : c; };
  // Коды 20–29 магазин печатает сам. В интернете их нет.
  const own = c => c.length == 13 && c[0] == '2';
  let zx = null, bd;
  const script = u => new Promise((ok, no) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
  const good = (c, f) => { c = String(c || ''); if (/upc_?e/i.test(f || '')) { const d = c.replace(/\D/g, ''); c = d.length == 8 ? upce(d) : d; } c = norm(c); return valid(c) ? c : ''; };
  // 1. Чтение средствами телефона (в Chrome на Android это сканер Google).
  async function native() { if (bd !== undefined) return bd; try { const f = 'BarcodeDetector' in window ? await BarcodeDetector.getSupportedFormats() : []; bd = f.includes('ean_13') ? new BarcodeDetector({formats: FM.filter(x => f.includes(x))}) : null; } catch (e) { bd = null; } return bd; }
  // 2. Чтение модулем zxing-cpp. Он работает в любом браузере.
  const cpp = () => zx ||= (async () => {
    if (!window.ZXingWASM) await script(api.zxingUrl);
    const s = atob(window.ZXWASM), a = new Uint8Array(s.length); for (let i = 0; i < a.length; i++) a[i] = s.charCodeAt(i); window.ZXWASM = null;
    await ZXingWASM.prepareZXingModule({overrides: {wasmBinary: a.buffer}, fireImmediately: true});
    return async im => { for (const r of await ZXingWASM.readBarcodes(im, {formats: ['EAN13', 'EAN8', 'UPCA', 'UPCE'], tryHarder: true, tryRotate: true, tryInvert: false, tryDownscale: true, maxNumberOfSymbols: 2, minLineCount: 3})) { const c = good(r.text, r.format); if (c) return c; } return ''; };
  })().catch(e => { zx = null; throw e; });
  // Часть кадра: x, y, w, h в долях; out — размер большей стороны; deg — поворот.
  function cut(src, W, H, {x = 0, y = 0, w = 1, h = 1, out = 1600, up = 1, deg = 0} = {}) {
    const sw = W * w, sh = H * h, k = Math.min(up, out / Math.max(sw, sh)), dw = Math.max(1, Math.round(sw * k)), dh = Math.max(1, Math.round(sh * k)), a = deg * Math.PI / 180, cw = Math.round(Math.abs(dw * Math.cos(a)) + Math.abs(dh * Math.sin(a))), ch = Math.round(Math.abs(dw * Math.sin(a)) + Math.abs(dh * Math.cos(a)));
    const c = document.createElement('canvas'); c.width = cw; c.height = ch; const g = c.getContext('2d', {willReadFrequently: true}); g.imageSmoothingQuality = 'high'; if (deg) { g.fillStyle = '#999'; g.fillRect(0, 0, cw, ch); } g.translate(cw / 2, ch / 2); g.rotate(a); g.drawImage(src, W * x, H * y, sw, sh, -dw / 2, -dh / 2, dw, dh); return c;
  }
  // Резкость: размытые полосы снова становятся раздельными. r — радиус размытия в точках.
  function sharp(im, r, amt) {
    const {width: w, height: h, data: d} = im, n = w * h, g = new Float32Array(n), a = new Float32Array(n), b = new Float32Array(n); for (let i = 0; i < n; i++) g[i] = d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11;
    const box = (s, t, step, len, lines, ls) => { for (let l = 0; l < lines; l++) { const o = l * ls; let q = 0; for (let i = -r; i <= r; i++) q += s[o + Math.min(len - 1, Math.max(0, i)) * step]; for (let i = 0; i < len; i++) { t[o + i * step] = q / (2 * r + 1); q += s[o + Math.min(len - 1, i + r + 1) * step] - s[o + Math.max(0, i - r) * step]; } } };
    a.set(g); for (let k = 0; k < 2; k++) { box(a, b, 1, w, h, w); box(b, a, w, h, w, 1); }
    const o = new Uint8ClampedArray(n * 4); for (let i = 0; i < n; i++) { o[i * 4] = o[i * 4 + 1] = o[i * 4 + 2] = g[i] + amt * (g[i] - a[i]); o[i * 4 + 3] = 255; } return new ImageData(o, w, h);
  }
  const px = c => c.getContext('2d').getImageData(0, 0, c.width, c.height);
  async function read(cv, s) {
    const n = await native(); if (n) try { for (const r of await n.detect(cv)) { const c = good(r.rawValue, r.format); if (c) return c; } } catch (e) {}
    const im = px(cv); return (await cpp())(s ? sharp(im, s[0], s[1]) : im);
  }
  // Живой кадр. Шаги чередуются: середина крупно, весь кадр, резкость, наклон.
  const MID = {x: .04, w: .92, y: .3, h: .4}, STEPS = [[{...MID, out: 1800}], [{out: 1920}], [{...MID, out: 1800, up: 1.6}, [4, 3]], [{x: .04, w: .92, y: .22, h: .56, out: 1400, deg: 45}], [{out: 1000}], [{...MID, out: 1800}, [2, 4]], [{x: .15, w: .7, y: .34, h: .32, out: 1900, up: 2.4}, [6, 4]]];
  const frame = (v, w, h, turn) => { const [o, s] = STEPS[(turn - 1) % STEPS.length]; return read(cut(v, w, h, o), s); };
  // Снимок: весь кадр, части кадра без потери точек, резкость, наклон. Код нужен дважды.
  async function image(blob) {
    const u = URL.createObjectURL(blob), i = new Image(); try {
      await new Promise((ok, no) => { i.onload = ok; i.onerror = no; i.src = u; }); const w = i.naturalWidth, h = i.naturalHeight, big = Math.max(w, h) > 2000, T = [];
      T.push([{out: 1600}], [{out: 2600}]); if (big) for (const y of [.3, 0, .6]) T.push([{y, h: .4, out: 3200}]);
      T.push([{out: 1000}], [{out: 1600}, [2, 4]], [{out: 1600, deg: 45}], [{out: 2200}, [3, 4]], [{out: 1600, deg: 35}], [{out: 2200}, [4, 4]], [{out: 1600}, [6, 4]], [{out: 1600, deg: 25}], [{out: 1600, deg: -25}], [{out: 700, up: 2}]);
      const seen = {}; for (const [o, s] of T) { const c = await read(cut(i, w, h, o), s); if (c && (seen[c] = (seen[c] || 0) + 1) > 1) return c; }
      // Одно чтение принимается, только если других кодов на снимке нет.
      const one = Object.keys(seen); return one.length == 1 ? one[0] : '';
    } finally { URL.revokeObjectURL(u); }
  }
  // Живая камера. Код принимается, когда он прочитан два раза.
  async function live(video, onCode) {
    const st = await navigator.mediaDevices.getUserMedia({audio: false, video: {facingMode: {ideal: 'environment'}, width: {ideal: 1920}, height: {ideal: 1080}}}), tr = st.getVideoTracks()[0]; let on = true, id; const seen = {};
    const stop = () => { on = false; clearTimeout(id); st.getTracks().forEach(t => t.stop()); video.srcObject = null; };
    video.setAttribute('playsinline', ''); video.muted = true; video.srcObject = st; try { await video.play(); } catch (e) { stop(); throw e; }
    const cap = tr.getCapabilities ? tr.getCapabilities() : {}, set = o => tr.applyConstraints({advanced: [o]});
    if ((cap.focusMode || []).includes('continuous')) set({focusMode: 'continuous'}).catch(() => {});
    let turn = 0; const loop = async () => {
      if (!on) return; const w = video.videoWidth, h = video.videoHeight;
      if (w && h) { const c = await frame(video, w, h, ++turn).catch(e => { if (turn < 3) console.warn(e); return ''; }); if (!on) return; if (c && (seen[c] = (seen[c] || 0) + 1) > 1) { let pic = null; try { pic = await new Promise(r => cut(video, w, h, {out: 1600}).toBlob(r, 'image/jpeg', .85)); } catch (e) {} stop(); try { navigator.vibrate && navigator.vibrate(120); } catch (e) {} return onCode(c, pic); } }
      id = setTimeout(loop, 30);
    }; loop();
    // Приближение: телефон держат дальше, и мелкий код остаётся резким.
    const z = cap.zoom && cap.zoom.max >= 1.5 ? [1, 2, 3].filter(k => k * (cap.zoom.min > 1 ? cap.zoom.min : 1) <= cap.zoom.max) : [];
    return {stop, torch: cap.torch ? v => set({torch: v}) : null, zooms: z.length > 1 ? z : [], zoom: v => set({zoom: v})};
  }
  const api = {valid, norm, own, image, live, frame, zxingUrl: 'zxing-cpp.js'};
  return api;
})();
