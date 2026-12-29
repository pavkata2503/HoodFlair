import * as C from '../core.js?v=2';
const { h, $, pct, usd, tone, plain, pad, iso } = C;
let kind = 'live', span = 'all', anim = true;
const NS = 'http://www.w3.org/2000/svg';
const s = (t, a, txt) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); if (txt != null) e.textContent = txt; return e; };
const monthName = k => `${C.MONTHS[+k.slice(5) - 1]} ${k.slice(0, 4)}`;

function ticks(lo, hi) {
  const raw = (hi - lo) / 4 || 1, p = 10 ** Math.floor(Math.log10(raw)), st = [1, 2, 5, 10].map(x => x * p).find(x => x >= raw), out = [];
  for (let v = Math.floor(lo / st) * st; v < hi + st * .999; v += st) out.push(+v.toFixed(6)); return out;
}
/* Обща рамка: оси, решетка, показалец. На клавиатура се движи със стрелките. */
function frame(box, label, pts, lo, hi, band, draw, tip) {
  const W = Math.max(280, box.clientWidth), H = W < 520 ? 240 : 320, L = 54, R = 16, T = 14, B = 30, tk = ticks(lo, hi), a = tk[0], b = tk.at(-1);
  const X = band ? i => L + (W - L - R) * (i + .5) / pts.length : i => L + (W - L - R) * (pts.length < 2 ? .5 : i / (pts.length - 1)), Y = v => T + (H - T - B) * (1 - (v - a) / (b - a));
  const g = s('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': label, tabindex: 0 });
  for (const v of tk) g.append(s('line', { x1: L, x2: W - R, y1: Y(v), y2: Y(v), class: v === 0 ? 'zero' : 'gridl' }), s('text', { x: L - 8, y: Y(v) + 4, 'text-anchor': 'end' }, pct(v)));
  const cap = Math.max(1, Math.floor((W - L - R) / 86)), step = Math.max(1, Math.ceil(pts.length / cap));
  pts.forEach((p, i) => { if (i % step === 0) g.append(s('text', { x: X(i), y: H - 8, 'text-anchor': !band && i === 0 && pts.length > 1 ? 'start' : !band && i === pts.length - 1 && i ? 'end' : 'middle' }, p.short)); });
  draw(g, X, Y, (W - L - R) / pts.length);
  const cross = s('line', { y1: T, y2: H - B, class: 'cross', visibility: 'hidden' }), dot = s('circle', { r: 5, class: 'dot', visibility: 'hidden' }); if (!band) g.append(cross, dot);
  const t = h('div', { class: 'tip', hidden: true }); let cur = pts.length - 1;
  const show = i => { cur = i; t.replaceChildren(...tip(pts[i])); t.hidden = false; const x = X(i); t.style.left = Math.min(Math.max(x, 90), W - 90) + 'px'; t.style.top = Math.max(0, Y(Math.max(pts[i].v, 0)) - 12) + 'px';
    for (const e of [cross, dot]) e.setAttribute('visibility', 'visible'); cross.setAttribute('x1', x); cross.setAttribute('x2', x); dot.setAttribute('cx', x); dot.setAttribute('cy', Y(pts[i].v)); g.querySelectorAll('.bar').forEach((q, j) => q.classList.toggle('dim', j !== i)); };
  const hide = () => { t.hidden = true; for (const e of [cross, dot]) e.setAttribute('visibility', 'hidden'); g.querySelectorAll('.bar').forEach(q => q.classList.remove('dim')); };
  g.addEventListener('pointermove', e => { const x = e.clientX - g.getBoundingClientRect().left; let n = 0; pts.forEach((_, i) => { if (Math.abs(X(i) - x) < Math.abs(X(n) - x)) n = i; }); show(n); });
  g.addEventListener('pointerleave', hide); g.addEventListener('focus', () => { if (g.matches(':focus-visible')) show(cur); }); g.addEventListener('blur', hide);
  g.addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); show(Math.min(pts.length - 1, Math.max(0, cur + d))); } });
  g.classList.toggle('anim', anim); box.replaceChildren(g, t);
}
function curve(box, rows) {
  const days = new Map(); for (const t of C.counted(rows)) { const k = t.date.slice(0, 10); days.set(k, (days.get(k) || 0) + (t.pct || 0)); }
  let v = 0; const pts = [...days].map(([k, d]) => ({ k, d, v: v += d, short: `${+k.slice(8)}.${k.slice(5, 7)}` })), vs = pts.map(p => p.v);
  frame(box, `Натрупан PNL, накрая ${pct(v)}`, pts, Math.min(0, ...vs), Math.max(0, ...vs), false, (g, X, Y) => {
    if (pts.length > 1) g.append(s('path', { class: 'area', d: `M${X(0)},${Y(0)}` + pts.map((p, i) => `L${X(i)},${Y(p.v)}`).join('') + `L${X(pts.length - 1)},${Y(0)}Z` }), s('path', { class: 'line', pathLength: 1, d: pts.map((p, i) => `${i ? 'L' : 'M'}${X(i)},${Y(p.v)}`).join('') }));
    const e = pts.length - 1; g.append(s('circle', { cx: X(e), cy: Y(pts[e].v), r: 4, class: 'end' }));
  }, p => [h('b', {}, pct(p.v)), h('span', {}, C.niceDate(p.k)), h('span', {}, `за деня ${pct(p.d)}`)]);
}
function bars(box, months) {
  const vs = months.map(m => m.pnl), pts = months.map(m => ({ ...m, v: m.pnl, short: `${m.name.slice(5)}.${m.name.slice(2, 4)}` }));
  frame(box, 'PNL по месеци', pts, Math.min(0, ...vs), Math.max(0, ...vs), true, (g, X, Y, w) => pts.forEach((p, i) => {
    const bw = Math.min(24, w - 2), y0 = Y(0), y1 = Y(p.v), up = p.v >= 0, r = Math.min(4, Math.abs(y1 - y0), bw / 2), x = X(i) - bw / 2, k = up ? 1 : -1;
    const q = s('path', { class: 'bar ' + tone(p.v), d: `M${x},${y0}V${y1 + r * k}Q${x},${y1} ${x + r},${y1}H${x + bw - r}Q${x + bw},${y1} ${x + bw},${y1 + r * k}V${y0}Z` }); q.style.transformOrigin = `${X(i)}px ${y0}px`; q.style.animationDelay = i * 60 + 'ms'; g.append(q);
    if (pts.length <= 12) g.append(s('text', { x: X(i), y: up ? y1 - 6 : y1 + 16, 'text-anchor': 'middle', class: 'val' }, pct(p.v, 1)));
  }), p => [h('b', {}, pct(p.v)), h('span', {}, monthName(p.name)), h('span', {}, `${p.n} трейда, Win Rate ${plain(p.rate, 0)}%`)]);
}
function slice() {
  const all = C.trades(kind), d = new Date();
  if (span === 'all') return all;
  if (span === 'month') return all.filter(t => t.date.startsWith(`${d.getFullYear()}-${pad(d.getMonth() + 1)}`));
  if (span === '90') { d.setDate(d.getDate() - 89); const k = iso(d); return all.filter(t => t.date >= k); }
  return all.filter(t => t.date.startsWith(span));
}
let redraw = () => {};
function render() {
  const years = [...new Set(C.trades(kind).map(t => t.date.slice(0, 4)))].sort().reverse(), sel = $('#span');
  if (/^\d{4}$/.test(span) && !years.includes(span)) span = 'all';
  sel.replaceChildren(...[['all', 'Всичко'], ['month', 'Този месец'], ['90', 'Последните 90 дни'], ...years.map(y => [y, y])].map(([v, t]) => h('option', { value: v }, t))); sel.value = span; $('#kind').value = kind;
  const rows = slice(), z = C.summary(rows), out = $('#stats');
  if (!z.n) { redraw = () => {}; return out.replaceChildren(h('p', { class: 'none big' }, 'Няма трейдове за този период. ', h('a', { href: '../' }, 'Добави трейд'))); }
  const tile = (l, v, sub, c = '') => h('div', { class: 'tile' }, h('dt', {}, l), h('dd', { class: c }, v), sub && h('dd', { class: 'sub' }, sub));
  const months = C.group(rows, t => t.date.slice(0, 7)).sort((a, b) => a.name < b.name ? -1 : 1), big = (a, b) => b.pnl - a.pnl;
  const c1 = h('div', { class: 'plot' }), c2 = h('div', { class: 'plot' });
  const hero = h('p', { class: 'hero ' + tone(z.pnl) }, pct(z.pnl)); if (anim) C.countUp(hero, 0, z.pnl, pct);
  out.replaceChildren(
    h('div', { class: 'head' }, h('div', {}, h('h2', {}, 'Натрупан PNL'), hero, z.usd != null && h('p', { class: 'sub' }, usd(z.usd))), c1),
    h('dl', { class: 'tiles' }, tile('Win Rate', plain(z.rate, 1) + '%', `${z.wins} Win, ${z.losses} Loss, ${z.be} BE`), tile('Трейдове', String(z.n)), tile('Profit Factor', z.pf == null ? '–' : plain(z.pf), z.pf == null ? 'още няма загуба' : ''), tile('Средна печалба', pct(z.avgWin), '', tone(z.avgWin)), tile('Средна загуба', pct(z.avgLoss), '', tone(z.avgLoss)), tile('Средно на трейд', pct(z.exp), '', tone(z.exp)), tile('Най-голям спад', pct(z.dd), 'от върха на кривата', tone(z.dd))),
    h('section', {}, h('h2', {}, 'По месеци'), c2),
    h('h2', { class: 'cut' }, 'Trade Summary'),
    h('div', { class: 'grid' },
      C.table('Months', months.toReversed().map(m => ({ ...m, name: monthName(m.name) })), 'Месец'),
      C.table('Quarterly', C.group(rows, t => `${t.date.slice(0, 4)} Q${Math.ceil(+t.date.slice(5, 7) / 3)}`).sort((a, b) => a.name < b.name ? 1 : -1), 'Тримесечие'),
      C.table('Years', C.group(rows, t => t.date.slice(0, 4)).sort((a, b) => b.name - a.name), 'Година'),
      ...[['Symbols', 'symbol'], ['Strategy', 'strategy'], ['RR', 'rr'], ['Session', 'session'], ['MMXM Model', 'mmxm'], ['HTF Confluences', 'htf'], ['LTF Confluences', 'ltf'], ['DOL (Liquidity)', 'dol']].map(([t, k]) => C.table(t, C.group(rows, x => x[k]).sort(big)))),
    h('p', { class: 'note' }, 'PNL% се събира трейд по трейд, както в Notion. Win Rate е печелившите спрямо всички трейдове, заедно с BE. No Trade не влиза в сметките. Трейд с няколко потвърждения се брои във всяко от тях.'));
  redraw = () => { curve(c1, rows); bars(c2, months); }; redraw(); out.classList.toggle('enter', anim); anim = false;
}
$('#span').onchange = e => { span = e.target.value; anim = true; render(); };
$('#kind').onchange = e => { kind = e.target.value; anim = true; render(); };
let w = innerWidth, tm; addEventListener('resize', () => { if (innerWidth !== w) { w = innerWidth; clearTimeout(tm); tm = setTimeout(() => redraw(), 120); } });
C.start(render);
