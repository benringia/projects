// Project stages lean a little toward the mouse and light up under it; the sections get a soft gold light under it.
// Mouse and pen only, where there is a pointer to follow. The lean stays still with reduced motion; the lights don't move the page.
import { leanFor } from './night-rules.js';

if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const isPointer = (event) => event.pointerType === 'mouse' || event.pointerType === 'pen';
  // The pointer's latest place over each lit element, written in the next frame
  const pending = new Map();
  let queued = false;

  const frame = () => {
    queued = false;
    const batch = [...pending].map(([element, point]) => ({ element, point, box: element.getBoundingClientRect() }));
    pending.clear();
    for (const { element, point, box } of batch) {
      const { rx, ry, mx, my } = leanFor(point.x, point.y, box);
      if (element.dataset.lean === 'on' && !reducedMotion.matches) {
        element.style.setProperty('--rx', `${rx.toFixed(2)}deg`);
        element.style.setProperty('--ry', `${ry.toFixed(2)}deg`);
      }
      element.style.setProperty('--mx', `${mx.toFixed(1)}px`);
      element.style.setProperty('--my', `${my.toFixed(1)}px`);
      element.classList.add('is-lit');
    }
  };

  const follow = (element, leans) => {
    // A picture live.js already tilts gets the light but no lean: it would inherit --rx and --ry from here
    element.dataset.lean = leans && !element.querySelector('.flat[data-live="tilt"]') ? 'on' : 'off';
    element.addEventListener('pointermove', (event) => {
      if (!isPointer(event)) return;
      pending.set(element, { x: event.clientX, y: event.clientY });
      if (!queued) { queued = true; requestAnimationFrame(frame); }
    });
    element.addEventListener('pointerleave', () => {
      pending.delete(element);
      element.classList.remove('is-lit');
      if (element.dataset.lean === 'on') {
        element.style.setProperty('--rx', '0deg');
        element.style.setProperty('--ry', '0deg');
      }
    });
  };

  for (const stage of document.querySelectorAll('.spread figure')) follow(stage, true);
  for (const section of document.querySelectorAll('#how, #more, #experience, #contact')) follow(section, false);

  // Reduced motion turning on settles every stage back to flat
  reducedMotion.addEventListener('change', () => {
    if (!reducedMotion.matches) return;
    for (const stage of document.querySelectorAll('.spread figure[data-lean="on"]')) {
      stage.style.setProperty('--rx', '0deg');
      stage.style.setProperty('--ry', '0deg');
    }
  });
}
