// Связь с магазином «Жасмин». Вход свой: он не влияет на вход в самом магазине.
const Shop = (() => {
  const c = window.JSCAN || {}, on = !!(c.URL && c.KEY && !window.claude);
  let tok = ld('tok', null), rt = ld('rt', null), me = ld('me', null), rf = null;
  const keep = j => { tok = j.access_token; rt = j.refresh_token; sv('tok', tok); sv('rt', rt); };
  const out = () => { tok = rt = me = null; ['tok', 'rt', 'me'].forEach(k => { try { localStorage.removeItem('jscan_' + k); } catch (e) {} }); };
  const msg = x => { try { const j = JSON.parse(x); return j.message || j.msg || j.error_description || j.error || x; } catch (e) { return x; } };
  async function go(path, o = {}, ms = 25000) { const a = new AbortController(), i = setTimeout(() => a.abort(), ms); try { return await fetch(c.URL + path, {...o, headers: {apikey: c.KEY, Authorization: 'Bearer ' + (tok || c.KEY), ...o.headers}, signal: a.signal}); } finally { clearTimeout(i); } }
  async function refresh() { const r = await go('/auth/v1/token?grant_type=refresh_token', {method: 'POST', headers: {'Content-Type': 'application/json', Authorization: 'Bearer ' + c.KEY}, body: JSON.stringify({refresh_token: rt})}); if (r.status >= 500) throw new Error('net'); if (!r.ok) { out(); throw new Error('login'); } keep(await r.json()); }
  async function call(m, path, body, h, raw) {
    const f = () => go(path, {method: m, headers: raw ? h : {'Content-Type': 'application/json', ...h}, body: raw ? body : body === undefined ? undefined : JSON.stringify(body)}, raw ? 90000 : 25000);
    let r = await f(); if (r.status == 401 && rt) { await (rf || (rf = refresh().finally(() => rf = null))); r = await f(); }
    const x = await r.text(); if (!r.ok) { const e = new Error(msg(x) || 'HTTP ' + r.status); e.status = r.status; throw e; } return x ? JSON.parse(x) : null;
  }
  const back = {Prefer: 'return=representation'};
  return {
    on, get me() { return me; }, get in() { return !!(tok && me); }, out,
    async login(phone, pass) {
      const r = await go('/auth/v1/token?grant_type=password', {method: 'POST', headers: {'Content-Type': 'application/json', Authorization: 'Bearer ' + c.KEY}, body: JSON.stringify({email: phone + '@otbasy.app', password: pass})}); if (!r.ok) throw new Error(r.status < 500 ? 'wrong' : 'net');
      const j = await r.json(); keep(j); const p = (await call('GET', '/rest/v1/profiles?select=phone,name,role&id=eq.' + encodeURIComponent(j.user.id)))[0];
      if (!p || !['seller', 'developer'].includes(p.role)) { out(); throw new Error('role'); } me = {name: p.name || p.phone, role: p.role}; sv('me', me);
    },
    find: code => call('GET', '/rest/v1/products?select=*&or=(specs.ilike.*' + code + '*,specs_kk.ilike.*' + code + '*)&limit=1').then(a => a[0] || null),
    nct: code => call('GET', '/functions/v1/jasmin-barcode?code=' + code),
    add: row => call('POST', '/rest/v1/products', row, back).then(a => a[0]),
    edit: (id, row) => call('PATCH', '/rest/v1/products?id=eq.' + (+id), row, back).then(a => { if (!a || !a[0]) throw new Error('role'); return a[0]; }),
    async upload(b) { const p = Date.now() + '-' + Math.random().toString(36).slice(2) + '.jpg'; await call('POST', '/storage/v1/object/photos/' + p, b, {'Content-Type': 'image/jpeg'}, true); return c.URL + '/storage/v1/object/public/photos/' + p; }
  };
})();
