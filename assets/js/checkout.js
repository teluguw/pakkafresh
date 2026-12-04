/* Checkout: day and slot, address with PIN serviceability, payment choice, WhatsApp order, confirmation */
(() => {
  const { $, $$, esc, rs, kg, cart, coupon, loc, store, toast, on } = window.PFUI;
  const PF = window.PF;
  document.body.classList.add('no-mbar');
  const st = { day: 0, slot: '', pay: 'UPI on delivery' };
  const days = [0, 1, 2].map(i => { const d = new Date(); d.setDate(d.getDate() + i); return d; });
  const dayName = (d, i) => i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : d.toLocaleDateString('en-IN', { weekday: 'long' });
  const slotStart = s => { const a = s.split(' to ')[0], h = parseInt(a, 10), suf = (a.match(/am|pm/) || s.match(/(am|pm)$/))[0]; return suf === 'pm' && h < 12 ? h + 12 : h; };
  const started = s => slotStart(s) <= new Date().getHours();

  if (!cart.count()) {
    $('#coroot').innerHTML = `<div class="nores" style="grid-column:1/-1"><p style="font-weight:700;font-size:1.2rem;margin:0 0 6px">Your basket is empty.</p><p class="muted" style="margin:0 0 20px">Add a cut first, then come back here to book delivery.</p><a class="btn" href="index.html#rates">See today's rates</a></div>`;
    return;
  }

  /* when */
  const paintDays = () => {
    $('#days').innerHTML = days.map((d, i) => { const open = i > 0 || PF.slots.some(s => !started(s)); return `<button type="button" class="choice" data-day="${i}" aria-pressed="${st.day === i}"${open ? '' : ' disabled'}>${dayName(d, i)}<small>${d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}${open ? '' : ' · closed'}</small></button>`; }).join('');
    $('#slots').innerHTML = PF.slots.map(s => { const off = st.day === 0 && started(s); return `<button type="button" class="choice" data-slot="${esc(s)}" aria-pressed="${st.slot === s}"${off ? ' disabled' : ''}>${esc(s)}${off ? '<small>Passed</small>' : ''}</button>`; }).join('');
  };
  if (!PF.slots.some(s => !started(s))) st.day = 1;
  paintDays();
  $('#days').addEventListener('click', e => { const b = e.target.closest('[data-day]'); if (!b) return; st.day = Number(b.dataset.day); if (st.day === 0 && st.slot && started(st.slot)) st.slot = ''; paintDays(); paintSum(); });
  $('#slots').addEventListener('click', e => { const b = e.target.closest('[data-slot]'); if (!b) return; st.slot = b.dataset.slot; paintDays(); paintSum(); $('#e-when').textContent = ''; });

  /* where */
  $('#area').insertAdjacentHTML('beforeend', PF.areas.map(a => `<option>${esc(a.name)}</option>`).join(''));
  const pinCheck = () => {
    const pin = $('#pin').value.replace(/\D/g, ''), area = PF.areas.find(a => a.name === $('#area').value), h = $('#pinHint');
    if (pin.length < 6) { h.textContent = area ? 'PIN for ' + area.name + ': ' + area.pins.join(' or ') : ''; h.style.color = ''; return null; }
    const hit = PF.areas.filter(a => a.pins.includes(pin));
    if (!hit.length) { h.textContent = `We don't deliver to ${pin} yet.`; h.style.color = 'var(--red)'; return false; }
    if (!area && hit.length === 1) $('#area').value = hit[0].name;
    const a2 = PF.areas.find(a => a.name === $('#area').value);
    if (a2 && !a2.pins.includes(pin)) { h.textContent = `${pin} is not ${a2.name}. Check the area or PIN.`; h.style.color = 'var(--red)'; return false; }
    h.textContent = 'We deliver here.'; h.style.color = 'var(--forest-3)'; return true;
  };
  const saved = store.get('me', null);
  const fill = m => { $('#name').value = m.name || ''; $('#phone').value = m.phone || ''; $('#area').value = m.area || ''; $('#pin').value = m.pin || ''; $('#addr').value = m.addr || ''; pinCheck(); };
  if (saved && saved.addr) {
    $('#savedAddr').innerHTML = `<div class="saved-addr"><p><b>${esc(saved.name)}</b>, ${esc(saved.addr)}, ${esc(saved.area)} ${esc(saved.pin || '')}</p><button class="btn btn-ghost" type="button" id="useSaved" style="min-height:42px">Use this address</button></div>`;
    $('#useSaved').addEventListener('click', () => { fill(saved); toast('Saved address filled in'); });
    fill(saved);
  } else if (loc.get()) $('#area').value = loc.get();
  $('#pin').addEventListener('input', pinCheck); $('#area').addEventListener('change', () => { pinCheck(); loc.set($('#area').value); });
  pinCheck();
  ['name', 'phone', 'area', 'pin', 'addr'].forEach(id => $('#' + id).addEventListener('input', () => { $('#' + id).closest('.fld').classList.remove('bad'); $('#e-where').textContent = ''; }));

  /* pay */
  $('#pay').addEventListener('click', e => { const b = e.target.closest('[data-pay]'); if (!b) return; st.pay = b.dataset.pay; $$('#pay [data-pay]').forEach(x => x.setAttribute('aria-pressed', x === b)); });

  /* summary */
  const dateText = () => days[st.day].toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });
  let placed = false;
  const paintSum = () => {
    if (placed) return;
    const ls = cart.lines(); if (!ls.length) { location.href = 'cart.html'; return; }
    const sub = cart.subtotal(), disc = coupon.discount(), fee = PF.config.deliveryFee;
    $('#cosum').innerHTML = `<h2>Your order</h2><dl>${ls.map(l => `<div><dt>${esc(l.p.name)} <span class="muted">× ${kg(l.w)}</span></dt><dd>${rs(l.p.price * l.w)}</dd></div>`).join('')}
      ${disc ? `<div><dt>Code ${esc(coupon.code)}</dt><dd>− ${rs(disc)}</dd></div>` : ''}
      <div><dt>Delivery</dt><dd>${fee == null ? '<span class="muted" style="font-weight:600">On WhatsApp</span>' : fee === 0 ? 'Free' : rs(fee)}</dd></div>
      <div class="tot"><dt>Estimate</dt><dd>${rs(sub - disc + (fee || 0))}</dd></div></dl>
      <p class="muted" style="margin:6px 0 14px;font-size:.92rem">${st.slot ? `<b style="color:var(--ink)">${dayName(days[st.day], st.day)}, ${esc(st.slot)}</b>` : 'No delivery time chosen yet.'}</p>
      ${PF.config.whatsapp ? '' : '<p class="flag">The business WhatsApp number is not set yet, so WhatsApp will ask you who to send the order to.</p>'}
      <button class="btn btn-lime wide" type="button" id="place">${'<svg aria-hidden="true" style="fill:none;stroke:currentColor;stroke-width:1.8"><use href="#i-wa"/></svg>'}Send order on WhatsApp</button>
      <a class="btn btn-ghost wide" href="cart.html" style="margin-top:10px">Edit basket</a>
      <p class="note">${esc(PF.config.ratesNote)}</p>`;
    $('#place').addEventListener('click', place);
  };
  on(paintSum); paintSum();

  /* validate and send */
  const bad = (id, groupId, msg) => { if (id) $('#' + id).closest('.fld').classList.add('bad'); const g = $('#' + groupId); $('#e-' + groupId.slice(2)).textContent = msg; g.classList.remove('shake'); void g.offsetWidth; g.classList.add('shake'); g.scrollIntoView({ behavior: 'smooth', block: 'center' }); };
  const msg = (o) => [
    'New order - Pakka Fresh', 'Order: ' + o.ref, '',
    'Name: ' + o.name, 'Mobile: ' + o.phone, 'Area: ' + o.area + ' ' + o.pin, 'Address: ' + o.addr,
    'Delivery: ' + o.when, '', 'Items:',
    ...o.lines.map(l => `• ${l.name}: ${kg(l.w)} (${rs(l.price * l.w)})`), '',
    'Estimate: ' + rs(o.total) + (PF.config.deliveryFee == null ? ' + delivery' : ''),
    ...(o.code ? ['Code: ' + o.code] : []),
    'Payment: ' + o.pay, ...(o.notes ? ['Notes: ' + o.notes] : [])
  ].join('\n');
  function place() {
    if (!st.slot) return bad(null, 'g-when', 'Please pick a delivery time.');
    $('#e-where').textContent = '';
    const name = $('#name').value.trim(), phone = $('#phone').value.replace(/\D/g, '').replace(/^91(?=\d{10}$)/, ''), area = $('#area').value, pin = $('#pin').value.replace(/\D/g, ''), addr = $('#addr').value.trim();
    if (!name) return bad('name', 'g-where', 'Please add your name.');
    if (!/^[6-9]\d{9}$/.test(phone)) return bad('phone', 'g-where', 'Please enter a 10-digit mobile number.');
    if (!area) return bad('area', 'g-where', 'Please choose your area.');
    if (pinCheck() !== true) return bad('pin', 'g-where', pin.length === 6 ? $('#pinHint').textContent : 'Please enter your 6-digit PIN code.');
    if (addr.length < 8) return bad('addr', 'g-where', 'Please add your house number, street and a landmark.');
    const d = new Date(), ref = 'PF-' + d.toISOString().slice(2, 10).replace(/-/g, '') + '-' + Math.random().toString(36).slice(2, 6).toUpperCase();
    const o = { ref, name, phone, area, pin, addr, when: dateText() + ', ' + st.slot, pay: st.pay, notes: $('#notes').value.trim(), code: coupon.discount() ? coupon.code : '',
      lines: cart.lines().map(l => ({ id: l.p.id, name: l.p.name, price: l.p.price, w: l.w })), total: cart.subtotal() - coupon.discount() + (PF.config.deliveryFee || 0) };
    if ($('#remember').checked) store.set('me', { name, phone, area, pin, addr }); else store.set('me', null);
    const text = msg(o), href = 'https://wa.me/' + (PF.config.whatsapp || '') + '?text=' + encodeURIComponent(text);
    store.set('last', { ...o, text, at: d.toISOString() });
    placed = true;
    window.open(href, '_blank', 'noopener');
    cart.clear(); coupon.clear();
    done(o, text, href);
  }
  function done(o, text, href) {
    document.body.classList.remove('no-mbar');
    $('.page-head h1').textContent = 'Almost done';
    $('.page-head .lede').textContent = 'Your order message is ready in WhatsApp. It is placed once you press send there.';
    $('#coroot').innerHTML = `<div class="step-card done-box" style="grid-column:1/-1">
      <div class="tick"><svg viewBox="0 0 24 24"><use href="#i-check"/></svg></div>
      <h2 class="h-m">Order ${esc(o.ref)}</h2>
      <p class="muted" style="margin:8px 0 0">${esc(o.when)}. We confirm the final weight and amount on WhatsApp before we cut.</p>
      <pre id="otext">${esc(text)}</pre>
      <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">
        <a class="btn btn-lime" href="${esc(href)}" target="_blank" rel="noopener">Open WhatsApp again</a>
        <button class="btn btn-ghost" type="button" id="copyo">Copy order text</button>
        <a class="btn btn-ghost" href="index.html">Back to home</a>
      </div><p class="pinout yes" id="copyok" aria-live="polite"></p></div>`;
    $('#copyo').addEventListener('click', () => navigator.clipboard.writeText(text).then(() => { $('#copyok').textContent = 'Order text copied.'; }, () => { $('#copyok').textContent = 'Copy is blocked here. Use the WhatsApp button.'; }));
    scrollTo({ top: 0, behavior: 'smooth' });
  }
})();
