// Общо за всички страници: движение, меню, въртележка, каталог, продукт.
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

/* ---- Въртележка на началната страница ---- */
const rail = $('.rail');
if (rail) {
  rail.innerHTML = PRODUCTS.slice(0, 10).map(p => `<li><a href="product.html#${p.id}"><div class="tee"><img src="${pic(p)}" alt="${p.alt}"></div><b>${p.name}</b>${priceTag(p)}</a></li>`).join('');
  const items = [...rail.children], [prev, next] = $$('.arrows button');
  let at = 1;
  const width = () => items[0].offsetWidth;
  const go = i => rail.scrollTo({ left: i * width(), behavior: still ? 'auto' : 'smooth' });
  // Средната тениска е голяма, съседните се смаляват и накланят, лъчите се завъртат
  const pose = () => {
    const x = rail.scrollLeft / width();
    items.forEach((li, i) => {
      const d = i - x;
      li.style.setProperty('--near', Math.max(0, 1 - Math.abs(d)).toFixed(3));
      li.style.setProperty('--side', Math.max(-1, Math.min(1, d)).toFixed(3));
    });
    $('.rack').style.setProperty('--turn', still ? 0 : (x * 12).toFixed(2));
    at = Math.round(x);
    prev.setAttribute('aria-disabled', at < 1); next.setAttribute('aria-disabled', at > items.length - 2);
  };
  prev.onclick = () => go(Math.max(0, at - 1)); next.onclick = () => go(Math.min(items.length - 1, at + 1));
  rail.addEventListener('scroll', pose, { passive: true });
  addEventListener('resize', pose);
  rail.scrollLeft = width(); pose();
  $$('[data-total]').forEach(el => el.textContent = PRODUCTS.length);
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
