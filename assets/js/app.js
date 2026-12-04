/* Pakka Fresh shared UI: cart, wishlist, location, search, quick view, drawer, toasts */
(() => {
  const PF = window.PF;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const rs = n => '₹' + Math.round(n).toLocaleString('en-IN');
  const kg = q => (q % 1 ? q.toFixed(1) : q) + ' kg';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const byId = id => PF.products.find(p => p.id === id);
  const cat = id => PF.categories.find(c => c.id === id);
  const img = (name, w) => `assets/img/${name}-${w}.webp`;
  const pim = p => 'p-' + p.id;
  const imgSet = name => `srcset="${img(name, 640)} 640w, ${img(name, 1200)} 1200w"`;

  /* storage that never throws */
  const store = {
    get(k, d) { try { const v = localStorage.getItem('pf.' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('pf.' + k, JSON.stringify(v)); } catch (e) {} }
  };

  /* cart: { productId: kg } */
  const cart = {
    items: store.get('cart', {}),
    save() { Object.keys(this.items).forEach(k => { if (!byId(k) || this.items[k] <= 0) delete this.items[k]; }); store.set('cart', this.items); emit(); },
    add(id, w) { this.items[id] = Math.min(20, (this.items[id] || 0) + w); this.save(); },
    set(id, w) { this.items[id] = Math.max(0, Math.min(20, w)); this.save(); },
    remove(id) { delete this.items[id]; this.save(); },
    clear() { this.items = {}; this.save(); },
    lines() { return Object.entries(this.items).map(([id, w]) => ({ p: byId(id), w })).filter(l => l.p); },
    count() { return this.lines().length; },
    subtotal() { return this.lines().reduce((s, l) => s + l.p.price * l.w, 0); }
  };
  const wish = {
    ids: store.get('wish', []),
    has(id) { return this.ids.includes(id); },
    toggle(id) { this.ids = this.has(id) ? this.ids.filter(x => x !== id) : [...this.ids, id]; store.set('wish', this.ids); emit(); return this.has(id); }
  };
  const loc = {
    get() { return store.get('area', ''); },
    set(a) { store.set('area', a); emit(); }
  };
  const subs = [];
  const emit = () => subs.forEach(f => f());
  const on = f => { subs.push(f); };

  /* coupons */
  const coupon = {
    code: store.get('coupon', ''),
    apply(code) {
      const c = PF.coupons[code.trim().toUpperCase()];
      if (!c) return { ok: false, msg: 'This code is not valid.' };
      if (c.min && cart.subtotal() < c.min) return { ok: false, msg: `Add items worth ${rs(c.min)} or more to use this code.` };
      this.code = code.trim().toUpperCase(); store.set('coupon', this.code); emit(); return { ok: true, msg: c.note || 'Code applied.' };
    },
    clear() { this.code = ''; store.set('coupon', ''); emit(); },
    discount() {
      const c = PF.coupons[this.code]; if (!c) return 0;
      const s = cart.subtotal(); if (c.min && s < c.min) return 0;
      return c.type === 'pct' ? Math.round(s * c.value / 100) : Math.min(s, c.value);
    }
  };

  /* toast */
  const toast = (msg, action) => {
    let box = $('#toasts'); if (!box) { box = document.createElement('div'); box.id = 'toasts'; box.setAttribute('aria-live', 'polite'); document.body.append(box); }
    const t = document.createElement('div'); t.className = 'toast';
    const p = document.createElement('span'); p.textContent = msg; t.append(p);
    if (action) { const a = document.createElement('a'); a.href = action.href; a.textContent = action.label; t.append(a); }
    box.append(t); requestAnimationFrame(() => t.classList.add('in'));
    setTimeout(() => { t.classList.remove('in'); setTimeout(() => t.remove(), 400); }, 3200);
  };

  /* product card markup (shared by home, shop, product pages) */
  const card = p => {
    const c = cat(p.cat);
    return `<article class="pcard" data-pid="${p.id}">
      <a class="pimg" href="${p.id}.html" aria-label="${esc(p.name)}"><img src="${img(pim(p), 640)}" ${imgSet(pim(p))} sizes="(max-width:600px) 50vw, 25vw" alt="${esc(p.name)}" loading="lazy" width="640" height="480"></a>
      <button class="heart" type="button" data-wish="${p.id}" aria-pressed="${wish.has(p.id)}" aria-label="Save ${esc(p.name)}"><svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg></button>
      <button class="qv" type="button" data-quick="${p.id}">Quick view</button>
      <div class="pbody">
        <p class="pcat">${esc(c.short)}${p.te ? ` <span class="te">${esc(p.te)}</span>` : ''}</p>
        <h3><a href="${p.id}.html">${esc(p.name)}</a></h3>
        <p class="pprice"><b>${rs(p.price)}</b> per kg</p>
        <p class="avail"><i></i>Cut to order for your slot</p>
        <div class="pact">
          <label class="sr" for="w-${p.id}">Weight</label>
          <select id="w-${p.id}" class="wsel">${PF.weights.map(w => `<option value="${w}"${w === 1 ? ' selected' : ''}>${kg(w)}</option>`).join('')}</select>
          <button class="btn btn-add" type="button" data-add="${p.id}">Add</button>
        </div>
      </div>
    </article>`;
  };

  /* add from any card or page */
  const addFrom = btn => {
    const id = btn.dataset.add, scope = btn.closest('[data-pid], .pd, .qvbox') || document;
    const sel = $('.wsel', scope); const w = sel ? Number(sel.value) : 1;
    cart.add(id, w); const p = byId(id);
    btn.classList.add('done'); const t = btn.textContent; btn.textContent = 'Added ✓';
    setTimeout(() => { btn.classList.remove('done'); btn.textContent = t; }, 1300);
    bumpCart(); toast(`${kg(w)} ${p.name} added`, { href: 'cart.html', label: 'View basket' });
  };
  const bumpCart = () => { $$('.cartbtn').forEach(b => { b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); }); };

  /* header counts */
  const paintHeader = () => {
    const n = cart.count(), t = rs(cart.subtotal());
    $$('[data-cart-count]').forEach(e => { e.textContent = n; e.hidden = !n; });
    $$('[data-cart-total]').forEach(e => { e.textContent = t; });
    $$('[data-wish-count]').forEach(e => { e.textContent = wish.ids.length; e.hidden = !wish.ids.length; });
    const a = loc.get(); $$('[data-loc]').forEach(e => { e.textContent = a || 'Choose area'; });
    $$('[data-wish]').forEach(b => b.setAttribute('aria-pressed', wish.has(b.dataset.wish)));
    const bar = $('#mbar'); if (bar) { bar.classList.toggle('show', n > 0 && !document.body.classList.contains('no-mbar')); const s = $('[data-mbar-sub]', bar); if (s) s.textContent = n + (n === 1 ? ' item' : ' items'); }
  };
  on(paintHeader);

  /* modal helper */
  let lastFocus = null;
  const openModal = (id, html) => {
    $$('.modal.open').forEach(o => { o.classList.remove('open'); o.hidden = true; });
    const m = $('#' + id); if (html !== undefined) $('.mbody', m).innerHTML = html;
    if (!document.activeElement.closest('.modal')) lastFocus = document.activeElement; m.hidden = false; requestAnimationFrame(() => m.classList.add('open'));
    document.documentElement.classList.add('lock');
    const f = $('input, select, button:not(.mclose), a', $('.mbody', m)) || $('.mclose', m); setTimeout(() => f && f.focus(), 60);
  };
  const closeModal = m => { m.classList.remove('open'); document.documentElement.classList.remove('lock'); setTimeout(() => { m.hidden = true; }, 300); if (lastFocus) lastFocus.focus(); };

  /* cart drawer */
  const drawerHTML = () => {
    const ls = cart.lines();
    if (!ls.length) return `<div class="empty"><p>Your basket is empty.</p><a class="btn btn-lime" href="shop.html">Browse today's cuts</a></div>`;
    return `<ul class="dlines">${ls.map(l => `<li><img src="${img(pim(l.p), 640)}" alt="" width="64" height="48"><div><a href="${l.p.id}.html">${esc(l.p.name)}</a><span>${rs(l.p.price)}/kg</span><div class="mini" data-step="${l.p.id}"><button type="button" data-dec aria-label="Less">−</button><output>${kg(l.w)}</output><button type="button" data-inc aria-label="More">+</button></div></div><b>${rs(l.p.price * l.w)}</b></li>`).join('')}</ul>
      <div class="dsum"><p><span>Subtotal</span><b>${rs(cart.subtotal())}</b></p><p class="muted">Delivery fee ${PF.config.deliveryFee == null ? 'is confirmed on WhatsApp' : rs(PF.config.deliveryFee)}</p></div>
      <a class="btn btn-lime wide" href="checkout.html">Checkout</a><a class="btn btn-ghost wide" href="cart.html">View full basket</a>`;
  };
  const paintDrawer = () => { const d = $('#drawer'); if (d && !d.hidden) $('.mbody', d).innerHTML = drawerHTML(); };
  on(paintDrawer);

  /* search */
  const searchHTML = q => {
    const t = q.trim().toLowerCase();
    const hits = !t ? PF.products.filter(p => p.pick) : PF.products.filter(p => (p.name + ' ' + (p.te || '') + ' ' + p.d + ' ' + cat(p.cat).name + ' ' + cat(p.cat).te).toLowerCase().includes(t));
    if (!hits.length) return `<p class="muted pad">No cuts match "${esc(q)}". Try chicken, mutton, fish or prawns.</p>`;
    return `<p class="muted pad">${t ? hits.length + ' result' + (hits.length === 1 ? '' : 's') : 'Counter picks'}</p><ul class="slist">${hits.map(p => `<li><a href="${p.id}.html"><img src="${img(pim(p), 640)}" alt="" width="56" height="42"><span>${esc(p.name)}${p.te ? ` <em class="te">${esc(p.te)}</em>` : ''}</span><b>${rs(p.price)}/kg</b></a></li>`).join('')}</ul>`;
  };

  /* location */
  const locHTML = () => `<h2>Where should we deliver?</h2><p class="muted">We deliver in these areas of Hyderabad. Choose yours, or check with your PIN code.</p>
    <div class="areas-pick">${PF.areas.map(a => `<button type="button" class="apick" data-area="${esc(a.name)}" aria-pressed="${loc.get() === a.name}">${esc(a.name)}<small>${a.pins.join(', ')}</small></button>`).join('')}</div>
    <label for="pinIn" class="lbl">Or enter your PIN code</label><div class="row"><input id="pinIn" inputmode="numeric" maxlength="6" placeholder="6-digit PIN" autocomplete="postal-code"><button class="btn btn-dark" type="button" data-pin>Check</button></div><p id="pinOut" class="pinout" aria-live="polite"></p>`;
  const checkPin = v => {
    const pin = v.replace(/\D/g, '');
    if (pin.length !== 6) return { ok: false, msg: 'Enter a 6-digit PIN code.' };
    const hits = PF.areas.filter(a => a.pins.includes(pin));
    if (!hits.length) return { ok: false, msg: `We don't deliver to ${pin} yet. Message us on WhatsApp and we'll tell you when we start there.` };
    return { ok: true, areas: hits, msg: hits.length === 1 ? `Yes, we deliver to ${hits[0].name}.` : `Yes, we deliver to parts of ${pin}: ${hits.map(h => h.name).join(' and ')}. Choose your area above.` };
  };

  /* quick view */
  const qvHTML = p => { const c = cat(p.cat); return `<div class="qvbox pd" data-pid="${p.id}"><img src="${img(pim(p), 640)}" ${imgSet(pim(p))} sizes="(max-width:700px) 90vw, 420px" alt="${esc(p.name)}" width="640" height="480"><div><p class="pcat">${esc(c.name)}${p.te ? ` <span class="te">${esc(p.te)}</span>` : ''}</p><h2>${esc(p.name)}</h2><p>${esc(p.d)}</p><p class="pprice big"><b>${rs(p.price)}</b> per kg</p><div class="pact"><label class="sr" for="qvw">Weight</label><select id="qvw" class="wsel">${PF.weights.map(w => `<option value="${w}"${w === 1 ? ' selected' : ''}>${kg(w)}</option>`).join('')}</select><button class="btn btn-add" type="button" data-add="${p.id}">Add to basket</button></div><a class="more" href="${p.id}.html">See full details</a></div></div>`; };

  /* events */
  document.addEventListener('click', e => {
    const t = e.target.closest('button, a'); if (!t) return;
    if (t.dataset.add) { e.preventDefault(); addFrom(t); }
    else if (t.dataset.wish) { const s = wish.toggle(t.dataset.wish); toast(s ? 'Saved to your list' : 'Removed from your list', s ? { href: 'shop.html?saved=1', label: 'See saved' } : null); }
    else if (t.dataset.quick) { const p = byId(t.dataset.quick); if (p) openModal('qv', qvHTML(p)); }
    else if (t.matches('[data-open-cart]')) { e.preventDefault(); openModal('drawer', drawerHTML()); }
    else if (t.matches('[data-open-search]')) { e.preventDefault(); openModal('search', `<label class="sr" for="sq">Search cuts</label><input id="sq" class="sq" type="search" placeholder="Search chicken, mutton, korameenu…" autocomplete="off"><div id="sres">${searchHTML('')}</div>`); }
    else if (t.matches('[data-open-loc]')) { e.preventDefault(); openModal('loc', locHTML()); }
    else if (t.matches('[data-open-menu]')) { e.preventDefault(); openModal('menu'); }
    else if (t.matches('.mclose') || t.matches('[data-close]')) { closeModal(t.closest('.modal')); }
    else if (t.dataset.area !== undefined && t.classList.contains('apick')) { loc.set(t.dataset.area); $$('.apick').forEach(b => b.setAttribute('aria-pressed', b === t)); toast('Delivering to ' + t.dataset.area); setTimeout(() => closeModal(t.closest('.modal')), 350); }
    else if (t.matches('[data-pin]')) { const r = checkPin($('#pinIn').value), o = $('#pinOut'); o.textContent = r.msg; o.className = 'pinout ' + (r.ok ? 'yes' : 'no'); if (r.ok && r.areas.length === 1) { loc.set(r.areas[0].name); $$('.apick').forEach(b => b.setAttribute('aria-pressed', b.dataset.area === r.areas[0].name)); } }
    else if (t.closest('[data-step]') && (t.matches('[data-inc]') || t.matches('[data-dec]'))) { const id = t.closest('[data-step]').dataset.step; cart.set(id, (cart.items[id] || 0) + (t.matches('[data-inc]') ? .5 : -.5)); }
    else if (t.dataset.remove) { const p = byId(t.dataset.remove); cart.remove(t.dataset.remove); toast(p.name + ' removed'); }
  });
  document.addEventListener('input', e => { if (e.target.id === 'sq') $('#sres').innerHTML = searchHTML(e.target.value); });
  document.addEventListener('keydown', e => {
    const m = $('.modal.open'); if (!m) return;
    if (e.key === 'Escape') closeModal(m);
    if (e.key === 'Enter' && e.target.id === 'pinIn') $('[data-pin]').click();
    if (e.key === 'Tab') { const f = $$('a, button, input, select, textarea', m).filter(x => !x.disabled && x.offsetParent); if (!f.length) return; const a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
  });
  $$('.modal').forEach(m => m.addEventListener('click', e => { if (e.target === m) closeModal(m); }));

  /* header state on scroll */
  const head = $('.head');
  if (head) { const f = () => head.classList.toggle('solid', scrollY > 24 || !head.classList.contains('over')); addEventListener('scroll', f, { passive: true }); f(); }

  /* magnetic primary buttons on fine pointers */
  if (!reduce && matchMedia('(pointer:fine)').matches) {
    $$('.magnet').forEach(b => {
      b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .18}px,${(e.clientY - r.top - r.height / 2) * .28}px)`; });
      b.addEventListener('pointerleave', () => { b.style.transform = ''; });
    });
  }

  /* reveal images and blocks once, as they enter */
  if (!reduce && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }), { rootMargin: '0px 0px -8% 0px' });
    const watch = () => $$('.rv:not(.in)').forEach(el => io.observe(el));
    watch(); window.PFwatch = watch;
  } else { document.documentElement.classList.add('no-rv'); window.PFwatch = () => {}; }

  /* contact details from config; anything not set yet says so instead of showing a fake number */
  const C = PF.config;
  $$('[data-contact]').forEach(el => {
    const k = el.dataset.contact, v = C[k];
    if (!v) { el.innerHTML = '<span class="soon">Coming soon</span>'; return; }
    const href = k === 'whatsapp' ? 'https://wa.me/' + v : k === 'phone' ? 'tel:' + v.replace(/\s/g, '') : k === 'email' ? 'mailto:' + v : v;
    el.innerHTML = `<a class="link" href="${esc(href)}"${k === 'whatsapp' || k === 'instagram' ? ' target="_blank" rel="noopener"' : ''}>${esc(k === 'whatsapp' ? '+' + v : k === 'instagram' ? 'Instagram' : v)}</a>`;
  });
  $$('[data-social]').forEach(el => { if (C.instagram) el.innerHTML = `<a href="${esc(C.instagram)}" target="_blank" rel="noopener">Instagram</a>`; });

  paintHeader();
  window.PFUI = { $, $$, esc, rs, kg, img, imgSet, pim, cat, byId, cart, wish, loc, coupon, toast, card, checkPin, on, store, reduce, openModal };
})();
