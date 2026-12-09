// Vercel-funktion: tar emot förfrågan från formuläret och skickar två mejl:
// en notis till Julgransgruppen (info@) och en bekräftelse till kunden.
//
// Avsändning, i den här ordningen:
//   1. Google Workspace (SMTP): GMAIL_USER (t.ex. info@julgransgruppen.se) + GMAIL_APP_PASSWORD
//      (ett applösenord från Google-kontot). Mejlen skickas från info@ och syns under Skickat.
//   2. Resend: RESEND_API_KEY (+ FORFRAGAN_FRAN med en verifierad domän).
//   3. Ingetdera satt: förfrågan loggas bara (lokalt läge).
// FORFRAGAN_TILL – mottagare av notisen, kommaseparerat (standard: info@julgransgruppen.se)

import nodemailer from 'nodemailer';
import { internalEmail, customerEmail } from './_email.js';

export const PRODUKTER = { Normal: { pris: 6490, hojd: '2–2,2 meter' }, Stor: { pris: 8990, hojd: '2,7–3 meter' } };

// Varukorgens rader: [{ storlek, antal }]. Äldre inskick med bara storlek + antal blir en rad.
export function rader(body) {
  const in_ = Array.isArray(body?.rader) ? body.rader : [{ storlek: body?.storlek, antal: body?.antal }];
  const sum = {};
  for (const r of in_.slice(0, 5)) {
    const k = String(r?.storlek) === 'Stor' ? 'Stor' : 'Normal';
    const n = Math.max(0, Math.min(50, parseInt(r?.antal, 10) || 0));
    sum[k] = Math.min(50, (sum[k] || 0) + n);
  }
  return Object.entries(sum).filter(([, n]) => n > 0).map(([k, n]) => ({ storlek: k, antal: n, pris: PRODUKTER[k].pris * n }));
}

export function clean(body) {
  const pick = (k, max = 200) => String(body?.[k] ?? '').trim().slice(0, max);
  const r = rader(body);
  return {
    rader: r,
    storlek: r.map((x) => `${x.antal} × ${x.storlek} (${PRODUKTER[x.storlek].hojd})`).join(', '),
    kort: r.map((x) => `${x.antal} st ${x.storlek}`).join(' + '),
    antal: r.reduce((a, x) => a + x.antal, 0),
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

// Kontrollerar och städar en beställning. Ger { f } eller { error }.
export function prepare(body) {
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
    return { error: 'Ogiltig leveransdag eller tid' };
  }
  if (!f.rader.length || !f.namn || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.epost) || !f.telefon || !f.adress) {
    return { error: 'Ofullständig beställning' };
  }
  f.pris = f.rader.reduce((a, x) => a + x.pris, 0);
  f.betalning = 'Faktura';
  return { f };
}

// Skickar notis till oss och bekräftelse till kunden. Ger true om notisen gick iväg.
export async function sendOrderMails(f) {
  const text = [
    ['Granar', f.storlek], ['Antal', f.antal], ['Pris', `${f.pris.toLocaleString('sv-SE')} kr exkl. moms`], ['Leverans', f.leverans],
    ['Företag', f.foretag || '–'], ['Namn', f.namn], ['E-post', f.epost], ['Telefon', f.telefon],
    ['Adress', `${f.adress}, ${f.postnummer} ${f.ort}`], ['Betalning', f.betalning || 'Faktura'], ['Övrigt', f.meddelande || '–'],
  ].map(([k, v]) => `${k}: ${v}`).join('\n');

  const to = (process.env.FORFRAGAN_TILL || 'info@julgransgruppen.se').split(',').map((s) => s.trim()).filter(Boolean);
  const gmailUser = process.env.GMAIL_USER;
  const gmailPass = (process.env.GMAIL_APP_PASSWORD || '').replace(/\s+/g, '');
  const resendKey = process.env.RESEND_API_KEY;

  const notis = {
    to,
    replyTo: f.epost,
    subject: `${f.betalning === 'Kort, betald' ? 'Ny betald beställning' : 'Ny beställning'}: ${f.foretag || f.namn} – ${f.kort}`,
    text,
    html: internalEmail(f),
  };
  const bekraftelse = {
    to: [f.epost],
    replyTo: to[0],
    subject: 'Tack för er beställning – Julgransgruppen',
    html: customerEmail(f),
  };

  let send;
  if (gmailUser && gmailPass) {
    const transport = nodemailer.createTransport({
      host: 'smtp.gmail.com', port: 465, secure: true,
      auth: { user: gmailUser, pass: gmailPass },
    });
    const from = process.env.FORFRAGAN_FRAN || `Julgransgruppen <${gmailUser}>`;
    send = async (m) => {
      try { await transport.sendMail({ from, ...m }); return true; }
      catch (e) { console.error('[forfragan] Gmail', e?.message || e); return false; }
    };
  } else if (resendKey) {
    const from = process.env.FORFRAGAN_FRAN || 'Julgransgruppen <info@julgransgruppen.se>';
    send = async ({ replyTo, ...m }) => {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${resendKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from, reply_to: replyTo, ...m }),
      });
      if (!res.ok) console.error('[forfragan] Resend', res.status, await res.text());
      return res.ok;
    };
  } else {
    console.log('[forfragan] mejl ej konfigurerat, beställning:\n' + text);
    return true;
  }

  // 1. Notis till oss – svar går direkt till kunden
  if (!(await send(notis))) return false;
  // 2. Bekräftelse till kunden – ett fel här ska inte stoppa beställningen
  await send(bekraftelse);
  return true;
}

export async function handle(body) {
  if (body?.webbplats) return { status: 200, json: { ok: true } }; // honungsfälla
  const { f, error } = prepare(body);
  if (error) return { status: 400, json: { ok: false, error } };
  return (await sendOrderMails(f)) ? { status: 200, json: { ok: true } } : { status: 502, json: { ok: false } };
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ ok: false });
  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body;
  const out = await handle(body);
  res.status(out.status).json(out.json);
}
