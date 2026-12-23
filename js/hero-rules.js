// The hero shelf's rules: how long the spotlight holds, when the show runs, Pause, and how a spotlit tour is cut.
// Free of the page so the tests can run them.
import { tourDuration } from './live-rules.js';

// How long the spotlight holds each tile.
export const SHELF_MS = 4500;
// The sessionStorage key that keeps the Pause choice for the page's visit.
export const PAUSE_KEY = 'hero-deck-paused';

// The spotlight starts on the centre tile, walks right, wraps, and ends at the centre's left neighbour.
export const spotlightSlots = (count) => {
  if (count <= 0) return [];
  const centre = Math.floor((count - 1) / 2);
  return Array.from({ length: count }, (_, i) => (centre + i) % count);
};

// The show moves only without reduced motion and without Data Saver.
export const deckAllowed = ({ reducedMotion, saveData }) => !reducedMotion && !saveData;

// The show runs only while the page is clear: not paused, no pointer or keyboard focus holding a tile, half the
// shelf on screen, and the tab showing.
export const deckRuns = ({ paused, pointerInside, focusInside, heroRatio, hidden }) =>
  !paused && !pointerInside && !focusInside && heroRatio >= 0.5 && !hidden;

// Pause is kept for the visit. Blocked storage throws, and then the show just runs.
export const readPaused = (getItem) => {
  try {
    return getItem(PAUSE_KEY) === '1';
  } catch {
    return false;
  }
};

// The button names what it does next.
export const pauseLabel = (paused) => (paused ? 'Play motion' : 'Pause motion');

// A spotlit tour ends before the spotlight moves on, with 600 ms to spare for the way back.
export const spotTourMs = (travel, screen) => {
  const tour = tourDuration(travel, screen);
  if (tour === 0) return 0;
  return Math.min(tour, SHELF_MS - 600);
};
