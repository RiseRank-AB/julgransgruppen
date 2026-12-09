// Gemensam mejlavsändning: Google Workspace (SMTP) i första hand, Resend som reserv.
// Ger null när inget är konfigurerat (lokalt läge), annars en send({ to, subject, html, text, replyTo }).
import nodemailer from 'nodemailer';

export const mottagare = () => (process.env.FORFRAGAN_TILL || 'info@julgransgruppen.se').split(',').map((s) => s.trim()).filter(Boolean);

export function getSender(tag = 'mejl') {
  const gmailUser = process.env.GMAIL_USER;
  const gmailPass = (process.env.GMAIL_APP_PASSWORD || '').replace(/\s+/g, '');
  const resendKey = process.env.RESEND_API_KEY;
  if (gmailUser && gmailPass) {
    const transport = nodemailer.createTransport({ host: 'smtp.gmail.com', port: 465, secure: true, auth: { user: gmailUser, pass: gmailPass } });
    const from = process.env.FORFRAGAN_FRAN || `Julgransgruppen <${gmailUser}>`;
    return async (m) => {
      try { await transport.sendMail({ from, ...m }); return true; }
      catch (e) { console.error(`[${tag}] Gmail`, e?.message || e); return false; }
    };
  }
  if (resendKey) {
    const from = process.env.FORFRAGAN_FRAN || 'Julgransgruppen <info@julgransgruppen.se>';
    return async ({ replyTo, ...m }) => {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${resendKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from, reply_to: replyTo, ...m }),
      });
      if (!res.ok) console.error(`[${tag}] Resend`, res.status, await res.text());
      return res.ok;
    };
  }
  return null;
}
