// Kunden kommer tillbaka från Stripe: bekräftar betalningen (och skickar mejlen om
// webhooken inte hunnit) och ger kassan det som behövs för tackrutan och spårningen.
import { finalizeSession } from './_order.js';
import { stripeReady } from './_stripe.js';

export async function handle(query) {
  const id = String(query?.id || '');
  if (!stripeReady() || !/^cs_[A-Za-z0-9_]+$/.test(id)) return { status: 400, json: { ok: false } };
  const out = await finalizeSession(id);
  return { status: 200, json: { ok: true, ...out } };
}

export default async function handler(req, res) {
  try {
    const out = await handle(req.query);
    res.status(out.status).json(out.json);
  } catch (e) {
    console.error('[betala-klar]', e?.message || e);
    res.status(502).json({ ok: false });
  }
}
