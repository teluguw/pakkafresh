/* Cart page: live lines, quantity, remove, coupon, price breakdown */
(() => {
  const { $, esc, rs, kg, img, pim, cat, cart, coupon, card, on } = window.PFUI;
  const PF = window.PF;
  const hasCoupons = Object.keys(PF.coupons).length > 0;
  let couponMsg = '';

  const summary = () => {
    const sub = cart.subtotal(), disc = coupon.discount(), fee = PF.config.deliveryFee;
    return `<aside class="summary" aria-label="Order summary"><h2>Summary</h2><dl>
      <div><dt>Items (${cart.count()})</dt><dd>${rs(sub)}</dd></div>
      ${disc ? `<div><dt>Code ${esc(coupon.code)}</dt><dd>− ${rs(disc)}</dd></div>` : ''}
      <div><dt>Delivery</dt><dd>${fee == null ? '<span class="muted" style="font-weight:600">Confirmed on WhatsApp</span>' : fee === 0 ? 'Free' : rs(fee)}</dd></div>
      <div class="tot"><dt>Estimate</dt><dd>${rs(sub - disc + (fee || 0))}</dd></div></dl>
      ${hasCoupons ? `<details class="coupon"${coupon.code ? ' open' : ''}><summary>Have a code?</summary><div class="row"><label class="sr" for="cc">Code</label><input id="cc" value="${esc(coupon.code)}" placeholder="Enter code" autocapitalize="characters"><button class="btn btn-dark" type="button" id="ccb">${coupon.code ? 'Remove' : 'Apply'}</button></div><p class="msg" id="ccm" aria-live="polite">${esc(couponMsg)}</p></details>` : ''}
      <a class="btn btn-lime wide" href="checkout.html" style="margin-top:16px">Checkout</a>
      <a class="btn btn-ghost wide" href="shop.html" style="margin-top:10px">Add more cuts</a>
      <p class="note">${esc(PF.config.ratesNote)} You pay on delivery by UPI or cash.</p></aside>`;
  };
  const render = () => {
    const ls = cart.lines();
    if (!ls.length) {
      $('#cartroot').innerHTML = `<div class="nores" style="grid-column:1/-1"><p style="font-weight:700;font-size:1.2rem;margin:0 0 6px">Your basket is empty.</p><p class="muted" style="margin:0 0 20px">Today's rates are on the home page. Add a cut and it shows up here.</p><a class="btn" href="index.html#rates">See today's rates</a> <a class="btn btn-ghost" href="shop.html">Browse the shop</a></div>
        <section class="strip" style="grid-column:1/-1;margin-top:20px"><h2>Counter picks</h2><div class="grid">${PF.products.filter(p => p.pick).slice(0, 4).map(card).join('')}</div></section>`;
      return;
    }
    $('#cartroot').innerHTML = `<ul class="clines">${ls.map(l => `<li class="cl">
      <a href="${l.p.id}.html"><img src="${img(pim(l.p), 640)}" alt="" width="110" height="82"></a>
      <div><h3><a href="${l.p.id}.html">${esc(l.p.name)}</a></h3><p class="muted" style="margin:2px 0 0;font-size:.92rem">${rs(l.p.price)} per kg</p>
        <div class="meta"><div class="step" data-step="${l.p.id}"><button type="button" data-dec aria-label="Less ${esc(l.p.name)}">−</button><output>${kg(l.w)}</output><button type="button" data-inc aria-label="More ${esc(l.p.name)}">+</button></div><button class="rm" type="button" data-remove="${l.p.id}">Remove</button></div></div>
      <div class="lt">${rs(l.p.price * l.w)}</div></li>`).join('')}</ul>${summary()}`;
  };
  document.addEventListener('click', e => {
    if (e.target.id !== 'ccb') return;
    if (coupon.code) { coupon.clear(); couponMsg = 'Code removed.'; }
    else { const r = coupon.apply($('#cc').value); couponMsg = r.msg; if (!r.ok) { render(); $('#ccm').style.color = 'var(--red)'; return; } }
    render();
  });
  on(render); render();
})();
