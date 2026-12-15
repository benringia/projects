// The hero cards lean toward a mouse or pen, lit where it points (the live screens' tiltFor), drift with it under a soft
// gold light and fan apart as the hero scrolls away. Touch screens and people who ask for less motion get still cards;
// without this script the cards still lift and glow in CSS. The current tab is centred in the picker's track for everyone.
import { tiltFor } from './live-rules.js';
import { fanFor, parallaxFor } from './hero-rules.js';

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = matchMedia('(pointer: fine)');
const LEAN = ['rx', 'ry', 'lx', 'ly'];
// Read live, so plugging in a mouse or switching reduced motion while the page is open counts.
const motionAllowed = () => finePointer.matches && !reducedMotion.matches;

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

const hero = document.querySelector('.hero');
const stage = hero?.querySelector('.hero-cards');
const glow = hero?.querySelector('.hero-glow');

// The fan sits on the cards and on the hero too, so the light (a sibling of the cards) fades with it.
const setFan = (value) => {
  stage.style.setProperty('--sp', value);
  hero.style.setProperty('--sp', value);
};
const clearMotion = () => {
  stage.style.removeProperty('--px');
  stage.style.removeProperty('--py');
  stage.style.removeProperty('--sp');
  hero.style.removeProperty('--sp');
  glow?.classList.remove('is-lit');
};

if (hero && stage) {
  let pointerFrame = 0;
  let pointer = null;
  const follow = () => {
    pointerFrame = 0;
    if (!pointer || !motionAllowed()) return;
    // Both boxes are read before anything is written, so the frame works the style out once.
    const cardsBox = stage.getBoundingClientRect();
    const heroBox = hero.getBoundingClientRect();
    const { px, py } = parallaxFor(pointer.x, pointer.y, cardsBox);
    stage.style.setProperty('--px', px);
    stage.style.setProperty('--py', py);
    hero.style.setProperty('--gx', `${Math.round(pointer.x - heroBox.left)}px`);
    hero.style.setProperty('--gy', `${Math.round(pointer.y - heroBox.top)}px`);
    glow?.classList.add('is-lit');
  };
  hero.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'touch' || !motionAllowed()) return;
    pointer = { x: event.clientX, y: event.clientY };
    if (!pointerFrame) pointerFrame = requestAnimationFrame(follow);
  });
  hero.addEventListener('pointerleave', () => {
    pointer = null;
    cancelAnimationFrame(pointerFrame);
    pointerFrame = 0;
    stage.style.removeProperty('--px');
    stage.style.removeProperty('--py');
    glow?.classList.remove('is-lit');
  });

  let scrollFrame = 0;
  const fan = () => {
    scrollFrame = 0;
    if (!motionAllowed()) return;
    const box = hero.getBoundingClientRect();
    // Only while the hero is on or near the screen.
    if (box.bottom < -innerHeight || box.top > innerHeight * 2) return;
    setFan(fanFor(scrollY, hero.offsetHeight));
  };
  const queueFan = () => {
    if (!scrollFrame) scrollFrame = requestAnimationFrame(fan);
  };
  addEventListener('scroll', queueFan, { passive: true });

  const motionChanged = () => {
    if (motionAllowed()) return queueFan();
    pointer = null;
    cancelAnimationFrame(pointerFrame);
    pointerFrame = 0;
    clearMotion();
  };
  reducedMotion.addEventListener('change', motionChanged);
  finePointer.addEventListener('change', motionChanged);
  queueFan();
}

// The current tab sits in the middle of the picker's track when the tabs scroll; where all five fit, the track stays at 0.
const track = document.querySelector('.hero .lens-options');
const current = track?.querySelector('.lens a[aria-current="page"]');
if (track && current) {
  const centre = () => {
    const middle = current.getBoundingClientRect().left - track.getBoundingClientRect().left + track.scrollLeft + current.offsetWidth / 2;
    const most = Math.max(0, track.scrollWidth - track.clientWidth);
    track.scrollLeft = Math.min(most, Math.max(0, Math.round(middle - track.clientWidth / 2)));
  };
  centre();
  new ResizeObserver(centre).observe(track);
}
