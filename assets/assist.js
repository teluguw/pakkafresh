/* Pakka Fresh order assistant. Free: fixed rules in the visitor's browser, no AI service, nothing typed here is sent anywhere.
   The page gives it window.PFShop: rates and cart. Until it is approved, only a visit with ?assist=1 loads it. */
(function (root) {
'use strict';
const NUM = {one:1,two:2,three:3,four:4,five:5,six:6,ten:10,twelve:12,dozen:12,thirty:30,oka:1,okati:1,rendu:2,moodu:3,mudu:3,nalugu:4,aidu:5,aaru:6,padi:10,'ఒక':1,'ఒకటి':1,'రెండు':2,'మూడు':3,'నాలుగు':4,'ఐదు':5,'ఆరు':6,'పది':10,'పన్నెండు':12,'డజను':12,'డజన్':12};
const HALF = 'half|hf|haaf|ara|aara|హాఫ్|అర', QUART = 'quarter|pavu|paavu|పావు', KG = 'kgs?|kilos?|kilograms?|kejis?|కేజీలు|కేజీల|కేజీ|కిలోలు|కిలోల|కిలో', GR = 'grams?|gms?|gm|g|గ్రాములు|గ్రాముల|గ్రాము|గ్రా';
const words = Object.keys(NUM).sort((a, b) => b.length - a.length).join('|');
const E = '(?=$|[^a-z\\u0c00-\\u0c7f])', B = '(^|[^a-z0-9.\\u0c00-\\u0c7f])';
const QTY = [
  [new RegExp(B + '(?:(\\d+)|(' + words + '))\\s*(?:and|&|n)\\s*(?:a\\s*)?(?:' + HALF + ')\\s*(?:' + KG + ')?' + E, 'g'), m => ({g:((+m[2] || NUM[m[3]]) + .5) * 1000})],
  [new RegExp(B + '(?:okatinnara|okatin?nara|ఒకటిన్నర)\\s*(?:' + KG + ')?' + E, 'g'), () => ({g:1500})],
  [new RegExp(B + '(?:rendunnara|రెండున్నర)\\s*(?:' + KG + ')?' + E, 'g'), () => ({g:2500})],
  [new RegExp(B + '(\\d+(?:\\.\\d+)?|1/2|1/4|3/4)\\s*(?:' + KG + ')' + E, 'g'), m => ({g:(({'1/2':.5,'1/4':.25,'3/4':.75})[m[2]] || +m[2]) * 1000})],
  [new RegExp(B + '(\\d+)\\s*(?:' + GR + ')' + E, 'g'), m => ({g:+m[2]})],
  [new RegExp(B + '(?:a\\s+)?(?:' + HALF + ')\\s*(?:a\\s*)?(?:' + KG + ')?' + E, 'g'), () => ({g:500})],
  [new RegExp(B + '(?:a\\s+)?(?:' + QUART + ')\\s*(?:' + KG + ')?' + E, 'g'), () => ({g:250})],
  [new RegExp(B + '(' + words + ')\\s*(?:' + KG + ')' + E, 'g'), m => ({g:NUM[m[2]] * 1000})],
  [new RegExp(B + '(?:(\\d+)\\s*(?:dozens?|డజన్లు|డజన్|డజను))' + E, 'g'), m => ({n:+m[2] * 12})],
  [new RegExp(B + '(?:(\\d+(?:\\.\\d+)?)|(' + words + '))' + E, 'g'), m => ({n:+m[2] || NUM[m[3]]})]
];
const has = (t, re) => re.test(t);
const R = {
  pickle:/pickle|pachad|pachal|పచ్చ[డళ]/, gongura:/gongura|గోంగూర/, egg:/\begg|guddu|gudlu|గుడ్/, natu:/natu|naatu|nattu|country|desi|నాటు/, fish:/\bfish|chepa|rohu|katla|bocche|murrel|korameenu|korrameenu|pomfret|vanjaram|seer|చేప|కొర్రమీను|వంజరం|సీ ?ఫుడ్|sea ?food/, prawn:/prawn|shrimp|royya|రొయ్య/,
  mutton:/mutton|muttan|goat|\bmeka\b|meka mamsam|మటన్|మేక|పొట్టేలు/, chicken:/chicken|chiken|chikken|chickn|kodi|చికెన్|కోడి/,
  keema:/ke+ma|khe+ma|kima|mince|ఖీమా|కీమా/, liver:/\bliver|kaleji|karjam|లివర్|కాలేయ|కార్జం/, boti:/\bbott?[iy]e?\b|బోటి/, head:/talaka[iy]a?|\bhead\b|తలకాయ/, bones:/soup|bokka|బొక్క|సూప్|\bbones\b/, boneless:/bone ?less|without bone|no bone|బోన్.?లెస్|ఎముకలు లేకుండా/,
  noskin:/skin ?less|without skin|no skin|skin lekunda|స్కిన్.?లెస్|చర్మం లేకుండా/, skin:/with skin|skin tho|skinto|చర్మంతో|స్కిన్‌? ?తో/, leg:/drum ?stick|\blegs?\b|లెగ్|డ్రమ్/, wings:/wing|వింగ్స్/, curry:/curry|kura|కర్రీ|కూర/
};
/* one phrase -> an item id, or a question with choices, or a reason we cannot */
function match(t) {
  const m = has(t, R.mutton), nat = has(t, R.natu), pr = has(t, R.prawn), c = has(t, R.chicken);
  if (has(t, R.pickle)) { const k = m ? 'mutton' : pr ? 'prawns' : c ? 'chicken' : ''; if (!k) return {ask:'Which pickle?', of:['pickle-chicken-boneless', 'pickle-mutton-boneless', 'pickle-prawns-regular']};
    return {id:'pickle-' + k + '-' + (has(t, R.gongura) ? 'gongura' : k === 'prawns' ? 'regular' : 'boneless')}; }
  if (has(t, R.egg)) return {id:nat ? 'eggs-natu' : 'eggs-farm'};
  if (pr || has(t, R.fish)) return {sea:1};
  if (nat) return {id:'natu-curry-cut'};
  if (has(t, R.liver) && c && !m) return {no:'Chicken liver is not on our list now. We have mutton liver.', of:['mutton-liver']};
  if (has(t, R.keema)) return c && !m ? {id:'chicken-keema'} : m ? {id:'mutton-keema'} : {ask:'Which keema?', of:['chicken-keema', 'mutton-keema']};
  if (!c || m) { for (const [k, id] of [['liver', 'mutton-liver'], ['boti', 'mutton-boti'], ['head', 'mutton-head']]) if (has(t, R[k])) return {id};
    if (has(t, R.bones) && !has(t, R.boneless)) return {id:'mutton-soup-bones'}; }
  if (m) return has(t, R.boneless) ? {id:'mutton-boneless'} : has(t, R.curry) ? {id:'mutton-curry-cut'} : {ask:'Which mutton cut?', of:['mutton-curry-cut', 'mutton-boneless', 'mutton-keema']};
  if (has(t, R.wings)) return {id:'chicken-wings'};
  if (has(t, R.leg)) return {id:'chicken-drumsticks'};
  if (c && has(t, R.boneless)) return {id:'chicken-boneless'};
  if (has(t, R.noskin)) return {id:'chicken-curry-skinless'};
  if (has(t, R.skin)) return {id:'chicken-curry-cut'};
  if (c) return {ask:'Which chicken cut?', of:has(t, R.curry) ? ['chicken-curry-skinless', 'chicken-curry-cut'] : ['chicken-curry-skinless', 'chicken-curry-cut', 'chicken-boneless']};
  if (has(t, R.boneless)) return {ask:'Boneless chicken or mutton?', of:['chicken-boneless', 'mutton-boneless']};
  return null;
}
/* "1 kg skinless chicken, half kg mutton keema" -> [{q, m, t}] */
function parse(text) {
  let s = ' ' + String(text).toLowerCase().replace(/[\u200b-\u200d]/g, '').replace(/[౦-౯]/g, d => d.charCodeAt(0) - 0x0c66) + ' ';
  const qs = []; QTY.forEach(([re, f]) => { s = s.replace(re, (...a) => { qs.push(f(a)); return (a[1] || ' ') + ' ' + String.fromCharCode(0xe000 + qs.length - 1) + ' '; }); });
  const out = [];
  s.split(/[,;\n+]|\.(?=\s)|\s(?:and|also|plus|mariyu|inka|మరియు|ఇంకా)\s/).forEach(part => {
    const tk = part.split(/([\ue000-\ue0ff])/).map(x => x.trim()).filter(Boolean).map(x => /[\ue000-\ue0ff]/.test(x[0]) ? {q:qs[x.charCodeAt(0) - 0xe000]} : {t:x, m:match(x)}).filter(x => x.q || x.m);
    const first = tk.length && tk[0].q; let hold = null;
    tk.forEach(x => { if (x.q) { if (first || !out.length || !out[out.length - 1].open) hold = x.q; else { out[out.length - 1].q = x.q; out[out.length - 1].open = false; } } else { out.push({m:x.m, t:x.t, q:first ? hold : null, open:!first}); hold = null; } });
    if (first && hold && out.length && !out[out.length - 1].q) out[out.length - 1].q = hold;
    out.forEach(o => o.open = false);
  });
  return out;
}
/* how much of the item, in the shop's own unit: grams, 1000 per bird, or a count of eggs */
function amount(id, q, U) {
  const u = U(id); if (!q) return {v:u.def};
  let v, note = '';
  if (id === 'natu-curry-cut') { if (q.g) { v = Math.max(1, Math.round(q.g / 950)) * 1000; note = 'Natu kodi is sold as a whole bird, about 950 g after cleaning.'; } else v = Math.max(1, Math.round(q.n)) * 1000; }
  else if (id.startsWith('eggs-')) { v = q.n || u.def; const r = Math.max(6, Math.ceil(v / 6) * 6); if (r !== v) note = 'Eggs are sold in sixes.'; v = r; }
  else { const g = q.g || (q.n >= 50 ? q.n : q.n * 1000), r = Math.max(u.min, Math.round(g / u.step) * u.step); if (r !== g) note = 'Nearest pack is ' + u.fmt(r) + '.'; v = r; }
  if (v > u.max) { v = u.max; note = 'The most in one order is ' + u.fmt(u.max) + '. For more, use "Ask for a bulk rate" on this page.'; }
  return {v, note};
}
if (typeof module !== 'undefined') { module.exports = {parse, match, amount}; return; }

/* ---------- the chat box ---------- */
const P = root.PFShop, esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;'}[c]));
const st = document.createElement('style'); st.textContent = `
#asB{position:fixed;right:14px;bottom:calc(16px + env(safe-area-inset-bottom,0px));z-index:11;display:flex;align-items:center;gap:8px;min-height:50px;padding:0 18px 0 14px;border:0;border-radius:16px;background:#1f4a28;color:#fff;font-weight:700;font-size:15px;box-shadow:0 14px 28px -12px rgba(20,50,28,.8);transition:transform .2s}
#asB svg,#asS svg{width:22px;height:22px}#asB:active{transform:scale(.97)}
@media (max-width:859px){#asB.up{transform:translateY(-74px)}}
#asP{position:fixed;right:14px;bottom:14px;z-index:14;width:380px;max-width:calc(100vw - 28px);height:min(560px,calc(100dvh - 90px));display:flex;flex-direction:column;background:#faf7f2;border-radius:20px;overflow:hidden;box-shadow:0 30px 60px -20px rgba(30,20,10,.55)}
@media (max-width:859px){#asP{left:0;right:0;bottom:0;width:auto;max-width:none;height:min(76dvh,600px);border-radius:20px 20px 0 0}}
#asP[hidden]{display:none}
.asH{display:flex;align-items:center;gap:10px;padding:12px 8px 12px 18px;background:#1f4a28;color:#fff}.asH b{flex:1;font-size:16.5px;font-weight:700}.asH button{width:44px;height:44px;border:0;background:none;color:#fff;font-size:24px;border-radius:12px}
#asL{flex:1;overflow-y:auto;padding:16px;display:flex;flex-direction:column;gap:10px;overscroll-behavior:contain}
.asM{max-width:88%;align-self:flex-start;background:#fff;border:1px solid var(--line);border-radius:4px 14px 14px 14px;padding:10px 14px;font-size:15px;line-height:1.45}.asM.me{align-self:flex-end;background:#e4efe5;border-color:#cfe0d1;border-radius:14px 4px 14px 14px}
.asM ul{list-style:none;padding:0;margin:0}.asM li{display:flex;justify-content:space-between;gap:14px;padding:4px 0}.asM li b,.asM .tt b{white-space:nowrap}.asM .tt{display:flex;justify-content:space-between;border-top:1px solid var(--line);margin-top:6px;padding-top:8px;font-weight:700}.asM small{display:block;color:var(--mute);font-size:13px;margin-top:4px}
.asC{display:flex;flex-wrap:wrap;gap:8px}.asC button,.asC a{border:1.5px solid #2f6b3a;background:#fff;color:#1f4a28;border-radius:12px;min-height:44px;padding:6px 14px;font-weight:700;font-size:14.5px;text-decoration:none;display:inline-flex;align-items:center;text-align:left}.asC .go{background:var(--wine);border-color:var(--wine);color:#fff}
.asF{display:flex;gap:8px;padding:10px 12px calc(10px + env(safe-area-inset-bottom,0px));background:#fff;border-top:1px solid var(--line)}.asF input{flex:1;min-width:0;font:inherit;font-size:16px;border:1.5px solid var(--line);border-radius:12px;padding:0 14px;height:48px;background:#fff;color:inherit}.asF input:focus{outline:none;border-color:#2f6b3a}
#asS{flex:none;width:50px;border:0;border-radius:12px;background:var(--wine);color:#fff;display:grid;place-items:center}`; document.head.appendChild(st);
const w = document.createElement('div'); w.innerHTML = `<button id="asB" type="button" aria-expanded="false" aria-controls="asP"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M4 5h16v11H10l-4 4v-4H4z"/><path d="M8 9h8M8 12.300h5"/></svg>Type your order</button>
<section id="asP" role="dialog" aria-label="Order assistant" hidden><div class="asH"><b>Order assistant</b><button type="button" id="asX" aria-label="Close">&times;</button></div><div id="asL" role="log" aria-live="polite"></div><form class="asF"><input id="asI" autocomplete="off" enterkeyhint="send" maxlength="300" aria-label="Type your order" placeholder="1 kg skinless chicken"><button id="asS" aria-label="Send"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></form></section>`;
const [btn, pan] = w.children; document.body.append(btn, pan);
const $ = q => pan.querySelector(q), L = $('#asL'), I = $('#asI');
const put = n => { L.appendChild(n); L.scrollTop = L.scrollHeight; return n; };
const say = (h, me) => { const d = document.createElement('div'); d.className = 'asM' + (me ? ' me' : ''); d.innerHTML = h; return put(d); };
const chips = l => { const d = document.createElement('div'); d.className = 'asC'; l.forEach(([t, f, c]) => { const b = document.createElement(typeof f === 'string' ? 'a' : 'button'); b.textContent = t; if (c) b.className = c; if (typeof f === 'string') { b.href = f; if (/^http/.test(f)) { b.target = '_blank'; b.rel = 'noopener'; } } else { b.type = 'button'; b.onclick = () => f(d); } d.appendChild(b); }); return put(d); };
const nm = id => PF.ITEM[id].name, help = () => chips([['Call us', 'tel:+919059799938'], ['WhatsApp us', 'https://wa.me/919059799938']]);
const can = id => P.can(id), rate = id => PF.rateTxt(id, P.price(id));
function total(lead) { const c = P.cart(); if (!c.length) return; const B = P.bill();
  say(`${lead ? esc(lead) : ''}<ul>${c.map(([id, q]) => `<li><span>${esc(nm(id))}, ${PF.U(id).fmt(q)}</span><b>${PF.money(P.amt(id, q))}</b></li>`).join('')}</ul><div class="tt"><span>With delivery ${PF.money(B.d + B.h)}</span><b>${PF.money(B.t)}</b></div>${P.short() ? `<small>Minimum order is ${PF.money(PF.minOrder(P.state()))}. Add ${PF.money(P.short())} more.</small>` : ''}`);
  if (!P.short()) chips([['Choose slot and pay', () => { open(false); P.checkout(); }, 'go'], ['Clear cart', d => { d.remove(); P.cart().forEach(([id]) => P.set(id, 0)); say('Your cart is empty.'); }]]); }
function add(id, q) { if (!can(id)) { say(`${esc(nm(id))} is not available today.`); return false; }
  const a = amount(id, q, PF.U), now = (P.cart().find(c => c[0] === id) || [0, 0])[1], v = Math.min(PF.U(id).max, now + a.v); P.set(id, v); if (a.note) say(esc(a.note)); return true; }
/* asks one question at a time, then shows the cart */
let queue = [];
function next(did) { const x = queue.shift(); if (!x) { if (did) total('Added to your cart.'); return; }
  const m = x.m; if (m.no) say(esc(m.no)); else if (m.ask) say(esc(m.ask));
  const l = m.of.filter(can); if (!l.length) { say('That is not available today.'); return next(did); }
  chips(l.map(id => [`${nm(id)}, ${rate(id)}`, d => { d.remove(); say(esc(nm(id)), 1); next(add(id, x.q) || did); }]).concat([['Skip', d => { d.remove(); next(did); }]])); }
function slotLine() { const n = new Date(), t = n.getHours() * 60 + n.getMinutes(); let i = PF.CUTOFF.findIndex(c => t < c), d = 0; if (i < 0) { i = 0; d = 1; } return `Next delivery is ${d ? 'tomorrow' : 'today'}, ${PF.SLOTS[i]}. Order by ${PF.CUTOFF_LABEL[i]}.`; }
function reply(text) {
  const t = text.toLowerCase(), l = parse(text), items = l.filter(x => x.m);
  if (!P.ready()) return say("Today's rates are still loading. Try again in a few seconds.");
  if (/halal|jhatka|jatka|హలాల్|జట్కా/.test(t)) { say('Please ask our team directly about this.'); return help(); }
  if (/refund|cancel|complain|problem|\blate\b|not (?:received|delivered)|where is my|రద్దు/.test(t)) { say('For an order you already placed, tap "My orders" at the top, or talk to our team.'); return help(); }
  if (/bulk|function|party order|hostel|restaurant|cater/.test(t)) { say('For large orders we give a separate rate. Tap "Ask for a bulk rate" below the rate list, or talk to us.'); return help(); }
  const drop = /remove|delete|teesey|tiseyi|vaddu|వద్దు|తీసెయ్/.test(t);
  if (drop && items.length) { let k = 0; items.forEach(x => { const id = x.m.id || x.m.of && P.cart().map(c => c[0]).find(c => x.m.of.includes(c)); if (id && P.cart().some(c => c[0] === id)) { P.set(id, 0); k++; } }); say(k ? 'Removed.' : 'That is not in your cart.'); return total(); }
  if (items.length && /rate|price|cost|entha|how much|ధర|రేట|ఎంత/.test(t) && !l.some(x => x.q)) { const ids = [...new Set(items.flatMap(x => x.m.sea ? [] : x.m.id ? [x.m.id] : x.m.of))]; if (ids.length) { say("Today's rates:<ul>" + ids.map(id => `<li><span>${esc(nm(id))}</span><b>${can(id) ? rate(id) : 'Not available'}</b></li>`).join('') + '</ul>'); return chips(ids.filter(can).map(id => ['Add ' + nm(id), d => { d.remove(); if (add(id)) total('Added to your cart.'); }])); } }
  if (items.length) { if (items.some(x => x.m.sea)) say('Fish and prawns open in the first week of January.');
    let did = false; items.forEach(x => { if (x.m.id) did = add(x.m.id, x.q) || did; }); queue = items.filter(x => x.m.of); return next(did); }
  const ar = PF.AREA_IDS.find(k => t.replace(/\s/g, '').includes(PF.NODES[k].name.toLowerCase().replace(/\s/g, '')));
  if (ar) return say(P.area(ar) ? `Yes, we deliver to ${esc(PF.NODES[ar].name)}. ${slotLine()}` : `We do not deliver to ${esc(PF.NODES[ar].name)} yet.`);
  if (/area|deliver to|location|ekkad|ఎక్కడ|ఏరియా/.test(t)) return say('We deliver in ' + PF.AREA_IDS.filter(P.area).map(k => esc(PF.NODES[k].name)).join(', ') + '.');
  if (/charge|minimum|free delivery/.test(t)) { const f = PF.fees(P.state(), 1000); return say(`Delivery is ${PF.money(f.delivery)} on every order. The minimum order is ${PF.money(PF.minOrder(P.state()))}.`); }
  if (/slot|time|when|today|tomorrow|eppudu|ఎప్పుడు|టైం|deliver/.test(t)) return say(slotLine() + `<small>Slots every day: ${PF.SLOTS.join(', ')}. You can book up to 10 days ahead.</small>`);
  if (/pay|upi|cash|cod/.test(t)) return say('Pay online when you order: UPI, card or net banking. There is no cash on delivery.');
  if (/frozen|fresh|ఫ్రెష్/.test(t)) return say('Every order is cut after you book it, and never frozen.');
  if (/cart|total|bill/.test(t) && P.cart().length) return total();
  if (/^\s*(hi+|hello|hey|namaste|namaskaram|నమస్)/.test(t)) return say('Hello! Type what you need, with the weight. Example: 1 kg skinless chicken, half kg mutton keema.');
  say('Sorry, I did not understand that. Type the item and weight, like "1 kg mutton curry cut", or talk to our team.'); help();
}
let greeted = false;
function open(on) { pan.hidden = !on; btn.hidden = on; btn.setAttribute('aria-expanded', on); if (!on) return btn.focus({preventScroll:true});
  if (!greeted) { greeted = true; say('Tell me what you need and I will put it in your cart.<small lang="te">మీకు ఏం కావాలో టైప్ చేయండి. తెలుగులో కూడా రాయవచ్చు.</small>'); const ex = ['1 kg skinless chicken', 'Half kg mutton curry cut', 'నాటు కోడి ఒకటి', "Today's mutton rate"]; chips(ex.map(x => [x, d => { d.remove(); send(x); }])); }
  if (matchMedia('(min-width:860px)').matches) I.focus(); }
function send(v) { v = v.trim(); if (!v) return; queue = []; L.querySelectorAll('.asC').forEach(c => c.remove()); say(esc(v), 1); reply(v); }
btn.onclick = () => open(true); $('#asX').onclick = () => open(false);
pan.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); open(false); } });
$('form').onsubmit = e => { e.preventDefault(); const v = I.value; I.value = ''; send(v); };
const bar = document.getElementById('bar'), lift = () => btn.classList.toggle('up', !bar.hidden); new MutationObserver(lift).observe(bar, {attributes:true, attributeFilter:['hidden']}); lift();
})(typeof window === 'undefined' ? globalThis : window);
