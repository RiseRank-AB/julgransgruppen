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
    const bodyOut = f === 'forfragan.html' ? body.replace('<h2 class="form-title">Förfråga julgran</h2>', '<h1 class="form-title">Förfråga julgran</h1>') : body;
    const slug = f === 'index.html' ? '' : f.replace('.html', '') + '/';
    let html = layout
      .replace('{{body}}', bodyOut)
      .replace(/<!--@(\w+)-->/g, (_, k) => partials[k] ?? '')
      .replaceAll('{{ogtitle}}', meta.ogtitle || meta.title)
      .replaceAll('{{title}}', meta.title)
      .replaceAll('{{description}}', meta.description)
      .replaceAll('{{canonical}}', SITE + '/' + slug)
      .replaceAll('{{bodyclass}}', meta.bodyclass || '');
    // markera aktiv länk i menyn
    html = await rewriteImages(html, root);
    html = html.replace(new RegExp(`(<a[^>]+href="/${slug}"(?![^>]*aria-current))`, 'g'), slug ? '$1 aria-current="page"' : '$1');
    const outDir = join(dist, slug);
    await mkdir(outDir, { recursive: true });
    await writeFile(join(outDir, 'index.html'), html);
    urls.push(SITE + '/' + slug);
  }
  await writeFile(join(dist, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${u}</loc></url>`).join('\n')}\n</urlset>\n`);
  await writeFile(join(dist, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) build().then(() => console.log('dist/ klar'));
