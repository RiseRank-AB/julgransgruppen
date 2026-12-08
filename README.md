# Julgransgruppen

Sajten för Julgransgruppen (drivs av RiseRank AB): svensk kungsgran levererad, uppsatt och pyntad i Stockholms län.

- `src/pages/*.html` – undersidorna, `src/partials/` – sidhuvud, sidfot och CTA, `src/layout.html` – gemensam ram
- `public/` – CSS, JS, bilder (Unsplash)
- `api/forfragan.js` – Vercel-funktion som mejlar förfrågningar via Resend
- `npm run dev` – lokalt på http://localhost:3030, `npm run build` – bygger till `dist/`

## Aktivera mejl när domänen är inkopplad
Sätt i Vercel: `RESEND_API_KEY`, ev. `FORFRAGAN_TILL` (mottagare, kommaseparerat; standard info@julgransgruppen.se), `FORFRAGAN_FRAN` (t.ex. `Julgransgruppen <forfragan@julgransgruppen.se>`). Verifiera domänen i Resend. Utan nyckel loggas förfrågan bara.
