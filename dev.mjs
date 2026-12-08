// Lokal förhandsvisning: bygger om vid varje sidladdning, serverar dist/ och kör api/forfragan.js. `npm run dev`
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { handle } from './api/forfragan.js';
import { build } from './build.mjs';

const root = join(fileURLToPath(new URL('.', import.meta.url)), 'dist');
const port = Number(process.env.PORT) || 3030;
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.png': 'image/png', '.xml': 'application/xml', '.txt': 'text/plain' };

await build();
http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname === '/api/forfragan' && req.method === 'POST') {
    let raw = '';
    for await (const c of req) raw += c;
    const out = await handle(JSON.parse(raw || '{}'));
    res.writeHead(out.status, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify(out.json));
  }
  let path = normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[/\\])+/, '');
  if (!extname(path)) {
    if (!path.endsWith('/')) { res.writeHead(308, { Location: path + '/' + url.search }); return res.end(); }
    path += 'index.html';
    await build();
  }
  try {
    const file = await readFile(join(root, path));
    res.writeHead(200, { 'Content-Type': types[extname(path)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(file);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Hittades inte');
  }
}).listen(port, () => console.log(`http://localhost:${port}`));
