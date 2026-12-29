import * as C from './core.js?v=2';
const { h, $, S, list, LABEL, field, pct, usd, tone, pad, iso } = C;
const now = new Date();
let ym = [now.getFullYear(), now.getMonth()], view = 'calendar', kind = 'live', query = '';
const title = t => t.title || t.symbol || t.strategy || (t.result === 'No Trade' ? 'No Trade' : 'Трейд');

/* ---------- Календар ---------- */
let enter = 1, lastSum = 0, fresh = null; // enter: посока на влизане на месеца, 0 = без анимация
const word = n => `${n} ${n === 1 ? 'трейд' : 'трейда'}`;

/* Месецът като свещи: всеки ден отваря там, където е затворил предишният */
function candles(y, m, byDay) {
  const days = new Date(y, m + 1, 0).getDate(), W = 1000, H = 190, step = W / days, out = [];
  let eq = 0, lo = 0, hi = 0;
  for (let d = 1; d <= days; d++) {
    const k = `${y}-${pad(m + 1)}-${pad(d)}`, rows = C.counted(byDay.get(k) || []); if (!rows.length) continue;
    const o = eq; let a = eq, b = eq; for (const t of rows) { eq += t.pct || 0; a = Math.min(a, eq); b = Math.max(b, eq); }
    out.push({ d, k, o, c: eq, a, b }); lo = Math.min(lo, a); hi = Math.max(hi, b);
  }
  if (!out.length) return C.ghost();
  const Y = v => 14 + (H - 28) * (1 - (v - lo) / ((hi - lo) || 1)), X = d => (d - .5) * step;
  const g = C.svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'candles', role: 'img', 'aria-label': `Натрупан PNL за месеца: ${pct(eq)}`, preserveAspectRatio: 'none' });
  g.append(C.svg('line', { x1: 0, x2: W, y1: Y(0), y2: Y(0), class: 'base' }));
  out.forEach((q, i) => {
    const x = X(q.d), cls = tone(q.c - q.o), del = i * 70;
    if (out[i + 1]) g.append(C.svg('line', { x1: x, x2: X(out[i + 1].d), y1: Y(q.c), y2: Y(q.c), class: 'link-l' }));
    const e = C.svg('g', { class: 'cd ' + cls, 'data-k': q.k }), top = Math.min(Y(q.o), Y(q.c)), ht = Math.max(3, Math.abs(Y(q.o) - Y(q.c)));
    e.append(C.svg('line', { x1: x, x2: x, y1: Y(q.b), y2: Y(q.a) }), C.svg('rect', { x: x - step * .31, width: step * .62, y: top, height: ht, rx: 3 }));
    e.style.transformOrigin = `${x}px ${Y(q.o)}px`; e.style.animationDelay = del + 'ms'; g.append(e);
  });
  return g;
}
function calendar() {
  const [y, m] = ym, all = C.trades(kind), key = `${y}-${pad(m + 1)}`, inMonth = all.filter(t => t.date.startsWith(key));
  const byDay = new Map(); for (const t of all) { const k = t.date.slice(0, 10); byDay.has(k) ? byDay.get(k).push(t) : byDay.set(k, [t]); }
  const sum = C.summary(inMonth), first = new Date(y, m, 1), lead = (first.getDay() + 6) % 7, today = iso(new Date());
  const weeks = Math.ceil((lead + new Date(y, m + 1, 0).getDate()) / 7);
  const total = k => C.counted(byDay.get(k) || []).reduce((a, t) => a + (t.pct || 0), 0);
  const cells = Array.from({ length: weeks * 7 }, (_, i) => new Date(y, m, 1 - lead + i)), max = Math.max(1, ...cells.map(d => Math.abs(total(iso(d)))));
  const go = n => { const d = n ? new Date(y, m + n, 1) : new Date(), next = [d.getFullYear(), d.getMonth()]; enter = Math.sign((next[0] - y) * 12 + next[1] - m); ym = next; render(); };
  const box = h('div', { class: 'cal' + (enter ? ' enter' : '') }); box.style.setProperty('--from', enter * 46 + 'px');
  const strip = candles(y, m, byDay), lit = (k, on) => strip.querySelector(`[data-k="${k}"]`)?.classList.toggle('lit', on);
  box.append(...['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'нд', 'седмица'].map(d => h('div', { class: 'dow' + (d === 'седмица' ? ' wk' : '') }, d)));
  cells.forEach((d, i) => {
    const k = iso(d), rows = byDay.get(k) || [], n = C.counted(rows).length, v = total(k), fill = h('i', { class: 'fill', 'aria-hidden': 'true' });
    fill.style.height = n && v ? 22 + Math.abs(v) / max * 78 + '%' : 0;
    const c = h('div', { class: 'day' + (d.getMonth() !== m ? ' out' : '') + (k === today ? ' today' : '') + (i % 7 > 4 ? ' we' : '') + (n ? ' has-' + tone(v) : '') + (k === fresh ? ' fresh' : ''), onpointerenter: () => lit(k, true), onpointerleave: () => lit(k, false) }, fill,
      h('button', { class: 'dnum', 'aria-label': `Нов трейд на ${C.niceDate(k)}`, onclick: () => edit(null, k) }, String(d.getDate())),
      n > 0 && h('b', { class: 'tot ' + tone(v) }, pct(v)),
      rows.map(t => h('button', { class: 'chip' + (rows.length === 1 && n ? ' one' : ''), onclick: () => edit(t) }, h('span', {}, title(t)), h('b', { class: tone(t.pct) }, t.result === 'No Trade' ? 'NT' : pct(t.pct)))));
    c.style.setProperty('--d', (i % 7) * 32 + Math.floor(i / 7) * 45 + 'ms'); box.append(c);
    if (i % 7 === 6) {
      const wk = cells.slice(i - 6, i + 1).flatMap(x => C.counted(byDay.get(iso(x)) || [])), s = wk.reduce((a, t) => a + (t.pct || 0), 0);
      const w = h('div', { class: 'week' }, wk.length ? [h('b', { class: tone(s) }, pct(s)), h('small', {}, word(wk.length))] : h('small', {}, '–')); w.style.setProperty('--d', 230 + Math.floor(i / 7) * 45 + 'ms'); box.append(w);
    }
  });
  /* Светлината следва мишката и осветява ръбовете на съседните дни */
  box.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; for (const c of box.querySelectorAll('.day')) { const r = c.getBoundingClientRect(); c.style.setProperty('--mx', e.clientX - r.left + 'px'); c.style.setProperty('--my', e.clientY - r.top + 'px'); } });
  const big = h('p', { class: 'mpnl ' + tone(sum.pnl) }, sum.n ? pct(sum.pnl) : '0%');
  if (enter && sum.n) C.countUp(big, lastSum, sum.pnl, pct); lastSum = sum.pnl;
  const node = h('div', {},
    h('div', { class: 'month' + (enter ? ' enter' : '') },
      h('div', { class: 'mleft' }, h('h2', { 'aria-live': 'polite' }, C.MONTHS[m], ' ', h('span', {}, String(y))), big,
        h('p', { class: 'sum' }, sum.n ? `${word(sum.n)}, Win Rate ${C.plain(sum.rate, 0)}%` : 'Още няма трейдове този месец'),
        h('div', { class: 'steps' }, h('button', { class: 'sq', 'aria-label': 'Предишен месец', onclick: () => go(-1) }, '←'), h('button', { class: 'btn2', onclick: () => go(0) }, 'Днес'), h('button', { class: 'sq', 'aria-label': 'Следващ месец', onclick: () => go(1) }, '→'))),
      h('div', { class: 'strip' }, strip)), box);
  enter = 0; fresh = null; return node;
}

/* ---------- Таблица ---------- */
function allTrades() {
  const rows = C.trades(kind).reverse(), q = query.toLowerCase();
  const hit = rows.filter(t => !q || [t.title, t.symbol, t.strategy, t.session, t.mmxm, t.result, t.dir, t.mgmt, t.lessons, ...t.htf, ...t.ltf].join(' ').toLowerCase().includes(q));
  const body = h('div', {}, hit.length ? h('div', { class: 'scroll', tabIndex: 0, role: 'region', 'aria-label': 'Всички трейдове' }, h('table', { class: 'all' },
    h('thead', {}, h('tr', {}, ['Дата', 'Заглавие', 'Символ', 'Посока', 'Резултат', 'PNL%', 'PNL $', 'Сесия', 'Стратегия', 'RR'].map(x => h('th', { scope: 'col' }, x)))),
    h('tbody', {}, hit.map(t => h('tr', { onclick: () => edit(t) }, h('td', {}, C.niceDate(t.date), t.date[10] ? h('small', {}, ' ' + t.date.slice(11)) : ''), h('th', { scope: 'row' }, h('button', { class: 'link', onclick: e => { e.stopPropagation(); edit(t); } }, title(t))), h('td', {}, t.symbol || '–'), h('td', {}, t.dir ? (t.dir === 'Long' ? '↑ Long' : '↓ Short') : '–'), h('td', {}, t.result || '–'), h('td', { class: tone(t.pct) }, pct(t.pct)), h('td', { class: tone(t.usd) }, usd(t.usd)), h('td', {}, t.session || '–'), h('td', {}, t.strategy || '–'), h('td', {}, t.rr || '–'))))))
    : h('p', { class: 'none big' }, rows.length ? 'Няма трейд с такъв текст.' : kind === 'back' ? 'Още няма трейдове от бектест.' : 'Още няма трейдове. Добави първия с „Нов трейд“.'));
  return body;
}

/* ---------- Trade System ---------- */
function system() {
  const all = C.trades('live'), big = (a, b) => b.pnl - a.pnl;
  const ta = h('textarea', { rows: 10, id: 'rules', placeholder: 'Правила за вход, риск и излизане' }); ta.value = S.data.settings.rules;
  const f = C.runForm(h('form', { class: 'rules' }, field('Моите правила', ta), h('button', { class: 'btn go' }, 'Запази правилата')), async () => { S.data.settings.rules = ta.value; C.touchSettings(); await C.save(); });
  return h('div', {}, f, h('div', { class: 'grid' }, C.table('Strategy', C.group(all, t => t.strategy).sort(big)), C.table('Symbols', C.group(all, t => t.symbol).sort(big)), C.table('Years', C.group(all, t => t.date.slice(0, 4)).sort((a, b) => b.name - a.name), 'Година')));
}

/* ---------- Форма за трейд ---------- */
function dialog(name, ...kids) {
  const d = h('dialog', { 'aria-label': name }, h('div', { class: 'dh' }, h('h2', {}, name), h('button', { type: 'button', class: 'sq', 'aria-label': 'Затвори', onclick: () => d.close() }, '×')), kids);
  d.addEventListener('close', () => d.remove()); document.body.append(d); d.showModal(); return d;
}
const select = (k, v, opts, none = '–') => { const o = v && !opts.includes(v) ? [...opts, v] : opts, s = h('select', { name: k }, h('option', { value: '' }, none), o.map(x => h('option', { value: x }, x))); s.value = v; return s; };
const checks = (k, v) => h('fieldset', { class: 'f' }, h('legend', {}, LABEL[k]), h('div', { class: 'tags' }, [...new Set([...list(k), ...v])].map(x => h('label', { class: 'tag' }, h('input', { type: 'checkbox', name: k, value: x, checked: v.includes(x) }), h('span', {}, x)))));
const shotSrc = u => { const m = u.match(/^https:\/\/(?:[a-z]+\.)?tradingview\.com\/x\/([A-Za-z0-9]+)/); return m ? `https://s3.tradingview.com/snapshots/${m[1][0].toLowerCase()}/${m[1]}.png` : /\.(png|jpe?g|webp|gif)(\?|$)/i.test(u) ? u : null; };

function edit(old, day) {
  const t = structuredClone(old || C.emptyTrade(kind, day || iso(new Date())));
  const inp = (name, v, p = {}) => { const i = h('input', { name, autocomplete: 'off', ...p }); i.value = v ?? ''; return i; };
  const shots = h('div', { class: 'shots' }), links = h('textarea', { name: 'shots', rows: 2, placeholder: 'https://www.tradingview.com/x/…' }); links.value = t.shots.join('\n');
  const urls = () => links.value.split(/\s+/).filter(Boolean);
  const paint = () => shots.replaceChildren(...urls().filter(C.safeURL).map(u => { const s = shotSrc(u); return h('a', { href: u, target: '_blank', rel: 'noopener noreferrer' }, s ? h('img', { src: s, alt: 'Графика на трейда', loading: 'lazy', referrerpolicy: 'no-referrer', onerror: e => e.target.replaceWith('Отвори графиката') }) : 'Отвори графиката'); }));
  links.addEventListener('input', paint); paint();
  const res = select('result', t.result, C.RESULTS, 'По PNL%'), mg = h('textarea', { name: 'mgmt', rows: 3 }), ls = h('textarea', { name: 'lessons', rows: 3 }); mg.value = t.mgmt; ls.value = t.lessons;
  const form = h('form', { class: 'trade', noValidate: true },
    h('div', { class: 'row' }, field('Дата', inp('day', t.date.slice(0, 10), { type: 'date', required: true })), field('Час', inp('time', t.date.slice(11, 16), { type: 'time' })), field('Посока', select('dir', t.dir, ['Long', 'Short'])), field(LABEL.symbol, select('symbol', t.symbol, list('symbol')))),
    h('div', { class: 'row' }, field('PNL%', inp('pct', t.pct == null ? '' : String(t.pct).replace('.', ','), { inputmode: 'text', placeholder: '2 или -1' })), field('PNL $', inp('usd', t.usd == null ? '' : String(t.usd).replace('.', ','), { inputmode: 'text' })), field('Резултат', res), field(LABEL.rr, select('rr', t.rr, list('rr')))),
    field('Session / Title', inp('title', t.title, { placeholder: 'Double Bottom, CHOCH…', maxlength: '120' })),
    h('div', { class: 'row three' }, field(LABEL.session, select('session', t.session, list('session'))), field(LABEL.strategy, select('strategy', t.strategy, list('strategy'))), field(LABEL.mmxm, select('mmxm', t.mmxm, list('mmxm')))),
    checks('htf', t.htf), checks('ltf', t.ltf), checks('dol', t.dol),
    field('Графики', links, 'Линк от TradingView (иконата с фотоапарат, „Copy link“). По един на ред.'), shots,
    field('Trade Management', mg), field('Lessons', ls),
    h('div', { class: 'df' }, h('button', { class: 'btn go' }, old ? 'Запази' : 'Добави трейда'), old && h('button', { type: 'button', class: 'btn2 warn', onclick: async e => { const b = e.target; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Наистина ли? Изтрий'; return; } C.remove(t.id); d.close(); await C.save().catch(() => {}); } }, 'Изтрий')));
  C.runForm(form, async () => {
    const f = new FormData(form), g = k => String(f.get(k) || '').trim();
    if (!/^\d{4}-\d\d-\d\d$/.test(g('day'))) throw new Error('Избери дата.');
    let p = C.num(g('pct')), u = C.num(g('usd'));
    if (Number.isNaN(p)) throw new Error('PNL% трябва да е число, например 2 или -1.');
    if (Number.isNaN(u)) throw new Error('PNL $ трябва да е число.');
    const r = g('result') || C.guessResult(p ?? u);
    if (!r) throw new Error('Попълни PNL% или избери резултат.');
    if (r === 'Loss') { if (p > 0) p = -p; if (u > 0) u = -u; }
    if (r === 'Win' && (p < 0 || u < 0)) throw new Error('Резултатът е Win, а PNL е на минус. Поправи едното.');
    if (r === 'No Trade' && (p || u)) throw new Error('При No Trade остави PNL празно.');
    const bad = urls().find(x => !C.safeURL(x)); if (bad) throw new Error('Този линк не е наред: ' + bad.slice(0, 60));
    Object.assign(t, { date: g('day') + (g('time') ? 'T' + g('time') : ''), pct: p, usd: u, result: r, shots: urls() });
    for (const k of ['dir', 'symbol', 'rr', 'title', 'session', 'strategy', 'mmxm', 'mgmt', 'lessons']) t[k] = g(k);
    for (const k of ['htf', 'ltf', 'dol']) t[k] = f.getAll(k);
    C.upsert(t); fresh = t.date.slice(0, 10); ym = [+t.date.slice(0, 4), +t.date.slice(5, 7) - 1]; await C.save(); d.close();
  });
  const d = dialog(old ? 'Трейд' : kind === 'back' ? 'Нов трейд от бектест' : 'Нов трейд', form);
  if (!old) form.elements.pct.focus();
}

/* ---------- Risk Calculator ---------- */
const SPEC = { 'EURUSD, GBPUSD (лот)': [100000, .01, 'лота'], 'XAUUSD (лот)': [100, .01, 'лота'], 'Nas100 CFD (лот)': [1, .01, 'лота'], 'NQ (контракт)': [20, 1, 'контракта'], 'MNQ (контракт)': [2, 1, 'контракта'], 'ES (контракт)': [50, 1, 'контракта'], 'MES (контракт)': [5, 1, 'контракта'], 'GC (контракт)': [100, 1, 'контракта'], 'MGC (контракт)': [10, 1, 'контракта'] };
export function size(balance, risk, entry, stop, value, step) {
  const cash = balance * risk / 100, per = Math.abs(entry - stop) * value, n = Math.floor(cash / per / step + 1e-9) * step;
  return { cash, per, n: +n.toFixed(2), real: n * per };
}
function calc() {
  const i = (l, v = '', hint) => { const e = h('input', { inputmode: 'decimal', autocomplete: 'off' }); e.value = v; return [e, field(l, e, hint)]; };
  const saved = S.data.settings.calc || {};
  const [bal, fb] = i('Баланс $', saved.bal || ''), [rk, fr] = i('Риск %', saved.rk || '1'), [en, fe] = i('Вход'), [st, fs] = i('Стоп'), [tp, ft] = i('Цел', '', 'По желание'), [val, fv] = i('Стойност на 1.00 движение, $', '', 'За 1 лот или контракт. При CFD провери при брокера си.');
  const ins = h('select', {}, Object.keys(SPEC).map(k => h('option', {}, k))); if (SPEC[saved.ins]) ins.value = saved.ins;
  const out = h('div', { class: 'calc', 'aria-live': 'polite' });
  const run = () => {
    const [b, r, e, s, v] = [bal, rk, en, st, val].map(x => C.num(x.value)), [, step, unit] = SPEC[ins.value];
    if (!(b > 0 && r > 0 && e > 0 && s > 0 && v > 0) || e === s) return out.replaceChildren(h('p', { class: 'none' }, 'Попълни баланс, риск, вход и стоп.'));
    const z = size(b, r, e, s, v, step), t = C.num(tp.value), wrong = t > 0 && (t - e) * (e - s) <= 0;
    out.replaceChildren(h('p', { class: 'hero' }, C.plain(z.n), h('small', {}, ' ' + unit)),
      h('p', {}, z.n ? `Реален риск: $${C.plain(z.real)} от позволени $${C.plain(z.cash)}.` : `Стопът е твърде широк. Най-малката позиция рискува $${C.plain(z.per * step)}, а позволеният риск е $${C.plain(z.cash)}.`),
      t > 0 && h('p', {}, wrong ? 'Целта е от страната на стопа.' : `RR 1:${C.plain(Math.abs(t - e) / Math.abs(e - s))}` + (z.n ? `, печалба при цел $${C.plain(z.n * Math.abs(t - e) * v)}.` : '.')) || '');
  };
  const spec = () => { val.value = SPEC[ins.value][0]; run(); };
  const form = h('div', { class: 'trade' }, h('div', { class: 'row two' }, fb, fr), field('Инструмент', ins), h('div', { class: 'row three' }, fe, fs, ft), fv, out);
  form.addEventListener('input', run); ins.addEventListener('change', spec); spec();
  const d = dialog('Risk Calculator', form);
  d.addEventListener('close', () => { const c = { bal: bal.value, rk: rk.value, ins: ins.value }; if (JSON.stringify(c) !== JSON.stringify(S.data.settings.calc || {}) && c.bal) { S.data.settings.calc = c; C.touchSettings(); C.save().catch(() => {}); } });
  (bal.value ? en : bal).focus();
}

/* ---------- Настройки ---------- */
function settings() {
  const msg = h('p', { class: 'note', role: 'status' }), box = h('div', { class: 'set' });
  const part = (t, ...k) => h('details', {}, h('summary', {}, t), k);
  const pick = (accept, fn) => { const i = h('input', { type: 'file', accept }); i.onchange = async () => { try { await fn(await i.files[0].text()); } catch (e) { msg.textContent = e.message; } }; i.click(); };
  const syncPart = () => {
    if (C.synced()) return part('Синхронизация', h('p', {}, `Свързано с ${C.synced()}. Другите устройства се свързват от екрана за вход, с „Вече имам журнал на друго устройство“.`), h('button', { class: 'btn2', onclick: () => { C.disconnect(); draw(); } }, 'Спри на това устройство'));
    const c = C.connectFields(), p = h('input', { type: 'password', required: true, autocomplete: 'current-password' });
    return part('Синхронизация между устройства', h('ol', {}, h('li', {}, 'Направи ново хранилище ', h('a', { href: 'https://github.com/new', target: '_blank', rel: 'noopener' }, 'в GitHub'), ' с име hf-journal и избери Private.'), h('li', {}, 'Направи ', h('a', { href: 'https://github.com/settings/personal-access-tokens/new', target: '_blank', rel: 'noopener' }, 'fine-grained token'), ': Only select repositories → hf-journal, Permissions → Contents → Read and write.'), h('li', {}, 'Постави ги тук. Ключът се пази шифрован в този браузър.')),
      C.runForm(h('form', {}, c.nodes, field('Паролата на журнала', p), h('button', { class: 'btn go' }, 'Свържи')), async () => { await C.connect(c.repo.value, c.token.value, p.value); draw(); msg.textContent = S.status; }));
  };
  const lists = () => { const tas = Object.keys(C.LISTS).map(k => { const a = h('textarea', { rows: 4 }); a.value = list(k).join('\n'); return [k, a]; });
    return part('Списъци във формата', C.runForm(h('form', {}, h('p', {}, 'По едно на ред.'), h('div', { class: 'row two' }, tas.map(([k, a]) => field(LABEL[k], a))), h('button', { class: 'btn go' }, 'Запази списъците')), async () => { for (const [k, a] of tas) S.data.settings.lists[k] = [...new Set(a.value.split('\n').map(x => x.trim()).filter(Boolean))]; C.touchSettings(); await C.save(); msg.textContent = 'Списъците са запазени.'; })); };
  const pass = () => { const o = h('input', { type: 'password', required: true, autocomplete: 'current-password' }), n = C.newPassForm();
    const f = C.runForm(h('form', {}, field('Сегашна парола', o), n.nodes, h('button', { class: 'btn go' }, 'Смени паролата')), async () => { const next = n.check(); await C.changePass(o.value, next); f.reset(); msg.textContent = 'Паролата е сменена.'; }); return part('Смяна на парола', f); };
  const draw = () => box.replaceChildren(msg, syncPart(),
    part('Notion', h('p', {}, 'Файлът е с колоните от Trade Logs. В Notion го добавяш от „⋯“ на базата → Merge with CSV. Notion добавя всички редове, затова избери от коя дата.'),
      (() => { const from = h('input', { type: 'date' }); return [field('Трейдове от дата', from), h('div', { class: 'btns' }, h('button', { class: 'btn2', onclick: () => { const r = C.trades(kind).filter(t => t.date >= from.value); if (!r.length) return msg.textContent = 'Няма трейдове за този период.'; C.download(`trade-logs-${iso(new Date())}.csv`, C.toCSV(r), 'text/csv'); } }, 'Свали CSV за Notion'), h('button', { class: 'btn2', onclick: () => pick('.csv', async x => { const { out, skipped } = C.fromCSV(x, kind); out.forEach(C.upsert); if (out.length) await C.save(); msg.textContent = `Добавени: ${out.length}. Пропуснати празни или повторени: ${skipped}.`; }) }, 'Качи CSV от Notion'))]; })()),
    part('Копие на журнала', h('p', {}, 'Копието е шифровано и се отваря с паролата, която е била в сила при свалянето.'), h('div', { class: 'btns' }, h('button', { class: 'btn2', onclick: C.backup }, 'Свали копие')),
      (() => { const f = h('input', { type: 'file', accept: '.json', required: true }), p = h('input', { type: 'password', required: true, autocomplete: 'current-password' }); return C.runForm(h('form', {}, field('Върни от файл', f), field('Парола на копието', p), h('button', { class: 'btn go' }, 'Върни')), async () => { await C.restore(await f.files[0].text(), p.value); msg.textContent = 'Копието е добавено.'; }); })()),
    lists(), pass());
  draw(); dialog('Настройки', box);
}

/* ---------- Екран ---------- */
function render() {
  const main = $('#view'), sys = view === 'system';
  document.querySelectorAll('[data-view]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === view)));
  $('#back').setAttribute('aria-pressed', String(kind === 'back' && !sys)); $('#sys').setAttribute('aria-pressed', String(sys));
  $('#title').textContent = sys ? 'Trade System' : kind === 'back' ? 'Backtesting' : 'Trading Journal';
  $('#tools').hidden = sys; $('#q').hidden = view !== 'all'; $('#home').hidden = !sys && kind === 'live'; $('#nosync').hidden = !!C.synced();
  if (sys && main.contains(document.activeElement) && document.activeElement.id === 'rules') return;
  main.replaceChildren(sys ? system() : view === 'all' ? allTrades() : calendar());
}
document.querySelectorAll('[data-view]').forEach(b => b.onclick = () => { view = b.dataset.view; enter = 1; render(); });
$('#q').oninput = e => { query = e.target.value; render(); };
$('#new').onclick = () => edit(); $('#calc').onclick = calc; $('#cfg').onclick = settings; $('#nosync button').onclick = () => { settings(); document.querySelector('dialog details').open = true; };
$('#sys').onclick = () => { view = 'system'; render(); };
$('#back').onclick = () => { kind = 'back'; if (view === 'system') view = 'calendar'; enter = 1; render(); };
$('#home').onclick = () => { kind = 'live'; view = 'calendar'; enter = -1; render(); };
C.start(render);
