// Шаблони за карти и страници. Ползват се и от браузъра, и от tools/build.mjs.
var base = typeof document === 'undefined' ? '' : document.documentElement.dataset.base || '';
const eur = n => n.toLocaleString('bg-BG', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
const find = id => PRODUCTS.find(p => p.id === id);
const pic = p => `${base}images/${p.img}.webp`;
const model = p => p.gallery.find(g => g.startsWith('m-'));

const link = p => `${base}teniski/${p.id}.html`;
// Първо тези, които могат да се поръчат
const READY = [...PRODUCTS].sort((a, b) => !a.price - !b.price);

// Цветът зад тениската се избира според нея и никога не повтаря съседния
const FIELDS = { 'бяла': ['red', 'black', 'gold'], 'черна': ['gold', 'cotton', 'red'] };
const tile = (p, i, color, wide) => `<li class="${wide ? 'wide' : ''}" style="view-transition-name:t-${p.id};--d:${i % 4 * .07}s"><a class="tile" href="${link(p)}">
  <div class="pane ${color}"><div class="pop"><img src="${pic(p)}" alt="${p.alt}" loading="lazy"></div>${wide ? `<img class="shot${/fear|gym|syringe/.test(model(p)) ? ' high' : ''}" src="${base}images/${model(p)}.webp" alt="Модел с тениска ${p.name}" loading="lazy">` : ''}</div>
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

// Четири други тениски: започва от следващата, но с цена са първи
const others = p => {
  const k = READY.indexOf(p), next = READY.map((_, d) => READY[(k + d) % READY.length]).slice(1);
  return tiles(next.sort((a, b) => !a.price - !b.price).slice(0, 4), false);
};

const shotsOf = p => {
  let m = 0;
  return [{ src: p.img, kind: 'tee', alt: `Тениска ${p.name}: ${p.alt}` },
    ...p.gallery.map(g => g.startsWith('m-') ? { src: g, kind: 'photo', alt: `Модел с тениска ${p.name}, кадър ${++m}` } : { src: g, kind: 'detail', alt: `Принтът на ${p.name} отблизо` })];
};
function productHTML(p) {
  const shots = shotsOf(p);
  return `<section class="gallery" aria-label="Снимки на ${p.name}">
        <ul class="shots" tabindex="0" aria-label="Плъзгай настрани за още снимки">${shots.map((s, i) => `<li class="panel ${s.kind}"><button data-zoom="${i}" aria-label="Увеличи: ${s.alt}"><img src="${base}images/${s.src}.webp" alt="${s.alt}"${i ? ' loading="lazy"' : ''}></button></li>`).join('')}</ul>
        <div class="thumbs">${shots.map((s, i) => `<button class="panel ${s.kind}" data-to="${i}" aria-label="Снимка ${i + 1} от ${shots.length}: ${s.alt}"><img src="${base}images/${s.src}.webp" alt=""></button>`).join('')}</div>
      </section>
      <div class="buy"><a class="back" href="${base}shop.html">Всички тениски</a><h1>${p.name}</h1>
      <p class="price">${p.price ? eur(p.price) : 'Очаквай скоро'}</p><p>${p.about}</p><p>${p.tee === 'бяла' ? 'Бяла' : 'Черна'} тениска, принт ${p.side}. Унисекс кройка.</p>
      ${p.price
    ? `<fieldset class="szs"><legend>Избери размер</legend>${SHOP.sizes.map(s => `<label><input type="radio" name="size" value="${s}"><span>${s}</span></label>`).join('')}</fieldset><p class="pick-size" hidden>Избери размер, за да поръчаш.</p>`
    : `<p class="szs"><b>Размери</b> ${SHOP.sizes.map(s => `<span>${s}</span>`).join(' ')}</p>`}
      <button type="button" class="linkish">Таблица с размери</button>
      <a class="btn red" href="${SHOP.instagram}"${p.price ? ' data-order' : ''}>${p.price ? 'Поръчай в Instagram' : 'Следи за старта в Instagram'}</a>
      <details open><summary>Пране</summary><p>На 30°. Без избелване и без гладене върху принта.</p></details>
      <details><summary>Доставка и връщане</summary><p>Доставка за 1–3 работни дни, безплатна над ${eur(SHOP.freeShipping)}. Връщане до 30 дни от получаването.</p></details></div>
      <div class="dock"><div><b>${p.name}</b><span>${p.price ? eur(p.price) : 'Очаквай скоро'}</span></div><a class="btn red" href="${SHOP.instagram}"${p.price ? ' data-order' : ''}>${p.price ? 'Поръчай' : 'Следи за старта'}</a></div>`;
}
