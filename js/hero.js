// The hero cards lean toward a mouse or pen, lit where it points (the live screens' tiltFor). Touch screens and people
// who ask for less motion get still cards; without this script the cards still lift and glow in CSS.
import { tiltFor } from './live-rules.js';

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const LEAN = ['rx', 'ry', 'lx', 'ly'];

for (const card of document.querySelectorAll('.hero-card')) {
  let frame = 0;
  let pointer = null;
  const lean = () => {
    frame = 0;
    if (!pointer) return;
    for (const [name, value] of Object.entries(tiltFor(pointer.x, pointer.y, card.getBoundingClientRect()))) {
      card.style.setProperty(`--${name}`, value);
    }
  };
  card.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'touch' || reducedMotion.matches) return;
    pointer = { x: event.clientX, y: event.clientY };
    if (!frame) frame = requestAnimationFrame(lean);
  });
  card.addEventListener('pointerleave', () => {
    pointer = null;
    cancelAnimationFrame(frame);
    frame = 0;
    for (const name of LEAN) card.style.removeProperty(`--${name}`);
  });
}
