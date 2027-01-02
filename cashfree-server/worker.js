/* Pakka Fresh payment server (Cloudflare Worker, free plan).
   It holds the Cashfree secret key, which must never be on the website or in this public repository.
   Settings > Variables and Secrets on the Worker:
     CASHFREE_APP_ID   (secret)   from the Cashfree dashboard
     CASHFREE_SECRET   (secret)   from the Cashfree dashboard
     CASHFREE_MODE     (text)     sandbox  or  production
   Settings > Bindings on the Worker:
     ALERTS            (KV)       devices that want order alerts, and the key pair that signs the alerts (made here, on first use)
   Every call carries the visitor's Firebase sign-in token. Orders are read with that token, so the Firestore
   rules decide who can see which order. This server never writes to the database. */
const FS = 'https://firestore.googleapis.com/v1/projects/pakka-fresh/databases/(default)/documents/';
const SITES = ['https://pakkafresh.com', 'https://www.pakkafresh.com'];
/* starting rates, used only for an item that has no rate saved from the dashboard yet */
const RATES = {"chicken-curry-cut":240,"chicken-curry-skinless":280,"chicken-boneless":380,"chicken-drumsticks":340,"chicken-wings":260,"chicken-keema":380,"chicken-biryani-cut":370,"chicken-lollipop":450,"chicken-whole":230,"chicken-liver-gizzard":200,"natu-curry-cut":650,"natu-whole":620,"mutton-curry-cut":950,"mutton-boneless":1150,"mutton-biryani-cut":980,"mutton-keema":1000,"mutton-chops":980,"mutton-liver":800,"mutton-head":400,"mutton-boti":400,"mutton-brain":150,"mutton-kidney":1200,"mutton-paya":125,"mutton-soup-bones":350,"fish-rohu":240,"fish-katla":260,"fish-murrel":650,"fish-pomfret":900,"fish-seer":1100,"prawns-medium":520,"prawns-tiger":850,"prawns-small":420,"pickle-chicken-bone":1260,"pickle-chicken-boneless":1480,"pickle-chicken-gongura":1720,"pickle-mutton-boneless":2320,"pickle-mutton-gongura":2720,"pickle-prawns-regular":1920,"pickle-prawns-gongura":2060,"eggs-farm":6.5,"eggs-natu":18};
const FEES = {delivery:49, freeAt:99999999, handling:0, min:250};

class Stop extends Error { constructor(status, code) { super(code); this.status = status; this.code = code; } }
const plain = v => 'stringValue' in v ? v.stringValue : 'integerValue' in v ? +v.integerValue : 'doubleValue' in v ? v.doubleValue : 'booleanValue' in v ? v.booleanValue
  : 'mapValue' in v ? fields(v.mapValue.fields) : 'arrayValue' in v ? (v.arrayValue.values || []).map(plain) : null;
const fields = f => Object.fromEntries(Object.entries(f || {}).map(([k, v]) => [k, plain(v)]));

let DATA = null;   /* the new data server, once it is connected as a service binding called DATA */
async function doc(path, token) {
  if (DATA) { const r = await DATA.fetch('https://data/doc?path=' + path, {headers:{Authorization:'Bearer ' + token}});
    if (r.status === 404) throw new Stop(404, 'no-order'); if (r.status === 401 || r.status === 403) throw new Stop(403, 'no-access'); if (!r.ok) throw new Stop(502, 'database'); return r.json(); }
  const r = await fetch(FS + path, {headers:{Authorization:'Bearer ' + token}});
  if (r.status === 404) throw new Stop(404, 'no-order');
  if (r.status === 401 || r.status === 403) throw new Stop(403, 'no-access');
  if (!r.ok) throw new Stop(502, 'database');
  return fields((await r.json()).fields);
}
async function cashfree(env, path, body) {
  const live = env.CASHFREE_MODE === 'production';
  const r = await fetch((live ? 'https://api.cashfree.com/pg' : 'https://sandbox.cashfree.com/pg') + path, {method:body ? 'POST' : 'GET', body:body ? JSON.stringify(body) : undefined,
    headers:{'x-client-id':env.CASHFREE_APP_ID, 'x-client-secret':env.CASHFREE_SECRET, 'x-api-version':'2025-01-01', 'Content-Type':'application/json', Accept:'application/json'}});
  return {status:r.status, ok:r.ok, data:await r.json().catch(() => ({}))};
}
/* what the order must cost at today's rates, so nobody can pay less by editing the page */
export function due(order, shared) {
  const items = shared.items || {}, f = Object.assign({}, FEES, (shared.settings || {}).fees);
  if (!Array.isArray(order.items) || !order.items.length) throw new Stop(409, 'rate');
  let sum = 0;
  for (const x of order.items) {
    const saved = items[x.id] && +items[x.id].price, rate = saved > 0 ? saved : RATES[x.id], q = +x.qty;
    if (!(rate > 0) || !(q > 0)) throw new Stop(409, 'rate');
    sum += Math.round(x.id.startsWith('eggs-') ? rate * q : rate * q / 1000);
  }
  if (sum < f.min) throw new Stop(409, 'min');
  const off = +(order.bill || {}).discount > 0 && sum >= 399 ? 50 : 0;
  return sum + (sum >= f.freeAt ? 0 : f.delivery) + f.handling - off;
}
const ID = /^PF-\d{5,12}$/;

async function start(env, token, id, hook) {
  if (!ID.test(id)) throw new Stop(400, 'bad-order');
  const [o, shared] = await Promise.all([doc('orders/' + id, token), doc('shared/main', token)]);
  if (o.status !== 'PAYMENT_PENDING' || (o.pay || {}).status !== 'UNPAID') throw new Stop(409, 'state');
  const total = +o.bill.total;
  if (!(total >= 1) || total < due(o, shared)) throw new Stop(409, 'rate');
  const phone = String(o.addr.phone || '').replace(/\D/g, '').slice(-10);
  let r = await cashfree(env, '/orders', {order_id:id, order_amount:total, order_currency:'INR',
    customer_details:{customer_id:String(o.uid || phone).replace(/[^A-Za-z0-9]/g, '').slice(0, 50), customer_name:String(o.addr.name || 'Customer').slice(0, 100), customer_phone:phone},
    order_meta:{return_url:SITES[0] + '/?paid={order_id}', notify_url:hook}, order_note:'Pakka Fresh order ' + id});
  if (r.status === 409) r = await cashfree(env, '/orders/' + id);   /* second try at the same order: carry on with it */
  if (!r.ok) { console.log('cashfree', r.status, r.data.code, r.data.message); throw new Stop(502, 'gateway'); }
  if (r.data.order_status === 'PAID') return {paid:true};
  if (+r.data.order_amount !== total) throw new Stop(409, 'rate');
  if (r.data.order_status !== 'ACTIVE' || !r.data.payment_session_id) throw new Stop(409, 'expired');
  return {session:r.data.payment_session_id, mode:env.CASHFREE_MODE === 'production' ? 'production' : 'sandbox'};
}
async function status(env, token, id) {
  if (!ID.test(id)) throw new Stop(400, 'bad-order');
  await doc('orders/' + id, token);   /* only someone who may see the order gets an answer */
  const r = await cashfree(env, '/orders/' + id), test = env.CASHFREE_MODE !== 'production';
  if (r.status === 404) return {id, paid:false, state:'NONE', test};
  if (!r.ok) throw new Stop(502, 'gateway');
  return {id, paid:r.data.order_status === 'PAID', state:r.data.order_status, amount:+r.data.order_amount, ref:String(r.data.cf_order_id || ''), name:(r.data.customer_details || {}).customer_name, test};
}

/* ---------- order alerts: web push to every device where the dashboard has alerts switched on ---------- */
const enc = new TextEncoder(), b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const un64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const cat = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; a.forEach(x => { o.set(x, i); i += x.length; }); return o; };
const EC = {name:'ECDSA', namedCurve:'P-256'}, DH = {name:'ECDH', namedCurve:'P-256'};
const PUSH = /^https:\/\/(fcm\.googleapis\.com|[\w.-]+\.push\.services\.mozilla\.com|[\w.-]*push\.apple\.com|[\w.-]+\.notify\.windows\.com)\//;
async function keys(env) {
  let k = await env.ALERTS.get('vapid', 'json');
  if (!k) { const p = await crypto.subtle.generateKey(EC, true, ['sign', 'verify']); k = {pub:b64(await crypto.subtle.exportKey('raw', p.publicKey)), jwk:await crypto.subtle.exportKey('jwk', p.privateKey)}; await env.ALERTS.put('vapid', JSON.stringify(k)); }
  return k;
}
async function hkdf(salt, ikm, info, n) { const k = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']); return new Uint8Array(await crypto.subtle.deriveBits({name:'HKDF', hash:'SHA-256', salt, info}, k, n * 8)); }
/* RFC 8291: only the device itself can read the alert */
export async function seal(sub, text) {
  const ua = un64(sub.keys.p256dh), me = await crypto.subtle.generateKey(DH, true, ['deriveBits']), pub = new Uint8Array(await crypto.subtle.exportKey('raw', me.publicKey));
  const shared = new Uint8Array(await crypto.subtle.deriveBits({name:'ECDH', public:await crypto.subtle.importKey('raw', ua, DH, false, [])}, me.privateKey, 256));
  const ikm = await hkdf(un64(sub.keys.auth), shared, cat(enc.encode('WebPush: info\0'), ua, pub), 32), salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey('raw', await hkdf(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16), 'AES-GCM', false, ['encrypt']);
  const body = new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM', iv:await hkdf(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 12)}, key, cat(enc.encode(text), new Uint8Array([2]))));
  return cat(salt, new Uint8Array([0, 0, 16, 0, 65]), pub, body);
}
async function pushTo(k, sub, msg) {
  const h = b64(enc.encode('{"typ":"JWT","alg":"ES256"}')) + '.' + b64(enc.encode(JSON.stringify({aud:new URL(sub.endpoint).origin, exp:Math.floor(Date.now() / 1000) + 12*3600, sub:'mailto:info@pakkafresh.com'})));
  const sig = await crypto.subtle.sign({name:'ECDSA', hash:'SHA-256'}, await crypto.subtle.importKey('jwk', k.jwk, EC, false, ['sign']), enc.encode(h));
  const r = await fetch(sub.endpoint, {method:'POST', headers:{Authorization:'vapid t=' + h + '.' + b64(sig) + ', k=' + k.pub, 'Content-Encoding':'aes128gcm', 'Content-Type':'application/octet-stream', TTL:'86400', Urgency:'high'}, body:await seal(sub, JSON.stringify(msg))});
  return r.status;
}
async function pushAll(env, msg) {
  const k = await keys(env), l = (await env.ALERTS.list({prefix:'sub:', limit:40})).keys;
  const out = await Promise.all(l.map(async x => { const s = await env.ALERTS.get(x.name, 'json'); if (!s) return 0; const c = await pushTo(k, s, msg).catch(e => { console.log('push', e.message); return 0; }); if (c === 404 || c === 410) await env.ALERTS.delete(x.name); return c; }));
  return {devices:l.length, sent:out.filter(c => c >= 200 && c < 300).length};
}
/* one alert per paid order, whoever notices the payment first (Cashfree's call or the customer's page) */
async function announce(env, id, amount, name) {
  if (!env.ALERTS || await env.ALERTS.get('paid:' + id)) return;
  await env.ALERTS.put('paid:' + id, '1', {expirationTtl:30*86400});
  await pushAll(env, {id, title:'New paid order · ₹' + amount, body:id + (name ? ' · ' + name : '') + '. Tap to open and accept.'});
}
/* backup UPI or bank transfer: nobody confirms it for us, so the outlet is told to check its account. The order itself must say so, not the caller */
async function said(env, token, id) {
  if (!env.ALERTS) throw new Stop(503, 'not-set-up'); if (!ID.test(id)) throw new Stop(400, 'bad-order');
  const o = await doc('orders/' + id, token), p = o.pay || {};
  if (o.status !== 'PLACED' || p.status !== 'VERIFY' || p.method === 'cashfree') throw new Stop(409, 'state');
  if (await env.ALERTS.get('said:' + id)) return {ok:true};
  await env.ALERTS.put('said:' + id, '1', {expirationTtl:30*86400});
  const r = await pushAll(env, {id, title:'New order · check ₹' + +o.bill.total + ' in your account', body:id + ' · ' + String((o.addr || {}).name || '').slice(0, 60) + ' says it is paid by UPI or bank. Check the money, then accept.'});
  return {ok:true, sent:r.sent};
}
/* Cashfree calls this when a payment ends. What it says is not trusted: the order is looked up at Cashfree again */
async function hook(req, env) {
  const d = (await req.json().catch(() => ({}))).data || {}, id = String((d.order || {}).order_id || ''); if (!ID.test(id)) return;
  const r = await cashfree(env, '/orders/' + id); if (r.ok && r.data.order_status === 'PAID') await announce(env, id, +r.data.order_amount, (r.data.customer_details || {}).customer_name);
}
/* only an approved dashboard login may receive alerts. Firestore checks the token */
async function admin(token) {
  let uid = ''; try { uid = JSON.parse(new TextDecoder().decode(un64(token.split('.')[1]))).user_id || ''; } catch (e) {}
  if (!/^[\w-]{6,128}$/.test(uid)) throw new Stop(403, 'no-access');
  const a = await doc('admins/' + uid, token); if (a.approved !== true || a.kind === 'team') throw new Stop(403, 'no-access'); return uid;
}
const subKey = async e => 'sub:' + b64(await crypto.subtle.digest('SHA-256', enc.encode(e)));
async function alerts(env, token, path, body) {
  if (!env.ALERTS) throw new Stop(503, 'not-set-up');
  const uid = await admin(token);
  if (path === '/alerts/key') return {key:(await keys(env)).pub};
  const s = body.sub || {}; if (!PUSH.test(s.endpoint || '') || !s.keys || !s.keys.p256dh || !s.keys.auth) throw new Stop(400, 'bad-device');
  const name = await subKey(s.endpoint);
  if (path === '/alerts/on') { await env.ALERTS.put(name, JSON.stringify({endpoint:s.endpoint, keys:{p256dh:s.keys.p256dh, auth:s.keys.auth}, uid}), {expirationTtl:60*86400}); return {ok:true}; }
  if (path === '/alerts/off') { await env.ALERTS.delete(name); return {ok:true}; }
  if (path === '/alerts/test') { const c = await pushTo(await keys(env), s, {id:'test', title:'Order alerts are on', body:'New paid orders will show up here like this.'}); return {ok:c >= 200 && c < 300, code:c}; }
  throw new Stop(404, 'not-found');
}

export default {
  async fetch(req, env, ctx) {
    DATA = env.DATA || null;
    const origin = req.headers.get('Origin') || '', cors = {'Access-Control-Allow-Origin':SITES.includes(origin) ? origin : SITES[0], 'Access-Control-Allow-Headers':'Authorization, Content-Type', 'Access-Control-Allow-Methods':'POST, OPTIONS', Vary:'Origin'};
    const say = (body, code) => new Response(JSON.stringify(body), {status:code || 200, headers:Object.assign({'Content-Type':'application/json', 'Cache-Control':'no-store'}, cors)});
    if (req.method === 'OPTIONS') return new Response(null, {status:204, headers:cors});
    if (req.method !== 'POST') return say({ok:true, service:'Pakka Fresh payments', keys:!!(env.CASHFREE_APP_ID && env.CASHFREE_SECRET), mode:env.CASHFREE_MODE === 'production' ? 'production' : 'sandbox'});
    const path = new URL(req.url).pathname;
    if (path === '/hook') { ctx.waitUntil(hook(req.clone(), env).catch(e => console.log('hook', e.message))); return say({ok:true}); }
    try {
      if (!env.CASHFREE_APP_ID || !env.CASHFREE_SECRET) throw new Stop(503, 'not-set-up');
      const token = (req.headers.get('Authorization') || '').replace(/^Bearer /, ''); if (!token) throw new Stop(401, 'no-access');
      const body = await req.json().catch(() => ({})), id = String(body.id || '');
      if (path.startsWith('/alerts/')) return say(await alerts(env, token, path, body));
      if (path === '/said') return say(await said(env, token, id));
      if (path === '/start') return say(await start(env, token, id, new URL(req.url).origin + '/hook'));
      if (path === '/status') { const s = await status(env, token, id); if (s.paid && !s.test) ctx.waitUntil(announce(env, id, s.amount, s.name).catch(e => console.log('alert', e.message))); delete s.name; return say(s); }
      throw new Stop(404, 'not-found');
    } catch (e) { if (!(e instanceof Stop)) console.log(e && e.stack); return say({error:e instanceof Stop ? e.code : 'server'}, e instanceof Stop ? e.status : 500); }
  }
};
