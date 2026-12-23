const root = document.querySelector('[data-contributor-carousel]');

if (root) {
  const cards = Array.from(root.querySelectorAll('[data-contrib-card]'));
  const prevBtn = root.querySelector('[data-contrib-prev]');
  const nextBtn = root.querySelector('[data-contrib-next]');
  const pageSize = 3;
  let startIndex = 0;

  const render = () => {
    cards.forEach((card, idx) => {
      card.hidden = idx < startIndex || idx >= startIndex + pageSize;
    });
    if (prevBtn) prevBtn.disabled = startIndex === 0;
    if (nextBtn) nextBtn.disabled = startIndex + pageSize >= cards.length;
  };

  prevBtn?.addEventListener('click', () => {
    startIndex = Math.max(0, startIndex - pageSize);
    render();
  });

  nextBtn?.addEventListener('click', () => {
    if (startIndex + pageSize < cards.length) {
      startIndex += pageSize;
      render();
    }
  });

  render();
}
