// The timings behind How I work's pictures (js/how.js), kept free of the page so the tests can run them.

// A picture plays by itself once, and is back at its last frame within 5 s (WCAG 2.2.2): it aims for 4.8 s, like the
// live screens, leaving room for a timer that fires late.
export const PLAY_MS = 4800;

// Design: the same page at a phone's, a tablet's and a desktop's width. The frame eases to each width in 0.8 s.
export const DESIGN_FRAMES = [{ at: 0, w: 'phone' }, { at: 1500, w: 'tablet' }, { at: 3000, w: 'desk' }];
export const FRAME_EASE_MS = 800;

// Build: the test run's lines come in one every 0.5 s, then the review rises in over 0.6 s.
export const BUILD_FRAMES = [{ at: 0, lines: 1 }, { at: 500, lines: 2 }, { at: 1000, lines: 3 }, { at: 1700, lines: 3, review: true }];
export const REVIEW_RISE_MS = 600;

// Measure: the numbers count up from zero in 1.4 s.
export const COUNT_MS = 1400;

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

// The frame showing `ms` into a pass: the last one that has started, or the first before the pass starts.
export const frameAt = (frames, ms) => frames.findLast((frame) => frame.at <= ms) ?? frames[0];

// A number `ms` into its count: quick at first, slowing down, and landing exactly on its value.
export const countAt = (value, digits, ms) => {
  const k = clamp(ms / COUNT_MS, 0, 1);
  return (value * (1 - (1 - k) ** 3)).toFixed(digits);
};

// When a pass is over: its last frame, plus the time that frame takes to settle.
export const passEnds = (frames, settleMs) => frames.at(-1).at + settleMs;

// How I work changes height when it switches between cards and story (the story is about a screen taller), which moves
// everything below it. What to do just after: 'target' takes the reader to the link the page opened at or was sent to,
// when it lies below How I work (the first switch only, and never on a reload or back/forward, where the browser puts
// the reader back itself); 'keep' holds a reader who is below How I work where they are; 'none' leaves the page be.
export const afterSwitch = ({ first, navType, targetFollowsHow, readerBelowHow }) => {
  if (first && targetFollowsHow && navType !== 'reload' && navType !== 'back_forward') return 'target';
  return readerBelowHow ? 'keep' : 'none';
};

// More work's follow picture (js/list.js): each frame it closes 16% of the way to the pointer, sits up and to the right
// of it, and leans with how far behind it is.
export const FOLLOW = 0.16;
export const PEEK_OFFSET = { x: 28, y: -110 };
export const followStep = (current, target, k = FOLLOW) => current + (target - current) * k;
export const peekTilt = (dx) => clamp(dx * 0.06, -8, 8);

// A project's stage leans toward the pointer: the pointer's place in the box, from -0.5 to 0.5 each way (as tiltFor in
// js/live-rules.js works it out), turns into degrees (at most 2.5 up and down, 3.5 sideways, the hero cards' direction)
// and the light's place in px inside the box.
export const leanFor = (clientX, clientY, { left, top, width, height }) => {
  const x = width > 0 ? clamp((clientX - left) / width - 0.5, -0.5, 0.5) : 0;
  const y = height > 0 ? clamp((clientY - top) / height - 0.5, -0.5, 0.5) : 0;
  return { rx: -y * 5, ry: x * 7, mx: clamp(clientX - left, 0, width), my: clamp(clientY - top, 0, height) };
};
