const heroBg = document.querySelector('[data-hero-parallax]');

if (
  heroBg &&
  !window.matchMedia('(prefers-reduced-motion: reduce)').matches
) {
  let ticking = false;

  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(() => {
      const y = Math.min(window.scrollY, 640);
      heroBg.style.transform = `translate3d(0, ${Math.round(y * 0.16)}px, 0) scale(1.04)`;
      ticking = false;
    });
  };

  window.addEventListener('scroll', onScroll, { passive: true });
}
