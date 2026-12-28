// Когато отвориш продажбите, попълни тези две стойности и бутонът става „Купи достъп“.
const SALE = { price: '', link: '' };      // например price: '29 € на месец', link: 'https://...'

const EN = document.documentElement.lang === 'en', say = (bg, en) => EN ? en : bg;   // двете страници ползват този файл
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const G = '0,255,90', clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t);

if (SALE.price && SALE.link) {
  $('#price').textContent = SALE.price; $('#buy').textContent = say('Купи достъп', 'Buy access'); $('#buy').href = SALE.link;
  $('#note').textContent = say('Достъпът се дава на потребителското ти име в TradingView.', 'Access is granted to your TradingView username.'); $('.how h3').textContent = say('Как работи', 'How it works');
}

/* ---- Един измислен ден: свещ на 10 минути, от 18:00 до 13:00 в Ню Йорк ---- */
const N = 114, OPEN = 93;
const DAY = (() => {
  let s = 11; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
  const way = [[0, 100], [9, 104], [20, 96], [30, 101], [36, 100], [47, 103], [56, 109], [64, 104], [74, 107], [84, 112], [92, 109.5], [95, 116], [96, 118.6], [97, 115], [100, 109], [102, 110.5], [106, 101], [108, 102], [112, 94.5], [N, 93]];
  const at = i => { const k = way.findIndex(w => w[0] >= i) || 1, [a, p] = way[k - 1], [b, q] = way[k]; return mix(p, q, (i - a) / (b - a)); };
  let last = 100; const out = [];
  for (let i = 0; i < N; i++) {
    const o = last, c = at(i + 1) + (rnd() - .5) * (i > OPEN + 1 && i < 99 ? .4 : 2);
    out.push({ o, c, h: Math.max(o, c) + rnd() * .9 + .1, l: Math.min(o, c) - rnd() * .9 - .1 }); last = c;
  }
  return out;
})();
const hi = (a, b) => Math.max(...DAY.slice(a, b).map(d => d.h)), lo = (a, b) => Math.min(...DAY.slice(a, b).map(d => d.l));
// Имената и отметките са като в индикатора. at е свещта, от която започва линията, from е кога се появява
const peak = (a, b, up) => { const p = up ? hi(a, b) : lo(a, b); return { p, at: DAY.findIndex((d, i) => i >= a && (up ? d.h : d.l) === p) }; };
const pair = (id, bg, en, a, b) => [1, 0].map(up => ({ id: id + 'lh'[up], g: id, name: say(`${bg} ${up ? 'връх' : 'дъно'}`, `${en} ${up ? 'high' : 'low'}`), ...peak(a, b, up), from: b, up }));
const LEVELS = [
  { id: 'pdh', g: 'pd', name: 'PDH', p: 117.2, at: 0, from: 0, up: 1 }, { id: 'pdl', g: 'pd', name: 'PDL', p: 88.5, at: 0, from: 0, up: 0 },
  { id: 'pwh', g: 'pw', name: 'PWH', p: 121.2, at: 0, from: 0, up: 1 }, { id: 'pwl', g: 'pw', name: 'PWL', p: 86.8, at: 0, from: 0, up: 0 },
  ...pair('a', 'Азия', 'Asia', 0, 36), ...pair('l', 'Лондон', 'London', 48, 66), ...pair('p', 'Премаркет', 'Premarket', 60, OPEN),
  ...[['o18', '18:00', 0], ['o0', '00:00', 36], ['o8', '8:30', 87], ['o9', '9:30', OPEN]].map(([id, name, i]) => ({ id, g: id, name, p: DAY[i].o, at: i, from: i, open: 1 })),
];
LEVELS.forEach(l => { const k = DAY.findIndex((d, i) => i >= l.from && (l.up ? d.h > l.p : d.l < l.p)); l.taken = l.open || k < 0 ? Infinity : k; });
const PDH = LEVELS[0], TAKEN = PDH.taken;
const LOW = 86, HIGH = 122, MIDX = N / 2, MIDY = (LOW + HIGH) / 2;
const money = p => (Math.round((19000 + p * 20) * 4) / 4).toFixed(2);
const clock = i => { const m = 18 * 60 + Math.round(i) * 10; return `${Math.floor(m / 60) % 24}:${String(m % 60).padStart(2, '0')}`; };

/* ---- Чертане: същите свещи в 3D и като плоска графика ---- */
class Chart {
  constructor(cv) {
    this.cv = cv; this.c = cv.getContext('2d'); this.sparks = []; this.ring = null;
    this.lv = LEVELS.map(() => 0);            // колко е изтеглена всяка линия
    this.cut = LEVELS.map(() => 0); this.used = 1;   // прибиране на взетите нива и дали се виждат
    this.v = { yaw: 0, pitch: 0, sx: 8, sy: 10, ox: 0, oy: 0, depth: 0, shown: N, labels: 1, grid: 0 };
    new ResizeObserver(() => this.size()).observe(cv); this.size();
  }
  size() {
    const d = Math.min(devicePixelRatio || 1, 2); this.w = this.cv.clientWidth; this.h = this.cv.clientHeight;
    this.cv.width = this.w * d; this.cv.height = this.h * d; this.c.setTransform(d, 0, 0, d, 0, 0); this.dirty = true;
  }
  pt(i, p, z = 0) {
    const v = this.v, X = (i - MIDX) * v.sx, Y = (p - MIDY) * v.sy, f = this.w * .5 + 600;
    const x = X * this.cy + z * this.siy, z1 = z * this.cy - X * this.siy;
    const y = Y * this.cp - z1 * this.sp, z2 = Math.max(-f * .82, Y * this.sp + z1 * this.cp), s = f / (f + z2);
    return [v.ox + x * s, v.oy - y * s, s];
  }
  poly(ps, fill, stroke) {
    const c = this.c; c.beginPath(); ps.forEach((p, k) => k ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.stroke(); }
  }
  line(a, b, col, w) { const c = this.c; c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
  burst(i, p) {
    if (calm) return;
    const [x, y] = this.pt(i, p); this.ring = { x, y, t: 0 };
    for (let k = 0; k < 110; k++) { const a = Math.random() * 6.28, s = 60 + Math.random() * 460; this.sparks.push({ x, y, vx: Math.cos(a) * s * 1.5, vy: Math.sin(a) * s * .8 - 60, t: 0, d: .5 + Math.random() * .9 }); }
  }
  draw(dt, t, grow = null) {
    const { c, v, w, h } = this;
    this.cy = Math.cos(v.yaw); this.siy = Math.sin(v.yaw); this.cp = Math.cos(v.pitch); this.sp = Math.sin(v.pitch);
    c.clearRect(0, 0, w, h);
    const D = v.depth;
    if (v.grid > .02) {
      for (let i = -30; i <= N + 30; i += 6) this.line(this.pt(i, LOW, -260), this.pt(i, LOW, 420), `rgba(${G},${.13 * v.grid})`, 1);
      for (let z = -260; z <= 420; z += 68) this.line(this.pt(-30, LOW, z), this.pt(N + 30, LOW, z), `rgba(${G},${.13 * v.grid})`, 1);
    }
    const n = Math.min(N, v.shown), full = Math.floor(n);
    // Свещи, от далечните към близките
    for (let i = 0; i < Math.min(N, Math.ceil(n)); i++) {
      const d = DAY[i], k = i === full ? n - full : 1, g = grow ? grow(i) : 1; if (g <= 0) continue;
      const base = grow ? LOW : d.o, q = p => grow ? mix(base, p, g) : mix(base, p, k);
      const o = q(d.o), cl = q(d.c), up = d.c >= d.o, a = i + .16, b = i + .84, top = Math.max(o, cl), bot = Math.min(o, cl, top - .12), z = D * .5;
      this.line(this.pt(i + .5, q(d.h), z), this.pt(i + .5, q(d.l), z), up ? `rgb(${G})` : '#b9d3c3', 1.3 * this.pt(i, d.c)[2]);
      const P = (x, y, zz) => this.pt(x, y, zz), F = [P(a, top, 0), P(b, top, 0), P(b, bot, 0), P(a, bot, 0)];
      if (D > 1) {
        const R = [P(a, top, D), P(b, top, D), P(b, bot, D), P(a, bot, D)];
        this.poly([R[0], F[0], F[3], R[3]], up ? '#007a2b' : '#0b1c12', up ? null : '#3d5a49');
        this.poly([F[1], R[1], R[2], F[2]], up ? '#007a2b' : '#0b1c12', up ? null : '#3d5a49');
        this.poly([R[0], R[1], F[1], F[0]], up ? '#9dffc0' : '#35503f');
      }
      c.lineWidth = 1.2; this.poly(F, up ? `rgb(${G})` : '#07130b', up ? null : '#b9d3c3');
    }
    // Нива: взетото ниво се прибира до свещта, която го е взела, и става на точки
    const tags = [];
    LEVELS.forEach((l, j) => {
      const e = this.lv[j]; if (e < .01) return;
      const taken = n > l.taken + .6; this.cut[j] = calm ? +taken : clamp(this.cut[j] + (taken ? dt : -dt) * 1.8);
      const cut = ease(this.cut[j]), show = taken ? 1 - cut * (1 - this.used) : 1; if (show < .02) return;
      const end = mix(l.at, mix(N + (D > 1 ? 14 : 1), Math.min(l.taken, N) + .5, cut), ease(e)), a = this.pt(l.at, l.p), b = this.pt(end, l.p), dim = taken ? .7 : 1;
      c.globalAlpha = show;
      if (D > 1) this.poly([this.pt(l.at, l.p, -D * .6), this.pt(end, l.p, -D * .6), this.pt(end, l.p, D * 2), this.pt(l.at, l.p, D * 2)], `rgba(${G},${.09 * dim})`);
      c.setLineDash(taken ? [2, 5] : l.open ? [8, 6] : []);
      if (!taken && !l.open) { this.line(a, b, `rgba(${G},.13)`, 9); this.line(a, b, `rgba(${G},.25)`, 4); }
      this.line(a, b, l.open ? 'rgba(234,255,241,.75)' : `rgba(${G},${dim})`, taken ? 1.8 : 1.4); c.setLineDash([]); c.globalAlpha = 1;
      if (!calm && !taken && !l.open && e > .98) {   // светлинка пробягва по нивото
        const u = (t * .16 + j * .23) % 1, m = this.pt(mix(l.at, end, u), l.p); c.fillStyle = '#fff'; c.fillRect(m[0] - 9, m[1] - 1, 18, 2);
      }
      if (v.labels > .05 && !taken) tags.push({ y: b[1], y0: b[1], x: b[0], l, e });
    });
    // Етикетите се разместват, за да не се застъпват
    tags.sort((a, b) => a.y - b.y); for (let k = 1; k < tags.length; k++) tags[k].y = Math.max(tags[k].y, tags[k - 1].y + 19);
    for (let k = tags.length - 1, m = h - 14; k >= 0; k--, m -= 19) tags[k].y = Math.min(tags[k].y, m);
    c.font = `500 ${w < 700 ? 12 : 13}px Golos, sans-serif`; c.textBaseline = 'middle';
    tags.forEach(g => {
      c.globalAlpha = v.labels * clamp(g.e * 2 - 1); this.line([g.x, g.y0], [g.x + 9, g.y], `rgba(${G},.5)`, 1);
      c.fillStyle = g.l.open ? '#eafff1' : `rgb(${G})`; c.fillText(g.l.name, g.x + 13, g.y); c.globalAlpha = 1;
    });
    // Искри, когато ликвидността е взета
    if (this.ring) { const r = this.ring; r.t += dt; const k = r.t / 1.1; if (k >= 1) this.ring = null; else for (const m of [1, .62]) { c.strokeStyle = `rgba(${G},${(1 - k) * m})`; c.lineWidth = 3 * (1 - k) + .5; c.beginPath(); c.ellipse(r.x, r.y, 420 * m * Math.sqrt(k), 420 * m * Math.sqrt(k), 0, 0, 6.29); c.stroke(); } }
    this.sparks = this.sparks.filter(s => (s.t += dt) < s.d);
    this.sparks.forEach(s => { s.vy += 420 * dt; s.x += s.vx * dt; s.y += s.vy * dt; c.fillStyle = `rgba(170,255,200,${1 - s.t / s.d})`; const z = 3.4 * (1 - s.t / s.d) + .6; c.fillRect(s.x, s.y, z, z); });
  }
}

/* ---- Таблицата: буквите се превъртат до новата стойност ---- */
const ABC = say('АБВГДЕЖЗИКЛМНОПРСТУФХЦЧШЯ0123456789', 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789');
function flip(el, to) {
  if (el.dataset.v === to) return; el.dataset.v = to; clearInterval(el.tm);
  if (calm) { el.textContent = to; return; }
  let k = 0; el.tm = setInterval(() => { k++; const n = Math.floor(k / 1.6);
    el.textContent = [...to].map((ch, i) => i < n || ch === ' ' ? ch : ABC[Math.random() * ABC.length | 0]).join(''); if (n >= to.length) clearInterval(el.tm); }, 32);
}
// Останалите условия в примера са 0. Прагът за посока е 4 точки, както е по подразбиране в индикатора
const no = say('Няма', 'None'), flatBias = say('НЕУТРАЛНО', 'NEUTRAL'), swept = say('PDH, върна се', 'PDH, reclaimed');
const ROWS = [
  { liq: no, liqP: '0', dp: no, dpP: '0', tgt: no, dir: flatBias, sum: '-2' },
  { liq: no, liqP: '0', dp: no, dpP: '0', tgt: '9:30', dir: flatBias, sum: '-2' },
  { liq: swept, liqP: '-1', dp: no, dpP: '0', tgt: '9:30', dir: flatBias, sum: '-3' },
  { liq: swept, liqP: '-1', dp: 'NY Reversal', dpP: '-1', tgt: 'PDL', dir: say('ШОРТ', 'SHORT'), sum: '-4' },
];

/* ---- Голямата сцена ---- */
const sceneEl = $('#scene'), scene = new Chart(sceneEl), story = $('.story'), side = $('.side'), steps = $$('.steps li'), bias = $('.bias');
let mx = 0, my = 0, smx = 0, smy = 0, shown = N, step = -1, born = performance.now();
addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; }, { passive: true });
function setStep(k) {
  if (k === step) return; step = k;
  steps.forEach((s, i) => s.classList.toggle('on', i === k));
  $$('[data-k]', bias).forEach(td => flip(td, ROWS[k][td.dataset.k])); bias.classList.toggle('set', k === 3);
}
setStep(0);
function frameScene(dt, t) {
  const vh = innerHeight, top = story.getBoundingClientRect().top;
  const fall = ease(clamp((vh - top) / vh)), flat = calm ? (fall > .5 ? 1 : 0) : fall;   // 0 = 3D град, 1 = плоска графика
  const p = clamp(-top / (story.offsetHeight - vh));
  const { w, h, v } = scene, tall = w <= 860;
  smx += (mx - smx) * Math.min(1, dt * 4); smy += (my - smy) * Math.min(1, dt * 4);
  // Плоската графика стои вдясно от текста, на телефон над него
  const x0 = tall ? w * .05 : w * .37 + 20, x1 = tall ? w - 136 : w - 200, y0 = tall ? 74 : 90, y1 = tall ? h * .5 : h - 70;
  const fx = (x1 - x0) / N, fy = (y1 - y0) / (HIGH - LOW), idle = calm ? 0 : Math.sin(t * .25) * .05;
  v.yaw = mix(tall ? .86 : .74, 0, flat) + (idle + smx * .16) * (1 - flat);
  v.pitch = mix(tall ? -.34 : -.3, 0, flat) - smy * .1 * (1 - flat);
  v.sx = mix(tall ? 4.6 : w * .0068, fx, flat); v.sy = mix(tall ? h * .0095 : h * .0165, fy, flat);
  v.ox = mix(tall ? w * .46 : w * .6, (x0 + x1) / 2, flat); v.oy = mix(tall ? h * .33 : h * .46, (y0 + y1) / 2, flat);
  v.depth = (tall ? 14 : 26) * (1 - flat); v.grid = 1 - flat; v.labels = clamp(flat * 3 - 2);
  // Денят се връща назад, после се разиграва със скрола
  const key = [[0, 40], [.16, 88], [.27, 92], [.42, TAKEN - .2], [.52, TAKEN + 1.6], [.66, TAKEN + 2.4], [.9, N], [1, N]];
  let k = key.findIndex(a => a[0] >= p); k = Math.max(1, k); const [a, m] = key[k - 1], [b, q] = key[k];
  const want = top > 0 ? mix(N, 40, ease(clamp((flat - .25) / .75))) : mix(m, q, (p - a) / (b - a)), was = shown;
  shown += (want - shown) * (calm ? 1 : Math.min(1, dt * 9)); v.shown = shown;
  if (flat > .98 && was < TAKEN + .55 && shown >= TAKEN + .55) scene.burst(TAKEN + .5, PDH.p);
  LEVELS.forEach((l, i) => {
    const on = flat < .3 ? ['pdh', 'pdl', 'al'].includes(l.id) : shown > l.from && ['pd', 'a', 'l', 'p', 'o9'].includes(l.g);
    scene.lv[i] = calm ? +on : clamp(scene.lv[i] + (on ? dt : -dt * 2) * 1.4);
  });
  setStep(p < .25 ? 0 : p < .43 ? 1 : p < .68 ? 2 : 3); side.classList.toggle('in', flat > .8);
  const age = (performance.now() - born) / 1000, grow = calm || age > 3.2 || flat > .05 ? null : i => { const u = clamp((age - .2 - i * .015) / .9); return 1 - Math.pow(1 - u, 4); };
  scene.draw(dt, t, grow);
  // Текстът в началото остава четим върху свещите
  if (flat < 1) { const c = scene.c, g = tall ? c.createLinearGradient(0, h * .35, 0, h * .72) : c.createLinearGradient(0, 0, w * .66, 0); g.addColorStop(tall ? 1 : 0, `rgba(0,0,0,${.88 * (1 - flat)})`); g.addColorStop(tall ? 0 : 1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }
}

/* ---- Пробвай отметките ---- */
const demo = new Chart($('#demo')), on = new Set(['pd', 'l', 'o9', 'used']), box = $('.switches');
[['pd', 'Предишен ден', 'Previous day'], ['pw', 'Предишна седмица', 'Previous week'], ['a', 'Азия', 'Asia'], ['l', 'Лондон', 'London'], ['p', 'Премаркет', 'Premarket'],
  ['o18', '18:00', '18:00'], ['o0', '00:00', '00:00'], ['o8', '8:30', '8:30'], ['o9', '9:30', '9:30'], ['used', 'Взетите нива', 'Swept levels']].forEach(([id, bg, en]) => {
  const el = document.createElement('label'); el.innerHTML = `<span>${say(bg, en)}</span><input type="checkbox" role="switch"${on.has(id) ? ' checked' : ''}>`;
  $('input', el).addEventListener('change', e => e.target.checked ? on.add(id) : on.delete(id)); box.append(el);
});
let cur = null, birth = 0;
$('.screen').addEventListener('pointermove', e => { const r = demo.cv.getBoundingClientRect(); cur = [e.clientX - r.left, e.clientY - r.top]; });
$('.screen').addEventListener('pointerleave', () => { cur = null; });
function frameDemo(dt, t) {
  const { w, h, v, c } = demo, right = w < 700 ? 132 : 190, x0 = 16, y0 = 20, y1 = h - 34;
  v.sx = (w - right - x0) / N; v.sy = (y1 - y0) / (HIGH - LOW); v.ox = (x0 + w - right) / 2; v.oy = (y0 + y1) / 2;
  birth = calm ? N : Math.min(N, birth + dt * 62); v.shown = birth;
  LEVELS.forEach((l, i) => { const y = on.has(l.g) && birth > l.from; demo.lv[i] = calm ? +y : clamp(demo.lv[i] + (y ? dt * 1.9 : -dt * 3.4)); });
  demo.used = calm ? +on.has('used') : clamp(demo.used + (on.has('used') ? dt : -dt) * 3);
  demo.draw(dt, t);
  c.fillStyle = '#9db8a7'; c.font = '12px Golos, sans-serif'; c.textAlign = 'center';
  for (const i of w < 700 ? [6, 36, 66, 93] : [6, 21, 36, 51, 66, 81, 93, 108]) c.fillText(clock(i), demo.pt(i, LOW)[0], h - 14); c.textAlign = 'left';
  if (cur && cur[0] < w - right && cur[1] < y1) {
    const [x, y] = cur, i = clamp(Math.floor((x - x0) / v.sx), 0, N - 1), pr = MIDY + (v.oy - y) / v.sy;
    c.setLineDash([3, 5]); demo.line([x, 0], [x, y1], 'rgba(234,255,241,.6)', 1); demo.line([0, y], [w - right, y], 'rgba(234,255,241,.6)', 1); c.setLineDash([]);
    const tx = `${clock(i)}  ${money(pr)}`, tw = c.measureText(tx).width + 18, bx = Math.min(x + 12, w - right - tw), by = Math.max(4, y - 36);
    c.fillStyle = '#eafff1'; c.fillRect(bx, by, tw, 26); c.fillStyle = '#000'; c.fillText(tx, bx + 9, by + 14);
  }
}

/* ---- Дъжд от свещи зад достъпа, ръката ги разбутва ---- */
const rain = new Chart($('#rain')); let drops = [], rx = -999, ry = -999;
$('.access').addEventListener('pointermove', e => { const r = rain.cv.getBoundingClientRect(); rx = e.clientX - r.left; ry = e.clientY - r.top; });
function frameRain(dt) {
  const { c, w, h } = rain, want = Math.round(w / 16); c.clearRect(0, 0, w, h);
  while (drops.length < want) drops.push({ x: Math.random(), y: Math.random() * 1.2 - .1, l: 14 + Math.random() * 60, s: 20 + Math.random() * 70, u: Math.random() > .45, px: 0 });
  drops.length = want;
  drops.forEach(d => {
    d.y += (d.u ? -1 : 1) * d.s * dt / h * (calm ? 0 : 1); if (d.y < -.15) d.y = 1.1; if (d.y > 1.15) d.y = -.1;
    const x = d.x * w, y = d.y * h, gx = x - rx, near = clamp(1 - Math.hypot(gx, y - ry) / 200); d.px += (Math.sign(gx || 1) * near * 90 - d.px) * Math.min(1, dt * 6);
    c.globalAlpha = .16 + near * .7; c.fillStyle = c.strokeStyle = d.u ? `rgb(${G})` : '#b9d3c3'; c.lineWidth = 1;
    c.fillRect(x + d.px + 3.5, y - 12, 1, d.l + 24); d.u ? c.fillRect(x + d.px, y, 8, d.l) : (c.clearRect(x + d.px, y, 8, d.l), c.strokeRect(x + d.px + .5, y, 7, d.l));
  }); c.globalAlpha = 1;
}

/* ---- Рисува се само това, което е на екрана ---- */
const live = new Set(), jobs = new Map([[scene.cv, frameScene], [demo.cv, frameDemo], [rain.cv, frameRain]]);
const eye = new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? live.add(e.target) : live.delete(e.target)));
jobs.forEach((_, cv) => eye.observe(cv));
let prev = performance.now();
requestAnimationFrame(function loop(now) {
  const dt = Math.min(.05, (now - prev) / 1000); prev = now;
  live.forEach(cv => jobs.get(cv)(dt, now / 1000)); requestAnimationFrame(loop);
});
