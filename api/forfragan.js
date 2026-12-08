// Vercel-funktion: tar emot förfrågan från formuläret och skickar två mejl via Resend:
// en notis till Julgransgruppen (info@) och en bekräftelse till kunden.
//
// Sätt i Vercel:
//   RESEND_API_KEY   – nyckel från Resend (avsändardomänen verifierad där)
//   FORFRAGAN_TILL   – mottagare av notisen, kommaseparerat (standard: info@julgransgruppen.se)
//   FORFRAGAN_FRAN   – avsändare, t.ex. "Julgransgruppen <info@julgransgruppen.se>"
// Utan RESEND_API_KEY loggas förfrågan bara (lokalt läge).

import { internalEmail, customerEmail } from './_email.js';

function clean(body) {
  const pick = (k, max = 200) => String(body?.[k] ?? '').trim().slice(0, max);
  return {
    storlek: pick('storlek') === 'Stor' ? 'Stor (2,7–3 meter hög)' : 'Normal (2–2,2 meter hög)',
    antal: Math.max(1, Math.min(50, parseInt(pick('antal'), 10) || 1)),
    leverans: `${pick('datum', 10) || 'ej vald'}, ${pick('tid', 40) || 'tid ej vald'}`,
    datum: pick('datum', 10),
    tid: pick('tid', 40),
    namn: pick('namn'),
    foretag: pick('foretag'),
    epost: pick('epost'),
    telefon: pick('telefon'),
    adress: pick('adress'),
    postnummer: pick('postnummer', 10),
    ort: pick('ort'),
    meddelande: pick('meddelande', 2000),
  };
}

export async function handle(body) {
  if (body?.webbplats) return { status: 200, json: { ok: true } }; // honungsfälla
  const f = clean(body);
  // Leveransdag: vardag, tidigast i morgon (svensk tid). Samma dag spärras alltid.
  const datum = String(body?.datum ?? '');
  const idag = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Stockholm' });
  const dag = /^\d{4}-\d{2}-\d{2}$/.test(datum) ? new Date(datum + 'T12:00:00Z').getUTCDay() : -1;
  const tidOk = ['Förmiddag 08–12', 'Eftermiddag 13–17'].includes(String(body?.tid ?? ''));
  // Sista leveransdag 22 december
  const ar = Number(idag.slice(0, 4));
  const sista = idag > `${ar}-12-22` ? `${ar + 1}-12-22` : `${ar}-12-22`;
  if (dag < 1 || dag > 5 || datum <= idag || datum > sista || !tidOk) {
    return { status: 400, json: { ok: false, error: 'Ogiltig leveransdag eller tid' } };
  }
  if (!f.namn || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.epost) || !f.telefon || !f.adress) {
    return { status: 400, json: { ok: false, error: 'Ofullständig förfrågan' } };
  }

  f.pris = (f.storlek.startsWith('Stor') ? 8990 : 6490) * f.antal;
  const text = [
    ['Storlek', f.storlek], ['Antal', f.antal], ['Pris', `${f.pris.toLocaleString('sv-SE')} kr exkl. moms`], ['Leverans', f.leverans],
    ['Företag', f.foretag || '–'], ['Namn', f.namn], ['E-post', f.epost], ['Telefon', f.telefon],
    ['Adress', `${f.adress}, ${f.postnummer} ${f.ort}`], ['Övrigt', f.meddelande || '–'],
  ].map(([k, v]) => `${k}: ${v}`).join('\n');

  const key = process.env.RESEND_API_KEY;
  const to = (process.env.FORFRAGAN_TILL || 'info@julgransgruppen.se').split(',').map((s) => s.trim()).filter(Boolean);
  const from = process.env.FORFRAGAN_FRAN || 'Julgransgruppen <info@julgransgruppen.se>';
  if (!key || !to.length) {
    console.log('[forfragan] mejl ej konfigurerat, förfrågan:\n' + text);
    return { status: 200, json: { ok: true, mail: 'skipped' } };
  }

  const send = (payload) => fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from, ...payload }),
  });

  // 1. Notis till oss – svar går direkt till kunden
  const res = await send({
    to,
    reply_to: f.epost,
    subject: `Ny förfrågan: ${f.foretag || f.namn} – ${f.antal} st ${f.storlek.split(' ')[0]}`,
    text,
    html: internalEmail(f),
  });
  if (!res.ok) {
    console.error('[forfragan] Resend (notis)', res.status, await res.text());
    return { status: 502, json: { ok: false } };
  }

  // 2. Bekräftelse till kunden – ett fel här ska inte stoppa förfrågan
  const conf = await send({
    to: [f.epost],
    reply_to: to[0],
    subject: 'Tack för er förfrågan – Julgransgruppen',
    html: customerEmail(f),
  });
  if (!conf.ok) console.error('[forfragan] Resend (bekräftelse)', conf.status, await conf.text());

  return { status: 200, json: { ok: true } };
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ ok: false });
  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body;
  const out = await handle(body);
  res.status(out.status).json(out.json);
}
