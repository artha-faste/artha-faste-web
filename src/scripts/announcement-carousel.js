function initAnnouncementCarousel() {
  const roots = document.querySelectorAll('[data-announcement-carousel]');
  if (!roots.length) return;

  roots.forEach((root) => {
    const track = root.querySelector('[data-carousel-track]');
    const prevBtn = root.querySelector('[data-carousel-prev]');
    const nextBtn = root.querySelector('[data-carousel-next]');

    if (!track) return;

    function getStepWidth() {
      const firstCard = track.querySelector('[data-carousel-card]');
      if (!firstCard) return 320;
      const gap = 24;
      return firstCard.getBoundingClientRect().width + gap;
    }

    prevBtn?.addEventListener('click', () => {
      track.scrollBy({
        left: -getStepWidth(),
        behavior: 'smooth',
      });
    });

    nextBtn?.addEventListener('click', () => {
      track.scrollBy({
        left: getStepWidth(),
        behavior: 'smooth',
      });
    });
  });
}

initAnnouncementCarousel();
