function initPostsFilter() {
  const root = document.querySelector('[data-posts-root]');
  if (!root) return;

  const catButtons = Array.from(root.querySelectorAll('[data-filter-cat]'));
  const searchInput = root.querySelector('[data-posts-search]');
  const cards = Array.from(root.querySelectorAll('[data-post-card]'));
  const featuredBlock = root.querySelector('[data-featured-post]');
  const countEl = root.querySelector('[data-posts-count]');
  const emptyEl = root.querySelector('[data-posts-empty]');
  const resetBtn = root.querySelector('[data-posts-reset]');

  if (!cards.length) return;

  let activeCategory = 'semua';
  let searchQuery = '';

  function applyFilter() {
    const normalizedQuery = searchQuery.trim().toLowerCase();
    const isFiltering = activeCategory !== 'semua' || normalizedQuery !== '';
    let visibleCount = 0;

    if (featuredBlock) {
      featuredBlock.hidden = isFiltering;
    }

    cards.forEach((card) => {
      const cardCategory = (card.getAttribute('data-category') || '').toLowerCase();
      const cardSearch = (card.getAttribute('data-search') || '').toLowerCase();

      const matchesCategory =
        activeCategory === 'semua' || cardCategory === activeCategory;
      const matchesSearch =
        normalizedQuery === '' || cardSearch.includes(normalizedQuery);

      const visible = matchesCategory && matchesSearch;
      card.hidden = !visible;
      if (visible) visibleCount += 1;
    });

    if (countEl) {
      countEl.textContent = `${visibleCount} artikel`;
    }

    if (emptyEl) {
      emptyEl.hidden = visibleCount > 0;
    }

    catButtons.forEach((btn) => {
      const isMatch = btn.getAttribute('data-filter-cat') === activeCategory;
      btn.setAttribute('aria-pressed', isMatch ? 'true' : 'false');
      btn.classList.toggle('bg-artha-gold', isMatch);
      btn.classList.toggle('text-artha-obsidian', isMatch);
      btn.classList.toggle('border-artha-gold', isMatch);
      btn.classList.toggle('bg-artha-carbon', !isMatch);
      btn.classList.toggle('text-artha-secondary', !isMatch);
      btn.classList.toggle('border-artha-steel', !isMatch);
    });
  }

  catButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeCategory = btn.getAttribute('data-filter-cat') || 'semua';
      applyFilter();
    });
  });

  searchInput?.addEventListener('input', (event) => {
    searchQuery = event.target?.value || '';
    applyFilter();
  });

  resetBtn?.addEventListener('click', () => {
    activeCategory = 'semua';
    searchQuery = '';
    if (searchInput) {
      searchInput.value = '';
    }
    applyFilter();
  });
}

initPostsFilter();
