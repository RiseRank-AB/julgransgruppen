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
    Normal: { namn: 'Julgran Normal', hojd: '2–2,2 meter', pris: 6490, url: '/julgran/normal/', bild: '/img/kontor-normal-640.webp' },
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
      if (e.target.closest('input, textarea, select, [contenteditable], dialog') || e.altKey || e.metaKey || e.ctrlKey) return;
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

  // ---------- Bildvisare i helskärm (klicka på produktbilden) ----------
  if (pdMain && thumbs.length) {
    const big = (img) => {
      const set = (img.getAttribute('srcset') || '').split(',').map((x) => x.trim().split(' ')[0]).filter(Boolean);
      return set[set.length - 1] || img.getAttribute('src');
    };
    const bilder = thumbs.map((t) => { const i = t.querySelector('img'); return { src: big(i), thumb: i.getAttribute('src'), alt: i.alt }; });
    const titel = document.querySelector('.pd-info h1')?.textContent || 'Bild';
    const dlg = document.createElement('dialog');
    dlg.className = 'lb';
    dlg.setAttribute('aria-label', `${titel}, bildvisare`);
    dlg.setAttribute('autofocus', '');
    dlg.tabIndex = -1;
    dlg.innerHTML = `
      <div class="lb-top"><span class="lb-count" aria-live="polite"></span><span class="lb-title">${titel}</span>
        <button type="button" class="lb-btn lb-close" aria-label="Stäng bildvisaren"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg></button></div>
      <div class="lb-stage"><div class="lb-track"><img class="lb-img" alt="" draggable="false"></div>
        ${bilder.length > 1 ? `<button type="button" class="lb-btn lb-nav lb-prev" aria-label="Föregående bild"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg></button>
        <button type="button" class="lb-btn lb-nav lb-next" aria-label="Nästa bild"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg></button>` : ''}
      </div>
      <div class="lb-thumbs">${bilder.length > 1 ? bilder.map((b, i) => `<button type="button" class="lb-thumb" data-i="${i}" aria-label="Visa bild ${i + 1}"><img src="${b.thumb}" alt=""></button>`).join('') : ''}</div>
      <p class="lb-hint">Klicka på bilden för att zooma</p>`;
    document.body.appendChild(dlg);
    const lbImg = dlg.querySelector('.lb-img');
    const track = dlg.querySelector('.lb-track');
    const stage = dlg.querySelector('.lb-stage');
    let lbIndex = 0;
    let zoomed = false;
    let lastFocus = null;

    const setZoom = (on, x, y) => {
      zoomed = on;
      dlg.classList.toggle('is-zoomed', on);
      if (on && x != null) lbImg.style.transformOrigin = `${x}% ${y}%`;
      if (!on) lbImg.style.transformOrigin = '';
    };
    const lbShow = (i) => {
      lbIndex = (i + bilder.length) % bilder.length;
      const b = bilder[lbIndex];
      setZoom(false);
      lbImg.src = b.src;
      lbImg.alt = b.alt;
      dlg.querySelector('.lb-count').textContent = bilder.length > 1 ? `${lbIndex + 1} / ${bilder.length}` : '';
      dlg.querySelectorAll('.lb-thumb').forEach((t, n) => { t.classList.toggle('is-active', n === lbIndex); t.setAttribute('aria-current', n === lbIndex ? 'true' : 'false'); });
      // Förladda grannarna så bläddringen går direkt
      [lbIndex + 1, lbIndex - 1].forEach((n) => { const im = new Image(); im.src = bilder[(n + bilder.length) % bilder.length].src; });
    };
    const lbOpen = (i) => {
      lastFocus = document.activeElement;
      lbShow(i);
      dlg.showModal();
      document.documentElement.classList.add('lb-open');
    };
    const lbClose = () => { dlg.close(); };
    dlg.addEventListener('close', () => {
      document.documentElement.classList.remove('lb-open');
      setZoom(false);
      showPd(lbIndex);
      lastFocus?.focus?.();
    });

    pdMain.style.cursor = 'zoom-in';
    pdMain.addEventListener('click', () => lbOpen(pdIndex));
    dlg.querySelector('.lb-close').addEventListener('click', lbClose);
    dlg.querySelector('.lb-prev')?.addEventListener('click', () => lbShow(lbIndex - 1));
    dlg.querySelector('.lb-next')?.addEventListener('click', () => lbShow(lbIndex + 1));
    dlg.querySelectorAll('.lb-thumb').forEach((t) => t.addEventListener('click', () => lbShow(Number(t.dataset.i))));
    // Klick på tom yta stänger; klick på bilden zoomar
    stage.addEventListener('click', (e) => {
      if (e.target === lbImg) {
        const r = lbImg.getBoundingClientRect();
        setZoom(!zoomed, ((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100);
      } else if (e.target === stage || e.target === track) lbClose();
    });
    // Inzoomad: bilden följer muspekaren
    lbImg.addEventListener('mousemove', (e) => {
      if (!zoomed) return;
      const r = lbImg.getBoundingClientRect();
      lbImg.style.transformOrigin = `${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`;
    });
    dlg.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); e.stopPropagation(); lbShow(lbIndex - 1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); lbShow(lbIndex + 1); }
      else if (e.key === 'Home') { e.preventDefault(); lbShow(0); }
      else if (e.key === 'End') { e.preventDefault(); lbShow(bilder.length - 1); }
    });

    // Svep: bilden följer fingret, släpp förbi tröskeln (eller snabbt) för att byta
    let sx = null, st = 0, dx = 0;
    stage.addEventListener('touchstart', (e) => {
      if (zoomed || e.touches.length > 1) return;
      sx = e.touches[0].clientX; st = performance.now(); dx = 0;
      track.style.transition = 'none';
    }, { passive: true });
    stage.addEventListener('touchmove', (e) => {
      if (sx === null) return;
      dx = e.touches[0].clientX - sx;
      if (bilder.length < 2) dx *= 0.3;
      track.style.transform = `translateX(${dx}px)`;
    }, { passive: true });
    stage.addEventListener('touchend', () => {
      if (sx === null) return;
      const v = Math.abs(dx) / Math.max(1, performance.now() - st);
      const go = bilder.length > 1 && (Math.abs(dx) > stage.clientWidth * 0.2 || (v > 0.5 && Math.abs(dx) > 30));
      track.style.transition = 'transform 240ms cubic-bezier(0.2, 0.8, 0.2, 1)';
      if (go) {
        const dir = dx < 0 ? 1 : -1;
        track.style.transform = `translateX(${-dir * stage.clientWidth}px)`;
        setTimeout(() => {
          track.style.transition = 'none';
          lbShow(lbIndex + dir);
          track.style.transform = `translateX(${dir * stage.clientWidth * 0.25}px)`;
          requestAnimationFrame(() => { track.style.transition = 'transform 240ms cubic-bezier(0.2, 0.8, 0.2, 1)'; track.style.transform = ''; });
        }, 200);
      } else {
        track.style.transform = '';
      }
      sx = null;
    });
    // Dubbeltryck zoomar på mobil
    let lastTap = 0;
    lbImg.addEventListener('touchend', (e) => {
      const now = Date.now();
      if (now - lastTap < 300) {
        const t = e.changedTouches[0]; const r = lbImg.getBoundingClientRect();
        setZoom(!zoomed, ((t.clientX - r.left) / r.width) * 100, ((t.clientY - r.top) / r.height) * 100);
        e.preventDefault();
      }
      lastTap = now;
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

  // Kortbetalning via Stripe: visas bara när den är aktiverad på servern
  const payField = document.getElementById('payField');
  const payMode = () => (payField && !payField.hidden && form.querySelector('input[name="betalning"]:checked')?.value) || 'faktura';
  const submitLabel = () => (payMode() === 'kort' ? 'Gå till betalning' : 'Skicka beställning');
  const syncPay = () => { submit.textContent = submitLabel(); };
  // I testläge visas kortvalet bara för den som öppnat kassan med ?stripetest=1 (sparas i webbläsaren)
  if (new URLSearchParams(location.search).get('stripetest') === '1') localStorage.setItem('jg-stripetest', '1');
  if (new URLSearchParams(location.search).get('stripetest') === '0') localStorage.removeItem('jg-stripetest');
  fetch('/api/betala/').then((r) => r.json()).then((d) => {
    if (!d.enabled || !payField) return;
    if (d.test && localStorage.getItem('jg-stripetest') !== '1') return;
    payField.hidden = false;
    document.getElementById('coIntro').textContent = 'Välj leveransdag och fyll i uppgifterna. Betala med kort direkt eller mot faktura.';
    syncPay();
  }).catch(() => {});
  payField?.addEventListener('change', syncPay);

  // Tillbaka från Stripe
  const qs = new URLSearchParams(location.search);
  const visaKlar = (epost, betald) => {
    document.getElementById('cart').hidden = true;
    form.hidden = true;
    const done = document.getElementById('done');
    done.querySelector('.form-done-title').textContent = betald ? 'Tack, betalningen är klar' : 'Tack, vi har tagit emot er beställning';
    document.getElementById('doneEmail').textContent = epost;
    done.hidden = false;
  };
  if (qs.get('betald')) {
    const id = qs.get('betald');
    fetch('/api/betala-klar/?id=' + encodeURIComponent(id)).then((r) => r.json()).then((d) => {
      if (!d.ok || !d.paid) { status.textContent = 'Vi kunde inte bekräfta betalningen. Ring oss på +46 70 795 09 97 så hjälper vi er.'; status.classList.add('error'); return; }
      cart = { Normal: 0, Stor: 0 }; saveCart();
      visaKlar(d.epost, true);
      // Spårning en gång per betalning (exkl. moms, samma som fakturaflödet)
      if (!sessionStorage.getItem('jg-spar-' + id)) {
        sessionStorage.setItem('jg-spar-' + id, '1');
        window.dataLayer = window.dataLayer || [];
        window.dataLayer.push({ ecommerce: null });
        window.dataLayer.push({
          event: 'generate_lead', value: d.pris, currency: 'SEK', lead_betalning: 'kort',
          lead_storlek: d.rader.map((r) => r.storlek).join('+'), lead_antal: d.rader.reduce((a, r) => a + r.antal, 0),
          lead_leveransdag: d.datum, lead_tid: d.tid, transaction_id: id,
          ecommerce: { value: d.pris, currency: 'SEK', transaction_id: id, items: d.rader.map((r) => ({ item_id: r.storlek.toLowerCase(), item_name: 'Julgran ' + r.storlek, price: PRODUKTER[r.storlek].pris, quantity: r.antal })) },
        });
      }
      history.replaceState(null, '', '/varukorg/');
    }).catch(() => {});
  } else if (qs.get('avbruten')) {
    status.textContent = 'Betalningen avbröts. Varukorgen finns kvar, försök igen eller välj faktura.';
    history.replaceState(null, '', '/varukorg/');
  }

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
    if (payMode() === 'kort') {
      submit.textContent = 'Öppnar betalningen…';
      try {
        // Ett id per beställningsförsök: samma uppgifter ger samma Stripe-session
        const sig = JSON.stringify(data);
        if (sessionStorage.getItem('jg-order-sig') !== sig) {
          sessionStorage.setItem('jg-order-sig', sig);
          sessionStorage.setItem('jg-order-id', Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10));
        }
        data.order_id = sessionStorage.getItem('jg-order-id');
        const res = await fetch('/api/betala/', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
        const d = await res.json();
        if (!res.ok || !d.url) throw new Error(d.error || String(res.status));
        location.href = d.url;
        return;
      } catch (err) {
        status.textContent = 'Kortbetalningen gick inte att starta. Försök igen eller välj faktura.';
        status.classList.add('error');
        submit.disabled = false;
        syncPay();
        return;
      }
    }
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
        lead_betalning: 'faktura',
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
      syncPay();
    }
  });
})();
