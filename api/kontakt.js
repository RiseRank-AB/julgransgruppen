// Kontaktformuläret: skickar meddelandet till info@ med kundens adress som svarsadress.
import { getSender, mottagare } from './_mail.js';
import { esc } from './_email.js';

export async function handle(body) {
  if (body?.webbplats) return { status: 200, json: { ok: true } }; // honungsfälla
  const pick = (k, max = 200) => String(body?.[k] ?? '').trim().slice(0, max);
  const f = { namn: pick('namn'), foretag: pick('foretag'), epost: pick('epost'), telefon: pick('telefon', 40), meddelande: pick('meddelande', 3000) };
  if (f.namn.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.epost) || f.meddelande.length < 5) {
    return { status: 400, json: { ok: false, error: 'Fyll i namn, e-post och meddelande' } };
  }
  const rows = [['Namn', f.namn], ['Företag', f.foretag || '–'], ['E-post', f.epost], ['Telefon', f.telefon || '–']];
  const text = rows.map(([k, v]) => `${k}: ${v}`).join('\n') + `\n\n${f.meddelande}`;
  const html = `<div style="font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;font-size:15px;color:#1A1F1A;max-width:560px">
    <p style="font-size:13px;color:#8E2A22;font-weight:600;margin:0 0 6px">Nytt meddelande via kontaktformuläret</p>
    <h1 style="font-family:Georgia,serif;font-weight:400;font-size:24px;margin:0 0 16px">${esc(f.foretag || f.namn)}</h1>
    <table style="border-collapse:collapse;width:100%;margin-bottom:16px">${rows.map(([k, v]) => `<tr><td style="padding:6px 12px 6px 0;color:#6F6A5E;width:90px">${k}</td><td style="padding:6px 0">${esc(v)}</td></tr>`).join('')}</table>
    <div style="padding:16px;border-radius:12px;background:#F7F7F5;white-space:pre-wrap;line-height:1.6">${esc(f.meddelande)}</div>
    <p style="font-size:13px;color:#6F6A5E;margin-top:16px">Svara direkt på mejlet så går svaret till ${esc(f.epost)}.</p></div>`;
  const send = getSender('kontakt');
  if (!send) { console.log('[kontakt] mejl ej konfigurerat:\n' + text); return { status: 200, json: { ok: true, mail: 'skipped' } }; }
  const ok = await send({ to: mottagare(), replyTo: f.epost, subject: `Kontakt: ${f.foretag || f.namn}`, text, html });
  return ok ? { status: 200, json: { ok: true } } : { status: 502, json: { ok: false } };
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ ok: false });
  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body;
  const out = await handle(body);
  res.status(out.status).json(out.json);
}
