"""Builds /areas/ and one page per live delivery area from the /chicken/ page's head and footer. Run from the repo root: python3 tools/areas.py
Every place named on a page is checked against the same distance rule the checkout uses (fromGps in appcore/core.js)."""
import json, math, os, re, sys
G = {k:(float(a), float(b)) for k, a, b in re.findall(r'(\w+):\[([\d.]+),([\d.]+)\]', re.search(r'const GEO = (.*?);', open('appcore/core.js').read()).group(1))}
OUT = [(17.4250,78.4500),(17.4375,78.4483),(17.4118,78.4622),(17.4030,78.4508),(17.3943,78.4343)]
km = lambda a, b: math.hypot((a[0]-b[0])*111, (a[1]-b[1])*106)
def zone(p):
    c = [(km(p, g), k) for k, g in G.items() if km(p, g) <= (1 if k == 'sanathnagar' else 4)]
    if not c: return None
    d, k = min(c); return None if any(km(p, o) < d for o in OUT) else k
# id: slug, name, Telugu "in <area>", places
A = {
 'kondapur':('kondapur','Kondapur','కొండాపూర్‌లో',['Kothaguda','Gouthami Colony','Raghavendra Colony','Raja Rajeshwari Nagar','Whitefields','Masjid Banda','Izzat Nagar','Marthanda Nagar','Sriram Nagar','Doyens Township','Aparna Heights']),
 'gachibowli':('gachibowli','Gachibowli','గచ్చిబౌలిలో',['Anjaiah Nagar','J V Colony','Mourya Ranga Prasad Avenue','Telecom Nagar','Lake View Residency','Ramky Towers','My Home Vihanga','SMR Vinay Symphony']),
 'madhapur':('madhapur','Madhapur','మాదాపూర్‌లో',['Ayyappa Society Colony','Kavuri Hills','Vittal Rao Nagar','Guttala Begumpet','Parvatha Nagar','Chanda Naik Thanda','Khanmet']),
 'hitech':('hitec-city','HITEC City','హైటెక్ సిటీలో',['Khanmet','Telecom Nagar','My Home Navadweepa','Vasavi Shanthinikethan','Techno Residency','Pioneer Towers']),
 'jubilee':('jubilee-hills','Jubilee Hills','జూబ్లీహిల్స్‌లో',['Film Nagar','Journalist Colony','Prashasan Nagar','Nandagiri Hills','Gayatri Hills','Silent Valley Hills','CBI Colony','Nyaya Vihar','Deen Dayal Nagar']),
 'banjara':('banjara-hills','Banjara Hills','బంజారాహిల్స్‌లో',['Nandi Nagar','NBT Nagar','Green Valley','Ministers Colony','Gauri Shankar Nagar','Venkateswara Colony','Vimal Nagar']),
 'yousufguda':('yousufguda','Yousufguda','యూసుఫ్‌గూడలో',['Krishna Nagar','Srinagar Colony','Kamalapuri Colony','Venkatagiri','Hylam Colony','Police Colony','Prashant Nagar']),
 'madhuranagar':('madhura-nagar','Madhura Nagar','మధురానగర్‌లో',['Vengal Rao Nagar','Yellareddyguda','Lata Enclave','Padala Ramareddy Colony']),
 'motinagar':('moti-nagar','Moti Nagar','మోతీ నగర్‌లో',['Kalyan Nagar','Borabanda','Moosapet','Bharath Nagar','Allapur','AG Colony','MNR Puram','Ramarao Nagar','Sultan Nagar']),
 'sanathnagar':('sanath-nagar','Sanath Nagar','సనత్‌నగర్‌లో',['Erragadda','Shivaji Nagar','Lodha Casa Paradiso','Sai Krishna Towers']),
 'kphb':('kphb','KPHB','కేపీహెచ్‌బీలో',['KPHB Colony','Kukatpally','Vasanth Nagar','Vivekananda Nagar','Balaji Nagar','Bhagyanagar Colony','Samatha Nagar','HMT Hills','Satavahana Nagar','AS Raju Nagar','Chaitanya Nagar']),
 'manikonda':('manikonda','Manikonda','మణికొండలో',['Puppalguda','Neknampur','Shaikpet','Raidurg','Secretariat Employees Colony','OU Staff Colony','Jaihind Nagar Colony','Pioneer Colony','Samatha Colony']),
 'nanakramguda':('nanakramguda','Nanakramguda','నానక్‌రామ్‌గూడలో',['Khajaguda','Prestige High Fields','Jayabheri Orange County','Trendset Winz','Weaker Section Colony']),
 'findist':('financial-district','Financial District','ఫైనాన్షియల్ డిస్ట్రిక్ట్‌లో',['Gowlidoddi','Shanthi Nagar','Kokapet','Prestige Tranquil','Jayabheri The Peak']),
}
P = {}
for n, t, la, lo, _ in json.load(open('appcore/places.json')):
    if t in 'ab': P.setdefault(n, []).append((la/1e5, lo/1e5))
places = {}
for k, (_, name, _, L) in A.items():
    keep = [n for n in L if any(zone(p) in A and km(p, G[k]) < 5 for p in P.get(n, []))]
    if set(L) - set(keep): print('left out', name, set(L) - set(keep))
    places[k] = keep
SRC = open('chicken/index.html').read(); HEAD, REST = SRC.split('<main class="wrap">'); FOOT = REST.split('</main>')[1]
HEAD = re.sub(r' aria-current="page"', '', HEAD).replace('href="/#chicken">Order now', 'href="/">Order now')
def page(slug, title, desc, crumbs, body):
    url = 'https://pakkafresh.com/areas/' + (slug + '/' if slug else ''); h = HEAD
    h = re.sub(r'<title>.*?</title>', lambda m: f'<title>{title}</title>', h)
    h = re.sub(r'(<meta (?:name="description"|property="og:description") content=").*?"', lambda m: m.group(1) + desc + '"', h)
    h = re.sub(r'(<meta property="og:title" content=").*?"', lambda m: m.group(1) + title + '"', h)
    h = h.replace('https://pakkafresh.com/chicken/"', url + '"', 2)
    ld = {'@context':'https://schema.org','@type':'BreadcrumbList','itemListElement':[{'@type':'ListItem','position':i+1,'name':n,'item':'https://pakkafresh.com'+u} for i, (n, u) in enumerate(crumbs)]}
    h = re.sub(r'<script type="application/ld\+json">.*?</script>', lambda m: '<script type="application/ld+json">' + json.dumps(ld) + '</script>', h)
    d = 'areas/' + slug; os.makedirs(d, exist_ok=True); open(d + '/index.html', 'w').write(h + '<main class="wrap">\n' + body + '\n</main>' + FOOT)
join = lambda L: L[0] if len(L) == 1 else ', '.join(L[:-1]) + ' and ' + L[-1]
def item(id, img, name, te, href):
    return f'<li><img src="/assets/img/g-p-{img}-240.webp" width="240" height="240" alt="{name}" loading="lazy"><div class="b"><h3><a href="{href}">{name}</a></h3><span class="te" lang="te">{te}</span><span class="r" data-rate="{id}">See today’s rate</span></div></li>'
# real customer messages, shown only on the page of the area they came from
REV = {'kphb': '<div class="card"><h2>What a customer said</h2>\n<blockquote style="margin:0"><p>The Natukodi you sent was extremely fresh and tasted really good! We loved the quality. Please continue providing the same freshness and quality.</p><p>The delivery was also right on time. Wishing you great success.</p></blockquote>\n<p class="note">Natu kodi customer, KPHB. WhatsApp message, 27 December 2026</p></div>\n', 'manikonda': '<div class="card"><h2>What a customer said</h2>\n<blockquote style="margin:0"><p>Hi, miru morning delivery chesina meat was really good and on time lo delivery chesaru nisanganey meat Pakka fresh ga unndhi 😁 my experience was really good with Pakka fresh</p></blockquote>\n<p class="note">Bheja and liver customer, Manikonda. WhatsApp message, 31 December 2026</p></div>\n<div class="card"><h2>What a customer said</h2>\n<blockquote style="margin:0"><p>The quality of the chicken was very good, and having it delivered exactly at 9am is truly appreciable.</p><p>Im definitely going to order regularly from your website and will suggest to people around me.</p></blockquote>\n<p class="note">Chicken customer, Manikonda. WhatsApp message, 26 December 2026</p></div>\n<div class="card"><h2>What a customer said</h2>\n<blockquote style="margin:0"><p>Today I ordered first time as my friend suggest me so I thought to try and I ordered 250 grams botti and 250 gramsmutton liver ur mutton meat is fresh so continue the same quality u will get more orders</p></blockquote>\n<p class="note">Boti and liver customer, Manikonda. WhatsApp message, 27 December 2026</p></div>\n'}
ITEMS = '\n'.join([item('chicken-curry-cut','chicken-curry-cut','Chicken curry cut, with skin','చికెన్ కర్రీ కట్, చర్మంతో','/chicken/curry-cut/'), item('chicken-curry-skinless','chicken-curry-skinless','Chicken curry cut, skinless','చికెన్ కర్రీ కట్, స్కిన్‌లెస్','/chicken/skinless/'),
  item('chicken-boneless','chicken-boneless','Chicken boneless','బోన్‌లెస్ చికెన్','/chicken/boneless/'), item('mutton-curry-cut','mutton-curry-cut','Mutton curry cut','మటన్ కర్రీ కట్','/mutton/curry-cut/'),
  item('natu-curry-cut','natu-curry-cut','Natu kodi, whole bird','నాటు కోడి','/natu-kodi/'), item('eggs-farm','eggs-farm','Farm eggs','ఫారం కోడి గుడ్లు','/eggs/')])
SLOTS = re.search(r'<ul><li><b>6:00.*?</ul>', SRC, re.S).group(0)
for k, (slug, name, te, _) in A.items():
    near = sorted((x for x in A if x != k), key=lambda x: km(G[x], G[k]))[:4]
    page(slug, f'Fresh Chicken and Mutton Delivery in {name} | Pakka Fresh',
      f"Chicken, mutton, natu kodi and eggs delivered in {name}, Hyderabad. Cut after you order, never frozen. See today's rates and book a slot.",
      [('Pakka Fresh','/'),('Delivery areas','/areas/'),(name,f'/areas/{slug}/')], f'''<p class="crumb"><a href="/">Pakka Fresh</a> › <a href="/areas/">Delivery areas</a> › {name}</p>
<h1>Fresh chicken and mutton delivery in {name}</h1>
<span class="te" lang="te">{te} తాజా చికెన్, మటన్ హోమ్ డెలివరీ</span>
<p class="lead" style="margin-top:12px">We deliver to homes in {name} every day. Pick your cuts and a slot; we cut the meat after you order, never freeze it, and bring it to your door.</p>
<a class="cta" href="/">Order for {name}</a>
<h2 class="sec">Today's rates in {name}</h2>
<ul class="items">
{ITEMS}
</ul>
<ul class="more"><li><a href="/chicken/">All chicken cuts</a></li><li><a href="/mutton/">All mutton cuts</a></li><li><a href="/pickles/">Andhra pickles</a></li></ul>
<div class="two">
<div class="card"><h2>Where we deliver around {name}</h2>
<p>{join(places[k])}, along with other homes and apartments nearby.</p>
<p>At checkout, share your location or type your address. It tells you straight away if we reach you.</p></div>
<div class="card"><h2>Delivery slots</h2>
{SLOTS}
<p>Delivery is <span data-fee>₹49</span> on every order. The minimum order is ₹450 of items. <a href="/delivery/">Delivery policy</a></p></div>
</div>
{REV.get(k, '')}<h2 class="sec">Nearby areas we also serve</h2>
<ul class="more">{''.join(f'<li><a href="/areas/{A[x][0]}/">{A[x][1]}</a></li>' for x in near)}<li><a href="/areas/">All areas</a></li></ul>
<p class="note" style="margin-top:28px;font-size:13px">Place names © <a href="https://www.openstreetmap.org/copyright" rel="noopener">OpenStreetMap contributors</a></p>''')
page('', 'Areas We Deliver Fresh Meat in Hyderabad | Pakka Fresh', 'Pakka Fresh delivers fresh chicken, mutton, natu kodi and eggs across west and central Hyderabad. Find your area and see the delivery slots.',
  [('Pakka Fresh','/'),('Delivery areas','/areas/')], f'''<p class="crumb"><a href="/">Pakka Fresh</a> › Delivery areas</p>
<h1>Areas we deliver to in Hyderabad</h1>
<span class="te" lang="te">హైదరాబాద్‌లో మేము డెలివరీ చేసే ప్రాంతాలు</span>
<p class="lead" style="margin-top:12px">Fresh chicken, mutton, natu kodi and eggs, delivered every day in these areas. More are coming soon.</p>
<div class="two">
''' + '\n'.join(f'<div class="card"><h2><a href="/areas/{s}/">{n}</a></h2><p>{join(places[k][:6])}</p></div>' for k, (s, n, _, _) in A.items()) + '''
</div>
<a class="cta" href="/">See rates and order</a>
<p class="note" style="margin-top:28px;font-size:13px">Place names © <a href="https://www.openstreetmap.org/copyright" rel="noopener">OpenStreetMap contributors</a></p>''')
# link the area names wherever the site lists them
OLD = 'Madhapur, HITEC City, Jubilee Hills, Banjara Hills, Yousufguda, Madhura Nagar, Moti Nagar, Sanath Nagar, KPHB, Gachibowli, Kondapur, Manikonda and Nanakramguda.'
order = ['madhapur','hitech','jubilee','banjara','yousufguda','madhuranagar','motinagar','sanathnagar','kphb','gachibowli','kondapur','manikonda','nanakramguda','findist']
NEW = join([f'<a href="/areas/{A[k][0]}/">{A[k][1]}</a>' for k in order]) + '.'
for r, _, fs in os.walk('.'):
    if '.git' in r or r.startswith(('./admin','./rider','./app')): continue
    for f in fs:
        if f.endswith('.html'):
            p = r + '/' + f; s = open(p).read()
            if OLD in s: open(p, 'w').write(s.replace(OLD, NEW)); print('linked', p)
# sitemap
s = open('sitemap.xml').read(); s = re.sub(r'  <url><loc>https://pakkafresh.com/areas/.*?</url>\n', '', s); day = sys.argv[1]
s = s.replace('  <url><loc>https://pakkafresh.com/policies/', ''.join(f'  <url><loc>https://pakkafresh.com/areas/{x}</loc><lastmod>{day}</lastmod></url>\n' for x in [''] + [a[0] + '/' for a in A.values()]) + '  <url><loc>https://pakkafresh.com/policies/')
s = re.sub(r'(<loc>https://pakkafresh.com/(?:|delivery/|eggs/|pickles/|natu-kodi/|fish-prawns/|(?:chicken|mutton)/[\w-]*/?)</loc><lastmod>)[\d-]+', lambda m: m.group(1) + day, s)
open('sitemap.xml', 'w').write(s)
