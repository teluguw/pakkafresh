"""Puts the customer reviews on every shop page. index.html holds the one master list (ul#rvs): add or edit a review there,
then run from the repo root: python3 tools/reviews.py
Each page shows all of them, the most relevant first. Only real customer messages, word for word."""
import re, subprocess
LI = re.findall(r'<li>.*?</li>', re.search(r'<ul class="rvs" id="rvs".*?</ul>', open('index.html').read(), re.S).group(0), re.S)
who = lambda li: re.search(r'<span><b>(.*?)</b>', li).group(1).lower()
# page path -> words looked for in "Natu kodi customer, KPHB"; earlier words count more
WANT = {'chicken':['chicken'], 'natu-kodi':['natu kodi'], 'mutton/liver':['liver'], 'mutton/boti':['boti','liver'], 'mutton':['bheja','boti'], 'pickles':['pickles'],
        'areas/kphb':['kphb'], 'areas/manikonda':['manikonda'], 'areas/sanath-nagar':['erragadda']}
ARROW = '<button type="button" aria-label="{}" onclick="var l=this.closest(\'.rv\').querySelector(\'ul\');l.scrollBy({{left:{}l.firstElementChild.offsetWidth+14,behavior:\'smooth\'}})"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="{}"/></svg></button>'
BTN = ARROW.format('Previous reviews', '-', 'M15 5l-7 7 7 7').replace("-l.firstElementChild.offsetWidth+14", "-l.firstElementChild.offsetWidth-14") + ARROW.format('Next reviews', '', 'M9 5l7 7-7 7')
def block(path):
    words = next((w for k, w in sorted(WANT.items(), key=lambda x: -len(x[0])) if path.startswith(k)), [])
    L = sorted(LI, key=lambda li: next((i for i, w in enumerate(words) if w in who(li)), 99))
    return f'<!--reviews--><section class="rv" aria-labelledby="rvt"><div class="rvh"><h2 id="rvt">What our customers say</h2>{BTN}</div>\n<ul tabindex="0" aria-label="Customer reviews">\n' + '\n'.join(L) + '\n</ul></section><!--/reviews-->\n'
n = 0
for p in subprocess.check_output(['git','ls-files','-co','--exclude-standard','*/index.html'], text=True).split():
    s = open(p).read()
    if 'category.css' not in s: continue
    s = re.sub(r'<!--reviews-->.*?<!--/reviews-->\n', '', s, flags=re.S)
    s = re.sub(r'<div class="card"><h2>What a customer said</h2>\n.*?</p></div>\n', '', s, flags=re.S)
    assert '<div class="two">' in s, p
    s = s.replace('<div class="two">', block(p) + '<div class="two">', 1)
    s = re.sub(r'category\.css\?v=\w+', 'category.css?v=20270102rev', s)
    open(p, 'w').write(s); n += 1
print(len(LI), 'reviews on', n, 'pages')
