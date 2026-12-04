/* Home page: categories, picks, rates board, facts, delivery, PIN checks */
(() => {
  const { $, $$, esc, rs, kg, img, imgSet, pim, cat, cart, card, checkPin, loc, on } = window.PFUI;
  const PF = window.PF;
  const arrow = '<svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  const fromPrice = c => Math.min(...PF.products.filter(p => p.cat === c).map(p => p.price));

  /* ticker */
  const tick = PF.products.filter(p => p.pick);
  $('#ticker').insertAdjacentHTML('beforeend', tick.map(p => `<a href="${p.id}.html">${esc(p.name)}<span>${rs(p.price)}/kg</span></a>`).join('') + '<a class="all" href="#rates">All rates</a>');

  /* categories */
  $('#cats').innerHTML = PF.categories.map(c => `<a class="ccard rv" href="shop.html?cat=${c.id}">
    <img src="${img(c.img, 640)}" ${imgSet(c.img)} sizes="(max-width:640px) 50vw, 20vw" alt="" width="640" height="480" loading="lazy">
    <div class="cin"><h3>${esc(c.name)}</h3><span class="te">${esc(c.te)}</span>
    <div class="from"><span>From <b>${rs(fromPrice(c.id))}</b>/kg</span><i class="arr">${arrow}</i></div></div></a>`).join('');

  /* picks */
  $('#picks').innerHTML = PF.products.filter(p => p.pick).slice(0, 8).map(card).join('');

  /* rates board */
  const d = new Date();
  $('#today').textContent = 'Rates for ' + d.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });
  $('#ratesNote').textContent = PF.config.ratesNote;
  let active = PF.categories[0].id;
  const tabs = $('#tabs');
  tabs.innerHTML = PF.categories.map(c => `<button class="tab" role="tab" type="button" id="tab-${c.id}" aria-controls="rows" data-tab="${c.id}" aria-selected="${c.id === active}">${esc(c.short)}<span class="te">${esc(c.te)}</span></button>`).join('');
  const ctl = p => {
    const w = cart.items[p.id];
    return w ? `<div class="step" data-step="${p.id}"><button type="button" data-dec aria-label="Less ${esc(p.name)}">−</button><output aria-live="polite">${kg(w)}</output><button type="button" data-inc aria-label="More ${esc(p.name)}">+</button></div>`
             : `<button class="btn btn-add" type="button" data-add="${p.id}">Add 1 kg</button>`;
  };
  const rows = () => {
    $('#rows').setAttribute('aria-labelledby', 'tab-' + active);
    $('#rows').innerHTML = PF.products.filter(p => p.cat === active).map(p => `<li class="rrow">
      <img src="${img(pim(p), 640)}" alt="" width="72" height="54" loading="lazy">
      <div><h3><a href="${p.id}.html">${esc(p.name)}</a>${p.te ? ` <span class="te" style="color:var(--forest-3)">${esc(p.te)}</span>` : ''}</h3><p>${esc(p.d)}</p></div>
      <div class="rp"><b>${rs(p.price)}</b>per kg</div>
      <div class="rctl" id="ctl-${p.id}">${ctl(p)}</div></li>`).join('');
  };
  const paintCtl = () => PF.products.filter(p => p.cat === active).forEach(p => { const el = $('#ctl-' + p.id); if (el) el.innerHTML = ctl(p); });
  tabs.addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (!b) return; active = b.dataset.tab; $$('.tab', tabs).forEach(t => t.setAttribute('aria-selected', t === b)); rows(); });
  tabs.addEventListener('keydown', e => {
    if (!['ArrowRight', 'ArrowLeft'].includes(e.key)) return;
    const ts = $$('.tab', tabs), i = ts.indexOf(document.activeElement); if (i < 0) return;
    const n = ts[(i + (e.key === 'ArrowRight' ? 1 : -1) + ts.length) % ts.length]; n.focus(); n.click();
  });
  rows(); on(paintCtl);
  // deep link from ticker "#rates" keeps tab; category links set it
  const h = new URLSearchParams(location.search).get('rates'); if (h && cat(h)) $('#tab-' + h).click();

  /* facts: counted from the real catalogue */
  $('#facts').innerHTML = [
    [PF.products.length, 'cuts on today\'s list', 'Chicken, natu kodi, mutton, fish and prawns'],
    [PF.slots.length, 'delivery windows a day', 'Every day, 7 am to 9 pm'],
    [PF.areas.length, 'areas in west Hyderabad', 'And more coming'],
    ['0', 'minimum order', 'Order half a kilo if that is all you need']
  ].map(([n, a, b]) => `<div class="fact"><b>${n}</b><span>${a}</span><small>${esc(b)}</small></div>`).join('');

  /* delivery */
  $('#slots').innerHTML = PF.slots.map(s => `<li>${esc(s)}</li>`).join('');
  $('#atiles').innerHTML = PF.areas.map(a => `<li><svg aria-hidden="true"><use href="#pinf"/></svg><span>${esc(a.name)}<small>${a.pins.join(', ')}</small></span></li>`).join('');

  /* PIN checks */
  const runPin = (input, out, style) => {
    const r = checkPin(input.value); out.textContent = r.msg; out.className = style + ' ' + (r.ok ? 'yes' : 'no');
    if (r.ok && r.areas.length === 1) loc.set(r.areas[0].name);
  };
  $('#heroPin').addEventListener('submit', e => { e.preventDefault(); runPin($('#hp'), $('#hpOut'), 'out'); });
  $('#pin2b').addEventListener('click', () => runPin($('#pin2'), $('#pin2o'), 'pinout'));
  $('#pin2').addEventListener('keydown', e => { if (e.key === 'Enter') $('#pin2b').click(); });

  window.PFwatch && window.PFwatch();
})();
