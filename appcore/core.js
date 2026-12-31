/* Pakka Fresh shared engine: one order book used by the customer app, admin portal and delivery app.
   Demo storage is this browser (localStorage). To go live, replace load/save/cast with your server API. */
(() => {
'use strict';
const KEY = 'pakkafresh.apps.v2';
const now = () => Date.now();

/* ---------- map: outlet, areas, roads (schematic west Hyderabad) ---------- */
const NODES = {
  outlet:{name:'Pakka Fresh outlet',x:.88,y:.33},
  yousufguda:{name:'Yousufguda',x:.77,y:.48},
  jubilee:{name:'Jubilee Hills',x:.65,y:.60},
  banjara:{name:'Banjara Hills',x:.82,y:.68},
  motinagar:{name:'Moti Nagar',x:.70,y:.36},
  sanathnagar:{name:'Sanath Nagar',x:.77,y:.20},
  madhuranagar:{name:'Madhura Nagar',x:.90,y:.50},
  madhapur:{name:'Madhapur',x:.50,y:.50},
  hitech:{name:'HITEC City',x:.38,y:.55},
  kphb:{name:'KPHB',x:.46,y:.26},
  pragathi:{name:'Pragathi Nagar',x:.44,y:.09},
  nizampet:{name:'Nizampet',x:.23,y:.13},
  miyapur:{name:'Miyapur',x:.14,y:.29},
  kondapur:{name:'Kondapur',x:.28,y:.45},
  gachibowli:{name:'Gachibowli',x:.22,y:.64},
  findist:{name:'Financial District',x:.10,y:.78},
  nanakramguda:{name:'Nanakramguda',x:.28,y:.84},
  manikonda:{name:'Manikonda',x:.49,y:.87}
};
const ROADS = [['yousufguda','madhuranagar'],['yousufguda','motinagar'],['motinagar','kphb'],['sanathnagar','motinagar'],['outlet','sanathnagar'],['jubilee','banjara'],['yousufguda','banjara'],['madhapur','hitech'],['hitech','kondapur'],['hitech','gachibowli'],['outlet','yousufguda'],['yousufguda','jubilee'],['jubilee','madhapur'],['yousufguda','kphb'],['madhapur','kphb'],['kphb','pragathi'],['pragathi','nizampet'],['nizampet','miyapur'],['miyapur','kphb'],['miyapur','kondapur'],['kondapur','madhapur'],['kondapur','gachibowli'],['madhapur','gachibowli'],['gachibowli','findist'],['gachibowli','nanakramguda'],['findist','nanakramguda'],['nanakramguda','manikonda'],['manikonda','jubilee']];
const AREA_IDS = Object.keys(NODES).filter(k => k !== 'outlet');
/* approximate centre of each area, used to turn a phone's GPS fix into an area and a map pin */
const GEO = {sanathnagar:[17.4543,78.4418],banjara:[17.4177,78.4399],motinagar:[17.4508,78.4222],madhuranagar:[17.4387,78.4391],madhapur:[17.4483,78.3915],hitech:[17.4474,78.3762],gachibowli:[17.4401,78.3489],kondapur:[17.4622,78.3568],manikonda:[17.4023,78.3870],nanakramguda:[17.4159,78.3426],pragathi:[17.5180,78.3960],nizampet:[17.5190,78.3830],kphb:[17.4933,78.3990],miyapur:[17.4968,78.3614],jubilee:[17.4325,78.4070],findist:[17.4120,78.3380],yousufguda:[17.4370,78.4290]};
/* neighbours we do not serve: a pin closest to one of these is refused, not counted as the nearest live area */
const OUTSIDE = [[17.4250,78.4500],[17.4375,78.4483],[17.4118,78.4622],[17.4030,78.4508],[17.3943,78.4343]]; /* Punjagutta, Ameerpet, Khairatabad, Masab Tank, Mehdipatnam */
/* an area at the edge of the zone reaches only this many km, so it does not open the places beyond it (Fateh Nagar, Balanagar, Bowenpally) */
const REACH = {sanathnagar:1};
function fromGps(lat, lng) {
  let best = null, bd = 1e9, bx = 0, by = 0;
  Object.keys(GEO).forEach(id => { const ky = (lat-GEO[id][0])*111, kx = (lng-GEO[id][1])*106, d = Math.hypot(kx, ky); if (d < bd && d <= (REACH[id] || 4)) { bd = d; best = id; bx = kx; by = ky; } });
  if (bd > 4 || OUTSIDE.some(o => Math.hypot((lng-o[1])*106, (lat-o[0])*111) < bd)) return null;
  const c = v => Math.max(-.05, Math.min(.05, v*.014));
  return {area:best, km:bd, pin:{x:NODES[best].x + c(bx), y:NODES[best].y - c(by)}};
}
/* live areas (Dec 2026): Pragathi Nagar and Nizampet moved to coming soon; Jubilee Hills and HITEC City added.
   areas._v marks the plan: an older saved list is replaced by this one once; admin toggles after that are kept. */
const LIVE0 = ['banjara','motinagar','sanathnagar','madhuranagar','madhapur','hitech','jubilee','gachibowli','kondapur','manikonda','nanakramguda'];

/* ---------- catalogue: ONE list for the website, the app and the dashboard. Rates and stock are set in the dashboard. ---------- */
const CATS = [['chicken','Chicken','కోడి మాంసం'],['natu','Natu Kodi','నాటు కోడి'],['mutton','Mutton','మటన్'],['fish','Fish','చేపలు'],['prawns','Prawns','రొయ్యలు'],['eggs','Eggs','గుడ్లు'],['pickles','Pickles','పచ్చళ్లు']];
/* id, category, name, default rate (per kg, or per egg), note, sold by ('kg', 'egg' or 'bird'), bone ('bone','boneless',''), Telugu name, photo? */
const CATALOG = [
  ['chicken-curry-cut','chicken','Chicken Curry Cut, with Skin',270,'Bone-in pieces with skin. The everyday cut for curry and biryani.','kg','bone','చికెన్ కర్రీ కట్, చర్మంతో',1],
  ['chicken-curry-skinless','chicken','Chicken Curry Cut, Skinless',318,'Bone-in pieces with the skin removed. Lighter, cleaner gravy.','kg','bone','చికెన్ కర్రీ కట్, స్కిన్‌లెస్',1],
  ['chicken-biryani-cut','chicken','Chicken Biryani Cut, Skinless',370,'Large bone-in pieces with the skin removed, sized for dum biryani.','kg','bone','చికెన్ బిర్యానీ కట్',1],
  ['chicken-boneless','chicken','Chicken Boneless',430,'Breast and thigh cubes for fry, tikka, chilli chicken and kebabs.','kg','boneless','బోన్‌లెస్ చికెన్',1],
  ['chicken-drumsticks','chicken','Chicken Drumsticks',296,'Whole leg pieces for tandoori, leg fry and roast.','kg','bone','చికెన్ లెగ్ పీసెస్',1],
  ['chicken-wings','chicken','Chicken Wings',380,'Whole wings for lollipops, wings fry and starters.','kg','bone','చికెన్ వింగ్స్',1],
  ['chicken-lollipop','chicken','Chicken Lollipop',450,'Wing pieces shaped into lollipops, raw and ready for your masala.','kg','bone','చికెన్ లాలీపాప్',1],
  ['chicken-keema','chicken','Chicken Keema',390,'Freshly minced. For kheema curry, cutlets and samosa.','kg','boneless','చికెన్ ఖీమా',1],
  ['natu-curry-cut','natu','Natu Kodi Curry Cut, Whole Bird',690,'One full bird cut into curry pieces, skin on, singed and cleaned. Average bird: 1.5 kg live, about 950 g after cleaning.','bird','bone','నాటు కోడి కూర ముక్కలు',1],
  ['mutton-curry-cut','mutton','Mutton Curry Cut',1150,'Bone-in pieces from leg and shoulder. The classic Sunday curry cut.','kg','bone','మటన్ కూర ముక్కలు',1],
  ['mutton-boneless','mutton','Mutton Boneless',1350,'Lean cubes for pepper fry, sukka and kebabs.','kg','boneless','బోన్‌లెస్ మటన్',1],
  ['mutton-keema','mutton','Mutton Keema',1300,'Freshly minced for kheema, haleem and shami kebab.','kg','boneless','మటన్ ఖీమా',1],
  ['mutton-liver','mutton','Mutton Liver',800,'Cleaned and sliced, ready for fry.','kg','boneless','మటన్ లివర్ (కలేజీ)',1],
  ['mutton-head','mutton','Mutton Head (Talakaya)',450,'Singed, cleaned and cut into pieces for talakaya kura. Minimum 500 g.','kg','bone','తలకాయ',1],
  ['mutton-boti','mutton','Mutton Boti',330,'Cleaned thoroughly and cut, ready for boti curry and fry.','kg','boneless','బోటి',1],
  ['mutton-brain','mutton','Mutton Brain (Bheja)',150,'Whole goat brain, cleaned, for bheja fry and masala. Sold by the piece.','piece','boneless','మటన్ బ్రెయిన్ (మెదడు)',1],
  ['mutton-kidney','mutton','Mutton Kidney',1200,'Cleaned and trimmed, ready for fry and masala. Minimum 250 g.','kg','boneless','మటన్ కిడ్నీ',1],
  ['mutton-paya','mutton','Mutton Paya (Trotters)',125,'Singed and cleaned trotters for paya soup. Sold by the piece; a full set is 4.','piece','bone','మేక కాళ్లు (పాయా)',1],
  ['mutton-soup-bones','mutton','Mutton Bones for Soup',450,'Marrow and joint bones, cut to size for bone soup.','kg','bone','సూప్ కోసం మటన్ బొక్కలు',1],
  ['fish-rohu','fish','Rohu',240,'Cleaned and cut into curry pieces or fry slices.','kg','','రోహు చేప',1],
  ['fish-katla','fish','Katla',260,'Curry pieces. Head on request.','kg','','బొచ్చె చేప',1],
  ['fish-murrel','fish','Murrel (Korameenu)',650,'Cleaned and cut for pulusu.','kg','','కొర్రమీను',1],
  ['fish-pomfret','fish','Pomfret',900,'Whole, scaled and cleaned for fry.','kg','','చందువా చేప',1],
  ['fish-seer','fish','Seer Fish (Vanjaram)',1100,'Steaks for tawa fry.','kg','','వంజరం చేప',1],
  ['prawns-medium','prawns','Medium Prawns',520,'Cleaned and deveined for curry and fry.','kg','','మీడియం రొయ్యలు',1],
  ['prawns-tiger','prawns','Tiger Prawns, Large',850,'Shell on or off, for grill and roast.','kg','','టైగర్ రొయ్యలు, పెద్దవి',1],
  ['prawns-small','prawns','Small Prawns',420,'Cleaned, for fry, pulusu and pickle.','kg','','చిన్న రొయ్యలు',1],
  ['eggs-farm','eggs','Farm Eggs, White',7.25,'Fresh white farm eggs, checked and packed in a tray.','egg','','ఫారం కోడి గుడ్లు',1],
  ['eggs-natu','eggs','Natu Kodi Eggs',18,'Country chicken eggs, checked and packed.','egg','','నాటు కోడి గుడ్లు',1],
  /* pickles: rate per kg, shown per 250 g. On sale since 23 Dec 2026; switch an item off under stock in the dashboard */
  ['pickle-chicken-bone','pickles','Chicken Pickle, with Bone',1260,'Bone-in chicken pieces in Andhra pickle masala.','kg','','బోన్ చికెన్ పచ్చడి','pickle-chicken'],
  ['pickle-chicken-boneless','pickles','Chicken Pickle, Boneless',1480,'Boneless chicken in Andhra pickle masala.','kg','','బోన్‌లెస్ చికెన్ పచ్చడి','pickle-chicken'],
  ['pickle-chicken-gongura','pickles','Gongura Chicken Pickle',1720,'Boneless chicken with tangy gongura.','kg','','గోంగూర చికెన్ పచ్చడి',1],
  ['pickle-mutton-boneless','pickles','Mutton Pickle, Boneless',2320,'Boneless mutton in Andhra pickle masala.','kg','','బోన్‌లెస్ మటన్ పచ్చడి','pickle-mutton'],
  ['pickle-mutton-gongura','pickles','Gongura Mutton Pickle',2720,'Boneless mutton with tangy gongura.','kg','','గోంగూర మటన్ పచ్చడి',1],
  ['pickle-prawns-regular','pickles','Prawns Pickle',1920,'Prawns in Andhra pickle masala.','kg','','రొయ్యల పచ్చడి','pickle-prawns'],
  ['pickle-prawns-gongura','pickles','Gongura Prawns Pickle',2060,'Prawns with tangy gongura.','kg','','గోంగూర రొయ్యల పచ్చడి',1]
].map(a => ({id:a[0], cat:a[1], name:a[2], price:a[3], note:a[4], sell:a[5], bone:a[6], te:a[7], img:a[8] ? '/assets/img/g-p-' + (a[8] === 1 ? a[0] : a[8]) + '.webp?v=2' : '', soon:false, unit:a[5] === 'egg' ? 'per egg' : a[5] === 'bird' ? 'per bird' : a[5] === 'piece' ? 'per piece' : 'per kg'}));
const ITEM = {}; CATALOG.forEach(i => ITEM[i.id] = i);
/* how each item is sold: weight in grams (kg items) or a count (eggs) */
const wt = g => g < 1000 ? g + ' g' : (g/1000) + ' kg';
const birds = q => (q/1000) + (q === 1000 ? ' bird' : ' birds');
const pieces = q => (q/1000) + (q === 1000 ? ' piece' : ' pieces');
const UNITS = {
  kg:{step:250, min:250, max:5000, def:500, opts:[250,500,1000], fmt:wt, per:'/kg', amt:(r,q) => r*q/1000},
  /* sold by the bird, average weight. Quantity is kept as 1000 per bird, so the payment server (rate x quantity / 1000) needs no change */
  bird:{step:1000, min:1000, max:5000, def:1000, opts:[1000,2000,3000], fmt:q => birds(q), per:'/bird', amt:(r,q) => r*q/1000},
  /* brain and paya, sold by the piece: 1000 per piece, for the same reason */
  piece:{step:1000, min:1000, max:20000, def:1000, opts:[1000,2000,4000], fmt:q => pieces(q), per:'/piece', amt:(r,q) => r*q/1000},
  egg:{step:6, min:6, max:60, def:6, opts:[6,12,30], fmt:q => q + ' eggs', per:'/egg', amt:(r,q) => r*q}
};
UNITS.pickle = Object.assign({}, UNITS.kg, {def:250});   /* one tap on Add is one 250 g jar */
UNITS.head = Object.assign({}, UNITS.kg, {step:500, min:500, opts:[500,1000]});   /* talakaya: half kg or 1 kg, then half kg steps */
UNITS.paya = Object.assign({}, UNITS.piece, {def:4000});   /* one tap on Add is a full set of 4 */
const U = id => id === 'mutton-paya' ? UNITS.paya : id === 'mutton-head' ? UNITS.head : (ITEM[id] || {}).cat === 'pickles' ? UNITS.pickle : UNITS[(ITEM[id] || {}).sell] || UNITS.kg;
const lineAmt = x => x.amt != null ? x.amt : (x.qty || 0) * (x.price || 0);
const lineQty = x => x.wt || ((x.qty || 0) + ' × ' + (x.unit || ''));
/* New Year offer: 12 white eggs free with every order delivered on 1 Jan 2027, in any slot, that has items of ₹1,000 or more (delivery not counted).
   It is worked out from the order itself, so nothing is stored, no rate changes, and an order moved to or from that day gains or loses it. It ends by itself */
const GIFT = {date:'2027-01-01', day:'1 January', min:1000, id:'eggs-farm', qty:12};
const giftOf = o => !!(o && o.kind !== 'enquiry' && o.src !== 'walkin' && o.slot && o.slot.date === GIFT.date && o.bill && o.bill.items >= GIFT.min);
/* what goes in the box: the items, and the free eggs if the order earned them */
const allItems = o => giftOf(o) ? o.items.concat({id:GIFT.id, name:'White eggs, FREE (New Year offer)', sell:'egg', qty:GIFT.qty, wt:GIFT.qty + ' eggs', amt:0, free:true}) : o.items;
const giftDay = () => { const y = DAYS.find(d => dayIso(d) === GIFT.date); return y != null && SLOTS.some((x, i) => slotOpen(y, i)) ? y : -1; };
/* the note at the top once something is in the cart. sum = items without delivery, date = the chosen delivery date, '' while it is not chosen yet */
const giftNote = (sum, date) => { const y = giftDay(); if (y < 0 || !(sum > 0)) return null; const left = GIFT.min - sum;
  if (left > 0) return {t:'Hurry up! ' + GIFT.qty + ' white eggs FREE', s:'For delivery on ' + GIFT.day + ' only, with ' + money(GIFT.min) + '+ of items. Add ' + money(left) + ' more.', pc:Math.round(sum / GIFT.min * 100)};
  if (date === GIFT.date) return {t:GIFT.qty + ' white eggs added FREE', s:'They come with your ' + GIFT.day + ' order.', pc:100, ok:true};
  return {t:'Hurry up! Your ' + GIFT.qty + ' white eggs are FREE', s:'Choose ' + GIFT.day + ' as your delivery date to get them.', pc:100, pick:y}; };
const rateTxt = (id, r) => ITEM[id] && ITEM[id].sell === 'egg' ? '₹' + (+r).toFixed(2).replace(/\.00$/,'') + '/egg' : ITEM[id] && ITEM[id].cat === 'pickles' ? money(Math.round(r/4)) + '/250 g' : money(r) + (ITEM[id] && ITEM[id].sell === 'bird' ? '/bird' : ITEM[id] && ITEM[id].sell === 'piece' ? '/piece' : '/kg');

const SLOTS = ['6:00 – 9:00 AM','9:00 AM – 12:00 PM','3:00 – 7:30 PM'];
/* one rule for every slot: customers are told to order 2 hours before it starts, and get 30 minutes of grace, so it really closes 1 hour 30 minutes before it starts.
   START = when each slot starts, in minutes after midnight. by = the order time customers see, cut = when it closes, last = the same as a time */
const LEAD = 120, GRACE = 30, START = [360, 540, 900], clk = m => (Math.floor(m/60) % 12 || 12) + ':' + String(m % 60).padStart(2,'0') + (m < 720 ? ' AM' : ' PM');
const win = (label, start) => ({label, by:clk(start - LEAD), cut:start - LEAD + GRACE, last:clk(start - LEAD + GRACE)});
const CUTOFF = START.map(x => x - LEAD + GRACE), CUTOFF_LABEL = START.map(x => clk(x - LEAD));
/* one-day changes to a slot, by date and slot number. They end by themselves when the date is over. 31 Dec 2026: the last slot takes orders until 6 PM and delivers by 9 PM (no grace). 1 Jan 2027: 7 to 10 AM, 10 AM to 1 PM, 3 to 8 PM, with the same 2 hour rule, but the 10 AM slot closes at 8:00 AM sharp (no grace) */
const DAY_SLOT = {'2026-12-31':{2:{label:'3:00 – 9:00 PM', cut:1080, by:'6:00 PM', last:'6:00 PM'}}, '2027-01-01':{0:win('7:00 – 10:00 AM', 420), 1:{label:'10:00 AM – 1:00 PM', cut:480, by:'8:00 AM', last:'8:00 AM'}, 2:win('3:00 – 8:00 PM', 900)}};
const slotOf = (iso, i) => (DAY_SLOT[iso] || {})[i] || win(SLOTS[i], START[i]);
/* today, once the order time has passed and only the grace is left, customers see the closing time instead */
const inGrace = (d, i) => { const x = slotOf(dayIso(d), i), n = new Date(), m = n.getHours()*60 + n.getMinutes(); return d === 0 && x.last !== x.by && m >= x.cut - GRACE && m < x.cut; };
/* the order time of a booked slot, in ms. An order booked before a one-day change keeps the usual time */
const cutAt = sl => { const x = slotOf(sl.date, sl.i); return Date.parse(sl.date + 'T00:00:00+05:30') + (x.label === sl.label ? x.cut : CUTOFF[sl.i])*60e3; };
/* pre-orders open at 6:03 PM on 23 Dec 2026 (same time in index.html). Deliveries start on 25 Dec. ?preview=1 opens ordering early, for a test order */
const PREVIEW = /[?&]preview=1/.test((window.location || {}).search || ''), OPENS = PREVIEW ? 0 : Date.parse('2026-12-23T18:03:00+05:30'), LAUNCH = Date.parse('2026-12-25T00:00:00+05:30');
/* the days a customer can pick, counted from today: 0 = today, 1 = tomorrow, up to BOOK_DAYS days ahead */
const BOOK_DAYS = 10, DAYS = Array.from({length:BOOK_DAYS + 1}, (x, i) => i);
const dayTime = d => d && now() < LAUNCH ? LAUNCH + 12*36e5 : now() + d*864e5;
const dayName = d => { const t = new Date(dayTime(d)), n = new Date(), k = Math.round((new Date(t.getFullYear(), t.getMonth(), t.getDate()) - new Date(n.getFullYear(), n.getMonth(), n.getDate()))/864e5); return k === 0 ? 'Today' : k === 1 ? 'Tomorrow' : t.toLocaleDateString('en-IN', {weekday:'long'}); };
/* the date of day d as 2027-01-02, and how a date is written: 'Today, Sun, 27 Dec', 'Tomorrow, …', later days without a word in front */
const isoOf = t => { t = new Date(t); return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2,'0') + '-' + String(t.getDate()).padStart(2,'0'); };
const dayIso = d => isoOf(dayTime(d));
const dateLabel = iso => (iso === isoOf(now()) ? 'Today, ' : iso === isoOf(now() + 864e5) ? 'Tomorrow, ' : '') + new Date(iso + 'T12:00:00').toLocaleDateString('en-IN', {weekday:'short', day:'numeric', month:'short'});
/* booking calendar, Sunday first. cell(d, inner, label) returns the button for day d */
const calendar = cell => { const lead = new Date(dayTime(0)).getDay();
  return '<div class="cal">' + ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(x => '<b aria-hidden="true">' + x + '</b>').join('') + '<i></i>'.repeat(lead) + DAYS.map(d => { const t = new Date(dayTime(d));
    return cell(d, t.getDate() + '<small>' + (d === 0 ? 'Today' : t.toLocaleDateString('en-IN', {month:'short'})) + '</small>', t.toLocaleDateString('en-IN', {weekday:'long', day:'numeric', month:'long'})); }).join('') + '</div>'; };
const orderBy = (d, i) => inGrace(d, i) ? 'Closing soon, order by ' + slotOf(dayIso(d), i).last : 'Order by ' + slotOf(dayIso(d), i).by + ({Today:' today', Tomorrow:' tomorrow'}[dayName(d)] || ', ' + new Date(dayTime(d)).toLocaleDateString('en-IN', {day:'numeric', month:'short'}));
const slotOpen = (day, i) => { if (day > 0) return true; if (now() < LAUNCH) return false; const n = new Date(); return n.getHours()*60 + n.getMinutes() < slotOf(dayIso(0), i).cut; };
/* seafood (fish and prawns) is delivered on Sundays only: it can be ordered once a Sunday is among the days on offer, until that Sunday's last order time */
const SUNDAY_CATS = ['fish','prawns'], sunOnly = id => !!ITEM[id] && SUNDAY_CATS.includes(ITEM[id].cat);
const isSun = d => new Date(dayTime(d)).getDay() === 0;
const sunOpen = () => DAYS.some(d => isSun(d) && SLOTS.some((x, i) => slotOpen(d, i)));
const soon = (s, id) => ITEM[id].soon && !(s.items[id] && s.items[id].stock);
/* rates taken off the shop for these categories: the items stay listed but show no rate and cannot be ordered. Empty the list to bring them back */
const NO_RATE_CATS = ['fish','prawns'], noRate = id => !!ITEM[id] && NO_RATE_CATS.includes(ITEM[id].cat);
/* items with a daily limit, counted by delivery date (1000 = one piece): so many on a Sunday, so many on any other day. Changed in the dashboard under Rates and stock.
   mem.sold comes from the data server, which also refuses an order that goes over the limit. Same starting numbers in data-server/worker.js */
const LIMITS0 = {'mutton-brain':{sun:10000, day:5000}};
const limitOf = id => ((mem.settings || {}).limits || LIMITS0)[id] || null;
const soldOn = (id, date) => ((mem.sold || {})[id] || {})[date] || 0;
const leftOn = (id, date) => { const l = limitOf(id); return l ? Math.max(0, (+(new Date(date + 'T12:00:00').getDay() === 0 ? l.sun : l.day) || 0) - soldOn(id, date)) : Infinity; };
const openDays = () => DAYS.filter(d => SLOTS.some((x, i) => slotOpen(d, i)));
/* the most a customer can put in the cart: what the best open day still has */
const maxQty = id => { const m = U(id).max; return limitOf(id) ? Math.min(m, Math.max(0, ...openDays().map(d => leftOn(id, dayIso(d))))) : m; };
const lowQty = (id, q) => leftOn(id, q) < U(id).min;
const shortDay = x => new Date(x + 'T12:00:00').toLocaleDateString('en-IN', {weekday:'short', day:'numeric', month:'short'});
/* what the menu says beside a limited item. today counts even after its last slot has closed */
const soldDates = id => limitOf(id) ? [...new Set([0, ...openDays()])].map(dayIso).filter(x => lowQty(id, x)) : [];
const soldNote = id => { const l = soldDates(id); if (!l.length) return ''; const n = soldNext(id); return 'Sold out: ' + l.map(shortDay).join(' · ') + (n ? '. Next available: ' + shortDay(n) : ''); };
const soldNext = id => { const d = openDays().find(x => !lowQty(id, dayIso(x))); return d === undefined ? '' : dayIso(d); };
const soldTag = id => { const l = soldDates(id), a = l.includes(dayIso(0)), b = l.includes(dayIso(1)); return a && b ? 'Sold out today and tomorrow' : a ? 'Sold out today' : b ? 'Sold out tomorrow' : ''; };
/* true when a limited item in this cart is what closes day d. qty(id) = how much is in the cart */
const soldDay = (ids, d, qty) => ids.some(id => leftOn(id, dayIso(d)) < (qty ? qty(id) : U(id).min));
/* an unpaid order whose 20 minutes are over and whose pieces went to somebody else: do not take money for it */
const soldAway = o => o.status === 'PAYMENT_PENDING' && !o.follow && now() - o.created > 20*60e3 && !!(o.slot && o.slot.date) && o.items.some(x => limitOf(x.id) && leftOn(x.id, o.slot.date) < x.qty);
const canSell = (s, id) => !noRate(id) && !!(s.items[id] && s.items[id].stock) && (!sunOnly(id) || sunOpen()) && maxQty(id) >= U(id).min;
/* the seafood caption. While its rates are off the shop, seafood is announced for the first week of January */
const seaNote = () => NO_RATE_CATS.length ? ['Seafood (fish and prawns) opens in the first week of January.', 'సీ ఫుడ్ (చేపలు, రొయ్యలు) జనవరి మొదటి వారంలో ప్రారంభం.'] : ['Seafood (fish and prawns) is available on Sundays only.', 'సీ ఫుడ్ (చేపలు, రొయ్యలు) ఆదివారాల్లో మాత్రమే.'];
/* can everything in this cart be delivered on day d */
const dayFits = (ids, d, qty) => (isSun(d) || !ids.some(sunOnly)) && !soldDay(ids, d, qty);
const sunNext = () => { const t = new Date(Math.max(now(), LAUNCH)); if (t.getDay() === 0 && now() >= LAUNCH && !SLOTS.some((x, i) => slotOpen(0, i))) t.setDate(t.getDate() + 1); t.setDate(t.getDate() + (7 - t.getDay()) % 7); return t.toLocaleDateString('en-IN', {weekday:'long', day:'numeric', month:'short'}); };
/* pickles are delivered 3 days after the order, in the chosen time slot; if the customer books a later day, they come on that day with the rest */
const PICKLE_DAYS = 3, isPickle = id => !!ITEM[id] && ITEM[id].cat === 'pickles';
const pickleDate = (t, day) => new Date(Math.max((t || now()) + PICKLE_DAYS*864e5, LAUNCH, day ? Date.parse(day + 'T12:00:00+05:30') : 0)).toLocaleDateString('en-IN', {weekday:'short', day:'numeric', month:'short', timeZone:'Asia/Kolkata'});
/* true when the booked day is late enough for the pickles to come in the same delivery */
const pickleSame = day => pickleDate(0, day) === pickleDate(Date.parse(day + 'T12:00:00+05:30') - PICKLE_DAYS*864e5);
const pickleNote = (day, others) => pickleSame(day) ? 'Pickles come on the day you selected: ' + pickleDate(0, day) + '.' : 'Pickles are delivered 3 days after you order: ' + pickleDate() + ', in the time slot you choose.' + (others ? ' Your other items come on the day selected above.' : '');
const PICKLE_NOTE = ['Delivered 3 days after you order', 'ఆర్డర్ చేసిన 3 రోజులకు డెలివరీ'];
const GATEWAYS = ['Razorpay','Cashfree Payments','PayU','PhonePe Payment Gateway','Paytm Payment Gateway','CCAvenue'];
const METHODS = [['upi','UPI'],['card','Credit or debit card'],['netbanking','Net banking'],['wallet','Wallets']];

/* ---------- order states (same chain as the roadmap) ---------- */
const FLOW = ['PAYMENT_PENDING','PLACED','ACCEPTED','PREPARING','RIDER_ASSIGNED','RIDER_ARRIVED','PICKED_UP','OUT_FOR_DELIVERY','ARRIVED','DELIVERED','COMPLETED'];
const ST = {
  /* the business runs four steps: new order, confirmed by the outlet, on the way, delivered (in-between states read as one of these) */
  PAYMENT_PENDING:['Payment pending','mut'], PLACED:['New order','crit'], ACCEPTED:['Confirmed','warn'],
  PREPARING:['Confirmed','warn'], RIDER_ASSIGNED:['Confirmed','warn'], RIDER_ARRIVED:['Confirmed','warn'],
  PICKED_UP:['On the way','info'], OUT_FOR_DELIVERY:['On the way','info'], ARRIVED:['On the way','info'],
  DELIVERED:['Delivered','ok'], COMPLETED:['Delivered','ok'], CANCELLED:['Cancelled','mut']
};
const idx = s => FLOW.indexOf(s);
const ACCEPT_MS = 5*60e3, OFFER_MS = 30e3, TRIP_MS = 45e3, CLOSE_MS = 45e3, RIDER_FEE = 40;

/* ---------- state: one shape for every app, filled by the local or the live driver ---------- */
const CFG = window.PF_FIREBASE || null;
let role = 'customer', subs = [];
const mem = {ready:false, live:!!CFG, error:'', signedOut:false, login:null, me:null, owner:null, items:{}, areas:{}, settings:{}, partners:[], riders:[], admins:[], team:[], orders:[], enquiries:[], txns:[]};
const clean = o => JSON.parse(JSON.stringify(o));
/* team members are stored as kind:'team' records next to the admin logins, so only admins can ever read them; they never get dashboard access */
function splitAdmins(list) { mem.team = list.filter(a => a.kind === 'team').sort((a,b) => (a.created || 0) - (b.created || 0)); mem.admins = list.filter(a => a.kind !== 'team'); }
const lget = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
const lset = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
/* delivery is charged on every order, whatever its size. freeAt is kept only as an unreachable number for the payment server, which reads it */
const NO_FREE = 99999999, FEES0 = {delivery:49, freeAt:NO_FREE, handling:0, min:450};
/* the minimum went from 250 to 450 on 31 Dec 2026. A minimum saved before that is ignored; once charges are saved again in the dashboard (fees.minRev), only the dashboard decides */
const MIN_REV = 20261231, savedFees = f => Object.assign({}, f, f && +f.minRev >= MIN_REV ? {} : {min:FEES0.min, minRev:MIN_REV});
/* smallest order: the items must come to this much before delivery. Set in the dashboard under Settings */
const minOrder = s => { const m = ((s && s.settings && s.settings.fees) || {}).min; return m == null ? FEES0.min : +m || 0; };
function defaults() { const d = {items:{}, areas:{}, partners:[], settings:{gateway:'Razorpay', methods:{upi:true,card:true,netbanking:true,wallet:true}, fees:Object.assign({}, FEES0)}}; CATALOG.forEach(i => d.items[i.id] = {price:i.price, stock:!i.soon}); AREA_IDS.forEach(a => d.areas[a] = LIVE0.includes(a)); d.areas._v = 2; return d; }
/* rates changed since the dashboard last saved (30 Dec 2026: chicken pickle with bone added; it goes on sale once the dashboard has saved their rates, because the payment server only accepts saved rates). Used until the dashboard has saved them once (settings.rateRev); after that only the dashboard decides */
const RATE_REV = 2026123001, NEW_RATES = {'pickle-chicken-bone':1260};
function setShared(sh) { const d = defaults(); sh = sh || {}; const st = sh.settings || {};
  mem.items = Object.assign(d.items, sh.items); mem.areas = Object.assign(d.areas, sh.areas && sh.areas._v === 2 ? sh.areas : {});
  mem.ratesUnsaved = (+st.rateRev || 0) < RATE_REV;
  if (mem.ratesUnsaved) Object.keys(NEW_RATES).forEach(k => { mem.items[k] = Object.assign({}, mem.items[k], {price:NEW_RATES[k], stock:false}); });
  /* resetAt: the dashboard only counts orders placed after this moment (set from Settings > Start fresh) */
  mem.settings = {gateway:st.gateway || d.settings.gateway, methods:Object.assign(d.settings.methods, st.methods), fees:Object.assign(d.settings.fees, savedFees(st.fees)), resetAt:+st.resetAt || 0, rateRev:RATE_REV, limits:Object.assign({}, st.limits || LIMITS0), payTo:Object.assign({on:false, upi:'', name:'', bank:{}, link:''}, st.payTo)};
  delete mem.settings.methods.cod; /* every order is prepaid: there is no cash on delivery */
  mem.partners = Array.isArray(sh.partners) ? sh.partners : []; }
function setOrders(list) {
  /* 'Today' and 'Tomorrow' were right on the day of ordering; show what is right now */
  list.forEach(o => { if (o.slot && /^\d{4}-\d\d-\d\d$/.test(o.slot.date || '')) o.slot.day = dateLabel(o.slot.date); });
  list = list.sort((a,b) => a.created - b.created);
  /* bulk enquiries from the website live in the same collection but are not orders yet */
  mem.enquiries = list.filter(o => o.kind === 'enquiry'); list = list.filter(o => o.kind !== 'enquiry'); mem.orders = list; mem.txns = [];
  list.forEach(o => { if (o.pay.txn) mem.txns.push({id:o.pay.txn, order:o.id, amt:o.bill.total, method:o.pay.label, gateway:o.pay.gateway, status:'SUCCESS', t:o.created});
    if (o.pay.status === 'REFUNDED') mem.txns.push({id:'RFD' + String(o.pay.txn || o.id).slice(-8), order:o.id, amt:-refundOf(o), method:o.pay.label, gateway:o.pay.gateway || 'Cash', status:'REFUND', t:o.pay.refundAt || o.created}); }); }
function emit() { subs.forEach(f => { try { f(mem); } catch (e) { console.error(e); } }); }
const get = () => mem;
const collName = () => role === 'customer' ? 'customers' : role === 'rider' ? 'riders' : 'admins';
function code(n) { let s = ''; for (let i = 0; i < n; i++) s += Math.floor(Math.random()*10); return s; }

/* ---------- local driver: this phone only (demo mode, used when no Firebase config is set) ---------- */
const local = (() => {
  let L = null, bc = null;
  const rd = () => { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 2) return s; } catch (e) {} return null; };
  const uid = () => role === 'rider' ? lget('pf.rider', 'r1') : 'local-' + role;
  function cast() { const msg = {pf:2, state:L};
    try { bc && bc.postMessage(msg); } catch (e) {}
    try { if (window.parent !== window) window.parent.postMessage(msg, '*'); } catch (e) {}
    try { for (let i = 0; i < window.frames.length; i++) window.frames[i].postMessage(msg, '*'); } catch (e) {} }
  function adopt(d) { if (d && d.pf === 2 && d.state && d.state.v === 2 && (!L || d.state.rev > L.rev || d.state.epoch !== L.epoch)) { L = d.state; apply(); } }
  function fresh() { const s = rd(); if (s && (!L || s.rev >= L.rev)) L = s; if (!L) { L = seed(); lset(KEY, L); } }
  function wr() { L.rev++; lset(KEY, L); cast(); apply(); }
  function apply() { const u = uid(); setShared(L.shared);
    mem.riders = Object.keys(L.riders).map(k => Object.assign({id:k}, L.riders[k])); splitAdmins(Object.keys(L.admins).map(k => Object.assign({id:k}, L.admins[k]))); mem.owner = 'local-admin';
    const c = L[collName()]; mem.me = c[u] ? Object.assign({uid:u}, c[u]) : null;
    const all = Object.keys(L.orders).map(k => L.orders[k]); setOrders(clean(role === 'customer' ? all.filter(o => o.uid === u) : all)); mem.ready = mem.signed = true; emit(); }
  return { uid, apply, token:async () => '', signedIn:async () => true, quick:async () => { throw new Error('demo'); },
    start() { try { bc = new BroadcastChannel(KEY); bc.onmessage = e => adopt(e.data); } catch (e) {}
      window.addEventListener('message', e => adopt(e.data)); window.addEventListener('storage', e => { if (e.key === KEY) { const s = rd(); if (s) { L = s; apply(); } } }); fresh(); apply(); },
    async shared(fn) { fresh(); fn(L.shared); wr(); },
    async order(id, fn) { fresh(); const o = L.orders[id]; if (!o) return null; const r = fn(o, mem); wr(); return r; },
    async patch(id, p) { fresh(); if (L.orders[id]) { Object.assign(L.orders[id], p); wr(); } },
    async addOrder(o) { fresh(); if (L.orders[o.id]) throw Object.assign(new Error('taken'), {code:'already-exists'}); L.orders[o.id] = clean(o); wr(); },
    async member(kind, id, patch) { fresh(); if (patch === null) delete L[kind][id]; else L[kind][id] = Object.assign(L[kind][id] || {}, patch); wr(); },
    async register(p) { fresh(); L[collName()][uid()] = Object.assign({approved:true, online:true}, p); wr(); },
    reset() { L = seed(); lset(KEY, L); cast(); apply(); } };
})();
function seed() {
  const t = now(), m = 60e3, sh = defaults(); sh.items['fish-pomfret'].stock = false;
  const L = {v:2, rev:1, epoch:t, shared:sh, orders:{}, customers:{}, admins:{'local-admin':{name:'Owner', phone:'', approved:true, owner:true}},
    riders:{r1:{name:'Ravi Kumar',phone:'90000 00021',bike:'TS 07 AB 1021',online:true,approved:true}, r2:{name:'Imran Pasha',phone:'90000 00022',bike:'TS 08 CD 2022',online:true,approved:true}, r3:{name:'Suresh Goud',phone:'90000 00023',bike:'TS 09 EF 3023',online:true,approved:true}}};
  const mk = (n,name,phone,area,line,items,method,status,ago,rid,extra) => {
    const cart = {}; items.forEach(x => cart[x[0]] = x[1]);
    const o = build(sh, cart, '', {name,phone,area,line,landmark:'',pin:null}, {day:'Today',label:SLOTS[1]}, method, 'PF-'+n, t-ago*m);
    o.sample = true; o.uid = 'sample';
    const upto = status === 'CANCELLED' ? 1 : idx(status);
    for (let i = 2; i <= upto; i++) o.timeline.push({s:FLOW[i], t:t-ago*m+(i-1)*Math.round(ago*m/(upto+1))});
    o.status = status; if (rid && upto >= 4) { o.riderId = rid; o.rider = {name:L.riders[rid].name, phone:L.riders[rid].phone, bike:L.riders[rid].bike}; }
    if (upto >= 6) o.packed = true;
    Object.assign(o, extra || {}); L.orders[o.id] = o; return o; };
  mk(1041,'Lakshmi Devi','90000 00011','kondapur','Flat 302, Sri Sai Residency',[['chicken-curry-skinless',1000],['eggs-farm',12]],'upi','COMPLETED',190,'r2',{rating:5});
  const c = mk(1042,'Arjun Reddy','90000 00012','madhapur','Plot 18, Ayyappa Society',[['mutton-curry-cut',500]],'card','CANCELLED',150,null);
  c.timeline.push({s:'CANCELLED',t:c.created+4*m}); c.cancel = {by:'outlet',reason:'Item not available today'}; c.pay.status = 'REFUNDED'; c.pay.refundAt = c.created+4*m;
  mk(1043,'Sandeep Varma','90000 00013','gachibowli','Tower B 1204, Skyline Heights',[['chicken-boneless',500],['prawns-medium',250]],'upi','OUT_FOR_DELIVERY',38,'r2',{trip:{start:t-12e3,dur:TRIP_MS}});
  mk(1044,'Farah Khan','90000 00014','manikonda','Villa 7, Green Meadows',[['natu-curry-cut',1000],['eggs-natu',12]],'upi','RIDER_ASSIGNED',21,'r3');
  mk(1045,'Kiran Rao','90000 00015','jubilee','H.No 4-56, Road No. 10',[['mutton-keema',500],['chicken-curry-cut',1000]],'upi','PLACED',2,null);
  return L;
}

/* ---------- live driver: Firebase (anonymous sign-in per phone + Firestore; the admin dashboard signs in with email and password) ---------- */
const live = (() => {
  let db, auth, uid = null, attached = false; const got = {shared:false, me:false};
  const fail = e => { console.error(e); mem.error = e && e.code === 'permission-denied' ? 'This phone does not have access yet.' : 'Connection problem. Check your internet.'; emit(); };
  const ready = () => { mem.ready = got.shared && got.me; mem.signed = mem.ready; if (mem.ready) { mem.error = ''; isIn(); } emit(); };
  let isIn, wake; const inP = new Promise(r => { isIn = r; }), awake = new Promise(r => { wake = r; });
  const plain = v => 'stringValue' in v ? v.stringValue : 'integerValue' in v ? +v.integerValue : 'doubleValue' in v ? v.doubleValue : 'booleanValue' in v ? v.booleanValue : 'mapValue' in v ? plainAll(v.mapValue.fields) : 'arrayValue' in v ? (v.arrayValue.values || []).map(plain) : null;
  const plainAll = f => { const o = {}; Object.keys(f || {}).forEach(k => { o[k] = plain(f[k]); }); return o; };
  /* today's rates by one small request, long before the sign-in and database libraries are ready. mem.quick: rates are here, the sign-in may not be */
  async function quick(app) { const r = await fetch('https://firestore.googleapis.com/v1/projects/' + CFG.projectId + '/databases/(default)/documents/shared/main'); if (!r.ok) throw new Error('rates ' + r.status);
    const d = plainAll((await r.json()).fields); if (!got.shared) { setShared(d); mem.quick = true; }
    /* the customer app opens on the menu at once for someone who used it before; ordering still waits for the real sign-in */
    const me = app && !got.me && lget('pf.me', null); if (me && me.uid) { mem.me = me; mem.ready = true; }
    emit(); return mem; }
  const load = src => new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('Could not load ' + src)); document.head.appendChild(s); });
  function attach() { if (attached || !mem.me || (role !== 'customer' && !mem.me.approved)) return; attached = true;
    const q = role === 'customer' ? db.collection('orders').where('uid','==',uid) : role === 'rider' ? db.collection('orders').where('riderId','==',uid) : db.collection('orders').orderBy('created','desc').limit(1000);
    q.onSnapshot(s => { setOrders(s.docs.map(d => d.data())); emit(); }, fail);
    if (role === 'admin') db.collection('riders').onSnapshot(s => { mem.riders = s.docs.map(d => Object.assign({id:d.id}, d.data())); emit(); }, fail);
    if (role === 'admin') db.collection('admins').onSnapshot(s => { splitAdmins(s.docs.map(d => Object.assign({id:d.id}, d.data()))); emit(); }, fail); }
  const A = () => { if (!auth) throw Object.assign(new Error('Not connected'), {code:'auth/network-request-failed'}); return auth; };
  const login = {
    signIn: (e, p) => A().signInWithEmailAndPassword(e, p),
    signUp: (e, p) => A().createUserWithEmailAndPassword(e, p),
    resetPw: e => A().sendPasswordResetEmail(e),
    /* keeps the same account (and owner rights) and adds an email and password to it, so it can be opened on any device */
    link: async (e, p) => { const r = await A().currentUser.linkWithCredential(firebase.auth.EmailAuthProvider.credential(e, p)); mem.login = {anon:false, email:r.user.email || e}; emit(); return r; },
    signOut: () => A().signOut() };
  /* resolves once this phone is signed in. Also starts the libraries at once if they were still waiting */
  const signedIn = () => { wake(); return Promise.race([inP.then(() => true), new Promise(r => setTimeout(() => r(false), 20000))]); };
  return { uid:() => uid, reset() {}, login, quick, signedIn, token:() => A().currentUser.getIdToken(),
    dropUser: () => auth && auth.currentUser ? auth.currentUser.delete().catch(() => {}) : Promise.resolve(),
    /* dashboard refresh: the open listeners already bring every change, so only the newest orders are read again. Each order read counts against the database's daily limit */
    async refresh() { const sv = {source:'server'}; let tm;
      try { await Promise.race([Promise.all([db.collection('orders').orderBy('created','desc').limit(15).get(sv), db.doc('shared/main').get(sv)]),
        new Promise((_, no) => { tm = setTimeout(() => no(new Error('timeout')), 12000); })]); } finally { clearTimeout(tm); } },
    async start(o) { try { const v = 'https://www.gstatic.com/firebasejs/10.14.1/';
        /* the website: rates first, then the heavy libraries when the page is calm, or as soon as they are needed */
        if (o && o.quick) { quick(o.app).catch(e => console.warn(e)); if (!o.now) { const calm = () => (window.requestIdleCallback || (f => setTimeout(f, 300)))(() => wake(), {timeout:1500}); if (document.readyState === 'complete') calm(); else window.addEventListener('load', calm); await awake; } }
        await load(v + 'firebase-app-compat.js'); await Promise.all([load(v + 'firebase-auth-compat.js'), load(v + 'firebase-firestore-compat.js')]);
        /* authDomain is only for pop-up logins, which we do not use. With it, phones first load a hidden Google page and every sign-in waits for that */
        const cf = Object.assign({}, CFG); delete cf.authDomain; firebase.initializeApp(cf); db = firebase.firestore(); auth = firebase.auth(); auth.languageCode = 'en';
        auth.onAuthStateChanged(u => { if (!u) { if (role === 'admin') { mem.signedOut = true; mem.ready = true; mem.error = ''; return emit(); } return auth.signInAnonymously().catch(fail); }
          if (uid) return; uid = u.uid; mem.signedOut = false; mem.login = {anon:u.isAnonymous, email:u.email || ''};
          db.doc('shared/main').onSnapshot(d => { setShared(d.exists ? d.data() : null); got.shared = true; ready(); }, fail);
          if (role === 'admin') db.doc('meta/owner').onSnapshot(d => { mem.owner = d.exists ? d.data().uid : null; emit(); }, () => {});
          db.doc(collName() + '/' + uid).onSnapshot(d => { mem.me = d.exists ? Object.assign({uid}, d.data()) : null; if (role === 'customer') lset('pf.me', mem.me); got.me = true; attach(); ready(); }, fail); });
      } catch (e) { fail(e); } },
    shared(fn) { const sh = clean({items:mem.items, areas:mem.areas, settings:mem.settings, partners:mem.partners}); fn(sh); return db.doc('shared/main').set(sh); },
    order(id, fn) { const ref = db.doc('orders/' + id); return db.runTransaction(async tx => { const d = await tx.get(ref); if (!d.exists) return null; const o = d.data(); const r = fn(o, mem); tx.set(ref, clean(o)); return r; }); },
    patch(id, p) { return db.doc('orders/' + id).update(p); },
    addOrder(o) { const ref = db.doc('orders/' + o.id); if (role !== 'admin') return ref.set(clean(o));
      /* the database lets an admin write over any order, so look first */
      return db.runTransaction(async tx => { if ((await tx.get(ref)).exists) throw Object.assign(new Error('taken'), {code:'already-exists'}); tx.set(ref, clean(o)); }); },
    member(kind, id, patch) { const ref = db.doc(kind + '/' + id); return patch === null ? ref.delete() : ref.set(clean(patch), {merge:true}); },
    async register(p) { const ref = db.doc(collName() + '/' + uid); p = Object.assign({created:now()}, p);
      if (role === 'customer') return ref.set(clean(p));
      if (role === 'rider') return ref.set(clean(Object.assign(p, {approved:false, online:false})));
      const own = await db.doc('meta/owner').get();
      if (!own.exists) { await db.doc('meta/owner').set({uid}); await ref.set(clean(Object.assign(p, {approved:true, owner:true}))); await db.doc('shared/main').set(clean(defaults()), {merge:true}); }
      else await ref.set(clean(Object.assign(p, {approved:false}))); } };
})();

/* ---------- cloud driver: our own data server on Cloudflare (data-server/worker.js). Sign-in stays on Firebase Authentication, so every login keeps working ---------- */
const DATA = Object.assign({api:'', mode:'test'}, window.PF_DATA), DAPI = DATA.api.replace(/\/$/, '');
{ const m = /[?&]newdb=([01])/.exec((window.location || {}).search || ''); if (m) lset('pf.newdb', m[1] === '1'); }
const cloud = (() => {
  let auth, uid = null, ws = null, tries = 0, beat = 0, heard = 0, seen = false, timer = 0, isIn, wake, waits = [];
  const inP = new Promise(r => { isIn = r; }), awake = new Promise(r => { wake = r; }), docs = {}, row = {riders:{}, admins:{}}; let shared = {v:0, data:null};
  const err = (code, m) => Object.assign(new Error(m || code), {code});
  const fail = e => { console.error(e); mem.error = 'Connection problem. Check your internet.'; emit(); };
  const load = src => new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('Could not load ' + src)); document.head.appendChild(s); });
  const A = () => { if (!auth) throw err('auth/network-request-failed', 'Not connected'); return auth; };
  const token = () => A().currentUser.getIdToken();
  const vals = c => Object.keys(row[c]).map(k => Object.assign({id:k}, row[c][k]));
  function show() { setOrders(clean(Object.keys(docs).map(k => docs[k].data))); if (role === 'admin') { mem.riders = vals('riders'); splitAdmins(vals('admins')); } }
  function setMe(d) { mem.me = d ? Object.assign({uid}, d) : null; if (role === 'customer') lset('pf.me', mem.me); }
  function hear(m) {
    if (m.t === 'all') { Object.keys(docs).forEach(k => delete docs[k]); mem.sold = m.sold || {}; m.orders.forEach(d => { docs[d.id] = d; }); ['riders','admins'].forEach(c => { row[c] = {}; (m[c] || []).forEach(d => { row[c][d.id] = d.data; }); });
      shared = m.shared || {v:0, data:null}; setShared(shared.data); mem.owner = m.owner; setMe(m.me); show(); tries = 0; seen = true; mem.ready = mem.signed = true; mem.error = ''; isIn(); waits.splice(0).forEach(f => f()); }
    else if (m.t === 'shared') { shared = {v:m.v, data:m.data}; setShared(m.data); }
    else if (m.t === 'sold') mem.sold = m.data;
    else if (m.t === 'me') setMe(m.data);
    else if (m.t === 'doc') { if (m.col === 'orders') { const h = docs[m.id]; if (!h || m.v > h.v) docs[m.id] = {id:m.id, v:m.v, data:m.data}; } else row[m.col][m.id] = m.data; show(); }
    else if (m.t === 'gone') { if (m.col === 'orders') delete docs[m.id]; else delete row[m.col][m.id]; show(); }
    emit(); }
  function again(now) { clearTimeout(timer); if (!uid) return; timer = setTimeout(join, now ? 0 : Math.min(30000, 1000*Math.pow(2, tries++)) * (.7 + Math.random()*.6)); if (tries > 2) fail(new Error('data server: no connection')); }
  async function join() { clearTimeout(timer); if (!uid || (ws && ws.readyState < 2)) return;
    let t; try { t = await token(); } catch (e) { return again(); } if (ws && ws.readyState < 2) return;
    const w = ws = new WebSocket(DAPI.replace(/^http/, 'ws') + '/live'); heard = Date.now();
    w.onopen = () => w.send(JSON.stringify({token:t, role}));
    w.onmessage = e => { heard = Date.now(); if (e.data !== 'pong' && w === ws) try { hear(JSON.parse(e.data)); } catch (x) { console.error(x); } };
    w.onclose = () => { if (w === ws) { ws = null; again(); } }; }
  /* a phone that slept can keep a dead connection: ask every 25 seconds, and start over when nothing comes back */
  function pulse() { if (!uid) return; if (ws && ws.readyState === 1) { if (Date.now() - heard > 60000) { const w = ws; ws = null; try { w.close(); } catch (e) {} return again(true); } ws.send('ping'); } }
  async function call(path, body) { let r; try { r = await fetch(DAPI + path, {method:body ? 'POST' : 'GET', headers:Object.assign({Authorization:'Bearer ' + await token()}, body && {'Content-Type':'application/json'}), body:body && JSON.stringify(body)}); } catch (e) { throw err('unavailable'); }
    const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(err(j.error || 'unavailable'), {now:j}); return j; }
  const write = (op, path, data, v) => call('/write', {op, path, data, v});
  /* read, change, save: when someone else saved in between, the server answers with the newest record and the change is made again on that one */
  async function turn(path, had, fn, keep) { for (let i = 0; i < 6; i++) { const d = clean(had.data), r = fn(d); 
      try { const w = await write('set', path, clean(d), had.v); keep({v:w.v, data:clean(d)}); return r; } catch (e) { if (e.code !== 'changed') throw e; had = e.now; } } throw err('aborted'); }
  const login = { signIn:(e, p) => A().signInWithEmailAndPassword(e, p), signUp:(e, p) => A().createUserWithEmailAndPassword(e, p), resetPw:e => A().sendPasswordResetEmail(e),
    link:async (e, p) => { const r = await A().currentUser.linkWithCredential(firebase.auth.EmailAuthProvider.credential(e, p)); mem.login = {anon:false, email:r.user.email || e}; emit(); return r; }, signOut:() => A().signOut() };
  const keepOrder = id => d => { const h = docs[id]; if (!h || d.v > h.v) { docs[id] = Object.assign({id}, d); show(); emit(); } };
  async function quick(app) { const r = await fetch(DAPI + '/rates'); if (!r.ok) throw new Error('rates ' + r.status); const d = await r.json(); if (!seen) { mem.sold = d.sold || {}; setShared(d); mem.quick = true; }
    const me = app && !seen && lget('pf.me', null); if (me && me.uid) { mem.me = me; mem.ready = true; } emit(); return mem; }
  return { uid:() => uid, reset() {}, login, quick, token, signedIn:() => { wake(); return Promise.race([inP.then(() => true), new Promise(r => setTimeout(() => r(false), 20000))]); },
    dropUser:() => auth && auth.currentUser ? auth.currentUser.delete().catch(() => {}) : Promise.resolve(),
    /* dashboard refresh: a new connection brings everything again */
    refresh:() => new Promise((ok, no) => { const tm = setTimeout(() => no(new Error('timeout')), 12000); waits.push(() => { clearTimeout(tm); ok(); }); const w = ws; ws = null; if (w) try { w.close(); } catch (e) {} join(); }),
    async start(o) { try { const v = 'https://www.gstatic.com/firebasejs/10.14.1/';
        if (o && o.quick) { quick(o.app).catch(e => console.warn(e)); if (!o.now) { const calm = () => (window.requestIdleCallback || (f => setTimeout(f, 300)))(() => wake(), {timeout:1500}); if (document.readyState === 'complete') calm(); else window.addEventListener('load', calm); await awake; } }
        await load(v + 'firebase-app-compat.js'); await load(v + 'firebase-auth-compat.js');
        const cf = Object.assign({}, CFG); delete cf.authDomain; firebase.initializeApp(cf); auth = firebase.auth(); auth.languageCode = 'en';
        beat = beat || setInterval(pulse, 25000); addEventListener('online', () => again(true)); document.addEventListener('visibilitychange', () => { if (!document.hidden && uid) { if (!ws) again(true); else pulse(); } });
        auth.onAuthStateChanged(u => { if (!u) { if (role === 'admin') { mem.signedOut = true; mem.ready = true; mem.error = ''; return emit(); } return auth.signInAnonymously().catch(fail); }
          if (uid) return; uid = u.uid; mem.signedOut = false; mem.login = {anon:u.isAnonymous, email:u.email || ''}; join(); });
      } catch (e) { fail(e); } },
    shared:fn => turn('shared/main', {v:shared.v, data:shared.data || {}}, d => { setShared(clean(d)); Object.assign(d, clean({items:mem.items, areas:mem.areas, settings:mem.settings, partners:mem.partners})); fn(d); }, d => { if (d.v > shared.v) { shared = d; setShared(clean(d.data)); emit(); } }),
    async order(id, fn) { let h = docs[id]; if (!h) { let d; try { d = await call('/doc?path=orders/' + id); } catch (e) { if (e.code === 'gone') return null; throw e; } h = {v:-1, data:d}; } return turn('orders/' + id, h, d => fn(d, mem), keepOrder(id)); },
    patch:(id, p) => write('patch', 'orders/' + id, clean(p)),
    async addOrder(o) { const d = clean(o), w = await write('create', 'orders/' + o.id, d); keepOrder(o.id)({v:w.v, data:d}); },
    member:(kind, id, patch) => patch === null ? write('delete', kind + '/' + id) : write('merge', kind + '/' + id, clean(patch)),
    register:p => { p = clean(Object.assign({created:now()}, p)); return write('merge', collName() + '/' + uid, role === 'customer' ? p : Object.assign(p, role === 'rider' ? {approved:false, online:false} : {approved:false})); } };
})();
/* mode 'live': every visitor uses the new data server. mode 'test': only a browser opened once with ?newdb=1 (?newdb=0 ends it) */
const drv = !CFG ? local : DAPI && (DATA.mode === 'live' || lget('pf.newdb', false) === true) ? cloud : live;
/* friendly text for Firebase sign-in errors */
function authMsg(e) { const c = (e && e.code) || '';
  return ({'auth/invalid-credential':'Wrong email or password.','auth/wrong-password':'Wrong email or password.','auth/user-not-found':'No login with this email. Check the spelling or create a login.','auth/invalid-email':'Enter a valid email address.','auth/email-already-in-use':'This email already has a login. Sign in instead.','auth/credential-already-in-use':'This email already has a login. Use a different email.','auth/weak-password':'Use at least 8 characters for the password.','auth/too-many-requests':'Too many tries. Wait a few minutes and try again.','auth/network-request-failed':'No internet connection. Check it and try again.','auth/operation-not-allowed':'Email login is not switched on yet in Firebase.','auth/requires-recent-login':'Sign in again and retry.','auth/user-disabled':'This login has been switched off.'})[c] || 'Something went wrong. Please try again.'; }
function start(r, render, o) { role = r; if (render) subs.push(render); drv.start(o); }

/* ---------- money ---------- */
/* line amount for q grams (kg items) or q eggs, rounded to the rupee */
const amtOf = (s, id, q) => Math.round(U(id).amt((s.items[id] || ITEM[id] || {price:0}).price, q));
function fees(s, items) { const f = (s.settings && s.settings.fees) || FEES0; return {delivery:items ? f.delivery : 0, handling:items ? f.handling : 0}; }
function bill(s, cart, coupon) {
  let items = 0; Object.keys(cart).forEach(id => { if (cart[id] > 0 && ITEM[id] && s.items[id]) items += amtOf(s, id, cart[id]); });
  const {delivery, handling} = fees(s, items);
  const discount = (coupon || '').trim().toUpperCase() === 'PAKKA50' && items >= 399 ? 50 : 0;
  return {items, delivery, handling, discount, total: items + delivery + handling - discount};
}
function payLabel(m, app) { return m === 'upi' ? 'UPI' + (app ? ' · ' + app : '') : (METHODS.find(x => x[0] === m) || [0,m])[1]; }
function build(s, cart, coupon, addr, slot, method, id, t, app, src) {
  const b = bill(s, cart, coupon), a = Object.assign({}, addr), n = NODES[a.area];
  if (!a.pin) a.pin = {x:n.x+.035, y:n.y+.03};
  return {id, uid:'', created:t, status:'PLACED', timeline:[{s:'PLACED',t}],
    src:src || 'app',
    items:Object.keys(cart).filter(k => cart[k] > 0 && ITEM[k]).map(k => ({id:k, name:ITEM[k].name + (isPickle(k) ? ' (deliver ' + pickleDate(t, slot && slot.date) + ')' : ''), sell:ITEM[k].sell, qty:cart[k], wt:U(k).fmt(cart[k]), rate:s.items[k].price, amt:amtOf(s, k, cart[k])})),
    bill:b, addr:a, slot, packed:false, riderId:null, offerTo:null, offerAt:0, declined:[], noRider:false,
    otp:code(4), pickup:code(3),
    pay:{method, label:payLabel(method, app), gateway:s.settings.gateway, status:'PAID', test:true, txn:'TXN' + code(8)}};
}

/* ---------- actions (each one changes a single order, so two phones never overwrite each other) ---------- */
const findO = id => mem.orders.find(o => o.id === id);
const setSt = (o, st) => { o.status = st; o.timeline.push({s:st, t:now()}); };
const busy = (s, rid) => s.orders.some(o => (o.riderId === rid && idx(o.status) >= 4 && idx(o.status) <= 8) || (o.offerTo === rid && !o.riderId && o.status !== 'CANCELLED'));
function nextRider(s, o) { const r = s.riders.find(r => r.online && r.approved !== false && !o.declined.includes(r.id) && !busy(s, r.id)); return r ? r.id : null; }
function offer(o, rid) { o.offerTo = rid || null; o.offerAt = now(); o.noRider = !rid; }
/* customers can cancel free for 2 hours after paying, or until the slot's order cut-off if that is sooner. After that the outlet cancels it for them with a 50% refund, until it goes out for delivery. An unpaid order can always be removed.
   Orders placed before this rule (25 Dec 2026) keep the old one: until they leave the outlet.
   From 31 Dec 2026 (CANCEL_END) a paid order cannot be cancelled by the customer at all; orders placed before that keep the 2 hour rule they were sold under. data-server/worker.js has the same date */
const CANCEL_MS = 120*60e3, CANCEL_FROM = 1798179405393, CANCEL_END = 1798700536000, noCancel = o => o.created >= CANCEL_END;
function cancelLeft(o) { if (!o || o.status === 'CANCELLED' || idx(o.status) >= 6) return 0; if (o.status === 'PAYMENT_PENDING' || o.created < CANCEL_FROM) return Infinity;
  if (noCancel(o)) return 0;
  const p = o.timeline.filter(t => t.s === 'PLACED').pop(); let end = (p ? p.t : o.created) + CANCEL_MS;
  if (o.slot && o.slot.date && o.slot.i >= 0) end = Math.min(end, cutAt(o.slot));
  return Math.max(0, end - now()); }
const cancelNote = o => { const l = cancelLeft(o); return l === Infinity ? '' : l > 0 ? 'Free cancellation: ' + (m => m >= 60 ? Math.floor(m/60) + ' h ' + m%60 + ' min' : m + ' min')(Math.ceil(l/60e3)) + ' left' : idx(o.status) >= 6 ? '' : noCancel(o) ? 'Confirmed orders cannot be cancelled. To change your slot once, call us on 90597 99938 before the slot’s order time closes.' : 'The free cancellation time is over. If you cancel now, 50% is refunded. Call us on 90597 99938.'; };
const CANCEL_LINE = 'Orders cannot be cancelled after payment. Please check your items, address and slot before you pay.';
/* a late cancellation can be refunded in part: pay.refundAmt is what goes back. KEPT: cancelled with nothing to send back */
const refundOf = o => o.pay.refundAmt == null ? o.bill.total : o.pay.refundAmt;
/* what the outlet refunds when a customer asks to cancel after the free 2 hours */
const LATE = [['late','After the free 2 hours',50],['refused','Customer refused it at the door',0],['away','Not reachable, after a second try',0]];
function doCancel(o, by, reason) {
  o.status = 'CANCELLED'; o.timeline.push({s:'CANCELLED', t:now()}); o.cancel = {by, reason};
  o.offerTo = null; o.riderId = null; o.noRider = false; delete o.track;
  const p = o.pay;
  if (p.test && p.status === 'PAID') { p.status = 'REFUNDED'; p.refundAt = now(); }
  else if (p.status === 'PAID' || p.status === 'COLLECTED') p.status = 'REFUND_DUE';
  else if (p.status === 'VERIFY') { p.status = 'REFUND_DUE'; p.unconfirmed = true; }
}
/* Cashfree checkout, through our own payment server. In sandbox mode only a browser opened with ?cftest=1 sees it (?cftest=0 ends that) */
const GW = Object.assign({api:'', mode:'sandbox'}, window.PF_PAY), gwLive = !!GW.api && GW.mode === 'production';
{ const m = /[?&]cftest=([01])/.exec((window.location || {}).search || ''); if (m) lset('pf.cftest', m[1] === '1'); }
const gwTest = !!GW.api && !gwLive && !!CFG && lget('pf.cftest', false) === true;
const gwOn = s => gwTest || (gwLive && !!((s.settings || {}).payTo || {}).on);
async function gwCall(path, id, more) {
  try { const r = await fetch(GW.api.replace(/\/$/, '') + path, {method:'POST', headers:{'Content-Type':'application/json', Authorization:'Bearer ' + await drv.token()}, body:JSON.stringify(Object.assign({id}, more))}); return await r.json(); }
  catch (e) { console.error(e); return {error:'offline'}; } }
/* can customers pay online: Cashfree is connected, or the owner has filled in a UPI ID, a bank account or a payment link, and payments are switched on */
const payOn = s => { const t = (s.settings || {}).payTo || {}; return gwOn(s) || !!(t.on && (t.upi || (t.bank && t.bank.acc && t.bank.ifsc) || t.link)); };
/* an unpaid order can be paid until its slot's order time passes */
/* true while the delivery day has not come yet */
/* when the delivery slot ends, in ms. 0 when the order has no dated slot */
const slotEnd = o => { const m = o && o.slot && o.slot.date && /(\d+):(\d+)\s*(AM|PM)\s*$/i.exec(o.slot.label || ''); return m ? Date.parse(o.slot.date + 'T00:00:00+05:30') + ((+m[1] % 12 + (/pm/i.test(m[3]) ? 12 : 0))*60 + +m[2])*60e3 : 0; };
const early = o => !!(o && o.slot && o.slot.date) && now() < Date.parse(o.slot.date + 'T00:00:00+05:30');
const payOpen = o => !(o.slot && o.slot.date && o.slot.i >= 0) || now() < cutAt(o.slot);
const appRider = d => d && String(d.pid || '').startsWith('r:') ? String(d.pid).slice(2) : null;
const setMan = (o, d) => { o.riderId = appRider(d); o.offerTo = null; o.noRider = false; delete o.track; if (o.trip) delete o.trip.reached; if (!o.riderId) o.rider = null; else o.rider = {name:d.name, phone:d.phone || '', bike:d.bike || ''}; };
const guard = p => Promise.resolve(p).catch(e => { console.error(e); try { window.dispatchEvent(new CustomEvent('pf-error', {detail:e && e.code === 'permission-denied' ? 'You do not have permission for that.' : 'Could not save. Check your internet and try again.'})); } catch (x) {} return 'error'; });
const ord = (id, fn) => guard(drv.order(id, fn));
/* order ID: PF- then day, month and 4 digits (PF-24124821). The customer sees it, and the same number is on the printed bill.
   An ID that is already taken is refused by the database, and the order gets another one */
const newId = () => { const d = new Date(), p = n => String(n).padStart(2,'0'); return 'PF-' + p(d.getDate()) + p(d.getMonth() + 1) + code(4); };
async function addNew(o) { mem.why = ''; for (let i = 0; ; i++) { try { await drv.addOrder(o); return o.id; } catch (e) {
  if (e && e.code === 'sold-out') { const n = e.now || {}; mem.why = ((ITEM[n.item] || {}).name || 'An item') + ' just sold out for ' + dateLabel(n.date || o.slot.date) + '. Choose another date or change the quantity.'; return null; }
  if (i > 3 || !['permission-denied','already-exists'].includes(e && e.code)) { await guard(Promise.reject(e)); return null; } o.id = newId(); } } }
const act = {
  register: p => guard(drv.register(p)),
  saveProfile: patch => mem.me ? guard(drv.member(collName(), mem.me.uid, patch)) : Promise.resolve(),
  /* Play Store rule: a customer can delete their own account and profile from inside the app */
  async deleteMe() { if (!mem.me) return 'ok'; const r = await guard(drv.member(collName(), mem.me.uid, null)); if (r === 'error') return 'error'; if (drv.dropUser) await drv.dropUser(); return 'ok'; },
  place(cart, coupon, addr, slot, method, app, src, note) {
    if (now() < OPENS) return Promise.resolve(null);
    if (Object.keys(cart).some(k => cart[k] > 0 && noRate(k))) return Promise.resolve(null);
    if (Object.keys(cart).some(k => cart[k] > 0 && sunOnly(k)) && new Date(slot.date + 'T12:00:00+05:30').getUTCDay() !== 0) return Promise.resolve(null);
    if (bill(mem, cart, '').items < minOrder(mem)) return Promise.resolve(null);
    const o = build(mem, cart, coupon, addr, slot, method, newId(), now(), app, src); o.uid = mem.me ? mem.me.uid : drv.uid();
    /* what the customer asked for: shown on the dashboard, the bill and the delivery app */
    o.note = String(note || '').trim().slice(0, 200);
    /* the order waits for payment; it reaches the outlet once the customer has paid and sent the reference */
    o.status = 'PAYMENT_PENDING'; o.timeline = [{s:'PAYMENT_PENDING', t:o.created}]; o.pay = {method:'', label:'Online payment', gateway:'', status:'UNPAID', test:false, txn:''};
    return addNew(o); },
  /* customer: I have paid, this is the reference */
  sentPayment: (id, how, ref) => ord(id, o => { if (o.status !== 'PAYMENT_PENDING') return 'state'; if (!payOpen(o)) return 'late';
    Object.assign(o.pay, {method:how, label:({upi:'UPI', bank:'Bank transfer', link:'Payment link', cashfree:'Cashfree'})[how] || 'Online payment', ref, status:'VERIFY', saidAt:now(), rejected:''}); setSt(o, 'PLACED'); return 'ok'; }),
  /* outlet: the money is in the account. Confirms the payment and accepts the order in one step */
  confirmPay: (id, ref) => ord(id, o => { if (o.status === 'CANCELLED' || !['VERIFY','UNPAID'].includes(o.pay.status)) return 'state';
    if (ref) o.pay.ref = ref; if (!o.pay.method) { o.pay.method = 'upi'; o.pay.label = 'UPI'; }
    o.pay.status = 'PAID'; o.pay.test = false; o.pay.confirmedAt = now(); o.pay.confirmedBy = (mem.me && mem.me.name) || 'Outlet';
    if (o.status === 'PAYMENT_PENDING') setSt(o, 'PLACED'); if (o.status === 'PLACED') setSt(o, 'ACCEPTED'); return 'ok'; }),
  /* dashboard: keep one unpaid checkout on the board because the outlet is collecting the money itself (call, QR), or take it off again */
  follow: (id, on) => ord(id, o => { if (o.status !== 'PAYMENT_PENDING') return 'state'; o.follow = !!on; return 'ok'; }),
  /* dashboard: Cashfree itself says this order is paid. The order then waits for the outlet to accept it; a cancelled one goes to refunds */
  gatewayPaid: (id, r) => ord(id, o => { if (!r || !r.paid || !(r.amount >= o.bill.total) || !['UNPAID','VERIFY'].includes(o.pay.status)) return 'state';
    Object.assign(o.pay, {method:'cashfree', label:r.test ? 'Cashfree (test)' : 'Cashfree', gateway:'Cashfree', ref:r.ref || o.pay.ref || '', status:'PAID', test:!!r.test, rejected:'', confirmedAt:now(), confirmedBy:'Cashfree'});
    if (o.status === 'CANCELLED') { o.pay.status = r.test ? 'REFUNDED' : 'REFUND_DUE'; if (r.test) o.pay.refundAt = now(); } else if (o.status === 'PAYMENT_PENDING') setSt(o, 'PLACED'); return 'ok'; }),
  /* outlet: no such payment in the account. The customer is asked to check and send the reference again */
  payMissing: id => ord(id, o => { if (o.pay.status !== 'VERIFY' || o.status !== 'PLACED') return 'state'; o.pay.rejected = o.pay.ref || '-'; o.pay.ref = ''; o.pay.status = 'UNPAID'; setSt(o, 'PAYMENT_PENDING'); return 'ok'; }),
  refundSent: (id, ref) => ord(id, o => { if (o.pay.status !== 'REFUND_DUE') return 'state'; o.pay.status = 'REFUNDED'; o.pay.unconfirmed = false; o.pay.refundRef = ref || ''; o.pay.refundAt = now(); return 'ok'; }),
  noMoneyCame: id => ord(id, o => { if (o.pay.status !== 'REFUND_DUE' || !o.pay.unconfirmed) return 'state'; o.pay.status = 'NONE'; return 'ok'; }),
  setPayTo: p => guard(drv.shared(sh => { sh.settings.payTo = Object.assign({}, sh.settings.payTo, p); })),
  /* delivery app: the partner has the box and is leaving the outlet */
  riderGo: (id, rid) => ord(id, o => { if (o.riderId !== rid || idx(o.status) < 2 || idx(o.status) > 5) return 'state'; o.packed = true; setSt(o, 'OUT_FOR_DELIVERY'); o.trip = {start:now(), dur:TRIP_MS}; return 'ok'; }),
  /* delivery app: where the partner is now. Kept on the order only while it is on the way */
  /* q = how many deliveries he makes before this one, so the customer is not given a wrong time */
  /* never before "On the way", and never after delivery */
  riderAt: (id, p, q, rd) => { const o = findO(id); return !o || idx(o.status) < 6 || idx(o.status) > 8 ? Promise.resolve() : drv.patch(id, {track:Object.assign({lat:p.lat, lng:p.lng, t:p.t, q:q || 0}, rd)}).catch(e => console.error(e)); },
  /* delivery app: he is at the customer's place */
  riderReached: (id, rid) => ord(id, o => { if (o.riderId !== rid || idx(o.status) < 6 || idx(o.status) > 8) return 'state'; o.trip = Object.assign({}, o.trip, {reached:now()}); return 'ok'; }),
  /* delivery app: handed over. at = the phone's position, off = metres from the customer's pin. Kept as proof of delivery */
  riderDone: (id, rid, at, off) => ord(id, o => { if (o.riderId !== rid || idx(o.status) < 6 || idx(o.status) > 8) return 'state';
    o.unreachable = 0; delete o.track; o.trip = Object.assign({}, o.trip, {end:at ? {t:now(), lat:at.lat, lng:at.lng, off:off == null ? null : off} : {t:now()}}); setSt(o, 'DELIVERED'); return 'ok'; }),
  /* an order the outlet takes by WhatsApp, phone, walk-in or as a bulk order: entered in the dashboard, already accepted */
  placeManual(p) { const o = build(mem, p.cart, '', p.addr, p.slot, p.method, newId(), now(), '', p.src);
    o.uid = drv.uid(); o.bulk = !!p.bulk; o.note = p.note || ''; o.by = (mem.me && mem.me.name) || 'Outlet';
    if (p.paid) { o.pay.test = false; o.pay.gateway = ''; o.pay.txn = ''; o.pay.label = p.method === 'upi' ? 'UPI (received)' : 'Cash (received)'; o.pay.status = 'COLLECTED'; }
    const b = o.bill; if (p.delivery != null) b.delivery = Math.max(0, Math.round(p.delivery)); if (p.handling != null) b.handling = Math.max(0, Math.round(p.handling)); b.discount = Math.max(0, Math.round(p.discount || 0)); b.total = b.items + b.delivery + b.handling - b.discount;
    if (p.enquiry) o.fromEnquiry = p.enquiry;
    setSt(o, 'ACCEPTED');
    if (p.src === 'walkin') { b.delivery = 0; b.total = b.items + b.handling - b.discount; o.pay.status = 'COLLECTED'; setSt(o, 'DELIVERED'); setSt(o, 'COMPLETED'); }
    return addNew(o); },
  /* dashboard: the outlet has checked the address with the customer and moved the pin or corrected the text */
  setPlace: (id, p) => ord(id, o => { if (o.status === 'CANCELLED' || idx(o.status) >= 9) return 'state'; o.addr = Object.assign({}, o.addr, p, {name:o.addr.name, phone:o.addr.phone, fixedAt:now()}); return 'ok'; }),
  printed: id => ord(id, o => { o.printed = now(); }),
  /* a bulk-order request from the website: the outlet calls back with a quote */
  enquire(p) { const t = now(), e = {id:'BQ-' + String(Math.floor(t/1000) % 1000000).padStart(6,'0'), kind:'enquiry', uid:mem.me ? mem.me.uid : drv.uid(), created:t, status:'OPEN', timeline:[{s:'OPEN', t}], src:'website', bulk:true, name:p.name, phone:p.phone, area:p.area, need:p.need, when:p.when || '', items:[], bill:{items:0,delivery:0,handling:0,discount:0,total:0}, pay:{method:'', label:'', status:'NONE'}, addr:{name:p.name, phone:p.phone, area:p.area, line:''}, slot:{day:'', label:''}};
    return guard(drv.addOrder(e)).then(r => r === 'error' ? null : e.id); },
  closeEnquiry: (id, note) => ord(id, o => { o.status = 'CLOSED'; o.timeline.push({s:'CLOSED', t:now()}); o.closeNote = note || ''; }),
  setFees: f => guard(drv.shared(sh => { sh.settings.fees = Object.assign({}, FEES0, savedFees(sh.settings.fees), f, {minRev:MIN_REV}); })),
  addPartner: p => guard(drv.shared(sh => { sh.partners = (sh.partners || []).concat([{id:'dp' + now().toString(36), name:p.name, phone:p.phone || '', bike:p.bike || '', active:true}]); })),
  setPartner: (pid, patch) => guard(drv.shared(sh => { sh.partners = (sh.partners || []).map(x => x.id === pid ? Object.assign({}, x, patch) : x).filter(x => !(x.id === pid && patch === null)); })),
  addTeam: m => guard(drv.member('admins', 'team_' + now().toString(36), Object.assign({kind:'team', approved:false, staff:true, active:true, created:now()}, m))),
  setTeam: (id, patch) => guard(drv.member('admins', id, patch)),
  removeTeam: id => guard(drv.member('admins', id, null)),
  removePartner: pid => guard(drv.shared(sh => { sh.partners = (sh.partners || []).filter(x => x.id !== pid); })),
  accept: id => ord(id, o => { if (o.status === 'PLACED') setSt(o,'ACCEPTED'); }),
  reject: (id, reason) => ord(id, o => { if (o.status !== 'CANCELLED' && idx(o.status) < 6) doCancel(o, 'outlet', reason || 'Outlet could not take this order'); }),
  /* dashboard: the customer asked to cancel a paid order. amt goes back, the rest is kept */
  cancelFor: (id, amt, why) => ord(id, o => { if (o.status === 'CANCELLED' || idx(o.status) < 1 || idx(o.status) >= 9 || !['PAID','COLLECTED'].includes(o.pay.status)) return 'state';
    const a = Math.min(o.bill.total, Math.max(0, Math.round(+amt || 0))); const r = {refused:'Refused at delivery', away:'We could not reach you to deliver'}[why]; doCancel(o, r ? 'outlet' : 'customer', r || 'Cancelled at the customer’s request'); o.cancel.why = why || ''; o.pay.refundAmt = a; if (!a) { o.pay.status = 'KEPT'; delete o.pay.refundAt; } return 'ok'; }),
  startPrep: id => ord(id, (o, s) => { if (o.status === 'ACCEPTED') { setSt(o,'PREPARING'); offer(o, nextRider(s,o)); } }),
  packed: id => ord(id, o => { o.packed = true; }),
  findRider: (id, rid) => ord(id, (o, s) => { if (o.riderId) return; if (!rid) o.declined = []; offer(o, rid || nextRider(s,o)); }),
  riderAccept: (id, rid) => ord(id, (o, s) => { if (o.offerTo === rid && !o.riderId) { const r = s.riders.find(r => r.id === rid) || s.me || {}; o.riderId = rid; o.offerTo = null; o.rider = {name:r.name || 'Rider', phone:r.phone || '', bike:r.bike || ''}; setSt(o,'RIDER_ASSIGNED'); } }),
  riderDecline: (id, rid) => ord(id, (o, s) => { if (o.offerTo === rid) { o.declined.push(rid); offer(o, nextRider(s,o)); } }),
  riderArrived: id => ord(id, o => { if (o.status === 'RIDER_ASSIGNED') setSt(o,'RIDER_ARRIVED'); }),
  pickup: (id, c) => ord(id, o => { if (o.status !== 'RIDER_ARRIVED') return 'state'; if (!o.packed) return 'packing'; if (c !== o.pickup) return 'code'; setSt(o,'PICKED_UP'); return 'ok'; }),
  startTrip: id => ord(id, o => { if (o.status === 'PICKED_UP') { setSt(o,'OUT_FOR_DELIVERY'); o.trip = {start:now(), dur:TRIP_MS}; } }),
  arrived: id => ord(id, o => { if (o.status === 'OUT_FOR_DELIVERY') setSt(o,'ARRIVED'); }),
  unreachable: id => ord(id, o => { o.unreachable = now(); }),
  /* send the order out with a delivery partner: the customer sees "On the way" with his name and number */
  sendOut: (id, d) => ord(id, o => { if (o.status === 'CANCELLED' || idx(o.status) >= 9 || !d || !d.name) return 'state';
    o.driver = {name:d.name, phone:d.phone || '', bike:d.bike || '', pid:d.pid || '', at:now()};
    setMan(o, d);
    if (o.status === 'PLACED') setSt(o, 'ACCEPTED');
    if (idx(o.status) < 6) { setSt(o, 'OUT_FOR_DELIVERY'); o.trip = {start:now(), dur:TRIP_MS}; } return 'ok'; }),
  outletDeliver: id => ord(id, o => { if (o.status === 'CANCELLED' || idx(o.status) >= 9) return 'state';
    o.unreachable = 0; delete o.track; setSt(o, 'DELIVERED'); return 'ok'; }),
  /* an order marked delivered by mistake goes back to Accepted, with the same partner. The wrong steps are kept in o.undone */
  reopen: id => ord(id, o => { if (o.status === 'CANCELLED' || idx(o.status) < 9) return 'state';
    const bad = o.timeline.filter(t => idx(t.s) >= 3); o.undone = (o.undone || []).concat(bad); o.timeline = o.timeline.filter(t => idx(t.s) < 3); delete o.trip; delete o.track; delete o.rating;
    o.unreachable = 0; o.status = 'ACCEPTED'; if (!o.timeline.some(t => t.s === 'ACCEPTED')) o.timeline.push({s:'ACCEPTED', t:now()}); return 'ok'; }),
  notReachable: id => ord(id, o => { o.unreachable = (o.unreachable || 0) + 1; }),
  deliver: (id, otp) => ord(id, o => { if (o.status !== 'ARRIVED') return 'state';
    if (otp !== o.otp) return 'otp';
    o.unreachable = 0; setSt(o,'DELIVERED'); return 'ok'; }),
  complete: (id, rating) => ord(id, o => { if (rating) o.rating = rating; if (o.status === 'DELIVERED') setSt(o,'COMPLETED'); }),
  /* dashboard: move an order once to another open slot */
  moveSlot: (id, sl) => ord(id, o => { if (o.status === 'CANCELLED' || idx(o.status) >= 6 || idx(o.status) < 1 || o.movedFrom) return 'state'; o.movedFrom = o.slot; o.slot = sl; return 'ok'; }),
  cancel: id => ord(id, o => { if (!(cancelLeft(o) > 0)) return false; doCancel(o, 'customer', 'Cancelled by customer'); return true; }),
  issue: (id, text) => ord(id, o => { o.issue = {text, t:now(), open:true}; }),
  refund: id => ord(id, o => { if (o.issue) o.issue.open = false; if (o.pay.status === 'PAID' || o.pay.status === 'COLLECTED') { o.pay.status = 'REFUNDED'; o.pay.refundAt = now(); } }),
  closeIssue: id => ord(id, o => { if (o.issue) o.issue.open = false; }),
  saveRates: () => guard(drv.shared(sh => { Object.keys(NEW_RATES).forEach(k => { sh.items[k] = Object.assign({stock:true}, sh.items[k], {price:NEW_RATES[k]}); }); sh.settings = Object.assign({}, sh.settings, {rateRev:RATE_REV}); })),
  setItem: (id, patch) => guard(drv.shared(sh => { sh.items[id] = Object.assign({price:ITEM[id].price, stock:!ITEM[id].soon}, sh.items[id], patch); })),
  setLimit: (id, p) => guard(drv.shared(sh => { const l = sh.settings.limits = Object.assign({}, sh.settings.limits || LIMITS0); l[id] = Object.assign({}, l[id], p); })),
  setArea: (id, on) => guard(drv.shared(sh => { if (!sh.areas || sh.areas._v !== 2) sh.areas = defaults().areas; sh.areas[id] = on; })),
  setSettings: fn => guard(drv.shared(sh => fn(sh.settings))),
  setRider: (id, patch) => guard(drv.member('riders', id, patch)),
  /* the name, mobile and bike the outlet types in for an order; the customer sees it on the order screen */
  setDriver: (id, d) => ord(id, o => { o.driver = d && d.name ? {name:d.name, phone:d.phone || '', bike:d.bike || '', pid:d.pid || '', at:now()} : null; setMan(o, d); }),
  approve: (kind, id, ok) => guard(drv.member(kind, id, ok ? {approved:true} : null))
};
function riderStats(rid) { const today = new Date().toDateString(); const n = mem.orders.filter(o => o.riderId === rid && idx(o.status) >= 9 && new Date((o.timeline.find(t => t.s === 'DELIVERED') || {t:0}).t).toDateString() === today).length; return {done:n}; }
/* timers every app runs: acceptance timeout, rider offer timeout, auto close */
let ticking = false;
function tick() {
  if (ticking || !mem.ready || !mem.me) return; const t = now(), jobs = [];
  mem.orders.forEach(o => { const last = o.timeline[o.timeline.length-1].t;
    /* pre-orders can arrive at night, so a new order waits for the outlet instead of cancelling itself */
    if (role !== 'customer' && o.offerTo && !o.riderId && o.status !== 'CANCELLED' && t - o.offerAt > OFFER_MS) { const was = o.offerTo; jobs.push(ord(o.id, (o, s) => { if (o.offerTo === was && !o.riderId) { o.declined.push(was); offer(o, nextRider(s,o)); } })); }
    else if (o.status === 'DELIVERED' && t - last > CLOSE_MS) jobs.push(ord(o.id, o => { if (o.status === 'DELIVERED') setSt(o,'COMPLETED'); })); });
  if (jobs.length) { ticking = true; const done = () => { ticking = false; }; Promise.all(jobs).then(done, done); }
}

/* ---------- routing ---------- */
const routeCache = {};
function path(to) {
  const dist = {}, prev = {}, q = new Set(Object.keys(NODES)); Object.keys(NODES).forEach(k => dist[k] = Infinity); dist.outlet = 0;
  while (q.size) { let u = null; q.forEach(k => { if (u === null || dist[k] < dist[u]) u = k; }); q.delete(u); if (u === to) break;
    ROADS.forEach(r => { const v = r[0] === u ? r[1] : r[1] === u ? r[0] : null; if (!v || !q.has(v)) return;
      const d = dist[u] + Math.hypot(NODES[u].x-NODES[v].x, NODES[u].y-NODES[v].y); if (d < dist[v]) { dist[v] = d; prev[v] = u; } }); }
  const p = []; for (let u = to; u; u = prev[u]) p.unshift(u); return p;
}
function route(addr) {
  const k = addr.area + addr.pin.x.toFixed(3) + addr.pin.y.toFixed(3); if (routeCache[k]) return routeCache[k];
  const pts = path(addr.area).map(n => NODES[n]).map(n => ({x:n.x, y:n.y})); pts.push(addr.pin);
  let len = 0; for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i].x-pts[i-1].x, pts[i].y-pts[i-1].y);
  return routeCache[k] = {pts, len, mins:Math.max(8, Math.round(len*42)), km:Math.max(1, Math.round(len*14*10)/10)};
}
function at(r, p) { let want = r.len*p; for (let i = 1; i < r.pts.length; i++) { const a = r.pts[i-1], b = r.pts[i], d = Math.hypot(b.x-a.x, b.y-a.y); if (want <= d || i === r.pts.length-1) { const f = d ? Math.min(1, want/d) : 0; return {x:a.x+(b.x-a.x)*f, y:a.y+(b.y-a.y)*f}; } want -= d; } return r.pts[0]; }
function prog(o) { const i = idx(o.status); if (o.status === 'OUT_FOR_DELIVERY' && o.trip) return Math.max(0, Math.min(1, (now()-o.trip.start)/o.trip.dur)); return i >= 8 ? 1 : 0; }
function eta(o) { const r = route(o.addr); return Math.max(1, Math.ceil((1-prog(o))*r.mins)); }

/* ---------- map drawing (canvas, no outside tiles) ---------- */
function drawMap(cv, opt) {
  const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return false;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (cv.width !== Math.round(w*dpr) || cv.height !== Math.round(h*dpr)) { cv.width = Math.round(w*dpr); cv.height = Math.round(h*dpr); }
  const c = cv.getContext('2d'); c.setTransform(dpr,0,0,dpr,0,0);
  const pad = 26, X = x => pad + x*(w-2*pad), Y = y => 18 + y*(h-44);
  c.fillStyle = '#E7EDE4'; c.fillRect(0,0,w,h);
  c.strokeStyle = '#DDE5DA'; c.lineWidth = 1; c.beginPath();
  for (let i = 1; i < 9; i++) { c.moveTo(i*w/9, 0); c.lineTo(i*w/9 - 30, h); c.moveTo(0, i*h/9); c.lineTo(w, i*h/9 + 14); } c.stroke();
  c.lineCap = 'round'; c.lineJoin = 'round';
  [['#CBD6C8',9],['#FFFFFF',6]].forEach(st => { c.strokeStyle = st[0]; c.lineWidth = st[1]; c.beginPath(); ROADS.forEach(r => { c.moveTo(X(NODES[r[0]].x), Y(NODES[r[0]].y)); c.lineTo(X(NODES[r[1]].x), Y(NODES[r[1]].y)); }); c.stroke(); });
  const s = get(), r = opt.addr ? route(opt.addr) : null;
  if (r) {
    c.strokeStyle = '#8FC3A4'; c.lineWidth = 5; c.beginPath(); r.pts.forEach((p,i) => i ? c.lineTo(X(p.x),Y(p.y)) : c.moveTo(X(p.x),Y(p.y))); c.stroke();
    if (opt.prog > 0) { c.strokeStyle = '#14633B'; c.beginPath(); let want = r.len*opt.prog; c.moveTo(X(r.pts[0].x),Y(r.pts[0].y));
      for (let i = 1; i < r.pts.length && want > 0; i++) { const a = r.pts[i-1], b = r.pts[i], d = Math.hypot(b.x-a.x,b.y-a.y), f = d ? Math.min(1,want/d) : 0; c.lineTo(X(a.x+(b.x-a.x)*f), Y(a.y+(b.y-a.y)*f)); want -= d; } c.stroke(); }
  }
  c.font = '600 11px Figtree, system-ui, sans-serif'; c.textBaseline = 'top';
  AREA_IDS.forEach(id => { const n = NODES[id], live = s.areas[id], sel = opt.area === id;
    c.fillStyle = sel ? '#14633B' : live ? '#5B6A62' : '#A9B4AC'; c.beginPath(); c.arc(X(n.x),Y(n.y), sel ? 5 : 3.5, 0, 7); c.fill();
    const tw = c.measureText(n.name).width, tx = Math.max(4, Math.min(w-tw-4, X(n.x)-tw/2));
    c.fillStyle = sel ? '#0D4A2B' : live ? '#33443B' : '#98A49B'; c.fillText(n.name, tx, Y(n.y)+8); });
  const o = NODES.outlet, ox = X(o.x), oy = Y(o.y);
  c.fillStyle = '#CF2430'; c.beginPath(); c.roundRect ? c.roundRect(ox-13,oy-13,26,26,7) : c.rect(ox-13,oy-13,26,26); c.fill();
  c.fillStyle = '#fff'; c.font = '700 11px Figtree, system-ui, sans-serif'; c.textBaseline = 'middle'; c.textAlign = 'center'; c.fillText('PF', ox, oy+.5);
  c.fillStyle = '#8F1820'; c.font = '700 11px Figtree, system-ui, sans-serif'; c.textAlign = 'right'; c.fillText('Outlet', ox+13, oy-22); c.textAlign = 'left';
  const pin = opt.addr ? opt.addr.pin : opt.pin;
  if (pin) { const px = X(pin.x), py = Y(pin.y); c.fillStyle = 'rgba(17,32,26,.16)'; c.beginPath(); c.arc(px,py,13,0,7); c.fill();
    c.fillStyle = '#11201A'; c.beginPath(); c.arc(px,py,7,0,7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(px,py,2.6,0,7); c.fill(); }
  if (r && opt.rider) { const p = at(r, opt.prog || 0), rx = X(p.x), ry = Y(p.y), pulse = opt.anim ? (now()%1400)/1400 : 0;
    if (opt.anim) { c.fillStyle = 'rgba(20,99,59,' + (.28*(1-pulse)) + ')'; c.beginPath(); c.arc(rx,ry,9+pulse*12,0,7); c.fill(); }
    c.fillStyle = '#fff'; c.beginPath(); c.arc(rx,ry,10,0,7); c.fill(); c.fillStyle = '#14633B'; c.beginPath(); c.arc(rx,ry,7,0,7); c.fill(); }
  cv._xy = e => { const b = cv.getBoundingClientRect(); return {x:Math.max(0,Math.min(1,(e.clientX-b.left-pad)/(w-2*pad))), y:Math.max(0,Math.min(1,(e.clientY-b.top-18)/(h-44)))}; };
  return true;
}
function orderMap(o) { const i = idx(o.status), live = o.status === 'OUT_FOR_DELIVERY'; return {addr:o.addr, area:o.addr.area, prog:prog(o), rider:i >= 4 && i <= 8, anim:live && prog(o) < 1}; }
function nearestArea(p) { let best = null, bd = 9; AREA_IDS.forEach(id => { const d = Math.hypot(NODES[id].x-p.x, NODES[id].y-p.y); if (d < bd) { bd = d; best = id; } }); return {id:best, d:bd}; }

function fill(root) { const t = now();
  root.querySelectorAll('[data-cd]').forEach(n => { const left = Math.max(0, Math.ceil((+n.dataset.cd - t)/1000)); n.textContent = left >= 60 ? Math.floor(left/60) + ':' + String(left%60).padStart(2,'0') : left + ' s'; });
  root.querySelectorAll('[data-eta]').forEach(n => { const o = findO(n.dataset.eta); if (o) n.textContent = prog(o) >= 1 ? 'Arriving now' : 'About ' + eta(o) + ' min away'; }); }
/* ---------- live loop: timers, countdowns, map animation ---------- */
function run(mapFor) {
  let last = 0;
  const frame = () => {
    document.querySelectorAll('canvas.map').forEach(cv => { const o = mapFor(cv); if (!o) return; if (o.anim || !cv._ok || cv._w !== cv.clientWidth) { cv._ok = drawMap(cv, o); cv._w = cv.clientWidth; } });
    const t = now();
    if (t - last > 500) { last = t; tick(); fill(document); }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

/* ---------- small helpers ---------- */
const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const money = n => (n < 0 ? '−' : '') + '₹' + Math.abs(n).toLocaleString('en-IN');
const clock = t => new Date(t).toLocaleTimeString('en-IN', {hour:'numeric', minute:'2-digit'});
const ago = t => { const m = Math.round((now()-t)/60e3); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : Math.floor(m/60) + ' h ' + (m%60) + ' min ago'; };
const pill = (text, tone) => '<span class="pill ' + tone + '">' + esc(text) + '</span>';
const stPill = o => pill(ST[o.status][0], ST[o.status][1]);
const payPill = o => { const p = o.pay.status; if (p === 'PAID' && o.pay.test) return pill('Test payment · no money taken', 'warn'); return pill(p === 'PAID' ? 'Paid' : p === 'COLLECTED' ? 'Paid' : p === 'UNPAID' ? 'Not paid yet' : p === 'VERIFY' ? 'Checking payment' : p === 'REFUND_DUE' ? 'Refund in progress' : p === 'NONE' ? 'No payment' : p === 'KEPT' ? 'No refund' : 'Refunded', p === 'UNPAID' || p === 'VERIFY' || p === 'REFUND_DUE' ? 'warn' : p === 'REFUNDED' || p === 'NONE' || p === 'KEPT' ? 'mut' : 'ok'); };
function paint(root, html) {
  /* a payment QR is on screen and nothing changed: leave it alone, a repaint would throw the QR away */
  if (html.includes('data-cfqr') && root._pf === html && root.querySelector('[data-cfqr]')) return; root._pf = html;
  const a = document.activeElement, id = a && a.id && root.contains(a) ? a.id : null; let ss, se;
  if (id) { try { ss = a.selectionStart; se = a.selectionEnd; } catch (e) {} }
  const sc = {}; root.querySelectorAll('[data-scroll]').forEach(n => sc[n.dataset.scroll] = n.scrollTop);
  root.innerHTML = html;
  fill(root);
  root.querySelectorAll('[data-scroll]').forEach(n => { if (sc[n.dataset.scroll]) n.scrollTop = sc[n.dataset.scroll]; });
  if (id) { const n = document.getElementById(id); if (n) { n.focus({preventScroll:true}); try { n.setSelectionRange(ss, se); } catch (e) {} } }
}
const store = {get:lget, set:lset};
/* sign-up, loading and approval screens shared by all three apps */
let gateVals = {}, gateErr = '', gateBusy = false, gateCfg = null;
function gate(root, cfg) { gateCfg = cfg; const s = mem;
  const wrap = h => { paint(root, '<div class="gate"><img class="lg-st" src="../assets/brand/logo-520s.webp" width="520" height="714" alt="Pakka Fresh">' + h + '</div>'); return true; };
  if (s.error && !s.ready) return wrap('<p>' + esc(s.error) + '</p><button class="btn pri" data-gate="reload">Try again</button>');
  if (!s.ready) return wrap('<div class="spin"></div><p class="mut">Loading…</p>');
  if (!s.me) return wrap('<h1>' + esc(cfg.title) + '</h1><p class="mut">' + esc(cfg.sub) + '</p><div class="card stack" style="width:100%;text-align:left">' + cfg.fields.map(f => '<label class="field">' + esc(f.label) + '<input id="g-' + f.k + '" data-gate-f="' + f.k + '" value="' + esc(gateVals[f.k] || '') + '" ' + (f.k === 'phone' ? 'inputmode="numeric" maxlength="10" autocomplete="tel-national"' : f.k === 'name' ? 'autocomplete="name"' : '') + ' placeholder="' + esc(f.ph || '') + '"></label>').join('') + (gateErr ? '<div class="err" role="alert">' + esc(gateErr) + '</div>' : '') + '<button class="btn pri block" data-gate="go" ' + (gateBusy ? 'disabled' : '') + '>' + (gateBusy ? 'Please wait…' : esc(cfg.cta)) + '</button></div>' + (cfg.legal ? '<p class="small mut">' + cfg.legal + '</p>' : '') + (mem.live ? '' : '<p class="small mut">Demo mode. Data stays on this phone.</p>'));
  if (cfg.approval && !s.me.approved) return wrap('<h1>Waiting for approval</h1><p class="mut">' + esc(cfg.pending) + '</p><p class="small mut">Registered as ' + esc(s.me.name) + ' · ' + esc(s.me.phone) + '</p>');
  return false; }
document.addEventListener('input', e => { const k = e.target.dataset && e.target.dataset.gateF; if (k) { gateVals[k] = k === 'phone' ? e.target.value.replace(/\D/g,'') : e.target.value; if (k === 'phone') e.target.value = gateVals[k]; } });
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-gate]'); if (!b || !gateCfg) return;
  if (b.dataset.gate === 'reload') return location.reload();
  gateErr = ''; for (const f of gateCfg.fields) { const v = (gateVals[f.k] || '').trim(); if (!v || (f.k === 'phone' && !/^\d{10}$/.test(v))) { gateErr = f.k === 'phone' ? 'Enter a 10 digit mobile number.' : 'Enter ' + f.label.toLowerCase() + '.'; break; } }
  if (gateErr) return emit();
  gateBusy = true; emit(); const p = {}; gateCfg.fields.forEach(f => p[f.k] = gateVals[f.k].trim()); p.phone = p.phone.replace(/(\d{5})/, '$1 ');
  act.register(p).then(r => { gateBusy = false; if (r === 'error') gateErr = 'Could not register. Check your internet and try again.'; emit(); }); });
function beep() { try { const C = window.AudioContext || window.webkitAudioContext, c = beep.c || (beep.c = new C()), o = c.createOscillator(), g = c.createGain(); o.frequency.value = 880; g.gain.setValueAtTime(.15, c.currentTime); g.gain.exponentialRampToValueAtTime(.001, c.currentTime + .5); o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + .5); } catch (e) {} }

/* a phone keeps an old page open for days. On coming back to it, look for a newer version of the site and load it, only when idle() says nothing would be lost */
function freshen(idle) {
  const V = /core\.js\?v=([\w-]+)/, mine = (V.exec((document.querySelector('script[src*="core.js?v="]') || {}).src) || [])[1]; let last = Date.now(), next = '';
  const go = () => { let was = ''; try { was = sessionStorage.getItem('pf.fresh'); if (was === next || !idle()) return; sessionStorage.setItem('pf.fresh', next); } catch (x) { return; } location.reload(); };
  const look = async () => { if (document.hidden || !mine) return; if (next) return go(); if (Date.now() - last < 60e3) return; last = Date.now();
    try { const r = await fetch(location.pathname, {cache:'reload'}); if (!r.ok) return; const v = (V.exec(await r.text()) || [])[1]; if (v && v !== mine) { next = v; go(); } } catch (x) {} };
  document.addEventListener('visibilitychange', look); addEventListener('pageshow', look); setInterval(look, 5*60e3);
}
/* on the pages that list the slots, today's one-day change is written next to the usual time */
document.addEventListener('DOMContentLoaded', () => { const x = (DAY_SLOT[dayIso(0)] || {})[2]; if (!x || !slotOpen(0, 2)) return;
  document.querySelectorAll('li').forEach(li => { if (/^\s*3:00 to 7:30 PM/.test(li.textContent)) li.insertAdjacentHTML('beforeend', '. <b>Today only:</b> order by ' + x.by + ', delivered by ' + x.label.split(' – ')[1]); }); });
window.PF = {GIFT, giftOf, allItems, giftNote, freshen, refundOf, LATE, noCancel, cancelLeft, cancelNote, CANCEL_LINE, GEO, OPENS, LAUNCH, BOOK_DAYS, DAYS, dayIso, dateLabel, calendar, pickleNote, dayTime, dayName, orderBy, gwOn, gwLive, gwTest, gwCall, payOn, payOpen, early, slotEnd, NODES, AREA_IDS, CATS, CATALOG, ITEM, UNITS, U, birds, pieces, wt, lineAmt, lineQty, rateTxt, amtOf, fees, minOrder, FEES0, SLOTS, CUTOFF, CUTOFF_LABEL, slotOf, slotOpen, inGrace, SUNDAY_CATS, soon, seaNote, sunOnly, sunOpen, sunNext, noRate, isPickle, pickleDate, PICKLE_NOTE, canSell, dayFits, limitOf, soldOn, leftOn, maxQty, soldNote, soldTag, soldNext, soldDay, soldAway, GATEWAYS, METHODS, FLOW, ST, idx, ACCEPT_MS, OFFER_MS, RIDER_FEE, live:!!CFG,
  start, signedIn:() => drv.signedIn(), quick:() => drv.quick(), get, refresh:async () => { if (drv.refresh) await drv.refresh(); }, reset:() => drv.reset(), fromGps, act, bill, find:findO, route, prog, eta, drawMap, orderMap, nearestArea, run, riderStats,
  gate, beep, esc, authMsg, login:CFG ? live.login : null, money, clock, ago, pill, stPill, payPill, paint, local:store, busy:rid => busy(mem, rid), setLocalRider:id => { lset('pf.rider', id); if (!CFG) local.apply(); }};
})();
