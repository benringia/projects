import './live.js';

// "Copy email" only where the Clipboard API exists; "Email me" works everywhere.
const copyButton = document.getElementById('copy-email');
const copyStatus = document.getElementById('copy-status');

if (copyButton && copyStatus && navigator.clipboard) {
  copyButton.hidden = false;
  copyButton.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(copyButton.dataset.email);
      copyButton.textContent = 'Copied';
      copyStatus.textContent = 'Email address copied.';
    } catch {
      copyStatus.textContent = 'Could not copy. Use Email me instead.';
    }
    setTimeout(() => {
      copyButton.textContent = 'Copy email';
      copyStatus.textContent = '';
    }, 2500);
  });
}
