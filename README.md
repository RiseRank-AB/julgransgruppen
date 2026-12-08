# Julgransgruppen

Sajten för Julgransgruppen (drivs av RiseRank AB): svensk kungsgran levererad, uppsatt och pyntad i Stockholms län.

- `src/pages/*.html` – undersidorna, `src/partials/` – sidhuvud, sidfot och CTA, `src/layout.html` – gemensam ram
- `public/` – CSS, JS, bilder (Unsplash)
- `api/forfragan.js` – Vercel-funktion som mejlar förfrågningar via Resend
- `npm run dev` – lokalt på http://localhost:3030, `npm run build` – bygger till `dist/`

## Mejl från formuläret
Formuläret skickar en notis till info@ och en bekräftelse till kunden (`api/forfragan.js`, mallar i `api/_email.js`).

**Google Workspace (används i första hand):** sätt i Vercel `GMAIL_USER=info@julgransgruppen.se` och `GMAIL_APP_PASSWORD` (applösenord, kräver tvåstegsverifiering på kontot). Domänen behöver Googles MX, SPF (`v=spf1 include:_spf.google.com ~all`) och DKIM (`google._domainkey`).

**Resend (alternativ):** `RESEND_API_KEY` + `FORFRAGAN_FRAN`. Utan uppgifter loggas förfrågan bara.
