/* Printed bill for the counter's receipt printer (TVS or any 80 mm / 58 mm thermal printer installed on this computer).
   One bill per order, for the customer's box. Used by the dashboard only. */
(() => {
'use strict';
const {esc, money} = PF, get = () => Object.assign({w:80, auto:false}, PF.local.get('pf.printer', {})), set = p => PF.local.set('pf.printer', Object.assign(get(), p));
const when = t => new Date(t).toLocaleString('en-IN', {day:'2-digit', month:'short', year:'numeric', hour:'numeric', minute:'2-digit'});
/* 'Tomorrow, Wed, 23 Dec' was true when the order was placed; on paper only the date is */
const day = o => o.slot.day.replace(/^(Today|Tomorrow), /, '');
const paid = o => { const p = o.pay; return p.test ? 'TEST PAYMENT - NO MONEY TAKEN' : ({PAID:'PAID', COLLECTED:'PAID', REFUNDED:'REFUNDED', KEPT:'CANCELLED, NO REFUND', REFUND_DUE:'REFUND PENDING'})[p.status] || 'NOT PAID'; };
/* the typed address often ends with the area already; do not print it twice */
const has = (line, area) => String(line || '').toLowerCase().includes(area.toLowerCase());
function copy(o) {
  const B = window.PF_BIZ || {}, a = PF.NODES[o.addr.area], b = o.bill, walk = o.src === 'walkin';
  return `<section><div class="c"><h1>${esc(B.legalName || 'Pakka Fresh')}</h1><div>Cut fresh. Never frozen.</div><div>${esc(B.phone || '')} | pakkafresh.com</div>${B.fssai ? `<div>FSSAI ${esc(B.fssai)}</div>` : ''}${B.gstin ? `<div>GSTIN ${esc(B.gstin)}</div>` : ''}</div>
  <hr><div class="c"><div>Order ID</div><div class="id">${esc(o.id)}</div><div>${esc(when(o.created))}</div></div><hr>
  <div class="nm">${esc(o.addr.name)}</div>${o.addr.phone ? `<div>${esc(o.addr.phone)}</div>` : ''}${walk ? '' : `<div>${esc(o.addr.line)}${a && !has(o.addr.line, a.name) ? ', ' + esc(a.name) : ''}</div>${o.addr.landmark ? `<div>Landmark: ${esc(o.addr.landmark)}</div>` : ''}<div><b>Delivery: ${esc(day(o))}, ${esc(o.slot.label)}</b></div>`}<hr>
  <table>${PF.allItems(o).map(i => `<tr><td><b>${esc(i.name)}</b><br>${esc(PF.lineQty(i))}${i.rate ? ' x ' + PF.rateTxt(i.id, i.rate) : ''}</td><td>${money(PF.lineAmt(i))}</td></tr>`).join('')}</table><hr>
  <table><tr><td>Items</td><td>${money(b.items)}</td></tr>${walk ? '' : `<tr><td>Delivery</td><td>${b.delivery ? money(b.delivery) : 'Free'}</td></tr>`}${b.handling ? `<tr><td>Handling</td><td>${money(b.handling)}</td></tr>` : ''}${b.discount ? `<tr><td>Discount</td><td>-${money(b.discount)}</td></tr>` : ''}<tr class="t"><td>TOTAL</td><td>${money(b.total)}</td></tr></table>
  <div class="tag">${esc(paid(o))}</div><div>${esc(o.pay.label || '')}${o.pay.ref || o.pay.txn ? '<br>Ref: ' + esc(o.pay.ref || o.pay.txn) : ''}</div>${o.note ? `<div>Note: ${esc(o.note)}</div>` : ''}<hr>
  <div class="c ty">Thank you for ordering!</div></section>`;
}
function html(o, cfg) { cfg = Object.assign(get(), cfg); const w = +cfg.w === 58 ? 58 : 80, body = w === 58 ? 48 : 72;
  return `<!doctype html><html><head><meta charset="utf-8"><title>${esc(o.id)}</title><style>@page{size:${w}mm ${cfg.h || 200}mm;margin:0}*{box-sizing:border-box}html,body{margin:0;background:#fff}body{width:${w}mm;color:#000;font:${w === 58 ? 11 : 12.5}px/1.35 Arial,Helvetica,sans-serif}section{width:${body}mm;margin:0 auto;padding:3mm 0 6mm;break-inside:avoid;overflow-wrap:anywhere}h1{font-size:${w === 58 ? 19 : 23}px;margin:0;line-height:1.15}.c{text-align:center}.id{font-size:${w === 58 ? 23 : 30}px;font-weight:800;line-height:1.2}.tag{border:1.5px solid #000;text-align:center;font-weight:800;padding:3px 4px;margin:6px 0}.ty{font-size:1.15em;font-weight:800;padding-top:2px}.nm{font-size:1.2em;font-weight:800}hr{border:0;border-top:1px dashed #000;margin:6px 0}table{font:inherit;width:100%;border-collapse:collapse}td{padding:2px 0;vertical-align:top}td:last-child{text-align:right;white-space:nowrap;padding-left:6px}.t td{font-size:1.45em;font-weight:800;border-top:1.5px solid #000;padding-top:4px}</style></head><body>${copy(o)}</body></html>`; }
/* paper length follows the bill, so the roll is not wasted */
function print(o, cfg) { return new Promise(ok => { const old = document.getElementById('pf-print'); if (old) old.remove();
  const f = document.createElement('iframe'); f.id = 'pf-print'; f.setAttribute('aria-hidden', 'true'); f.style.cssText = 'position:fixed;left:-9999px;top:0;width:400px;height:1200px;border:0'; document.body.appendChild(f);
  const D = f.contentDocument; D.open(); D.write(html(o, cfg)); D.close();
  setTimeout(() => { try { const mm = Math.ceil(Math.max(...[...D.querySelectorAll('section')].map(s => s.getBoundingClientRect().height)) / 96 * 25.4) + 8, st = D.querySelector('style'); st.textContent = st.textContent.replace(/(@page\{size:\d+mm )\d+mm/, '$1' + mm + 'mm'); if (window.PFAndroid && window.PFAndroid.print) { window.PFAndroid.print('<!doctype html>' + D.documentElement.outerHTML, o.id, +Object.assign(get(), cfg).w === 58 ? 58 : 80, mm); return ok(true); } f.contentWindow.focus(); f.contentWindow.print(); f.blur(); window.focus(); ok(true); } catch (e) { console.error(e); ok(false); } }, 150); }); }
/* the same bill as a WhatsApp message */
const text = o => `*Pakka Fresh bill*\nOrder ID: *${o.id}*\n${when(o.created)}\n\n${PF.allItems(o).map(i => `${PF.lineQty(i)} ${i.name}: ${money(PF.lineAmt(i))}`).join('\n')}\n\nItems: ${money(o.bill.items)}\nDelivery: ${o.bill.delivery ? money(o.bill.delivery) : 'Free'}${o.bill.handling ? `\nHandling: ${money(o.bill.handling)}` : ''}${o.bill.discount ? `\nDiscount: -${money(o.bill.discount)}` : ''}\n*Total: ${money(o.bill.total)}* (${paid(o)}${o.pay.ref ? ', ref ' + o.pay.ref : ''})\n\nDelivery: ${day(o)}, ${o.slot.label}\nThe bill on your box has the same order ID. Thank you!`;
const sample = () => { const s = PF.get(), items = [['chicken-curry-skinless',1000],['eggs-farm',12]].map(([id, q]) => ({id, name:PF.ITEM[id].name, sell:PF.ITEM[id].sell, qty:q, wt:PF.U(id).fmt(q), rate:s.items[id].price, amt:PF.amtOf(s, id, q)})), it = items.reduce((n, i) => n + i.amt, 0), f = PF.fees(s, it);
  return {id:'PF-00000000', created:Date.now(), items, bill:{items:it, delivery:f.delivery, handling:f.handling, discount:0, total:it + f.delivery + f.handling}, addr:{name:'TEST BILL', phone:'', area:'gachibowli', line:'Flat 302, Sample Residency', landmark:''}, slot:{day:'Today', label:PF.SLOTS[1]}, pay:{status:'NONE', label:'This is only a printer test', test:false}}; };
window.PFPrint = {get, set, html, print, text, sample};
})();
