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

  // ---------- Varukorg (sparas i webbläsaren) ----------
  const PRODUKTER = {
    Normal: { namn: 'Julgran Normal', hojd: '2–2,2 meter', pris: 6490, url: '/julgran/normal/', bild: '/img/normal-kontor-640.webp' },
    Stor: { namn: 'Julgran Stor', hojd: '2,7–3 meter', pris: 8990, url: '/julgran/stor/', bild: '/img/stor-kontor-640.webp' },
  };
  const KEY = 'jg-cart';
  const kr = (n) => n.toLocaleString('sv-SE') + ' kr';
  const readCart = () => {
    try {
      const c = JSON.parse(localStorage.getItem(KEY) || '{}');
      return Object.fromEntries(Object.keys(PRODUKTER).map((k) => [k, Math.max(0, Math.min(50, parseInt(c[k], 10) || 0))]));
    } catch { return { Normal: 0, Stor: 0 }; }
  };
  let cart = readCart();
  const listeners = [];
  const saveCart = () => { localStorage.setItem(KEY, JSON.stringify(cart)); listeners.forEach((f) => f()); };
  const cartCount = () => Object.values(cart).reduce((a, b) => a + b, 0);
  const cartTotal = () => Object.entries(cart).reduce((a, [k, n]) => a + PRODUKTER[k].pris * n, 0);
  const renderBadge = () => document.querySelectorAll('[data-cart-count]').forEach((el) => {
    const n = cartCount(); el.textContent = n; el.hidden = n === 0;
  });
  listeners.push(renderBadge);
  renderBadge();
  window.addEventListener('storage', (e) => { if (e.key === KEY) { cart = readCart(); listeners.forEach((f) => f()); } });

  // ?storlek=normal|stor (gamla länkar och annonser) lägger granen i varukorgen
  const pre = new URLSearchParams(location.search).get('storlek');
  if (pre) {
    const k = pre.toLowerCase() === 'stor' ? 'Stor' : 'Normal';
    if (!cart[k]) { cart[k] = 1; saveCart(); }
  }

  // Bekräftelse när något läggs i varukorgen
  let toast;
  const showAdded = (k, n) => {
    toast?.remove();
    toast = document.createElement('div');
    toast.className = 'cart-toast';
    toast.setAttribute('role', 'status');
    toast.innerHTML = `<img src="${PRODUKTER[k].bild}" alt=""><div><p class="cart-toast-title">Tillagd i varukorgen</p><p>${n} × ${PRODUKTER[k].namn}, ${PRODUKTER[k].hojd}</p></div><div class="cart-toast-actions"><a class="btn btn-primary btn-sm" href="/varukorg/">Till varukorgen</a><button type="button" class="cart-toast-close">Fortsätt handla</button></div>`;
    document.body.appendChild(toast);
    requestAnimationFrame(() => toast.classList.add('is-in'));
    const t = toast;
    t.querySelector('.cart-toast-close').addEventListener('click', () => t.remove());
    setTimeout(() => { t.classList.remove('is-in'); setTimeout(() => t.remove(), 300); }, 7000);
  };

  // Antalsväljare på produktsidan
  document.querySelectorAll('[data-qty]').forEach((st) => {
    const inp = st.querySelector('input');
    st.querySelectorAll('[data-step]').forEach((b) => b.addEventListener('click', () => {
      inp.value = Math.min(50, Math.max(1, (parseInt(inp.value, 10) || 1) + Number(b.dataset.step)));
    }));
  });
  document.querySelectorAll('[data-add]').forEach((btn) => btn.addEventListener('click', () => {
    const k = btn.dataset.add;
    const qty = btn.closest('.pd-buy')?.querySelector('[data-qty] input');
    const n = Math.max(1, parseInt(qty?.value, 10) || 1);
    cart[k] = Math.min(50, cart[k] + n);
    saveCart();
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ ecommerce: null });
    window.dataLayer.push({ event: 'add_to_cart', ecommerce: { currency: 'SEK', value: PRODUKTER[k].pris * n, items: [{ item_id: k.toLowerCase(), item_name: 'Julgran ' + k, price: PRODUKTER[k].pris, quantity: n }] } });
    showAdded(k, n);
  }));

  // Storleksval på produktsidan: byter till den andra produktsidan på samma scrollhöjd
  document.querySelectorAll('input[name="pdsize"]').forEach((r) => r.addEventListener('change', () => {
    sessionStorage.setItem('jg-scroll', String(window.scrollY));
    location.href = r.dataset.url;
  }));
  const sy = sessionStorage.getItem('jg-scroll');
  if (sy && document.querySelector('.pd')) { sessionStorage.removeItem('jg-scroll'); window.scrollTo(0, Number(sy)); }

  // Bildgalleri på produktsidan: miniatyrer, pilar på bilden och piltangenterna
  const pdMain = document.getElementById('pdMain');
  const thumbs = [...document.querySelectorAll('.pd-thumb')];
  let pdIndex = 0;
  // Byt bild direkt när den nya är färdigladdad, så inget halvladdat eller hoppande syns.
  let pdToken = 0;
  const showPd = (i) => {
    if (!pdMain || !thumbs.length) return;
    const next = (i + thumbs.length) % thumbs.length;
    if (next === pdIndex && pdMain.dataset.ready) return;
    pdIndex = next;
    const t = thumbs[pdIndex];
    const img = t.querySelector('img');
    thumbs.forEach((x) => { x.classList.toggle('is-active', x === t); x.setAttribute('aria-pressed', String(x === t)); });
    const count = document.getElementById('pdCount');
    if (count) count.textContent = `${pdIndex + 1} / ${thumbs.length}`;
    const token = ++pdToken;
    const pre = new Image();
    pre.sizes = pdMain.sizes;
    pre.srcset = img.getAttribute('srcset') || '';
    pre.src = img.getAttribute('src');
    const swap = () => {
      if (token !== pdToken) return;
      pdMain.srcset = pre.srcset;
      pdMain.src = pre.src;
      pdMain.alt = img.alt;
      pdMain.style.objectPosition = img.style.objectPosition || '';
      pdMain.parentElement.classList.toggle('pd-main-product', /normal-gran/.test(pre.src));
    };
    pre.decode().catch(() => {}).then(swap);
  };
  if (pdMain) pdMain.dataset.ready = '1';
  thumbs.forEach((t, i) => t.addEventListener('click', () => showPd(i)));
  if (pdMain && thumbs.length > 1) {
    const box = pdMain.parentElement;
    box.insertAdjacentHTML('beforeend', `<button type="button" class="pd-arrow pd-prev" aria-label="Föregående bild"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg></button><button type="button" class="pd-arrow pd-next" aria-label="Nästa bild"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg></button><span class="pd-count" id="pdCount" aria-hidden="true">1 / ${thumbs.length}</span>`);
    box.querySelector('.pd-prev').addEventListener('click', () => showPd(pdIndex - 1));
    box.querySelector('.pd-next').addEventListener('click', () => showPd(pdIndex + 1));
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      if (e.target.closest('input, textarea, select, [contenteditable]') || e.altKey || e.metaKey || e.ctrlKey) return;
      e.preventDefault();
      showPd(pdIndex + (e.key === 'ArrowRight' ? 1 : -1));
    });
    // Svep på mobil
    let x0 = null;
    box.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
    box.addEventListener('touchend', (e) => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(dx) > 40) showPd(pdIndex + (dx < 0 ? 1 : -1));
    });
  }

  const form = document.getElementById('form');
  if (!form) return;

  const status = document.getElementById('status');
  const submit = document.getElementById('submit');
  const totalEl = document.getElementById('total');
  const linesEl = document.getElementById('cartLines');
  const addEl = document.getElementById('cartAdd');
  const emptyEl = document.getElementById('cartEmpty');

  // Varukorgens rader i kassan
  const renderCart = () => {
    linesEl.innerHTML = '';
    addEl.innerHTML = '';
    Object.entries(PRODUKTER).forEach(([k, p]) => {
      const n = cart[k];
      if (n > 0) {
        const li = document.createElement('li');
        li.className = 'cart-line';
        li.innerHTML = `<a class="cart-line-img" href="${p.url}"><img src="${p.bild}" alt=""></a>
          <div class="cart-line-body"><a href="${p.url}" class="cart-line-name">${p.namn}</a><span class="cart-line-meta">${p.hojd} · ${kr(p.pris)} st</span>
          <div class="cart-line-row"><div class="stepper stepper-sm"><button type="button" data-d="-1" aria-label="Färre ${p.namn}">−</button><input type="number" min="0" max="50" value="${n}" inputmode="numeric" aria-label="Antal ${p.namn}"><button type="button" data-d="1" aria-label="Fler ${p.namn}">+</button></div>
          <button type="button" class="cart-remove">Ta bort</button></div></div>
          <span class="cart-line-sum">${kr(p.pris * n)}</span>`;
        const inp = li.querySelector('input');
        const set = (v) => { cart[k] = Math.max(0, Math.min(50, v)); saveCart(); };
        li.querySelectorAll('[data-d]').forEach((b) => b.addEventListener('click', () => set(cart[k] + Number(b.dataset.d))));
        inp.addEventListener('change', () => set(parseInt(inp.value, 10) || 0));
        li.querySelector('.cart-remove').addEventListener('click', () => set(0));
        linesEl.appendChild(li);
      } else {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'cart-add-btn';
        b.innerHTML = `<img src="${p.bild}" alt=""><span><strong>Lägg till ${p.namn}</strong><small>${p.hojd} · ${kr(p.pris)}</small></span><span class="cart-add-plus" aria-hidden="true">+</span>`;
        b.addEventListener('click', () => { cart[k] = 1; saveCart(); });
        addEl.appendChild(b);
      }
    });
    emptyEl.hidden = cartCount() > 0;
    const sub = cartTotal();
    document.getElementById('sumSub').textContent = kr(sub);
    document.getElementById('sumVat').textContent = (sub * 0.25).toLocaleString('sv-SE', { minimumFractionDigits: sub % 4 ? 2 : 0, maximumFractionDigits: 2 }) + ' kr';
    totalEl.textContent = (sub * 1.25).toLocaleString('sv-SE', { minimumFractionDigits: sub % 4 ? 2 : 0, maximumFractionDigits: 2 }) + ' kr';
    submit.disabled = cartCount() === 0;
    if (cartCount() > 0) document.getElementById('cart').classList.remove('invalid');
  };
  listeners.push(renderCart);
  renderCart();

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
    if (cartCount() === 0) { document.getElementById('cart').classList.add('invalid'); emptyEl.hidden = false; emptyEl.textContent = 'Lägg till minst en gran i varukorgen.'; first ??= addEl.querySelector('button'); }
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
    data.rader = Object.entries(cart).filter(([, n]) => n > 0).map(([storlek, antal]) => ({ storlek, antal }));
    submit.disabled = true;
    submit.textContent = 'Skickar…';
    try {
      const res = await fetch('/api/forfragan/', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error(String(res.status));
      // Spårning: beställningens värde (exkl. moms) till GA4 och Google Ads via GTM
      const varde = cartTotal();
      const antalGranar = cartCount();
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ ecommerce: null });
      window.dataLayer.push({
        event: 'generate_lead',
        value: varde,
        currency: 'SEK',
        lead_storlek: data.rader.map((r) => r.storlek).join('+'),
        lead_antal: antalGranar,
        lead_leveransdag: data.datum,
        lead_tid: data.tid,
        transaction_id: 'jg-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        ecommerce: {
          value: varde,
          currency: 'SEK',
          items: data.rader.map((r) => ({ item_id: r.storlek.toLowerCase(), item_name: 'Julgran ' + r.storlek, price: PRODUKTER[r.storlek].pris, quantity: r.antal })),
        },
      });
      document.getElementById('cart').hidden = true;
      cart = { Normal: 0, Stor: 0 };
      saveCart();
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
      submit.textContent = 'Skicka beställning';
    }
  });
})();
