import './hero.js';
import './shelf.js';
import './header.js';
import { belowNow } from './page-rules.js';

// Everything below the hero waits for the first scroll, unless the page opens scrolled or at a link.
const loadBelow = () => import('./below.js');
if (belowNow({ scrollY: window.scrollY, hash: location.hash })) {
  loadBelow();
} else {
  addEventListener('scroll', loadBelow, { passive: true, once: true });
}

// "Copy email" only where the Clipboard API exists; "Email me" works everywhere.
const copyButton = document.getElementById('copy-email');
const copyStatus = document.getElementById('copy-status');
const copyLabel = copyButton?.querySelector('.copy-label');

if (copyButton && copyLabel && copyStatus && navigator.clipboard) {
  copyButton.hidden = false;
  copyButton.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(copyButton.dataset.email);
      copyLabel.textContent = 'Copied';
      copyStatus.textContent = 'Email address copied.';
    } catch {
      copyStatus.textContent = 'Could not copy. Use Email me instead.';
    }
    setTimeout(() => {
      copyLabel.textContent = 'Copy email';
      copyStatus.textContent = '';
    }, 2500);
  });
}
