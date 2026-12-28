// Прави страница за всяка тениска, каталога в shop.html, sitemap.xml и robots.txt.
// Пускане от папката на проекта: node tools/build.mjs
import { readFileSync as read, writeFileSync as write, existsSync, readdirSync, unlinkSync, mkdirSync } from 'node:fs';
import vm from 'node:vm';

process.chdir(new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const SITE = 'https://hoodflair.store/';
const cx = vm.createContext({ base: '' });
vm.runInContext(read('js/products.js', 'utf8') + read('js/render.js', 'utf8') +
  ';globalThis.api = { PRODUCTS, READY, SHOP, tiles, others, productHTML, eur };', cx);
const { PRODUCTS, READY, SHOP, tiles, others, productHTML, eur } = cx.api;
const esc = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

mkdirSync('teniski', { recursive: true });
const template = read('tools/product.template.html', 'utf8');
cx.base = '../';
for (const p of PRODUCTS) {
  const url = `${SITE}teniski/${p.id}.html`;
  const og = existsSync(`images/og/${p.id}.jpg`) ? p.id : 'home';
  const color = p.tee === 'бяла' ? 'Бяла' : 'Черна';
  const desc = `${color} тениска ${p.name} с принт ${p.side}. ${p.about} Унисекс, от XS до XXL. ${p.price ? `Цена ${eur(p.price)}.` : 'Очаквай скоро.'}`;
  const data = [{ '@type': 'BreadcrumbList', itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Тениски', item: `${SITE}shop.html` },
    { '@type': 'ListItem', position: 2, name: p.name, item: url }] }];
  // Google приема продукт само с цена, затова тези „Скоро“ са без него
  if (p.price) data.push({ '@type': 'Product', name: `Тениска ${p.name}`, description: p.about, color, sku: p.id, url,
    brand: { '@type': 'Brand', name: 'HoodFlair' }, image: [p.img, ...p.gallery].map(i => `${SITE}images/${i}.webp`),
    offers: { '@type': 'Offer', url, price: p.price.toFixed(2), priceCurrency: 'EUR', availability: 'https://schema.org/InStock', itemCondition: 'https://schema.org/NewCondition' } });
  const fill = { id: p.id, title: esc(`Тениска ${p.name} | HoodFlair`), desc: esc(desc), og, ogalt: esc(`Тениска ${p.name}: ${p.alt}`),
    ld: `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': data }).replace(/</g, '\\u003c')}</script>\n`,
    product: productHTML(p), others: others(p) };
  write(`teniski/${p.id}.html`, template.replace(/{{(\w+)}}/g, (_, k) => fill[k]));
}
for (const f of readdirSync('teniski')) if (!PRODUCTS.some(p => `${p.id}.html` === f)) unlinkSync(`teniski/${f}`);

cx.base = '';
write('shop.html', read('shop.html', 'utf8').replace(/<!--КАТАЛОГ-->[^]*?<!--\/КАТАЛОГ-->/, () => `<!--КАТАЛОГ-->${tiles(READY)}<!--/КАТАЛОГ-->`));

const day = new Date().toISOString().slice(0, 10);
const urls = ['', 'shop.html', ...READY.map(p => `teniski/${p.id}.html`)];
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `  <url><loc>${SITE}${u}</loc><lastmod>${day}</lastmod></url>`).join('\n')}\n</urlset>\n`);
write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE}sitemap.xml\n`);
console.log(`Готово: ${PRODUCTS.length} страници, ${PRODUCTS.filter(p => p.price).length} с цена.`);
