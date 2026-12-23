const elements = document.querySelectorAll('[data-reveal]');

if (elements.length > 0) {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (reducedMotion || !('IntersectionObserver' in window)) {
    elements.forEach((el) => {
      el.dataset.reveal = 'visible';
    });
  } else {
    document.documentElement.dataset.revealReady = 'true';

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.dataset.reveal = 'visible';
            observer.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.08,
        rootMargin: '0px 0px -24px 0px',
      }
    );

    elements.forEach((el) => observer.observe(el));
  }
}
