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

function initCopyEmailButtons() {
  const buttons = document.querySelectorAll('[data-copy-email]');
  if (!buttons.length) return;

  const liveRegion = document.querySelector('[data-copy-email-status]');

  buttons.forEach((button) => {
    button.addEventListener('click', async () => {
      const email = button.getAttribute('data-copy-email');
      if (!email) return;

      const labelEl = button.querySelector('[data-copy-email-label]');
      const defaultLabel =
        button.getAttribute('data-default-label') || 'Salin Email';

      try {
        await copyText(email);

        if (labelEl) {
          labelEl.textContent = 'Tersalin';
        }
        button.setAttribute('data-copied', 'true');

        if (liveRegion) {
          liveRegion.textContent = `Alamat email ${email} disalin ke papan klip.`;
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
          liveRegion.textContent = `Gagal menyalin email ${email}.`;
        }
      }
    });
  });
}

initCopyEmailButtons();
