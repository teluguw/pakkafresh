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
.pfl .fd{position:relative;grid-column:1/-1}.pfl .sg{position:absolute;left:0;right:0;top:100%;z-index:800;margin:6px 0 0;padding:0;list-style:none;background:#fff;border:1px solid #C6D0C4;border-radius:14px;box-shadow:0 14px 34px rgba(20,40,28,.22);overflow:hidden}.pfl .sg[hidden]{display:none}
.pfl .sg li+li{border-top:1px solid #EAEFE8}.pfl .sg button,.pfl .se li button{display:grid;grid-template-columns:1fr auto;gap:2px 10px;align-items:center;width:100%;min-height:56px;padding:9px 13px;border:0;border-radius:0;background:#fff;text-align:left;font-size:15.5px;font-weight:600}.pfl .sg button.on,.pfl .sg button:hover,.pfl .se li button:hover{background:#F1F6EF}.pfl .sg small,.pfl .se li small{grid-column:1;display:block;font-weight:500;font-size:13.5px;color:#4a574f}
.pfl .tg{grid-column:2;grid-row:1/3;font-size:12.5px;font-weight:700;border-radius:99px;padding:4px 10px;white-space:nowrap;background:#E3F0E7;color:#0F4A2C}.pfl .tg.no{background:#FAEFD8;color:#6B4304}
.pfl .hn{margin:8px 0 0;padding:10px 12px;border-radius:12px;background:#FAEFD8;color:#5E3B04;font-size:14.5px;font-weight:500}.pfl .hn[hidden]{display:none}.pfl .hn button{display:block;margin-top:8px;min-height:42px;padding:0 14px;border:0;border-radius:10px;background:#14633B;color:#fff!important;font-weight:700;font-size:15px}
.pfl .pb{position:absolute;left:50%;bottom:calc(50% + 50px);transform:translateX(-50%);z-index:510;max-width:78%;padding:7px 13px;border-radius:11px;background:#1b211d;color:#fff;font-size:14px;font-weight:700;line-height:1.3;text-align:center;pointer-events:none;box-shadow:0 4px 14px rgba(0,0,0,.3)}.pfl .pb[hidden]{display:none}.pfl .pb small{display:block;font-weight:600;font-size:12.5px;color:#A9E2BE}.pfl .pb.no small{color:#FFD58A}
.pfl .ck .ar{display:flex;flex-wrap:wrap;gap:7px;margin:0 0 6px;padding:0;list-style:none}.pfl .ck .ar li{background:#E3F0E7;color:#0F4A2C;border-radius:99px;padding:5px 11px;font-size:14px;font-weight:600}
.pfl .er{color:#A01620;font-weight:600;margin:12px 0 0}.pfl .sv{flex:none;padding:10px 16px calc(12px + env(safe-area-inset-bottom,0px));border-top:1px solid #E3E8E0;background:#fff}.pfl .sv button{display:block;width:100%;max-width:588px;margin:0 auto;min-height:54px;border:0;border-radius:14px;background:#14633B;color:#fff;font-weight:700;font-size:17px}
.pfm{border:1px solid #DDE3DA;border-radius:16px;overflow:hidden;background:#fff;color:#1b211d}.pfm .m{height:250px;background:#E7EDE4;isolation:isolate}.pfm.tall .m{height:360px}.pfm p{margin:0;padding:11px 14px;font-size:14.5px}.pfm p b{font-size:16px}
.pfi{display:grid;place-items:center;border-radius:50%;border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.35);font:800 12px system-ui,sans-serif;color:#fff}.pfi svg{width:18px;height:18px;fill:none;stroke:#fff;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}.pfi.h{background:#CF2430}.pfi.r{background:#14633B}.pfi.old{background:#7b867f}
.leaflet-container{font:12px system-ui,sans-serif}`;
document.head.appendChild(css);
const SVG = {h:'<svg viewBox="0 0 24 24"><path d="M4 11l8-7 8 7M6 10v9h12v-9"/></svg>', r:'<svg viewBox="0 0 24 24"><circle cx="6" cy="17" r="3"/><circle cx="18" cy="17" r="3"/><path d="M6 17l4-8h4l4 8M10 9l-1-3H7"/></svg>'};
let libP = null;
const lib = () => libP || (libP = new Promise((ok, no) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = BASE + 'lib/leaflet/leaflet.css'; document.head.insertBefore(l, css); const s = document.createElement('script'); s.src = BASE + 'lib/leaflet/leaflet.js'; s.onload = ok; s.onerror = () => { libP = null; no(new Error('map')); }; document.head.appendChild(s); }));
const GEO = PF.GEO, km = (a, b) => { const r = Math.PI/180, x = (b.lng - a.lng)*r*Math.cos((a.lat + b.lat)/2*r), y = (b.lat - a.lat)*r; return Math.hypot(x, y)*6371; };
const geoErr = e => e && e.code === 1 ? 'Location is blocked on this phone. Type your address below, or allow location in your browser settings.' : 'Could not find your location. Type your address below, or switch on GPS and try again.';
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
/* our own list of about 13,000 places in and around Hyderabad (appcore/places.json, made by tools/places.py from OpenStreetMap). It answers while the customer types */
let plP = null, PL = null, PA = [];
const places = () => plP || (plP = fetch(BASE + 'places.json?v=20261225a').then(r => { if (!r.ok) throw new Error('places'); return r.json(); }).then(d => { PL = d.map(x => ({name:x[0], place:x[1] === 'a', bld:x[1] === 'b', road:x[1] === 'r', lat:x[2]/1e5, lng:x[3]/1e5, _a:x[4], w:words(x[0])})); PA = PL.filter(x => x.place); PL.forEach(x => { x.sub = x._a >= 0 ? PA[x._a].name : ''; }); return PL; }).catch(e => { plP = null; throw e; }));
/* cities and towns we do not reach, so that typing one gets a clear answer */
const FAR = 'Vijayawada,Visakhapatnam,Vizag,Guntur,Tirupati,Nellore,Kurnool,Kakinada,Rajahmundry,Ongole,Chirala,Eluru,Anantapur,Kadapa,Amaravati,Warangal,Hanamkonda,Karimnagar,Nizamabad,Khammam,Nalgonda,Mahabubnagar,Siddipet,Sangareddy,Zaheerabad,Vikarabad,Suryapet,Adilabad,Mancherial,Ramagundam,Medak,Kamareddy,Bengaluru,Bangalore,Chennai,Mumbai,Pune,Delhi,Kolkata'.split(',');
const liveAt = p => { const a = PF.fromGps(p.lat, p.lng); return !!(a && PF.get().areas[a.area]); };
const nearArea = p => { let b = null, d = 2.5; PA.forEach(x => { const k = km(p, x); if (k < d) { d = k; b = x; } }); return b ? b.name : ''; };
function local(q, n) { if (!PL) return []; const w = words(q); if (!w.length || !w.some(x => x.length > 1)) return []; const key = w.filter(x => !PLAIN.has(x)), last = w[w.length - 1], join = w.join('');
  const run = fuzzy => { const l = []; for (const x of PL) { let s = 0, bad = false;
      for (const t of w) { let h = 0; for (const y of x.w) { if (y === t) { h = 4; break; } if (t.length > 1 && y.startsWith(t)) h = Math.max(h, t === last ? 3 : 2); else if (fuzzy && near1(t, y)) h = Math.max(h, 2); else if (fuzzy && t.length > 4 && y.length > t.length && near1(t, y.slice(0, t.length))) h = Math.max(h, 1); }
        if (!h) { if (PLAIN.has(t) && key.length) continue; bad = true; break; } s += h; }
      if (bad && x.w.join('').startsWith(join) && join.length > 3) { bad = false; s = 3*w.length; }
      if (bad) continue; s = s/w.length; const extra = x.w.length - w.length; s -= Math.max(0, extra)*.25; if (words(x.name)[0].startsWith(w[0])) s += .6; s += x.place ? .9 : x.bld ? .5 : x.road ? -.2 : 0; if (liveAt(x)) s += .5; l.push([s, x]); }
    return l; };
  let l = run(false); if (l.length < 3) { const more = run(true); if (more.length > l.length) l = more; }
  return l.sort((a, b) => b[0] - a[0]).slice(0, n || 6).map(x => Object.assign({}, x[1])); }
/* typing: true while the customer is still typing. When Photon does not answer it is left alone for five minutes */
async function find(q, n, typing) { try { await places(); } catch (e) {} const own = local(q, n); if (own.length && (typing || own.some(h => fits(words(q), h.name)))) return own; if (Date.now() > phOff) { try { const l = await photon(q, n); if (l.length || typing) return l; } catch (e) { phOff = Date.now() + 3e5; } } if (typing) throw new Error('wait'); return nomin(q, n); }
/* words that say nothing about which place it is */
const PLAIN = new Set('apartment apartments apartmrnt apts apt residency residence residences tower towers block building flat floor house villa villas road rd street st lane main cross near beside opposite opp behind hyderabad telangana no number phase plot door hno the and of colony nagar layout enclave heights homes estate estates society gated community'.split(' '));
const COMMON = new Set('sri sai sree shri shree lakshmi laxmi balaji venkateswara srinivasa durga siva shiva krishna rama hanuman ganesh vinayaka new green park gandhi nehru indira rajiv ambedkar shanti shanthi prashanth prasanth vivekananda raghavendra surya om'.split(' '));
const words = s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(Boolean);
/* Telugu names are spelled many ways in English: Bhooja and Bhuja, Sreenivasa and Srinivasa, Maadhapur and Madhapur */
const snd = {}, sound = w => snd[w] || (snd[w] = w.replace(/oo/g, 'u').replace(/ee/g, 'i').replace(/([bcdgjkpt])h/g, '$1').replace(/w/g, 'v').replace(/z/g, 'j').replace(/(.)\1/g, '$1'));
const near1 = (a, b) => { if (a === b || (a.length > 3 && sound(a) === sound(b))) return true; const m = Math.min(a.length, b.length), max = m >= 8 ? 2 : m >= 5 ? 1 : 0; if (!max || Math.abs(a.length - b.length) > max) return false;
  let p = Array.from({length:b.length + 1}, (_, i) => i); for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j-1] + 1, p[j-1] + (a[i-1] === b[j-1] ? 0 : 1)); p = c; } return p[b.length] <= max; };
const fits = (q, name) => { const key = q.filter(w => !PLAIN.has(w)), n = words(name), use = key.length ? key : q; return use.every(w => n.some(x => near1(w, x))) && n.filter(x => !PLAIN.has(x) && !use.some(w => near1(w, x))).length <= 1; };
const cityIn = (...t) => { const w = t.map(x => String(x || '')).join(',').split(','); return FAR.find(c => w.some(x => { const y = words(x).filter(z => !/^\d+$/.test(z)).join(' '); return y === c.toLowerCase() || y === c.toLowerCase() + ' city'; })); };
/* an area typed by its whole name, however it is split or spelled: LB Nagar, Hitech City, Dilsukhnagar */
const only = w => w.some(y => !PLAIN.has(y) && !COMMON.has(y)), whole = w => { const j = w.join(''); return PL && only(w) && j.length > 4 ? PL.filter(h => h.place && (k => sound(k) === sound(j) || (j.length > 8 && near1(k, j)))(h.w.join(''))) : []; };
/* what a typed text most likely means: one clear place, or nothing */
async function guess(t) { const c = cityIn(t); if (c) return {name:c, place:true, city:true}; const w = words(t); if (!only(w)) return null; try { await places(); } catch (e) { return null; }
  let l = whole(w); if (!l.length) { l = local(t, 40).filter(h => !h.road && fits(w, h.name)); if (l.some(h => h.place)) l = l.filter(h => h.place); else if (!w.some(y => !PLAIN.has(y) && !COMMON.has(y) && y.length > 3)) return null; }
  if (!l.length) return null; const on = l.filter(liveAt); if (l.every(y => km(l[0], y) < 2.5)) return on[0] || l[0];
  /* the same name in several places: clear only when none of them is ours */
  return l[0].place && !on.length ? l[0] : null; }
const checks = {}, ckKey = (p, auto) => [p.apt, auto ? '' : p.street, p.gps.lat.toFixed(4), p.gps.lng.toFixed(4)].join('|');
/* does the typed building or locality lie where the pin is? st: ok, far (km away from the pin) or none (not on the map, so it cannot be compared) */
function check(p, auto) { const k = ckKey(p, auto); return checks[k] || (checks[k] = (async () => {
  const parts = [{t:p.apt}].concat(auto ? [] : String(p.street || '').split(',').map(t => ({t}))).map(x => ({t:String(x.t || '').trim()})).filter(x => { const w = words(x.t); return w.some(y => /[a-z]{3}/.test(y) && !PLAIN.has(y)) || only(w) && w.join('').length > 5; }).slice(0, 4);
  let ok = null, far = null, fail = 0; const away = cityIn(p.apt, auto ? '' : p.street); if (away) return {st:'far', name:away, area:true, city:true, block:true, km:0, lat:0, lng:0};
  for (const x of parts) await (async x => { let l; try { await places().catch(() => {}); l = whole(words(x.t)); if (!l.length) l = (await find(x.t, 8)).filter(h => !h.road && fits(words(x.t), h.name)); } catch (e) { fail++; return; }
    const w = words(x.t); l = l.map(h => Object.assign({}, h)); if (!l.length) return; if (l.some(h => h.place)) l = l.filter(h => h.place);
    const area = l[0].place; l.forEach(h => h.km = km(p.gps, h)); l.sort((a, b) => a.km - b.km); const h = l[0];
    if (h.km <= (area ? 3 : 1)) { if (!ok || !area) ok = {name:h.name, area}; return; }
    /* a name found in several parts of the city, or made only of very common words, proves nothing */
    const sure = only(w);
    if (sure && l.every(y => km(h, y) < 2) && (!far || (far.area && !area))) far = {name:h.name, area, km:+h.km.toFixed(1), lat:h.lat, lng:h.lng}; })(x);
  /* the locality is right but a clearly named building is somewhere else: still worth asking */
  const r = far && (!ok || (ok.area && !far.area)) ? {st:'far', name:far.name, block:!liveAt(far) && !(ok && !far.area), area:!!far.area, km:far.km, lat:+far.lat.toFixed(6), lng:+far.lng.toFixed(6)} : ok ? {st:'ok', name:ok.name, area:!!ok.area} : {st:'none'};
  if (fail && r.st === 'none') delete checks[k]; return r; })()); }

/* ---------- choose a delivery address: search or current location, exact pin, then flat and apartment ----------
   opt.staff: the dashboard corrects an order's pin. The typed text stays, and a spot outside the live areas can be saved */
const lineOf = p => [p.flat && (/^\d/.test(p.flat) ? 'Flat ' : '') + p.flat, p.floor && (/^\d+$/.test(p.floor) ? 'Floor ' + p.floor : p.floor), p.apt, p.street].filter(Boolean).join(', ') + (p.pincode ? ' - ' + p.pincode : '');
const KEYS = ['flat','floor','apt','street','landmark','pincode'];
function open(cur, done, opt) {
  const staff = !!(opt && opt.staff), v = Object.assign({flat:'', floor:'', apt:'', street:'', landmark:'', pincode:'', gps:null}, cur || {}), typed = {apt:!!v.apt, street:!!v.street, pincode:!!v.pincode}, from = v.gps ? Object.assign({}, v.gps) : null;
  let map = null, pos = from ? Object.assign({}, from) : null, sure = !!from, acc = cur && cur.acc || 0, rough = false, how = cur && cur.how || (from ? 'saved' : ''), auto = false, dragged = false, autoSt = !!(cur && cur.autoSt), tm = 0, st = 0, seq = 0, sq = 0, note = '', dead = false, busy = false, hits = [], sgT = 0, sgN = 0, sgL = [], lab = '';
  const el = document.createElement('div'); el.className = 'pfl'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Delivery address');
  const f = (k, label, ph, x, c) => { const h = `<label class="${c || ''}">${label}<input data-k="${k}" value="${esc(v[k] || '')}" placeholder="${ph}" ${x || ''}></label>`; return k === 'apt' || k === 'street' ? `<div class="fd" data-f="${k}">${h}<ul class="sg" hidden></ul><div class="hn" role="status" hidden></div></div>` : h; };
  el.innerHTML = `<div class="h"><button type="button" data-x="close" aria-label="Back">‹</button><b>${staff ? 'Correct the address and pin' : 'Delivery address'}</b></div>
    <div class="sc"><div class="in"><div class="se"><input type="search" data-q="1" aria-label="Search your apartment, street or area" placeholder="Search apartment, street or area" autocomplete="off" enterkeyhint="search" maxlength="80"><button type="button" class="go" data-x="find">Search</button><div class="rs" aria-live="polite"></div></div><div class="mp"><div class="m"></div><svg class="pn" viewBox="0 0 34 44" aria-hidden="true"><path d="M17 43C17 43 32 27 32 16A15 15 0 1 0 2 16C2 27 17 43 17 43Z" fill="#CF2430" stroke="#fff" stroke-width="2"/><circle cx="17" cy="16" r="5.5" fill="#fff"/></svg><div class="pb" hidden></div>${staff ? '' : '<button type="button" class="me" data-x="me">Use my current location</button>'}</div>
    <div class="bd"><div class="wh q" role="status"></div><div class="g">${f('flat', 'Flat or house number', '302', 'maxlength="40"')}${f('floor', 'Floor (optional)', '3', 'maxlength="20"')}${f('apt', 'Apartment or building name', 'Start typing, then tap your building', 'maxlength="80" autocomplete="off"', 'w')}${f('street', 'Street and locality', 'Road number, colony, area', 'maxlength="120" autocomplete="off"', 'w')}${f('landmark', 'Landmark (optional)', 'Near the temple', 'maxlength="80"')}${f('pincode', 'PIN code', '500032', 'inputmode="numeric" maxlength="6" autocomplete="postal-code"')}</div><p class="er" role="alert" hidden></p></div></div></div>
    <div class="sv"><button type="button" data-x="save">Save address</button></div><div class="ck" hidden></div>`;
  document.body.appendChild(el);
  const $ = s => el.querySelector(s), wh = $('.wh'), er = $('.er'), me = $('.me'), rs = $('.rs'), ck = $('.ck'), sv = $('.sv button');
  const area = () => pos ? PF.fromGps(pos.lat, pos.lng) : null, liveArea = () => { const a = area(); return a && PF.get().areas[a.area] ? a : null; };
  const pb = $('.pb'), tag = h => liveAt(h) ? '<span class="tg">We deliver</span>' : '<span class="tg no">Coming soon</span>', item = (h, i, at) => `<li><button type="button" ${at}="${i}"><span>${esc(h.name)}</span>${h.sub ? `<small>${esc(h.sub)}</small>` : ''}${tag(h)}</button></li>`;
  const bubble = () => { const t = lab || (pos && sure ? nearArea(pos) : ''); pb.hidden = !pos || !sure || !t; if (pb.hidden) return; const ok = !!liveArea(); pb.className = 'pb' + (ok ? '' : ' no'); pb.innerHTML = esc(t) + '<small>' + (ok ? 'We deliver here' : 'Coming soon') + '</small>'; };
  /* the clear answer for a place we do not serve yet */
  const soon = name => { if (staff) return; const s = PF.get().areas; ck.innerHTML = `<div role="alertdialog" aria-modal="true" aria-label="Coming soon"><h3>We do not deliver to ${esc(name)} yet</h3><p>Pakka Fresh is coming to this area soon. Orders are not open here today.</p><p style="margin-bottom:7px"><b>Where we deliver now</b></p><ul class="ar">${PF.AREA_IDS.filter(a => s[a]).map(a => `<li>${esc(PF.NODES[a].name)}</li>`).join('')}</ul><button type="button" class="p" data-x="back">Use a different address</button></div>`; ck.hidden = false; ck.querySelector('button').focus(); };
  const hint = (k, h) => { const n = $('[data-f=' + k + '] .hn'); n.innerHTML = h || ''; n.hidden = !h; }, noSg = () => { clearTimeout(sgT); sgN++; el.querySelectorAll('.sg').forEach(u => { u.hidden = true; }); };
  /* suggestions under the building and street boxes, while typing */
  const seg = t => String(t || '').split(',').pop().trim();
  const suggest = k => { const n = ++sgN, u = $('[data-f=' + k + '] .sg'), t = k === 'street' ? seg(v.street) : v.apt; clearTimeout(sgT); hint(k, ''); if (String(t).trim().length < 2) { u.hidden = true; return; }
    sgT = setTimeout(async () => { try { await places(); } catch (e) { return; } if (n !== sgN || dead) return; let l = local(t, 24); if (k === 'street') l = l.filter(h => !h.bld).concat(l.filter(h => h.bld)); sgL = l.filter((h, i) => !l.slice(0, i).some(x => x.name.toLowerCase() === h.name.toLowerCase() && km(x, h) < 1)).slice(0, 5);
      u.innerHTML = sgL.map((h, i) => item(h, i, 'data-s="' + k + '" data-i')).join(''); u.hidden = !sgL.length; }, 140); };
  const take = (k, h) => { noSg(); hint(k, ''); if (k === 'apt') { put('apt', h.name); typed.apt = true; if (h.sub && !typed.street) { put('street', h.sub); autoSt = true; } } else { const p = v.street.split(','); p[p.length - 1] = (p.length > 1 ? ' ' : '') + h.name; put('street', p.join(',')); typed.street = true; autoSt = false; }
    /* a street or area typed after the building was found does not move the pin away from the building */
    if (k === 'street' && sure && !rough && pos && how !== 'gps' && km(pos, h) < 3 && liveAt(h)) return; $('.sc').scrollTop = 0; document.activeElement && document.activeElement.blur(); pick(h, true); };
  /* typed without tapping a suggestion: move the pin when nothing is set yet, otherwise ask */
  const settle = async k => { const t = k === 'street' ? v.street.split(',').map(x => x.trim()).filter(Boolean).reverse() : [v.apt]; let h = null; for (const x of t) { h = await guess(x); if (h) break; } if (dead || !h || staff) return; if (k === 'street' ? !typed.street : !v.apt) return;
    if (h.city || !liveAt(h)) { hint(k, `<b>We do not deliver to ${esc(h.name)} yet.</b> We are coming there soon.`); if (!sure || rough) { if (!h.city) pick(h, true); else soon(h.name); } return; }
    if (!sure) return pick(h, true); const d = pos ? km(pos, h) : 0; if (d > (h.place ? 3 : 1)) { hint(k, `${esc(h.name)} is about ${d.toFixed(1)} km from the pin.<button type="button" data-x="mv">Move the pin to ${esc(h.name)}</button>`); $('[data-f=' + k + '] .hn').h = h; } };
  const put = (k, x) => { v[k] = x; $('[data-k=' + k + ']').value = x; };
  const say = street => { const a = area(), ok = liveArea(), nm = lab || (pos && sure ? nearArea(pos) : ''); bubble();
    wh.className = 'wh ' + (!sure || rough ? 'q' : ok ? '' : 'no');
    wh.innerHTML = !sure ? `<b>${esc(note || 'Where should we deliver?')}</b><small>${note ? 'The pin shows where the rider will come.' : staff ? 'Search the building, or move the map until the pin is on it.' : 'Type your address and tap your building in the list, or tap “Use my current location”.'}</small>`
      : rough ? `<b>Your phone gave only a rough location (within about ${acc < 1000 ? acc + ' m' : (acc/1000).toFixed(1) + ' km'})</b><small>Search your apartment above, or move the map until the pin is on your building.</small>`
      : ok ? `<b>Delivering to ${esc(PF.NODES[ok.area].name)}</b><small>${street ? 'The pin is at ' + esc(street) + '. ' : ''}Move the map if the pin is not on ${staff ? 'the' : 'your'} building.</small>`
      : `<b>${staff ? 'This spot is outside the delivery areas' : 'We do not deliver to ' + (nm ? esc(nm) : a ? esc(PF.NODES[a.area].name) : 'this spot') + ' yet'}</b><small>${staff ? 'You can still save it for this order.' : 'We are coming to this area soon. If this is not your building, move the pin or type your address.'}</small>`; };
  /* street and PIN code follow the pin, unless the customer typed them for this pin */
  const look = () => { clearTimeout(tm); if (from && pos && !staff && km(from, pos) > .3 && !v._re) { v._re = 1; typed.street = typed.pincode = false; }
    tm = setTimeout(async () => { if (!pos || !sure || (!staff && !liveArea())) return; const n = ++seq;
    try { const r = await (await fetch('https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=18&addressdetails=1&accept-language=en&lat=' + pos.lat.toFixed(5) + '&lon=' + pos.lng.toFixed(5))).json(); if (n !== seq || dead) return; const a = r.address || {}, s = [a.road, a.neighbourhood || a.residential || a.suburb].filter(Boolean).join(', ');
      if (s && !typed.street) { put('street', s); autoSt = true; } if (/^\d{6}$/.test(a.postcode || '') && !typed.pincode) put('pincode', a.postcode); say(s); } catch (e) {} }, 900); };
  const go = (p, z) => { pos = {lat:p.lat, lng:p.lng}; if (map) { auto = true; map.setView([p.lat, p.lng], z || 17, {animate:false}); auto = false; } say(); look(); };
  const mine = async () => { noSg(); lab = ''; me.disabled = true; me.textContent = 'Finding you…'; if (how !== 'saved') how = ''; try { const p = await getPos(); if (dead) return; if (how === 'search' || how === 'map') throw 0; acc = p.acc; rough = acc > ROUGH; sure = true; how = 'gps'; note = ''; er.hidden = true; go(p, rough ? (acc > 1500 ? 14 : 15) : 18); } catch (e) { if (e && !dead) { note = geoErr(e); if (!sure) say(); else { er.textContent = note; er.hidden = false; } } } me.disabled = false; me.textContent = 'Use my current location'; };
  const pick = (h, keep) => { how = 'search'; lab = h.name; sure = true; rough = false; acc = 0; note = ''; er.hidden = true; seq++; rs.innerHTML = ''; $('[data-q]').value = h.name; if (!keep && h.bld && !typed.apt && !staff) { put('apt', h.name); if (h.sub && !typed.street) { put('street', h.sub); autoSt = true; } } const wide = h.place || h.road; go(h, h.place ? 15 : h.road ? 16 : 18); if (!staff && !liveAt(h)) return soon(h.name); if (wide) { rough = true; acc = 1500; wh.className = 'wh q'; wh.innerHTML = `<b>Now find ${staff ? 'the' : 'your'} building</b><small>This is ${h.road ? '' : 'the middle of '}${esc(h.name)}. Move the map until the pin is on the building.</small>`; } };
  const search = async typing => { clearTimeout(st); const q = $('[data-q]').value.trim(), n = ++sq; if (q.length < 3) { rs.innerHTML = ''; return; }
    try { const city = cityIn(q); if (city) { rs.innerHTML = `<p><b>We do not deliver to ${esc(city)} yet.</b> We deliver in parts of Hyderabad now.</p>`; hits = []; if (!typing) soon(city); return; } let l = await find(q, 8, typing); if (n !== sq || dead) return; hits = l.filter((h, i) => !l.slice(0, i).some(x => x.name === h.name && km(x, h) < .4)).slice(0, 5);
      rs.innerHTML = hits.length ? '<ul>' + hits.map((h, i) => item(h, i, 'data-h')).join('') + '</ul>' : '<p>Not found. Try the street or area name, then move the map to the building.</p>'; }
    catch (e) { if (n === sq && !dead) rs.innerHTML = typing ? '<p>Type the full name, then tap Search.</p>' : '<p>Search is not working right now. Move the map to the building.</p>'; } };
  const close = () => { dead = true; clearTimeout(tm); clearTimeout(st); document.removeEventListener('keydown', key); if (map) map.remove(); el.remove(); }, key = e => { if (e.key === 'Escape') { e.stopPropagation(); if (!ck.hidden) ck.hidden = true; else close(); } };
  document.addEventListener('keydown', key);
  let out = null;
  const finish = said => { if (said && out.check.st === 'far') out.check.said = true; close(); done(out); };
  const ask = c => { if (c.st === 'far' && !staff && c.block) return soon(c.name); const far = c.st === 'far', far2 = far && !staff && !(a => a && PF.get().areas[a.area])(PF.fromGps(c.lat, c.lng));
    ck.innerHTML = `<div role="alertdialog" aria-modal="true" aria-label="Check your address"><h3>${far ? 'The address and the map pin do not match' : 'Is the pin on ' + (staff ? 'the' : 'your') + ' building?'}</h3>
      ${far ? `<p class="bad">You typed <b>${esc(c.name)}</b>. ${c.city ? 'That is outside our delivery area.' : `That is about <b>${c.km} km</b> from the pin on the map.`}${far2 ? ' We do not deliver there yet.' : ''}</p>` : ''}<p><b>${esc(out.line)}</b></p><p>The rider goes to the pin, so please check it.</p>
      ${far && !far2 && !c.city ? `<button type="button" class="p" data-x="jump">Move the pin to ${esc(c.name)}</button>` : ''}<button type="button" class="${far ? '' : 'p'}" data-x="yes">${far ? 'The pin is right, save it' : 'Yes, save this address'}</button><button type="button" data-x="back">${far ? 'Go back and correct it' : 'No, move the pin'}</button></div>`; ck.hidden = false; const b = ck.querySelector('button'); b.focus(); };
  el.addEventListener('input', e => { if (e.target.dataset.q) { clearTimeout(st); st = setTimeout(() => search(true), 180); return; } const k = e.target.dataset.k; if (!k) return; if (k === 'pincode') e.target.value = e.target.value.replace(/\D/g, ''); v[k] = e.target.value; if (k in typed) typed[k] = !!e.target.value; if (k === 'street') autoSt = false; er.hidden = true; if (k === 'apt' || k === 'street') suggest(k); });
  el.addEventListener('change', e => { if (e.target.dataset.k === 'pincode' && !staff && /^\d{6}$/.test(v.pincode) && !/^50[0-2]/.test(v.pincode)) soon('PIN code ' + v.pincode); });
  const done1 = {}; el.addEventListener('focusout', e => { const k = e.target.dataset.k; if (k !== 'apt' && k !== 'street') return; clearTimeout(sgT); setTimeout(() => { const d = $('[data-f=' + k + ']'); if (dead || d.contains(document.activeElement)) return; noSg(); if (done1[k] !== v[k]) { done1[k] = v[k]; settle(k); } }, 220); });
  el.addEventListener('keydown', e => { const sk = e.target.dataset.k; if (sk === 'apt' || sk === 'street') { const u = $('[data-f=' + sk + '] .sg'); if (!u.hidden && /^(ArrowDown|ArrowUp|Enter)$/.test(e.key)) { e.preventDefault(); const b = [...u.querySelectorAll('button')], i = b.findIndex(x => x.classList.contains('on')); if (e.key === 'Enter') return take(sk, sgL[Math.max(0, i)]); b.forEach(x => x.classList.remove('on')); b[(i + (e.key === 'ArrowDown' ? 1 : b.length - 1) + (i < 0 && e.key === 'ArrowUp' ? 1 : 0)) % b.length].classList.add('on'); return; } } if (e.key === 'Enter' && e.target.dataset.q) { e.preventDefault(); if (hits.length && rs.querySelector('button') && !e.isComposing) e.target.blur(); search(); } });
  el.addEventListener('focusin', e => { const d = e.target.closest('.fd'); if (d) setTimeout(() => { if (!dead && d.contains(document.activeElement)) d.scrollIntoView({block:'start', behavior:'smooth'}); }, 320); });
  el.addEventListener('mousedown', e => { if (e.target.closest('.sg')) e.preventDefault(); });
  el.addEventListener('click', async e => { const sb = e.target.closest('[data-s]'); if (sb) return take(sb.dataset.s, sgL[+sb.dataset.i]); const hb = e.target.closest('[data-h]'); if (hb) return pick(hits[+hb.dataset.h]); const b = e.target.closest('[data-x]'); if (!b) return; const a = b.dataset.x; if (a === 'close') return close(); if (a === 'me') return mine(); if (a === 'find') return search(); if (a === 'back') { ck.hidden = true; $('.sc').scrollTop = 0; return; } if (a === 'yes') return finish(true);
    if (a === 'mv') { const n = b.closest('.hn'), h = n.h; n.hidden = true; $('.sc').scrollTop = 0; return pick(h, true); }
    if (a === 'jump') { ck.hidden = true; $('.sc').scrollTop = 0; return pick({name:out.check.name, lat:out.check.lat, lng:out.check.lng, place:out.check.area}); }
    if (busy) return; KEYS.forEach(k => v[k] = String(v[k] || '').trim());
    const bad = (m, k) => { er.textContent = m; er.hidden = false; const n = k && $('[data-k=' + k + ']'); if (n) n.focus(); else $('.sc').scrollTop = 0; if (n) n.scrollIntoView({block:'center'}); else { wh.className = 'wh no'; wh.innerHTML = '<b>' + esc(m) + '</b>'; } };
    if (dragged && map) { const c = map.getCenter(); pos = {lat:c.lat, lng:c.lng}; }
    if (!sure) return bad(staff ? 'Search the building, or move the map to it.' : 'Search your apartment, tap “Use my current location”, or move the map to your building.');
    if (rough && map) return bad('The pin is only a rough guess. Move the map until it is on ' + (staff ? 'the' : 'your') + ' building.');
    const ar = staff ? area() : liveArea(); if (!ar && !staff) return soon(lab || nearArea(pos) || 'this area');
    if (!staff) { if (!v.flat) return bad('Enter your flat or house number.', 'flat'); if (!v.apt) return bad('Enter your apartment or building name.', 'apt'); if (!v.street) return bad('Enter your street and locality.', 'street'); }
    if (v.pincode && !/^5\d{5}$/.test(v.pincode)) return bad('Check the PIN code. It has 6 digits.', 'pincode');
    if (!staff && v.pincode && !/^50[0-2]/.test(v.pincode)) return soon('PIN code ' + v.pincode);
    if (map && map.getZoom() < 16) { auto = true; map.setView([pos.lat, pos.lng], 17, {animate:false}); auto = false; return bad('We zoomed in. Check that the pin is on ' + (staff ? 'the' : 'your') + ' building, then save.'); }
    out = {v:2, flat:v.flat, floor:v.floor, apt:v.apt, street:v.street, landmark:v.landmark, pincode:v.pincode, area:ar ? ar.area : v.area, pin:ar ? ar.pin : v.pin || null, gps:{lat:+pos.lat.toFixed(6), lng:+pos.lng.toFixed(6)}, how:staff ? 'outlet' : how, acc:how === 'gps' ? acc : 0, autoSt};
    out.line = v.flat || v.apt || v.street ? lineOf(out) : (cur && cur.line) || '';
    busy = true; sv.disabled = true; sv.textContent = 'Checking the address…';
    const c = await Promise.race([check(out, autoSt), new Promise(r => setTimeout(() => r({st:'none'}), 7000))]).catch(() => ({st:'none'})); if (dead) return;
    busy = false; sv.disabled = false; sv.textContent = 'Save address'; out.check = Object.assign({}, c); ask(c); });
  places().then(() => { if (!dead) bubble(); }).catch(() => {});
  say(); if (staff && v.apt) { $('[data-q]').value = v.apt; search(); }
  lib().then(() => { if (dead) return; const g = GEO[v.area], s0 = pos || (staff && g ? {lat:g[0], lng:g[1]} : {lat:17.4450, lng:78.3750});
    /* zooming always keeps the pin on the same spot: only dragging the map moves it */
    map = L.map($('.mp .m'), {zoomControl:false, attributionControl:true, scrollWheelZoom:'center', touchZoom:'center', doubleClickZoom:'center', boxZoom:false, keyboard:false}).setView([s0.lat, s0.lng], pos ? (rough ? 15 : 17) : 13); map.attributionControl.setPrefix(false); L.control.zoom({position:'topright'}).addTo(map); L.tileLayer(TILE, {maxZoom:19, attribution:ATTR}).addTo(map);
    map.on('dragstart', () => { sure = true; lab = ''; noSg(); pb.hidden = true; rough = false; acc = 0; how = 'map'; dragged = true; note = ''; er.hidden = true; }); map.on('moveend', () => { if (auto || !dragged) return; const c = map.getCenter(); if (pos && km(pos, c) < .002) return; pos = {lat:c.lat, lng:c.lng}; say(); look(); });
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
  const txt = r.st === 'far' ? `<b>Address and pin do not match.</b> ${esc(r.name)} is ${r.city ? 'outside our delivery area' : 'about ' + r.km + ' km from the pin'}.${r.said ? ' The customer said the pin is right.' : ''}${live ? ' Call the customer before sending.' : ''}`
    : r.st === 'ok' ? (r.area ? `<b>The area matches</b> (${esc(r.name)}). The building itself is not on our map, so compare it yourself if you are unsure.` : `<b>Address and pin match.</b> ${esc(r.name)} is at the pin.`) : r.st === 'nopin' ? '<b>No map pin on this order.</b>' : r.st === 'wait' ? 'Checking the address against the pin…' : '<b>Could not compare automatically.</b> This building is not on our map. Compare the address and the pin yourself.';
  const c = r.st === 'far' ? 'background:#FBE7E8;color:#7D121B' : r.st === 'ok' ? 'background:#E3F0E7;color:#0F4A2C' : 'background:#FAEFD8;color:#5E3B04';
  return `<div style="${c};border-radius:12px;padding:11px 13px;font-size:14.5px;line-height:1.45">${txt}${a.how === 'outlet' ? ' Pin corrected by the outlet.' : ''}</div><div class="row" style="gap:8px;flex-wrap:wrap"><a class="btn sm" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q + ', Hyderabad')}">Find typed address</a>${live ? `<button class="btn sm" data-a="fixPin" data-id="${o.id}">Correct the pin</button>` : ''}</div>`; }
const riderNote = o => o.addr.check && o.addr.check.st === 'far' ? `<div class="err" style="margin-top:8px"><b>Address and map pin may not match.</b> Call the customer before you start.</div>` : '';
window.PFPlace = {local, places, guess, open, saved, line:lineOf, find, check, isFar, note:noteFor, riderNote, changed:null, choose:done => open(raw(), p => { PF.local.set('pf.place', p); done(p); })};

/* ---------- live delivery map ---------- */
const fresh = t => t && Date.now() - t.t < 4*60e3;
/* minutes until he is at this door, from the road time his phone worked out. null when it is not known or old */
const eta = o => { const t = o.track; return !fresh(t) || t.m == null || (o.trip && o.trip.reached) ? null : Math.max(1, Math.round(t.m - (Date.now() - t.t)/60e3)); };
const roadKm = o => o.track.k != null ? o.track.k : km(o.track, o.addr.gps)*1.35;
function status(o) { const t = o.track, h = o.addr.gps; if (o.trip && o.trip.reached) return '<b>Your delivery partner has reached</b><br><span style="color:#5b665f">Please keep your phone with you.</span>'; if (!t) return 'The live location shows here when the delivery partner shares it.';
  const secs = Math.round((Date.now() - t.t)/1000), when = secs < 60 ? 'just now' : Math.round(secs/60) < 60 ? Math.round(secs/60) + ' min ago' : 'at ' + PF.clock(t.t);
  if (!h) return 'Updated ' + when; const d = roadKm(o), e = eta(o), q = t.q ? t.q + (t.q > 1 ? ' deliveries' : ' delivery') + ' before yours' : '';
  return (d < .2 && !t.q ? '<b>Almost there</b>' : e != null ? '<b>Arriving around ' + PF.clock(Date.now() + e*60e3) + '</b> · ' + d.toFixed(1) + ' km away' + (q ? '<br>' + q : '') : '<b>' + d.toFixed(1) + ' km away</b>' + (q ? ' · ' + q : fresh(t) ? ' · about ' + Math.max(2, Math.ceil(d/20*60) + 1) + ' min' : '')) + '<br><span style="color:#5b665f">' + (fresh(t) ? 'Updated ' : 'Last seen ') + when + '</span>'; }
/* road lines travel as Google's short polyline text */
function dec(s) { const l = []; let i = 0, a = 0, b = 0; const n = () => { let r = 0, k = 0, c; do { c = s.charCodeAt(i++) - 63; r |= (c & 31) << k; k += 5; } while (c >= 32); return r & 1 ? ~(r >> 1) : r >> 1; }; while (i < s.length) { a += n(); b += n(); l.push({lat:a/1e5, lng:b/1e5}); } return l; }
function enc(l) { let s = '', a = 0, b = 0; const n = v => { v = v < 0 ? ~(v << 1) : v << 1; while (v >= 32) { s += String.fromCharCode((32 | (v & 31)) + 63); v >>= 5; } s += String.fromCharCode(v + 63); }; l.forEach(p => { const x = Math.round(p.lat*1e5), y = Math.round(p.lng*1e5); n(x - a); n(y - b); a = x; b = y; }); return s; }
const near = (l, p) => { let k = 0, d = 1e9; l.forEach((x, i) => { const y = km(x, p); if (y < d - 1e-9) { d = y; k = i; } }); return {i:k, d}; };
/* the part of the road still ahead of him */
const ahead = (l, p) => { const n = near(l, p); return n.d > .4 ? null : [p].concat(l.slice(n.i + 1)); };
const len = l => l.reduce((s, x, i) => i ? s + km(l[i-1], x) : 0, 0);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
/* the bike glides to its new place; a long jump is made at once */
function glide(m, to) { const a = m.getLatLng(), d = km(a, to); cancelAnimationFrame(m._g); if (calm || d > 1.5 || d < .003 || document.hidden) return m.setLatLng([to.lat, to.lng]); const t0 = performance.now(), f = t => { const k = Math.min(1, (t - t0)/1400), e = k*(2 - k); m.setLatLng([a.lat + (to.lat - a.lat)*e, a.lng + (to.lng - a.lng)*e]); if (k < 1) m._g = requestAnimationFrame(f); }; m._g = requestAnimationFrame(f); }
const nodes = {};
/* html for a map box; the real map is kept aside and put back after every repaint, so it never flickers or resets */
const box = (key, tall) => `<div class="pfm ${tall ? 'tall' : ''}" data-pfm="${esc(key)}"></div>`;
const icon = (c, title) => L.divIcon({className:'', html:`<div class="pfi ${c}" style="width:36px;height:36px" title="${esc(title || '')}">${SVG[c[0]]}</div>`, iconSize:[36,36], iconAnchor:[18,18]});
function data(key) { const s = PF.get(), idx = PF.idx, pts = [];
  const dt = new Date(Date.now() + 19800e3).toISOString().slice(0, 10), l = key === 'all' ? s.orders.filter(o => idx(o.status) <= 8 && (idx(o.status) >= 6 || (idx(o.status) >= 2 && o.slot && o.slot.date === dt))) /* on the road, or going out today */ : s.orders.filter(o => o.id === key);
  l.forEach(o => { if (o.addr.gps) pts.push({id:'h' + o.id, c:'h', p:o.addr.gps, t:o.id + ' · ' + o.addr.name}); });
  const seen = {}; l.forEach(o => { if (!o.track || idx(o.status) < 6 || idx(o.status) > 8) return; const r = key === 'all' ? 'r' + (o.riderId || o.id) : 'r' + o.id; if (seen[r] && seen[r].at >= o.track.t) return; seen[r] = {id:r, c:fresh(o.track) ? 'r' : 'r old', p:o.track, at:o.track.t, t:(o.rider && o.rider.name) || (o.driver && o.driver.name) || 'Delivery partner'}; });
  if (key !== 'all' && PFMap.self && PF.idx((l[0] || {}).status) <= 8) seen.self = {id:'self', c:'r', p:PFMap.self, t:'You'};
  if (key !== 'all' && seen.self) delete seen['r' + key];
  return {pts:pts.concat(Object.values(seen)), o:key === 'all' ? null : l[0]}; }
function draw(n) { const d = data(n.key), ids = {}; let sig = '';
  d.pts.forEach(x => { ids[x.id] = 1; sig += x.id + x.p.lat.toFixed(4) + x.p.lng.toFixed(4); const m = n.mk[x.id]; if (m) { if (x.c[0] === 'r') glide(m, x.p); else m.setLatLng([x.p.lat, x.p.lng]); if (m._c !== x.c) { m.setIcon(icon(x.c, x.t)); m._c = x.c; } } else { const k = n.mk[x.id] = L.marker([x.p.lat, x.p.lng], {icon:icon(x.c, x.t), zIndexOffset:x.c[0] === 'r' ? 500 : 0}).addTo(n.map).bindPopup(esc(x.t)); k._c = x.c; } });
  Object.keys(n.mk).forEach(k => { if (!ids[k]) { n.mk[k].remove(); delete n.mk[k]; } });
  /* one order: the road still ahead of him, or a dashed straight line when the road is not known */
  const h = d.o && d.pts.find(x => x.c === 'h'), r = d.o && d.pts.find(x => x.c[0] === 'r');
  if (h && r) { const rd = d.o.track && d.o.track.r ? ahead(dec(d.o.track.r), r.p) : null, ll = (rd || [r.p]).concat([h.p]).map(p => [p.lat, p.lng]); if (!n.ln) n.ln = L.polyline(ll, {color:'#1D5593', interactive:false}).addTo(n.map); n.ln.setLatLngs(ll); n.ln.setStyle(rd ? {weight:6, opacity:.85, dashArray:null} : {weight:4, opacity:.7, dashArray:'2 9'}); } else if (n.ln) { n.ln.remove(); n.ln = null; }
  /* the view moves only when something leaves it, or everything has come close together, so the map stays calm */
  const set = Object.keys(ids).join(), vb = n.map.getBounds(), all = d.pts.map(x => [x.p.lat, x.p.lng]), pb = all.length ? L.latLngBounds(all) : null, small = pb && all.length > 1 && n.map.getZoom() < 16 && (vb.getNorth() - vb.getSouth()) > 3.2*(pb.getNorth() - pb.getSouth()) && (vb.getEast() - vb.getWest()) > 3.2*(pb.getEast() - pb.getWest());
  if (sig !== n.sig && !n.held && (set !== n.set || small || !pb || !vb.pad(-.06).contains(pb))) { n.set = set; n.sig = sig; if (d.pts.length > 1) n.map.fitBounds(d.pts.map(x => [x.p.lat, x.p.lng]), {padding:[46,46], maxZoom:16, animate:false}); else if (d.pts.length) n.map.setView([d.pts[0].p.lat, d.pts[0].p.lng], 16, {animate:false}); else if (d.o && GEO[d.o.addr.area]) n.map.setView(GEO[d.o.addr.area], 14, {animate:false}); }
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
/* the road through all his stops, worked out once on his phone and shared, so customers' phones never ask for it.
   At most about once a minute, only after 300 m. FOSSGIS runs the free server; without an answer the straight-line estimate is used */
let rt = null, rb = false, rl = 0, rw = 0; const TRAFFIC = 1.4, HAND = 4;
async function reroute(list, key, c) { const nw = !rt || rt.key !== key;
  if (nw && !rw && (rb || Date.now() - rl < 5e3)) rw = setTimeout(() => { rw = 0; const l = share.ids ? share.ids().slice(0, 8) : [], s = PFMap.self; if (l.length && s) reroute(l, l.join(), s); }, 5200);
  if (rb || Date.now() - rl < (nw ? 5e3 : 60e3) || (!nw && km(rt.c, c) < .3)) return; rb = true; rl = Date.now();
  try { const st = list.map(id => ({id, o:PF.find(id)})).filter(x => x.o && x.o.addr.gps); if (!st.length) return; const ab = new AbortController(), tm = setTimeout(() => ab.abort(), 8000), f = p => p.lng.toFixed(5) + ',' + p.lat.toFixed(5);
    const r = await (await fetch('https://routing.openstreetmap.de/routed-car/route/v1/driving/' + [c].concat(st.map(x => x.o.addr.gps)).map(f).join(';') + '?overview=full&geometries=polyline&steps=false', {signal:ab.signal})).json(); clearTimeout(tm); if (r.code !== 'Ok') return;
    const x = r.routes[0], g = dec(x.geometry), n = near(g, st[0].o.addr.gps), by = {}; let k = 0, m = 0; x.legs.forEach((l, i) => { k += l.distance/1000; m += l.duration/60*TRAFFIC; by[st[i].id] = {k, m:m + i*HAND}; });
    /* only the road to the next door is shared: a customer never sees the way to someone else's home */
    rt = {key, c, t:Date.now(), by, first:st[0].id, g:g.slice(0, n.i + 1), k0:by[st[0].id].k}; if (share.last) share.last.t = 0; const s = PFMap.self; if (s && share.ids().join() === key) { share.last = Object.assign({key}, s, {all:s.t}); list.forEach((id, i) => PF.act.riderAt(id, s, i, road(id))); } if (share.changed) share.changed(); }
  catch (e) {} finally { rb = false; } }
/* road distance and minutes to an order's door from where he is now */
function road(id) { const s = PFMap.self, b = rt && rt.by[id]; if (!b || !s || Date.now() - rt.t > 15*60e3 || !share.ids || share.ids().slice(0, 8).join() !== rt.key) return null; const a = ahead(rt.g, s), left = a ? Math.min(rt.k0, len(a)) : rt.k0, done = rt.k0 - left, first = rt.by[rt.first], run = first.k ? first.m*done/first.k : 0;
  const x = {k:+Math.max(0, b.k - done).toFixed(2), m:Math.max(1, Math.round(b.m - run))}; if (id === rt.first && a) x.r = enc(a); return x; }
function got(lat, lng) { const c = {lat:+lat.toFixed(5), lng:+lng.toFixed(5), t:Date.now()}, was = share.on; PFMap.self = c; share.on = true; share.err = '';
  /* the next stop hears from him about every 15 s while he moves, the later stops every 60 s, which keeps the database use low */
  const l = share.last, list = share.ids().slice(0, 8), key = list.join(), all = !l || l.key !== key || c.t - l.all > 60e3;
  if (list.length && (all || (c.t - l.t > 14e3 && km(l, c) > .03))) { share.last = Object.assign({key}, c, {all:all ? c.t : l.all}); (all ? list : list.slice(0, 1)).forEach((id, i) => PF.act.riderAt(id, c, i, road(id))); }
  if (list.length) reroute(list, key, c); if (!was && share.changed) share.changed(); }
/* the Android delivery app finds the position itself, so tracking goes on while Google Maps is open or the screen is off */
const app = window.PFAndroid && window.PFAndroid.share ? window.PFAndroid : null;
window.PFNative = {at:(lat, lng) => { if (share.ids && share.ids().length) got(lat, lng); }, err:m => { share.on = false; share.err = m; if (share.changed) share.changed(); }};
function shareWith(getIds) {
  const ids = getIds(); share.ids = getIds;
  /* the stops changed while he stands still: tell the customers now, not at the next GPS reading */
  const me = PFMap.self; if (ids.length && share.on && me && Date.now() - me.t < 120e3 && (!share.last || share.last.key !== ids.slice(0, 8).join())) setTimeout(() => got(me.lat, me.lng), 0);
  if (app) { app.share(ids.length > 0); if (!ids.length) { share.on = false; share.last = null; } return; }
  if (!ids.length) { if (share.id != null) navigator.geolocation.clearWatch(share.id); share.id = null; share.last = null; share.on = false; if (share.lock && share.lock.release) share.lock.release().catch(() => {}); share.lock = null; return; }
  if (!share.lock && navigator.wakeLock && document.visibilityState === 'visible') { share.lock = 1; navigator.wakeLock.request('screen').then(k => { if (share.id == null) return k.release(); share.lock = k; k.addEventListener('release', () => { share.lock = null; }); }).catch(() => { share.lock = null; }); }
  if (share.id != null || !navigator.geolocation) { if (!navigator.geolocation) share.err = 'This phone cannot share its location.'; return; }
  share.id = navigator.geolocation.watchPosition(p => got(p.coords.latitude, p.coords.longitude),
    e => { share.on = false; share.err = e.code === 1 ? 'Location is blocked. Allow location for this app in your phone settings, so the customer can track you.' : 'GPS is off or weak. Switch on location.'; if (e.code === 1) { navigator.geolocation.clearWatch(share.id); share.id = null; } if (share.changed) share.changed(); }, {enableHighAccuracy:true, maximumAge:10000, timeout:30000});
}
window.PFMap = {box, track, status, fresh, eta, roadKm, road, dec, enc, share, shareWith, self:null, km};
})();
