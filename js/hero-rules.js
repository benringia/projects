// The hero's project deck: its order, when it runs, Pause, the parallax and the scroll fan. Free of the page so the tests can run them.
import { tourDuration } from './live-rules.js';

// How long each card stays in front.
export const TURN_MS = 4000;
// The sessionStorage key that keeps the Pause choice for the page's visit.
export const PAUSE_KEY = 'hero-deck-paused';

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
// Rounds to 3 decimals and turns -0 into 0, so the values compare and print as plain numbers.
const round3 = (value) => {
  const rounded = Math.round(value * 1000) / 1000;
  return rounded === 0 ? 0 : rounded;
};

// The card in front goes to the back: order[slot] is the index of the card in that slot.
export const nextOrder = (order) => {
  if (order.length === 0) return [];
  return [...order.slice(1), order[0]];
};

// The deck moves only without reduced motion and without Data Saver.
export const deckAllowed = ({ reducedMotion, saveData }) => !reducedMotion && !saveData;

// The deck runs only while the page is clear: not paused, no pointer or focus on the stage, half the hero on screen,
// and the tab showing.
export const deckRuns = ({ paused, pointerInside, focusInside, heroRatio, hidden }) =>
  !paused && !pointerInside && !focusInside && heroRatio >= 0.5 && !hidden;

// Pause is kept for the visit. Blocked storage throws, and then the deck just runs.
export const readPaused = (getItem) => {
  try {
    return getItem(PAUSE_KEY) === '1';
  } catch {
    return false;
  }
};

// The button names what it does next.
export const pauseLabel = (paused) => (paused ? 'Play motion' : 'Pause motion');

// A front card's tour ends before its turn does, with 600 ms to spare for the slide back.
export const frontTourMs = (travel, screen) => {
  const tour = tourDuration(travel, screen);
  if (tour === 0) return 0;
  return Math.min(tour, TURN_MS - 600);
};

// The pointer's place in the box, from -1 to 1 each way: the parallax the front card leans with.
export const parallaxFor = (clientX, clientY, { left, top, width, height }) => {
  const px = width > 0 ? clamp(((clientX - left) / width) * 2 - 1, -1, 1) : 0;
  const py = height > 0 ? clamp(((clientY - top) / height) * 2 - 1, -1, 1) : 0;
  return { px: round3(px), py: round3(py) };
};

// How far the page has scrolled past the hero, from 0 to 1 over 60% of the screen's height.
export const fanFor = (scrolled, height) => {
  if (height <= 0) return 0;
  return round3(clamp(scrolled / (height * 0.6), 0, 1));
};
