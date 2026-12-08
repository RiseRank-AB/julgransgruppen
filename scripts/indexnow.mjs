// Skickar alla sitemap-URL:er till IndexNow (Bing, Yandex m.fl.; Bing delar med
// Copilot/ChatGPT-sök). Kör efter en deploy: node scripts/indexnow.mjs
// Nyckeln ligger publikt i public/12bb5f5b523674f7056b9b77568c73b7.txt, så som IndexNow kräver.
const KEY = '12bb5f5b523674f7056b9b77568c73b7';
const HOST = 'www.julgransgruppen.se';
const xml = await (await fetch(`https://${HOST}/sitemap.xml`)).text();
const urlList = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host: HOST, key: KEY, keyLocation: `https://${HOST}/${KEY}.txt`, urlList }),
});
console.log(res.status, res.statusText, urlList.length, 'URL:er');
