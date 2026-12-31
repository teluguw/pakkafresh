/* Pakka Fresh data server (Cloudflare Worker + one SQLite Durable Object).
   Logins stay on Firebase Authentication: every call carries the visitor's Firebase sign-in token, checked here with Google's public keys.
   The access rules are the same as firestore/firestore.rules: a customer sees only their own orders, a partner only the ones given to him, an approved admin everything,
   and only an admin can say an order is paid.
   GET  /rates            rates, stock, areas and settings, and how much of each limited item is booked per delivery date (public)
   GET  /doc?path=        one record, if the caller may see it (the payment server uses this)
   POST /write            one change
   GET  /export           everything (approved admins), for backups
   POST /import           copy records in (owner only, until /seal)
   GET  /live             WebSocket: everything the caller may see, then every change */
import {DurableObject} from 'cloudflare:workers';

const SITES = ['https://pakkafresh.com', 'https://www.pakkafresh.com'];
class Stop extends Error { constructor(status, code, more) { super(code); this.status = status; this.code = code; this.more = more; } }
const un64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const json64 = s => JSON.parse(new TextDecoder().decode(un64(s)));

/* ---------- who is calling ---------- */
const JWKS = 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
let keys = {}, keysTill = 0;
async function key(kid, env) {
  if (!keys[kid] || Date.now() > keysTill) {
    const r = await fetch(env.JWKS_URL || JWKS); if (!r.ok) throw new Stop(503, 'keys');
    const age = +(/max-age=(\d+)/.exec(r.headers.get('Cache-Control') || '') || [0, 3600])[1], next = {};
    for (const k of (await r.json()).keys) next[k.kid] = await crypto.subtle.importKey('jwk', k, {name:'RSASSA-PKCS1-v1_5', hash:'SHA-256'}, false, ['verify']);
    keys = next; keysTill = Date.now() + age*1000;
  }
  return keys[kid];
}
export async function whois(token, env) {
  try {
    const [h, p, s] = String(token || '').split('.'), head = json64(h), b = json64(p), t = Date.now()/1000;
    if (head.alg !== 'RS256' || b.aud !== env.PROJECT || b.iss !== 'https://securetoken.google.com/' + env.PROJECT || !(b.exp > t) || !(b.iat < t + 300) || !/^[\w-]{1,128}$/.test(b.sub || '')) throw 0;
    const k = await key(head.kid, env);
    if (!k || !await crypto.subtle.verify('RSASSA-PKCS1-v1_5', k, un64(s), new TextEncoder().encode(h + '.' + p))) throw 0;
    return b.sub;
  } catch (e) { if (e instanceof Stop) throw e; throw new Stop(401, 'signed-out'); }
}

/* ---------- access rules ---------- */
const same = (a, b) => { if (a === b) return true; if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
  const x = Object.keys(a), y = Object.keys(b); return x.length === y.length && x.every(k => Object.hasOwn(b, k) && same(a[k], b[k])); };
const only = (was, now, k) => [...new Set([...Object.keys(was), ...Object.keys(now)])].every(f => k.includes(f) || same(was[f], now[f]));
const st = o => (o.pay || {}).status;
export function newOrder(n, uid) {
  return n.uid === uid && n.driver == null && n.riderId == null && n.by == null
    && ((n.kind === 'enquiry' && n.status === 'OPEN') || ((n.kind == null || n.kind === '') && n.status === 'PAYMENT_PENDING' && st(n) === 'UNPAID'));
}
const CANCEL_END = 1798700536000;
export function customerMay(was, now) {
  const paidClaim = only(was, now, ['status', 'timeline', 'pay']) && was.status === 'PAYMENT_PENDING' && st(was) === 'UNPAID' && now.status === 'PLACED' && st(now) === 'VERIFY';
  /* a paid order placed from 31 Dec 2026 cannot be cancelled by the customer (same date as CANCEL_END in appcore/core.js) */
  const cancels = (was.status === 'PAYMENT_PENDING' || was.created < CANCEL_END) && only(was, now, ['status', 'timeline', 'cancel', 'pay', 'offerTo', 'riderId', 'noRider'])
    && ['PAYMENT_PENDING', 'PLACED', 'ACCEPTED', 'PREPARING', 'RIDER_ASSIGNED', 'RIDER_ARRIVED'].includes(was.status) && now.status === 'CANCELLED'
    && (st(now) === st(was) || (st(now) === 'REFUND_DUE' && (['PAID', 'COLLECTED'].includes(st(was)) || (st(was) === 'VERIFY' && now.pay.unconfirmed === true))) || (st(now) === 'REFUNDED' && was.pay.test === true));
  const feedback = only(was, now, ['rating', 'issue', 'status', 'timeline']) && (now.status === was.status || (was.status === 'DELIVERED' && now.status === 'COMPLETED'));
  return paidClaim || cancels || feedback;
}
export function riderMay(was, now) {
  return only(was, now, ['status', 'timeline', 'packed', 'trip', 'track', 'unreachable']) && [was.status, 'OUT_FOR_DELIVERY', 'DELIVERED', 'COMPLETED'].includes(now.status) && was.status !== 'CANCELLED';
}

/* ---------- items with a daily limit: how much can be booked per delivery date (1000 = one piece), Sundays and other days.
   The dashboard saves its own numbers in settings.limits; these are used until it does. Same list in appcore/core.js ---------- */
const LIMITS = {'mutton-brain':{sun:10000, day:5000}}, HOLD = 20*60e3;   /* an unpaid order keeps its pieces for 20 minutes */
const DATE = /^\d{4}-\d\d-\d\d$/;
export const limitFor = (l, date) => +(new Date(date + 'T00:00:00Z').getUTCDay() === 0 ? l.sun : l.day) || 0;
/* does this order take up stock now */
export const holds = (o, t) => o.status !== 'CANCELLED' && (o.status !== 'PAYMENT_PENDING' || o.follow === true || Math.abs(t - o.created) < HOLD);

/* ---------- the database ---------- */
const PATH = /^(shared\/main|meta\/owner|(orders|customers|riders|admins)\/[\w-]{1,128})$/, BIG = 60000;
export class Store extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS docs (path TEXT PRIMARY KEY, col TEXT NOT NULL, uid TEXT, rid TEXT, created INTEGER, v INTEGER NOT NULL, data TEXT NOT NULL);
      CREATE INDEX IF NOT EXISTS by_new ON docs (col, created); CREATE INDEX IF NOT EXISTS by_uid ON docs (col, uid, created); CREATE INDEX IF NOT EXISTS by_rid ON docs (col, rid, created);`);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong')); }
  limits() { return ((this.data('shared/main') || {}).settings || {}).limits || LIMITS; }
  /* the orders that contain a limited item, read once and then kept up to date by put() */
  booked() { if (!this.book) { this.book = new Map(); const l = this.limits(); this.bookOf = Object.keys(l);
      if (this.bookOf.length) for (const r of this.sql.exec("SELECT path, data FROM docs WHERE col = 'orders' AND created > ?", Date.now() - 45*864e5)) this.note(r.path, JSON.parse(r.data)); }
    return this.book; }
  note(path, o) { const q = {}; for (const x of Array.isArray(o.items) ? o.items : []) if (x && this.bookOf.includes(x.id)) q[x.id] = (q[x.id] || 0) + (+x.qty || 0);
    const date = (o.slot || {}).date; if (o.kind === 'enquiry' || !Object.keys(q).length || !DATE.test(date || '')) return this.book.delete(path);
    this.book.set(path, {q, date, status:o.status, follow:o.follow, created:+o.created || 0}); return true; }
  /* {item:{date:quantity booked}} from yesterday on */
  sold() { const t = Date.now(), from = new Date(t - 864e5).toISOString().slice(0, 10), out = {};
    for (const o of this.booked().values()) if (o.date >= from && holds(o, t)) for (const id in o.q) { out[id] = out[id] || {}; out[id][o.date] = (out[id][o.date] || 0) + o.q[id]; }
    return out; }
  /* tell every open page when the numbers changed. An unpaid order lets go of its pieces by itself, so wake up for that */
  async tellSold() { const now = JSON.stringify(this.sold()); if (now !== this.soldWas) { this.soldWas = now; const m = '{"t":"sold","data":' + now + '}';
      for (const ws of this.ctx.getWebSockets()) { const a = ws.deserializeAttachment(); if (a && a.uid) try { ws.send(m); } catch (e) {} } }
    const t = Date.now(), next = [...this.booked().values()].filter(o => o.status === 'PAYMENT_PENDING' && !o.follow && holds(o, t)).map(o => o.created + HOLD + 1000);
    if (next.length) await this.ctx.storage.setAlarm(Math.max(t + 1000, Math.min(...next))); }
  async alarm() { await this.tellSold(); }
  row(path) { const r = this.sql.exec('SELECT v, data FROM docs WHERE path = ?', path).toArray()[0]; return r ? {v:r.v, data:JSON.parse(r.data)} : null; }
  data(path) { const r = this.row(path); return r && r.data; }
  put(path, d) { const col = path.split('/')[0], text = JSON.stringify(d); if (text.length > (col === 'shared' ? 500000 : BIG)) throw new Stop(413, 'too-big');
    const v = ((this.row(path) || {}).v || 0) + 1;
    this.sql.exec('INSERT INTO docs (path, col, uid, rid, created, v, data) VALUES (?,?,?,?,?,?,?) ON CONFLICT(path) DO UPDATE SET uid=excluded.uid, rid=excluded.rid, created=excluded.created, v=excluded.v, data=excluded.data',
      path, col, d.uid || null, d.riderId || null, +d.created || 0, v, text);
    if (path === 'shared/main') this.book = null; else if (col === 'orders' && this.book) this.note(path, d);
    return v; }
  del(path) { this.sql.exec('DELETE FROM docs WHERE path = ?', path); }
  list(where, ...a) { return this.sql.exec('SELECT path, v, data FROM docs WHERE ' + where, ...a).toArray().map(r => ({id:r.path.slice(r.path.indexOf('/') + 1), v:r.v, data:JSON.parse(r.data)})); }
  ok(kind, uid) { return (this.data(kind + '/' + uid) || {}).approved === true; }
  sees(uid, path, d) { const [col, id] = path.split('/');
    if (col === 'shared' || col === 'meta') return true;
    if (col === 'orders') return !!d && (d.uid === uid || (d.riderId === uid && this.ok('riders', uid)) || this.ok('admins', uid));
    return id === uid || this.ok('admins', uid); }

  /* one change. Returns {v} */
  change(uid, w) {
    const path = String(w.path || ''), [col, id] = path.split('/'); if (!PATH.test(path) || col === 'meta') throw new Stop(400, 'path');
    const had = this.row(path), was = had && had.data, admin = this.ok('admins', uid), mine = id === uid, no = () => { throw new Stop(403, 'permission-denied'); };
    if (w.op === 'delete') { if (col === 'customers' ? !mine : !(admin && (col === 'riders' || col === 'admins'))) no(); if (was) { this.del(path); this.tell(path, was, null, 0); } return {v:0}; }
    let now;
    if (w.op === 'create') { if (was) throw new Stop(409, 'already-exists'); now = w.data; }
    else if (w.op === 'merge') now = Object.assign({}, was, w.data);
    else if (w.op === 'patch') { if (!was) throw new Stop(404, 'gone'); now = Object.assign({}, was, w.data); }
    else if (w.op === 'set') { if (!was && col === 'orders') throw new Stop(404, 'gone'); if (was && w.v !== had.v) throw new Stop(409, 'changed', {v:had.v, data:was}); now = w.data; }
    else throw new Stop(400, 'op');
    if (!now || typeof now !== 'object' || Array.isArray(now)) throw new Stop(400, 'data');
    if (col === 'shared') { if (!admin) no(); }
    else if (col === 'customers') { if (!mine) no(); }
    else if (col === 'riders') { if (!was ? !(mine && now.approved === false) : !(admin || (mine && now.approved === was.approved))) no(); }
    else if (col === 'admins') {
      const owner = (this.data('meta/owner') || {}).uid;
      if (!was && mine && !owner && uid === this.env.OWNER_UID) { this.put('meta/owner', {uid}); now = Object.assign({}, now, {approved:true, owner:true}); }
      else if (!was ? !((mine && (now.approved === false || owner === uid)) || admin) : !admin) no();
    } else { /* orders */
      if (now.id !== id) throw new Stop(400, 'data');
      /* a new order for more than what is left of a limited item that day is refused, also when two customers press the button together */
      if (!was && now.kind !== 'enquiry') { const l = this.limits(), sold = this.sold(), date = (now.slot || {}).date, q = {};
        for (const x of Array.isArray(now.items) ? now.items : []) if (x && Object.hasOwn(l, x.id)) q[x.id] = (q[x.id] || 0) + (+x.qty || 0);
        for (const i in q) { if (!DATE.test(date || '')) throw new Stop(400, 'data'); if (((sold[i] || {})[date] || 0) + q[i] > limitFor(l[i], date)) throw new Stop(409, 'sold-out', {item:i, date}); } }
      if (!was) { if (!admin) { if (!newOrder(now, uid)) no();
          /* one phone cannot fill the database */
          if (this.sql.exec("SELECT COUNT(*) n FROM docs WHERE col = 'orders' AND uid = ? AND created > ?", uid, Date.now() - 864e5).one().n >= 40) throw new Stop(429, 'too-many'); } }
      else if (!(admin || (was.uid === uid && customerMay(was, now)) || (was.riderId === uid && this.ok('riders', uid) && riderMay(was, now)))) no();
    }
    if (was && same(was, now)) return {v:had.v};
    const v = this.put(path, now); this.tell(path, was, now, v); return {v};
  }

  /* everything this login may see */
  all(uid, role) {
    const col = {customer:'customers', rider:'riders', admin:'admins'}[role], me = this.data(col + '/' + uid), out = {t:'all', sold:this.sold(), shared:this.row('shared/main'), me, owner:(this.data('meta/owner') || {}).uid || null, orders:[]};
    if (role === 'customer') out.orders = this.list("col = 'orders' AND uid = ? ORDER BY created DESC LIMIT 200", uid);
    else if (role === 'rider') { if (this.ok('riders', uid)) out.orders = this.list("col = 'orders' AND rid = ? ORDER BY created DESC LIMIT 500", uid); }
    else if (this.ok('admins', uid)) { out.orders = this.list("col = 'orders' ORDER BY created DESC LIMIT 1000"); out.riders = this.list("col = 'riders'"); out.admins = this.list("col = 'admins'"); }
    return out;
  }
  tell(path, was, now, v) {
    const [col, id] = path.split('/');
    for (const ws of this.ctx.getWebSockets()) { const a = ws.deserializeAttachment(); if (!a || !a.uid) continue;
      try {
        const own = col === ({customer:'customers', rider:'riders', admin:'admins'})[a.role] && id === a.uid;
        /* access was given or taken away: send the whole picture again */
        if (own && (was || {}).approved !== (now || {}).approved) { ws.send(JSON.stringify(this.all(a.uid, a.role))); continue; }
        if (own) ws.send(JSON.stringify({t:'me', data:now}));
        if (col === 'shared') { ws.send(JSON.stringify({t:'shared', v, data:now})); continue; }
        if (col === 'customers') continue;
        const mine = d => !!d && (a.role === 'admin' ? this.ok('admins', a.uid) : col !== 'orders' ? false : a.role === 'rider' ? d.riderId === a.uid && this.ok('riders', a.uid) : d.uid === a.uid);
        if (mine(now)) ws.send(JSON.stringify({t:'doc', col, id, v, data:now})); else if (mine(was)) ws.send(JSON.stringify({t:'gone', col, id}));
      } catch (e) { console.log('tell', e.message); } }
  }

  async fetch(req) {
    const url = new URL(req.url), uid = req.headers.get('X-Uid') || '', p = url.pathname;
    try {
      if (p === '/live') { const [c, s] = Object.values(new WebSocketPair()); this.ctx.acceptWebSocket(s); s.serializeAttachment({at:Date.now()}); return new Response(null, {status:101, webSocket:c}); }
      if (p === '/rates') { const r = this.row('shared/main'); if (!r) throw new Stop(404, 'empty'); return Response.json(Object.assign({}, r.data, {sold:this.sold()}), {headers:{'Cache-Control':'public, max-age=20'}}); }
      if (p === '/doc') { const path = url.searchParams.get('path') || ''; if (!PATH.test(path)) throw new Stop(400, 'path'); const d = this.data(path);
        if (!this.sees(uid, path, d)) throw new Stop(d ? 403 : 404, d ? 'permission-denied' : 'gone'); if (!d) throw new Stop(404, 'gone'); return Response.json(d); }
      if (p === '/write') { const w = await req.json(), out = this.ctx.storage.transactionSync(() => this.change(uid, w)); if (/^(orders\/|shared\/)/.test(w.path)) await this.tellSold().catch(e => console.log('sold', e.message)); return Response.json(out); }
      if (p === '/export') { if (!this.ok('admins', uid)) throw new Stop(403, 'permission-denied'); const o = {}; for (const r of this.sql.exec('SELECT path, data FROM docs')) o[r.path] = JSON.parse(r.data); return Response.json({at:Date.now(), docs:o}); }
      if (p === '/import' || p === '/seal') {
        if (!this.env.OWNER_UID || uid !== this.env.OWNER_UID) throw new Stop(403, 'permission-denied');
        if (await this.ctx.storage.get('sealed')) throw new Stop(409, 'sealed');
        if (p === '/seal') { await this.ctx.storage.put('sealed', Date.now()); return Response.json({ok:true}); }
        const docs = (await req.json()).docs || {}, bad = Object.keys(docs).filter(k => !PATH.test(k)); if (bad.length) throw new Stop(400, 'path', {bad:bad.slice(0, 5)});
        this.ctx.storage.transactionSync(() => { for (const k in docs) this.put(k, docs[k]); });
        return Response.json({ok:true, in:Object.keys(docs).length, total:this.sql.exec('SELECT COUNT(*) n FROM docs').one().n});
      }
      throw new Stop(404, 'not-found');
    } catch (e) { if (!(e instanceof Stop)) console.log(e && e.stack); return Response.json(Object.assign({error:e instanceof Stop ? e.code : 'server'}, e.more), {status:e instanceof Stop ? e.status : 500}); }
  }
  /* the first message signs the connection in: {token, role} */
  async webSocketMessage(ws, msg) {
    let m = {}; try { m = JSON.parse(msg); } catch (e) { return; }
    if (!m.token || !['customer', 'rider', 'admin'].includes(m.role)) return ws.close(4400, 'bad');
    let uid; try { uid = await whois(m.token, this.env); } catch (e) { return ws.close(e.status === 503 ? 4503 : 4401, e.code); }
    ws.serializeAttachment({uid, role:m.role}); ws.send(JSON.stringify(this.all(uid, m.role)));
  }
  webSocketClose(ws, code) { try { ws.close(code === 1005 || code === 1006 ? 1000 : code); } catch (e) {} }
}

export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin') || '', local = !!env.JWKS_URL && /^http:\/\/localhost(:\d+)?$/.test(origin), good = SITES.includes(origin) || local, p = new URL(req.url).pathname;
    const cors = {'Access-Control-Allow-Origin':good ? origin : SITES[0], 'Access-Control-Allow-Headers':'Authorization, Content-Type', 'Access-Control-Allow-Methods':'GET, POST, OPTIONS', 'Access-Control-Max-Age':'86400', Vary:'Origin'};
    const out = r => { const h = new Headers(r.headers); for (const k in cors) h.set(k, cors[k]); if (!h.has('Cache-Control')) h.set('Cache-Control', 'no-store'); return new Response(r.body, {status:r.status, headers:h}); };
    if (req.method === 'OPTIONS') return new Response(null, {status:204, headers:cors});
    const store = env.STORE.get(env.STORE.idFromName('main'));
    try {
      if (p === '/') return out(Response.json({ok:true, service:'Pakka Fresh data'}));
      if (p === '/live') { if (req.headers.get('Upgrade') !== 'websocket') throw new Stop(426, 'websocket'); if (origin && !good) throw new Stop(403, 'origin'); return store.fetch(req); }
      const pub = p === '/rates' && req.method === 'GET';
      if (!pub && !((['/doc', '/export'].includes(p) && req.method === 'GET') || (['/write', '/import', '/seal'].includes(p) && req.method === 'POST'))) throw new Stop(404, 'not-found');
      const uid = pub ? '' : await whois((req.headers.get('Authorization') || '').replace(/^Bearer /, ''), env);
      return out(await store.fetch(new Request(req.url, {method:req.method, body:req.method === 'POST' ? await req.arrayBuffer() : undefined, headers:{'X-Uid':uid, 'Content-Type':'application/json'}})));
    } catch (e) { if (!(e instanceof Stop)) console.log(e && e.stack); return out(Response.json({error:e instanceof Stop ? e.code : 'server'}, {status:e instanceof Stop ? e.status : 500})); }
  }
};
