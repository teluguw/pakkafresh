/* Shop listing: category, price, saved and basket filters; search; sort; recently viewed */
(() => {
  const { $, $$, esc, rs, cat, byId, cart, wish, card, store, on } = window.PFUI;
  const PF = window.PF;
  const qs = new URLSearchParams(location.search);
  const maxP = Math.ceil(Math.max(...PF.products.map(p => p.price)) / 10) * 10;
  const minP = Math.floor(Math.min(...PF.products.map(p => p.price)) / 10) * 10;
  const st = { cats: new Set(qs.get('cat') && cat(qs.get('cat')) ? [qs.get('cat')] : []), max: maxP, saved: qs.get('saved') === '1', incart: false, q: qs.get('q') || '', sort: 'featured' };

  $('#fcats').innerHTML = PF.categories.map(c => `<label class="chk"><input type="checkbox" value="${c.id}"${st.cats.has(c.id) ? ' checked' : ''}> ${esc(c.name)} <small>${PF.products.filter(p => p.cat === c.id).length}</small></label>`).join('');
  const r = $('#pmax'); r.min = minP; r.max = maxP; r.value = maxP;
  $('#fsaved').checked = st.saved; $('#q').value = st.q;

  const title = () => {
    const one = st.cats.size === 1 ? cat([...st.cats][0]) : null;
    $('#ptitle').innerHTML = one ? `${esc(one.name)} <span class="te" style="font-size:.5em;color:var(--forest-3)">${esc(one.te)}</span>` : st.saved ? 'Saved cuts' : 'All cuts';
    $('#crumb').textContent = one ? one.name : st.saved ? 'Saved' : 'All cuts';
    $('#pline').textContent = one ? one.line : st.saved ? 'Cuts you saved with the heart button.' : "Every cut on today's list. Pick a weight and add.";
    document.title = (one ? one.name + ' in Hyderabad' : st.saved ? 'Saved cuts' : 'Shop fresh meat and seafood') + ' | Pakka Fresh';
  };
  const render = () => {
    $('#pmaxo').textContent = rs(st.max);
    const t = st.q.trim().toLowerCase();
    let list = PF.products.filter(p => (!st.cats.size || st.cats.has(p.cat)) && p.price <= st.max && (!st.saved || wish.has(p.id)) && (!st.incart || cart.items[p.id]) &&
      (!t || (p.name + ' ' + (p.te || '') + ' ' + p.d + ' ' + cat(p.cat).name + ' ' + cat(p.cat).te).toLowerCase().includes(t)));
    const s = st.sort;
    list = s === 'low' ? list.sort((a, b) => a.price - b.price) : s === 'high' ? list.sort((a, b) => b.price - a.price) : s === 'az' ? list.sort((a, b) => a.name.localeCompare(b.name)) : list.sort((a, b) => (b.pick ? 1 : 0) - (a.pick ? 1 : 0));
    $('#count').textContent = list.length + (list.length === 1 ? ' cut' : ' cuts');
    $('#results').innerHTML = list.length ? list.map(card).join('') : `<div class="nores" style="grid-column:1/-1"><p style="font-weight:700;font-size:1.15rem;margin:0 0 6px">No cuts match these filters.</p><p class="muted" style="margin:0 0 18px">${st.saved && !wish.ids.length ? 'You have not saved any cuts yet. Tap the heart on a cut to save it.' : 'Clear a filter or try another word.'}</p><button class="btn" type="button" data-clear>Clear filters</button></div>`;
    title();
    const u = new URLSearchParams(); if (st.cats.size === 1) u.set('cat', [...st.cats][0]); if (st.saved) u.set('saved', '1'); if (st.q) u.set('q', st.q);
    history.replaceState(null, '', 'shop.html' + (u.toString() ? '?' + u : ''));
  };
  const clear = () => { st.cats.clear(); st.max = maxP; st.saved = false; st.incart = false; st.q = ''; $$('#fcats input').forEach(i => i.checked = false); r.value = maxP; $('#fsaved').checked = false; $('#fincart').checked = false; $('#q').value = ''; render(); };

  $('#fcats').addEventListener('change', e => { e.target.checked ? st.cats.add(e.target.value) : st.cats.delete(e.target.value); render(); });
  r.addEventListener('input', () => { st.max = Number(r.value); render(); });
  $('#fsaved').addEventListener('change', e => { st.saved = e.target.checked; render(); });
  $('#fincart').addEventListener('change', e => { st.incart = e.target.checked; render(); });
  $('#q').addEventListener('input', e => { st.q = e.target.value; render(); });
  $('#sort').addEventListener('change', e => { st.sort = e.target.value; render(); });
  $('#fclear').addEventListener('click', clear);
  document.addEventListener('click', e => { if (e.target.closest('[data-clear]')) clear(); });
  const F = $('#filters');
  $('#fopen').addEventListener('click', () => { F.classList.add('open'); document.documentElement.classList.add('lock'); $('#fcats input').focus(); });
  $('#fdone').addEventListener('click', () => { F.classList.remove('open'); document.documentElement.classList.remove('lock'); $('#fopen').focus(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && F.classList.contains('open')) $('#fdone').click(); });

  // re-render only what depends on saved / basket state
  on(() => { if (st.saved || st.incart) render(); });

  const rec = store.get('recent', []).map(byId).filter(Boolean);
  if (rec.length) { $('#recent').hidden = false; $('#recentList').innerHTML = rec.slice(0, 8).map(card).join(''); }
  render();
})();
