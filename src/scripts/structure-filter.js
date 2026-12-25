function initStructureFilter() {
  const buttons = Array.from(document.querySelectorAll('[data-period-btn]'));
  const panels = Array.from(document.querySelectorAll('[data-period-panel]'));
  const cabinetDisplay = document.querySelector('[data-cabinet-display]');

  if (!buttons.length || !panels.length) return;

  function selectPeriod(periodId) {
    buttons.forEach((btn) => {
      const isMatch = btn.getAttribute('data-period-id') === periodId;
      btn.setAttribute('aria-pressed', isMatch ? 'true' : 'false');
      btn.classList.toggle('bg-royal-gold', isMatch);
      btn.classList.toggle('text-navy-deep', isMatch);
      btn.classList.toggle('border-royal-gold', isMatch);
      btn.classList.toggle('bg-artha-carbon', !isMatch);
      btn.classList.toggle('text-silver-grey', !isMatch);
      btn.classList.toggle('border-white/15', !isMatch);

      if (isMatch && cabinetDisplay) {
        const cabinetName = btn.getAttribute('data-cabinet-name') || '';
        cabinetDisplay.textContent = cabinetName || 'Periode Kepengurusan';
      }
    });

    panels.forEach((panel) => {
      const isMatch = panel.getAttribute('data-period-panel') === periodId;
      panel.hidden = !isMatch;
    });
  }

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const periodId = btn.getAttribute('data-period-id');
      if (periodId) {
        selectPeriod(periodId);
      }
    });
  });
}

initStructureFilter();
