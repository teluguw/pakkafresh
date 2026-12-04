/* Motion: one orchestrated hero entrance, gentle scroll parallax, smooth wheel scrolling on desktop.
   Everything here is optional: if GSAP fails to load, the page is complete without it. */
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const g = window.gsap; if (!g) return;
  const ST = window.ScrollTrigger; if (ST) g.registerPlugin(ST);

  const lines = document.querySelectorAll('.hero h1 .ln > span');
  if (lines.length) {
    const tl = g.timeline({ defaults: { ease: 'expo.out' } });
    tl.from(lines, { yPercent: 105, duration: 1.1, stagger: .09 })
      .from('.hero .te-line', { autoAlpha: 0, y: 10, duration: .7 }, 0.15)
      .from('.hero .lede, .hero .ctas, .hero .deliver', { autoAlpha: 0, y: 18, duration: .9, stagger: .08 }, .35)
      .from('.hero .flat > *', { autoAlpha: 0, scale: .92, duration: 1, stagger: .05 }, .2)
      .from('.ticker', { yPercent: 100, duration: .8 }, .6);
  }
  if (ST) {
    const copy = document.querySelector('.hero .copy');
    if (copy) g.to(copy, { yPercent: -12, autoAlpha: .2, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    document.querySelectorAll('.story figure img').forEach(im => g.fromTo(im, { scale: 1.12, yPercent: -4 }, { scale: 1, yPercent: 4, ease: 'none', scrollTrigger: { trigger: im.closest('figure'), start: 'top bottom', end: 'bottom top', scrub: true } }));
    document.querySelectorAll('.promise article').forEach((a, i) => g.from(a, { autoAlpha: 0, y: 30, duration: .9, delay: i * .08, ease: 'expo.out', scrollTrigger: { trigger: a, start: 'top 88%' } }));
  }

  // smooth wheel scrolling on mouse-driven desktops only; touch and keyboard stay native
  if (window.Lenis && matchMedia('(pointer:fine)').matches && innerWidth >= 900) {
    const lenis = new window.Lenis({ lerp: .12, wheelMultiplier: .95, smoothWheel: true });
    if (ST) { lenis.on('scroll', ST.update); g.ticker.add(t => lenis.raf(t * 1000)); g.ticker.lagSmoothing(0); }
    else { const raf = t => { lenis.raf(t); requestAnimationFrame(raf); }; requestAnimationFrame(raf); }
    new MutationObserver(() => document.documentElement.classList.contains('lock') ? lenis.stop() : lenis.start()).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    document.addEventListener('click', e => {
      const a = e.target.closest('a[href*="#"]'); if (!a) return;
      const u = new URL(a.href, location.href); if (u.pathname !== location.pathname || !u.hash) return;
      const el = document.querySelector(u.hash); if (!el) return;
      e.preventDefault(); lenis.scrollTo(el, { offset: -90, duration: 1.1 }); history.replaceState(null, '', u.hash);
    });
  }
})();
