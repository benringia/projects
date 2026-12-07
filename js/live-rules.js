// The numbers behind the live screens (js/live.js), kept free of the page so the tests can run them.

// How long the pointer rests on a picture before it plays, so sweeping across the page plays nothing.
export const INTENT_DELAY = 150;
// How long a scrolled screen takes to glide back to its top.
export const REWIND_MS = 650;
// How long an app's second view takes to fade in or out.
export const FADE_MS = 380;
// How long the phone waits after the computer, so the two screens don't move as one.
export const PHONE_LAG = 150;

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

// How much longer a resting pointer waits before its picture plays: 150 ms on the picture and 150 ms since the page
// last scrolled, so pictures sliding under a still pointer while the page scrolls stay still.
export const intentWait = (sinceEnter, sinceScroll) =>
  Math.max(0, INTENT_DELAY - sinceEnter, INTENT_DELAY - sinceScroll);

// A tour scrolls 0.75 s a screen, never quicker than 4 s or slower than 6 s; a page that fits doesn't move.
export const tourDuration = (travel, screen) => {
  if (travel <= 1 || screen <= 0) return 0;
  return clamp((travel / screen) * 750, 4000, 6000);
};

// On a phone a big picture plays once three quarters of it is on screen and rests when most of it has left.
export const visibleAction = (ratio) => {
  if (ratio >= 0.75) return 'play';
  if (ratio < 0.35) return 'rest';
  return null;
};

// Only a touch screen plays pictures by itself, and never with Data Saver, reduced motion or a small picture.
export const autoPlays = ({ touchOnly, saveData, reducedMotion, big }) =>
  Boolean(touchOnly && !saveData && !reducedMotion && big);

// The pointer's place in the box, from -0.5 to 0.5 each way, turns into the tilt and the light under the pointer.
export const tiltFor = (clientX, clientY, { left, top, width, height }) => {
  const x = width > 0 ? clamp((clientX - left) / width - 0.5, -0.5, 0.5) : 0;
  const y = height > 0 ? clamp((clientY - top) / height - 0.5, -0.5, 0.5) : 0;
  return {
    rx: `${(-y * 10).toFixed(2)}deg`,
    ry: `${(x * 14).toFixed(2)}deg`,
    lx: `${((x + 0.5) * 100).toFixed(1)}%`,
    ly: `${((y + 0.5) * 100).toFixed(1)}%`,
  };
};
