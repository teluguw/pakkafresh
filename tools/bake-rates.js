/* Writes today's rates from the dashboard into the page source, so Google and AI search tools read them without running scripts.
   Same text and product data as assets/rates.js shows live. Run from the repo root: node tools/bake-rates.js
   .github/workflows/rates.yml runs it through the day; pages change only when a rate, the stock or the date changes. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const SITE = 'https://pakkafresh.com', el = () => ({getAttribute:() => null, setAttribute(){}, appendChild(){}, style:{}, classList:{add(){}, remove(){}}, addEventListener(){}});
const w = {fetch, console, setTimeout, clearTimeout, setInterval:() => 0, clearInterval(){}, URL, Intl, location:{search:'', origin:SITE, href:SITE + '/', hash:''}, navigator:{userAgent:'bake'},
  localStorage:{getItem:() => null, setItem(){}, removeItem(){}}, sessionStorage:{getItem:() => null, setItem(){}}, addEventListener(){}, removeEventListener(){},
  document:Object.assign(el(), {readyState:'complete', querySelectorAll:() => [], querySelector:() => null, getElementById:() => null, createElement:el, head:el(), body:el(), documentElement:el()})};
w.window = w; w.self = w; vm.createContext(w);
for (const f of ['appcore/config.js', 'appcore/core.js', 'assets/rates.js']) vm.runInContext(fs.readFileSync(f, 'utf8'), w, {filename:f});
const esc = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
(async () => {
  const PF = w.PF, s = await PF.quick(), day = new Date().toLocaleDateString('en-IN', {day:'numeric', month:'long', year:'numeric', timeZone:'Asia/Kolkata'}), fee = '₹' + PF.fees(s, 1000).delivery;
  if (!s || !s.items || !(s.items['chicken-curry-cut'] || {}).price) throw new Error('No rates came back, nothing changed');
  let n = 0;
  const page = f => { const a = fs.readFileSync(f, 'utf8');
    let h = a.replace(/(<(\w+)[^>]*\sdata-rate="([\w-]+)"[^>]*>)[^<]*(<\/\2>)/g, (m, o, t, id, c) => { const it = s.items[id]; if (!it || !PF.ITEM[id]) return m;
      return o + (PF.canSell(s, id) ? esc(PF.rateTxt(id, it.price)) : (/data-off="([^"]*)"/.exec(o) || [0, 'Not available today'])[1]) + c; });
    h = h.replace(/(<(\w+)[^>]*\sdata-fee(?:="")?[^>]*>)[^<]*(<\/\2>)/g, (m, o, t, c) => o + fee + c).replace(/(<(\w+)[^>]*\sdata-day(?:="")?[^>]*>)[^<]*(<\/\2>)/g, (m, o, t, c) => o + day + c);
    const id = (/<body[^>]*\sdata-item="([\w-]+)"/.exec(h) || [])[1];
    if (id) { const url = (/<link rel="canonical" href="([^"]+)"/.exec(h) || [])[1], ld = w.PF_LD(s, id, url, SITE).replace(/</g, '\\u003c');
      h = h.replace(/<script type="application\/ld\+json" id="ld-item">.*?<\/script>\n?/s, ''); if (ld) h = h.replace('</head>', () => '<script type="application/ld+json" id="ld-item">' + ld + '</script>\n</head>'); }
    if (h !== a) { fs.writeFileSync(f, h); n++; } };
  const walk = d => fs.readdirSync(d, {withFileTypes:true}).forEach(e => { const p = path.join(d, e.name);
    if (e.isDirectory()) { if (!/^(\.git|\.github|admin|app|rider|appcore|node_modules)$/.test(p)) walk(p); } else if (/\.html$/.test(p) && /\sdata-(rate|fee|day|item)\b/.test(fs.readFileSync(p, 'utf8'))) page(p); });
  walk('.'); console.log(n + ' pages updated, ' + day); process.exit(0);
})().catch(e => { console.error(e.message); process.exit(1); });
