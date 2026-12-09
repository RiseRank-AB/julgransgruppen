// Bygger sajten: src/pages/*.html + layout -> dist/, kopierar public/.
// Sidfil börjar med <!--@meta {...}-->; resten är sidans <main>-innehåll.
import { readFile, writeFile, mkdir, readdir, cp, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
const dist = join(root, 'dist');
const SITE = 'https://www.julgransgruppen.se';
const WIDTHS = [640, 1024, 1600];

// Bredd/höjd ur JPEG-huvudet (SOF-markören), så bygget slipper externa verktyg.
function jpegSize(buf) {
  let i = 2;
  while (i < buf.length) {
    const marker = buf[i + 1];
    const len = buf.readUInt16BE(i + 2);
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      return { h: buf.readUInt16BE(i + 5), w: buf.readUInt16BE(i + 7) };
    }
    i += 2 + len;
  }
  throw new Error('Hittar ingen JPEG-storlek');
}

// <img src="/img/x.jpg"> -> WebP med srcset (varianterna görs av scripts/bilder.sh), width/height och sizes.
async function rewriteImages(html, root) {
  const cache = {};
  const preloads = [];
  const out = [];
  let last = 0;
  for (const m of html.matchAll(/<img\b([^>]*?)\ssrc="\/img\/([\w-]+)\.jpg"([^>]*)>/g)) {
    const [tag, before, name, after] = m;
    const attrs = before + after;
    if (!cache[name]) cache[name] = jpegSize(await readFile(join(root, 'public/img', name + '.jpg')));
    const { w, h } = cache[name];
    const widths = [...new Set(WIDTHS.map((x) => Math.min(x, w)))];
    const srcset = widths.map((x) => `/img/${name}-${x}.webp ${x}w`).join(', ');
    const ctx = html.slice(Math.max(0, m.index - 80), m.index);
    const sizes = /hero-bg|cta-bg/.test(attrs) ? '100vw'
      : /cmp-img/.test(ctx) ? '(max-width: 760px) 25vw, 360px'
      : /pd-thumb|cart-line/.test(ctx) ? '120px'
      : '(max-width: 760px) 100vw, 50vw';
    const mid = widths.includes(1024) ? 1024 : widths[widths.length - 1];
    let next = /id="summaryImg"/.test(attrs)
      ? `<img${before} src="/img/${name}-${mid}.webp" width="${w}" height="${h}"${after}>`
      : `<img${before} src="/img/${name}-${mid}.webp" srcset="${srcset}" sizes="${sizes}" width="${w}" height="${h}"${after}>`;
    if (/fetchpriority="high"/.test(attrs)) {
      preloads.push(`<link rel="preload" as="image" href="/img/${name}-${mid}.webp" imagesrcset="${srcset}" imagesizes="${sizes}" fetchpriority="high">`);
    }
    out.push(html.slice(last, m.index), next);
    last = m.index + tag.length;
  }
  out.push(html.slice(last));
  let res = out.join('');
  if (preloads.length) res = res.replace('{{preload}}', preloads.join('\n  '));
  return res.replace('{{preload}}', '');
}

const ORG_ID = SITE + '/#org';
const CRUMBS = {
  'storlekar/': 'Storlekar', 'kungsgran/': 'Kungsgran', 'sa-funkar-det/': 'Så funkar det', 'leverans/': 'Leverans',
  'vanliga-fragor/': 'Frågor och svar', 'kontakt/': 'Kontakt', 'varukorg/': 'Varukorg',
  'julgran/normal/': 'Julgran Normal', 'julgran/stor/': 'Julgran Stor',
};
const KOMMUNER = ['Botkyrka','Danderyd','Ekerö','Haninge','Huddinge','Järfälla','Lidingö','Nacka','Norrtälje','Nykvarn','Nynäshamn','Salem','Sigtuna','Sollentuna','Solna','Stockholm','Sundbyberg','Södertälje','Tyresö','Täby','Upplands-Bro','Upplands Väsby','Vallentuna','Vaxholm','Värmdö','Österåker'];
const SIZES = [
  { name: 'Normal', height: '2–2,2 meter', price: 6490, img: 'kontor-normal' },
  { name: 'Stor', height: '2,7–3 meter', price: 8990, img: 'stor-kontor' },
];
const text = (h) => h.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

// Strukturerad data per sida: alltid WebSite + LocalBusiness; tjänst med priser
// på start/storlekar; FAQPage byggd ur sidans egna <details>; brödsmulor på undersidor.
function jsonLd(slug, body) {
  const graph = [
    { '@type': 'WebSite', '@id': SITE + '/#website', name: 'Julgransgruppen', url: SITE + '/', inLanguage: 'sv-SE', publisher: { '@id': ORG_ID } },
    {
      '@type': 'LocalBusiness', '@id': ORG_ID, name: 'Julgransgruppen', url: SITE + '/',
      telephone: '+46707950997', email: 'info@julgransgruppen.se',
      image: SITE + '/og-julgransgruppen.jpg', logo: SITE + '/icon-512.png',
      description: 'Äkta svensk kungsgran till företag i Stockholms län, levererad, uppsatt och pyntad på kontoret. Pyntet behåller kunden och granen hämtas efter jul.',
      priceRange: '6 490–8 990 kr exkl. moms',
      areaServed: { '@type': 'AdministrativeArea', name: 'Stockholms län' },
      parentOrganization: { '@type': 'Organization', name: 'RiseRank AB', taxID: '559177-2875' },
      contactPoint: { '@type': 'ContactPoint', telephone: '+46707950997', email: 'info@julgransgruppen.se', contactType: 'customer service', availableLanguage: 'sv' },
    },
  ];
  if (slug === '' || slug === 'storlekar/') {
    graph.push({
      '@type': 'Service', '@id': SITE + '/#tjanst', name: 'Julgran till kontoret',
      serviceType: 'Leverans, uppsättning och pyntning av julgran',
      description: 'Svensk kungsgran levereras, bärs in, sätts upp och pyntas på kontoret. Efter jul tas pyntet ner och granen hämtas till återvinning. Pyntet får kunden behålla.',
      provider: { '@id': ORG_ID },
      audience: { '@type': 'BusinessAudience', name: 'Företag' },
      areaServed: KOMMUNER.map((k) => ({ '@type': 'City', name: k })),
      hasOfferCatalog: {
        '@type': 'OfferCatalog', name: 'Storlekar',
        itemListElement: SIZES.map((z) => ({
          '@type': 'Offer', name: `${z.name}, ${z.height}`, url: `${SITE}/julgran/${z.name.toLowerCase()}/`,
          priceCurrency: 'SEK', price: z.price, availability: 'https://schema.org/InStock',
          priceSpecification: { '@type': 'UnitPriceSpecification', price: z.price, priceCurrency: 'SEK', valueAddedTaxIncluded: false, referenceQuantity: { '@type': 'QuantitativeValue', value: 1, unitText: 'gran' } },
          eligibleCustomerType: 'https://schema.org/Business',
          itemOffered: { '@type': 'Product', name: `Svensk kungsgran ${z.name}, ${z.height}` },
        })),
      },
    });
  }
  // Produktsidorna: Product med Offer (pris exkl. moms, bara företag)
  const prod = SIZES.find((z) => slug === `julgran/${z.name.toLowerCase()}/`);
  if (prod) {
    graph.push({
      '@type': 'Product', '@id': `${SITE}/${slug}#produkt`, name: `Julgran ${prod.name}, svensk kungsgran ${prod.height}`,
      sku: `julgran-${prod.name.toLowerCase()}`, brand: { '@type': 'Brand', name: 'Julgransgruppen' },
      image: `${SITE}/img/${prod.img}.jpg`,
      description: `Äkta svensk kungsgran, ${prod.height} hög, levererad, uppsatt och pyntad på kontoret i Stockholms län. Pyntet behåller ni och granen hämtas efter jul.`,
      offers: {
        '@type': 'Offer', url: `${SITE}/${slug}`, priceCurrency: 'SEK', price: prod.price,
        availability: 'https://schema.org/InStock', seller: { '@id': ORG_ID },
        priceSpecification: { '@type': 'UnitPriceSpecification', price: prod.price, priceCurrency: 'SEK', valueAddedTaxIncluded: false },
        eligibleCustomerType: 'https://schema.org/Business',
        areaServed: { '@type': 'AdministrativeArea', name: 'Stockholms län' },
      },
    });
  }
  if (slug === 'vanliga-fragor/' || slug === 'kungsgran/') {
    const qa = [...body.matchAll(/<summary>([\s\S]*?)<\/summary>\s*<p>([\s\S]*?)<\/p>/g)];
    graph.push({ '@type': 'FAQPage', mainEntity: qa.map(([, q, a]) => ({ '@type': 'Question', name: text(q), acceptedAnswer: { '@type': 'Answer', text: text(a) } })) });
  }
  if (CRUMBS[slug]) {
    graph.push({ '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Julgransgruppen', item: SITE + '/' },
      { '@type': 'ListItem', position: 2, name: CRUMBS[slug], item: SITE + '/' + slug },
    ] });
  }
  return `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph })}</script>`;
}

export async function build() {
  const layout = await readFile(join(root, 'src/layout.html'), 'utf8');
  const partials = {};
  for (const f of await readdir(join(root, 'src/partials'))) {
    partials[f.replace('.html', '')] = await readFile(join(root, 'src/partials', f), 'utf8');
  }
  await rm(dist, { recursive: true, force: true });
  await mkdir(dist, { recursive: true });
  await cp(join(root, 'public'), dist, { recursive: true });

  const urls = [];
  for (const f of await readdir(join(root, 'src/pages'))) {
    const src = await readFile(join(root, 'src/pages', f), 'utf8');
    const m = src.match(/^<!--@meta\s*(\{[\s\S]*?\})\s*-->/);
    const meta = JSON.parse(m[1]);
    const body = src.slice(m[0].length).replace(/<!--@(\w+)-->/g, (_, k) => partials[k] ?? '');
    const bodyOut = f === 'varukorg.html' ? body.replace('<h2 class="form-title">Varukorg</h2>', '<h1 class="form-title">Varukorg</h1>') : body;
    // Sökväg: meta.slug (t.ex. "julgran/normal/") eller filnamnet
    const slug = meta.slug ?? (f === 'index.html' ? '' : f.replace('.html', '') + '/');
    let html = layout
      .replace('{{body}}', bodyOut)
      .replace(/<!--@(\w+)-->/g, (_, k) => partials[k] ?? '')
      .replaceAll('{{ogtitle}}', meta.ogtitle || meta.title)
      .replaceAll('{{title}}', meta.title)
      .replaceAll('{{description}}', meta.description)
      .replaceAll('{{canonical}}', SITE + '/' + slug)
      .replaceAll('{{bodyclass}}', meta.bodyclass || '')
      .replace('{{robots}}', meta.noindex ? '<meta name="robots" content="noindex, follow">' : '')
      .replace('{{jsonld}}', jsonLd(slug, bodyOut));
    // markera aktiv länk i menyn
    html = await rewriteImages(html, root);
    html = html.replace(new RegExp(`(<a[^>]+href="/${slug}"(?![^>]*aria-current))`, 'g'), slug ? '$1 aria-current="page"' : '$1');
    if (!slug) html = html.replace('<a href="/">Hem</a>', '<a href="/" aria-current="page">Hem</a>');
    const outDir = join(dist, slug);
    await mkdir(outDir, { recursive: true });
    await writeFile(join(outDir, 'index.html'), html);
    if (!meta.noindex) urls.push(SITE + '/' + slug);
  }
  const today = new Date().toISOString().slice(0, 10);
  // Startsidan först, sedan i menyordning
  const ORDER = ['', 'julgran/normal/', 'julgran/stor/', 'storlekar/', 'kungsgran/', 'sa-funkar-det/', 'leverans/', 'vanliga-fragor/', 'kontakt/'];
  urls.sort((a, b) => ORDER.indexOf(a.slice(SITE.length + 1)) - ORDER.indexOf(b.slice(SITE.length + 1)));
  await writeFile(join(dist, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${u}</loc><lastmod>${today}</lastmod></url>`).join('\n')}\n</urlset>\n`);
  await writeFile(join(dist, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${SITE}/sitemap.xml\n`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) build().then(() => console.log('dist/ klar'));
