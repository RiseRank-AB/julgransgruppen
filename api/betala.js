// Startar kortbetalning: kontrollerar beställningen och skapar en Stripe Checkout-session.
// Beställningen ligger i sessionens metadata; mejlen skickas först när betalningen är klar
// (stripe-webhook.js, med betala-klar.js som reserv när kunden kommer tillbaka).
import { prepare, PRODUKTER } from './forfragan.js';
import { stripe, stripeReady } from './_stripe.js';

const SITE = process.env.SITE_URL || 'https://www.julgransgruppen.se';

export async function handle(body, origin = SITE) {
  if (body?.webbplats) return { status: 400, json: { ok: false } };
  if (!stripeReady()) return { status: 503, json: { ok: false, error: 'Kortbetalning är inte aktiverad än' } };
  const { f, error } = prepare(body);
  if (error) return { status: 400, json: { ok: false, error } };

  const taxRate = process.env.STRIPE_TAX_RATE;
  const line_items = Object.fromEntries(f.rader.map((r, i) => [i, {
    quantity: r.antal,
    price_data: {
      currency: 'sek',
      // Med skattesats: pris exkl. moms + 25 % moms. Utan: pris inkl. moms.
      unit_amount: taxRate ? PRODUKTER[r.storlek].pris * 100 : PRODUKTER[r.storlek].pris * 125,
      product_data: {
        name: `Julgran ${r.storlek}, svensk kungsgran ${PRODUKTER[r.storlek].hojd}`,
        description: 'Leverans, uppsättning, pyntning, nedpyntning och återvinning ingår',
      },
    },
    ...(taxRate ? { tax_rates: { 0: taxRate } } : {}),
  }]));

  const meta = {
    rader: f.rader.map((r) => `${r.storlek}:${r.antal}`).join(','),
    datum: f.datum, tid: f.tid, namn: f.namn, foretag: f.foretag, epost: f.epost, telefon: f.telefon,
    adress: f.adress, postnummer: f.postnummer, ort: f.ort, meddelande: f.meddelande.slice(0, 480),
  };
  // Samma beställningsförsök (dubbelklick, nätverksomförsök) ger samma session
  const nyckel = /^[a-z0-9-]{8,64}$/i.test(String(body?.order_id || '')) ? `jg-checkout-${body.order_id}` : undefined;
  const session = await stripe('POST', 'checkout/sessions', {
    mode: 'payment',
    locale: 'sv',
    customer_email: f.epost,
    line_items,
    success_url: `${origin}/varukorg/?betald={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/varukorg/?avbruten=1`,
    invoice_creation: { enabled: true, invoice_data: { description: `Julgran till ${f.foretag || f.namn}, leverans ${f.datum} ${f.tid}`, metadata: { foretag: f.foretag } } },
    tax_id_collection: { enabled: true },
    metadata: meta,
    payment_intent_data: { description: `Julgransgruppen: ${f.kort}, ${f.foretag || f.namn}`, metadata: meta },
  }, nyckel);
  return { status: 200, json: { ok: true, url: session.url } };
}

export default async function handler(req, res) {
  if (req.method === 'GET') return res.status(200).json({ enabled: stripeReady(), test: String(process.env.STRIPE_SECRET_KEY || '').startsWith('sk_test') });
  if (req.method !== 'POST') return res.status(405).json({ ok: false });
  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body;
  try {
    const out = await handle(body, SITE);
    res.status(out.status).json(out.json);
  } catch (e) {
    console.error('[betala]', e?.message || e);
    res.status(502).json({ ok: false, error: 'Betalningen kunde inte startas' });
  }
}
