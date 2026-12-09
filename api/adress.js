// Adressförslag till kassan via Google Places API (New). Nyckeln stannar på servern.
//   GET /api/adress/?q=bangatan 28&s=<sessionstoken>  -> { forslag: [{ id, text, sub }] }
//   GET /api/adress/?id=<placeId>&s=<sessionstoken>   -> { gata, postnummer, ort }
// Miljövariabel: GOOGLE_PLACES_API_KEY. Sessionstoken gör att förslag + val debiteras som en session.
const KEY = () => process.env.GOOGLE_PLACES_API_KEY;

export async function handle(q) {
  if (!KEY()) return { status: 503, json: { ok: false } };
  const s = /^[A-Za-z0-9-]{8,64}$/.test(String(q.s || '')) ? q.s : undefined;
  if (q.id) {
    if (!/^[A-Za-z0-9_-]{10,300}$/.test(String(q.id))) return { status: 400, json: { ok: false } };
    const r = await fetch(`https://places.googleapis.com/v1/places/${q.id}?languageCode=sv${s ? `&sessionToken=${s}` : ''}`, {
      headers: { 'X-Goog-Api-Key': KEY(), 'X-Goog-FieldMask': 'addressComponents' },
    });
    const d = await r.json();
    if (!r.ok) return { status: 502, json: { ok: false } };
    const c = (t) => d.addressComponents?.find((x) => x.types?.includes(t))?.longText || '';
    const gata = [c('route'), c('street_number')].filter(Boolean).join(' ');
    return { status: 200, json: { ok: true, gata, postnummer: c('postal_code'), ort: c('postal_town') || c('locality') } };
  }
  const input = String(q.q || '').trim().slice(0, 120);
  if (input.length < 3) return { status: 200, json: { ok: true, forslag: [] } };
  const r = await fetch('https://places.googleapis.com/v1/places:autocomplete', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': KEY() },
    body: JSON.stringify({
      input, languageCode: 'sv', includedRegionCodes: ['se'], sessionToken: s,
      // Stockholms län
      locationRestriction: { rectangle: { low: { latitude: 58.7, longitude: 17.2 }, high: { latitude: 60.25, longitude: 19.5 } } },
    }),
  });
  const d = await r.json();
  if (!r.ok) return { status: 502, json: { ok: false } };
  const forslag = (d.suggestions || []).map((x) => x.placePrediction).filter(Boolean).slice(0, 5).map((p) => ({
    id: p.placeId, text: p.structuredFormat?.mainText?.text || p.text?.text, sub: p.structuredFormat?.secondaryText?.text || '',
  }));
  return { status: 200, json: { ok: true, forslag } };
}

export default async function handler(req, res) {
  try {
    const out = await handle(req.query || {});
    res.setHeader('Cache-Control', 'no-store');
    res.status(out.status).json(out.json);
  } catch (e) {
    console.error('[adress]', e?.message || e);
    res.status(502).json({ ok: false });
  }
}
