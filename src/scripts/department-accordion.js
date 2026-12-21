function initDepartmentAccordion() {
  const accordions = document.querySelectorAll('[data-dept-accordion]');
  if (!accordions.length) return;

  accordions.forEach((accordion) => {
    const items = Array.from(accordion.querySelectorAll('[data-dept-item]'));

    items.forEach((item) => {
      const trigger = item.querySelector('[data-dept-trigger]');
      const panel = item.querySelector('[data-dept-panel]');
      const icon = item.querySelector('[data-dept-icon]');

      if (!trigger || !panel) return;

      trigger.addEventListener('click', () => {
        const isExpanded = trigger.getAttribute('aria-expanded') === 'true';
        const nextState = !isExpanded;

        trigger.setAttribute('aria-expanded', String(nextState));
        panel.hidden = !nextState;
        if (icon) {
          icon.textContent = nextState ? '−' : '+';
        }
      });
    });
  });
}

initDepartmentAccordion();
