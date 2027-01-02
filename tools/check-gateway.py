"""Asks Cashfree to accept a real order on pakkafresh.com, the way a customer's phone does, then cancels it. No payment page is opened and no money moves.
The cancelled test order is unpaid, so the dashboard never shows or counts it. The result goes to assets/gateway.json, which the dashboard reads.
Run from the repo root: python3 tools/check-gateway.py   (.github/workflows/gateway.yml runs it every 3 hours)"""
from playwright.sync_api import sync_playwright
import json, os, time
JS = """async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms));
for(let i=0;i<120&&!(window.PF&&PF.get()&&PF.get().ready);i++)await w(500);
if(!window.PF||!PF.get().ready)return{setup:'site data did not load'};
if(!await PF.signedIn())return{setup:'sign-in failed'};
const a={name:'Claude payment test',phone:'90597 99938',flat:'TEST',apt:'Test order, do not deliver',line:'TEST, Test order, do not deliver, Madhapur',landmark:'',area:'madhapur',gps:{lat:17.4483,lng:78.3915}};
if(!PF.get().me)await PF.act.register({name:a.name,phone:a.phone,line:a.line,landmark:'',area:a.area});
const s=PF.get(),item=['chicken-curry-cut','chicken-curry-skinless','mutton-curry-cut','natu-curry-cut'].find(k=>PF.canSell(s,k));
if(!item)return{setup:'no item on sale'};
const d=PF.dayIso(2),id=await PF.act.place({[item]:1000*Math.max(1,Math.ceil(PF.minOrder(s)/s.items[item].price))},'',a,{day:PF.dateLabel(d),label:PF.SLOTS[1],date:d,i:1},'upi','','website','Automatic payment check, ignore');
if(!id)return{setup:'order was not saved'};
let r={};try{r=await PF.gwCall('/start',id)}catch(e){r={error:String(e)}}
try{await PF.act.cancel(id)}catch(e){}
for(let i=0;i<20&&!(PF.find(id)||{}).cancel;i++)await w(300);
return{id,ok:!!r.session&&r.mode==='production',error:r.error||'',order:(PF.find(id)||{}).status}}"""
def once():
    px = os.environ.get('HTTPS_PROXY')
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'], proxy={'server': px} if px else None)
        try:
            g = b.new_page(); g.add_init_script("try{sessionStorage.setItem('pf-intro','1')}catch(e){}")
            g.goto('https://pakkafresh.com/', wait_until='load', timeout=60000); return g.evaluate(JS)
        finally: b.close()
SAY = {'gateway':'Cashfree refused the order', 'rate':'The rates did not match', 'offline':'The payment server did not answer', 'not-set-up':'The payment server has no Cashfree keys'}
for n in (1, 2, 3):   # a second and third try a minute apart, so one slow moment is not reported as a failure
    try: r = once()
    except Exception as e: r = {'setup': type(e).__name__}
    print('try', n, r, flush=True)
    if r.get('ok') or n == 3: break
    time.sleep(60)
state = 'ok' if r.get('ok') else 'unknown' if r.get('setup') else 'down'
row = {'t': int(time.time() * 1000), 'state': state, 'note': 'Cashfree accepted a test order' if state == 'ok' else SAY.get(r.get('error'), 'Cashfree did not start the payment') if state == 'down' else 'The test could not run'}
F = 'assets/gateway.json'
runs = json.load(open(F))['runs'] if os.path.exists(F) else []
json.dump({'runs': ([row] + runs)[:56]}, open(F, 'w'), indent=0)   # 7 days
print('RESULT', state)
