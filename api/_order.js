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
  const pi = s.payment_intent;
  const out = { paid: true, total: s.amount_total / 100, pris: f.pris, rader: f.rader, epost: f.epost, datum: f.datum, tid: f.tid };
  if (pi?.metadata?.mejlat === '1') return out;
  if (await sendOrderMails(f)) {
    await stripe('POST', `payment_intents/${pi.id}`, { metadata: { mejlat: '1' } }).catch(() => {});
  }
  return out;
}
