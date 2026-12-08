// Vercel-funktion: tar emot förfrågan från formuläret och mejlar den till oss via Resend.
//
// Aktiveras när domänen är inkopplad. Sätt i Vercel:
//   RESEND_API_KEY   – nyckel från Resend (domänen julgransgruppen verifierad där)
//   FORFRAGAN_TILL   – vilka som ska få mejlet, kommaseparerat (standard: info@julgransgruppen.se)
//   FORFRAGAN_FRAN   – avsändare, t.ex. "Julgransgruppen <forfragan@julgransgruppen.se>"
// Utan RESEND_API_KEY loggas förfrågan bara (lokalt läge).

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function clean(body) {
  const pick = (k, max = 200) => String(body?.[k] ?? '').trim().slice(0, max);
  return {
    storlek: pick('storlek') === 'Stor' ? 'Stor (2,5 x 3 m)' : 'Normal (1,8 x 2,4 m)',
    antal: Math.max(1, Math.min(50, parseInt(pick('antal'), 10) || 1)),
    leverans: `${pick('datum', 10) || 'ej vald'}, ${pick('tid', 40) || 'tid ej vald'}`,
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

  const pris = (f.storlek.startsWith('Stor') ? 8990 : 6490) * f.antal;
  const rows = [
    ['Storlek', f.storlek], ['Antal', f.antal], ['Pris', `${pris.toLocaleString('sv-SE')} kr exkl. moms`], ['Leverans', f.leverans],
    ['Namn', f.namn], ['Företag', f.foretag || '–'], ['E-post', f.epost], ['Telefon', f.telefon],
    ['Adress', `${f.adress}, ${f.postnummer} ${f.ort}`], ['Övrigt', f.meddelande || '–'],
  ];
  const text = rows.map(([k, v]) => `${k}: ${v}`).join('\n');
  const html = `<div style="font-family:Inter,Arial,sans-serif;color:#1A1F1A">
<h2 style="font-family:Georgia,serif;font-weight:400">Ny julgransförfrågan</h2>
<table cellpadding="6" style="border-collapse:collapse;font-size:15px">${rows
    .map(([k, v]) => `<tr><td style="color:#6F6A5E;vertical-align:top">${esc(k)}</td><td>${esc(v).replace(/\n/g, '<br>')}</td></tr>`)
    .join('')}</table></div>`;

  const key = process.env.RESEND_API_KEY;
  const to = (process.env.FORFRAGAN_TILL || 'info@julgransgruppen.se').split(',').map((s) => s.trim()).filter(Boolean);
  if (!key || !to.length) {
    console.log('[forfragan] mejl ej konfigurerat, förfrågan:\n' + text);
    return { status: 200, json: { ok: true, mail: 'skipped' } };
  }

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: process.env.FORFRAGAN_FRAN || 'Julgransgruppen <forfragan@julgransgruppen.se>',
      to,
      reply_to: f.epost,
      subject: `Julgransförfrågan: ${f.storlek.split(' ')[0]} × ${f.antal} – ${f.namn}`,
      text,
      html,
    }),
  });
  if (!res.ok) {
    console.error('[forfragan] Resend', res.status, await res.text());
    return { status: 502, json: { ok: false } };
  }
  return { status: 200, json: { ok: true } };
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ ok: false });
  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body;
  const out = await handle(body);
  res.status(out.status).json(out.json);
}
