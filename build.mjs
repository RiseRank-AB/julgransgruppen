// Bygger sajten: src/pages/*.html + layout -> dist/, kopierar public/.
// Sidfil börjar med <!--@meta {...}-->; resten är sidans <main>-innehåll.
import { readFile, writeFile, mkdir, readdir, cp, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
const dist = join(root, 'dist');
const SITE = 'https://www.julgransgruppen.se';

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
