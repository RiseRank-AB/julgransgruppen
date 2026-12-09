(() => {
  // Mobilmeny
  const toggle = document.getElementById('navToggle');
  const links = document.getElementById('navLinks');
  toggle?.addEventListener('click', () => {
    const open = links.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(open));
  });

  // Ringknappen nere till höger: dyker upp en och en halv sekund efter att sidan laddat
  const fab = document.getElementById('callFab');
  if (fab) setTimeout(() => fab.classList.add('is-in'), 1500);

  const form = document.getElementById('form');
  if (!form) return;

  const status = document.getElementById('status');
  const submit = document.getElementById('submit');
  const summaryImg = document.getElementById('summaryImg');
  const imgFor = { Normal: '/img/pyntad-gran-1024.webp', Stor: '/img/gran-narbild-1024.webp' };

  // Förvald storlek från ?storlek=normal|stor
  const pre = new URLSearchParams(location.search).get('storlek');
  if (pre) {
    const v = pre.toLowerCase() === 'stor' ? 'Stor' : 'Normal';
    form.querySelector(`input[name="storlek"][value="${v}"]`).checked = true;
    if (summaryImg) summaryImg.src = imgFor[v];
  }
  setTimeout(() => updateTotal(), 0);
  form.querySelectorAll('input[name="storlek"]').forEach((r) =>
    r.addEventListener('change', () => { if (summaryImg) summaryImg.src = imgFor[r.value]; }));

  // Totalsumma (exkl. moms)
  const PRIS = { Normal: 6490, Stor: 8990 };
  const totalEl = document.getElementById('total');
  const updateTotal = () => {
    const n = Math.max(1, parseInt(form.antal.value, 10) || 1);
    totalEl.textContent = (PRIS[form.storlek.value] * n).toLocaleString('sv-SE') + ' kr';
  };
  form.addEventListener('change', updateTotal);
  form.addEventListener('input', updateTotal);

  // Länkar med data-size (startsidan) förväljer storlek
  document.querySelectorAll('[data-size]').forEach((el) => el.addEventListener('click', () => {
    const v = el.dataset.size === 'stor' ? 'Stor' : 'Normal';
    form.querySelector(`input[name="storlek"][value="${v}"]`).checked = true;
    if (summaryImg) summaryImg.src = imgFor[v];
    updateTotal();
  }));

  // Antal: plus/minus
  const antal = form.antal;
  form.querySelectorAll('[data-step]').forEach((b) => b.addEventListener('click', () => {
    const n = Math.min(50, Math.max(1, (parseInt(antal.value, 10) || 1) + Number(b.dataset.step)));
    antal.value = n;
    updateTotal();
  }));

  // Kalender: vardagar från och med nästa dag, samma dag spärras alltid
  const datumInput = document.getElementById('datum');
  const calGrid = document.getElementById('calGrid');
  const calMonth = document.getElementById('calMonth');
  const calPrev = document.getElementById('calPrev');
  const calNext = document.getElementById('calNext');
  const calHint = document.getElementById('calHint');
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const first = new Date(today); first.setDate(first.getDate() + 1);
  while (first.getDay() === 0 || first.getDay() === 6) first.setDate(first.getDate() + 1);
  // Sista leveransdag: 22 december (från 23 december är allt spärrat)
  let last = new Date(today.getFullYear(), 11, 22);
  if (first > last) last = new Date(today.getFullYear() + 1, 11, 22);
  const firstMonth = new Date(first.getFullYear(), first.getMonth(), 1);
  const lastMonth = new Date(last.getFullYear(), last.getMonth(), 1);
  let view = new Date(firstMonth);
  const selectable = (d) => d >= first && d <= last && d.getDay() !== 0 && d.getDay() !== 6;
  const longDate = (d) => d.toLocaleDateString('sv-SE', { weekday: 'long', day: 'numeric', month: 'long' });

  const renderCal = () => {
    calMonth.textContent = view.toLocaleDateString('sv-SE', { month: 'long', year: 'numeric' });
    calPrev.disabled = view <= firstMonth;
    calNext.disabled = view >= lastMonth;
    calGrid.innerHTML = '';
    const lead = (view.getDay() + 6) % 7; // måndag först
    for (let i = 0; i < lead; i++) calGrid.appendChild(document.createElement('span'));
    const days = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
    for (let n = 1; n <= days; n++) {
      const d = new Date(view.getFullYear(), view.getMonth(), n);
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'cal-day';
      b.textContent = n;
      b.dataset.date = iso(d);
      b.setAttribute('aria-label', longDate(d));
      if (d.getTime() === today.getTime()) b.classList.add('is-today');
      if (!selectable(d)) b.disabled = true;
      if (datumInput.value === b.dataset.date) { b.classList.add('is-selected'); b.setAttribute('aria-pressed', 'true'); }
      calGrid.appendChild(b);
    }
  };
  calGrid.addEventListener('click', (e) => {
    const b = e.target.closest('.cal-day');
    if (!b || b.disabled) return;
    datumInput.value = b.dataset.date;
    calHint.textContent = 'Vald dag: ' + longDate(new Date(b.dataset.date + 'T12:00'));
    document.getElementById('cal').closest('.field').classList.remove('invalid');
    document.getElementById('cal').closest('.field').querySelector('.field-error')?.remove();
    renderCal();
    // Vidare till tidsvalet
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.getElementById('tidField').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
  });
  calPrev.addEventListener('click', () => { view = new Date(view.getFullYear(), view.getMonth() - 1, 1); renderCal(); });
  calNext.addEventListener('click', () => { view = new Date(view.getFullYear(), view.getMonth() + 1, 1); renderCal(); });
  renderCal();

  const setError = (el, msg) => {
    const wrap = el.closest('.field, .date-field');
    wrap.classList.add('invalid');
    let p = wrap.querySelector('.field-error');
    if (!p) { p = document.createElement('p'); p.className = 'field-error'; wrap.appendChild(p); }
    p.textContent = msg;
    el.setAttribute('aria-invalid', 'true');
  };
  const clearError = (el) => {
    const wrap = el.closest?.('.field, .date-field');
    if (el.name === 'tid') { const f = document.getElementById('tidField'); f.classList.remove('invalid'); f.querySelector('.field-error')?.remove(); return; }
    if (!wrap) return;
    wrap.classList.remove('invalid');
    wrap.querySelector('.field-error')?.remove();
    el.removeAttribute('aria-invalid');
  };
  form.addEventListener('input', (e) => clearError(e.target));
  form.addEventListener('change', (e) => { if (e.target.name === 'tid') clearError(e.target); });

  const validate = () => {
    let first = null;
    const check = (el, ok, msg) => { if (!ok) { setError(el, msg); first ??= el; } };
    const v = (n) => form[n].value.trim();
    check(form.antal, Number(v('antal')) >= 1, 'Ange minst en gran');
    check(form.namn, v('namn').length > 1, 'Fyll i ditt namn');
    check(form.foretag, v('foretag').length > 1, 'Fyll i företagets namn');
    check(form.epost, /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v('epost')), 'Kontrollera e-postadressen');
    check(form.telefon, v('telefon').replace(/\D/g, '').length >= 7, 'Fyll i ett telefonnummer');
    check(form.adress, v('adress').length > 2, 'Fyll i leveransadressen');
    check(form.postnummer, /^\d{3}\s?\d{2}$/.test(v('postnummer')), 'Postnummer med fem siffror');
    check(form.ort, v('ort').length > 1, 'Fyll i ort');
    if (!datumInput.value) { setError(calGrid, 'Välj en leveransdag'); first ??= calGrid.querySelector('.cal-day:not(:disabled)'); }
    if (!form.querySelector('input[name="tid"]:checked')) { const r = form.querySelector('input[name="tid"]'); setError(r, 'Välj förmiddag eller eftermiddag'); first ??= r; }
    if (first) first.focus();
    return !first;
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    status.textContent = '';
    status.classList.remove('error');
    if (!validate()) return;

    const data = Object.fromEntries(new FormData(form));
    submit.disabled = true;
    submit.textContent = 'Skickar…';
    try {
      const res = await fetch('/api/forfragan/', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error(String(res.status));
      // Spårning: ett inskick med granarnas värde (exkl. moms) till GA4 och Google Ads via GTM
      const antalGranar = Math.max(1, parseInt(data.antal, 10) || 1);
      const styckpris = PRIS[data.storlek] || PRIS.Normal;
      const varde = styckpris * antalGranar;
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ ecommerce: null });
      window.dataLayer.push({
        event: 'generate_lead',
        value: varde,
        currency: 'SEK',
        lead_storlek: data.storlek,
        lead_antal: antalGranar,
        lead_leveransdag: data.datum,
        lead_tid: data.tid,
        transaction_id: 'jg-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        ecommerce: {
          value: varde,
          currency: 'SEK',
          items: [{ item_id: data.storlek.toLowerCase(), item_name: 'Julgran ' + data.storlek, price: styckpris, quantity: antalGranar }],
        },
      });
      document.getElementById('doneEmail').textContent = data.epost;
      form.hidden = true;
      const done = document.getElementById('done');
      done.hidden = false;
      done.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } catch {
      status.textContent = 'Det gick inte att skicka just nu. Försök igen om en stund.';
      status.classList.add('error');
    } finally {
      submit.disabled = false;
      submit.textContent = 'Skicka förfrågan';
    }
  });
})();
