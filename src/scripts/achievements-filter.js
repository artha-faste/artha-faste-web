function initAchievementsFilter() {
  const root = document.querySelector('[data-achievements-root]');
  if (!root) return;

  const yearSelect = root.querySelector('[data-filter-year]');
  const levelButtons = Array.from(root.querySelectorAll('[data-filter-level]'));
  const rows = Array.from(root.querySelectorAll('[data-achievement-row]'));
  const countEl = root.querySelector('[data-achievements-count]');
  const emptyEl = root.querySelector('[data-achievements-empty]');
  const resetBtn = root.querySelector('[data-achievements-reset]');

  if (!rows.length) return;

  let activeYear = 'semua';
  let activeLevel = 'semua';

  function applyFilter() {
    let visibleCount = 0;

    rows.forEach((row) => {
      const rowYear = row.getAttribute('data-year') || '';
      const rowLevel = (row.getAttribute('data-level') || '').toLowerCase();

      const matchesYear = activeYear === 'semua' || rowYear === activeYear;
      const matchesLevel = activeLevel === 'semua' || rowLevel === activeLevel;

      const visible = matchesYear && matchesLevel;
      row.hidden = !visible;
      if (visible) visibleCount += 1;
    });

    if (countEl) {
      countEl.textContent = `${visibleCount} pencapaian`;
    }

    if (emptyEl) {
      emptyEl.hidden = visibleCount > 0;
    }

    levelButtons.forEach((btn) => {
      const isMatch = btn.getAttribute('data-filter-level') === activeLevel;
      btn.setAttribute('aria-pressed', isMatch ? 'true' : 'false');
      btn.classList.toggle('bg-artha-gold', isMatch);
      btn.classList.toggle('text-artha-obsidian', isMatch);
      btn.classList.toggle('border-artha-gold', isMatch);
      btn.classList.toggle('bg-artha-carbon', !isMatch);
      btn.classList.toggle('text-artha-secondary', !isMatch);
      btn.classList.toggle('border-artha-steel', !isMatch);
    });
  }

  yearSelect?.addEventListener('change', (event) => {
    activeYear = event.target?.value || 'semua';
    applyFilter();
  });

  levelButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeLevel = btn.getAttribute('data-filter-level') || 'semua';
      applyFilter();
    });
  });

  resetBtn?.addEventListener('click', () => {
    activeYear = 'semua';
    activeLevel = 'semua';
    if (yearSelect) {
      yearSelect.value = 'semua';
    }
    applyFilter();
  });
}

initAchievementsFilter();
