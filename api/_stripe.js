// Stripe utan SDK: små hjälpare mot REST-API:t.
// Miljövariabler (Vercel): STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, valfritt STRIPE_TAX_RATE (25 % moms, exklusiv).
import crypto from 'node:crypto';

export const stripeReady = () => Boolean(process.env.STRIPE_SECRET_KEY);

// Plattar ut { a: { b: 1 } } till a[b]=1 som Stripe vill ha det
function form(obj, prefix = '', out = new URLSearchParams()) {
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null) continue;
    const key = prefix ? `${prefix}[${k}]` : k;
    if (typeof v === 'object') form(v, key, out);
    else out.append(key, String(v));
  }
  return out;
}

export async function stripe(method, path, params, idempotencyKey, version) {
  const res = await fetch(`https://api.stripe.com/v1/${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`,
      'Content-Type': 'application/x-www-form-urlencoded',
      ...(idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {}),
      ...(version ? { 'Stripe-Version': version } : {}),
    },
    body: params ? form(params).toString() : undefined,
  });
  const json = await res.json();
  if (!res.ok) throw new Error(`Stripe ${res.status}: ${json?.error?.message || 'okänt fel'}`);
  return json;
}

// Kontrollerar Stripe-Signature mot den råa kroppen (tolerans 5 min)
export function verifySignature(raw, header, secret) {
  const parts = Object.fromEntries(String(header || '').split(',').map((p) => p.split('=')));
  const t = Number(parts.t);
  if (!t || !parts.v1 || Math.abs(Date.now() / 1000 - t) > 300) return false;
  const expected = crypto.createHmac('sha256', secret).update(`${t}.${raw}`).digest('hex');
  const a = Buffer.from(expected); const b = Buffer.from(parts.v1);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
