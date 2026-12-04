/* Product detail: gallery, weight picker, estimate, add / buy now, delivery info, related, recently viewed */
(() => {
  const { $, $$, esc, rs, kg, img, imgSet, pim, cat, byId, cart, wish, loc, card, store, toast, on } = window.PFUI;
  const PF = window.PF;
  const id = document.body.dataset.pid || new URLSearchParams(location.search).get('id');
  const p = byId(id);
  if (p && !document.body.dataset.pid) { location.replace(p.id + '.html'); return; }
  if (!p) {
    $('#pdroot').innerHTML = `<div class="nores" style="margin:20px 0 60px"><h1 class="h-m" style="margin-bottom:10px">We could not find that cut.</h1><p class="muted">It may have been renamed. Today's full list is in the shop.</p><a class="btn" href="shop.html">Go to the shop</a></div>`;
    $('#related').innerHTML = PF.products.filter(x => x.pick).slice(0, 4).map(card).join(''); $('#relh').textContent = 'Counter picks';
    return;
  }
  const c = cat(p.cat);
  const shots = [{ src: img(pim(p), 1200), set: imgSet(pim(p)), alt: p.name }, { src: img(c.img, 1200), set: imgSet(c.img), alt: c.name }];

  document.title = `${p.name} — ${rs(p.price)}/kg | Pakka Fresh Hyderabad`;
  const md = document.querySelector('meta[name=description]'); if (md) md.content = `${p.name}${p.te ? ' (' + p.te + ')' : ''}: ${p.d} ${rs(p.price)} per kg, cut fresh and delivered in west Hyderabad.`;
  $('#pname').textContent = p.name; $('#pcrumb').textContent = c.name; $('#pcrumb').href = 'shop.html?cat=' + c.id;

  let w = 1;
  $('#pdroot').innerHTML = `<div class="pd" data-pid="${p.id}">
    <div class="gallery">
      <div class="main"><img id="gmain" src="${shots[0].src}" ${shots[0].set ? `srcset="${shots[0].set.slice(8, -1)}"` : ''} sizes="(max-width:900px) 100vw, 55vw" alt="${esc(shots[0].alt)}" width="1200" height="900"></div>
      ${shots.length > 1 ? `<div class="thumbs" role="group" aria-label="Photos">${shots.map((s, i) => `<button type="button" data-shot="${i}" aria-pressed="${i === 0}" aria-label="Photo ${i + 1}"><img src="${s.src.replace('-1200', '-640')}" alt="" width="96" height="72"></button>`).join('')}</div>` : ''}
      <p class="muted" style="font-size:.88rem;margin:0">Photos are representative. Your order is cut fresh to the description.</p>
    </div>
    <div>
      <p class="pcat">${esc(c.name)}${p.te ? ` <span class="te">${esc(p.te)}</span>` : ''}</p>
      <h1>${esc(p.name)}</h1>
      <p class="desc">${esc(p.d)}</p>
      <p class="pprice big" style="margin:18px 0 4px"><b>${rs(p.price)}</b> per kg</p>
      <p class="avail"><i></i>Available for every delivery window. Cut to order.</p>
      <p class="lbl" style="margin-top:22px" id="wl">Choose weight</p>
      <div class="wpick" role="group" aria-labelledby="wl">${PF.weights.map(x => `<button type="button" data-w="${x}" aria-pressed="${x === 1}">${kg(x)}</button>`).join('')}</div>
      <p class="est" aria-live="polite">Estimate <b id="est">${rs(p.price)}</b> <span class="muted">for <span id="estw">1 kg</span></span></p>
      <div class="buy">
        <button class="btn" type="button" id="addb">Add to basket</button>
        <button class="btn btn-lime" type="button" id="buyb">Buy now</button>
        <button class="btn btn-ghost" type="button" data-wish="${p.id}" aria-pressed="${wish.has(p.id)}" id="wishb" style="flex:0 0 auto">${wish.has(p.id) ? 'Saved' : 'Save'}</button>
      </div>
      <p class="muted" id="incart" style="margin:12px 0 0;font-weight:600"></p>
      <dl class="info">
        <div><dt>Delivery</dt><dd>Today or the next two days, in a window you choose: ${PF.slots.map(esc).join(', ')}.</dd></div>
        <div><dt>Delivering to</dt><dd><span data-loc>Choose area</span> · <button class="link" style="background:none;border:0;padding:0" type="button" data-open-loc>Change</button><br>We deliver in ${PF.areas.map(a => esc(a.name)).join(', ')}.</dd></div>
        <div><dt>Freshness</dt><dd>Never frozen. Cut by your area's shop when your slot starts.</dd></div>
        <div><dt>Price</dt><dd>${esc(PF.config.ratesNote)}</dd></div>
        <div><dt>Special cut</dt><dd>Smaller pieces, skin on or off, steaks or fillets? Write it in the notes at checkout.</dd></div>
      </dl>
    </div>
  </div>`;

  const paint = () => {
    $('#est').textContent = rs(p.price * w); $('#estw').textContent = kg(w);
    $$('.wpick button').forEach(b => b.setAttribute('aria-pressed', Number(b.dataset.w) === w));
    const inb = cart.items[p.id]; $('#incart').textContent = inb ? `${kg(inb)} already in your basket.` : '';
    $('#wishb').textContent = wish.has(p.id) ? 'Saved' : 'Save';
  };
  $('.wpick').addEventListener('click', e => { const b = e.target.closest('[data-w]'); if (b) { w = Number(b.dataset.w); paint(); } });
  $('#addb').addEventListener('click', e => { cart.add(p.id, w); const b = e.currentTarget; b.textContent = 'Added ✓'; b.classList.add('done'); setTimeout(() => { b.textContent = 'Add to basket'; b.classList.remove('done'); }, 1300); toast(`${kg(w)} ${p.name} added`, { href: 'cart.html', label: 'View basket' }); });
  $('#buyb').addEventListener('click', () => { cart.add(p.id, w); location.href = 'checkout.html'; });
  $('.thumbs') && $('.thumbs').addEventListener('click', e => { const b = e.target.closest('[data-shot]'); if (!b) return; const s = shots[b.dataset.shot]; const m = $('#gmain'); m.removeAttribute('srcset'); m.src = s.src; m.alt = s.alt; $$('.thumbs button').forEach(x => x.setAttribute('aria-pressed', x === b)); });
  on(paint); paint();

  $('#related').innerHTML = PF.products.filter(x => x.cat === p.cat && x.id !== p.id).concat(PF.products.filter(x => x.pick && x.cat !== p.cat)).slice(0, 4).map(card).join('');
  const rec = store.get('recent', []).filter(x => x !== p.id);
  const recP = rec.map(byId).filter(Boolean);
  if (recP.length) { $('#recent').hidden = false; $('#recentList').innerHTML = recP.slice(0, 8).map(card).join(''); }
  store.set('recent', [p.id, ...rec].slice(0, 10));

})();
