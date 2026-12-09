// Vercel Routing Middleware: julgransgruppen-1.vercel.app (projektets egen adress)
// skickas med 308 till www.julgransgruppen.se. redirect-regeln i vercel.json räcker
// inte, eftersom cleanUrls serverar HTML-sidorna innan den körs.
// /forfragan/ skickas till /varukorg/.
// Förhandsversioner (andra *.vercel.app) får gå igenom och har noindex via vercel.json.
export default function middleware(request) {
  const url = new URL(request.url);
  if (url.hostname === 'julgransgruppen-1.vercel.app') {
    return Response.redirect(`https://www.julgransgruppen.se${url.pathname}${url.search}`, 308);
  }
  // Förfrågningssidan är ersatt av varukorgen; ?storlek= följer med och lägger granen i korgen
  if (url.pathname === '/forfragan' || url.pathname === '/forfragan/') {
    return Response.redirect(`${url.origin}/varukorg/${url.search}`, 308);
  }
}
