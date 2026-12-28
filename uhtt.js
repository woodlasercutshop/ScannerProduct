// Открытый справочник штрихкодов UHTT (github.com/papyrussolution/UhttBarcodeReference), 5,7 млн кодов.
// В папке b/ лежит указатель: код → номер файла справочника. Сам файл (около 1 МБ) берётся у автора справочника.
const Uhtt = (() => {
  const SRC = 'https://raw.githubusercontent.com/papyrussolution/UhttBarcodeReference/326a76f2f456351d7b4d09f3e57edafe4a67896a/DATA/uhtt_barcode_ref_', N = 1024;
  const get = async (u, how) => { const c = new AbortController(), i = setTimeout(() => c.abort(), 20000); try { const r = await fetch(u, {signal: c.signal}); if (!r.ok) throw new Error('HTTP ' + r.status); return await r[how](); } finally { clearTimeout(i); } };
  // Файл указателя: разность кодов (varint) и номер файла (2 байта).
  function file(buf, q) { const a = new Uint8Array(buf); let i = 0, v = 0; while (i < a.length) { let d = 0, m = 1, x; do { x = a[i++]; d += (x & 127) * m; m *= 128; } while (x & 128); v += d; const f = a[i] | a[i + 1] << 8; i += 2; if (v == q) return f; if (v > q) return 0; } return 0; }
  return {
    async find(code) {
      const n = Number(code), f = file(await get('b/' + n % N + '.bin', 'arrayBuffer'), Math.floor(n / N)); if (!f) return null;
      const R = (await get(SRC + String(f).padStart(4, '0') + '.csv', 'text')).split('\n').map(l => l.replace(/\r$/, '').split('\t')).filter(p => p.length > 4 && Number(p[1]) === n && p[2].trim().length > 3);
      const un = p => /^Неклассифиц/.test(p[4]); R.sort((a, b) => un(a) - un(b) || b[2].length - a[2].length); const p = R[0]; if (!p) return null;
      const name = p[2].replace(/\s+/g, ' ').trim(); return {name: name[0].toUpperCase() + name.slice(1), path: p[4], brand: (p[6] || '').trim()};
    }
  };
})();
