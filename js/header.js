import { isPill } from './page-rules.js';

// The header lies over the hero; past a few pixels of scroll it becomes a glass pill. One check per frame.
const header = document.querySelector('.site-header');
let waiting = false;

const update = () => {
  waiting = false;
  header.classList.toggle('is-pill', isPill(window.scrollY));
};

if (header) {
  update();
  addEventListener('scroll', () => {
    if (waiting) return;
    waiting = true;
    requestAnimationFrame(update);
  }, { passive: true });
}
