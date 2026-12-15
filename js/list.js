// More work's follow picture. On a computer (a mouse or pen) a picture of the pointed-at project follows the pointer
// over the list, a little behind it and leaning with the lag; it fades when the pointer leaves the list or the page
// scrolls. With reduced motion it sits at the pointer. Touch screens never get it: the rows show their own pictures.
import { PEEK_OFFSET, followStep, peekTilt } from './night-rules.js';

const list = document.querySelector('.work-list');
if (list && matchMedia('(hover: hover) and (pointer: fine)').matches) {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const isPointer = (event) => event.pointerType === 'mouse' || event.pointerType === 'pen';

  const peek = document.createElement('div');
  peek.className = 'peek';
  peek.setAttribute('aria-hidden', 'true');
  const image = document.createElement('img');
  image.alt = '';
  image.sizes = '340px';
  const name = document.createElement('span');
  name.className = 'peek-name';
  peek.append(image, name);
  document.body.append(peek);

  let x = 0;
  let y = 0;
  let targetX = 0;
  let targetY = 0;
  let frame = 0;
  let fresh = true;

  const place = () => {
    peek.style.translate = `${Math.round(x + PEEK_OFFSET.x)}px ${Math.round(y + PEEK_OFFSET.y)}px`;
    peek.style.rotate = reducedMotion.matches ? '0deg' : `${peekTilt(targetX - x).toFixed(2)}deg`;
  };
  const step = () => {
    frame = 0;
    x = followStep(x, targetX);
    y = followStep(y, targetY);
    place();
    if (Math.abs(targetX - x) + Math.abs(targetY - y) > 0.5) frame = requestAnimationFrame(step);
  };
  const stop = () => {
    cancelAnimationFrame(frame);
    frame = 0;
  };
  const hide = () => {
    peek.classList.remove('is-on');
    fresh = true;
    stop();
  };

  // The picture shows the row under the pointer; after a scroll it comes back with the next move over a row.
  let current = null;
  const show = (event) => {
    const row = event.target.closest('.work-row');
    if (!row) return hide();
    if (row !== current) {
      current = row;
      peek.style.setProperty('--hue', getComputedStyle(row).getPropertyValue('--hue'));
      const rowImage = row.querySelector('.row-pic img');
      peek.classList.toggle('has-pic', Boolean(rowImage));
      if (rowImage) image.srcset = rowImage.srcset;
      else name.textContent = row.querySelector('.row-name')?.textContent.trim() ?? '';
    }
    peek.classList.add('is-on');
  };
  list.addEventListener('pointermove', (event) => {
    if (!isPointer(event)) return;
    targetX = event.clientX;
    targetY = event.clientY;
    show(event);
    if (reducedMotion.matches || fresh) {
      fresh = false;
      x = targetX;
      y = targetY;
      place();
      return;
    }
    if (!frame) frame = requestAnimationFrame(step);
  });
  list.addEventListener('pointerleave', hide);
  addEventListener('scroll', hide, { passive: true });
  reducedMotion.addEventListener('change', () => {
    if (!reducedMotion.matches) return;
    stop();
    x = targetX;
    y = targetY;
    place();
  });
}
