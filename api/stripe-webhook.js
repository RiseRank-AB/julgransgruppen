// Stripe-webhook (checkout.session.completed): skickar beställningsmejlen när kortbetalningen är klar.
// Lägg upp endpointen https://www.julgransgruppen.se/api/stripe-webhook/ (med snedstreck, annars 308) i Stripe och spara
// signeringshemligheten som STRIPE_WEBHOOK_SECRET i Vercel.
import { finalizeSession } from './_order.js';
import { verifySignature } from './_stripe.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  let raw = '';
  for await (const c of req) raw += c;
  if (!verifySignature(raw, req.headers['stripe-signature'], process.env.STRIPE_WEBHOOK_SECRET || '')) {
    return res.status(400).json({ ok: false });
  }
  const event = JSON.parse(raw);
  try {
    if (event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded') {
      await finalizeSession(event.data.object.id);
    }
    res.status(200).json({ received: true });
  } catch (e) {
    console.error('[stripe-webhook]', e?.message || e);
    res.status(500).json({ ok: false });
  }
}
