// The gold light follows a mouse or pen over the hero (js/shelf.js runs the shelf's own show); touch screens and
// people who ask for less motion keep the still light. The current tab is centred in the picker's track for everyone.
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = matchMedia('(pointer: fine)');
// Read live, so plugging in a mouse or switching reduced motion while the page is open counts.
const motionAllowed = () => finePointer.matches && !reducedMotion.matches;

const hero = document.querySelector('.hero');
const glow = hero?.querySelector('.hero-glow');

if (hero && glow) {
  let frame = 0;
  let pointer = null;
  const follow = () => {
    frame = 0;
    if (!pointer || !motionAllowed()) return;
    // The box is read before anything is written, so the frame works the style out once.
    const box = hero.getBoundingClientRect();
    hero.style.setProperty('--gx', `${Math.round(pointer.x - box.left)}px`);
    hero.style.setProperty('--gy', `${Math.round(pointer.y - box.top)}px`);
    glow.classList.add('is-lit');
  };
  const clear = () => {
    pointer = null;
    cancelAnimationFrame(frame);
    frame = 0;
    glow.classList.remove('is-lit');
  };
  hero.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'touch' || !motionAllowed()) return;
    pointer = { x: event.clientX, y: event.clientY };
    if (!frame) frame = requestAnimationFrame(follow);
  });
  hero.addEventListener('pointerleave', clear);
  reducedMotion.addEventListener('change', () => {
    if (!motionAllowed()) clear();
  });
  finePointer.addEventListener('change', () => {
    if (!motionAllowed()) clear();
  });
}

// The current tab sits in the middle of the picker's track when the tabs scroll; where all five fit, the track stays at 0.
const track = document.querySelector('.lens-band .lens-options');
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
