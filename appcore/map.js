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
.pfl .se{position:relative;padding:12px 16px 10px;border-bottom:1px solid #E3E8E0;background:#fff}.pfl .se input{margin:0;min-height:48px;padding-right:96px;-webkit-appearance:none;appearance:none}.pfl .se input::-webkit-search-cancel-button{display:none}.pfl .se .go{position:absolute;right:21px;top:17px;min-height:38px;padding:0 14px;border:0;border-radius:9px;background:#14633B;color:#fff!important;font-weight:700;font-size:15px}.pfl .se ul{list-style:none;margin:8px 0 0;padding:0;border:1px solid #D3DAD0;border-radius:12px;overflow:hidden}.pfl .se li+li{border-top:1px solid #E3E8E0}.pfl .se li button{display:block;width:100%;min-height:50px;text-align:left;padding:9px 12px;border:0;background:#fff;font-size:15.5px;font-weight:600}.pfl .se li small{display:block;font-weight:500;font-size:13.5px;color:#4a574f}.pfl .se p{margin:8px 0 0;font-size:14px;color:#4a574f}
.pfl .ck{position:absolute;inset:0;z-index:900;background:rgba(20,28,22,.55);display:flex;align-items:flex-end;justify-content:center}.pfl .ck[hidden]{display:none}.pfl .ck>div{width:100%;max-width:620px;max-height:88%;overflow-y:auto;background:#fff;border-radius:18px 18px 0 0;padding:20px 18px calc(18px + env(safe-area-inset-bottom,0px))}.pfl .ck h3{margin:0 0 8px;font-size:20px;line-height:1.3}.pfl .ck p{margin:0 0 10px;overflow-wrap:anywhere}.pfl .ck .bad{background:#FBE7E8;border-radius:12px;padding:11px 13px}.pfl .ck button{display:block;width:100%;min-height:52px;margin-top:10px;border-radius:14px;border:1.5px solid #14633B;background:#fff;color:#14633B;font-weight:700;font-size:16.5px}.pfl .ck button.p{background:#14633B;color:#fff}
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
/* the first GPS reading is often rough, so watch for up to 8 seconds and keep the best one; 25 m or better is taken at once */
function getPos() { return new Promise((ok, no) => { const G = navigator.geolocation; if (!G) return no({code:2});
  let best = null, id = null, over = false, t1 = 0; const at = p => ({lat:p.coords.latitude, lng:p.coords.longitude, acc:Math.round(p.coords.accuracy || 0)});
  const end = (fn, x) => { if (over) return; over = true; clearTimeout(t1); if (id != null) G.clearWatch(id); fn(x); };
  const last = () => { if (over) return; if (best) return end(ok, best); G.getCurrentPosition(p => end(ok, at(p)), e => end(no, e), {enableHighAccuracy:false, timeout:10000, maximumAge:60000}); };
   const begin = () => { if (!t1) t1 = setTimeout(() => { if (best) end(ok, best); }, 8000); };
  /* the clock starts with the first reading, so the time spent on the permission question does not count */
  id = G.watchPosition(p => { const x = at(p); if (!best || x.acc < best.acc) best = x; if (best.acc <= 25) return end(ok, best); begin(); }, e => { if (e.code === 1) return end(no, e); if (best) return; if (id != null) G.clearWatch(id); id = null; last(); }, {enableHighAccuracy:true, maximumAge:0, timeout:12000});
  if (over && id != null) G.clearWatch(id); }); }

/* ---------- place search and the address check. Photon (photon.komoot.io) searches OpenStreetMap by name; only the building, street or search words are sent ---------- */
const BOX = '78.20,17.28,78.62,17.62', ROUGH = 100;
async function photon(q, n) { const ab = window.AbortController ? new AbortController() : null, t = setTimeout(() => ab && ab.abort(), 4000);
  try { const r = await fetch('https://photon.komoot.io/api/?lang=en&lat=17.445&lon=78.375&limit=' + (n || 6) + '&bbox=' + BOX + '&q=' + encodeURIComponent(q), ab ? {signal:ab.signal} : {}); if (!r.ok) throw new Error('search');
    return ((await r.json()).features || []).map(f => { const p = f.properties || {}, c = f.geometry.coordinates; return {name:p.name || p.street || '', sub:[p.street !== p.name && p.street, p.locality, p.district, p.postcode].filter((x, i, l) => x && x !== p.name && l.indexOf(x) === i).slice(0, 3).join(', '), place:(p.osm_key === 'place' && p.osm_value !== 'house') || p.osm_key === 'boundary', road:p.osm_key === 'highway', bld:p.osm_key === 'building' || p.osm_value === 'residential' || p.osm_value === 'apartments', lat:c[1], lng:c[0]}; }).filter(x => x.name); }
  finally { clearTimeout(t); } }
/* the second search: OpenStreetMap's own (Nominatim). Its rules allow one request a second and no search-as-you-type, so it only answers a finished search or the address check */
let nomQ = Promise.resolve(), nomAt = 0, phOff = 0;
const nomin = (q, n) => { const job = nomQ.then(async () => { const w = nomAt + 1100 - Date.now(); if (w > 0) await new Promise(r => setTimeout(r, w)); nomAt = Date.now();
  const b = BOX.split(','), r = await fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&accept-language=en&countrycodes=in&bounded=1&limit=' + (n || 6) + '&viewbox=' + b[0] + ',' + b[3] + ',' + b[2] + ',' + b[1] + '&q=' + encodeURIComponent(q)); if (!r.ok) throw new Error('search');
  return (await r.json()).map(x => { const a = x.address || {}; return {name:x.name || '', sub:[a.road, a.neighbourhood, a.suburb, a.postcode].filter((y, i, l) => y && y !== x.name && l.indexOf(y) === i).slice(0, 3).join(', '), place:(x.category === 'place' && x.type !== 'house') || x.category === 'boundary', road:x.category === 'highway', bld:x.category === 'building' || x.type === 'residential' || x.type === 'apartments', lat:+x.lat, lng:+x.lon}; }).filter(x => x.name); }); nomQ = job.catch(() => {}); return job; };
/* typing: true while the customer is still typing. When Photon does not answer it is left alone for five minutes */
async function find(q, n, typing) { if (Date.now() > phOff) { try { const l = await photon(q, n); if (l.length || typing) return l; } catch (e) { phOff = Date.now() + 3e5; } } if (typing) throw new Error('wait'); return nomin(q, n); }
/* words that say nothing about which place it is */
const PLAIN = new Set('apartment apartments apartmrnt apts apt residency residence residences tower towers block building flat floor house villa villas road rd street st lane main cross near beside opposite opp behind hyderabad telangana no number phase plot door hno the and of colony nagar layout enclave heights homes estate estates society gated community'.split(' '));
const COMMON = new Set('sri sai sree shri shree lakshmi laxmi balaji venkateswara srinivasa durga siva shiva krishna rama hanuman ganesh vinayaka new green park'.split(' '));
const words = s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(Boolean);
const near1 = (a, b) => { if (a === b) return true; const m = Math.min(a.length, b.length), max = m >= 8 ? 2 : m >= 5 ? 1 : 0; if (!max || Math.abs(a.length - b.length) > max) return false;
  let p = Array.from({length:b.length + 1}, (_, i) => i); for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j-1] + 1, p[j-1] + (a[i-1] === b[j-1] ? 0 : 1)); p = c; } return p[b.length] <= max; };
const fits = (q, name) => { const key = q.filter(w => !PLAIN.has(w)), n = words(name), use = key.length ? key : q; return use.every(w => n.some(x => near1(w, x))) && n.filter(x => !PLAIN.has(x) && !use.some(w => near1(w, x))).length <= 1; };
const checks = {}, ckKey = (p, auto) => [p.apt, auto ? '' : p.street, p.gps.lat.toFixed(4), p.gps.lng.toFixed(4)].join('|');
/* does the typed building or locality lie where the pin is? st: ok, far (km away from the pin) or none (not on the map, so it cannot be compared) */
function check(p, auto) { const k = ckKey(p, auto); return checks[k] || (checks[k] = (async () => {
  const parts = [{t:p.apt}].concat(auto ? [] : String(p.street || '').split(',').map(t => ({t}))).map(x => ({t:String(x.t || '').trim()})).filter(x => { const w = words(x.t); return w.some(y => /[a-z]{3}/.test(y) && !PLAIN.has(y)) || (w.length === 2 && /[a-z]{4}/.test(w[0]) && !PLAIN.has(w[0])); }).slice(0, 4);
  let ok = null, far = null, fail = 0;
  for (const x of parts) await (async x => { let l; try { l = await find(x.t, 8); } catch (e) { fail++; return; }
    const w = words(x.t); l = l.filter(h => !h.road && fits(w, h.name)); if (!l.length) return; if (l.some(h => h.place)) l = l.filter(h => h.place);
    const area = l[0].place; l.forEach(h => h.km = km(p.gps, h)); l.sort((a, b) => a.km - b.km); const h = l[0];
    if (h.km <= (area ? 3 : 1)) { if (!ok || !area) ok = {name:h.name, area}; return; }
    /* a name found in several parts of the city, or made only of very common words, proves nothing */
    const sure = area || w.filter(y => !PLAIN.has(y) && !COMMON.has(y)).length > 0;
    if (sure && l.every(y => km(h, y) < 2) && (!far || (far.area && !area))) far = {name:h.name, area, km:+h.km.toFixed(1), lat:h.lat, lng:h.lng}; })(x);
  /* the locality is right but a clearly named building is somewhere else: still worth asking */
  const r = far && (!ok || (ok.area && !far.area)) ? {st:'far', name:far.name, area:!!far.area, km:far.km, lat:+far.lat.toFixed(6), lng:+far.lng.toFixed(6)} : ok ? {st:'ok', name:ok.name, area:!!ok.area} : {st:'none'};
  if (fail && r.st === 'none') delete checks[k]; return r; })()); }

/* ---------- choose a delivery address: search or current location, exact pin, then flat and apartment ----------
   opt.staff: the dashboard corrects an order's pin. The typed text stays, and a spot outside the live areas can be saved */
const lineOf = p => [p.flat && (/^\d/.test(p.flat) ? 'Flat ' : '') + p.flat, p.floor && (/^\d+$/.test(p.floor) ? 'Floor ' + p.floor : p.floor), p.apt, p.street].filter(Boolean).join(', ') + (p.pincode ? ' - ' + p.pincode : '');
const KEYS = ['flat','floor','apt','street','landmark','pincode'];
function open(cur, done, opt) {
  const staff = !!(opt && opt.staff), v = Object.assign({flat:'', floor:'', apt:'', street:'', landmark:'', pincode:'', gps:null}, cur || {}), typed = {apt:!!v.apt, street:!!v.street, pincode:!!v.pincode}, from = v.gps ? Object.assign({}, v.gps) : null;
  let map = null, pos = from ? Object.assign({}, from) : null, sure = !!from, acc = cur && cur.acc || 0, rough = false, how = cur && cur.how || (from ? 'saved' : ''), auto = false, dragged = false, autoSt = !!(cur && cur.autoSt), tm = 0, st = 0, seq = 0, sq = 0, note = '', dead = false, busy = false, hits = [];
  const el = document.createElement('div'); el.className = 'pfl'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Delivery address');
  const f = (k, label, ph, x, c) => `<label class="${c || ''}">${label}<input data-k="${k}" value="${esc(v[k] || '')}" placeholder="${ph}" ${x || ''}></label>`;
  el.innerHTML = `<div class="h"><button type="button" data-x="close" aria-label="Back">‹</button><b>${staff ? 'Correct the address and pin' : 'Delivery address'}</b></div>
    <div class="sc"><div class="in"><div class="se"><input type="search" data-q="1" aria-label="Search your apartment, street or area" placeholder="Search apartment, street or area" autocomplete="off" enterkeyhint="search" maxlength="80"><button type="button" class="go" data-x="find">Search</button><div class="rs" aria-live="polite"></div></div><div class="mp"><div class="m"></div><svg class="pn" viewBox="0 0 34 44" aria-hidden="true"><path d="M17 43C17 43 32 27 32 16A15 15 0 1 0 2 16C2 27 17 43 17 43Z" fill="#CF2430" stroke="#fff" stroke-width="2"/><circle cx="17" cy="16" r="5.5" fill="#fff"/></svg>${staff ? '' : '<button type="button" class="me" data-x="me">Use my current location</button>'}</div>
    <div class="bd"><div class="wh q" role="status"></div><div class="g">${f('flat', 'Flat or house number', '302', 'maxlength="40"')}${f('floor', 'Floor (optional)', '3', 'maxlength="20"')}${f('apt', 'Apartment or building name', 'Sri Sai Residency, Tower B', 'maxlength="80"', 'w')}${f('street', 'Street and locality', 'Road number, colony', 'maxlength="120" autocomplete="address-line1"', 'w')}${f('landmark', 'Landmark (optional)', 'Near the temple', 'maxlength="80"')}${f('pincode', 'PIN code', '500032', 'inputmode="numeric" maxlength="6" autocomplete="postal-code"')}</div><p class="er" role="alert" hidden></p></div></div></div>
    <div class="sv"><button type="button" data-x="save">Save address</button></div><div class="ck" hidden></div>`;
  document.body.appendChild(el);
  const $ = s => el.querySelector(s), wh = $('.wh'), er = $('.er'), me = $('.me'), rs = $('.rs'), ck = $('.ck'), sv = $('.sv button');
  const area = () => pos ? PF.fromGps(pos.lat, pos.lng) : null, liveArea = () => { const a = area(); return a && PF.get().areas[a.area] ? a : null; };
  const put = (k, x) => { v[k] = x; $('[data-k=' + k + ']').value = x; };
  const say = street => { const a = area(), ok = liveArea();
    wh.className = 'wh ' + (!sure || rough ? 'q' : ok ? '' : 'no');
    wh.innerHTML = !sure ? `<b>${esc(note || 'Where should we deliver?')}</b><small>${note ? 'The pin shows where the rider will come.' : staff ? 'Search the building, or move the map until the pin is on it.' : 'Search your apartment, tap “Use my current location”, or move the map until the pin is on your building.'}</small>`
      : rough ? `<b>Your phone gave only a rough location (within about ${acc < 1000 ? acc + ' m' : (acc/1000).toFixed(1) + ' km'})</b><small>Search your apartment above, or move the map until the pin is on your building.</small>`
      : ok ? `<b>Delivering to ${esc(PF.NODES[ok.area].name)}</b><small>${street ? 'The pin is at ' + esc(street) + '. ' : ''}Move the map if the pin is not on ${staff ? 'the' : 'your'} building.</small>`
      : `<b>${a ? esc(PF.NODES[a.area].name) + ' is coming soon' : staff ? 'This spot is outside the delivery areas' : 'We do not deliver here yet'}</b><small>${staff ? 'You can still save it for this order.' : 'Move the pin if this is not your building.'}</small>`; };
  /* street and PIN code follow the pin, unless the customer typed them for this pin */
  const look = () => { clearTimeout(tm); if (from && pos && !staff && km(from, pos) > .3 && !v._re) { v._re = 1; typed.street = typed.pincode = false; }
    tm = setTimeout(async () => { if (!pos || !sure || (!staff && !liveArea())) return; const n = ++seq;
    try { const r = await (await fetch('https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=18&addressdetails=1&accept-language=en&lat=' + pos.lat.toFixed(5) + '&lon=' + pos.lng.toFixed(5))).json(); if (n !== seq || dead) return; const a = r.address || {}, s = [a.road, a.neighbourhood || a.residential || a.suburb].filter(Boolean).join(', ');
      if (s && !typed.street) { put('street', s); autoSt = true; } if (/^\d{6}$/.test(a.postcode || '') && !typed.pincode) put('pincode', a.postcode); say(s); } catch (e) {} }, 900); };
  const go = (p, z) => { pos = {lat:p.lat, lng:p.lng}; if (map) { auto = true; map.setView([p.lat, p.lng], z || 17, {animate:false}); auto = false; } say(); look(); };
  const mine = async () => { me.disabled = true; me.textContent = 'Finding you…'; const was = seq; try { const p = await getPos(); if (dead) return; if (how === 'search' && was !== seq) throw 0; acc = p.acc; rough = acc > ROUGH; sure = true; how = 'gps'; note = ''; er.hidden = true; go(p, rough ? (acc > 1500 ? 14 : 15) : 18); } catch (e) { if (e && !dead) { note = geoErr(e); if (!sure) say(); else { er.textContent = note; er.hidden = false; } } } me.disabled = false; me.textContent = 'Use my current location'; };
  const pick = h => { how = 'search'; sure = true; rough = false; acc = 0; note = ''; er.hidden = true; seq++; rs.innerHTML = ''; $('[data-q]').value = h.name; if (h.bld && !typed.apt && !staff) put('apt', h.name); go(h, h.place ? 15 : 18); if (h.place) { rough = true; acc = 1500; wh.className = 'wh q'; wh.innerHTML = `<b>Now find ${staff ? 'the' : 'your'} building</b><small>This is the middle of ${esc(h.name)}. Move the map until the pin is on the building.</small>`; } };
  const search = async typing => { clearTimeout(st); const q = $('[data-q]').value.trim(), n = ++sq; if (q.length < 3) { rs.innerHTML = ''; return; }
    try { let l = await find(q, 6, typing); if (n !== sq || dead) return; hits = l.filter((h, i) => !l.slice(0, i).some(x => x.name === h.name && km(x, h) < .4)).slice(0, 5);
      rs.innerHTML = hits.length ? '<ul>' + hits.map((h, i) => `<li><button type="button" data-h="${i}">${esc(h.name)}${h.sub ? `<small>${esc(h.sub)}</small>` : ''}</button></li>`).join('') + '</ul>' : '<p>Not found. Try the street or area name, then move the map to the building.</p>'; }
    catch (e) { if (n === sq && !dead) rs.innerHTML = typing ? '<p>Type the full name, then tap Search.</p>' : '<p>Search is not working right now. Move the map to the building.</p>'; } };
  const close = () => { dead = true; clearTimeout(tm); clearTimeout(st); document.removeEventListener('keydown', key); if (map) map.remove(); el.remove(); }, key = e => { if (e.key === 'Escape') { e.stopPropagation(); if (!ck.hidden) ck.hidden = true; else close(); } };
  document.addEventListener('keydown', key);
  let out = null;
  const finish = said => { if (said && out.check.st === 'far') out.check.said = true; close(); done(out); };
  const ask = c => { const far = c.st === 'far', far2 = far && !staff && !(a => a && PF.get().areas[a.area])(PF.fromGps(c.lat, c.lng));
    ck.innerHTML = `<div role="alertdialog" aria-modal="true" aria-label="Check your address"><h3>${far ? 'The address and the map pin do not match' : 'Is the pin on ' + (staff ? 'the' : 'your') + ' building?'}</h3>
      ${far ? `<p class="bad">You typed <b>${esc(c.name)}</b>. That is about <b>${c.km} km</b> from the pin on the map.${far2 ? ' We do not deliver there yet.' : ''}</p>` : ''}<p><b>${esc(out.line)}</b></p><p>The rider goes to the pin, so please check it.</p>
      ${far && !far2 ? `<button type="button" class="p" data-x="jump">Move the pin to ${esc(c.name)}</button>` : ''}<button type="button" class="${far ? '' : 'p'}" data-x="yes">${far ? 'The pin is right, save it' : 'Yes, save this address'}</button><button type="button" data-x="back">${far ? 'Go back and correct it' : 'No, move the pin'}</button></div>`; ck.hidden = false; const b = ck.querySelector('button'); b.focus(); };
  el.addEventListener('input', e => { if (e.target.dataset.q) { clearTimeout(st); st = setTimeout(() => search(true), 450); return; } const k = e.target.dataset.k; if (!k) return; if (k === 'pincode') e.target.value = e.target.value.replace(/\D/g, ''); v[k] = e.target.value; if (k in typed) typed[k] = !!e.target.value; if (k === 'street') autoSt = false; er.hidden = true; });
  el.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset.q) { e.preventDefault(); if (hits.length && rs.querySelector('button') && !e.isComposing) e.target.blur(); search(); } });
  el.addEventListener('click', async e => { const hb = e.target.closest('[data-h]'); if (hb) return pick(hits[+hb.dataset.h]); const b = e.target.closest('[data-x]'); if (!b) return; const a = b.dataset.x; if (a === 'close') return close(); if (a === 'me') return mine(); if (a === 'find') return search(); if (a === 'back') { ck.hidden = true; $('.sc').scrollTop = 0; return; } if (a === 'yes') return finish(true);
    if (a === 'jump') { ck.hidden = true; $('.sc').scrollTop = 0; return pick({name:out.check.name, lat:out.check.lat, lng:out.check.lng, place:out.check.area}); }
    if (busy) return; KEYS.forEach(k => v[k] = String(v[k] || '').trim());
    const bad = (m, k) => { er.textContent = m; er.hidden = false; const n = k && $('[data-k=' + k + ']'); if (n) n.focus(); else $('.sc').scrollTop = 0; if (n) n.scrollIntoView({block:'center'}); else { wh.className = 'wh no'; wh.innerHTML = '<b>' + esc(m) + '</b>'; } };
    if (dragged && map) { const c = map.getCenter(); pos = {lat:c.lat, lng:c.lng}; }
    if (!sure) return bad(staff ? 'Search the building, or move the map to it.' : 'Search your apartment, tap “Use my current location”, or move the map to your building.');
    if (rough && map) return bad('The pin is only a rough guess. Move the map until it is on ' + (staff ? 'the' : 'your') + ' building.');
    const ar = staff ? area() : liveArea(); if (!ar && !staff) return bad('We do not deliver to this spot yet.');
    if (!staff) { if (!v.flat) return bad('Enter your flat or house number.', 'flat'); if (!v.apt) return bad('Enter your apartment or building name.', 'apt'); if (!v.street) return bad('Enter your street and locality.', 'street'); }
    if (v.pincode && !/^5\d{5}$/.test(v.pincode)) return bad('Check the PIN code. It has 6 digits.', 'pincode');
    if (map && map.getZoom() < 16) { auto = true; map.setView([pos.lat, pos.lng], 17, {animate:false}); auto = false; return bad('We zoomed in. Check that the pin is on ' + (staff ? 'the' : 'your') + ' building, then save.'); }
    out = {v:2, flat:v.flat, floor:v.floor, apt:v.apt, street:v.street, landmark:v.landmark, pincode:v.pincode, area:ar ? ar.area : v.area, pin:ar ? ar.pin : v.pin || null, gps:{lat:+pos.lat.toFixed(6), lng:+pos.lng.toFixed(6)}, how:staff ? 'outlet' : how, acc:how === 'gps' ? acc : 0, autoSt};
    out.line = v.flat || v.apt || v.street ? lineOf(out) : (cur && cur.line) || '';
    busy = true; sv.disabled = true; sv.textContent = 'Checking the address…';
    const c = await Promise.race([check(out, autoSt), new Promise(r => setTimeout(() => r({st:'none'}), 7000))]).catch(() => ({st:'none'})); if (dead) return;
    busy = false; sv.disabled = false; sv.textContent = 'Save address'; out.check = Object.assign({}, c); ask(c); });
  say(); if (staff && v.apt) { $('[data-q]').value = v.apt; search(); }
  lib().then(() => { if (dead) return; const g = GEO[v.area], s0 = pos || (staff && g ? {lat:g[0], lng:g[1]} : {lat:17.4450, lng:78.3750});
    /* zooming always keeps the pin on the same spot: only dragging the map moves it */
    map = L.map($('.mp .m'), {zoomControl:false, attributionControl:true, scrollWheelZoom:'center', touchZoom:'center', doubleClickZoom:'center', boxZoom:false, keyboard:false}).setView([s0.lat, s0.lng], pos ? (rough ? 15 : 17) : 13); map.attributionControl.setPrefix(false); L.control.zoom({position:'topright'}).addTo(map); L.tileLayer(TILE, {maxZoom:19, attribution:ATTR}).addTo(map);
    map.on('dragstart', () => { sure = true; rough = false; acc = 0; how = 'map'; dragged = true; note = ''; er.hidden = true; }); map.on('moveend', () => { if (auto || !dragged) return; const c = map.getCenter(); if (pos && km(pos, c) < .002) return; pos = {lat:c.lat, lng:c.lng}; say(); look(); });
    setTimeout(() => { if (map) { auto = true; map.invalidateSize({animate:false}); if (pos) map.setView([pos.lat, pos.lng], map.getZoom(), {animate:false}); auto = false; } }, 60); if (staff) return; if (!from) mine(); else look(); }).catch(() => { note = 'The map could not load.'; say(); if (!staff) mine(); });
}
/* an address saved on this phone. Ones saved before the pin was checked (no v:2) are shown again to be confirmed */
const raw = () => { const p = PF.local.get('pf.place', null); return p && p.gps && p.line && PF.NODES[p.area] ? p : null; };
const saved = () => { const p = raw(); return p && p.v === 2 ? p : null; };

/* ---------- dashboard and delivery app: does this order's typed address match its pin? ---------- */
const late = {}, line = []; let going = false;
async function run() { if (going) return; going = true; while (line.length) { const o = line.shift(); try { late[ckKey(o.addr)] = await check(o.addr); } catch (e) { late[ckKey(o.addr)] = {st:'none'}; } if (PFPlace.changed) PFPlace.changed(); await new Promise(r => setTimeout(r, 700)); } going = false; }
/* the result saved with the order, or, for older orders, worked out now */
function result(o) { const a = o.addr; if (!a.gps) return {st:'nopin'}; if (a.check) return a.check; if (!a.apt && !a.street) return {st:'none'}; const k = ckKey(a); if (late[k] === undefined) { late[k] = null; line.push(o); setTimeout(run, 0); } return late[k] || {st:'wait'}; }
const isFar = o => o.src !== 'walkin' && result(o).st === 'far';
function noteFor(o, live) { const a = o.addr, r = result(o), q = [a.apt, a.street].filter(Boolean).join(', ') || a.line;
  const txt = r.st === 'far' ? `<b>Address and pin do not match.</b> ${esc(r.name)} is about ${r.km} km from the pin.${r.said ? ' The customer said the pin is right.' : ''}${live ? ' Call the customer before sending.' : ''}`
    : r.st === 'ok' ? (r.area ? `<b>The area matches</b> (${esc(r.name)}). The building itself is not on our map, so compare it yourself if you are unsure.` : `<b>Address and pin match.</b> ${esc(r.name)} is at the pin.`) : r.st === 'nopin' ? '<b>No map pin on this order.</b>' : r.st === 'wait' ? 'Checking the address against the pin…' : '<b>Could not compare automatically.</b> This building is not on our map. Compare the address and the pin yourself.';
  const c = r.st === 'far' ? 'background:#FBE7E8;color:#7D121B' : r.st === 'ok' ? 'background:#E3F0E7;color:#0F4A2C' : 'background:#FAEFD8;color:#5E3B04';
  return `<div style="${c};border-radius:12px;padding:11px 13px;font-size:14.5px;line-height:1.45">${txt}${a.how === 'outlet' ? ' Pin corrected by the outlet.' : ''}</div><div class="row" style="gap:8px;flex-wrap:wrap"><a class="btn sm" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q + ', Hyderabad')}">Find typed address</a>${live ? `<button class="btn sm" data-a="fixPin" data-id="${o.id}">Correct the pin</button>` : ''}</div>`; }
const riderNote = o => o.addr.check && o.addr.check.st === 'far' ? `<div class="err" style="margin-top:8px"><b>Address and map pin may not match.</b> Call the customer before you start.</div>` : '';
window.PFPlace = {open, saved, line:lineOf, find, check, isFar, note:noteFor, riderNote, changed:null, choose:done => open(raw(), p => { PF.local.set('pf.place', p); done(p); })};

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
