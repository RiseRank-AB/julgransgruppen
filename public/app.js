(() => {
  // Mobilmeny
  const toggle = document.getElementById('navToggle');
  const links = document.getElementById('navLinks');
  toggle?.addEventListener('click', () => {
    const open = links.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(open));
  });

  const form = document.getElementById('form');
  if (!form) return;

  const dateField = document.getElementById('dateField');
  const dateInput = document.getElementById('datum');
  const dateHint = document.getElementById('dateHint');
  const status = document.getElementById('status');
  const submit = document.getElementById('submit');
  const summaryImg = document.getElementById('summaryImg');
  const imgFor = { Normal: '/img/pyntad-gran.jpg', Stor: '/img/gran-narbild.jpg' };

  // Förvald storlek från ?storlek=normal|stor
  const pre = new URLSearchParams(location.search).get('storlek');
  if (pre) {
    const v = pre.toLowerCase() === 'stor' ? 'Stor' : 'Normal';
    form.querySelector(`input[name="storlek"][value="${v}"]`).checked = true;
    if (summaryImg) summaryImg.src = imgFor[v];
  }
  form.querySelectorAll('input[name="storlek"]').forEach((r) =>
    r.addEventListener('change', () => { if (summaryImg) summaryImg.src = imgFor[r.value]; }));

  // Antal: plus/minus
  const antal = form.antal;
  form.querySelectorAll('[data-step]').forEach((b) => b.addEventListener('click', () => {
    const n = Math.min(50, Math.max(1, (parseInt(antal.value, 10) || 1) + Number(b.dataset.step)));
    antal.value = n;
  }));

  // Tidigaste valbara datum: fem arbetsdagar fram
  const addWorkdays = (from, n) => {
    const d = new Date(from);
    while (n > 0) { d.setDate(d.getDate() + 1); if (d.getDay() !== 0 && d.getDay() !== 6) n--; }
    return d;
  };
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const minDate = addWorkdays(new Date(), 5);
  dateInput.min = iso(minDate);
  dateHint.textContent = `Vardagar, tidigast ${minDate.toLocaleDateString('sv-SE', { weekday: 'long', day: 'numeric', month: 'long' })}`;

  form.querySelectorAll('input[name="leveransval"]').forEach((r) => r.addEventListener('change', () => {
    const show = form.leveransval.value === 'datum';
    dateField.hidden = !show;
    dateInput.required = show;
    if (show) dateInput.focus();
  }));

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
    if (!wrap) return;
    wrap.classList.remove('invalid');
    wrap.querySelector('.field-error')?.remove();
    el.removeAttribute('aria-invalid');
  };
  form.addEventListener('input', (e) => clearError(e.target));

  const validate = () => {
    let first = null;
    const check = (el, ok, msg) => { if (!ok) { setError(el, msg); first ??= el; } };
    const v = (n) => form[n].value.trim();
    check(form.antal, Number(v('antal')) >= 1, 'Ange minst en gran');
    check(form.namn, v('namn').length > 1, 'Fyll i ditt namn');
    check(form.epost, /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v('epost')), 'Kontrollera e-postadressen');
    check(form.telefon, v('telefon').replace(/\D/g, '').length >= 7, 'Fyll i ett telefonnummer');
    check(form.adress, v('adress').length > 2, 'Fyll i leveransadressen');
    check(form.postnummer, /^\d{3}\s?\d{2}$/.test(v('postnummer')), 'Postnummer med fem siffror');
    check(form.ort, v('ort').length > 1, 'Fyll i ort');
    if (form.leveransval.value === 'datum') {
      const d = v('datum') ? new Date(v('datum') + 'T12:00') : null;
      if (!d) check(dateInput, false, 'Välj ett datum');
      else if (d.getDay() === 0 || d.getDay() === 6) check(dateInput, false, 'Vi levererar vardagar');
      else check(dateInput, v('datum') >= dateInput.min, 'Välj ett senare datum');
    }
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
      const res = await fetch('/api/forfragan', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error(String(res.status));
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
