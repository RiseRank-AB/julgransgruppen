// Mejldesign för Julgransgruppen.
// Samma uppbyggnad som Julbordsgruppens mejl (centrerat kort, banner med logga,
// serifrubrik, detaljtabell med hårfina linjer, numrerade steg, pillerknapp,
// ljus footer) men i Julgransgruppens färger: skogsgrönt, guld och julrött.

const SITE = 'https://www.julgransgruppen.se';
const LOGO = `${SITE}/email/logo.png`;

const C = {
  bg: '#F3EFE6',
  surface: '#FFFFFF',
  ink: '#1A1F1A',
  muted: '#6F6A5E',
  faint: '#A39D8F',
  line: '#ECE5D6',
  forest: '#16291F',
  forestSoft: '#1D3428',
  gold: '#D6B27A',
  goldInk: '#8E6238',
  red: '#8E2A22',
  tint: '#F7F1E3',
  tintLine: '#E8DCC2',
  footer: '#FBF8F0',
};
const SERIF = "Georgia,'Times New Roman',serif";
const SANS = "-apple-system,BlinkMacSystemFont,'SF Pro Text','Segoe UI',Roboto,Helvetica,Arial,sans-serif";

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const eyebrow = (text) =>
  `<div style="font-family:${SANS};font-size:13px;font-weight:600;color:${C.goldInk};margin-bottom:10px;">${text}</div>`;

const heading = ({ eyebrow: e, title, intro }) => `<tr><td style="padding:40px 40px 0;">
  ${e ? eyebrow(e) : ''}
  <h1 style="margin:0 0 12px;font-family:${SERIF};font-size:30px;font-weight:400;color:${C.forest};line-height:1.15;letter-spacing:-0.01em;">${title}</h1>
  ${intro ? `<p style="margin:0;font-family:${SANS};font-size:15px;color:${C.muted};line-height:1.7;">${intro}</p>` : ''}
</td></tr>`;

const details = (rows, title) => `<tr><td style="padding:28px 40px 4px;">
  ${title ? eyebrow(title) : ''}
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">
    ${rows.map(([l, v]) => `<tr>
      <td style="padding:13px 0;border-bottom:1px solid ${C.line};font-family:${SANS};font-size:13px;color:${C.muted};vertical-align:top;width:38%;">${l}</td>
      <td style="padding:13px 0;border-bottom:1px solid ${C.line};font-family:${SANS};font-size:14px;font-weight:600;color:${C.ink};text-align:right;vertical-align:top;">${v}</td>
    </tr>`).join('')}
  </table>
</td></tr>`;

const total = (label, value, note) => `<tr><td style="padding:22px 40px 0;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.tint};border:1px solid ${C.tintLine};border-radius:14px;">
    <tr>
      <td style="padding:18px 22px;font-family:${SANS};font-size:14px;font-weight:600;color:${C.forest};">${label}<div style="font-weight:400;font-size:12px;color:${C.muted};margin-top:4px;">${note}</div></td>
      <td style="padding:18px 22px;font-family:${SERIF};font-size:26px;color:${C.forest};text-align:right;white-space:nowrap;">${value}</td>
    </tr>
  </table>
</td></tr>`;

const steps = (items, title) => `<tr><td style="padding:30px 40px 0;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top:1px solid ${C.line};"><tr><td style="padding-top:26px;">
    ${title ? eyebrow(title) : ''}
    ${items.map((it, i) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="${i ? 'margin-top:12px;' : ''}"><tr>
      <td style="width:30px;vertical-align:top;padding:6px 0;"><div style="width:26px;height:26px;border-radius:50%;background:${C.red};color:#FBEFEA;font-family:${SANS};font-size:13px;font-weight:700;text-align:center;line-height:26px;">${i + 1}</div></td>
      <td style="padding:6px 0 6px 14px;">
        <div style="font-family:${SANS};font-size:14px;font-weight:600;color:${C.ink};">${it.title}</div>
        <div style="font-family:${SANS};font-size:14px;color:${C.muted};line-height:1.6;margin-top:2px;">${it.body}</div>
      </td>
    </tr></table>`).join('')}
  </td></tr></table>
</td></tr>`;

const button = (href, label) => `<tr><td style="padding:30px 40px 0;">
  <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 auto;"><tr><td align="center" bgcolor="${C.forest}" style="border-radius:999px;">
    <a href="${href}" style="display:inline-block;padding:15px 40px;font-family:${SANS};font-size:15px;font-weight:600;color:#FFFFFF;text-decoration:none;border-radius:999px;">${label}</a>
  </td></tr></table>
</td></tr>`;

const panel = (html) => `<tr><td style="padding:26px 40px 0;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.tint};border:1px solid ${C.tintLine};border-radius:14px;">
    <tr><td style="padding:18px 22px;font-family:${SANS};font-size:14px;color:${C.forest};line-height:1.65;">${html}</td></tr>
  </table>
</td></tr>`;

const header = () => `<tr><td style="background:${C.forest};padding:30px 0 26px;text-align:center;border-bottom:3px solid ${C.red};">
  <a href="${SITE}/" style="text-decoration:none;"><img src="${LOGO}" alt="Julgransgruppen" width="248" style="width:248px;max-width:70%;height:auto;display:inline-block;border:0;" /></a>
</td></tr>`;

const footer = (replyLine) => `<tr><td style="padding:28px 40px;background:${C.footer};border-top:1px solid ${C.line};text-align:center;">
  <p style="margin:0 0 6px;font-family:${SANS};font-size:13px;color:${C.muted};line-height:1.6;">${replyLine}</p>
  <p style="margin:0;font-family:${SANS};font-size:12px;color:${C.faint};">Julgransgruppen&nbsp;&nbsp;·&nbsp;&nbsp;<a href="tel:+46707950997" style="color:${C.faint};text-decoration:none;">+46 70 795 09 97</a>&nbsp;&nbsp;·&nbsp;&nbsp;<a href="${SITE}/" style="color:${C.faint};text-decoration:none;">julgransgruppen.se</a></p>
  <p style="margin:6px 0 0;font-family:${SANS};font-size:11px;color:${C.faint};">Julgransgruppen drivs av RiseRank AB</p>
</td></tr>`;

function render({ preheader, blocks, replyLine }) {
  return `<!DOCTYPE html>
<html lang="sv"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><meta name="color-scheme" content="light"/><meta name="supported-color-schemes" content="light"/></head>
<body style="margin:0;padding:0;background:${C.bg};-webkit-font-smoothing:antialiased;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:${C.bg};">${preheader ?? ''}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.bg};">
<tr><td align="center" style="padding:40px 12px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:600px;max-width:100%;background:${C.surface};border:1px solid #E7E0CF;border-radius:20px;overflow:hidden;">
${header()}
${blocks.join('\n')}
<tr><td style="height:38px;line-height:38px;">&nbsp;</td></tr>
${footer(replyLine)}
</table>
</td></tr></table>
</body></html>`;
}

const kr = (n) => `${n.toLocaleString('sv-SE')}&nbsp;kr`;
const datumText = (iso) => {
  const d = new Date(iso + 'T12:00:00');
  return isNaN(d) ? esc(iso) : d.toLocaleDateString('sv-SE', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Stockholm' });
};

/** Notis till Julgransgruppen när en beställning kommer in. */
export function internalEmail(f) {
  const rows = [
    ['Granar', esc(f.storlek)],
    ['Antal', esc(f.antal)],
    ['Leveransdag', `${datumText(f.datum)}<br><span style="font-weight:400;color:${C.muted};">${esc(f.tid)}</span>`],
    ['Företag', esc(f.foretag || '–')],
    ['Kontaktperson', esc(f.namn)],
    ['E-post', `<a href="mailto:${esc(f.epost)}" style="color:${C.forestSoft};">${esc(f.epost)}</a>`],
    ['Telefon', `<a href="tel:${esc(f.telefon.replace(/[^\d+]/g, ''))}" style="color:${C.forestSoft};">${esc(f.telefon)}</a>`],
    ['Adress', `${esc(f.adress)}<br>${esc(f.postnummer)} ${esc(f.ort)}`],
    ['Betalning', esc(f.betalning || 'Faktura')],
  ];
  if (f.meddelande) rows.push(['Övrigt', esc(f.meddelande).replace(/\n/g, '<br>')]);
  return render({
    preheader: `${f.foretag || f.namn}: ${f.kort || f.antal + ' st'}, ${datumText(f.datum)}`,
    blocks: [
      heading({ eyebrow: 'Ny beställning', title: esc(f.foretag || f.namn), intro: `${esc(f.namn)} har beställt ${esc(f.storlek)}. Svara på mejlet för att nå kunden direkt.` }),
      details(rows, 'Beställning'),
      total('Ordervärde', kr(f.pris), 'exkl. moms'),
    ],
    replyLine: 'Svara direkt på detta mejl så går svaret till kunden.',
  });
}

/** Bekräftelse till kunden. */
export function customerEmail(f) {
  const fornamn = esc(String(f.namn).split(' ')[0]);
  return render({
    preheader: `Vi har tagit emot er beställning av julgran till ${datumText(f.datum)}.`,
    blocks: [
      heading({
        eyebrow: 'Tack för er beställning',
        title: `Hej ${fornamn}, vi har tagit emot er beställning`,
        intro: f.betalning === 'Kort, betald'
          ? 'Betalningen är klar. Vi kontaktar er inom kort och bekräftar leveransdag och tid. Kvittot kommer i ett separat mejl från Stripe.'
          : 'Vi kontaktar er inom kort, går igenom detaljerna och bekräftar leveransdag och tid. Ni betalar mot faktura.',
      }),
      details([
        ['Granar', `Äkta svensk kungsgran: ${esc(f.storlek)}`],
        ['Antal', esc(f.antal)],
        ['Önskad leverans', `${datumText(f.datum)}<br><span style="font-weight:400;color:${C.muted};">${esc(f.tid)}</span>`],
        ['Leveransadress', `${esc(f.adress)}<br>${esc(f.postnummer)} ${esc(f.ort)}`],
        ['Betalning', esc(f.betalning || 'Faktura')],
      ], 'Er beställning'),
      total('Totalt', kr(f.pris), 'exkl. moms · leverans, pyntning och återvinning ingår'),
      steps([
        { title: 'Vi kontaktar er', body: 'Vi hör av oss och går igenom detaljerna med er, och bekräftar leveransdag och tid.' },
        { title: 'Vi levererar och pyntar', body: 'Vi bär in granen, sätter upp den och pyntar. Pyntet är ert att behålla.' },
        { title: 'Vi hämtar efter jul', body: 'Efter helgerna tar vi ner pyntet och tar med granen till återvinning.' },
      ], 'Så går det till'),
      button(`${SITE}/sa-funkar-det/`, 'Läs mer om hur det går till'),
      panel(`Har ni frågor? Ring oss på <a href="tel:+46707950997" style="color:${C.forest};font-weight:600;">+46 70 795 09 97</a> eller svara på det här mejlet.`),
    ],
    replyLine: 'Har ni frågor? Svara direkt på detta mejl så hjälper vi er.',
  });
}
