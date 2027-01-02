/* Pakka Fresh payment box and bill, shared by the website, the customer app and the dashboard.
   The owner fills in where money goes (UPI ID / bank / payment link) in the dashboard: Settings > Receive payments.
   UPI / bank / link: the customer pays, sends the reference, and the outlet checks the account before accepting.
   Cashfree (when connected in config.js): the customer pays in Cashfree's own window and the dashboard confirms it with Cashfree. */
(() => {
'use strict';
const {esc, money, act} = PF, st = {};
const S = id => st[id] || (st[id] = {tab:'', ref:'', err:'', busy:false, msg:''});
const css = document.createElement('style');
css.textContent = `.pfp{background:#fff;border:1px solid #DDE3DA;border-radius:18px;padding:18px;color:#1b211d;font-size:15.5px;line-height:1.45}.pfp *{box-sizing:border-box}
.pfp h3{font-family:inherit;font-weight:700;font-size:19px;line-height:1.25;margin:0;letter-spacing:0;text-transform:none;color:inherit}.pfp p{margin:6px 0 0}.pfp .q{color:#5b665f;font-size:14px}
.pfp .amt{font-size:32px;font-weight:800;margin:6px 0 2px;font-variant-numeric:tabular-nums}
.pfp .tb{display:flex;gap:8px;margin:14px 0 0}.pfp .tb button{flex:1;min-height:44px;border-radius:11px;border:1.5px solid #D3DAD0;background:#fff;font-weight:700;font-size:14.5px;color:inherit}.pfp .tb button.on{border-color:#14633B;background:#E3F0E7;color:#0D4A2B}
.pfp .qr{width:min(236px,72vw);margin:14px auto 6px;padding:8px;border:1px solid #DDE3DA;border-radius:14px;background:#fff}.pfp .qr svg{display:block;width:100%;height:auto}
.pfp .rw{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:9px 0;border-top:1px solid #E8ECE6}.pfp .rw b{overflow-wrap:anywhere}.pfp .rw small{display:block;color:#5b665f;font-size:13px}
.pfp .cp{flex:none;min-height:40px;padding:0 14px;border-radius:10px;border:1px solid #C6D0C4;background:#fff;font-weight:700;font-size:14px;color:inherit}
.pfp .go{display:flex;align-items:center;justify-content:center;width:100%;min-height:52px;margin-top:12px;border-radius:13px;border:0;background:#14633B;color:#fff;font-weight:700;font-size:16.5px;text-decoration:none}.pfp .go[disabled]{opacity:.55}.pfp .go.o{background:#fff;color:#14633B;border:1.5px solid #14633B}
.pfp .ap{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin:14px 0 4px}.pfp .ap button{min-height:42px;padding:0 14px;border:1px solid #D3DAD0;border-radius:99px;background:#F6F8F4;color:inherit;font-family:inherit;font-weight:700;font-size:14px}
.pfp .pl{margin:14px 0 0;border:1px solid #DDE3DA;border-radius:14px;overflow:hidden}.pfp .pl button{display:flex;align-items:center;justify-content:space-between;width:100%;min-height:58px;padding:8px 16px;border:0;border-top:1px solid #E8ECE6;background:#fff;color:inherit;font-family:inherit;font-size:16px;text-align:left}.pfp .pl button:first-child{border-top:0}.pfp .pl button:active{background:#F1F5EF}.pfp .pl small{display:block;color:#5b665f;font-size:13px}.pfp .pl i{font-style:normal;font-size:24px;color:#14633B}.pfp .sq{margin:14px 0 10px;padding:14px 10px 10px;border:1px solid #DDE3DA;border-radius:14px;text-align:center}.pfp .sqb{position:relative;width:246px;min-height:246px;margin:10px auto 6px;padding:7px;border:1px solid #DDE3DA;border-radius:14px;background:#fff}.pfp .sqb iframe{display:block}.pfp .sqt{position:absolute;inset:0;width:100%;height:100%;border:0;border-radius:14px;background:transparent}.pfp .sqn{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;min-height:230px;color:#5b665f;font-size:14px}
.pfp label{display:block;margin-top:16px;padding-top:14px;border-top:1px solid #E8ECE6;font-weight:700}.pfp input{display:block;width:100%;min-height:52px;margin-top:6px;border:1.5px solid #C6D0C4;border-radius:12px;padding:0 12px;font-family:inherit;font-weight:600;font-size:17px;background:#fff;color:inherit}
.pfp .nt{margin:12px 0 0;padding:12px 14px;border:1px solid #EBD6A6;border-radius:12px;background:#FAEFD8;font-size:15px}.pfp .nt b{display:block}
.pfp .er{color:#A01620;font-weight:600}.pfp.ok{background:#E3F0E7;border-color:#BFDCC9}.pfp.wt{background:#FAEFD8;border-color:#EBD6A6}.pfp.bad{background:#FBE7E8;border-color:#EBC3C6}
.pfb{position:fixed;inset:0;z-index:95;background:rgba(14,26,21,.5);overflow-y:auto;padding:20px 14px}.pfb>div{max-width:440px;margin:0 auto;background:#fff;color:#111;border-radius:16px;padding:22px;font:14.5px/1.5 system-ui,sans-serif}.pfb h2{font:800 22px/1.2 system-ui,sans-serif;margin:0;color:#111}.pfb .m{color:#555;font-size:13px}.pfb table{width:100%;border-collapse:collapse;margin:12px 0}.pfb td{padding:5px 0;vertical-align:top;border:0}.pfb td:last-child{text-align:right;white-space:nowrap}.pfb .t td{border-top:1.5px solid #111;font-weight:800;font-size:17px;padding-top:9px}.pfb hr{border:0;border-top:1px dashed #999;margin:12px 0}.pfb .bt{display:flex;gap:8px;margin-top:14px}.pfb .bt button{flex:1;min-height:46px;border-radius:11px;border:1px solid #C6D0C4;background:#fff;color:#111;font-weight:700}.pfb .bt .p{background:#14633B;border-color:#14633B;color:#fff}
.pfp .ownapp{display:flex;align-items:center;justify-content:space-between;min-height:62px;padding:8px 16px;border-top:1px solid #E8ECE6;color:inherit;text-decoration:none;font-size:17px}.pfp .ownapp:first-child{border-top:0}.pfp .ownapp:active{background:#F1F5EF}.pfp .paidbox{margin-top:14px;padding:14px;border-radius:14px;background:#E3F0E7}
@media print{body>*:not(.pfb){display:none!important}.pfb{position:static;background:none;padding:0;overflow:visible}.pfb .bt{display:none}html,body{height:auto!important;overflow:visible!important}}`;
document.head.appendChild(css);
const wv = /; wv\)/.test(navigator.userAgent), phone = /Android|iPhone|iPad/i.test(navigator.userAgent);
const upiUrl = (t, amt, note) => 'upi://pay?pa=' + encodeURIComponent(t.upi).replace('%40', '@') + '&pn=' + encodeURIComponent(t.name || 'Pakka Fresh') + '&am=' + Number(amt).toFixed(2) + '&cu=INR&tn=' + encodeURIComponent(note);
function qr(text) { const q = qrcode(0, 'M'); q.addData(text); q.make(); return q; }
const qrSvg = text => qr(text).createSvgTag({cellSize:4, margin:8, scalable:true});
const phoneTxt = () => (window.PF_BIZ && window.PF_BIZ.phone) || '+91 90597 99938';
const row = (label, v) => `<div class="rw"><div><small>${label}</small><b>${esc(v)}</b></div><button type="button" class="cp" data-pfp="copy" data-v="${esc(v)}">Copy</button></div>`;
const tabs = t => [PF.gwOn(PF.get()) && ['cashfree','Pay online'], t.on && t.upi && ['upi','UPI'], t.on && t.bank && t.bank.acc && t.bank.ifsc && ['bank','Bank transfer'], t.on && t.link && ['link','Payment link']].filter(Boolean);
/* Cashfree refused this order: the customer pays straight to the outlet's own UPI ID (dashboard first, else backupUpi in config.js).
   No reference number is asked for. A UPI app opened from a website reports nothing back, so the customer taps once to say it is paid and the outlet checks its account before accepting */
const ownTo = () => { const t = PF.get().settings.payTo || {}, u = t.upi || (window.PF_PAY || {}).backupUpi; return t.on && u ? {upi:u, name:t.upi ? t.name : ''} : null; };
const UPI_APPS = [['Google Pay','gpay://upi/pay?','com.google.android.apps.nbu.paisa.user'],['PhonePe','phonepe://pay?','com.phonepe.app'],['Paytm','paytmmp://pay?','net.one97.paytm']];
const android = /Android/i.test(navigator.userAgent);
const appLink = (u, a) => { const q = u.slice(u.indexOf('?') + 1); return android ? 'intent://pay?' + q + '#Intent;scheme=upi;package=' + a[2] + ';end' : a[1] + q; };
/* the note at the top of the payment box: use the scanner below when the other ways to pay fail */
const scanNote = `<div class="nt" role="note"><b>Payment not working?</b>Scan the QR below and pay. We will confirm your order.</div>`;
function ownHtml(o, x, t, amt) {
  const u = upiUrl(t, o.bill.total, o.id), can = phone && !wv, link = (h, n, s) => `<a class="ownapp" data-pfp="ownapp" href="${esc(h)}"><span><b>${n}</b><small>${s}</small></span><i aria-hidden="true">›</i></a>`;
  const paid = `<div class="paidbox"><b>Finished paying?</b><p class="q">Tap once so we can confirm your order. Nothing to type.</p>${x.err ? `<p class="er" role="alert">${esc(x.err)}</p>` : ''}<button type="button" class="go" data-pfp="ownpaid" ${x.busy ? 'disabled' : ''}>${x.busy ? 'Sending…' : 'I have paid ' + amt}</button></div>`;
  return `<h3>Pay to confirm your order</h3><div class="amt">${amt}</div><p class="q">Order ${esc(o.id)}. We start on it only after your payment reaches us.</p>${scanNote}
    ${o.pay.rejected ? `<p class="er" role="alert">We could not find your payment of ${amt}. If money left your account, call ${esc(phoneTxt())} and do not pay again.</p>` : ''}
    ${can ? `<div class="pl" role="group" aria-label="Pay with a UPI app">${UPI_APPS.map(a => link(appLink(u, a), a[0], 'Opens with ' + amt + ' filled in')).join('')}${link(u, 'Other UPI app', 'BHIM, Amazon Pay and more')}</div>` : ''}
    ${can ? paid : ''}
    <div style="margin-top:14px">${can ? '<p class="q">App did not open, or it refused the payment? Copy this and pay inside your UPI app.</p>' : ''}${row('UPI ID', t.upi)}${row('Amount', Number(o.bill.total).toFixed(2))}</div>
    <div class="qr" role="img" aria-label="UPI QR code for ${amt}">${qrSvg(u)}</div><p class="q" style="text-align:center">${phone ? 'Or scan from another phone' : 'Scan with Google Pay, PhonePe, Paytm or any UPI app'}</p>${wv ? '<button type="button" class="go o" data-pfp="saveqr">Save the QR to pay from your gallery</button>' : ''}
    <p class="q" style="text-align:center">Your UPI app will show the account holder’s name, not Pakka Fresh.</p>
    ${can ? '' : paid}`;
}
function html(o) {
  const p = o.pay, x = S(o.id), wrap = (c, h) => `<div class="pfp ${c}" data-pay="${esc(o.id)}">${h}</div>`, amt = money(o.bill.total);
  if (p.status === 'VERIFY' && p.method === 'cashfree') return wrap('wt', `<h3>Confirming your payment</h3><p>We are confirming ${amt} with Cashfree. You do not need to do anything, and please do not pay again. This page updates by itself.</p>`);
  if (p.status === 'VERIFY') return wrap('wt', `<h3>Checking your payment</h3><p>We are matching ${amt}${p.ref ? ` (reference <b>${esc(p.ref)}</b>)` : ''} with our account. Please do not pay again. Your order is confirmed as soon as we find it, and this page updates by itself.</p>`);
  if (p.status === 'REFUND_DUE') return wrap('wt', `<h3>Refund in progress</h3><p>${p.unconfirmed ? 'We are checking your payment of ' + amt + '. If it reached us, we send it back.' : 'We are sending ' + money(PF.refundOf(o)) + ' back to you' + (PF.refundOf(o) < o.bill.total ? ', out of ' + amt + ' paid.' : '.')} Questions? Call ${esc(phoneTxt())}.</p>`);
  if (p.status === 'KEPT') return wrap('wt', `<h3>No refund on this order</h3><p>No refund applies under our refund policy. Questions? Call ${esc(phoneTxt())}.</p>`);
  if (p.status === 'REFUNDED' && !p.test) return wrap('ok', `<h3>Refund sent</h3><p>${money(PF.refundOf(o))} was sent back to you.${p.refundRef ? ' Reference <b>' + esc(p.refundRef) + '</b>.' : ''}</p>`);
  if ((p.status === 'PAID' || p.status === 'COLLECTED') && !p.test) return o.status === 'CANCELLED' ? '' : wrap('ok', `<h3>Payment received · ${amt}</h3><p>${esc(p.label)}${p.ref ? ' · ' + esc(p.ref) : ''}</p><button type="button" class="go o" data-pfp="bill">View your bill</button>`);
  if (o.status !== 'PAYMENT_PENDING') return '';
  const t = PF.get().settings.payTo || {};
  recheck(o);
  if (!PF.payOpen(o)) return wrap('bad', `<h3>This slot has closed</h3><p>Please do not pay for this order. Remove it and book a new slot. If you have already paid, call ${esc(phoneTxt())}.</p>`);
  if (PF.soldAway(o)) return wrap('bad', `<h3>Sold out</h3><p>An item in this order sold out for ${esc(o.slot.day)} before it was paid. Please do not pay for this order. Remove it and choose another date. If you have already paid, call ${esc(phoneTxt())}.</p>`);
  if (!PF.payOn(PF.get())) return wrap('wt', `<h3>Payment is not available right now</h3><p>Your order is saved. Try again in a while, or call ${esc(phoneTxt())}.</p>`);
  const own = x.down && ownTo(); if (own) return wrap('', ownHtml(o, x, own, amt));
  const tb = tabs(t), tab = tb.some(k => k[0] === x.tab) ? x.tab : tb[0][0], b = t.bank || {}, u = t.upi ? upiUrl(t, o.bill.total, o.id) : '';
  const how = tab === 'upi' ? `<div class="qr" role="img" aria-label="UPI QR code for ${amt}">${qrSvg(u)}</div><p class="q" style="text-align:center">Scan with Google Pay, PhonePe, Paytm or any UPI app</p>
      ${phone && !wv ? `<a class="go" href="${esc(u)}">Open a UPI app</a>` : ''}${phone ? `<button type="button" class="go o" data-pfp="saveqr">Save the QR to pay from your gallery</button>` : ''}<div style="margin-top:12px">${row('UPI ID', t.upi)}${t.name ? `<div class="rw"><div><small>Paying to</small><b>${esc(t.name)}</b></div></div>` : ''}</div>`
    : tab === 'bank' ? `<div style="margin-top:12px">${row('Account name', b.name || '')}${row('Account number', b.acc)}${row('IFSC', b.ifsc)}${b.bank ? `<div class="rw"><div><small>Bank</small><b>${esc(b.bank)}</b></div></div>` : ''}${row('Write this in the remarks', o.id)}</div>`
    : `<p class="q" style="margin-top:12px">Pay exactly ${amt} and write ${esc(o.id)} in the note.</p><a class="go" href="${esc(t.link)}" target="_blank" rel="noopener">Open the payment page</a>`;
  if (tab === 'cashfree') return wrap('', `<h3>Pay to confirm your order</h3><div class="amt">${amt}</div><p class="q">Order ${esc(o.id)}. We start on it only after your payment reaches us.</p>${x.noqr ? '' : scanNote}${PF.gwTest ? '<p class="er">Test mode: no real money is taken.</p>' : ''}
    ${tb.length > 1 ? `<div class="tb">${tb.map(k => `<button type="button" class="${k[0] === tab ? 'on' : ''}" data-pfp="tab" data-v="${k[0]}">${k[1]}</button>`).join('')}</div>` : ''}
    ${x.err ? `<p class="er" role="alert">${esc(x.err)}</p>` : ''}<button type="button" class="go" data-pfp="cashfree" ${x.busy ? 'disabled' : ''}>${x.busy ? 'Please wait…' : 'Pay ' + amt}</button><div data-cfmsg>${appNote(x)}</div><div class="pl" role="group" aria-label="Ways to pay"${phone && !wv ? ` data-cfapps="${esc(o.id)}"` : ''}>${[['PhonePe','UPI app','phonepe'],['Google Pay','UPI app','gpay'],['Paytm','UPI app','paytm'],['UPI ID','Type your UPI ID, or use any other UPI app'],['Cards','Credit or debit card'],['Net banking','All major banks']].map(n => `<button type="button" data-pfp="cashfree" ${n[2] ? `data-app="${n[2]}"` : ''} ${x.busy ? 'disabled' : ''}><span><b>${n[0]}</b><small>${n[1]}</small></span><i aria-hidden="true">›</i></button>`).join('')}</div>
    ${x.noqr ? '' : `<div class="sq"><b>Pay through QR scanner · ${amt}</b><div class="sqb"><div data-cfqr="${esc(o.id)}"></div>${phone ? `<button type="button" class="sqt" data-pfp="cashfree" aria-label="Open PhonePe, Google Pay or another UPI app"></button>` : ''}</div><p class="q">${phone ? 'Tap the QR to pay with PhonePe, Google Pay or Paytm on this phone, or scan it from another phone.' : 'Scan with PhonePe, Google Pay, Paytm or any UPI app. The amount is filled in.'}</p></div>`}<p class="q" style="text-align:center">Secured by Cashfree Payments</p>`);
  return wrap('', `<h3>Pay to confirm your order</h3><div class="amt">${amt}</div><p class="q">Order ${esc(o.id)}. We start on it only after your payment reaches us.</p>
    ${p.rejected ? `<p class="er" role="alert">We could not find a payment with reference ${esc(p.rejected)}. Check the number and send it again, or call ${esc(phoneTxt())}. Do not pay twice.</p>` : ''}
    ${tb.length > 1 ? `<div class="tb">${tb.map(k => `<button type="button" class="${k[0] === tab ? 'on' : ''}" data-pfp="tab" data-v="${k[0]}">${k[1]}</button>`).join('')}</div>` : ''}${how}
    <label>After paying, enter the ${tab === 'upi' ? '12-digit UTR / UPI transaction ID' : 'payment reference number'}<input id="ref-${esc(o.id)}" data-pfpref="1" ${tab === 'upi' ? 'inputmode="numeric" maxlength="12" placeholder="12 digits"' : 'maxlength="30" autocapitalize="characters" placeholder="Reference / UTR"'} autocomplete="off" value="${esc(x.ref)}"></label>
    <p class="q">${tab === 'upi' ? 'You will find it in the payment details of your UPI app.' : 'You will find it in the payment receipt.'}</p>${x.err ? `<p class="er" role="alert">${esc(x.err)}</p>` : ''}
    <button type="button" class="go" data-pfp="sent" data-how="${tab}" ${x.busy ? 'disabled' : ''}>${x.busy ? 'Sending…' : 'I have paid ' + amt}</button>`);
}
/* Cashfree: open its window, then ask our payment server whether the money really came */
const SAY = {state:'This order has changed. Refresh the page.', min:'This order is below the minimum order. Please remove it and add more items.', rate:'Rates changed after you placed this order. Please remove it and order again.', expired:'The payment window for this order has expired. Please remove it and order again.', offline:'Could not connect. Check your internet and try again.'};
const loadCf = () => window.Cashfree ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://sdk.cashfree.com/js/v3/cashfree.js'; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
/* paid outside Cashfree: ask the payment server to alert the outlet's devices. The order is already saved, so a failure here changes nothing for the customer */
const tell = id => { PF.gwCall('/said', id).catch(() => {}); };
async function settled(id) { const r = await PF.gwCall('/status', id); if (r.paid) await act.sentPayment(id, 'cashfree', r.ref || id); return r; }
async function payCf(id) {
  const x = S(id); if (x.busy) return; x.busy = true; x.err = ''; x.app = ''; x.run = null; repaint(id);
  try { const r = await PF.gwCall('/start', id);
    if (r.error === 'gateway') x.down = true;
    if (x.down && ownTo()) x.err = '';
    else if (r.error) x.err = SAY[r.error] || 'Payment could not be started. Please try again, or call ' + phoneTxt() + '.';
    else { let out = {}; if (!r.paid) { await loadCf(); out = await window.Cashfree({mode:r.mode}).checkout({paymentSessionId:r.session, /* phones: a full page, so the browser is free to open PhonePe, Google Pay or Paytm; Cashfree then brings the customer back to the order */ redirectTarget:phone && !wv ? '_self' : '_modal'}) || {}; }
      const s = await settled(id); if (!s.paid) x.err = s.error ? 'We could not check your payment yet. If money left your account, do not pay again: refresh this page in a minute.' : out.error || s.state === 'ACTIVE' ? 'The payment was not completed. If money left your account, do not pay again: refresh this page in a minute.' : 'The payment did not go through. Please try again.'; }
  } catch (e) { console.error(e); x.err = SAY.offline; }
  x.busy = false; repaint(id); }
/* Cashfree's own QR inside the payment box. It carries this order and its amount; the money is checked with Cashfree like any other payment */
const qrNote = (h, t, again) => { h.innerHTML = `<div class="sqn"><span>${t}</span>${again ? '<button type="button" class="cp" data-pfp="qragain" style="position:relative;z-index:1">Show the QR</button>' : ''}</div>`; };
const noQr = id => { S(id).noqr = true; repaint(id); };
async function mountQr(h) {
  const id = h.dataset.cfqr, on = () => h.isConnected; qrNote(h, 'Loading the QR…');
  try { const r = await PF.gwCall('/start', id); if (!on()) return; if (r.paid) return void settled(id); if (r.error === 'gateway') { S(id).down = true; return repaint(id); } if (r.error || !r.session) return noQr(id);
    await loadCf(); if (!on()) return; h.innerHTML = '<div></div>'; const box = h.firstChild; box.id = 'cfqr' + Date.now();
    const cf = window.Cashfree({mode:r.mode}), q = cf.create('upiQr', {values:{size:'230px'}});
    /* Cashfree refuses to draw the QR until its frame has said both ready and complete */
    const ready = new Promise((ok, no) => { Promise.all([new Promise(z => q.on('ready', z)), new Promise(z => q.on('complete', z))]).then(ok); q.on('loaderror', no); setTimeout(() => no(new Error('qr timeout')), 15000); });
    q.mount('#' + box.id); await ready; if (!on()) return;
    /* the customer pays on a phone, so also ask by ourselves every few seconds while the QR is on screen */
    let live = true; const from = Date.now(), end = from + 10*60e3; (async () => { while (live && on() && Date.now() < end) { await new Promise(z => setTimeout(z, Date.now() - from < 2*60e3 ? 5000 : 15000)); if (live && on() && !document.hidden && (await settled(id)).paid) return; } })();
    const out = await cf.pay({paymentMethod:q, paymentSessionId:r.session, returnUrl:location.origin + '/?paid=' + id, redirect:'if_required'}).catch(e => ({error:e}));
    const s = await settled(id); live = false; if (!s.paid && on()) { if (out && out.error) console.warn('qr', out.error); qrNote(h, 'This QR has closed. If money left your account, do not pay again: refresh this page in a minute.', true); }
  } catch (e) { console.error(e); if (on()) noQr(id); } }
/* Phones: PhonePe, Google Pay and Paytm open straight from their own button. Cashfree's button for each app is made ready out of sight as soon as the
   payment box shows, because a phone opens an app only right after the tap. Anything that fails falls back to Cashfree's own page. */
/* Cashfree covers the page with its own 'check your UPI app' screen, which has no way out when the app is not on the phone. Our own note says the same, so it stays hidden
   (cards and net banking open as a full page on phones and never use it) */
if (phone && !wv) css.textContent += 'iframe[name^="framemodal"]{display:none!important}';
const APPS = {phonepe:'PhonePe', gpay:'Google Pay', paytm:'Paytm'};
const appNote = x => !x.app ? '' : `<div class="sq" role="status" style="background:#E3F0E7;border-color:#BFDCC9"><b>${x.slow ? APPS[x.app] + ' did not open?' : 'Opening ' + APPS[x.app] + '…'}</b><p class="q">${x.slow ? 'It may not be on this phone. Choose another way to pay.' : 'Finish the payment there and come back here. This page updates by itself.'} If money left your account, do not pay again.</p>${x.slow ? '<button type="button" class="go o" data-pfp="cashfree">See all ways to pay</button>' : ''}</div>`;
const note = id => { const n = document.querySelector('.pfp[data-pay="' + id + '"] [data-cfmsg]'); if (n) { n.innerHTML = appNote(S(id)); if (n.firstChild) n.scrollIntoView({block:'nearest'}); } };
async function prepApps(id) {
  const x = S(id); if (x.apps) return; x.apps = {};
  try { const r = await PF.gwCall('/start', id); if (r.error === 'gateway') { x.down = true; repaint(id); } if (r.error || !r.session) return; await loadCf();
    const cf = window.Cashfree({mode:r.mode}), hold = document.createElement('div'); hold.setAttribute('aria-hidden', 'true'); hold.inert = true; hold.style.cssText = 'position:fixed;left:0;bottom:0;width:240px;height:60px;overflow:hidden;opacity:0;pointer-events:none;z-index:-1'; document.body.appendChild(hold);
    for (const k of Object.keys(APPS)) { const d = document.createElement('div'); d.id = 'cfapp-' + k + '-' + id; hold.appendChild(d);
      const c = cf.create('upiApp', {values:{upiApp:k, buttonText:APPS[k], buttonIcon:false}}); c.on('ready', () => { x.apps[k] = {cf, c, session:r.session}; }); c.on('loaderror', () => { delete x.apps[k]; }); c.mount('#' + d.id); }
  } catch (e) { console.warn('upi apps', e); } }
async function payApp(id, k) {
  const x = S(id), t = x.apps && x.apps[k]; if (x.busy) return; if (!t) return payCf(id);
  const run = x.run = {}; x.app = k; x.slow = false; x.err = ''; note(id); let left = false;
  const cur = () => x.run === run, away = () => { if (document.hidden) left = true; else if (left) settled(id).catch(() => {}); };
  document.addEventListener('visibilitychange', away); const slow = setTimeout(() => { if (cur() && !left) { x.slow = true; note(id); } }, 7000);
  (async () => { const from = Date.now(), end = from + 10*60e3; while (cur() && Date.now() < end) { await new Promise(z => setTimeout(z, Date.now() - from < 2*60e3 ? 4000 : 12000)); if (!document.hidden) try { if ((await settled(id)).paid) break; } catch (e) {} } document.removeEventListener('visibilitychange', away); })();
  const out = await t.cf.pay({paymentMethod:t.c, paymentSessionId:t.session, returnUrl:location.origin + '/?paid=' + id, redirect:'if_required'}).catch(e => ({error:e}));
  if (!cur() || !out || !out.error) return;
  console.warn('upi app', out.error); clearTimeout(slow);
  if (!left) { x.app = ''; x.run = null; note(id); return payCf(id); }   /* the app never opened: use Cashfree's page */
  let s = {}; try { s = await settled(id); } catch (e) {} if (!s.paid && cur()) { x.app = ''; x.run = null; x.err = 'The payment was not completed. If money left your account, do not pay again: refresh this page in a minute.'; repaint(id); } }
const appScan = () => document.querySelectorAll('[data-cfapps]').forEach(h => prepApps(h.dataset.cfapps));
const qrScan = () => document.querySelectorAll('[data-cfqr]:not([data-on])').forEach(h => { h.dataset.on = '1';
  /* phones: the QR is drawn only when the customer scrolls to it, because Cashfree logs a payment attempt each time one is drawn */
  if (!phone || !window.IntersectionObserver) return mountQr(h); qrNote(h, 'Loading the QR…');
  const io = new IntersectionObserver(l => { if (l.some(e => e.isIntersecting)) { io.disconnect(); mountQr(h); } }, {threshold:.4}); io.observe(h); });
new MutationObserver(() => { appScan(); qrScan(); }).observe(document.documentElement, {childList:true, subtree:true});
/* the customer may come back after paying in another app or on a new page: look once per order per visit */
function recheck(o) { const x = S(o.id); if (x.seen || !PF.gwOn(PF.get())) return; x.seen = true; if (now0 - o.created > 5000) settled(o.id); }
const now0 = Date.now();
/* the order ID the customer keeps: the same number is printed on the bill on the box */
const idCard = o => `<div class="pfp" style="padding:14px 18px"><div class="rw" style="border:0;padding:0"><div><small>Your order ID</small><b style="font-size:24px;letter-spacing:.02em">${esc(o.id)}</b></div><button type="button" class="cp" data-pfp="copy" data-v="${esc(o.id)}">Copy</button></div>${o.status === 'CANCELLED' ? '' : '<p class="q">The bill on your box has the same number.</p>'}</div>`;
const repaint = id => { const n = document.querySelector('.pfp[data-pay="' + id + '"]'), o = PF.find(id); if (n && o) n.outerHTML = html(o); };
function bill(o) {
  const old = document.querySelector('.pfb'); if (old) old.remove(); const p = o.pay, B = window.PF_BIZ || {}, area = PF.NODES[o.addr.area];
  const paid = p.status === 'KEPT' ? 'Cancelled, no refund' : p.status === 'REFUNDED' ? 'Refunded' + (PF.refundOf(o) < o.bill.total ? ' ' + PF.money(PF.refundOf(o)) : '') : p.status === 'REFUND_DUE' ? 'Refund in progress' : p.test ? 'Test payment (no money taken)' : p.status === 'PAID' || p.status === 'COLLECTED' ? 'PAID' : 'Not paid';
  const d = document.createElement('div'); d.className = 'pfb'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Bill ' + o.id);
  d.innerHTML = `<div><h2>${esc(B.legalName || 'Pakka Fresh')}</h2><div class="m">Cut fresh. Never frozen. · pakkafresh.com · ${esc(phoneTxt())}</div>${B.fssai ? `<div class="m">FSSAI ${esc(B.fssai)}</div>` : ''}${B.gstin ? `<div class="m">GSTIN ${esc(B.gstin)}</div>` : ''}<hr>
  <b>Bill for order ${esc(o.id)}</b><div class="m">${new Date(o.created).toLocaleString('en-IN', {day:'numeric', month:'short', year:'numeric', hour:'numeric', minute:'2-digit'})}</div><div style="margin-top:8px">${esc(o.addr.name)} · ${esc(o.addr.phone)}</div><div class="m">${esc(o.addr.line)}${area && !o.addr.line.toLowerCase().includes(area.name.toLowerCase()) ? ', ' + esc(area.name) : ''}</div><div class="m">Delivery: ${esc(o.slot.day.replace(/^(Today|Tomorrow), /, ''))}, ${esc(o.slot.label)}</div>
  <table>${PF.allItems(o).map(i => `<tr><td>${esc(i.name)}<div class="m">${esc(PF.lineQty(i))}${i.rate ? ' at ' + PF.rateTxt(i.id, i.rate) : ''}</div></td><td>${money(PF.lineAmt(i))}</td></tr>`).join('')}<tr><td>Delivery</td><td>${o.bill.delivery ? money(o.bill.delivery) : 'Free'}</td></tr>${o.bill.handling ? `<tr><td>Handling</td><td>${money(o.bill.handling)}</td></tr>` : ''}${o.bill.discount ? `<tr><td>Discount</td><td>−${money(o.bill.discount)}</td></tr>` : ''}<tr class="t"><td>Total</td><td>${money(o.bill.total)}</td></tr></table>
  <div><b>${paid}</b>${p.label ? ' · ' + esc(p.label) : ''}${p.ref || p.txn ? ' · Ref ' + esc(p.ref || p.txn) : ''}</div><hr><div class="m">Thank you for ordering!</div><div class="bt"><button type="button" data-pfp="billx">Close</button>${wv ? '' : '<button type="button" class="p" data-pfp="print">Print or save PDF</button>'}</div></div>`;
  document.body.appendChild(d);
}
async function copyTxt(b) { let ok = false; try { await navigator.clipboard.writeText(b.dataset.v); ok = true; } catch (err) { const t = document.createElement('textarea'); t.value = b.dataset.v; document.body.appendChild(t); t.select(); try { ok = document.execCommand('copy'); } catch (z) {} t.remove(); } b.textContent = ok ? 'Copied' : 'Hold to copy'; setTimeout(() => { b.textContent = 'Copy'; }, 1500); }
document.addEventListener('input', e => { if (!e.target.dataset || !e.target.dataset.pfpref) return; const id = e.target.closest('.pfp').dataset.pay; if (e.target.inputMode === 'numeric') e.target.value = e.target.value.replace(/\D/g, ''); S(id).ref = e.target.value; });
document.addEventListener('click', async e => {
  const b = e.target.closest && e.target.closest('[data-pfp]'); if (!b) { if (e.target.classList && e.target.classList.contains('pfb')) e.target.remove(); return; }
  const a = b.dataset.pfp; if (a === 'billx') return b.closest('.pfb').remove(); if (a === 'print') return window.print();
  if (a === 'copy') return copyTxt(b); const box = b.closest('.pfp'), id = box && box.dataset.pay, x = S(id), o = PF.find(id); if (!o) return;
  if (a === 'bill') return bill(o);
  if (a === 'ownapp') return;   /* a plain link: the phone opens the app */
  if (a === 'ownpaid') { if (x.busy) return; x.busy = true; x.err = ''; repaint(id); const r = await act.sentPayment(id, 'upi', ''); if (r === 'ok') tell(id); x.busy = false; x.err = r === 'ok' ? '' : r === 'late' ? 'This slot has closed. Call ' + phoneTxt() + ' about your payment.' : 'Could not send. Check your internet and try again.'; repaint(id); return; }
  if (a === 'cashfree') return b.dataset.app ? payApp(id, b.dataset.app) : payCf(id);
  if (a === 'qragain') return mountQr(b.closest('[data-cfqr]'));
  if (a === 'tab') { x.tab = b.dataset.v; x.err = ''; x.ref = ''; return repaint(id); }
  if (a === 'saveqr') { const q = qr(upiUrl((x.down && ownTo()) || PF.get().settings.payTo, o.bill.total, o.id)), n = q.getModuleCount(), c = document.createElement('canvas'), k = 12, m = 4*k; c.width = c.height = n*k + 2*m; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#000'; for (let r = 0; r < n; r++) for (let i = 0; i < n; i++) if (q.isDark(r, i)) g.fillRect(m + i*k, m + r*k, k, k);
    const l = document.createElement('a'); l.href = c.toDataURL('image/png'); l.download = 'PakkaFresh-' + o.id + '.png'; document.body.appendChild(l); l.click(); l.remove(); return; }
  if (a === 'sent') { const how = b.dataset.how, ref = x.ref.replace(/\s/g, '').toUpperCase();
    x.err = how === 'upi' ? (/^\d{12}$/.test(ref) ? '' : 'Enter all 12 digits of the UTR.') : (/^[A-Z0-9_-]{6,30}$/.test(ref) ? '' : 'Enter the reference number from your receipt.');
    if (x.err || x.busy) return repaint(id); x.busy = true; repaint(id); const r = await act.sentPayment(id, how, ref); if (r === 'ok') tell(id); x.busy = false; x.err = r === 'ok' ? '' : r === 'late' ? 'This slot has closed. Call us before paying.' : 'Could not send. Check your internet and try again.'; repaint(id); }
});
window.PFPay = {idCard, html, bill, qrSvg, upiUrl};
})();
