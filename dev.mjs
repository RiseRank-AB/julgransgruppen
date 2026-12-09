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

// Ett bygge i taget: samtidiga sidladdningar delar på samma pågående bygge (annars krockar rm/cp i dist/)
let pagaende = null;
const bygg = () => (pagaende ??= build().finally(() => { pagaende = null; }));
await bygg();
http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  if ((url.pathname === '/api/forfragan' || url.pathname === '/api/forfragan/') && req.method === 'POST') {
    let raw = '';
    for await (const c of req) raw += c;
    const out = await handle(JSON.parse(raw || '{}'));
    res.writeHead(out.status, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify(out.json));
  }
  if ((url.pathname === '/api/kontakt' || url.pathname === '/api/kontakt/') && req.method === 'POST') {
    const m = await import('./api/kontakt.js');
    let raw = ''; for await (const c of req) raw += c;
    const out = await m.handle(JSON.parse(raw || '{}'));
    res.writeHead(out.status, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify(out.json));
  }
  if (url.pathname === '/api/adress' || url.pathname === '/api/adress/') {
    const m = await import('./api/adress.js');
    const out = await m.handle(Object.fromEntries(url.searchParams)).catch(() => ({ status: 502, json: { ok: false } }));
    res.writeHead(out.status, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify(out.json));
  }
  // Kortbetalning (Stripe) lokalt: kräver STRIPE_SECRET_KEY (testnyckel) i miljön
  if (url.pathname === '/api/betala' || url.pathname === '/api/betala/') {
    const m = await import('./api/betala.js');
    const { stripeReady } = await import('./api/_stripe.js');
    if (req.method === 'GET') { res.writeHead(200, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ enabled: stripeReady(), test: String(process.env.STRIPE_SECRET_KEY || '').startsWith('sk_test') })); }
    let raw = ''; for await (const c of req) raw += c;
    const out = await m.handle(JSON.parse(raw || '{}'), `http://localhost:${port}`).catch((e) => ({ status: 502, json: { ok: false, error: e.message } }));
    res.writeHead(out.status, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify(out.json));
  }
  if (url.pathname === '/api/betala-klar' || url.pathname === '/api/betala-klar/') {
    const m = await import('./api/betala-klar.js');
    const out = await m.handle(Object.fromEntries(url.searchParams)).catch(() => ({ status: 502, json: { ok: false } }));
    res.writeHead(out.status, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify(out.json));
  }
  // Förhandsvisning av mejlen: /mejl/intern och /mejl/kund
  if (url.pathname === '/mejl/intern' || url.pathname === '/mejl/kund') {
    const ex = { storlek: 'Normal (2–2,2 meter hög)', antal: 2, datum: '2026-12-15', tid: 'Förmiddag 08–12', namn: 'Anna Lindqvist', foretag: 'Exempelbolaget AB', epost: 'anna@exempelbolaget.se', telefon: '070-123 45 67', adress: 'Kungsgatan 12', postnummer: '111 43', ort: 'Stockholm', meddelande: 'Portkod 1234. Granen ska stå i receptionen på plan 3.', pris: 12980 };
    const { internalEmail: ie, customerEmail: ce } = await import('./api/_email.js?t=' + Date.now());
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    return res.end(url.pathname.endsWith('intern') ? ie(ex) : ce(ex));
  }
  if (url.pathname === '/forfragan' || url.pathname === '/forfragan/') { res.writeHead(308, { Location: '/varukorg/' + url.search }); return res.end(); }
  let path = normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[/\\])+/, '');
  if (!extname(path)) {
    if (!path.endsWith('/')) { res.writeHead(308, { Location: path + '/' + url.search }); return res.end(); }
    path += 'index.html';
    await bygg().catch((e) => console.error('[bygg]', e.message));
  }
  try {
    const file = await readFile(join(root, path));
    res.writeHead(200, { 'Content-Type': types[extname(path)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(file);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Hittades inte');
  }
}).listen(port, () => console.log(`http://localhost:${port}`));
