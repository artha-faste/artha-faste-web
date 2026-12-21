const timers = new WeakMap();

async function copyText(value) {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(value);
    return;
  }

  const textarea = document.createElement('textarea');
  textarea.value = value;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand('copy');
  document.body.removeChild(textarea);
}

function initShareButtons() {
  const buttons = document.querySelectorAll('[data-copy-link]');
  if (!buttons.length) return;

  buttons.forEach((button) => {
    button.addEventListener('click', async () => {
      const url = button.getAttribute('data-copy-link') || window.location.href;
      const labelEl = button.querySelector('[data-copy-link-label]');
      const defaultLabel =
        button.getAttribute('data-default-label') || 'Salin Tautan';
      const container = button.closest('[data-share-container]');
      const liveRegion = container?.querySelector('[data-share-status]');

      try {
        await copyText(url);

        if (labelEl) {
          labelEl.textContent = 'Tersalin';
        }
        button.setAttribute('data-copied', 'true');

        if (liveRegion) {
          liveRegion.textContent = 'Tautan berhasil disalin ke papan klip.';
        }

        const existingTimer = timers.get(button);
        if (existingTimer) {
          window.clearTimeout(existingTimer);
        }

        const nextTimer = window.setTimeout(() => {
          if (labelEl) {
            labelEl.textContent = defaultLabel;
          }
          button.removeAttribute('data-copied');
          timers.delete(button);
        }, 1800);

        timers.set(button, nextTimer);
      } catch {
        if (liveRegion) {
          liveRegion.textContent =
            'Tidak dapat menyalin otomatis. Salin alamat URL langsung dari bilah browser.';
        }
      }
    });
  });
}

initShareButtons();
