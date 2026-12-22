/* Pakka Fresh location picker and live delivery map, shared by the website, the customer app, the delivery app and the dashboard.
   Map tiles and street names: OpenStreetMap. Nothing is loaded until a map is needed. */
(() => {
'use strict';
const {esc, money} = PF, BASE = document.currentScript.src.replace(/map\.js.*$/, '');
const TILE = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', ATTR = '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>';
const css = document.createElement('style');
css.textContent = `.pfl{position:fixed;inset:0;z-index:70;background:#fff;color:#1b211d;display:flex;flex-direction:column;font-size:15.5px;line-height:1.45}.pfl *{box-sizing:border-box}.pfl button,.pfl input{font-family:inherit;color:inherit}
.pfl .h{display:flex;align-items:center;gap:12px;padding:10px 14px;border-bottom:1px solid #E3E8E0;flex:none}.pfl .h b{font-size:18px}.pfl .h button{width:42px;height:42px;border-radius:12px;border:1px solid #D3DAD0;background:#fff;font-size:20px}
.pfl .sc{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch}.pfl .in{max-width:620px;margin:0 auto}
.pfl .mp{position:relative;height:min(40vh,340px);min-height:220px;background:#E7EDE4;isolation:isolate}.pfl .mp .m{position:absolute;inset:0}
.pfl .pn{position:absolute;left:50%;top:50%;width:34px;height:44px;margin:-43px 0 0 -17px;z-index:500;pointer-events:none;filter:drop-shadow(0 3px 4px rgba(0,0,0,.35))}
.pfl .me{position:absolute;right:12px;bottom:26px;z-index:500;display:flex;align-items:center;gap:8px;min-height:46px;padding:0 16px;border-radius:99px;border:0;background:#14633B;color:#fff!important;font-weight:700;font-size:15px;box-shadow:0 4px 14px rgba(0,0,0,.25)}.pfl .me[disabled]{opacity:.75}
.pfl .bd{padding:14px 16px 24px}.pfl .wh{border-radius:13px;padding:12px 14px;background:#E3F0E7;margin-bottom:14px}.pfl .wh b{display:block}.pfl .wh small{display:block;color:#4a574f;font-size:13.5px}.pfl .wh.no{background:#FBE7E8}.pfl .wh.q{background:#FAEFD8}
.pfl .g{display:grid;grid-template-columns:1fr 1fr;gap:12px}.pfl label{display:block;font-weight:600;font-size:14.5px}.pfl label.w{grid-column:1/-1}.pfl input{display:block;width:100%;min-height:50px;margin-top:5px;border:1.5px solid #C6D0C4;border-radius:12px;padding:0 12px;font-size:16.5px;font-weight:500;background:#fff}
.pfl .er{color:#A01620;font-weight:600;margin:12px 0 0}.pfl .sv{flex:none;padding:10px 16px calc(12px + env(safe-area-inset-bottom,0px));border-top:1px solid #E3E8E0;background:#fff}.pfl .sv button{display:block;width:100%;max-width:588px;margin:0 auto;min-height:54px;border:0;border-radius:14px;background:#14633B;color:#fff;font-weight:700;font-size:17px}
.pfm{border:1px solid #DDE3DA;border-radius:16px;overflow:hidden;background:#fff;color:#1b211d}.pfm .m{height:250px;background:#E7EDE4;isolation:isolate}.pfm.tall .m{height:360px}.pfm p{margin:0;padding:11px 14px;font-size:14.5px}.pfm p b{font-size:16px}
.pfi{display:grid;place-items:center;border-radius:50%;border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.35);font:800 12px system-ui,sans-serif;color:#fff}.pfi svg{width:18px;height:18px;fill:none;stroke:#fff;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}.pfi.h{background:#CF2430}.pfi.r{background:#14633B}.pfi.old{background:#7b867f}
.leaflet-container{font:12px system-ui,sans-serif}`;
document.head.appendChild(css);
const SVG = {h:'<svg viewBox="0 0 24 24"><path d="M4 11l8-7 8 7M6 10v9h12v-9"/></svg>', r:'<svg viewBox="0 0 24 24"><circle cx="6" cy="17" r="3"/><circle cx="18" cy="17" r="3"/><path d="M6 17l4-8h4l4 8M10 9l-1-3H7"/></svg>'};
let libP = null;
const lib = () => libP || (libP = new Promise((ok, no) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = BASE + 'lib/leaflet/leaflet.css'; document.head.insertBefore(l, css); const s = document.createElement('script'); s.src = BASE + 'lib/leaflet/leaflet.js'; s.onload = ok; s.onerror = () => { libP = null; no(new Error('map')); }; document.head.appendChild(s); }));
const GEO = PF.GEO, km = (a, b) => { const r = Math.PI/180, x = (b.lng - a.lng)*r*Math.cos((a.lat + b.lat)/2*r), y = (b.lat - a.lat)*r; return Math.hypot(x, y)*6371; };
const geoErr = e => e && e.code === 1 ? 'Location is blocked on this phone. Allow location for this page in your browser settings, or move the map to your building.' : 'Could not find your location. Switch on GPS and try again, or move the map to your building.';
function getPos() { return new Promise((ok, no) => { if (!navigator.geolocation) return no({code:2});
  navigator.geolocation.getCurrentPosition(p => ok({lat:p.coords.latitude, lng:p.coords.longitude, acc:Math.round(p.coords.accuracy || 0)}), e => e.code === 1 ? no(e) : navigator.geolocation.getCurrentPosition(p => ok({lat:p.coords.latitude, lng:p.coords.longitude, acc:Math.round(p.coords.accuracy || 0)}), no, {enableHighAccuracy:false, timeout:10000, maximumAge:120000}), {enableHighAccuracy:true, timeout:12000, maximumAge:15000}); }); }

/* ---------- choose a delivery address: current location, exact pin, then flat and apartment ---------- */
const lineOf = p => [p.flat && (/^\d/.test(p.flat) ? 'Flat ' : '') + p.flat, p.floor && (/^\d+$/.test(p.floor) ? 'Floor ' + p.floor : p.floor), p.apt, p.street].filter(Boolean).join(', ') + (p.pincode ? ' - ' + p.pincode : '');
function open(cur, done) {
  const v = Object.assign({flat:'', floor:'', apt:'', street:'', landmark:'', pincode:'', gps:null}, cur || {}), typed = {street:!!v.street, pincode:!!v.pincode};
  let map = null, pos = v.gps ? Object.assign({}, v.gps) : null, sure = !!v.gps, acc = 0, auto = false, tm = 0, seq = 0, note = '', dead = false;
  const el = document.createElement('div'); el.className = 'pfl'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Delivery address');
  const f = (k, label, ph, x, c) => `<label class="${c || ''}">${label}<input data-k="${k}" value="${esc(v[k] || '')}" placeholder="${ph}" ${x || ''}></label>`;
  el.innerHTML = `<div class="h"><button type="button" data-x="close" aria-label="Back">‹</button><b>Delivery address</b></div>
    <div class="sc"><div class="in"><div class="mp"><div class="m"></div><svg class="pn" viewBox="0 0 34 44" aria-hidden="true"><path d="M17 43C17 43 32 27 32 16A15 15 0 1 0 2 16C2 27 17 43 17 43Z" fill="#CF2430" stroke="#fff" stroke-width="2"/><circle cx="17" cy="16" r="5.5" fill="#fff"/></svg><button type="button" class="me" data-x="me">Use my current location</button></div>
    <div class="bd"><div class="wh q" role="status"></div><div class="g">${f('flat', 'Flat or house number', '302', 'maxlength="40"')}${f('floor', 'Floor (optional)', '3', 'maxlength="20"')}${f('apt', 'Apartment or building name', 'Sri Sai Residency, Tower B', 'maxlength="80"', 'w')}${f('street', 'Street and locality', 'Road number, colony', 'maxlength="120" autocomplete="address-line1"', 'w')}${f('landmark', 'Landmark (optional)', 'Near the temple', 'maxlength="80"')}${f('pincode', 'PIN code', '500032', 'inputmode="numeric" maxlength="6" autocomplete="postal-code"')}</div><p class="er" role="alert" hidden></p></div></div></div>
    <div class="sv"><button type="button" data-x="save">Save address</button></div>`;
  document.body.appendChild(el);
  const $ = s => el.querySelector(s), wh = $('.wh'), er = $('.er'), me = $('.me');
  const area = () => pos ? PF.fromGps(pos.lat, pos.lng) : null, liveArea = () => { const a = area(); return a && PF.get().areas[a.area] ? a : null; };
  const say = street => { const a = area(), ok = liveArea();
    wh.className = 'wh ' + (!sure ? 'q' : ok ? '' : 'no');
    wh.innerHTML = !sure ? `<b>${esc(note || 'Where should we deliver?')}</b><small>${note ? 'The pin shows where the rider will come.' : 'Tap “Use my current location”, or move the map until the pin is on your building.'}</small>`
      : ok ? `<b>Delivering to ${esc(PF.NODES[ok.area].name)}</b><small>${street ? esc(street) + '. ' : ''}${acc > 120 ? 'Your phone gave a rough location (about ' + acc + ' m). ' : ''}Move the map if the pin is not on your building.</small>`
      : `<b>${a ? esc(PF.NODES[a.area].name) + ' is coming soon' : 'We do not deliver here yet'}</b><small>Move the pin if this is not your building.</small>`; };
  const look = () => { clearTimeout(tm); tm = setTimeout(async () => { if (!pos || !sure || !liveArea()) return; const n = ++seq;
    try { const r = await (await fetch('https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=18&addressdetails=1&accept-language=en&lat=' + pos.lat.toFixed(5) + '&lon=' + pos.lng.toFixed(5))).json(); if (n !== seq || dead) return; const a = r.address || {}, st = [a.road, a.neighbourhood || a.residential || a.suburb].filter(Boolean).join(', ');
      if (st && !typed.street) { v.street = st; $('[data-k=street]').value = st; } if (/^\d{6}$/.test(a.postcode || '') && !typed.pincode) { v.pincode = a.postcode; $('[data-k=pincode]').value = a.postcode; } say(st); } catch (e) {} }, 900); };
  const go = (p, z) => { pos = {lat:p.lat, lng:p.lng}; if (map) { auto = true; map.setView([p.lat, p.lng], z || 17, {animate:false}); auto = false; } say(); look(); };
  const mine = async () => { me.disabled = true; me.textContent = 'Finding you…'; try { const p = await getPos(); if (dead) return; acc = p.acc; sure = true; note = ''; go(p); } catch (e) { note = geoErr(e); if (!sure) say(); else { er.textContent = note; er.hidden = false; } } me.disabled = false; me.textContent = 'Use my current location'; };
  const close = () => { dead = true; clearTimeout(tm); document.removeEventListener('keydown', key); if (map) map.remove(); el.remove(); }, key = e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
  document.addEventListener('keydown', key);
  el.addEventListener('input', e => { const k = e.target.dataset.k; if (!k) return; if (k === 'pincode') e.target.value = e.target.value.replace(/\D/g, ''); v[k] = e.target.value; if (k in typed) typed[k] = !!e.target.value; er.hidden = true; });
  el.addEventListener('click', e => { const b = e.target.closest('[data-x]'); if (!b) return; const a = b.dataset.x; if (a === 'close') return close(); if (a === 'me') return mine();
    ['flat','floor','apt','street','landmark','pincode'].forEach(k => v[k] = String(v[k] || '').trim());
    const bad = (m, k) => { er.textContent = m; er.hidden = false; const n = k && $('[data-k=' + k + ']'); if (n) n.focus(); else $('.sc').scrollTop = 0; if (n) n.scrollIntoView({block:'center'}); else { wh.className = 'wh no'; wh.innerHTML = '<b>' + esc(m) + '</b>'; } };
    if (!sure) return bad('Tap “Use my current location”, or move the map to your building.'); const ar = liveArea(); if (!ar) return bad('We do not deliver to this spot yet.');
    if (!v.flat) return bad('Enter your flat or house number.', 'flat'); if (!v.apt) return bad('Enter your apartment or building name.', 'apt'); if (!v.street) return bad('Enter your street and locality.', 'street'); if (v.pincode && !/^5\d{5}$/.test(v.pincode)) return bad('Check the PIN code. It has 6 digits.', 'pincode');
    const out = {flat:v.flat, floor:v.floor, apt:v.apt, street:v.street, landmark:v.landmark, pincode:v.pincode, area:ar.area, pin:ar.pin, gps:{lat:+pos.lat.toFixed(6), lng:+pos.lng.toFixed(6)}}; out.line = lineOf(out); close(); done(out); });
  say();
  lib().then(() => { if (dead) return; const st = pos || {lat:17.4450, lng:78.3750}; map = L.map($('.mp .m'), {zoomControl:false, attributionControl:true}).setView([st.lat, st.lng], pos ? 17 : 13); map.attributionControl.setPrefix(false); L.control.zoom({position:'topright'}).addTo(map); L.tileLayer(TILE, {maxZoom:19, attribution:ATTR}).addTo(map);
    map.on('dragstart zoomstart', e => { if (!auto && e.type === 'dragstart') { sure = true; acc = 0; } }); map.on('moveend', () => { if (auto) return; const c = map.getCenter(); pos = {lat:c.lat, lng:c.lng}; if (sure) { say(); look(); } });
    setTimeout(() => map && map.invalidateSize(), 60); if (!cur || !cur.gps) mine(); else look(); }).catch(() => { note = 'The map could not load.'; say(); mine(); });
}
/* an address saved on this phone; older entries without a map pin are not reused */
const saved = () => { const p = PF.local.get('pf.place', null); return p && p.gps && p.line && PF.NODES[p.area] ? p : null; };
window.PFPlace = {open, saved, line:lineOf, choose:done => open(saved(), p => { PF.local.set('pf.place', p); done(p); })};

/* ---------- live delivery map ---------- */
const fresh = t => t && Date.now() - t.t < 4*60e3;
function status(o) { const t = o.track, h = o.addr.gps; if (!t) return 'The live location shows here when the delivery partner shares it.';
  const secs = Math.round((Date.now() - t.t)/1000), when = secs < 60 ? 'just now' : Math.round(secs/60) < 60 ? Math.round(secs/60) + ' min ago' : 'at ' + PF.clock(t.t);
  if (!h) return 'Updated ' + when; const d = km(t, h)*1.35;
  return (d < .2 ? '<b>Almost there</b>' : '<b>' + d.toFixed(1) + ' km away</b>' + (fresh(t) ? ' · about ' + Math.max(2, Math.ceil(d/20*60) + 1) + ' min' : '')) + '<br><span style="color:#5b665f">' + (fresh(t) ? 'Updated ' : 'Last seen ') + when + '</span>'; }
const nodes = {};
/* html for a map box; the real map is kept aside and put back after every repaint, so it never flickers or resets */
const box = (key, tall) => `<div class="pfm ${tall ? 'tall' : ''}" data-pfm="${esc(key)}"></div>`;
const icon = (c, title) => L.divIcon({className:'', html:`<div class="pfi ${c}" style="width:36px;height:36px" title="${esc(title || '')}">${SVG[c[0]]}</div>`, iconSize:[36,36], iconAnchor:[18,18]});
function data(key) { const s = PF.get(), idx = PF.idx, pts = [];
  const l = key === 'all' ? s.orders.filter(o => idx(o.status) >= 2 && idx(o.status) <= 8) : s.orders.filter(o => o.id === key);
  l.forEach(o => { if (o.addr.gps) pts.push({id:'h' + o.id, c:'h', p:o.addr.gps, t:o.id + ' · ' + o.addr.name}); });
  const seen = {}; l.forEach(o => { if (!o.track || idx(o.status) < 6 || idx(o.status) > 8) return; const r = key === 'all' ? 'r' + (o.riderId || o.id) : 'r' + o.id; if (seen[r] && seen[r].at >= o.track.t) return; seen[r] = {id:r, c:fresh(o.track) ? 'r' : 'r old', p:o.track, at:o.track.t, t:(o.rider && o.rider.name) || (o.driver && o.driver.name) || 'Delivery partner'}; });
  if (key !== 'all' && PFMap.self && PF.idx((l[0] || {}).status) <= 8) seen.self = {id:'self', c:'r', p:PFMap.self, t:'You'};
  if (key !== 'all' && seen.self) delete seen['r' + key];
  return {pts:pts.concat(Object.values(seen)), o:key === 'all' ? null : l[0]}; }
function draw(n) { const d = data(n.key), ids = {}; let sig = '';
  d.pts.forEach(x => { ids[x.id] = 1; sig += x.id + x.p.lat.toFixed(4) + x.p.lng.toFixed(4); const m = n.mk[x.id]; if (m) { m.setLatLng([x.p.lat, x.p.lng]); if (m._c !== x.c) { m.setIcon(icon(x.c, x.t)); m._c = x.c; } } else { const k = n.mk[x.id] = L.marker([x.p.lat, x.p.lng], {icon:icon(x.c, x.t), zIndexOffset:x.c[0] === 'r' ? 500 : 0}).addTo(n.map).bindPopup(esc(x.t)); k._c = x.c; } });
  Object.keys(n.mk).forEach(k => { if (!ids[k]) { n.mk[k].remove(); delete n.mk[k]; } });
  if (sig !== n.sig && !n.held) { n.sig = sig; if (d.pts.length > 1) n.map.fitBounds(d.pts.map(x => [x.p.lat, x.p.lng]), {padding:[46,46], maxZoom:16, animate:false}); else if (d.pts.length) n.map.setView([d.pts[0].p.lat, d.pts[0].p.lng], 16, {animate:false}); else if (d.o && GEO[d.o.addr.area]) n.map.setView(GEO[d.o.addr.area], 14, {animate:false}); }
  if (n.cap) { const h = d.o ? (n.key !== 'all' && PF.idx(d.o.status) >= 6 && PF.idx(d.o.status) <= 8 && !PFMap.self ? status(d.o) : '') : ''; if (n.cap.innerHTML !== h) n.cap.innerHTML = h; n.cap.hidden = !h; } }
let mounting = false;
async function mount() { if (mounting) return; const l = [...document.querySelectorAll('[data-pfm]')]; if (!l.length) return; mounting = true;
  try { await lib(); document.querySelectorAll('[data-pfm]').forEach(b => { const key = b.dataset.pfm; let n = nodes[key];
      if (!n) { const root = document.createElement('div'); root.innerHTML = '<div class="m"></div><p hidden></p>'; b.appendChild(root); n = nodes[key] = {key, root, mk:{}, sig:'', held:false, cap:root.querySelector('p')}; n.map = L.map(root.firstChild, {zoomControl:true, scrollWheelZoom:false}).setView([17.445, 78.375], 12); n.map.attributionControl.setPrefix(false); L.tileLayer(TILE, {maxZoom:19, attribution:ATTR}).addTo(n.map); n.map.on('dragstart', () => { n.held = true; setTimeout(() => { n.held = false; }, 45000); }); setTimeout(() => n.map.invalidateSize(), 80); }
      else if (n.root.parentNode !== b) { b.appendChild(n.root); n.map.invalidateSize({animate:false}); }
      draw(n); }); }
  catch (e) { l.forEach(b => { if (!b.firstChild) b.innerHTML = '<p>The map could not load. Check your internet.</p>'; }); } mounting = false; }
new MutationObserver(ms => { if (ms.some(m => [...m.addedNodes].some(x => x.nodeType === 1 && (x.matches('[data-pfm]') || x.querySelector('[data-pfm]'))))) mount(); }).observe(document.body, {childList:true, subtree:true});
setInterval(mount, 5000);
/* what a customer sees while the order is on the way */
const track = o => PF.idx(o.status) >= 6 && PF.idx(o.status) <= 8 && (o.riderId || o.track) ? box(o.id) : '';

/* ---------- the delivery partner's phone: share its position while an order is on the way ---------- */
const share = {on:false, err:'', id:null, last:null, lock:null};
function got(lat, lng) { const c = {lat:+lat.toFixed(5), lng:+lng.toFixed(5), t:Date.now()}, was = share.on; PFMap.self = c; share.on = true; share.err = '';
  const l = share.last, list = share.ids().slice(0, 8), key = list.join(); if (list.length && (!l || l.key !== key || c.t - l.t > 120e3 || (c.t - l.t > 25e3 && km(l, c) > .05))) { share.last = Object.assign({key}, c); list.forEach(id => PF.act.riderAt(id, c)); } if (!was && share.changed) share.changed(); }
/* the Android delivery app finds the position itself, so tracking goes on while Google Maps is open or the screen is off */
const app = window.PFAndroid && window.PFAndroid.share ? window.PFAndroid : null;
window.PFNative = {at:(lat, lng) => { if (share.ids && share.ids().length) got(lat, lng); }, err:m => { share.on = false; share.err = m; if (share.changed) share.changed(); }};
function shareWith(getIds) {
  const ids = getIds(); share.ids = getIds;
  if (app) { app.share(ids.length > 0); if (!ids.length) { share.on = false; share.last = null; } return; }
  if (!ids.length) { if (share.id != null) navigator.geolocation.clearWatch(share.id); share.id = null; share.last = null; share.on = false; if (share.lock && share.lock.release) share.lock.release().catch(() => {}); share.lock = null; return; }
  if (!share.lock && navigator.wakeLock && document.visibilityState === 'visible') { share.lock = 1; navigator.wakeLock.request('screen').then(k => { if (share.id == null) return k.release(); share.lock = k; k.addEventListener('release', () => { share.lock = null; }); }).catch(() => { share.lock = null; }); }
  if (share.id != null || !navigator.geolocation) { if (!navigator.geolocation) share.err = 'This phone cannot share its location.'; return; }
  share.id = navigator.geolocation.watchPosition(p => got(p.coords.latitude, p.coords.longitude),
    e => { share.on = false; share.err = e.code === 1 ? 'Location is blocked. Allow location for this app in your phone settings, so the customer can track you.' : 'GPS is off or weak. Switch on location.'; if (e.code === 1) { navigator.geolocation.clearWatch(share.id); share.id = null; } if (share.changed) share.changed(); }, {enableHighAccuracy:true, maximumAge:10000, timeout:30000});
}
window.PFMap = {box, track, status, share, shareWith, self:null, km};
})();
