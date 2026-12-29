/* HoodFlair Trading, журнал: шифроване, запис, синхронизация и сметки.
   Данните се шифроват в браузъра с AES-GCM. В кода и в хранилището на сайта няма трейдове. */
const LS = 'hfj.vault', LS_SYNC = 'hfj.sync', LS_DIRTY = 'hfj.dirty', SS = 'hfj.key';
const FILE = 'journal.json', ITER = 600000;
export const MIN_PASS = 12;

export const LISTS = {
  symbol: ['EURUSD', 'GBPUSD', 'XAUUSD', 'Nas100'],
  strategy: ['B&R', 'SMC', 'ABC'],
  rr: ['1:1', '1:2'],
  session: ['Asia', 'London', 'NY AM', 'NY PM'],
  mmxm: ['HTF Cont. LTF Rev', 'HTF Cont. LTF Cont', 'HTF Reb. LTF Rev'],
  dol: ['Internal Liquidity', 'External Liquidity'],
  htf: ['HTF FVG', 'Overall Trend', 'Position in HTF Range', 'External SMT'],
  ltf: ['LTF FVG', 'Entry Model', 'Internal SMT', 'Position in LTF Range']
};
export const LABEL = {
  symbol: 'Символ', strategy: 'Стратегия', rr: 'RR', session: 'Сесия', mmxm: 'MMXM Model',
  dol: 'DOL (Liquidity)', htf: 'HTF Confluences', ltf: 'LTF Confluences'
};
export const RESULTS = ['Win', 'Loss', 'BE', 'No Trade'];

/* ---------- Елементи: текстът влиза само като текст, никога като HTML ---------- */
export function h(tag, props, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'class') e.className = v;
    else if (k in e && typeof v !== 'string') e[k] = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kids.flat(9).filter(k => k != null && k !== false));
  return e;
}
export const $ = s => document.querySelector(s);

export function svg(t, a, txt) { const e = document.createElementNS('http://www.w3.org/2000/svg', t); for (const k in a) e.setAttribute(k, a[k]); if (txt != null) e.textContent = txt; return e; }
export const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
export function countUp(el, from, to, fmt) {
  if (calm() || document.hidden) return; const t0 = performance.now(); el.textContent = fmt(from);
  const f = t => { const p = Math.min(1, Math.max(0, (t - t0) / 900)); el.textContent = fmt(p < 1 ? from + (to - from) * (1 - (1 - p) ** 4) : to); if (p < 1) requestAnimationFrame(f); };
  requestAnimationFrame(f);
}
/* Бледи свещи за празен месец и за входа. Само украса, не са данни. */
export function ghost() {
  const g = svg('svg', { viewBox: '0 0 1000 190', class: 'candles ghost', 'aria-hidden': 'true', preserveAspectRatio: 'none' });
  let v = 130; for (let i = 0; i < 30; i++) {
    const n = Math.min(165, Math.max(25, v - 3 + Math.sin(i * 1.7) * 24 + Math.sin(i * .6) * 14)), x = 17 + i * 33.3, top = Math.min(v, n), ht = Math.max(4, Math.abs(v - n)), e = svg('g', {});
    e.append(svg('line', { x1: x, x2: x, y1: top - 9, y2: top + ht + 9 }), svg('rect', { x: x - 10, width: 20, y: top, height: ht, rx: 3 }));
    e.style.transformOrigin = `${x}px ${top + ht / 2}px`; e.style.animationDelay = i * -.23 + 's'; g.append(e); v = n;
  } return g;
}

/* ---------- Числа и дати ---------- */
export const MONTHS = ['януари', 'февруари', 'март', 'април', 'май', 'юни', 'юли', 'август', 'септември', 'октомври', 'ноември', 'декември'];
const nf = d => new Intl.NumberFormat('bg-BG', { minimumFractionDigits: 0, maximumFractionDigits: d });
const sign = v => v > 0 ? '+' : v < 0 ? '−' : '';
export const pct = (v, d = 2) => v == null ? '–' : sign(+v.toFixed(d)) + nf(d).format(Math.abs(v)) + '%';
export const usd = v => v == null ? '–' : sign(v) + '$' + nf(2).format(Math.abs(v));
export const plain = (v, d = 2) => nf(d).format(v);
export const tone = v => v > 0 ? 'up' : v < 0 ? 'down' : 'flat';
export function num(s) {
  s = String(s ?? '').trim().replace(/[\s$%€]/g, '').replace('−', '-');
  if (!s) return null;
  s = s.includes(',') && s.includes('.') ? s.replace(/,/g, '') : s.replace(',', '.');
  const n = Number(s);
  return Number.isFinite(n) ? n : NaN;
}
export const pad = n => String(n).padStart(2, '0');
export const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const niceDate = s => { const [y, m, d] = s.slice(0, 10).split('-'); return `${+d}.${m}.${y}`; };

/* ---------- Шифроване ---------- */
const enc = new TextEncoder(), dec = new TextDecoder();
const b64 = buf => { let s = ''; const a = new Uint8Array(buf); for (let i = 0; i < a.length; i += 32768) s += String.fromCharCode(...a.subarray(i, i + 32768)); return btoa(s); };
const ub64 = s => Uint8Array.from(atob(s.replace(/\s/g, '')), c => c.charCodeAt(0));
const rnd = n => crypto.getRandomValues(new Uint8Array(n));
const importKey = raw => crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
async function seal(key, bytes) { const iv = rnd(12); return { iv: b64(iv), ct: b64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, bytes)) }; }
const open = (key, box) => crypto.subtle.decrypt({ name: 'AES-GCM', iv: ub64(box.iv) }, key, ub64(box.ct));
async function passKey(pass, salt, iter) {
  const base = await crypto.subtle.importKey('raw', enc.encode(pass.normalize('NFC')), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function makeLock(pass, raw) {
  const salt = rnd(16);
  return { salt: b64(salt), iter: ITER, at: Date.now(), wk: await seal(await passKey(pass, salt, ITER), raw) };
}
async function openLock(pass, lock) {
  if (!(lock.iter >= 100000 && lock.iter <= 5000000)) throw new Error('Непознат формат на журнала.');
  const k = await passKey(pass, ub64(lock.salt), lock.iter);
  try { return new Uint8Array(await open(k, lock.wk)); } catch { throw new Error('Грешна парола.'); }
}

/* ---------- Състояние ---------- */
const blank = () => ({ trades: [], settings: { lists: structuredClone(LISTS), rules: '', at: 0 } });
export const S = { data: blank(), status: '', bad: false };
let rawKey = null, key = null, lock = null, lastLocal = '', sha = null, sync = null;
const subs = [];
export const onChange = f => subs.push(f);
const emit = () => subs.forEach(f => f());
function say(t, bad = false) { S.status = t; S.bad = bad; document.querySelectorAll('[data-status]').forEach(e => { e.textContent = t; e.classList.toggle('bad', bad); }); }

function merge(a, b) {
  const m = new Map();
  for (const t of [...a.trades, ...b.trades]) { const o = m.get(t.id); if (!o || t.at > o.at) m.set(t.id, t); }
  return { trades: [...m.values()], settings: b.settings.at > a.settings.at ? b.settings : a.settings };
}
const readLocal = () => localStorage.getItem(LS);
const decode = async (v, k = key) => JSON.parse(dec.decode(await open(k, v.data)));
const encode = async () => JSON.stringify({ v: 1, lock, data: await seal(key, enc.encode(JSON.stringify(S.data))) });

async function setKey(raw) { rawKey = raw; key = await importKey(raw); sessionStorage.setItem(SS, b64(raw)); }

export const hasVault = () => !!readLocal();
export const synced = () => sync && sync.repo;
export const list = k => S.data.settings.lists[k] || LISTS[k];
export const trades = kind => S.data.trades.filter(t => !t.deleted && (!kind || t.kind === kind)).sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.made - b.made);

let queue = Promise.resolve();
const chain = f => (queue = queue.then(f, f));

async function absorb(text) {
  const v = JSON.parse(text);
  S.data = merge(S.data, await decode(v));
  if (v.lock.at > lock.at) lock = v.lock;
}
/* Запис на устройството. Ако друг раздел е записал междувременно, първо се сливат. */
async function persist() {
  const cur = readLocal();
  if (cur && cur !== lastLocal) { try { await absorb(cur); } catch { throw new Error('Журналът е сменен в друг раздел. Презареди страницата.'); } }
  const text = await encode();
  localStorage.setItem(LS, text); lastLocal = text;
}
export const save = () => chain(async () => {
  try { await persist(); } catch (e) { say(e.name === 'QuotaExceededError' ? 'Няма място в браузъра. Свали копие.' : e.message, true); throw e; }
  if (synced()) { localStorage.setItem(LS_DIRTY, '1'); emit(); await push(); }
  else say('Записано само на това устройство');
  emit();
});
export const upsert = t => { const i = S.data.trades.findIndex(x => x.id === t.id); t.at = Math.max(Date.now(), i < 0 ? 0 : S.data.trades[i].at + 1); i < 0 ? S.data.trades.push(t) : S.data.trades[i] = t; };
export const remove = id => upsert({ id, deleted: true });
export const touchSettings = () => { S.data.settings.at = Date.now(); };

/* ---------- Вход ---------- */
export async function create(pass) {
  const raw = rnd(32); lock = await makeLock(pass, raw); await setKey(raw);
  S.data = blank(); lastLocal = ''; await persist();
  navigator.storage?.persist?.();
}
export async function unlock(pass) {
  const text = readLocal(), v = JSON.parse(text);
  await setKey(await openLock(pass, v.lock)); lock = v.lock; S.data = await decode(v); lastLocal = text;
}
async function resume() {
  const k = sessionStorage.getItem(SS), text = readLocal();
  if (!k || !text) return false;
  try { const v = JSON.parse(text); await setKey(ub64(k)); S.data = await decode(v); lock = v.lock; lastLocal = text; return true; }
  catch { sessionStorage.removeItem(SS); return false; }
}
export function lockUp() { sessionStorage.removeItem(SS); location.reload(); }
export async function changePass(old, next) { await openLock(old, lock); lock = await makeLock(next, rawKey); await save(); }

/* ---------- Синхронизация през частно хранилище в GitHub ---------- */
const api = (path, token, opt = {}) => fetch('https://api.github.com/repos/' + path, { ...opt, cache: 'no-store', headers: { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', ...opt.headers } })
  .catch(() => { throw new Error('Няма връзка с GitHub.'); });
function fail(r) {
  if (r.status === 401) return new Error('Ключът за GitHub е невалиден или е изтекъл.');
  if (r.status === 403) return new Error('Ключът няма право да записва (Contents: Read and write).');
  if (r.status === 404) return new Error('Хранилището не е намерено или ключът няма достъп до него.');
  return new Error('GitHub върна грешка ' + r.status + '.');
}
async function pull(repo, token) {
  const url = `${repo}/contents/${FILE}`, r = await api(url, token);
  if (r.status === 404) return null;
  if (!r.ok) throw fail(r);
  const j = await r.json();
  let text = j.content ? dec.decode(ub64(j.content)) : '';
  if (!text) { const q = await api(`${repo}/git/blobs/${j.sha}`, token); if (!q.ok) throw fail(q); text = dec.decode(ub64((await q.json()).content)); }
  return { text, sha: j.sha };
}
async function push() {
  say('Синхронизира се…');
  try {
    for (let i = 0; i < 4; i++) {
      const far = await pull(sync.repo, sync.token);
      if (far && far.sha !== sha) { await absorb(far.text); await persist(); }
      const text = readLocal();
      const r = await api(`${sync.repo}/contents/${FILE}`, sync.token, { method: 'PUT', body: JSON.stringify({ message: 'journal', content: b64(enc.encode(text)), sha: far?.sha }) });
      if (r.ok) { sha = (await r.json()).content.sha; localStorage.removeItem(LS_DIRTY); return say('Записано и синхронизирано'); }
      if (r.status !== 409 && r.status !== 422) throw fail(r);
    }
    throw new Error('Синхронизацията не мина.');
  } catch (e) { say('Записано тук, но не е синхронизирано. ' + e.message, true); }
}
export const refresh = () => synced() && chain(async () => {
  try {
    const far = await pull(sync.repo, sync.token);
    if (far && far.sha !== sha) { await absorb(far.text); sha = far.sha; await persist(); emit(); }
    if (!far || localStorage.getItem(LS_DIRTY)) await push(); else say('Синхронизирано');
  } catch (e) { say('Не е синхронизирано. ' + e.message, true); }
});
async function loadSync() {
  try { const j = JSON.parse(localStorage.getItem(LS_SYNC)); if (j) sync = { repo: j.repo, token: dec.decode(await open(key, j.token)) }; } catch { sync = null; }
}
export async function connect(repo, token, pass) {
  repo = repo.trim().replace(/^https?:\/\/github\.com\//, '').replace(/(\.git)?\/*$/, ''); token = token.trim();
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) throw new Error('Хранилището се пише така: име/hf-journal');
  const r = await api(repo, token); if (!r.ok) throw fail(r);
  if (!(await r.json()).private) throw new Error('Това хранилище е публично. Избери частно (Private).');
  const far = await pull(repo, token);
  if (far) {
    const v = JSON.parse(far.text), raw = await openLock(pass, v.lock), theirs = await decode(v, await importKey(raw));
    S.data = key ? merge(S.data, theirs) : theirs;
    await setKey(raw); lock = v.lock; lastLocal = ''; localStorage.removeItem(LS); await persist(); sha = null;
  } else if (!key) throw new Error('В това хранилище още няма журнал. Първо създай журнал.');
  else await openLock(pass, lock);
  sync = { repo, token };
  localStorage.setItem(LS_SYNC, JSON.stringify({ repo, token: await seal(key, enc.encode(token)) }));
  localStorage.setItem(LS_DIRTY, '1');
  await chain(push); emit();
}
export function disconnect() { sync = null; localStorage.removeItem(LS_SYNC); localStorage.removeItem(LS_DIRTY); say('Записано само на това устройство'); emit(); }

/* ---------- Копие и CSV с колоните от Notion ---------- */
export function download(name, text, type) {
  const a = h('a', { href: URL.createObjectURL(new Blob([text], { type })), download: name });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
export const backup = () => download(`hf-journal-${iso(new Date())}.json`, readLocal(), 'application/json');
export async function restore(text, pass) {
  let v; try { v = JSON.parse(text); if (!v.lock || !v.data) throw 0; } catch { throw new Error('Това не е копие от журнала.'); }
  const raw = await openLock(pass, v.lock), theirs = await decode(v, await importKey(raw));
  if (key) { S.data = merge(S.data, theirs); await save(); }
  else { await setKey(raw); lock = v.lock; S.data = theirs; lastLocal = ''; await persist(); }
}
const COLS = [
  ['Name', t => 'Trade'], ['Session / Title', t => t.title], ['Open Date', t => t.date.replace('T', ' ')],
  ['PNL%', t => t.pct == null ? '' : t.pct + '%'], ['PNL Tracker', t => t.usd ?? ''], ['Result', t => t.result], ['Session', t => t.session],
  ['MMXM Model', t => t.mmxm], ['DOL (Liquidity)', t => t.dol.join(', ')], ['HTF Confluences', t => t.htf.join(', ')], ['LTF Confluences', t => t.ltf.join(', ')],
  ['Symbols', t => t.symbol], ['Strategy', t => t.strategy], ['RR', t => t.rr], ['Direction', t => t.dir],
  ['Trade Management', t => t.mgmt], ['Lessons', t => t.lessons], ['Links', t => t.shots.join(' ')]
];
export function toCSV(rows) {
  const q = v => { v = String(v ?? ''); if (/^[=@\t]|^[+-](?![\d.])/.test(v)) v = "'" + v; return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
  return '\ufeff' + [COLS.map(c => q(c[0])).join(','), ...rows.map(t => COLS.map(c => q(c[1](t))).join(','))].join('\r\n');
}
export function parseCSV(s) {
  s = s.replace(/^\ufeff/, ''); const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) { if (c === '"') { if (s[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(f); f = ''; }
    else if (c === '\n') { row.push(f.replace(/\r$/, '')); rows.push(row); row = []; f = ''; }
    else f += c;
  }
  if (f || row.length) { row.push(f.replace(/\r$/, '')); rows.push(row); }
  return rows;
}
function parseDate(s) {
  s = s.replace(/\(.*?\)/g, '').split(' → ')[0].replace(/^@/, '').trim(); if (!s) return null;
  let m = s.match(/^(\d{4})-(\d\d)-(\d\d)(?:[T ](\d\d):(\d\d))?/);
  if (m) return m[4] ? `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}` : m[0].slice(0, 10);
  m = s.match(/^(\d{1,2})[./](\d{1,2})[./](\d{4})(?:\D+(\d{1,2}):(\d\d))?/);
  if (m) return `${m[3]}-${pad(m[2])}-${pad(m[1])}` + (m[4] ? `T${pad(m[4])}:${m[5]}` : '');
  const d = new Date(s); if (isNaN(d)) return null;
  return iso(d) + (/\d:\d\d/.test(s) ? `T${pad(d.getHours())}:${pad(d.getMinutes())}` : '');
}
export const emptyTrade = (kind, date) => ({ id: crypto.randomUUID(), kind, date, title: '', dir: '', result: '', symbol: '', strategy: '', rr: '', session: '', mmxm: '', dol: [], htf: [], ltf: [], pct: null, usd: null, shots: [], mgmt: '', lessons: '', made: Date.now(), at: 0 });
export const guessResult = p => p == null ? '' : p > 0 ? 'Win' : p < 0 ? 'Loss' : 'BE';
export function fromCSV(text, kind) {
  const [head, ...rows] = parseCSV(text); if (!head) throw new Error('Файлът е празен.');
  const col = re => head.findIndex(x => re.test(x.trim()));
  const ix = { title: col(/^session \/ title$/i), date: col(/^(open )?date$/i), pct: col(/^pnl ?%$/i), usd: col(/^pnl tracker$/i), result: col(/^result$/i), session: col(/^session$/i), mmxm: col(/^mmxm/i), dol: col(/^dol/i), htf: col(/^htf/i), ltf: col(/^ltf/i), symbol: col(/^symbols?$/i), strategy: col(/^strateg/i), rr: col(/^rr$/i), dir: col(/^direction$/i), mgmt: col(/^trade management$/i), lessons: col(/^lessons$/i), shots: col(/^links$/i), charts: col(/^chart screenshots$/i) };
  if (ix.date < 0 || ix.pct < 0) throw new Error('Липсват колоните „Open Date“ и „PNL%“. Експортирай All Trades от Notion като CSV.');
  const seen = new Set(trades(kind).map(sig)), out = []; let skipped = 0;
  rows.forEach((r, n) => {
    const g = k => ix[k] < 0 ? '' : (r[ix[k]] || '').trim(), rel = k => g(k).replace(/\s*\(https?:[^)]*\)/g, ''), many = k => g(k).split(',').map(x => x.trim()).filter(Boolean);
    const date = parseDate(g('date')), p = num(g('pct'));
    if (!date || (p == null && !g('result') && !g('title')) || Number.isNaN(p)) return skipped++;
    const t = emptyTrade(kind, date), u = num(g('usd'));
    Object.assign(t, { title: g('title'), pct: p, usd: Number.isNaN(u) ? null : u, result: RESULTS.includes(g('result')) ? g('result') : guessResult(p), session: g('session'), mmxm: g('mmxm'), dol: many('dol'), htf: many('htf'), ltf: many('ltf'), symbol: rel('symbol'), strategy: rel('strategy'), rr: rel('rr'), dir: ['Long', 'Short'].includes(g('dir')) ? g('dir') : '', mgmt: g('mgmt'), lessons: g('lessons'), shots: (g('shots') + ' ' + g('charts')).split(/[\s,]+/).filter(safeURL), made: Date.now() + n });
    if (seen.has(sig(t))) return skipped++;
    seen.add(sig(t)); out.push(t);
  });
  return { out, skipped };
}
const sig = t => [t.date, t.title, t.pct, t.symbol].join('|');
export function safeURL(u) { try { return new URL(u).protocol === 'https:'; } catch { return false; } }

/* ---------- Сметки. Както в Notion: PNL% се събира, Win Rate = печеливши / всички. „No Trade“ не се брои. ---------- */
export const counted = rows => rows.filter(t => t.result !== 'No Trade');
export function summary(rows) {
  rows = counted(rows);
  const p = rows.map(t => t.pct || 0), win = rows.filter(t => t.result === 'Win'), loss = rows.filter(t => t.result === 'Loss');
  const sum = a => a.reduce((x, y) => x + y, 0), avg = a => a.length ? sum(a.map(t => t.pct || 0)) / a.length : null;
  const up = sum(p.filter(x => x > 0)), dn = -sum(p.filter(x => x < 0));
  let eq = 0, top = 0, dd = 0; for (const x of p) { eq += x; top = Math.max(top, eq); dd = Math.min(dd, eq - top); }
  const hasUsd = rows.some(t => t.usd != null);
  return { n: rows.length, wins: win.length, losses: loss.length, be: rows.length - win.length - loss.length, pnl: sum(p), usd: hasUsd ? sum(rows.map(t => t.usd || 0)) : null, rate: rows.length ? win.length / rows.length * 100 : null, avgWin: avg(win), avgLoss: avg(loss), pf: dn ? up / dn : null, exp: rows.length ? sum(p) / rows.length : null, dd };
}
export function group(rows, f) {
  const m = new Map();
  for (const t of counted(rows)) for (const k of [f(t)].flat()) if (k) m.has(k) ? m.get(k).push(t) : m.set(k, [t]);
  return [...m].map(([name, r]) => ({ name, ...summary(r) }));
}
export function table(title, rows, first = '') {
  return h('section', { class: 'tbl' }, h('h3', {}, title),
    rows.length ? h('div', { class: 'scroll', tabIndex: 0, role: 'region', 'aria-label': title }, h('table', {}, h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, first || 'Име'), h('th', { scope: 'col' }, 'Трейдове'), h('th', { scope: 'col' }, 'PNL'), h('th', { scope: 'col' }, 'Win Rate'))),
      h('tbody', {}, rows.map(r => { const m = h('i'); m.style.width = r.rate + '%'; return h('tr', {}, h('th', { scope: 'row' }, r.name), h('td', {}, String(r.n)), h('td', { class: tone(r.pnl) }, pct(r.pnl)), h('td', {}, h('span', { class: 'rate' }, plain(r.rate, 0) + '%', h('span', { class: 'meter', 'aria-hidden': 'true' }, m)))); }))))
      : h('p', { class: 'none' }, 'Още няма данни.'));
}

/* ---------- Екран за вход ---------- */
export function field(label, input, hint) { return h('label', { class: 'f' }, h('span', {}, label), input, hint && h('small', {}, hint)); }
export function runForm(form, fn) {
  const err = h('p', { class: 'err', role: 'alert' }); form.querySelector('.go').before(err);
  form.addEventListener('submit', async e => {
    e.preventDefault(); const b = form.querySelector('.go'); err.textContent = ''; b.disabled = true;
    try { await fn(); } catch (x) { err.textContent = x.message || 'Нещо се обърка.'; } finally { b.disabled = false; }
  });
  return form;
}
const pw = (name, ac) => h('input', { type: 'password', name, autocomplete: ac, required: true });
export const newPassForm = done => {
  const a = pw('new', 'new-password'), b = pw('again', 'new-password');
  return { nodes: [field('Парола', a, `Поне ${MIN_PASS} знака. Няколко случайни думи са добър избор.`), field('Паролата отново', b)], check() { if (a.value.length < MIN_PASS) throw new Error(`Паролата трябва да е поне ${MIN_PASS} знака.`); if (a.value !== b.value) throw new Error('Двете пароли не съвпадат.'); return a.value; } };
};
export function connectFields() {
  const repo = h('input', { name: 'repo', required: true, placeholder: 'име/hf-journal', autocomplete: 'off', spellcheck: 'false' }), token = h('input', { type: 'password', name: 'token', required: true, autocomplete: 'off' });
  return { repo, token, nodes: [field('Частно хранилище', repo), field('Ключ за GitHub', token, 'Fine-grained token само за това хранилище, с Contents: Read and write.')] };
}
function gate() {
  return new Promise(done => {
    const root = $('#gate'); root.hidden = false; $('#app').hidden = true;
    const ok = () => { root.replaceChildren(); root.hidden = true; $('#app').hidden = false; done(); };
    const show = mode => {
      const link = (m, t) => h('button', { type: 'button', class: 'link', onclick: () => show(m) }, t);
      let form;
      if (mode === 'open') {
        const p = pw('password', 'current-password');
        form = runForm(h('form', {}, h('h1', {}, 'Журнал'), field('Парола', p), h('button', { class: 'btn go' }, 'Отключи')), async () => { await unlock(p.value); ok(); });
      } else if (mode === 'new') {
        const n = newPassForm();
        form = runForm(h('form', {}, h('h1', {}, 'Нов журнал'), h('p', {}, 'Трейдовете се шифроват с тази парола. Ако я забравиш, никой не може да ги отвори, затова я запази в мениджър за пароли.'), n.nodes, h('button', { class: 'btn go' }, 'Създай журнал'), h('p', { class: 'alt' }, link('join', 'Вече имам журнал на друго устройство'), link('file', 'Имам копие във файл'))), async () => { await create(n.check()); ok(); });
      } else if (mode === 'join') {
        const c = connectFields(), p = pw('password', 'current-password');
        form = runForm(h('form', {}, h('h1', {}, 'Свържи устройството'), c.nodes, field('Паролата на журнала', p), h('button', { class: 'btn go' }, 'Свържи'), h('p', { class: 'alt' }, link('new', 'Назад'))), async () => { await connect(c.repo.value, c.token.value, p.value); ok(); });
      } else {
        const f = h('input', { type: 'file', accept: '.json', required: true }), p = pw('password', 'current-password');
        form = runForm(h('form', {}, h('h1', {}, 'Отвори копие'), field('Файл', f), field('Паролата на журнала', p), h('button', { class: 'btn go' }, 'Отвори'), h('p', { class: 'alt' }, link('new', 'Назад'))), async () => { await restore(await f.files[0].text(), p.value); ok(); });
      }
      root.replaceChildren(ghost(), form); form.querySelector('input').focus();
    };
    show(hasVault() ? 'open' : 'new');
  });
}
export async function start(render) {
  if (!globalThis.crypto?.subtle) { $('#gate').textContent = 'Журналът работи само през https.'; return; }
  if (await resume()) { $('#gate').hidden = true; $('#app').hidden = false; } else await gate();
  await loadSync();
  onChange(render); render();
  say(synced() ? 'Синхронизира се…' : 'Записано само на това устройство');
  refresh();
  $('[data-lock]').addEventListener('click', lockUp);
  addEventListener('storage', e => { if (e.key === LS && e.newValue && e.newValue !== lastLocal) chain(async () => { try { await absorb(e.newValue); lastLocal = e.newValue; emit(); } catch { location.reload(); } }); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
  addEventListener('online', refresh);
}
