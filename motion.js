/* Ncap · motion.js — лёгкая «живость»: прожектор на главной карточке и параллакс фона. Логику не трогает. */
(() => {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const root = document.documentElement;
  let raf = 0;
  const move = e => {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      const p = e.touches ? e.touches[0] : e;
      const hero = document.querySelector('.hero');
      if (hero) {
        const r = hero.getBoundingClientRect();
        hero.style.setProperty('--mx', (p.clientX - r.left) + 'px');
        hero.style.setProperty('--my', (p.clientY - r.top) + 'px');
      }
      const x = (p.clientX / innerWidth - .5) * 24, y = (p.clientY / innerHeight - .5) * 24;
      document.querySelectorAll('.aura i').forEach((n, k) => n.style.translate = (k ? -x : x) + 'px ' + (k ? -y : y) + 'px');
    });
  };
  addEventListener('pointermove', move, {passive: true});
  addEventListener('touchmove', move, {passive: true});
})();