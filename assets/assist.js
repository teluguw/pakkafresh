/* Pakka Fresh order assistant. Free: fixed rules in the visitor's browser, no AI service, nothing typed here is sent anywhere.
   Speaking uses the phone's or browser's own free speech-to-text (Google on Chrome, Apple on iPhone), only while the mic is on.
   The page gives it window.PFShop: rates and cart. Until it is approved, only a visit with ?assist=1 loads it. */
(function (root) {
'use strict';
const NUM = {one:1,two:2,three:3,four:4,five:5,six:6,ten:10,twelve:12,dozen:12,thirty:30,oka:1,okati:1,rendu:2,moodu:3,mudu:3,nalugu:4,aidu:5,aaru:6,padi:10,'ఒక':1,'ఒకటి':1,'రెండు':2,'మూడు':3,'నాలుగు':4,'ఐదు':5,'ఆరు':6,'పది':10,'పన్నెండు':12,'డజను':12,'డజన్':12,'వన్':1,'టూ':2,'త్రీ':3,'ఫోర్':4,'ఫైవ్':5,'సిక్స్':6,'టెన్':10,'ట్వెల్వ్':12,ek:1,paanch:5,panch:5,barah:12,'एक':1,'दो':2,'तीन':3,'चार':4,'पांच':5,'छह':6,'छः':6,'दस':10,'बारह':12,'दर्जन':12,'वन':1,'टू':2,'थ्री':3,'फोर':4,'फाइव':5};
const HALF = 'half|hf|haaf|ara|aara|aadha|aadhi|adha|adhi|హాఫ్|అర|आधा|आधी|हाफ', QUART = 'quarter|pavu|paavu|పావు|క్వార్టర్|pav|paav|पाव|क्वार्टर', KG = 'kgs?|kilos?|kilograms?|kejis?|కేజీలు|కేజీల|కేజీ|కెజి|కేజి|కిలోలు|కిలోల|కిలో|किलोग्राम|किलो|केजी', GR = 'grams?|gms?|gm|g|గ్రాములు|గ్రాముల|గ్రాము|ग्राम्स|ग्राम|గ్రామ్స్|గ్రామ్|గ్రా';
const words = Object.keys(NUM).sort((a, b) => b.length - a.length).join('|');
const E = '(?=$|[^a-z\\u0900-\\u097f\\u0c00-\\u0c7f])', B = '(^|[^a-z0-9.\\u0900-\\u097f\\u0c00-\\u0c7f])';
const QTY = [
  [new RegExp(B + '(?:(\\d+)|(' + words + '))\\s*(?:and|&|n)\\s*(?:a\\s*)?(?:' + HALF + ')\\s*(?:' + KG + ')?' + E, 'g'), m => ({g:((+m[2] || NUM[m[3]]) + .5) * 1000})],
  [new RegExp(B + '(?:okatinnara|okatin?nara|ఒకటిన్నర|dedh|deadh|डेढ)\\s*(?:' + KG + ')?' + E, 'g'), () => ({g:1500})],
  [new RegExp(B + '(?:rendunnara|రెండున్నర|dhai|ढाई)\\s*(?:' + KG + ')?' + E, 'g'), () => ({g:2500})],
  [new RegExp(B + '(\\d+(?:\\.\\d+)?|1/2|1/4|3/4)\\s*(?:' + KG + ')' + E, 'g'), m => ({g:(({'1/2':.5,'1/4':.25,'3/4':.75})[m[2]] || +m[2]) * 1000})],
  [new RegExp(B + '(\\d+)\\s*(?:' + GR + ')' + E, 'g'), m => ({g:+m[2]})],
  [new RegExp(B + '(?:a\\s+)?(?:' + HALF + ')\\s*(?:a\\s*)?(?:' + KG + ')?' + E, 'g'), () => ({g:500})],
  [new RegExp(B + '(?:a\\s+)?(?:' + QUART + ')\\s*(?:' + KG + ')?' + E, 'g'), () => ({g:250})],
  [new RegExp(B + '(' + words + ')\\s*(?:' + KG + ')' + E, 'g'), m => ({g:NUM[m[2]] * 1000})],
  [new RegExp(B + '(do|teen|char|chaar)\\s*(?:' + KG + ')' + E, 'g'), m => ({g:({do:2, teen:3, char:4, chaar:4})[m[2]] * 1000})],   /* Hindi do, teen, char only beside a weight: "do you have..." is English */
  [new RegExp(B + '(?:(\\d+)\\s*(?:dozens?|డజన్లు|డజన్|డజను))' + E, 'g'), m => ({n:+m[2] * 12})],
  [new RegExp(B + '(?:(\\d+(?:\\.\\d+)?)|(' + words + '))' + E, 'g'), m => ({n:+m[2] || NUM[m[3]]})]
];
const has = (t, re) => re.test(t);
const R = {
  pickle:/pickle|pachad|pachal|పచ్చ[డళ]|achaa?r|अचार|पिकल/, gongura:/gongura|గోంగూర|गोंगूर/, egg:/\begg|guddu|gudlu|గుడ్|ఎగ్|\banda\b|\bande\b|अंड|एग/, natu:/natu|naatu|nattu|country|desi|నాటు|देसी|देशी|नाटु|नाटू|कंट्री/, fish:/\bfish|chepa|rohu|katla|bocche|murrel|korameenu|korrameenu|pomfret|vanjaram|seer|చేప|కొర్రమీను|వంజరం|సీ ?ఫుడ్|sea ?food|mach+h?li|mach+hi|मछली|मच्छी|फिश/, prawn:/prawn|shrimp|royya|రొయ్య|jhinga|झींगा|प्रॉन/,
  mutton:/mutton|muttan|goat|\bmeka\b|meka mamsam|మటన|మేక|పొట్టేలు|gosht|bakr[ai]|मटन|गोश्त|बकर/, chicken:/chicken|chiken|chikken|chickn|kodi|చికెన|కోడి|murg|चिकन|मुर्ग/,
  keema:/ke+ma|khe+ma|kima|mince|kaima|ఖీమా|కీమా|ఖైమా|కైమా|कीमा|खीमा|कैमा/, liver:/\bliver|kaleji|karjam|లివర్|కాలేయ|కార్జం|कलेजी|लिवर/, boti:/\bbott?[iy]e?\b|బోట[ిీ]|बोटी/, head:/talaka[iy]a?|\bhead\b|తలకాయ|\bsiri\b|सिरी/, brain:/\bbrain|bh?eja|medadu|మెదడు|బ్రెయిన్|भेजा/, kidney:/kidney|gurda|కిడ్నీ|गुर्दा|किडनी/, paya:/\bpa+ya\b|trotter|పాయా|కాళ్లు|पाया/, bones:/soup|bokka|బొక్క|సూప్|\bbones\b|haddi|हड्डी|सूप/, boneless:/bone ?less|without bone|no bone|బోన్.?లెస్|ఎముకలు లేకుండా|bina haddi|बिना हड्डी|बोन ?ले?स/,
  noskin:/skin ?less|without skin|no skin|skin lekunda|స్కిన్.?లెస్|చర్మం లేకుండా|bina (?:skin|chamd[ai])|बिना (?:स्किन|चमड)|स्किन ?ले?स/, skin:/with skin|skin tho|skinto|చర్మంతో|స్కిన్‌? ?తో|skin (?:wala|ke sa+th)|(?:स्किन|चमडी) (?:वाला|वाली|के साथ)/, leg:/drum ?stick|\blegs?\b|లెగ్|డ్రమ్|लेग|ड्रम/, wings:/wing|వింగ్స్|विंग/, lolli:/lol+[iy] ?pop|lolipop|లాలీ? ?పాప్|లాలిపాప్|लॉ?ली ?पॉ?प/, biryani:/bir+[iy]+ani|biriyani|briyani|బిర్యాని|బిర్యానీ|बिरयानी/, curry:/curry|kura|కర్రీ|కూర|(?:^|\s)करी/
};
/* one phrase -> an item id, or a question with choices, or a reason we cannot */
function match(t) {
  const m = has(t, R.mutton), nat = has(t, R.natu), pr = has(t, R.prawn), c = has(t, R.chicken);
  if (has(t, R.pickle)) { const k = m ? 'mutton' : pr ? 'prawns' : c ? 'chicken' : ''; if (!k) return {ask:'Which pickle?', of:['pickle-chicken-boneless', 'pickle-mutton-boneless', 'pickle-prawns-regular']};
    if (k === 'chicken' && !has(t, R.gongura) && !has(t, R.boneless)) return /\bbones?\b|బోన్|ఎముక|haddi|हड्डी/.test(t) ? {id:'pickle-chicken-bone'} : {ask:'With bone or boneless?', of:['pickle-chicken-bone', 'pickle-chicken-boneless']};
    return {id:'pickle-' + k + '-' + (has(t, R.gongura) ? 'gongura' : k === 'prawns' ? 'regular' : 'boneless')}; }
  if (has(t, R.egg)) return {id:nat ? 'eggs-natu' : 'eggs-farm'};
  if (pr || has(t, R.fish)) return {sea:1};
  if (nat) return {id:'natu-curry-cut'};
  if (has(t, R.liver) && c && !m) return {no:'Chicken liver is not on our list now. We have mutton liver.', of:['mutton-liver']};
  if (has(t, R.keema)) return c && !m ? {id:'chicken-keema'} : m ? {id:'mutton-keema'} : {ask:'Which keema?', of:['chicken-keema', 'mutton-keema']};
  if (!c || m) { for (const [k, id] of [['liver', 'mutton-liver'], ['boti', 'mutton-boti'], ['head', 'mutton-head'], ['brain', 'mutton-brain'], ['kidney', 'mutton-kidney'], ['paya', 'mutton-paya']]) if (has(t, R[k])) return {id};
    if (has(t, R.bones) && !has(t, R.boneless)) return {id:'mutton-soup-bones'}; }
  if (m) return has(t, R.boneless) ? {id:'mutton-boneless'} : has(t, R.curry) ? {id:'mutton-curry-cut'} : {ask:'Which mutton cut?', of:['mutton-curry-cut', 'mutton-boneless', 'mutton-keema']};
  if (has(t, R.lolli)) return {id:'chicken-lollipop'};
  if (has(t, R.biryani) && !has(t, R.boneless)) return {id:'chicken-biryani-cut'};
  if (has(t, R.wings)) return {id:'chicken-wings'};
  if (has(t, R.leg)) return {id:'chicken-drumsticks'};
  if (c && has(t, R.boneless)) return {id:'chicken-boneless'};
  if (has(t, R.noskin)) return {id:'chicken-curry-skinless'};
  if (has(t, R.skin)) return {id:'chicken-curry-cut'};
  if (c) return {ask:'Which chicken cut?', of:has(t, R.curry) ? ['chicken-curry-skinless', 'chicken-curry-cut'] : ['chicken-curry-skinless', 'chicken-curry-cut', 'chicken-boneless']};
  if (has(t, R.boneless)) return {ask:'Boneless chicken or mutton?', of:['chicken-boneless', 'mutton-boneless']};
  return null;
}
const norm = x => String(x).toLowerCase().replace(/[\u200b-\u200d\u093c]/g, '').replace(/[\u0958-\u095e]/g, c => 'कखगजडढफ'['\u0958\u0959\u095a\u095b\u095c\u095d\u095e'.indexOf(c)]).replace(/ँ/g, 'ं').replace(/[౦-౯]/g, d => d.charCodeAt(0) - 0x0c66).replace(/[०-९]/g, d => d.charCodeAt(0) - 0x0966);
/* "1 kg skinless chicken, half kg mutton keema" -> [{q, m, t}] */
function parse(text) {
  let s = ' ' + norm(text) + ' ';
  const qs = []; QTY.forEach(([re, f]) => { s = s.replace(re, (...a) => { qs.push(f(a)); return (a[1] || ' ') + ' ' + String.fromCharCode(0xe000 + qs.length - 1) + ' '; }); });
  const out = [];
  s.split(/[,;\n+]|\.(?=\s)|\s(?:and|also|plus|mariyu|inka|aur|మరియు|ఇంకా|और|तथा)\s/).forEach(part => {
    const tk = part.split(/([\ue000-\ue0ff])/).map(x => x.trim()).filter(Boolean).map(x => /[\ue000-\ue0ff]/.test(x[0]) ? {q:qs[x.charCodeAt(0) - 0xe000]} : {t:x, m:match(x)}).filter(x => x.q || x.m);
    const first = tk.length && tk[0].q; let hold = null;
    tk.forEach(x => { if (x.q) { if (first || !out.length || !out[out.length - 1].open) hold = x.q; else { out[out.length - 1].q = x.q; out[out.length - 1].open = false; } } else { out.push({m:x.m, t:x.t, q:first ? hold : null, open:!first}); hold = null; } });
    if (first && hold && out.length && !out[out.length - 1].q) out[out.length - 1].q = hold;
    out.forEach(o => o.open = false);
  });
  return out;
}
function qtyOf(text) { const s = ' ' + norm(text).replace(/(^|\s)do(?=\s*$)/, '$12') + ' '; for (const [re, f] of QTY) { re.lastIndex = 0; const m = re.exec(s); if (m) return f(m); } return null; }
/* how much of the item, in the shop's own unit: grams, 1000 per bird, or a count of eggs */
function amount(id, q, U) {
  const u = U(id); if (!q) return {v:u.def}; if (q.v) return {v:q.v};
  let v, note = '';
  if (id === 'natu-curry-cut') { if (q.g) { v = Math.max(1, Math.round(q.g / 950)) * 1000; note = 'Natu kodi is sold as a whole bird, about 950 g after cleaning.'; } else v = Math.max(1, Math.round(q.n)) * 1000; }
  else if (id === 'mutton-brain' || id === 'mutton-paya') { if (q.g) { v = u.def; note = 'This is sold by the piece.'; } else v = Math.max(1, Math.round(q.n)) * 1000; }
  else if (id.startsWith('eggs-')) { v = q.n || u.def; const r = Math.max(6, Math.ceil(v / 6) * 6); if (r !== v) note = 'Eggs are sold in sixes.'; v = r; }
  else { const g = q.g || (q.n >= 50 ? q.n : q.n * 1000), r = Math.max(u.min, Math.round(g / u.step) * u.step); if (r !== g) note = 'Nearest pack is ' + u.fmt(r) + '.'; v = r; }
  if (v > u.max) { v = u.max; note = 'The most in one order is ' + u.fmt(u.max) + '. For more, use "Ask for a bulk rate" on this page.'; }
  return {v, note};
}
if (typeof module !== 'undefined') { module.exports = {parse, match, amount, qtyOf}; return; }

/* ---------- the chat box ---------- */
let lg = 0;   /* 0 English, 1 Telugu, 2 Hindi */
const tr = (en, te, hi) => [en, te, hi][lg];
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
#asO{flex:none;max-height:44%;overflow-y:auto;background:#fff;border-top:1px solid var(--line);padding:12px}#asO:empty{display:none}#asO:not(:empty)+.asG{border-top:0}
.asC{display:flex;flex-wrap:wrap;gap:8px}.asC[hidden]{display:none}.asG[hidden],#asV[hidden]{display:none}.asC button,.asC a{border:1.5px solid #2f6b3a;background:#fff;color:#1f4a28;border-radius:12px;min-height:44px;padding:6px 14px;font-weight:700;font-size:14.5px;text-decoration:none;display:inline-flex;align-items:center;text-align:left}.asC .go{background:var(--wine);border-color:var(--wine);color:#fff}
.asF{display:flex;gap:8px;padding:10px 12px calc(10px + env(safe-area-inset-bottom,0px));background:#fff;border-top:1px solid var(--line)}.asF input{flex:1;min-width:0;font:inherit;font-size:16px;border:1.5px solid var(--line);border-radius:12px;padding:0 14px;height:48px;background:#fff;color:inherit}.asF input:focus{outline:none;border-color:#2f6b3a}
#asV{flex:none;width:50px;height:48px;border:1.5px solid #2f6b3a;border-radius:12px;background:#fff;color:#1f4a28;display:grid;place-items:center}#asV svg{width:23px;height:23px}#asV.on{background:#1f4a28;color:#fff}
.asG{display:flex;align-items:center;gap:6px;padding:8px 12px 0;background:#fff;border-top:1px solid var(--line);font-size:13.5px;color:var(--mute)}.asG span{flex:1}.asG button{border:1px solid var(--line);background:#fff;border-radius:10px;min-height:42px;padding:0 13px;font-weight:700;font-size:14px;color:var(--ink)}.asG button[aria-pressed=true]{background:#e9f2ea;border-color:#2f6b3a;color:#1f4a28}.asG+.asF{border-top:0}
#asS{flex:none;width:50px;border:0;border-radius:12px;background:var(--wine);color:#fff;display:grid;place-items:center}`; document.head.appendChild(st);
const w = document.createElement('div'); w.innerHTML = `<button id="asB" type="button" aria-expanded="false" aria-controls="asP"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M4 5h16v11H10l-4 4v-4H4z"/><path d="M8 9h8M8 12.300h5"/></svg><span>Type your order</span></button>
<section id="asP" role="dialog" aria-label="Order assistant" hidden><div class="asH"><b>Order assistant</b><button type="button" id="asX" aria-label="Close">&times;</button></div><div id="asL" role="log" aria-live="polite"></div><div id="asO"></div><div class="asG" hidden><span id="asT">Speak in</span><button type="button" data-sl="te-IN" lang="te">తెలుగు</button><button type="button" data-sl="hi-IN" lang="hi">हिन्दी</button><button type="button" data-sl="en-IN">English</button></div><form class="asF"><input id="asI" autocomplete="off" enterkeyhint="send" maxlength="300" aria-label="Type your order" placeholder="1 kg skinless chicken"><button type="button" id="asV" aria-label="Speak your order" hidden><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0013 0M12 18v3"/></svg></button><button id="asS" aria-label="Send"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></form></section>`;
const [btn, pan] = w.children; document.body.append(btn, pan);
const $ = q => pan.querySelector(q), L = $('#asL'), I = $('#asI');
const put = n => { L.appendChild(n); L.scrollTop = L.scrollHeight; return n; };
const say = (h, me) => { const d = document.createElement('div'); d.className = 'asM' + (me ? ' me' : ''); d.innerHTML = h; return put(d); };
/* choices sit in a tray at the bottom, just above the typing box */
const O = $('#asO');
const chips = (l, log) => { const d = document.createElement('div'); d.className = 'asC'; l.forEach(([t, f, c]) => { const b = document.createElement(typeof f === 'string' ? 'a' : 'button'); b.textContent = t; if (c) b.className = c; if (typeof f === 'string') { b.href = f; if (/^http/.test(f)) { b.target = '_blank'; b.rel = 'noopener'; } } else { b.type = 'button'; b.onclick = () => f(d); } d.appendChild(b); }); if (log) return put(d); O.replaceChildren(d); L.scrollTop = L.scrollHeight; return d; };
const nm = id => lg === 1 && PF.ITEM[id].te || PF.ITEM[id].name, help = () => chips([['Call us', 'tel:+919059799938'], ['WhatsApp us', 'https://wa.me/919059799938']], 1);
const can = id => P.can(id), rate = id => PF.rateTxt(id, P.price(id));
function total(lead, quiet) { const c = P.cart(); if (!c.length) return; const B = P.bill();
  say(`${lead ? esc(lead) : ''}<ul>${c.map(([id, q]) => `<li><span>${esc(nm(id))}, ${PF.U(id).fmt(q).replace(' ', '\u00a0')}</span><b>${PF.money(P.amt(id, q))}</b></li>`).join('')}</ul><div class="tt"><span>${tr('With delivery', 'డెలివరీతో కలిపి', 'डिलीवरी सहित')} ${PF.money(B.d + B.h)}</span><b>${PF.money(B.t)}</b></div>${P.short() ? `<small>${tr('Minimum order', 'కనీస ఆర్డర్', 'न्यूनतम ऑर्डर')} ${PF.money(PF.minOrder(P.state()))}. ${tr('Add', 'ఇంకా కావాల్సింది', 'और जोड़ें')} ${PF.money(P.short())}</small>` : ''}`);
  if (!quiet) chips((P.short() ? [] : [[tr('Choose slot and pay', 'స్లాట్ ఎంచుకుని పే చేయండి', 'स्लॉट चुनें और पेमेंट करें'), () => { open(false); P.checkout(); }, 'go']]).concat([[tr('Clear cart', 'కార్ట్ ఖాళీ చేయండి', 'कार्ट खाली करें'), d => { d.remove(); P.cart().forEach(([id]) => { P.set(id, 0); P.note(PF.ITEM[id].name + ':'); }); job = null; queue = []; ready = []; say(tr('Your cart is empty.', 'మీ కార్ట్ ఖాళీగా ఉంది.', 'आपका कार्ट खाली है।')); }]])); }
function add(id, q) { if (!can(id)) { say(esc(nm(id)) + tr(' is not available today.', ' ఈరోజు అందుబాటులో లేదు.', ' आज उपलब्ध नहीं है।')); return false; }
  const a = amount(id, q, PF.U), now = (P.cart().find(c => c[0] === id) || [0, 0])[1], v = Math.min(PF.U(id).max, now + a.v); P.set(id, v); if (a.note) say(esc(a.note)); return true; }
let queue = [], job = null;
const ADDED = () => tr('Added to your cart.', 'మీ కార్ట్‌లో యాడ్ చేశాం.', 'आपके कार्ट में जोड़ दिया।');
/* The conversation. For each item: which cut, how much, piece size. It asks only what is not clear, adds the item, then "anything else?". One question at a time; each can be tapped, typed or spoken.
   job = {id, q, m, size, ask}: the item being talked about and the question now waiting for an answer. */
const SIZED = ['chicken-curry-cut', 'chicken-curry-skinless', 'mutton-curry-cut', 'natu-curry-cut'], PERSON = 250;   /* grams of meat for one person, for "how many people" */
const SIZES = [['Small', 'చిన్న ముక్కలు', 'छोटे पीस'], ['Medium', 'మీడియం ముక్కలు', 'मीडियम पीस'], ['Large', 'పెద్ద ముక్కలు', 'बड़े पीस']];
const pick = (l, f) => chips(l.map(([t, v, c]) => [t, d => { d.remove(); say(esc(t), 1); f(v); }, c]));
const noSkip = () => [tr('Skip', 'వద్దు', 'नहीं चाहिए'), null];
function next() { job = queue.shift() || null; if (job) return step(); ready.length ? addAll() : more(); }
function step() {
  const m = job.m;
  if (!job.id) {
    if (m.no) say(esc(m.no)); else say(esc(tr(m.ask, 'ఏది కావాలి?', 'कौन सा चाहिए?')));
    const l = m.of.filter(can); if (!l.length) { say(tr('That is not available today.', 'అది ఈరోజు అందుబాటులో లేదు.', 'यह आज उपलब्ध नहीं है।')); return next(); }
    job.ask = 'cut'; return pick(l.map(id => [`${nm(id)}, ${rate(id)}`, id]).concat([noSkip()]), id => { if (!id) return next(); job.id = id; step(); });
  }
  const id = job.id, u = PF.U(id);
  if (!can(id)) { say(esc(nm(id)) + tr(' is not available today.', ' ఈరోజు అందుబాటులో లేదు.', ' आज उपलब्ध नहीं है।')); return next(); }
  if (!job.q) {
    job.ask = 'qty'; const egg = id.startsWith('eggs-'), bird = PF.ITEM[id].sell === 'bird', piece = PF.ITEM[id].sell === 'piece', kg = !egg && !bird && !piece && !id.startsWith('pickle');
    say((egg ? tr('How many eggs do you need?', 'ఎన్ని గుడ్లు కావాలి?', 'कितने अंडे चाहिए?') : bird ? tr('How many birds do you need?', 'ఎన్ని కోళ్లు కావాలి?', 'कितनी मुर्गियां चाहिए?') : esc(nm(id)) + tr(': how much do you need?', ' ఎంత కావాలి?', ' कितना चाहिए?')) + `<small>${rate(id)}</small>`);
    const o = (kg ? [250, 500, 1000, 2000].filter(g => g >= u.min) : u.opts).map(v => [`${u.fmt(v)}, ${PF.money(P.amt(id, v))}`, {v}]);
    if (kg) o.push([tr('By number of people', 'ఎంత మందికో చెబుతాను', 'लोगों के हिसाब से'), 'people']);
    return pick(o.concat([noSkip()]), v => { if (!v) return next(); if (v === 'people') return people(); job.q = v; step(); });
  }
  const a = amount(id, job.q, PF.U); ready.push({id, v:a.v, note:a.note, size:SIZED.includes(id) ? job.size : ''}); next();
}
/* clear items go straight into the cart. last = what was just added, so "half kg" or "small pieces" said next corrects it */
let ready = [], last = null;
function addAll() { const l = ready; ready = []; l.forEach(r => { if (r.note) say(esc(r.note)); if (add(r.id, {v:r.v}) && r.size) P.note(`${PF.ITEM[r.id].name}: ${r.size} pieces`); }); last = l.length === 1 ? l[0] : null; more(true); }
const sizeOf = t => { const i = /small|chinna|chota|chhot|చిన్న|స్మాల్|छोट|स्मॉल/.test(t) ? 0 : /medium|మీడియం|मीडियम/.test(t) ? 1 : /\bbig\b|large|pedda|bad[ae]\b|పెద్ద|बड/.test(t) ? 2 : -1; return i < 0 ? '' : SIZES[i][0].toLowerCase(); };
function people() { job.ask = 'people'; say(tr('For how many people?', 'ఎంత మందికి?', 'कितने लोगों के लिए?')); pick([2, 4, 6, 8].map(n => [String(n), n]), forPeople); }
function forPeople(n) { const u = PF.U(job.id), v = Math.min(u.max, Math.max(u.min, Math.ceil(n * PERSON / u.step) * u.step)); say(tr(`For ${n} people, about ${u.fmt(v)} is enough (250 g each).`, `${n} మందికి సుమారు ${u.fmt(v)} సరిపోతుంది (ఒక్కొక్కరికి 250 g).`, `${n} लोगों के लिए लगभग ${u.fmt(v)} काफी है (हर एक को 250 g)।`)); job.q = {v}; step(); }
function more(added) { job = null; if (!P.cart().length) return say(tr('Okay. Tell me what you need.', 'సరే. ఏం కావాలో చెప్పండి.', 'ठीक है। क्या चाहिए, बताएं।')); total(added === true ? ADDED() : added ? added : tr('Your cart:', 'మీ కార్ట్:', 'आपका कार्ट:'), 1); job = {ask:'more'}; say(tr('Anything else?', 'ఇంకేమైనా కావాలా?', 'और कुछ चाहिए?'));
  const cats = P.cart().map(c => PF.ITEM[c[0]].cat), l = [['chicken', ['Chicken', 'చికెన్', 'चिकन']], ['mutton', ['Mutton', 'మటన్', 'मटन']], ['natu', ['Natu kodi', 'నాటు కోడి', 'देसी मुर्गी']], ['eggs', ['Eggs', 'గుడ్లు', 'अंडे']]].filter(x => !cats.includes(x[0])).slice(0, 3);
  pick((P.short() ? [] : [[tr('No, choose slot and pay', 'చాలు, స్లాట్ ఎంచుకుని పే చేస్తాను', 'बस, स्लॉट चुनकर पेमेंट'), 0, 'go']]).concat(l.map(x => [x[1][lg], x[0]])), k => { if (!k) return finish(); queue = [want({m:match(k === 'natu' ? 'natu kodi' : k)})]; next(); }); }
function finish() { job = null; if (P.short()) return more(); open(false); P.checkout(); }
const want = x => ({id:x.m.id, m:x.m, q:x.q, size:sizeOf(x.t || '')});
/* an answer typed or spoken instead of tapped. true = understood */
function answer(text, t, items) {
  const a = job.ask, q = qtyOf(text), no = /^\s*(no|nope|nothing|skip|enough|that'?s all|vaddu|chalu|bas|nahi|nahin|వద్దు|చాలు|లేదు|ఏం వద్దు|नहीं|बस|कुछ नहीं)(\s|[.!]|$)/.test(t);
  if (a === 'more') { const z = sizeOf(t); if (last && !items.length && (q || z) && P.cart().some(c => c[0] === last.id)) { if (q) { const x = amount(last.id, q, PF.U), was = P.cart().find(c => c[0] === last.id)[1]; if (x.note) say(esc(x.note)); P.set(last.id, was - last.v + x.v); last.v = x.v; } if (z && SIZED.includes(last.id)) P.note(`${PF.ITEM[last.id].name}: ${z} pieces`); more(tr('Updated', 'మార్చాం', 'बदल दिया') + (z ? ': ' + (lg ? SIZES.find(y => y[0].toLowerCase() === z)[lg] : z + ' pieces') : '') + '.'); return true; }
    if (no || /pay|checkout|slot|పే చే|पेमेंट/.test(t)) { finish(); return true; } if (/^\s*(yes|avunu|haan?|ha|అవును|కావాలి|हां)[\s.!]*$/.test(t)) { say(tr('Tell me what you need.', 'ఏం కావాలో చెప్పండి.', 'क्या चाहिए, बताएं।')); return true; } return false; }
  if (no) { next(); return true; }
  if (sizeOf(t)) job.size = sizeOf(t);
  if (a === 'cut') { const m = match(t) || {}, all = match(t + ' ' + (/^mutton/.test(job.m.of[0]) ? 'mutton' : job.m.of[0] === 'pickle-chicken-bone' ? 'chicken pickle' : /^pickle/.test(job.m.of[0]) ? 'pickle' : 'chicken')) || {}, id = m.id && job.m.of.some(o => o.split('-')[0] === m.id.split('-')[0]) ? m.id : all.id; if (id && items.length < 2) { job.id = id; if (q) job.q = q; step(); return true; } return false; }
  if (items.length && !(items.length === 1 && items[0].m.id === job.id)) return false;
  const n = q && q.n;
  const g = [/ఇద్దరి|ఇద్దరు|iddari/, /ముగ్గురి|ముగ్గురు|muggur/, /నలుగురి|నలుగురు|nalugur/, /ఐదుగురి|ఐదుగురు|aidugur/, /ఆరుగురి|ఆరుగురు|aarugur/].findIndex(r => r.test(t));
  if ((a === 'qty' || a === 'people') && g >= 0) { forPeople(g + 2); return true; }
  if ((a === 'qty' || a === 'people') && /people|person|member|mandi|మంది|log\b|लोग/.test(t) && n) { forPeople(Math.min(40, n)); return true; }
  if (a === 'people' && n) { forPeople(Math.min(40, n)); return true; }
  if (a === 'qty' && q) { job.q = q; step(); return true; }
  return false;
}
const again = () => { if (job && job.ask !== 'more') job.ask === 'people' ? people() : step(); };
function slotLine() { const n = new Date(), t = n.getHours() * 60 + n.getMinutes(); let i = PF.SLOTS.findIndex((x, k) => t < PF.slotOf(PF.dayIso(0), k).cut), d = 0; if (i < 0) { i = 0; d = 1; } const x = PF.slotOf(PF.dayIso(d), i), w = x.label, c = PF.inGrace(d, i) ? x.last : x.by; return tr(`Next delivery is ${d ? 'tomorrow' : 'today'}, ${w}. Order by ${c}.`, `తర్వాతి డెలివరీ ${d ? 'రేపు' : 'ఈరోజు'}, ${w}. ${c} లోపు ఆర్డర్ చేయండి.`, `अगली डिलीवरी ${d ? 'कल' : 'आज'}, ${w}. ${c} तक ऑर्डर करें।`); }
function reply(text) {
  const t = norm(text), l = parse(text), items = l.filter(x => x.m);
  if (!P.ready()) return say("Today's rates are still loading. Try again in a few seconds.");
  if (job && answer(text, t, items)) return;
  const back = () => again();
  if (/halal|jhatka|jatka|హలాల్|జట్కా|हलाल|झटका/.test(t)) { say(tr('Please ask our team directly about this.', 'దీని గురించి మా టీమ్‌ను నేరుగా అడగండి.', 'इसके बारे में हमारी टीम से सीधे पूछें।')); return help(); }
  if (/refund|cancel|complain|problem|\blate\b|not (?:received|delivered)|where is my|రద్దు|रद्द|कैंसिल|रिफंड|शिकायत/.test(t)) { say('For an order you already placed, tap "My orders" at the top, or talk to our team.'); return help(); }
  if (/bulk|function|party order|hostel|restaurant|cater/.test(t)) { say('For large orders we give a separate rate. Tap "Ask for a bulk rate" below the rate list, or talk to us.'); return help(); }
  const drop = /remove|delete|teesey|tiseyi|vaddu|వద్దు|తీసెయ్|\bhata|nikal|हटा|निकाल|नहीं चाहिए/.test(t);
  if (drop && items.length) { let k = 0; items.forEach(x => { const id = x.m.id || x.m.of && P.cart().map(c => c[0]).find(c => x.m.of.includes(c)); if (id && P.cart().some(c => c[0] === id)) { P.set(id, 0); P.note(PF.ITEM[id].name + ':'); k++; } }); say(k ? tr('Removed.', 'తీసేశాం.', 'हटा दिया।') : tr('That is not in your cart.', 'అది మీ కార్ట్‌లో లేదు.', 'यह आपके कार्ट में नहीं है।')); job = null; return more(); }
  if (items.length && /rate|price|cost|entha|how much|ధర|రేట|ఎంత|kitn|\bbhav\b|\bdaam\b|कितन|भाव|दाम|रेट|कीमत/.test(t) && !l.some(x => x.q)) { const ids = [...new Set(items.flatMap(x => x.m.sea ? [] : x.m.id ? [x.m.id] : x.m.of))]; if (ids.length) { say(tr("Today's rates:", 'ఈరోజు రేట్లు:', 'आज के रेट:') + '<ul>' + ids.map(id => `<li><span>${esc(nm(id))}</span><b>${can(id) ? rate(id) : 'Not available'}</b></li>`).join('') + '</ul>'); return chips(ids.filter(can).map(id => [tr('Add ', 'యాడ్: ', 'जोड़ें: ') + nm(id), d => { d.remove(); queue = [want({m:{id}})]; next(); }])); } }
  if (items.length) { if (items.some(x => x.m.sea)) say(tr('Fish and prawns open in the first week of January.', 'చేపలు, రొయ్యలు జనవరి మొదటి వారంలో ప్రారంభం.', 'मछली और झींगा जनवरी के पहले हफ्ते से मिलेंगे।'));
    const l2 = items.filter(x => !x.m.sea).map(want); if (!l2.length) return back();
    if (job && job.ask !== 'more') { queue = queue.concat(l2); return back(); }   /* finish the open question first */
    ready = []; queue = l2; return next(); }
  const ar = PF.AREA_IDS.find(k => t.replace(/\s/g, '').includes(PF.NODES[k].name.toLowerCase().replace(/\s/g, '')));
  if (ar) return say(P.area(ar) ? tr('Yes, we deliver to ', 'అవును, డెలివరీ ఉంది: ', 'हां, डिलीवरी है: ') + esc(PF.NODES[ar].name) + '. ' + slotLine() : `We do not deliver to ${esc(PF.NODES[ar].name)} yet.`);
  if (/area|deliver to|location|ekkad|ఎక్కడ|ఏరియా|\bkahan?\b|कहां|कहा|एरिया/.test(t)) return say(tr('We deliver in ', 'మా డెలివరీ ఏరియాలు: ', 'हमारे डिलीवरी एरिया: ') + PF.AREA_IDS.filter(P.area).map(k => esc(PF.NODES[k].name)).join(', ') + '.');
  if (/charge|minimum|free delivery/.test(t)) { const f = PF.fees(P.state(), 1000); return say(tr('Delivery on every order: ', 'ప్రతి ఆర్డర్‌కు డెలివరీ: ', 'हर ऑर्डर पर डिलीवरी: ') + PF.money(f.delivery) + '. ' + tr('Minimum order: ', 'కనీస ఆర్డర్: ', 'न्यूनतम ऑर्डर: ') + PF.money(PF.minOrder(P.state())) + '.'); }
  if (/slot|time|when|today|tomorrow|eppudu|ఎప్పుడు|టైం|deliver|డెలివరీ|\bkab\b|कब|टाइम|डिलीवरी/.test(t)) return say(slotLine() + `<small>${tr('Slots every day', 'రోజూ స్లాట్లు', 'रोज़ के स्लॉट')}: ${PF.SLOTS.join(', ')}. ${tr('You can book up to 10 days ahead.', '10 రోజుల ముందు వరకు బుక్ చేయవచ్చు.', '10 दिन पहले तक बुक कर सकते हैं।')}</small>`);
  if (/pay|upi|cash|cod/.test(t)) return say('Pay online when you order: UPI, card or net banking. There is no cash on delivery.');
  if (/frozen|fresh|ఫ్రెష్|फ्रेश|ताजा/.test(t)) return say('Every order is cut after you book it, and never frozen.');
  if (/cart|total|bill/.test(t) && P.cart().length) return total();
  if (/^\s*(hi+|hello|hey|namaste|namaskaram|నమస్|नमस्)/.test(t)) return say(tr('Hello! Say what you need, with the weight. Example: 1 kg skinless chicken, half kg mutton keema.', 'నమస్తే! ఏం కావాలో బరువుతో చెప్పండి. ఉదాహరణ: 1 కేజీ స్కిన్‌లెస్ చికెన్, అర కేజీ మటన్ ఖీమా.', 'नमस्ते! क्या चाहिए, वजन के साथ बताएं। जैसे: 1 किलो स्किनलेस चिकन, आधा किलो मटन कीमा।'));
  say(tr('Sorry, I did not understand that. Say the item and weight, like "1 kg mutton curry cut", or talk to our team.', 'క్షమించండి, అర్థం కాలేదు. "1 కేజీ మటన్ కర్రీ కట్" లాగా చెప్పండి, లేదా మా టీమ్‌తో మాట్లాడండి.', 'माफ कीजिए, समझ नहीं आया। "1 किलो मटन करी कट" की तरह बोलें, या हमारी टीम से बात करें।')); help();
}
let greeted = false;
function open(on) { if (!on) hush(); pan.hidden = !on; btn.hidden = on; btn.setAttribute('aria-expanded', on); if (!on) return btn.focus({preventScroll:true});
  if (!greeted) { greeted = true; say('Hello! What do you need today?<small lang="te">నమస్తే! ఈరోజు ఏం కావాలి?</small><small lang="hi">नमस्ते! आज क्या चाहिए?</small>'); }
  if (matchMedia('(min-width:860px)').matches) I.focus(); }
function send(v) { v = v.trim(); if (!v) return; lg = /[\u0c00-\u0c7f]/.test(v) ? 1 : /[\u0900-\u097f]/.test(v) ? 2 : job ? lg : 0; O.replaceChildren(); say(esc(v), 1); const n = L.children.length; reply(v); if (job && job.ask !== 'more' && !O.firstChild && L.children.length > n) again(); }
/* ---------- voice: shown only where the phone or browser can turn speech into text ---------- */
const SR = root.SpeechRecognition || root.webkitSpeechRecognition, mic = $('#asV'), IDLE = I.placeholder;
let rec = null, lang = 'te-IN'; try { lang = localStorage.getItem('pf.speak') || lang; } catch (e) {}
function hush() { if (rec) { const r = rec; rec = null; r.onresult = r.onerror = r.onend = null; try { r.abort(); } catch (e) {} } mic.classList.remove('on'); mic.setAttribute('aria-pressed', 'false'); I.placeholder = IDLE; }
const setLang = l => { lang = l; try { localStorage.setItem('pf.speak', l); } catch (e) {} pan.querySelectorAll('[data-sl]').forEach(b => b.setAttribute('aria-pressed', b.dataset.sl === l)); };
function listen() {
  if (rec) return hush();
  const r = rec = new SR(); let done = '', fail = ''; r.lang = lang; r.interimResults = true; r.continuous = false; r.maxAlternatives = 1;
  mic.classList.add('on'); mic.setAttribute('aria-pressed', 'true'); I.placeholder = {'te-IN':'వింటున్నాం, చెప్పండి', 'hi-IN':'सुन रहे हैं, बोलिए'}[lang] || 'Listening, speak now'; I.value = '';
  r.onresult = e => { let t = ''; done = ''; for (const x of e.results) { t += x[0].transcript; if (x.isFinal) done += x[0].transcript; } I.value = t; };
  r.onerror = e => { fail = e.error; };
  r.onend = () => { const v = (done || I.value).trim(); hush(); if (v) { I.value = ''; return send(v); }
    lg = {'te-IN':1, 'hi-IN':2}[lang] || 0; say(/not-allowed|service-not-allowed/.test(fail) ? tr('The mic is blocked. Allow the microphone for pakkafresh.com in your browser settings, or type your order.', 'మైక్ బ్లాక్ అయింది. బ్రౌజర్ సెట్టింగ్స్‌లో pakkafresh.com కి మైక్ అనుమతి ఇవ్వండి, లేదా టైప్ చేయండి.', 'माइक बंद है। ब्राउज़र सेटिंग में pakkafresh.com को माइक की अनुमति दें, या टाइप करें।') : fail === 'network' ? tr('Voice needs a better internet connection. Please type your order.', 'వాయిస్‌కి ఇంటర్నెట్ సరిగా లేదు. దయచేసి టైప్ చేయండి.', 'आवाज़ के लिए इंटरनेट ठीक नहीं है। कृपया टाइप करें।') : tr('I could not hear that. Tap the mic and try again, or type your order.', 'వినపడలేదు. మైక్ నొక్కి మళ్లీ చెప్పండి, లేదా టైప్ చేయండి.', 'सुनाई नहीं दिया। माइक दबाकर फिर बोलें, या टाइप करें।')); };
  try { r.start(); } catch (e) { hush(); say('Voice did not start. Please type your order.'); }
}
if (SR) { mic.hidden = false; $('.asG').hidden = false; btn.querySelector('span').textContent = 'Speak or type order'; mic.onclick = listen; pan.querySelectorAll('[data-sl]').forEach(b => b.onclick = () => { hush(); setLang(b.dataset.sl); }); setLang(lang); }
btn.onclick = () => open(true); $('#asX').onclick = () => open(false);
pan.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); open(false); } });
$('form').onsubmit = e => { e.preventDefault(); hush(); const v = I.value; I.value = ''; send(v); };
const bar = document.getElementById('bar'), lift = () => btn.classList.toggle('up', !bar.hidden); new MutationObserver(lift).observe(bar, {attributes:true, attributeFilter:['hidden']}); lift();
})(typeof window === 'undefined' ? globalThis : window);
