// Общо за всички страници: движение, меню, закачалка, каталог, продукт.
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement;
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* частен режим */ } };
const eur = n => n.toLocaleString('bg-BG', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
const find = id => PRODUCTS.find(p => p.id === id);
const pic = p => `images/${p.img}.webp`;
const model = p => p.gallery.find(g => g.startsWith('m-'));
const priceTag = p => p.price ? `<span>${eur(p.price)}</span>` : '<span class="soon">Очаквай скоро</span>';

/* ---- Движение ---- */
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
let still = load('hf-still', null) ?? reduce.matches;
function setStill(v) {
  still = v; root.classList.toggle('still', v);
  const b = $('#motion'); if (b) b.textContent = v ? 'Пусни движението' : 'Спри движението';
  dispatchEvent(new Event('scroll'));
}
$('#motion')?.addEventListener('click', () => { setStill(!still); save('hf-still', still); });

const seen = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('on'); seen.unobserve(e.target); }
}), { threshold: .12 });
const watchInk = () => $$('.ink:not(.on)').forEach(el => seen.observe(el));

let queued = false;
addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(onScroll); } }, { passive: true });
addEventListener('resize', () => dispatchEvent(new Event('scroll')));
function onScroll() {
  queued = false;
  const vh = innerHeight, clamp = v => Math.min(1, Math.max(0, v));
  const hero = $('.hero'), layers = $('.layers');
  // Снимката изостава леко, докато началото се скрива
  if (hero) hero.style.setProperty('--drift', still ? 0 : clamp(scrollY / hero.offsetHeight));
  $$('.models .ink img').forEach(i => { const r = i.parentElement.getBoundingClientRect(); i.style.setProperty('--y', still ? .5 : clamp((vh - r.top) / (vh + r.height))); });
  if (layers) {
    const r = layers.getBoundingClientRect(), p = still ? .7 : clamp((68 - r.top) / (r.height - vh));
    // Слоевете се отделят, задържат се и се събират обратно
    const e = still ? .8 : clamp(Math.min((p - .06) / .3, (.97 - p) / .17));
    $('.stack').style.setProperty('--e', (e * e * (3 - 2 * e)).toFixed(4));
    const step = Math.floor((p - .2) / .15);
    $$('.pin li').forEach((li, i) => li.classList.toggle('on', still || i <= step));
  }
}

/* ---- Меню ---- */
const menu = $('.menu'), nav = $('.bar nav');
const toggleMenu = open => { nav.classList.toggle('open', open); menu.setAttribute('aria-expanded', open); };
menu.addEventListener('click', () => toggleMenu(!nav.classList.contains('open')));
nav.addEventListener('click', e => e.target.closest('a') && toggleMenu(false));
addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { toggleMenu(false); menu.focus(); } });

/* ---- Прозорци и общи връзки ---- */
const say = t => { $('#live').textContent = ''; setTimeout(() => $('#live').textContent = t, 60); };
$$('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-close]')) d.close(); }));
$$('[data-sizes]').forEach(b => b.addEventListener('click', () => $('#sizes').showModal()));
$$('[data-instagram]').forEach(a => a.href = SHOP.instagram);

/* ---- Закачалка с тениски на началната страница ---- */
const hang = $('.hang');
if (hang) {
  const N = PRODUCTS.length, ul = $('ul', hang), pick = $('.pick'), [prev, next] = $$('.arrows button');
  const hanger = '<svg viewBox="0 0 300 120" aria-hidden="true"><path d="M150 66V44c0-9 17-10 17-25a17 17 0 0 0-34-2" fill="none" stroke="#3b3130" stroke-width="6" stroke-linecap="round"/><path d="M150 58c-10 0-16 5-26 11L40 104c-8 4-6 13 3 13h214c9 0 11-9 3-13l-84-35c-10-6-16-11-26-11z" fill="#c98d4e"/><path d="M150 58c-10 0-16 5-26 11L74 90c40-16 112-16 152 0l-50-21c-10-6-16-11-26-11z" fill="#e2ad70"/></svg>';
  ul.innerHTML = PRODUCTS.map(p => `<li hidden><a href="product.html#${p.id}" tabindex="-1" draggable="false">${hanger}<img data-src="${pic(p)}" alt="${p.name}: ${p.alt}" draggable="false"></a></li>`).join('');
  const tees = [...ul.children].map(li => ({ li, a: $('a', li), img: $('img', li), ang: 0, w: 0 }));
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const wrap = d => ((d + N / 2) % N + N) % N - N / 2;   // редицата е безкрайна
  let x = 0, v = 0, goal = 0, held = false, now = -1, step = 200, reach = 5, raf = 0, last = 0, still0 = 0, inView = false;

  const measure = () => {
    const h = hang.clientHeight / 1.27;
    step = h * (innerWidth > 900 ? .43 : .47);
    reach = Math.min((N - 1) / 2, Math.ceil(hang.clientWidth / 2 / step) + 1);
  };
  const name = i => {
    if (i === now) return;
    now = i;
    const p = PRODUCTS[i];
    tees.forEach((t, k) => t.a.tabIndex = k === i ? 0 : -1);
    pick.innerHTML = `<b>${p.name}</b><div><span>${p.price ? eur(p.price) : 'Очаквай скоро'}</span><a class="btn" href="product.html#${p.id}">Виж тениската</a></div>`;
    pick.classList.remove('swap'); void pick.offsetWidth; pick.classList.add('swap');
  };
  const paint = () => {
    tees.forEach((t, i) => {
      const d = wrap(i - x), n = Math.abs(d), out = n > reach;
      if (t.li.hidden !== out) t.li.hidden = out;
      if (out) { t.ang = t.w = 0; return; }
      if (!t.img.src) t.img.src = t.img.dataset.src;
      const near = Math.min(1, n), side = Math.sign(d);
      // В средата тениската е с лице към теб, настрани се обръща като на истинска закачалка
      const px = d * step + side * near * step * .34, turn = side * -56 * near * near * (3 - 2 * near), size = 1 - .14 * near;
      t.li.style.zIndex = Math.round(100 - n * 10);
      t.li.style.transform = `translateX(${px.toFixed(1)}px) rotate(${t.ang.toFixed(2)}deg) skewX(${(t.ang * -.25).toFixed(2)}deg) perspective(1100px) rotateY(${turn.toFixed(1)}deg) scale(${size.toFixed(3)})`;
    });
    name(((Math.round(held ? x : goal) % N) + N) % N);
  };
  const tick = t => {
    const dt = Math.min(.032, (t - last) / 1000 || .016); last = t;
    if (!held) {
      // Пружина към най-близката тениска
      v += (-70 * (x - goal) - 14 * v) * dt; x += v * dt;
    } else v *= Math.exp(-dt * 9);
    const lean = clamp(v * -3.2, -21, 21);
    let busy = held || Math.abs(v) > .004 || Math.abs(x - goal) > .001;
    tees.forEach((q, i) => {
      if (q.li.hidden) return;
      // Всяка тениска е махало със свой ритъм, затова не се люлеят в крак
      const k = 62 + (i * 37 % 23);
      q.w += (-k * (q.ang - lean) - 3.1 * q.w) * dt; q.ang = clamp(q.ang + q.w * dt, -32, 32);
      if (Math.abs(q.w) > .15 || Math.abs(q.ang) > .05) busy = true;
    });
    paint();
    if (busy && inView) raf = requestAnimationFrame(tick);
    else { raf = 0; if (!held) { x = goal; v = 0; tees.forEach(q => q.ang = q.w = 0); paint(); } }
  };
  const wake = () => { if (!raf && inView) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  const go = i => { goal = i; if (still) { x = goal; v = 0; paint(); } else wake(); };

  // Ръката: хващане, дърпане, хвърляне
  let sx = 0, sy = 0, lx = 0, lt = 0, moved = false, down = false;
  hang.addEventListener('pointerdown', e => {
    if (e.button) return;
    down = true; moved = false; sx = lx = e.clientX; sy = e.clientY; lt = e.timeStamp;
  });
  addEventListener('pointermove', e => {
    if (!down) return;
    if (!moved) {
      if (Math.abs(e.clientX - sx) < 6) return;
      moved = held = true; v = 0; lx = e.clientX; hang.classList.add('held');
      try { hang.setPointerCapture(e.pointerId); } catch { /* пръстът вече е вдигнат */ }
    }
    const dx = (e.clientX - lx) / step, dt = Math.max(.008, (e.timeStamp - lt) / 1000);
    x -= dx; v = clamp(v * .6 - dx / dt * .4, -14, 14); lx = e.clientX; lt = e.timeStamp;
    if (still) paint(); else wake();
  });
  const drop = () => {
    if (!down) return;
    down = false; if (!held) return;
    held = false; hang.classList.remove('held');
    go(Math.round(x + clamp(v * .22, -4, 4)));
  };
  addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
  hang.addEventListener('dragstart', e => e.preventDefault());
  hang.addEventListener('click', e => {
    const a = e.target.closest('a');
    if (moved) { e.preventDefault(); moved = false; return; }
    if (!a) return;
    const i = tees.findIndex(t => t.a === a), d = Math.round(wrap(i - goal));
    if (d) { e.preventDefault(); go(goal + d); }   // странична тениска идва в средата, средната се отваря
  });
  // Минаваш с ръка покрай тениските и те се полюшват
  let hx = 0, ht = 0;
  hang.addEventListener('pointermove', e => {
    if (still || held || e.pointerType === 'touch') return;
    const s = (e.clientX - hx) / Math.max(8, e.timeStamp - ht); hx = e.clientX; ht = e.timeStamp;
    const t = tees.find(t => t.a === e.target.closest('a'));
    if (t && Math.abs(s) < 12) { t.w -= clamp(s * 9, -26, 26); wake(); }
  });
  hang.addEventListener('wheel', e => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault(); x += e.deltaX / step * .6; v = clamp(e.deltaX * .06, -8, 8);
    clearTimeout(still0); held = true; still0 = setTimeout(() => { held = false; go(Math.round(x)); }, 110);
    if (still) paint(); else wake();
  }, { passive: false });
  hang.addEventListener('keydown', e => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return;
    e.preventDefault(); go(goal + d); paint(); tees[now].li.hidden = false; tees[now].a.focus({ preventScroll: true });
  });
  prev.onclick = () => go(goal - 1); next.onclick = () => go(goal + 1);

  measure(); paint();
  addEventListener('resize', () => { measure(); paint(); });
  let first = true;
  new IntersectionObserver(([e]) => {
    inView = e.isIntersecting;
    if (!inView) return;
    if (first && !still) { first = false; x = goal - 5; }   // при първо виждане редицата се плъзва на мястото си
    first = false; wake();
  }, { threshold: .25 }).observe(hang);
  $$('[data-total]').forEach(el => el.textContent = N);
}

/* ---- Каталог ---- */
// Цветът зад тениската се избира според нея и никога не повтаря съседния
const FIELDS = { 'бяла': ['red', 'black', 'gold'], 'черна': ['gold', 'cotton', 'red'] };
const tile = (p, i, color, wide) => `<li class="${wide ? 'wide' : ''}" style="view-transition-name:t-${p.id};--d:${i % 4 * .07}s"><a class="tile" href="product.html#${p.id}">
  <div class="pane ${color}"><div class="pop"><img src="${pic(p)}" alt="${p.alt}" loading="lazy"></div>${wide ? `<img class="shot${/fear|gym|syringe/.test(model(p)) ? ' high' : ''}" src="images/${model(p)}.webp" alt="Модел с тениска ${p.name}" loading="lazy">` : ''}</div>
  <div class="tag"><h2>${p.name}</h2>${p.price ? `<span>${eur(p.price)}</span>` : '<span class="soon">Скоро</span>'}</div></a></li>`;
function tiles(list, big = true) {
  const rest = [...list], out = [];
  for (let i = 0; rest.length; i++) {
    // Широките карти са с модел: първата и шестата от всеки десет
    const slot = big && i % 5 === 0 ? rest.findIndex(model) : -1;
    out.push([rest.splice(Math.max(0, slot), 1)[0], slot >= 0]);
  }
  const used = [];
  return out.map(([p, wide], i) => {
    const set = FIELDS[p.tee], near = [used[i - 1], used[i - 3], used[i - 4]];
    const color = [0, 1, 2].map(k => set[(i + k) % 3]).sort((x, y) => near.includes(x) - near.includes(y) || (x === near[0]) - (y === near[0]))[0];
    used.push(color);
    return tile(p, i, color, wide);
  }).join('');
}
const popIn = r => $$('.tiles li:not(.on)', r).forEach(el => seen.observe(el));
const shop = $('#shop');
if (shop) {
  const tests = { all: () => true, white: p => p.tee === 'бяла', black: p => p.tee === 'черна', back: p => p.side === 'на гърба' };
  const ready = [...PRODUCTS].sort((a, b) => !a.price - !b.price);
  const draw = k => { shop.innerHTML = tiles(ready.filter(tests[k])); };
  $$('.filters label').forEach(l => l.lastElementChild.append(` ${PRODUCTS.filter(tests[$('input', l).value]).length}`));
  draw('all'); popIn(shop.parentElement);
  $('.filters').addEventListener('change', e => {
    // Картите се разместват плавно до новите си места
    const swap = () => { draw(e.target.value); $$('li', shop).forEach(l => l.classList.add('on')); };
    !still && document.startViewTransition ? document.startViewTransition(swap) : swap();
    say(`Показани тениски: ${PRODUCTS.filter(tests[e.target.value]).length}`);
  });
}

/* ---- Продукт с галерия ---- */
const product = $('.product'), zoom = $('#zoom');
if (product) {
  const draw = () => {
    const p = find(location.hash.slice(1)) || PRODUCTS[0];
    let m = 0;
    const shots = [{ src: p.img, kind: 'tee', alt: `Тениска ${p.name}: ${p.alt}` },
      ...p.gallery.map(g => g.startsWith('m-') ? { src: g, kind: 'photo', alt: `Модел с тениска ${p.name}, кадър ${++m}` } : { src: g, kind: 'detail', alt: `Принтът на ${p.name} отблизо` })];
    document.title = `${p.name} | HoodFlair`;
    product.innerHTML = `<section class="gallery" aria-label="Снимки на ${p.name}">
        <ul class="shots" tabindex="0" aria-label="Плъзгай настрани за още снимки">${shots.map((s, i) => `<li class="panel ${s.kind}"><button data-zoom="${i}" aria-label="Увеличи: ${s.alt}"><img src="images/${s.src}.webp" alt="${s.alt}"></button></li>`).join('')}</ul>
        <div class="thumbs">${shots.map((s, i) => `<button class="panel ${s.kind}" data-to="${i}" aria-label="Снимка ${i + 1} от ${shots.length}: ${s.alt}"><img src="images/${s.src}.webp" alt=""></button>`).join('')}</div>
      </section>
      <div class="buy"><a class="back" href="shop.html">Всички тениски</a><h1>${p.name}</h1>
      <p class="price">${p.price ? eur(p.price) : 'Очаквай скоро'}</p><p>${p.about}</p><p>${p.tee === 'бяла' ? 'Бяла' : 'Черна'} тениска, принт ${p.side}. Унисекс кройка.</p>
      <p class="szs"><b>Размери</b> ${SHOP.sizes.map(s => `<span>${s}</span>`).join(' ')}</p>
      <button type="button" class="linkish">Таблица с размери</button>
      <a class="btn red" href="${SHOP.instagram}">${p.price ? 'Поръчай в Instagram' : 'Следи за старта в Instagram'}</a>
      <details open><summary>Пране</summary><p>На 30°. Без избелване и без гладене върху принта.</p></details>
      <details><summary>Доставка и връщане</summary><p>Доставка за 1–3 работни дни, безплатна над ${eur(SHOP.freeShipping)}. Връщане до 30 дни от получаването.</p></details></div>`;

    // Галерия: миниатюри, плъзгане, стрелки от клавиатурата, увеличаване с клик
    const track = $('.shots'), thumbs = $$('.thumbs button');
    let at = 0;
    const mark = i => { at = i; thumbs.forEach((t, k) => k === i ? t.setAttribute('aria-current', 'true') : t.removeAttribute('aria-current')); };
    const to = i => track.scrollTo({ left: i * track.clientWidth, behavior: still ? 'auto' : 'smooth' });
    thumbs.forEach((t, i) => t.onclick = () => to(i));
    track.addEventListener('scroll', () => { const i = Math.round(track.scrollLeft / track.clientWidth); if (i !== at) mark(i); }, { passive: true });
    track.onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); to(Math.min(shots.length - 1, Math.max(0, at + d))); } };
    mark(0);
    let z = 0;
    const show = i => { z = (i + shots.length) % shots.length; const s = shots[z], im = $('img', zoom); im.src = `images/${s.src}.webp`; im.alt = s.alt; $('p', zoom).textContent = `${z + 1} от ${shots.length}`; };
    track.onclick = e => { const b = e.target.closest('[data-zoom]'); if (b) { show(+b.dataset.zoom); zoom.showModal(); } };
    $('[data-step="-1"]').onclick = () => show(z - 1); $('[data-step="1"]').onclick = () => show(z + 1);
    zoom.onkeydown = e => { if (e.key === 'ArrowRight') show(z + 1); if (e.key === 'ArrowLeft') show(z - 1); };
    zoom.onclose = () => { track.scrollTo({ left: z * track.clientWidth }); $$('[data-zoom]')[z].focus({ preventScroll: true }); };

    // Още тениски
    const k = PRODUCTS.indexOf(p);
    $('.others').innerHTML = tiles([1, 2, 3, 4].map(d => PRODUCTS[(k + d) % PRODUCTS.length]), false);
    popIn(document);

    $('.linkish', product).onclick = () => $('#sizes').showModal();
    watchInk();
  };
  draw(); addEventListener('hashchange', () => { draw(); scrollTo(0, 0); });
}

setStill(still); watchInk(); onScroll();
