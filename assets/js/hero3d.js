/* Hero: layered photoreal cut-outs in WebGL with pointer parallax and scroll depth.
   Runs only on capable desktops; everyone else keeps the CSS-layered fallback in .flat */
const stage = document.getElementById('stage');
const hero = document.querySelector('.hero');
const force = /[?&]gl=1/.test(location.search);
const ok = (() => {
  if (force && stage) return true;
  if (!stage || matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  if (innerWidth < 900 || !matchMedia('(pointer:fine)').matches) return false;
  if (navigator.connection && navigator.connection.saveData) return false;
  if ((navigator.hardwareConcurrency || 4) < 4) return false;
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; }
})();

if (ok) start().catch(() => {});

async function start() {
  const THREE = await import('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js');
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(0, 0, 10);
  const S = 4.32; // stage width in world units (canvas is 124% of stage)
  const at = (u, v) => [(u - .5) * S, (.5 - v) * S];

  const loadImg = src => new Promise((res, rej) => { const i = new Image(); i.decoding = 'async'; i.onload = () => res(i); i.onerror = rej; i.src = src; });
  const tex = (source) => { const t = source instanceof HTMLCanvasElement ? new THREE.CanvasTexture(source) : new THREE.Texture(source); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; return t; };
  const card = img => { // photo with ivory border and rounded corners
    const w = 720, h = Math.round(w * 1.25), b = 22, r = 34, c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d');
    const rr = (x, y, W, H, R) => { g.beginPath(); g.moveTo(x + R, y); g.arcTo(x + W, y, x + W, y + H, R); g.arcTo(x + W, y + H, x, y + H, R); g.arcTo(x, y + H, x, y, R); g.arcTo(x, y, x + W, y, R); g.closePath(); };
    g.fillStyle = '#f6f2e7'; rr(0, 0, w, h, r); g.fill();
    g.save(); rr(b, b, w - 2 * b, h - 2 * b, r - 12); g.clip();
    const s = Math.max((w - 2 * b) / img.width, (h - 2 * b) / img.height), iw = img.width * s, ih = img.height * s;
    g.drawImage(img, b + (w - 2 * b - iw) / 2, b + (h - 2 * b - ih) / 2, iw, ih); g.restore();
    return c;
  };
  const blob = (inner, outer, color) => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, `rgba(${color},${inner})`); gr.addColorStop(1, `rgba(${color},${outer})`); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); return c; };

  const base = 'assets/img/';
  const [mut, fish, natu, chick, p1, p2, p3] = await Promise.all(['cat-mutton-640.webp', 'cat-fish-640.webp', 'cat-natu-640.webp', 'h-chicken.webp', 'h-prawn1.webp', 'h-prawn3.webp', 'h-prawn2.webp'].map(f => loadImg(base + f)));

  const group = new THREE.Group(); scene.add(group);
  const items = [];
  const plane = (texture, w, h, x, y, z, rot, opts = {}) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, opacity: opts.opacity ?? 1 }));
    m.position.set(x, y, z); m.rotation.z = rot * Math.PI / 180; m.renderOrder = opts.order ?? Math.round(z * 10 + 50);
    group.add(m); const it = { m, x, y, z, rot: m.rotation.z, ph: Math.random() * 6.28, amp: opts.amp ?? .06, spin: opts.spin ?? 0 }; items.push(it); return it;
  };
  const shadowTex = tex(blob(.55, 0, '0,0,0'));
  const glowTex = tex(blob(.28, 0, '191,227,79'));
  const cut = (img, wFrac, u, v, z, rot, amp) => {
    const w = wFrac * S, h = w * img.height / img.width, [x, y] = at(u, v);
    const sh = plane(shadowTex, w * .9, h * .22, x + .05, y - h * .46, z - .02, 0, { order: Math.round(z * 10 + 49), opacity: .7, amp: 0 });
    const it = plane(tex(img), w, h, x, y, z, rot, { amp }); it.shadow = sh; return it;
  };
  // glow behind the bird
  plane(glowTex, S * 1.05, S * 1.05, ...at(.52, .48), -2.2, 0, { order: 0, amp: 0 });
  // photo cards, back layer
  const cw = (f) => f * S;
  [[mut, .34, .16, .28, -1.3, -7], [fish, .32, .85, .52, -1.0, 6], [natu, .29, .44, .86, -.7, -3]].forEach(([img, f, u, v, z, r]) => {
    const w = cw(f); plane(tex(card(img)), w, w * 1.25, ...at(u, v), z, r, { amp: .05 });
  });
  // hero cut-outs
  cut(chick, .5, .51, .46, 0, 0, .07);
  cut(p1, .36, .77, .15, .9, 18, .09).spin = .05;
  cut(p2, .3, .16, .63, .6, -22, .08).spin = -.06;
  cut(p3, .34, .8, .82, 1.25, -8, .1).spin = .04;

  const canvas = renderer.domElement; canvas.setAttribute('aria-hidden', 'true'); stage.prepend(canvas);
  const size = () => { const r = stage.getBoundingClientRect(); const w = r.width * 1.24, h = r.height * 1.24; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  size(); new ResizeObserver(size).observe(stage);

  const ptr = { x: 0, y: 0, tx: 0, ty: 0 };
  hero.addEventListener('pointermove', e => { const r = hero.getBoundingClientRect(); ptr.tx = (e.clientX - r.left) / r.width * 2 - 1; ptr.ty = (e.clientY - r.top) / r.height * 2 - 1; });
  hero.addEventListener('pointerleave', () => { ptr.tx = 0; ptr.ty = 0; });

  let visible = true, prog = 0, intro = 0;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) loop(); }, { threshold: 0 }).observe(hero);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) loop(); });

  let raf = 0, t0 = performance.now();
  function loop() { if (!raf) raf = requestAnimationFrame(frame); }
  function frame(now) {
    raf = 0; if (!visible || document.hidden) return;
    const t = (now - t0) / 1000;
    intro = Math.min(1, intro + .018); const ei = 1 - Math.pow(1 - intro, 3);
    ptr.x += (ptr.tx - ptr.x) * .06; ptr.y += (ptr.ty - ptr.y) * .06;
    const target = Math.min(1, Math.max(0, scrollY / (hero.offsetHeight * .9))); prog += (target - prog) * .12;
    group.rotation.y = ptr.x * .22 + prog * .35; group.rotation.x = ptr.y * .12 - prog * .15;
    group.position.y = prog * 1.1;
    items.forEach(it => {
      const depth = it.z + 1.5, spread = 1 + prog * .45 * Math.max(0, it.z + .4);
      it.m.position.x = it.x * spread * (0.6 + .4 * ei) + ptr.x * depth * .08;
      it.m.position.y = it.y * (0.6 + .4 * ei) + Math.sin(t * .9 + it.ph) * it.amp - ptr.y * depth * .05;
      it.m.position.z = it.z + prog * it.z * 1.4 - (1 - ei) * 2;
      it.m.rotation.z = it.rot + Math.sin(t * .6 + it.ph) * it.spin + prog * it.spin * 4;
      if (it.shadow) { it.shadow.m.position.x = it.m.position.x + .05; it.shadow.m.position.z = it.m.position.z - .02; it.shadow.m.material.opacity = .55 - Math.sin(t * .9 + it.ph) * .12; }
    });
    camera.position.z = 10 - prog * 1.2;
    renderer.render(scene, camera);
    if (!stage.classList.contains('gl')) stage.classList.add('gl');
    raf = requestAnimationFrame(frame);
  }
  loop();
}
