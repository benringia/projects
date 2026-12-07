// The numbers behind the live screens (js/live.js), kept free of the page so the tests can run them.

// How long the pointer rests on a picture before it plays, so sweeping across the page plays nothing.
export const INTENT_DELAY = 150;
// How long a big picture is on screen, with the page still, before it plays by itself, so scrolling past plays nothing.
export const VIEW_DELAY = 400;
// How long a scrolled screen takes to glide back to its top.
export const REWIND_MS = 650;
// How long an app's second view takes to fade in or out.
export const FADE_MS = 380;
// How long a clip takes to fade in or out.
export const CLIP_FADE_MS = 300;
// How long a tilt and its light take to turn: their transitions in css/site.css.
export const TILT_MS = 250;
// How long the phone waits after the computer, so the two screens don't move as one.
export const PHONE_LAG = 150;
// How long each kind of picture takes to go back to rest.
export const REST_MS = { tour: REWIND_MS, views: FADE_MS, clip: CLIP_FADE_MS, tilt: TILT_MS };
// A picture that plays by itself is back at rest within 5 s: motion that starts by itself and runs longer needs a way
// to pause it (WCAG 2.2.2). It aims for 4.8 s, leaving room for a timer that fires late. Pointing at it, or tabbing to
// it, plays it in full.
export const VIEW_MS = 4800;

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

// How much longer a picture waits before it plays: the pointer on it, or the picture on screen, for `delay`, and the
// page still for as long, so pictures sliding past while the page scrolls stay still.
export const intentWait = (sinceArrive, sinceScroll, delay = INTENT_DELAY) =>
  Math.max(0, delay - sinceArrive, delay - sinceScroll);

// A pointer on a picture points at it only once it has moved since the page last scrolled: a picture that slides under
// a still pointer as the page scrolls isn't being pointed at.
export const pointingAt = ({ pointed, movedAt, lastScroll }) => pointed && movedAt > lastScroll;

// When the pointer arrived on a picture, for the wait before it plays; null until it has moved since the page last
// scrolled. On a picture playing by itself it counts from when the pointer stopped, so one passing over it doesn't take
// it over. enteredAt: when it came onto the picture; wokeAt: its first move after the last scroll; movedAt: its last move.
export const arrivedAt = ({ enteredAt, wokeAt, movedAt, lastScroll, selfPlaying }) => {
  if (!(movedAt > lastScroll)) return null;
  return selfPlaying ? Math.max(enteredAt, movedAt) : Math.max(enteredAt, wokeAt);
};

// A tour scrolls 0.75 s a screen, never quicker than 4 s or slower than 6 s; a page that fits doesn't move.
export const tourDuration = (travel, screen) => {
  if (travel <= 1 || screen <= 0) return 0;
  return clamp((travel / screen) * 750, 4000, 6000);
};

// When a picture playing by itself starts going back to rest, counted from when it starts to move.
export const viewRestAt = (kind) => VIEW_MS - (REST_MS[kind] ?? 0);

// A tour playing by itself is quicker on a long page, so the phone's, a little behind, is down before the way back.
export const viewTourDuration = (travel, screen) =>
  Math.min(tourDuration(travel, screen), viewRestAt('tour') - PHONE_LAG);

// A big picture plays once three quarters of it is on screen and rests when most of it has left.
export const visibleAction = (ratio) => {
  if (ratio >= 0.75) return 'play';
  if (ratio < 0.35) return 'rest';
  return null;
};

// A big picture plays by itself on a computer or a phone, never with Data Saver or reduced motion; a small one never.
export const autoPlays = ({ saveData, reducedMotion, big }) => Boolean(!saveData && !reducedMotion && big);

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
