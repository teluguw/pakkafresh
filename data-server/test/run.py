"""Runs the data server on this computer with made-up logins and takes a real browser through an order: website, dashboard, delivery app.
No Firebase, Cashfree or live data is touched. Needs: npm i wrangler (WRANGLER=path to it), pip install playwright cryptography
Run from the repo root: python3 data-server/test/run.py"""
import signal, base64, json, os, subprocess, tempfile, threading, time, urllib.request, urllib.error, http.server, functools, shutil
from cryptography.hazmat.primitives.asymmetric import rsa, padding
from cryptography.hazmat.primitives import hashes
from playwright.sync_api import sync_playwright
b64 = lambda b: base64.urlsafe_b64encode(b).rstrip(b'=').decode()
KEY = rsa.generate_private_key(65537, 2048); BAD = rsa.generate_private_key(65537, 2048)
num = lambda n: b64(n.to_bytes((n.bit_length() + 7)//8, 'big'))
pub = KEY.public_key().public_numbers()
def tok(uid, key=KEY, **k):
    t = int(time.time()); c = dict(aud='pakka-fresh', iss='https://securetoken.google.com/pakka-fresh', sub=uid, user_id=uid, iat=t, exp=t + 3600); c.update(k)
    m = b64(json.dumps({'alg':'RS256','kid':'t'}).encode()) + '.' + b64(json.dumps(c).encode())
    return m + '.' + b64(key.sign(m.encode(), padding.PKCS1v15(), hashes.SHA256()))
site = tempfile.mkdtemp(); shutil.copytree('.', site + '/s', ignore=shutil.ignore_patterns('.git')); S = site + '/s'
json.dump({'keys':[{'kty':'RSA','kid':'t','alg':'RS256','use':'sig','n':num(pub.n),'e':num(pub.e)}]}, open(S + '/jwks.json', 'w'))
c = open(S + '/appcore/config.js').read().replace('window.PF_DATA = {api:"https://pakkafresh-data.teluguvartha24.workers.dev", mode:"live"}', 'window.PF_DATA = {api:"http://localhost:8788", mode:"live"}'); assert '8788' in c; open(S + '/appcore/config.js', 'w').write(c)
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
web = http.server.ThreadingHTTPServer(('127.0.0.1', 8124), functools.partial(H, directory=S)); threading.Thread(target=web.serve_forever, daemon=True).start()
env = dict(os.environ, CI='1', WRANGLER_SEND_METRICS='false', NO_PROXY='localhost,127.0.0.1', no_proxy='localhost,127.0.0.1')
log = open(site + '/w.log', 'w')
import re
for f in ('appcore/core.js', 'data-server/worker.js'): t = open(S + '/' + f).read(); open(S + '/' + f, 'w').write(re.sub(r'CANCEL_END = \d+', 'CANCEL_END = 1798179405394', t))
start = lambda: subprocess.Popen([os.environ.get('WRANGLER', 'wrangler'), 'dev', '--port', '8788', '--ip', '127.0.0.1', '--persist-to', site + '/db', '--var', 'JWKS_URL:http://127.0.0.1:8124/jwks.json', '--var', 'OWNER_UID:owner1'], cwd='data-server', env=env, stdout=log, stderr=log, start_new_session=True)
dev = start()
op = urllib.request.build_opener(urllib.request.ProxyHandler({}))
def call(path, t=None, body=None):
    q = urllib.request.Request('http://127.0.0.1:8788' + path, data=None if body is None else json.dumps(body).encode(), headers={'Content-Type':'application/json', **({'Authorization':'Bearer ' + t} if t else {})})
    try: r = op.open(q, timeout=20); return r.status, json.loads(r.read())
    except urllib.error.HTTPError as e: return e.code, json.loads(e.read() or b'{}')
n = [0, 0]
def ok(name, good, got=''):
    n[0 if good else 1] += 1; print(('PASS ' if good else 'FAIL ') + name + ('' if good else '  got: ' + str(got)[:400]), flush=True)
try:
    for i in range(80):
        try:
            if call('/')[0] == 200: break
        except Exception: time.sleep(.5)
    own, cu, cu2, rid, rid2, new = map(tok, ['owner1', 'cust1', 'cust2', 'rider1', 'rider2', 'nobody'])
    w = lambda t, op_, path, data=None, v=None: call('/write', t, {'op':op_, 'path':path, 'data':data, 'v':v})
    def order(i, u, **k): return dict({'id':i,'uid':u,'created':int(time.time()*1000),'status':'PAYMENT_PENDING','timeline':[{'s':'PAYMENT_PENDING','t':1}],'pay':{'status':'UNPAID','method':'','test':False},'bill':{'total':339,'items':290,'delivery':49},'items':[{'id':'chicken-curry-cut','name':'Chicken Curry Cut','qty':1000,'rate':290,'amt':290,'sell':'kg','wt':'1 kg'}],'addr':{'name':'T','phone':'90000 00000','line':'x','area':'madhapur','gps':{'lat':17.44,'lng':78.39}},'slot':{'label':'9:00 AM – 12:00 PM','date':'2030-01-01','i':1},'declined':[]}, **k)
    # --- sign-in
    ok('no sign-in is refused', call('/doc?path=shared/main')[0] == 401)
    ok('a forged sign-in is refused', call('/doc?path=shared/main', tok('owner1', BAD))[0] == 401)
    ok('an expired sign-in is refused', call('/doc?path=shared/main', tok('owner1', exp=1))[0] == 401)
    ok('a sign-in for another project is refused', call('/doc?path=shared/main', tok('owner1', aud='x', iss='https://securetoken.google.com/x'))[0] == 401)
    # --- copying in
    ok('only the owner can copy data in', call('/import', cu, {'docs':{}})[0] == 403)
    ok('a stranger cannot become admin', w(new, 'merge', 'admins/nobody', {'approved':True})[0] == 403)
    old = order('PF-1000', 'cust1', status='ACCEPTED', pay={'status':'PAID','test':False})
    r = call('/import', own, {'docs':{'meta/owner':{'uid':'owner1'}, 'admins/owner1':{'name':'Owner','approved':True,'owner':True}, 'shared/main':{'items':{},'areas':{},'settings':{'payTo':{'on':True}},'partners':[]}, 'orders/PF-1000':old,
        'riders/rider1':{'name':'Ravi','phone':'1','approved':True,'online':True}, 'riders/rider2':{'name':'Imran','phone':'2','approved':True,'online':True}}})
    ok('the owner copies data in', r[0] == 200 and r[1]['total'] == 6, r)
    ok('copying is closed after sealing', call('/seal', own, {})[0] == 200 and call('/import', own, {'docs':{}})[0] == 409)
    ok('everyone reads the rates', call('/rates')[0] == 200)
    ok('a customer cannot change the rates', w(cu, 'set', 'shared/main', {}, 1)[0] == 403)
    # --- orders
    ok('a customer places an order', w(cu, 'create', 'orders/PF-1', order('PF-1', 'cust1'))[0] == 200)
    ok('an order cannot be born paid', w(cu, 'create', 'orders/PF-2', order('PF-2', 'cust1', pay={'status':'PAID'}))[0] == 403)
    ok('an order cannot be placed for someone else', w(cu, 'create', 'orders/PF-2', order('PF-2', 'cust2'))[0] == 403)
    ok('a used order number is refused', w(cu2, 'create', 'orders/PF-1', order('PF-1', 'cust2'))[0] == 409)
    ok('another customer cannot read it', call('/doc?path=orders/PF-1', cu2)[0] == 403)
    ok('the customer and the admin can', call('/doc?path=orders/PF-1', cu)[0] == 200 and call('/doc?path=orders/PF-1', own)[0] == 200)
    a = call('/doc?path=orders/PF-1', cu)[1]
    ok('a customer cannot mark it paid', w(cu, 'set', 'orders/PF-1', {**a, 'status':'PLACED', 'pay':{**a['pay'], 'status':'PAID'}}, 1)[0] == 403)
    ok('a customer cannot lower the bill', w(cu, 'set', 'orders/PF-1', {**a, 'bill':{'total':1}}, 1)[0] == 403)
    b = {**a, 'status':'PLACED', 'pay':{**a['pay'], 'status':'VERIFY'}}
    ok('a customer can say "I have paid"', w(cu, 'set', 'orders/PF-1', b, 1)[0] == 200)
    r = w(own, 'set', 'orders/PF-1', {**a, 'status':'CANCELLED'}, 1); ok('an old copy cannot overwrite a newer one', r[0] == 409 and r[1]['error'] == 'changed' and r[1]['data'] == b, r)
    ok('a partner cannot read an order that is not his', call('/doc?path=orders/PF-1', rid)[0] == 403)
    cx = {'by':'customer','reason':'x'}; late = int(time.time()*1000) + 864e5; w(own, 'create', 'orders/PF-CX', order('PF-CX', 'cust1', created=late, status='ACCEPTED', pay={'status':'PAID','test':False}))
    ox = call('/doc?path=orders/PF-CX', cu)[1]; r = w(cu, 'set', 'orders/PF-CX', {**ox, 'status':'CANCELLED', 'cancel':cx, 'pay':{**ox['pay'], 'status':'REFUND_DUE'}}, 1); ok('a customer cannot cancel a paid order', r[0] == 403, r)
    d = {**b, 'status':'OUT_FOR_DELIVERY', 'riderId':'rider1', 'pay':{**b['pay'], 'status':'PAID'}}; ok('the admin confirms and sends it out', w(own, 'set', 'orders/PF-1', d, 2)[0] == 200)
    ok('the partner reads and tracks it', call('/doc?path=orders/PF-1', rid)[0] == 200 and w(rid, 'patch', 'orders/PF-1', {'track':{'lat':17.4,'lng':78.4}})[0] == 200)
    ok('another partner cannot', call('/doc?path=orders/PF-1', rid2)[0] == 403 and w(rid2, 'patch', 'orders/PF-1', {'track':{}})[0] == 403)
    ok('a partner cannot touch the payment', w(rid, 'patch', 'orders/PF-1', {'pay':{'status':'REFUNDED'}})[0] == 403)
    ok('a partner cannot approve himself', w(new, 'merge', 'riders/nobody', {'approved':True})[0] == 403 and w(new, 'merge', 'riders/nobody', {'approved':False,'name':'x'})[0] == 200 and w(new, 'merge', 'riders/nobody', {'approved':True})[0] == 403)
    ok('only admins read the full export', call('/export', cu)[0] == 403 and len(call('/export', own)[1]['docs']) >= 7)
    ok('odd paths are refused', w(own, 'merge', 'secrets/x', {})[0] == 400 and w(own, 'merge', 'meta/owner', {'uid':'x'})[0] == 400)
    for i in range(45): last = w(cu2, 'create', 'orders/PF-9%03d' % i, order('PF-9%03d' % i, 'cust2'))[0]
    ok('one phone cannot flood the database', last == 429, last)
    # --- daily limit on mutton brain: 10 on a Sunday, 5 on any other day
    import datetime as D
    td = D.datetime.now(D.timezone(D.timedelta(hours=5.5))).date(); SUN = next(td + D.timedelta(i) for i in range(2, 9) if (td + D.timedelta(i)).weekday() == 6); WK = next(td + D.timedelta(i) for i in range(2, 9) if (td + D.timedelta(i)).weekday() != 6)
    def bh(i, u, date, n, **k): return order(i, u, **{**dict(items=[{'id':'mutton-brain','name':'Mutton Brain (Bheja)','qty':n*1000,'rate':150,'amt':150*n,'sell':'piece','wt':str(n)}], bill={'total':150*n + 49,'items':150*n,'delivery':49}, slot={'label':'9:00 AM – 12:00 PM','date':str(date),'i':1}), **k})
    c3, c4 = tok('cust3'), tok('cust4'); sold = lambda d: call('/rates')[1]['sold'].get('mutton-brain', {}).get(str(d), 0)
    ok('weekday: 4 of 5 can be booked', w(c3, 'create', 'orders/PF-5001', bh('PF-5001', 'cust3', WK, 4))[0] == 200 and sold(WK) == 4000, sold(WK))
    r = w(c4, 'create', 'orders/PF-5002', bh('PF-5002', 'cust4', WK, 2)); ok('weekday: 2 more are refused', r[0] == 409 and r[1]['error'] == 'sold-out' and r[1]['item'] == 'mutton-brain', r)
    ok('weekday: the fifth is accepted, the sixth is not', w(c4, 'create', 'orders/PF-5003', bh('PF-5003', 'cust4', WK, 1))[0] == 200 and w(c4, 'create', 'orders/PF-5004', bh('PF-5004', 'cust4', WK, 1))[0] == 409)
    ok('other items can still be booked that day', w(c4, 'create', 'orders/PF-5005', order('PF-5005', 'cust4', slot={'label':'x','date':str(WK),'i':1}))[0] == 200)
    ok('Sunday: 10 can be booked, not 11', w(c3, 'create', 'orders/PF-5006', bh('PF-5006', 'cust3', SUN, 11))[0] == 409 and w(c3, 'create', 'orders/PF-5006', bh('PF-5006', 'cust3', SUN, 10))[0] == 200 and w(c4, 'create', 'orders/PF-5007', bh('PF-5007', 'cust4', SUN, 1))[0] == 409)
    x = call('/doc?path=orders/PF-5006', c3)[1]; ok('a cancelled order gives its pieces back', w(c3, 'set', 'orders/PF-5006', {**x, 'status':'CANCELLED'}, 1)[0] == 200 and sold(SUN) == 0, sold(SUN))
    ok('an unpaid order older than 20 minutes holds nothing', w(c3, 'create', 'orders/PF-5008', bh('PF-5008', 'cust3', SUN, 3, created=int(time.time()*1000) - 21*60000))[0] == 200 and sold(SUN) == 0, sold(SUN))
    # --- the real pages
    stub = "window.firebase={initializeApp(){},auth:Object.assign(()=>window.__a,{})};window.__a={currentUser:null,signInAnonymously:async()=>{},signOut:async()=>{},onAuthStateChanged(f){this.currentUser={uid:'%s',isAnonymous:%s,email:'',getIdToken:async()=>'%s'};setTimeout(()=>f(this.currentUser),50)}};"
    with sync_playwright() as p:
        br = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--no-proxy-server'])
        def page(uid, path, role):
            x = br.new_context(viewport={'width':1200,'height':800}); g = x.new_page(); g.errs = []; g.fs = []; g.on('pageerror', lambda e: g.errs.append(path + ' ' + (e.stack or str(e))[:500])); g.on('request', lambda q: g.fs.append(q.url) if 'firestore.googleapis' in q.url else None)
            g.add_init_script("try{sessionStorage.setItem('pf-intro','1')}catch(e){}")
            def rt(r):
                u = r.request.url
                if u.startswith(('http://localhost:8124', 'http://localhost:8788', 'data:', 'blob:')): return r.continue_()
                if 'firebase-app' in u: return r.fulfill(content_type='text/javascript', body=stub % (uid, 'false' if role == 'admin' else 'true', tok(uid)))
                if 'firebase-auth' in u: return r.fulfill(content_type='text/javascript', body='')
                if 'workers.dev' in u: return r.fulfill(content_type='application/json', headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*'}, body='{"error":"offline"}')
                return r.abort()
            x.route('**/*', rt); g.goto('http://localhost:8124/' + path, wait_until='load'); return g
        wait = lambda g, js, arg=None: g.wait_for_function(js, arg=arg, timeout=15000)
        ad = page('owner1', 'admin/', 'admin'); wait(ad, "()=>PF.get().ready&&PF.get().orders.length>=2"); ok('the dashboard opens with every order', True)
        ad.evaluate("PF.act.setItem('chicken-curry-cut',{price:300,stock:true})"); cs = page('cust9', '', 'customer'); cs.evaluate("PF.signedIn()"); wait(cs, "()=>PF.get().ready&&PF.get().items['chicken-curry-cut'].price===300"); ok('a rate set in the dashboard shows on the website', True)
        ad.evaluate("PF.act.setItem('chicken-curry-cut',{price:310})"); wait(cs, "()=>PF.get().items['chicken-curry-cut'].price===310"); ok('a rate change reaches an open page by itself', True)
        cs.evaluate("PF.act.register({name:'Test',phone:'90000 00000',line:'x',landmark:'',area:'madhapur'})"); wait(cs, "()=>!!PF.get().me")
        oid = cs.evaluate("async()=>{const a={name:'Test',phone:'90000 00000',line:'x',landmark:'',area:'madhapur',gps:{lat:17.4483,lng:78.3915}},d=PF.dayIso(2);return PF.act.place({'chicken-curry-cut':2000},'',a,{day:PF.dateLabel(d),label:PF.SLOTS[1],date:d,i:1},'upi','','website','note')}")
        ok('the website places an order', bool(oid), oid); wait(ad, "id=>!!PF.find(id)", oid); ok('it reaches the dashboard by itself', True)
        ok('the bill uses the new rate', cs.evaluate("id=>PF.find(id).bill.total", oid) == 669, cs.evaluate("id=>PF.find(id).bill", oid))
        ok('the customer says it is paid', cs.evaluate("id=>PF.act.sentPayment(id,'upi','')", oid) == 'ok'); wait(ad, "id=>PF.find(id).pay.status==='VERIFY'", oid)
        ok('the dashboard confirms the payment', ad.evaluate("id=>PF.act.confirmPay(id,'')", oid) == 'ok'); wait(cs, "id=>PF.find(id).status==='ACCEPTED'", oid); ok('the customer sees it confirmed', True)
        cs.evaluate("id=>{const n=PF.noCancel;const b=document.createElement('button');b.dataset.track=id;document.body.append(b);b.click();b.remove()}", oid); cs.wait_for_timeout(800)
        ok('no cancel button on a paid order', cs.evaluate("id=>PF.find(id).created<Date.now()&&PF.noCancel(PF.find(id))===true&&!document.querySelector('[data-cancel]')&&document.body.innerText.includes('Confirmed orders cannot be cancelled')", oid), oid); cs.screenshot(path='/tmp/track.png')
        ok('the site refuses to cancel it too', cs.evaluate("id=>PF.act.cancel(id)", oid) is False)
        u2 = cs.evaluate("async()=>{const a={name:'Test',phone:'90000 00000',line:'x',landmark:'',area:'madhapur',gps:{lat:17.4483,lng:78.3915}},d=PF.dayIso(2);return PF.act.place({'chicken-curry-cut':2000},'',a,{day:PF.dateLabel(d),label:PF.SLOTS[1],date:d,i:1},'upi','','website','note')}")
        cs.evaluate("id=>{const b=document.createElement('button');b.dataset.track=id;document.body.append(b);b.click();b.remove()}", u2); cs.wait_for_timeout(800); ok('an unpaid order can be removed', cs.evaluate("()=>(document.querySelector('[data-cancel]')||{}).textContent") == 'Remove this unpaid order'); ok('and it goes', cs.evaluate("id=>PF.act.cancel(id)", u2) is True); cs.evaluate("()=>document.querySelector('[data-close=ok]').click()")
        # the daily limit on the pages: WK is full, SUN is free
        nm = "()=>({wk:PF.leftOn('mutton-brain','%s'),sun:PF.leftOn('mutton-brain','%s'),max:PF.maxQty('mutton-brain')})" % (WK, SUN)
        r = cs.evaluate(nm); ok('the website knows what is left', r == {'wk':0,'sun':10000,'max':10000}, r)
        cs.click('[data-c=mutton]'); cs.wait_for_selector('[data-row=mutton-brain] .vr.out'); ok('the card names the sold out date', 'Sold out' in cs.inner_text('[data-row=mutton-brain] .vr.out'))
        cs.click('[data-add=mutton-brain]'); [cs.click('[data-inc=mutton-brain]') for _ in range(4)]; cs.evaluate("document.querySelector('#sideGo').click()"); cs.wait_for_selector('#days .so')
        k = (WK - td).days; ok('the sold out date cannot be picked', cs.is_disabled('#days input[value="%d"]' % k) and cs.is_enabled('#days input[value="%d"]' % (SUN - td).days))
        for z, vw in (('wide', 1200), ('phone', 375)): cs.set_viewport_size({'width':vw,'height':800}); cs.evaluate("document.querySelector('#days').scrollIntoView({block:'center'})"); cs.wait_for_timeout(500); cs.screenshot(path='/tmp/co-%s.png' % z)
        cs.evaluate("document.querySelector('#coBack').click()"); cs.evaluate("document.querySelector('[data-row=mutton-brain]').scrollIntoView({block:'center'})"); cs.wait_for_timeout(700); cs.screenshot(path='/tmp/card-phone.png'); cs.set_viewport_size({'width':1200,'height':800})
        ad.evaluate("PF.act.setLimit('mutton-brain',{day:7000})"); wait(cs, "d=>PF.leftOn('mutton-brain',d)===2000", str(WK)); ok('a new limit set in the dashboard reaches the open website', True)
        ad.evaluate("PF.act.setItem('chicken-keema',{price:391})"); wait(cs, "()=>PF.get().items['chicken-keema'].price===391"); ok('other dashboard changes keep the limit', cs.evaluate("PF.get().settings.limits['mutton-brain']") == {'sun':10000,'day':7000})
        ad.evaluate("PF.act.setLimit('mutton-brain',{day:5000})"); wait(cs, "d=>PF.leftOn('mutton-brain',d)===0", str(WK))
        bo = "async d=>{const a={name:'Test',phone:'90000 00000',line:'x',landmark:'',area:'madhapur',gps:{lat:17.4483,lng:78.3915}};const id=await PF.act.place({'mutton-brain':2000},'',a,{day:'',label:PF.SLOTS[1],date:d,i:1},'upi','','website','');return [id,PF.get().why]}"
        r = cs.evaluate(bo, str(WK)); ok('a late order is told it sold out', r[0] is None and 'sold out' in r[1], r); r = cs.evaluate(bo, str(SUN)); ok('the same order for Sunday goes through', bool(r[0]), r)
        wait(cs, "d=>PF.leftOn('mutton-brain',d)===8000", str(SUN)); ok('a booking lowers what is left at once', True)
        ad.click('[data-t=rates]') if ad.query_selector('[data-t=rates]') else ad.get_by_text('Rates and stock').first.click()
        ad.wait_for_selector('[data-limit=mutton-brain]'); ad.evaluate("document.querySelector('#l-day-mutton-brain').scrollIntoView({block:'center'})"); ad.wait_for_timeout(400); ad.screenshot(path='/tmp/ad.png')
        ad.fill('#l-day-mutton-brain', '6'); ad.press('#l-day-mutton-brain', 'Tab'); wait(cs, "d=>PF.leftOn('mutton-brain',d)===1000", str(WK)); ok('typing a limit in the dashboard saves it', True)
        ad.evaluate("PF.act.setLimit('mutton-brain',{day:0,sun:0})"); wait(cs, "()=>!PF.canSell(PF.get(),'mutton-brain')"); cs.wait_for_function("()=>document.querySelector('[data-row=mutton-brain] .soon')?.textContent==='Sold out'"); ok('with every day full the item itself says Sold out', True)
        ad.evaluate("PF.act.setLimit('mutton-brain',{day:5000,sun:10000})")
        rp = page('rider1', 'rider/', 'rider'); wait(rp, "()=>PF.get().ready&&!!PF.get().me")
        ad.evaluate("id=>PF.act.setDriver(id,{name:'Ravi',phone:'1',pid:'r:rider1'})", oid); wait(rp, "id=>!!PF.find(id)", oid); ok('an assigned order appears in the driver app', True)
        ok('the driver leaves', rp.evaluate("id=>PF.act.riderGo(id,'rider1')", oid) == 'ok'); rp.evaluate("id=>PF.act.riderAt(id,{lat:17.44,lng:78.4,t:Date.now()},0,{})", oid)
        wait(cs, "id=>(PF.find(id).track||{}).lat===17.44", oid); ok('the customer sees the driver move', True)
        two = ad.evaluate("async id=>{await Promise.all([PF.act.printed(id),PF.act.notReachable(id)]);return PF.find(id)}", oid); wait(ad, "id=>PF.find(id).printed&&PF.find(id).unreachable===1", oid); ok('two changes at the same moment are both kept', True)
        ok('the driver delivers', rp.evaluate("id=>PF.act.riderDone(id,'rider1',null,null)", oid) == 'ok'); wait(ad, "id=>PF.idx(PF.find(id).status)>=9", oid); wait(cs, "id=>PF.idx(PF.find(id).status)>=9", oid); ok('everyone sees it delivered', True)
        ok('the dashboard Refresh button works', ad.evaluate("PF.refresh().then(()=>PF.get().orders.length)") >= 3)
        os.killpg(dev.pid, signal.SIGTERM); dev.wait(); time.sleep(2); dev = start()
        for i in range(80):
            try:
                if call('/')[0] == 200: break
            except Exception: time.sleep(.5)
        call('/write', own, {'op':'patch','path':'orders/' + oid,'data':{'note':'after restart'}}); cs.wait_for_function("id=>PF.find(id).note==='after restart'", arg=oid, timeout=60000); ok('after a server restart nothing is lost and open pages reconnect by themselves', True)
        ap = page('cust8', 'app/', 'customer'); wait(ap, "()=>PF.get().ready"); ok('the customer app opens', True)
        ap.evaluate("PF.act.register({name:'Test',phone:'90000 00000'})"); ap.wait_for_selector('[data-c=mutton]'); ap.click('[data-c=mutton]'); ap.click('[data-a=inc][data-id=mutton-brain]'); ap.click('.cartbar'); ap.wait_for_selector('.cal'); ok('the app closes the sold out date too', ap.locator('.cal button').nth((WK - td).days).is_disabled()); ap.set_viewport_size({'width':375,'height':800}); ap.screenshot(path='/tmp/app.png')
        ok('no page asks Firestore for anything', not (ad.fs + cs.fs + rp.fs + ap.fs), (ad.fs + cs.fs + rp.fs + ap.fs)[:3]); ok('no script errors', not (ad.errs + cs.errs + rp.errs + ap.errs), ad.errs + cs.errs + rp.errs + ap.errs)
        br.close()
except Exception as e: ok('the run finished', False, repr(e)); print(open(site + '/w.log').read()[-1500:])
finally:
    os.killpg(dev.pid, signal.SIGTERM); web.shutdown()
# --- the payment server reads the order and the rates from the data server
js = '''import W from "./c.mjs";const d={"orders/PF-12345":{uid:"u",status:"PAYMENT_PENDING",pay:{status:"UNPAID"},items:[{id:"chicken-curry-cut",qty:1000}],bill:{total:+process.argv[2]},addr:{phone:"9000000000",name:"T"}},"shared/main":{items:{"chicken-curry-cut":{price:290}},settings:{}}};
globalThis.fetch=async u=>{if(String(u).includes("firestore"))throw Error("firestore");return Response.json({order_status:"ACTIVE",order_amount:339,payment_session_id:"s"})};
const env={CASHFREE_APP_ID:"a",CASHFREE_SECRET:"b",CASHFREE_MODE:"production",DATA:{fetch:async u=>{const x=d[new URL(u).searchParams.get("path")];return x?Response.json(x):new Response("{}",{status:404})}}};
const r=await W.fetch(new Request("https://p/start",{method:"POST",headers:{Authorization:"Bearer t"},body:JSON.stringify({id:"PF-12345"})}),env,{waitUntil(){}});console.log(await r.text())'''
shutil.copy('cashfree-server/worker.js', site + '/c.mjs'); open(site + '/t.mjs', 'w').write(js); pay = lambda t: json.loads(subprocess.run(['node', site + '/t.mjs', t], capture_output=True, text=True).stdout or '{}')
ok('the payment server starts a payment from the new database', pay('339') == {'session':'s','mode':'production'}, pay('339')); ok('it refuses an order whose total was lowered', pay('100').get('error') == 'rate', pay('100'))
print('PASSED', n[0], 'FAILED', n[1])
