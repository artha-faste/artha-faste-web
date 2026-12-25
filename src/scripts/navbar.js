function initNavbar() {
  const navbar = document.querySelector('[data-navbar]');
  const toggle = document.querySelector('[data-navbar-toggle]');
  const menu = document.querySelector('[data-navbar-menu]');

  if (!navbar || !toggle || !menu) return;

  const setMenuOpen = (open) => {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute(
      'aria-label',
      open ? 'Tutup menu navigasi' : 'Buka menu navigasi'
    );
    menu.hidden = !open;
  };

  const scrollThreshold = navbar.dataset.overlay === 'true' ? 40 : 12;

  const updateScrolledState = () => {
    navbar.dataset.scrolled = String(window.scrollY > scrollThreshold);
  };

  toggle.addEventListener('click', () => {
    setMenuOpen(toggle.getAttribute('aria-expanded') !== 'true');
  });

  menu.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => setMenuOpen(false));
  });

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;

    setMenuOpen(false);
    document
      .querySelectorAll('[data-desktop-dropdown]')
      .forEach((dropdown) => {
        dropdown.open = false;
      });
    toggle.focus();
  });

  window.addEventListener('scroll', updateScrolledState, { passive: true });
  updateScrolledState();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initNavbar, { once: true });
} else {
  initNavbar();
}
