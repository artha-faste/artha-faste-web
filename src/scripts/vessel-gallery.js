function initVesselGalleries() {
  const galleries = document.querySelectorAll('[data-vessel-gallery]');
  if (!galleries.length) return;

  galleries.forEach((gallery) => {
    const slides = Array.from(gallery.querySelectorAll('[data-gallery-slide]'));
    const thumbs = Array.from(gallery.querySelectorAll('[data-gallery-thumb]'));
    const prevBtn = gallery.querySelector('[data-gallery-prev]');
    const nextBtn = gallery.querySelector('[data-gallery-next]');
    const counter = gallery.querySelector('[data-gallery-counter]');

    if (slides.length <= 1) return;

    let currentIndex = 0;

    function render(nextIndex) {
      currentIndex = (nextIndex + slides.length) % slides.length;

      slides.forEach((slide, idx) => {
        const isActive = idx === currentIndex;
        slide.classList.toggle('hidden', !isActive);
        slide.setAttribute('aria-hidden', isActive ? 'false' : 'true');
      });

      thumbs.forEach((thumb, idx) => {
        const isActive = idx === currentIndex;
        thumb.setAttribute('aria-current', isActive ? 'true' : 'false');
        thumb.classList.toggle('border-artha-gold', isActive);
        thumb.classList.toggle('opacity-100', isActive);
        thumb.classList.toggle('border-artha-steel', !isActive);
        thumb.classList.toggle('opacity-60', !isActive);
      });

      if (counter) {
        const currentLabel = String(currentIndex + 1).padStart(2, '0');
        const totalLabel = String(slides.length).padStart(2, '0');
        counter.textContent = `${currentLabel} / ${totalLabel}`;
      }
    }

    prevBtn?.addEventListener('click', () => render(currentIndex - 1));
    nextBtn?.addEventListener('click', () => render(currentIndex + 1));

    thumbs.forEach((thumb, idx) => {
      thumb.addEventListener('click', () => render(idx));
    });

    gallery.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        render(currentIndex - 1);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        render(currentIndex + 1);
      }
    });
  });
}

initVesselGalleries();
