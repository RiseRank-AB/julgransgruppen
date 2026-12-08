// Cookieruta + Consent Mode v2. Standardläget (nekat) och återläsning av sparat
// val ligger i <head> i src/layout.html – nyckeln jg_consent och 365 dagar delas.
(() => {
  const KEY = 'jg_consent';
  const box = document.getElementById('cookie');
  if (!box) return;
  const prefs = document.getElementById('cookiePrefs');
  const customize = document.getElementById('cookieCustomize');
  const save = document.getElementById('cookieSave');
  const ckA = document.getElementById('ckAnalytics');
  const ckM = document.getElementById('ckMarketing');
  const gtag = window.gtag || function () { (window.dataLayer = window.dataLayer || []).push(arguments); };

  const read = () => {
    try {
      const c = JSON.parse(localStorage.getItem(KEY) || 'null');
      return c && Date.now() - c.ts < 365 * 864e5 ? c : null;
    } catch { return null; }
  };
  const apply = (analytics, marketing) => {
    try { localStorage.setItem(KEY, JSON.stringify({ analytics, marketing, ts: Date.now() })); } catch {}
    gtag('consent', 'update', {
      analytics_storage: analytics ? 'granted' : 'denied',
      ad_storage: marketing ? 'granted' : 'denied',
      ad_user_data: marketing ? 'granted' : 'denied',
      ad_personalization: marketing ? 'granted' : 'denied',
    });
    window.dataLayer.push({ event: 'consent_update', consent_analytics: analytics, consent_marketing: marketing });
    close();
  };
  const open = () => {
    const c = read();
    ckA.checked = !!c?.analytics; ckM.checked = !!c?.marketing;
    box.hidden = false;
    requestAnimationFrame(() => box.classList.add('is-open'));
    setTimeout(() => box.querySelector('.cookie').focus({ preventScroll: true }), 50);
  };
  const close = () => {
    box.classList.remove('is-open');
    setTimeout(() => { box.hidden = true; prefs.hidden = true; save.hidden = true; customize.hidden = false; customize.setAttribute('aria-expanded', 'false'); }, 200);
  };

  box.addEventListener('click', (e) => {
    const b = e.target.closest('[data-consent]');
    if (!b) return;
    const v = b.dataset.consent;
    if (v === 'all') apply(true, true);
    else if (v === 'none') apply(false, false);
    else apply(ckA.checked, ckM.checked);
  });
  customize.addEventListener('click', () => {
    prefs.hidden = false; save.hidden = false; customize.hidden = true;
    customize.setAttribute('aria-expanded', 'true');
  });
  document.querySelectorAll('[data-cookie-settings]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); open(); }));

  if (!read()) open();
})();
