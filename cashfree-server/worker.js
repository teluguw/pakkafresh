/* Pakka Fresh payment server (Cloudflare Worker, free plan).
   It holds the Cashfree secret key, which must never be on the website or in this public repository.
   Settings > Variables and Secrets on the Worker:
     CASHFREE_APP_ID   (secret)   from the Cashfree dashboard
     CASHFREE_SECRET   (secret)   from the Cashfree dashboard
     CASHFREE_MODE     (text)     sandbox  or  production
   Every call carries the visitor's Firebase sign-in token. Orders are read with that token, so the Firestore
   rules decide who can see which order. This server never writes to the database. */
const FS = 'https://firestore.googleapis.com/v1/projects/pakka-fresh/databases/(default)/documents/';
const SITES = ['https://pakkafresh.com', 'https://www.pakkafresh.com'];
/* starting rates, used only for an item that has no rate saved from the dashboard yet */
const RATES = {"chicken-curry-cut":240,"chicken-curry-skinless":280,"chicken-boneless":380,"chicken-drumsticks":340,"chicken-wings":260,"chicken-keema":380,"chicken-whole":230,"chicken-liver-gizzard":200,"natu-curry-cut":650,"natu-whole":620,"mutton-curry-cut":950,"mutton-boneless":1150,"mutton-biryani-cut":980,"mutton-keema":1000,"mutton-chops":980,"mutton-liver":800,"mutton-head":400,"mutton-boti":400,"mutton-soup-bones":350,"fish-rohu":240,"fish-katla":260,"fish-murrel":650,"fish-pomfret":900,"fish-seer":1100,"prawns-medium":520,"prawns-tiger":850,"prawns-small":420,"pickle-chicken-boneless":1480,"pickle-chicken-gongura":1720,"pickle-mutton-boneless":2220,"pickle-mutton-gongura":2360,"pickle-prawns-regular":1780,"pickle-prawns-gongura":2060,"eggs-farm":6.5,"eggs-natu":18};
const FEES = {delivery:39, freeAt:99999999, handling:0, min:250};

class Stop extends Error { constructor(status, code) { super(code); this.status = status; this.code = code; } }
const plain = v => 'stringValue' in v ? v.stringValue : 'integerValue' in v ? +v.integerValue : 'doubleValue' in v ? v.doubleValue : 'booleanValue' in v ? v.booleanValue
  : 'mapValue' in v ? fields(v.mapValue.fields) : 'arrayValue' in v ? (v.arrayValue.values || []).map(plain) : null;
const fields = f => Object.fromEntries(Object.entries(f || {}).map(([k, v]) => [k, plain(v)]));

async function doc(path, token) {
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

async function start(env, token, id) {
  if (!ID.test(id)) throw new Stop(400, 'bad-order');
  const [o, shared] = await Promise.all([doc('orders/' + id, token), doc('shared/main', token)]);
  if (o.status !== 'PAYMENT_PENDING' || (o.pay || {}).status !== 'UNPAID') throw new Stop(409, 'state');
  const total = +o.bill.total;
  if (!(total >= 1) || total < due(o, shared)) throw new Stop(409, 'rate');
  const phone = String(o.addr.phone || '').replace(/\D/g, '').slice(-10);
  let r = await cashfree(env, '/orders', {order_id:id, order_amount:total, order_currency:'INR',
    customer_details:{customer_id:String(o.uid || phone).replace(/[^A-Za-z0-9]/g, '').slice(0, 50), customer_name:String(o.addr.name || 'Customer').slice(0, 100), customer_phone:phone},
    order_meta:{return_url:SITES[0] + '/?paid={order_id}'}, order_note:'Pakka Fresh order ' + id});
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
  return {id, paid:r.data.order_status === 'PAID', state:r.data.order_status, amount:+r.data.order_amount, ref:String(r.data.cf_order_id || ''), test};
}

export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin') || '', cors = {'Access-Control-Allow-Origin':SITES.includes(origin) ? origin : SITES[0], 'Access-Control-Allow-Headers':'Authorization, Content-Type', 'Access-Control-Allow-Methods':'POST, OPTIONS', Vary:'Origin'};
    const say = (body, code) => new Response(JSON.stringify(body), {status:code || 200, headers:Object.assign({'Content-Type':'application/json', 'Cache-Control':'no-store'}, cors)});
    if (req.method === 'OPTIONS') return new Response(null, {status:204, headers:cors});
    if (req.method !== 'POST') return say({ok:true, service:'Pakka Fresh payments', keys:!!(env.CASHFREE_APP_ID && env.CASHFREE_SECRET), mode:env.CASHFREE_MODE === 'production' ? 'production' : 'sandbox'});
    try {
      if (!env.CASHFREE_APP_ID || !env.CASHFREE_SECRET) throw new Stop(503, 'not-set-up');
      const token = (req.headers.get('Authorization') || '').replace(/^Bearer /, ''); if (!token) throw new Stop(401, 'no-access');
      const id = String((await req.json().catch(() => ({}))).id || ''), path = new URL(req.url).pathname;
      if (path === '/start') return say(await start(env, token, id));
      if (path === '/status') return say(await status(env, token, id));
      throw new Stop(404, 'not-found');
    } catch (e) { if (!(e instanceof Stop)) console.log(e && e.stack); return say({error:e instanceof Stop ? e.code : 'server'}, e instanceof Stop ? e.status : 500); }
  }
};
