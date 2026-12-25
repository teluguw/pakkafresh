"""Builds appcore/places.json, the place list behind the address suggestions.
Data: (c) OpenStreetMap contributors, ODbL. Input: Overpass JSON files in the folder given as argument 1."""
import json, math, re, sys, glob, os, collections
D = sys.argv[1]; km = lambda a, b: math.hypot((a[0]-b[0])*111, (a[1]-b[1])*106)
ld = lambda f: (json.load(open(f))['elements'] if os.path.exists(f) and open(f).read(1) == '{' else [])
pt = lambda e: (e['lat'], e['lon']) if 'lat' in e else (e['center']['lat'], e['center']['lon'])
def nm(t):
    n = t.get('name:en') or t['name']; n = re.sub(r'\s+', ' ', n).strip(' ,.-')
    return n if re.search('[A-Za-z]{2}', n) and len(n) <= 60 else ''
out = []
for e in ld(D+'/places.json'):
    t = e['tags']; n = nm(t)
    if n and t['place'] not in ('islet','city','plot','yes','square'): out.append([n, 'a', *pt(e), {'suburb':3,'town':3,'village':2}.get(t['place'], 1)])
have = lambda n: any(o[0].lower() == n.lower() for o in out)
# areas people name often that the map lacks or spells differently (approximate centres)
for n, a, b in [('Kompally',17.5440,78.4870),('KPHB Colony',17.4933,78.3990),('Kukatpally',17.4948,78.3996),('Madhura Nagar',17.4387,78.4391),('Moti Nagar',17.4508,78.4222),('Yousufguda',17.4370,78.4290),('Jubilee Hills',17.4325,78.4070),('Banjara Hills',17.4177,78.4399),('HITEC City',17.4474,78.3762),('Madhapur',17.4483,78.3915),('Gachibowli',17.4401,78.3489),('Kondapur',17.4622,78.3568),('Manikonda',17.4023,78.3870),('Nanakramguda',17.4159,78.3426),('Financial District',17.4120,78.3380),('Miyapur',17.4968,78.3614),('Nizampet',17.5190,78.3830),('Pragathi Nagar',17.5180,78.3960),('Secunderabad',17.4399,78.4983),('Dilsukhnagar',17.3688,78.5247),('LB Nagar',17.3457,78.5522),('Uppal',17.4058,78.5591),('Bachupally',17.5437,78.3646),('Patancheru',17.5333,78.2645),('Tellapur',17.4640,78.2860),('Kokapet',17.3960,78.3390),('Narsingi',17.3870,78.3570),('Mehdipatnam',17.3943,78.4343),('Punjagutta',17.4250,78.4500),('Ameerpet',17.4375,78.4483),('SR Nagar',17.4440,78.4450),('Tolichowki',17.4000,78.4140),('Shamshabad',17.2600,78.3960),('Kothaguda',17.4640,78.3660)]:
    out = [o for o in out if not (o[1] == 'a' and o[0].lower() == n.lower() and km((o[2],o[3]),(a,b)) < 3)]; out.append([n, 'a', a, b, 3])
for e in ld(D+'/build.json'):
    n = nm(e['tags'])
    if n: out.append([n, 'b', *pt(e), 0])
for e in ld(D+'/poi.json'):
    n = nm(e['tags'])
    if n: out.append([n, 'b' if e['tags'].get('building') in ('apartments','residential') else 'p', *pt(e), 0])
seen = set()
for f in sorted(glob.glob(D+'/r[0-9]*.json')):
    for e in ld(f):
        n = nm(e['tags'])
        if n and e['id'] not in seen: seen.add(e['id']); out.append([n, 'r', *pt(e), 0])
# one entry per name within a kilometre (roads 1.5 km); areas win over buildings, buildings over the rest
out.sort(key=lambda o: ('abpr'.index(o[1]), -o[4])); by = collections.defaultdict(list); res = []
for o in out:
    k = re.sub('[^a-z0-9]', '', o[0].lower())
    if any(km((o[2],o[3]),(x[2],x[3])) < (1.5 if o[1] == 'r' else 1) for x in by[k]): continue
    by[k].append(o); res.append(o)
A = [o for o in res if o[1] == 'a']; ai = {id(o): i for i, o in enumerate(A)}; rows = []
for o in res:   # last value: which area it is in
    c = min((x for x in A if x is not o and x[4] >= 2), key=lambda x: km((o[2],o[3]),(x[2],x[3])))
    rows.append([o[0], o[1], round(o[2]*1e5), round(o[3]*1e5), ai[id(c)] if o[4] < 3 and km((o[2],o[3]),(c[2],c[3])) < 3 else -1])
json.dump(rows, open('appcore/places.json','w'), ensure_ascii=False, separators=(',',':'))
print(len(rows), collections.Counter(r[1] for r in rows), os.path.getsize('appcore/places.json'))
