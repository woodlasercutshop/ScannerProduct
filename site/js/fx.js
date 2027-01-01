// Что летит по первому экрану: снег, лепестки, сердца, листья, конфетти, искры, ноты, монеты, салют.
// Анимация стоит, когда экран не виден или телефон просит меньше движения.
const PI = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];
const COL = { petals: ['#ffd1e0', '#ff9fc0', '#fff'], hearts: ['#ff3d6e', '#ffd9e4', '#ffd23f'], leaves: ['#ff9a2e', '#e6492d', '#ffc24d'], confetti: ['#ff4b6b', '#ffd028', '#22b3e6', '#3ccf82', '#fff'], sparks: ['#ffe9a8', '#fff'], notes: ['#fff', '#ffe27a'], coins: ['#ffc933'] };
const DRAW = {
  snow: (c, p) => { c.beginPath(); c.arc(0, 0, p.s * .45, 0, PI); c.fill(); },
  petals: (c, p) => { c.beginPath(); c.ellipse(0, 0, p.s, p.s * .5, 0, 0, PI); c.fill(); },
  hearts: (c, p) => { const s = p.s / 14; c.beginPath(); c.moveTo(0, 12 * s); c.bezierCurveTo(-18 * s, 0, -12 * s, -16 * s, 0, -7 * s); c.bezierCurveTo(12 * s, -16 * s, 18 * s, 0, 0, 12 * s); c.fill(); },
  leaves: (c, p) => { c.beginPath(); c.moveTo(-p.s, 0); c.quadraticCurveTo(0, -p.s * .8, p.s, 0); c.quadraticCurveTo(0, p.s * .8, -p.s, 0); c.fill(); },
  confetti: (c, p) => c.fillRect(-p.s * .5, -p.s * .3, p.s, p.s * .6),
  sparks: (c, p) => { const r = p.s * .6; c.beginPath(); c.moveTo(0, -r); c.quadraticCurveTo(0, 0, r, 0); c.quadraticCurveTo(0, 0, 0, r); c.quadraticCurveTo(0, 0, -r, 0); c.quadraticCurveTo(0, 0, 0, -r); c.fill(); },
  notes: (c, p) => { const s = p.s / 10; c.beginPath(); c.ellipse(-3 * s, 7 * s, 5 * s, 3.6 * s, -.4, 0, PI); c.fill(); c.fillRect(1 * s, -12 * s, 2 * s, 19 * s); c.fillRect(1 * s, -12 * s, 9 * s, 4 * s); },
  coins: (c, p) => { c.beginPath(); c.ellipse(0, 0, p.s * .7 * Math.abs(Math.cos(p.r)) + 1, p.s * .7, 0, 0, PI); c.fill(); }
};
export function run(cv, fx) {
  const kinds = fx.split(' ').filter(k => DRAW[k]), fire = fx.includes('fire'); if (!fx || matchMedia('(prefers-reduced-motion:reduce)').matches) return () => {};
  const c = cv.getContext('2d'); let W, H, on = true, raf = 0, last = 0, wait = 600; const B = [];
  const size = () => { const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); W = r.width; H = r.height; cv.width = W * d; cv.height = H * d; c.setTransform(d, 0, 0, d, 0, 0); };
  size(); const many = kinds.length ? Math.round(Math.min(70, 16 + W / 22)) : 0, P = Array.from({ length: many }, () => born({}, true));
  function born(p, any) { const k = pick(kinds), up = k === 'sparks' || k === 'notes' || k === 'hearts'; return Object.assign(p, { k, up, x: rnd(0, W), y: any ? rnd(0, H) : up ? H + 20 : -20, s: k === 'snow' ? rnd(4, 11) : rnd(8, 15), v: k === 'snow' ? rnd(18, 50) : rnd(26, 62), w: rnd(8, 30), q: rnd(0, PI), r: rnd(0, PI), vr: rnd(-1.6, 1.6), c: k === 'snow' ? '#fff' : pick(COL[k]), a: rnd(.6, 1) }); }
  function burst() { const x = rnd(W * .3, W * .95), y = rnd(H * .1, H * .4), col = pick(['#ffd028', '#ff4b6b', '#7fe3ff', '#8dffb0', '#fff']); for (let i = 0; i < 42; i++) { const a = i / 42 * PI, v = rnd(70, 150); B.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 1, c: i % 3 ? col : '#fff' }); } }
  function step(now) {
    raf = requestAnimationFrame(step); const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; c.clearRect(0, 0, W, H);
    for (const p of P) { p.y += (p.up ? -p.v : p.v) * dt; p.q += dt; p.r += p.vr * dt; if (p.y > H + 24 || p.y < -24) born(p); c.save(); c.globalAlpha = p.a; c.fillStyle = p.c; c.translate(p.x + Math.sin(p.q) * p.w, p.y); if (!/snow|notes|hearts|sparks/.test(p.k)) c.rotate(p.r); DRAW[p.k](c, p); c.restore(); }
    if (fire) { wait -= dt * 1000; if (wait < 0) { burst(); wait = rnd(1300, 3200); } for (let i = B.length; i--;) { const b = B[i]; b.t -= dt * .75; if (b.t <= 0) { B.splice(i, 1); continue; } b.x += b.vx * dt; b.y += b.vy * dt; b.vx *= .975; b.vy = b.vy * .975 + 38 * dt; c.globalAlpha = b.t; c.fillStyle = b.c; c.beginPath(); c.arc(b.x, b.y, 1 + b.t * 1.9, 0, PI); c.fill(); } c.globalAlpha = 1; }
  }
  const go = () => { cancelAnimationFrame(raf); raf = 0; if (on && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(step); } };
  const io = new IntersectionObserver(e => { on = e[0].isIntersecting; go(); }); io.observe(cv); document.addEventListener('visibilitychange', go); addEventListener('resize', size); go();
  return () => { cancelAnimationFrame(raf); io.disconnect(); document.removeEventListener('visibilitychange', go); removeEventListener('resize', size); };
}
