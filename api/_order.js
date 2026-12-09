// Gemensamt för webhook och kundens retur: när en Checkout-session är betald skickas
// beställningsmejlen en gång (flaggan mejlat på betalningen hindrar dubbletter).
import { clean } from './forfragan.js';
import { sendOrderMails } from './forfragan.js';
import { stripe } from './_stripe.js';

export async function finalizeSession(id) {
  const s = await stripe('GET', `checkout/sessions/${encodeURIComponent(id)}?expand[]=payment_intent`);
  if (s.payment_status !== 'paid') return { paid: false };
  const m = s.metadata || {};
  const rader = String(m.rader || '').split(',').map((x) => { const [storlek, antal] = x.split(':'); return { storlek, antal }; });
  const f = clean({ ...m, rader });
  f.pris = f.rader.reduce((a, x) => a + x.pris, 0);
  f.betalning = 'Kort, betald';
  // Beloppskontroll: betalt belopp ska motsvara granarna inkl. 25 % moms
  if (s.amount_total !== f.pris * 125) {
    f.meddelande = `OBS: betalt belopp ${(s.amount_total / 100).toLocaleString('sv-SE')} kr stämmer inte med beställningen (${(f.pris * 1.25).toLocaleString('sv-SE')} kr inkl. moms). Kontrollera i Stripe.\n` + (f.meddelande || '');
  }
  const pi = s.payment_intent;
  const out = { paid: true, total: s.amount_total / 100, pris: f.pris, rader: f.rader, epost: f.epost, datum: f.datum, tid: f.tid, namn: f.namn, foretag: f.foretag, adress: f.adress, postnummer: f.postnummer, ort: f.ort };
  if (pi?.metadata?.mejlat === '1') return out;
  if (await sendOrderMails(f)) {
    await stripe('POST', `payment_intents/${pi.id}`, { metadata: { mejlat: '1' } }).catch(() => {});
  }
  return out;
}
