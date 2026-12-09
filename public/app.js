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

  // Bekräftelse när något läggs i varukorgen: växer fram ur varukorgsknappen i menyn
  let toast, toastTimer;
  const placeToast = (t) => {
    const btn = document.querySelector('.nav-cart');
    if (!btn) return;
    const r = btn.getBoundingClientRect();
    t.style.top = `${Math.round(r.bottom + 10)}px`;
    t.style.right = `${Math.max(12, Math.round(window.innerWidth - r.right))}px`;
    // Pilen pekar på varukorgsikonen
    const tr = t.getBoundingClientRect();
    t.style.setProperty('--arrow-x', `${Math.round(r.left + r.width / 2 - tr.left)}px`);
  };
  const closeToast = (t) => {
    t.classList.remove('is-in');
    t.classList.add('is-out');
    setTimeout(() => t.remove(), 220);
  };
  const showAdded = (k, n) => {
    if (toast) toast.remove();
    clearTimeout(toastTimer);
    toast = document.createElement('div');
    toast.className = 'cart-toast';
    toast.setAttribute('role', 'status');
    toast.innerHTML = `<span class="cart-toast-arrow" aria-hidden="true"></span><img src="${PRODUKTER[k].bild}" alt=""><div><p class="cart-toast-title"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>Tillagd i varukorgen</p><p>${n} × ${PRODUKTER[k].namn}, ${PRODUKTER[k].hojd}</p></div><div class="cart-toast-actions"><a class="btn btn-primary btn-sm" href="/varukorg/">Till varukorgen</a><button type="button" class="cart-toast-close">Fortsätt handla</button></div>`;
    document.body.appendChild(toast);
    placeToast(toast);
    const t = toast;
    requestAnimationFrame(() => requestAnimationFrame(() => t.classList.add('is-in')));
    // Varukorgsknappen "studsar" till när granen landar
    const btn = document.querySelector('.nav-cart');
    if (btn) { btn.classList.remove('bump'); void btn.offsetWidth; btn.classList.add('bump'); }
    t.querySelector('.cart-toast-close').addEventListener('click', () => closeToast(t));
    toastTimer = setTimeout(() => closeToast(t), 6000);
    t.addEventListener('pointerenter', () => clearTimeout(toastTimer));
    t.addEventListener('pointerleave', () => { toastTimer = setTimeout(() => closeToast(t), 3000); });
  };
  window.addEventListener('scroll', () => { if (toast?.isConnected) placeToast(toast); }, { passive: true });
  window.addEventListener('resize', () => { if (toast?.isConnected) placeToast(toast); });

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

  // Mobil: fast köpfält längst ner på produktsidan (ersätter ringknappen där)
  const buy = document.querySelector('.pd-buy');
  if (buy) {
    const addBtn = buy.querySelector('[data-add]');
    const k = addBtn.dataset.add;
    const bar = document.createElement('div');
    bar.className = 'pd-sticky';
    bar.innerHTML = `<div class="pd-sticky-info"><strong>${PRODUKTER[k].namn}</strong><span>${kr(PRODUKTER[k].pris)} <small>exkl. moms</small></span></div><button type="button" class="btn btn-primary">Lägg i varukorgen</button>`;
    bar.querySelector('button').addEventListener('click', () => addBtn.click());
    document.body.appendChild(bar);
    // Alltid synligt på mobil (CSS visar det bara under 820 px)
    document.body.classList.add('pd-sticky-on');
    requestAnimationFrame(() => bar.classList.add('is-in'));
  }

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
  const showPd = (i, onSwap) => {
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
      onSwap?.();
    };
    pre.decode().catch(() => {}).then(swap);
  };
  if (pdMain) pdMain.dataset.ready = '1';
  thumbs.forEach((t, i) => t.addEventListener('click', () => showPd(i)));
  // Förladda och avkoda alla galleribilder i rätt storlek direkt, så bytet (svep, pil, miniatyr) sker utan väntan
  const forladdade = [];
  const forladda = () => thumbs.forEach((t) => {
    const img = t.querySelector('img');
    const pre = new Image();
    pre.sizes = pdMain.sizes;
    pre.srcset = img.getAttribute('srcset') || '';
    pre.src = img.getAttribute('src');
    pre.decode().catch(() => {});
    forladdade.push(pre);
  });
  if (pdMain && thumbs.length > 1) {
    if (document.readyState === 'complete') forladda(); else window.addEventListener('load', forladda, { once: true });
  }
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
    // Svep på mobil: bilden följer fingret och glider ut/in åt det håll man sveper
    let sx = null, sy = 0, st = 0, dx = 0, horisontell = null, svepte = false;
    const EASE = 'cubic-bezier(0.2, 0.8, 0.2, 1)';
    const flytta = (x, ms) => { pdMain.style.transition = ms ? `transform ${ms}ms ${EASE}` : 'none'; pdMain.style.transform = x ? `translateX(${x}px)` : ''; };
    box.addEventListener('touchstart', (e) => {
      if (e.touches.length > 1) return;
      sx = e.touches[0].clientX; sy = e.touches[0].clientY; st = performance.now(); dx = 0; horisontell = null; svepte = false;
    }, { passive: true });
    box.addEventListener('touchmove', (e) => {
      if (sx === null) return;
      const x = e.touches[0].clientX - sx, y = e.touches[0].clientY - sy;
      if (horisontell === null && Math.abs(x) + Math.abs(y) > 8) horisontell = Math.abs(x) > Math.abs(y);
      if (!horisontell) return;
      e.preventDefault();
      dx = thumbs.length > 1 ? x : x * 0.3; // gummiband om det bara finns en bild
      flytta(dx, 0);
    }, { passive: false });
    box.addEventListener('touchend', () => {
      if (sx === null) return;
      sx = null;
      if (!horisontell) return;
      svepte = Math.abs(dx) > 6;
      const w = box.clientWidth;
      const fart = Math.abs(dx) / Math.max(1, performance.now() - st);
      const byt = thumbs.length > 1 && (Math.abs(dx) > w * 0.22 || (fart > 0.45 && Math.abs(dx) > 30));
      if (!byt) { flytta(0, 260); return; }
      const dir = dx < 0 ? 1 : -1;
      flytta(-dir * w, 220);
      setTimeout(() => {
        showPd(pdIndex + dir, () => {
          flytta(dir * w, 0);
          requestAnimationFrame(() => requestAnimationFrame(() => flytta(0, 280)));
        });
      }, 200);
    });
    // Ett svep ska inte öppna helskärmsvisaren
    pdMain.addEventListener('click', (e) => { if (svepte) { e.stopImmediatePropagation(); svepte = false; } }, true);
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

  // Kontaktformuläret (kontaktsidan) skickas till /api/kontakt/
  const kf = document.getElementById('kontaktForm');
  if (kf) kf.addEventListener('submit', async (e) => {
    e.preventDefault();
    const st = kf.querySelector('.form-status');
    const btn = kf.querySelector('button[type="submit"]');
    const d = Object.fromEntries(new FormData(kf));
    st.classList.remove('error');
    const fel = [];
    if (String(d.namn).trim().length < 2) fel.push(kf.namn);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(d.epost).trim())) fel.push(kf.epost);
    if (String(d.meddelande).trim().length < 5) fel.push(kf.meddelande);
    kf.querySelectorAll('.field').forEach((x) => x.classList.remove('invalid'));
    if (fel.length) { fel.forEach((el) => el.closest('.field').classList.add('invalid')); st.textContent = 'Fyll i namn, e-post och meddelande.'; st.classList.add('error'); fel[0].focus(); return; }
    btn.disabled = true; btn.textContent = 'Skickar…';
    try {
      const r = await fetch('/api/kontakt/', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d) });
      if (!r.ok) throw new Error(String(r.status));
      kf.hidden = true;
      const done = kf.parentElement.querySelector('.kt-done');
      done.querySelector('.kt-done-mail').textContent = d.epost;
      done.hidden = false;
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event: 'contact_form_submit' });
    } catch {
      st.textContent = 'Det gick inte att skicka just nu. Ring oss på +46 70 795 09 97 eller mejla info@julgransgruppen.se.';
      st.classList.add('error');
    } finally { btn.disabled = false; btn.textContent = 'Skicka meddelande'; }
  });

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
    const tm = document.getElementById('totalMobile'); if (tm) tm.textContent = kr(sub);
    const ti = document.getElementById('totalMobileInkl'); if (ti) ti.textContent = `${totalEl.textContent} inkl. moms`;
    submit.disabled = cartCount() === 0;
    if (cartCount() > 0) document.getElementById('cart').classList.remove('invalid');
  };
  listeners.push(renderCart);
  renderCart();

  // Mobil: sammanställningen visar "Gå till leverans"; betalsätt och skicka-knapp flyttas till slutet av formuläret
  const mq = matchMedia('(max-width: 1000px)');
  const mobilEnd = document.getElementById('coMobileEnd');
  const placePay = () => {
    const parts = [document.getElementById('payField'), document.getElementById('submit'), document.getElementById('status')].filter(Boolean);
    if (mq.matches && mobilEnd) parts.forEach((el) => mobilEnd.appendChild(el));
    else { const trust = document.querySelector('.co-sum .co-trust'); parts.forEach((el) => trust.before(el)); }
  };
  placePay();
  mq.addEventListener('change', placePay);
  document.querySelector('.co-next')?.addEventListener('click', (e) => {
    e.preventDefault();
    document.getElementById('coStart').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  });

  // Adressförslag (Google Places via /api/adress): fyller gata, postnummer och ort
  const adr = form.adress;
  const list = document.getElementById('adressList');
  if (adr && list) {
    const ny = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 12);
    let tok = ny(), timer, items = [], active = -1, avstangd = false, senast = '', fel = 0;
    adr.setAttribute('autocomplete', 'off');
    const stang = () => { list.hidden = true; adr.setAttribute('aria-expanded', 'false'); active = -1; adr.removeAttribute('aria-activedescendant'); };
    const markera = (i) => {
      active = i;
      [...list.children].forEach((li, n) => li.setAttribute('aria-selected', String(n === i)));
      if (i >= 0) adr.setAttribute('aria-activedescendant', `adr-${i}`); else adr.removeAttribute('aria-activedescendant');
    };
    const visa = () => {
      list.innerHTML = items.map((f, i) => `<li id="adr-${i}" role="option" aria-selected="false" data-i="${i}"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/></svg><span><strong></strong><small></small></span></li>`).join('');
      [...list.children].forEach((li, i) => { li.querySelector('strong').textContent = items[i].text; li.querySelector('small').textContent = items[i].sub; });
      list.hidden = !items.length;
      adr.setAttribute('aria-expanded', String(!!items.length));
      markera(-1);
    };
    const valj = async (i) => {
      const f = items[i]; if (!f) return;
      stang();
      adr.value = f.text;
      try {
        const d = await (await fetch(`/api/adress/?id=${encodeURIComponent(f.id)}&s=${tok}`)).json();
        if (d.ok) {
          if (d.gata) adr.value = d.gata;
          if (d.postnummer) form.postnummer.value = d.postnummer;
          if (d.ort) form.ort.value = d.ort;
          [adr, form.postnummer, form.ort].forEach((el) => el.dispatchEvent(new Event('input', { bubbles: true })));
        }
      } catch {}
      tok = ny();
      (form.postnummer.value ? form.meddelande : form.postnummer)?.focus();
    };
    adr.addEventListener('input', (e) => {
      clearTimeout(timer);
      // Ifyllning från ett valt förslag (eller webbläsarens autofyll) ska inte öppna listan igen
      if (!e.isTrusted || e.inputType === 'insertReplacementText' || !e.inputType) { stang(); return; }
      const q = adr.value.trim();
      if (avstangd || q.length < 3 || q === senast) { if (q.length < 3) stang(); return; }
      timer = setTimeout(async () => {
        senast = q;
        try {
          const r = await fetch(`/api/adress/?q=${encodeURIComponent(q)}&s=${tok}`);
          const d = await r.json();
          // Fel: försök igen vid nästa tangent; först efter tre fel i rad lämnas fältet åt webbläsarens autofyll
          if (!r.ok || !d.ok) { senast = ''; if (++fel >= 3) { avstangd = true; adr.setAttribute('autocomplete', 'street-address'); } stang(); return; }
          fel = 0;
          if (adr.value.trim() !== q || document.activeElement !== adr) return;
          items = d.forslag || []; visa();
        } catch { stang(); }
      }, 220);
    });
    adr.addEventListener('keydown', (e) => {
      if (list.hidden) return;
      if (e.key === 'ArrowDown') { e.preventDefault(); markera(Math.min(items.length - 1, active + 1)); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); markera(Math.max(-1, active - 1)); }
      else if (e.key === 'Enter' && active >= 0) { e.preventDefault(); valj(active); }
      else if (e.key === 'Escape') { stang(); }
    });
    list.addEventListener('mousedown', (e) => { const li = e.target.closest('li'); if (li) { e.preventDefault(); valj(Number(li.dataset.i)); } });
    adr.addEventListener('blur', () => setTimeout(stang, 120));
  }

  // Kortbetalning via Stripe: visas bara när den är aktiverad på servern
  const payField = document.getElementById('payField');
  // Betalsättet ligger i sammanställningen, utanför <form> (kopplat med form="form"), så det söks i hela dokumentet
  const payMode = () => (payField && !payField.hidden && document.querySelector('input[name="betalning"]:checked')?.value) || 'faktura';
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
  // ---------- Tackvy efter beställning: ordersammanställning, leverans och nästa steg ----------
  const escH = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const krD = (n) => n.toLocaleString('sv-SE', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }) + ' kr';
  const ICO = {
    check: '<path d="M20 6 9 17l-5-5"/>',
    cal: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    pin: '<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
    card: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>',
    doc: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v5h6M8 13h8M8 17h5"/>',
    mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
    truck: '<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.62l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>',
    recycle: '<path d="M7 19H4.815a1.83 1.83 0 0 1-1.57-.881 1.785 1.785 0 0 1-.004-1.784L7.196 9.5"/><path d="M11 19h8.203a1.83 1.83 0 0 0 1.556-.89 1.784 1.784 0 0 0 0-1.775l-1.226-2.12"/><path d="m14 16-3 3 3 3"/><path d="m9.344 5.811 1.093-1.892A1.83 1.83 0 0 1 11.985 3a1.784 1.784 0 0 1 1.546.888l3.943 6.843"/><path d="m13.378 9.633 4.096 1.098 1.097-4.096"/>',
  };
  const ico = (n) => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ICO[n]}</svg>`;
  const visaKvitto = (o) => {
    const box = document.getElementById('kvitto');
    if (!box) return;
    const rader = (o.rader || []).filter((r) => r.antal > 0);
    const sub = rader.reduce((a, r) => a + PRODUKTER[r.storlek].pris * r.antal, 0);
    const moms = sub * 0.25;
    const dag = o.datum ? new Date(o.datum + 'T12:00').toLocaleDateString('sv-SE', { weekday: 'long', day: 'numeric', month: 'long' }) : '';
    const betald = o.betalning === 'kort';
    const fornamn = String(o.namn || '').trim().split(/\s+/)[0];
    box.innerHTML = `
      <div class="kv-head">
        <span class="kv-check">${ico('check')}</span>
        <p class="kv-nr">Order ${escH(o.ordernr)}</p>
        <h1 class="kv-title">${fornamn ? `Tack, ${escH(fornamn)}.` : 'Tack.'} ${betald ? 'Betalningen är klar.' : 'Vi har tagit emot er beställning.'}</h1>
        <p class="kv-lead">En bekräftelse är skickad till <strong>${escH(o.epost)}</strong>. Vi hör av oss och bekräftar leveransen.</p>
      </div>
      <div class="kv-grid">
        <div class="kv-main">
          <section class="kv-card kv-delivery">
            <h2>Leverans</h2>
            <div class="kv-when">${ico('cal')}<div><strong>${escH(dag.charAt(0).toUpperCase() + dag.slice(1))}</strong><span>${escH(o.tid || '')}</span></div></div>
            <dl class="kv-facts">
              <div><dt>${ico('pin')}Adress</dt><dd>${escH(o.foretag)}<br>${escH(o.adress)}<br>${escH(o.postnummer)} ${escH(o.ort)}</dd></div>
              <div><dt>${ico(betald ? 'card' : 'doc')}Betalning</dt><dd>${betald ? 'Kort, betald. Kvitto kommer från Stripe.' : 'Faktura till företaget'}</dd></div>
            </dl>
          </section>
          <section class="kv-card">
            <h2>Så går det vidare</h2>
            <ol class="kv-steps">
              <li class="is-done"><span>${ico('check')}</span><div><strong>Beställningen är mottagen</strong><p>Bekräftelsen ligger i er inkorg.</p></div></li>
              <li><span>${ico('mail')}</span><div><strong>Vi bekräftar leveransen</strong><p>Vi hör av oss och bekräftar dag och tid.</p></div></li>
              <li><span>${ico('truck')}</span><div><strong>${escH(dag ? dag.charAt(0).toUpperCase() + dag.slice(1) : 'Leveransdagen')}${o.tid ? ', ' + escH(String(o.tid).replace(/^\S+\s/, '')) : ''}</strong><p>Vi bär in granen, sätter den i fot och pyntar den på plats.</p></div></li>
              <li><span>${ico('recycle')}</span><div><strong>Veckan efter trettondagen</strong><p>Vi tar ner pyntet, som ni behåller, och tar med granen till återvinning.</p></div></li>
            </ol>
          </section>
        </div>
        <aside class="kv-card kv-sum">
          <h2>Ordersammanställning</h2>
          <ul class="kv-lines">${rader.map((r) => `<li><img src="${PRODUKTER[r.storlek].bild}" alt=""><div><strong>${PRODUKTER[r.storlek].namn}</strong><span>${PRODUKTER[r.storlek].hojd} · ${r.antal} st</span></div><span>${krD(PRODUKTER[r.storlek].pris * r.antal)}</span></li>`).join('')}</ul>
          <dl class="co-totals">
            <div><dt>Leverans, pyntning och hämtning</dt><dd class="co-incl">Ingår</dd></div>
            <div class="co-total"><dt>Totalt <small>exkl. moms</small></dt><dd>${krD(sub)}</dd></div>
            <div class="co-vat"><dt>Moms 25 %</dt><dd>${krD(moms)}</dd></div>
            <div class="co-vat"><dt>${betald ? 'Betalt' : 'Att betala'} inkl. moms</dt><dd>${krD(sub + moms)}</dd></div>
          </dl>
          <p class="kv-note">Avboka kostnadsfritt fram till dagen före leverans. Frågor? Ring <a href="tel:+46707950997">+46 70 795 09 97</a> eller svara på bekräftelsemejlet.</p>
        </aside>
      </div>
      <div class="kv-actions"><a class="btn btn-primary btn-lg" href="/">Till startsidan</a><button type="button" class="btn btn-outline btn-lg" onclick="window.print()">Skriv ut</button></div>`;
    document.querySelector('.checkout .co-head').hidden = true;
    document.querySelector('.checkout .co-grid').hidden = true;
    box.hidden = false;
    window.scrollTo({ top: 0 });
    box.focus({ preventScroll: true });
    document.title = 'Tack för er beställning | Julgransgruppen';
  };

  if (qs.get('betald')) {
    const id = qs.get('betald');
    fetch('/api/betala-klar/?id=' + encodeURIComponent(id)).then((r) => r.json()).then((d) => {
      if (!d.ok || !d.paid) { status.textContent = 'Vi kunde inte bekräfta betalningen. Ring oss på +46 70 795 09 97 så hjälper vi er.'; status.classList.add('error'); return; }
      cart = { Normal: 0, Stor: 0 }; saveCart();
      visaKvitto({ ...d, betalning: 'kort', ordernr: 'JG-' + id.slice(-8).toUpperCase() });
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
      const ordernr = 'JG-' + String(window.dataLayer[window.dataLayer.length - 1].transaction_id).slice(-8).toUpperCase();
      const rader = data.rader.map((r) => ({ ...r }));
      cart = { Normal: 0, Stor: 0 };
      saveCart();
      visaKvitto({ ...data, rader, betalning: 'faktura', ordernr });
    } catch {
      status.textContent = 'Det gick inte att skicka just nu. Försök igen om en stund.';
      status.classList.add('error');
    } finally {
      submit.disabled = false;
      syncPay();
    }
  });
})();
