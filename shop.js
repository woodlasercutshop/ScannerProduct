// Связь с магазинами. У каждого магазина свой вход и свои данные. Вход здесь не влияет на вход в самих магазинах.
const Shop = (() => {
  const LIST = window.claude ? [] : (window.JSCAN || {}).STORES || [];
  const rm = k => { try { localStorage.removeItem('jscan_' + k); } catch (e) {} };
  const timed = async (url, o, ms) => { const a = new AbortController(), i = setTimeout(() => a.abort(), ms); try { return await fetch(url, {...o, signal: a.signal}); } finally { clearTimeout(i); } };
  const rows = s => String(s || '').split('\n').map(x => x.trim()).filter(Boolean);
  const kv = l => { const i = l.indexOf(':'); return i > 0 && i < 60 ? [l.slice(0, i).trim(), l.slice(i + 1).trim()] : ['', l]; };

  /* ===== «Жасмин»: таблица products и вход Supabase ===== */
  function jasmin(c) {
    let tok = ld('tok', null), rt = ld('rt', null), me = ld('me', null), rf = null;
    const keep = j => { tok = j.access_token; rt = j.refresh_token; sv('tok', tok); sv('rt', rt); };
    const out = () => { tok = rt = me = null; ['tok', 'rt', 'me'].forEach(rm); };
    const msg = x => { try { const j = JSON.parse(x); return j.message || j.msg || j.error_description || j.error || x; } catch (e) { return x; } };
    const go = (path, o = {}, ms = 25000) => timed(c.url + path, {...o, headers: {apikey: c.key, Authorization: 'Bearer ' + (tok || c.key), ...o.headers}}, ms);
    const open = {'Content-Type': 'application/json', Authorization: 'Bearer ' + c.key};
    async function refresh() { const r = await go('/auth/v1/token?grant_type=refresh_token', {method: 'POST', headers: open, body: JSON.stringify({refresh_token: rt})}); if (r.status >= 500) throw new Error('net'); if (!r.ok) { out(); throw new Error('login'); } keep(await r.json()); }
    async function call(m, path, body, h, raw) {
      const f = () => go(path, {method: m, headers: raw ? h : {'Content-Type': 'application/json', ...h}, body: raw ? body : body === undefined ? undefined : JSON.stringify(body)}, raw ? 90000 : 25000);
      let r = await f(); if (r.status == 401 && rt) { await (rf || (rf = refresh().finally(() => rf = null))); r = await f(); }
      const x = await r.text(); if (!r.ok) { const e = new Error(msg(x) || 'HTTP ' + r.status); e.status = r.status; throw e; } return x ? JSON.parse(x) : null;
    }
    const back = {Prefer: 'return=representation'};
    // Старая база магазина хранит одно фото. Тогда записывается только главное фото.
    let MANY = null; const many = async () => { if (MANY === null) { try { await call('GET', '/rest/v1/products?select=photos&limit=1'); MANY = true; } catch (e) { if (!e.status || e.status != 400) throw e; MANY = false; } } return MANY; };
    return {
      ...c, get in() { return !!(tok && me); }, get me() { return me; }, out, cats: async () => ALLC,
      async login(phone, pass) {
        const r = await go('/auth/v1/token?grant_type=password', {method: 'POST', headers: open, body: JSON.stringify({email: phone + '@otbasy.app', password: pass})}); if (!r.ok) throw new Error(r.status < 500 ? 'wrong' : 'net');
        const j = await r.json(); keep(j); const p = (await call('GET', '/rest/v1/profiles?select=phone,name,role&id=eq.' + encodeURIComponent(j.user.id)))[0];
        if (!p || !['seller', 'developer'].includes(p.role)) { out(); throw new Error('role'); } me = {name: p.name || p.phone, role: p.role}; sv('me', me);
      },
      // Каталог Казахстана открыт без входа. Число запросов ограничивает функция.
      many,
      async nct(code) { const r = await timed(c.url + '/functions/v1/jasmin-barcode?code=' + code, {headers: {apikey: c.key, Authorization: 'Bearer ' + c.key}}, 22000); if (!r.ok) throw new Error('nct ' + r.status); return r.json(); },
      find: code => call('GET', '/rest/v1/products?select=*&or=(specs.ilike.*' + code + '*,specs_kk.ilike.*' + code + '*)&limit=1').then(a => a[0] || null),
      // Поиск похожего товара по названию: товар без штрихкода не записывается второй раз.
      like: q => { const e = encodeURIComponent(q.replace(/["\\%_*]/g, '*')); return call('GET', `/rest/v1/products?select=*&or=(name.ilike.%22*${e}*%22,name_kk.ilike.%22*${e}*%22)&limit=3`); },
      byId: id => call('GET', '/rest/v1/products?select=*&id=eq.' + (+id)).then(a => a[0] || null),
      form: o => ({c: o.category, n: o.name || '', k: o.name_kk || '', d: o.description || '', dk: o.description_kk || '', sp: o.specs || '', sk: o.specs_kk || '', p: String(+o.price), q: String(o.stock), photos: [o.photo_url, ...(Array.isArray(o.photos) ? o.photos : [])].filter(Boolean), by: o.photo_credit || ''}),
      async upload(b) { const p = Date.now() + '-' + Math.random().toString(36).slice(2) + '.jpg'; await call('POST', '/storage/v1/object/photos/' + p, b, {'Content-Type': 'image/jpeg'}, true); return c.url + '/storage/v1/object/public/photos/' + p; },
      async save(own, f, photos) {
        const row = {category: f.c, name: f.n || f.k, name_kk: f.k || null, description: f.d || null, description_kk: f.dk || null, specs: f.sp, specs_kk: f.sk, price: f.p, stock: f.q}; if (photos) { row.photo_url = photos[0]; if (await many()) row.photos = photos.slice(1, 12); row.photo_credit = f.by || null; }
        const a = own ? await call('PATCH', '/rest/v1/products?id=eq.' + (+own.id), row, back) : await call('POST', '/rest/v1/products', {...row, emoji: EM[f.c], is_new: false, is_new_year: false, festival: false, rating: 0}, back); if (!a || !a[0]) throw new Error('role'); return a[0];
      }
    };
  }

  /* ===== Магазины на основе Rise: одна функция базы и ключ сеанса ===== */
  function rpc(c) {
    const K = 's_' + c.id; let s = ld(K, null), CATS = null; const H = {apikey: c.key, 'Content-Type': 'application/json'};
    const out = () => { s = null; rm(K); };
    const dev = () => { let d = ld('device', null); if (!d) { d = [...crypto.getRandomValues(new Uint8Array(32))].map(b => b.toString(16).padStart(2, '0')).join(''); sv('device', d); } return d; };
    const check = r => { if (r && r.error) { if (r.error == 'auth') out(); throw new Error({login: 'wrong', auth: 'login', denied: 'role'}[r.error] || r.error); } return r; };
    async function api(a, p = {}) { const r = await timed(c.url + '/rest/v1/rpc/' + c.rpc, {method: 'POST', headers: H, body: JSON.stringify({a, t: s && s.token || null, p})}, 25000); if (!r.ok) throw new Error('net'); return check(await r.json()); }
    const clean = x => rows(x).filter(l => !BARX.test(l)).map(kv);
    return {
      ...c, get in() { return !!s; }, get me() { return s && s.me; }, out,
      // Разделы открыты всем покупателям. Товары отсюда не сохраняются.
      async cats() { if (CATS) return CATS; const a = (await api('catalog')).categories || [], kid = new Set(a.map(x => x.parent).filter(Boolean)); return CATS = a.filter(x => !kid.has(x.id)).map(x => ({id: x.id, n: x.ru + '|' + (x.kk || x.ru)})); },
      async login(phone, pass) {
        const m = await api('login_start', {phone}); if (m.mode == 'register') throw new Error('role');
        const r = await api('login', {phone, password: pass, device: dev()}); if (!r.token || !['seller', 'developer'].includes(r.user && r.user.role)) throw new Error('role');
        s = {token: r.token, me: {name: r.user.name || r.user.phone, role: r.user.role}}; sv(K, s);
      },
      async find(code) { const a = (await api('admin')).products || []; return a.find(p => p.sku == code || (p.specs || []).some(x => ScanCore.norm(x.v_ru) == code || ScanCore.norm(x.v_kk) == code)) || null; },
      async like(q) { const n = fNorm(q); return ((await api('admin')).products || []).filter(p => fNorm(p.title_ru).includes(n) || fNorm(p.title_kk).includes(n)).slice(0, 3); },
      async byId(id) { return ((await api('admin')).products || []).find(p => p.id == id) || null; },
      form: o => { const by = String(o.desc_ru || '').match(/(?:^|\n)Фото: ([^\n]*(?:CC|Public domain)[^\n]*)$/), L = (k, v) => (o.specs || []).filter(x => x[k] || x[v]).map(x => (x[k] ? x[k] + ': ' : '') + (x[v] || '')).join('\n'); return {['c_' + c.id]: o.category, n: o.title_ru || '', k: o.title_kk || '', d: by ? o.desc_ru.slice(0, by.index) : o.desc_ru || '', by: by ? by[1] : '', dk: o.desc_kk || '', sp: L('k_ru', 'v_ru'), sk: L('k_kk', 'v_kk'), p: String(o.price), q: o.stock === null || o.stock === undefined ? '' : String(o.stock), photos: (o.photos || []).slice()}; },
      async upload(b) { const d = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.onerror = no; r.readAsDataURL(b); }); const r = await timed(c.url + '/functions/v1/' + c.fn, {method: 'POST', headers: H, body: JSON.stringify({action: 'upload', token: s && s.token, type: 'image/jpeg', data: d})}, 90000); return check(await r.json().catch(() => ({error: 'net'}))).url; },
      async save(own, f, photos) {
        const A = clean(f.sp), B = clean(f.sk), specs = A.map(([k, v], i) => { const [q, w] = A.length == B.length ? B[i] : ['', '']; return {k_ru: k, v_ru: v, k_kk: q, v_kk: w}; }); if (!A.length) B.forEach(([q, w]) => specs.push({k_ru: '', v_ru: '', k_kk: q, v_kk: w})); const bl = barL(f.code); specs.push({k_ru: bl[0], v_ru: f.code, k_kk: bl[1], v_kk: f.code});
        const ph = own ? own.photos || [] : [], product = {...(own || {active: true, made_to_order: false, holiday: false, sku: '', brand: ''}), category: f['c_' + c.id], title_ru: f.n || f.k, title_kk: f.k, desc_ru: [f.d, f.by && 'Фото: ' + f.by].filter(Boolean).join('\n'), desc_kk: f.dk, specs, price: f.p, stock: f.q, photos: photos ? photos.slice(0, 12) : ph};
        return (await api('product_save', {product})).product;
      }
    };
  }

  const S = LIST.map(c => (c.type == 'rpc' ? rpc : jasmin)({...c, ck: c.type == 'rpc' ? 'c_' + c.id : 'c'}));
  const cat = S.find(x => x.nct);
  return {
    // ck — поле раздела: у каждого магазина свои разделы.
    list: S, on: S.length > 0, get: id => S.find(x => x.id == id),
    nct: code => cat ? cat.nct(code) : Promise.resolve({items: []})
  };
})();
