// Общо за всички страници: движение, меню, закачалка, каталог, продукт.
// Данните са в products.js, шаблоните в render.js.
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement;
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* частен режим */ } };
/* ---- Движение ---- */
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
let still = load('hf-still', null) ?? reduce.matches;
function setStill(v) {
  still = v; root.classList.toggle('still', v);
  const b = $('#motion'); if (b) b.textContent = v ? 'Пусни движението' : 'Спри движението';
  dispatchEvent(new Event('scroll')); dispatchEvent(new Event('hf-motion'));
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
  const layers = $('.layers');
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
  const N = READY.length, ul = $('ul', hang), pick = $('.pick'), [prev, next] = $$('.arrows button');
  const hanger = '<svg viewBox="0 0 300 120" aria-hidden="true"><path d="M150 66V44c0-9 17-10 17-25a17 17 0 0 0-34-2" fill="none" stroke="#3b3130" stroke-width="6" stroke-linecap="round"/><path d="M150 58c-10 0-16 5-26 11L40 104c-8 4-6 13 3 13h214c9 0 11-9 3-13l-84-35c-10-6-16-11-26-11z" fill="#c98d4e"/><path d="M150 58c-10 0-16 5-26 11L74 90c40-16 112-16 152 0l-50-21c-10-6-16-11-26-11z" fill="#e2ad70"/></svg>';
  ul.innerHTML = READY.map(p => `<li hidden><a href="${link(p)}" tabindex="-1" draggable="false">${hanger}<img data-src="${pic(p)}" alt="${p.name}: ${p.alt}" draggable="false"></a></li>`).join('');
  const tees = [...ul.children].map(li => ({ li, a: $('a', li), img: $('img', li), ang: 0, w: 0 }));
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const wrap = d => ((d + N / 2) % N + N) % N - N / 2;   // редицата е безкрайна
  let x = 3, v = 0, goal = 3,   // около средата са тениските с цена
     held = false, now = -1, step = 200, reach = 5, raf = 0, last = 0, still0 = 0, inView = false;

  const measure = () => {
    const h = hang.clientHeight / 1.27;
    step = h * (innerWidth > 900 ? .43 : .47);
    reach = Math.min((N - 1) / 2, Math.ceil(hang.clientWidth / 2 / step) + 1);
  };
  const name = i => {
    if (i === now) return;
    now = i;
    const p = READY[i];
    tees.forEach((t, k) => t.a.tabIndex = k === i ? 0 : -1);
    pick.innerHTML = `<b>${p.name}</b><div><span>${p.price ? eur(p.price) : 'Очаквай скоро'}</span><a class="btn" href="${link(p)}">Виж тениската</a></div>`;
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
const popIn = r => $$('.tiles li:not(.on)', r).forEach(el => seen.observe(el));
const shop = $('#shop');
if (shop) {
  const tests = { all: () => true, white: p => p.tee === 'бяла', black: p => p.tee === 'черна', back: p => p.side === 'на гърба' };
  const draw = k => { shop.innerHTML = tiles(READY.filter(tests[k])); };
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
  const p = find(product.dataset.id), shots = shotsOf(p);
  // Страницата е готова в HTML. Ако цената в products.js е по-нова, показваме нея
  if ($('.price').textContent !== (p.price ? eur(p.price) : 'Очаквай скоро')) { product.innerHTML = productHTML(p); $('.others').innerHTML = others(p); }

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
  const show = i => { z = (i + shots.length) % shots.length; const s = shots[z], im = $('img', zoom); im.src = `${base}images/${s.src}.webp`; im.alt = s.alt; $('p', zoom).textContent = `${z + 1} от ${shots.length}`; };
  track.onclick = e => { const b = e.target.closest('[data-zoom]'); if (b) { show(+b.dataset.zoom); zoom.showModal(); } };
  $('[data-step="-1"]').onclick = () => show(z - 1); $('[data-step="1"]').onclick = () => show(z + 1);
  zoom.onkeydown = e => { if (e.key === 'ArrowRight') show(z + 1); if (e.key === 'ArrowLeft') show(z - 1); };
  zoom.onclose = () => { track.scrollTo({ left: z * track.clientWidth }); $$('[data-zoom]')[z].focus({ preventScroll: true }); };

  popIn(document);
  $('.linkish', product).onclick = () => $('#sizes').showModal();

  // Поръчка: размер, готово съобщение, копиране и чатът в Instagram
  const order = $('#order'), text = $('textarea', order), hint = $('.pick-size', product);
  $$('[name=size]', product).forEach(r => r.addEventListener('change', () => { hint.hidden = true; }));
  $$('[data-order]', product).forEach(b => b.addEventListener('click', e => {
    e.preventDefault();
    const size = $('[name=size]:checked', product);
    if (!size) {
      hint.hidden = false; say(hint.textContent);
      $('.szs', product).scrollIntoView({ block: 'center', behavior: still ? 'auto' : 'smooth' });
      $('[name=size]', product).focus({ preventScroll: true });
      return;
    }
    text.value = `Здравей! Искам да поръчам:\n${p.name} (${p.tee}, принт ${p.side})\nРазмер: ${size.value}\nБрой: 1\nЦена: ${eur(p.price)}\n\nИме:\nТелефон:\nГрад и адрес или офис на куриер:`;
    order.showModal();
  }));
  $('.btn', order).href = SHOP.chat;
  $('.btn', order).addEventListener('click', () => {
    // Чатът се отваря от самата връзка. Ако копирането е забранено, текстът остава маркиран
    text.select();
    navigator.clipboard?.writeText(text.value).then(() => say('Съобщението е копирано'), () => {});
  });

  // Лентата долу на телефон се прибира, докато големият бутон се вижда
  const dock = $('.dock');
  new IntersectionObserver(([e]) => { dock.classList.toggle('away', e.isIntersecting); dock.inert = e.isIntersecting; }).observe($('.buy .btn'));
}

setStill(still); watchInk(); onScroll();
