// Live screens: a project's picture comes to life. A long page scrolls from top to bottom (data-live="tour"), an app
// turns to its second view ("views"), a recording plays ("clip") and a flat picture leans toward the pointer ("tilt").
// Pointing at a picture, or tabbing into its project, plays it for as long as they stay. A big picture also plays by
// itself once it is nearly all on screen and the page is still, and is back at rest within 5 s; never with Data Saver.
// With reduced motion nothing moves, and without this script the still screens show.
import {
  CLIP_FADE_MS, FADE_MS, PHONE_LAG, REWIND_MS, VIEW_DELAY,
  arrivedAt, autoPlays, intentWait, pointingAt, tiltFor, tourDuration, viewRestAt, viewTourDuration, visibleAction,
} from './live-rules.js';

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const saveData = navigator.connection?.saveData === true;

// Only keyboard focus plays a project: browsers also focus a link that is clicked or tapped.
const FOCUS_VISIBLE = globalThis.CSS?.supports?.('selector(:focus-visible)') ?? false;
const keyboardFocusIn = (card) =>
  (FOCUS_VISIBLE ? card.querySelector(':focus-visible') !== null : card.contains(document.activeElement));

// When the page last scrolled: a picture sliding under a still pointer, or across the screen, isn't being looked at.
let lastScroll = -Infinity;
addEventListener('scroll', () => { lastScroll = performance.now(); }, { passive: true });

// When the pointer last moved, and when it first moved after the page last scrolled. A move counts only where the
// pointer goes somewhere: after a scroll some browsers send a pointermove where it already was.
let pointerSeen = null;
let movedAt = -Infinity;
let wokeAt = -Infinity;
addEventListener('pointermove', (event) => {
  if (event.pointerType === 'touch') return;
  const { clientX: x, clientY: y } = event;
  const moved = pointerSeen !== null && (x !== pointerSeen.x || y !== pointerSeen.y);
  pointerSeen = { x, y };
  if (!moved) return;
  const now = performance.now();
  if (!(movedAt > lastScroll)) wokeAt = now;
  movedAt = now;
}, { capture: true, passive: true });

const TOUR_EASING = 'cubic-bezier(.45, .05, .35, 1)';
const REWIND_EASING = 'cubic-bezier(.2, .8, .2, 1)';
// Where a tilt leans when no pointer aims it (keyboard focus, or on screen by itself): 72 % across, 32 % down.
const RESTING_AIM = { x: 0.72, y: 0.32 };

const translateYOf = (element) => new DOMMatrixReadOnly(getComputedStyle(element).transform).m42;
const opacityOf = (element) => Number(getComputedStyle(element).opacity);
const lagFor = (element) => (element.closest('.scene-phone') ? PHONE_LAG : 0);

// Moves an element on from where it is now, dropping whatever it was doing.
const move = (element, property, from, to, options) => {
  element.getAnimations().forEach((animation) => animation.cancel());
  return element.animate([{ [property]: from }, { [property]: to }], options);
};
const glide = (element, toY, options) =>
  move(element, 'transform', `translateY(${translateYOf(element)}px)`, `translateY(${toY}px)`, options);
const fade = (element, to, options) => move(element, 'opacity', opacityOf(element), to, { easing: 'ease', ...options });

// A screen's moving picture, made the first time it plays: the whole page for a tour, the second view of an app.
const extraPicture = (screen, className) => {
  const made = screen.querySelector(`:scope > .${className}`);
  if (made) return made;
  const image = document.createElement('img');
  image.className = className;
  image.alt = '';
  image.decoding = 'async';
  image.src = screen.dataset.liveSrc;
  screen.append(image);
  return image;
};

// A recording laid over a screen or a flat picture, made the first time it plays.
const clipIn = (holder) => {
  const made = holder.querySelector(':scope > .live-clip');
  if (made) return made;
  const video = document.createElement('video');
  video.className = 'live-clip';
  video.setAttribute('aria-hidden', 'true');
  video.muted = true;
  video.defaultMuted = true;
  video.playsInline = true;
  video.disablePictureInPicture = true;
  video.preload = 'auto';
  video.src = holder.dataset.liveSrc;
  holder.append(video);
  return video;
};

// Waits for the pictures; one that fails is taken out, so its still stays and the next play tries again.
const keepDecoded = async (images) => {
  const results = await Promise.allSettled(images.map((image) => image.decode()));
  return images.filter((image, i) => {
    if (results[i].status === 'fulfilled') return true;
    image.remove();
    return false;
  });
};

const wire = (picture) => {
  const card = picture.closest('.spread, .other');
  if (!card) return null;
  const big = card.classList.contains('spread');
  // A More than card is one big link, so the whole card listens; a big picture listens itself.
  const target = big ? picture : card;
  const screens = [...picture.querySelectorAll('.scene-screen')].filter((screen) => screen.dataset.liveSrc);
  const flat = picture.classList.contains('flat');
  const clipHolders = flat ? [picture].filter((element) => element.dataset.liveSrc) : screens;
  let timer = 0;
  let run = 0;
  let frame = 0;
  let pointer = null;
  let pointed = false;
  // Who it plays for: 'pointer', 'focus', or 'view' when it plays by itself; null at rest.
  let playing = null;
  let ending = 0;
  // How much of it is on screen, and whether it has played since it came on screen.
  let ratio = 0;
  let shown = false;
  let seenAt = 0;
  let viewTimer = 0;

  const isOn = () => picture.classList.contains('is-on');
  // Every wait ends here: nothing starts once the picture has rested, or rested and played again since.
  const stillOn = (token) => token === run && isOn();

  // Someone points at or tabs to a picture playing by itself: it plays on in full, as if they had started it.
  const adopt = (source) => {
    clearTimeout(ending);
    ending = 0;
    playing = source;
    // The game loops while someone watches it.
    for (const clip of picture.querySelectorAll('.live-clip')) clip.loop = flat;
  };

  // A picture playing by itself starts back to rest `at` ms after it starts to move (viewRestAt), unless someone points
  // at it by then. Tabbing to it takes it over at once (focusin); focus left in it from a click doesn't.
  const endView = (token, at) => {
    if (playing !== 'view' || ending) return;
    ending = setTimeout(() => {
      ending = 0;
      if (!stillOn(token) || playing !== 'view') return;
      if (pointingAt({ pointed, movedAt, lastScroll })) adopt('pointer');
      else rest();
    }, at);
  };

  const lean = (clientX, clientY) => {
    for (const [name, value] of Object.entries(tiltFor(clientX, clientY, picture.getBoundingClientRect()))) {
      picture.style.setProperty(`--${name}`, value);
    }
  };
  const followPointer = () => {
    frame = 0;
    if (isOn() && pointer) lean(pointer.x, pointer.y);
  };

  const plays = {
    tour: async (token) => {
      const tours = await keepDecoded(screens.map((screen) => extraPicture(screen, 'scene-tour')));
      if (!stillOn(token)) return;
      // A tour playing by itself is quicker on a long page, so it is back at rest in time.
      const pace = playing === 'view' ? viewTourDuration : tourDuration;
      endView(token, viewRestAt('tour'));
      if (!tours.length) return;
      // The first screen that loaded sets the pace, so the computer and the phone finish together.
      const lead = tours[0].parentElement;
      const duration = pace(tours[0].offsetHeight - lead.clientHeight, lead.clientHeight);
      if (!duration) return;
      for (const tour of tours) {
        const travel = tour.offsetHeight - tour.parentElement.clientHeight;
        if (travel > 1) glide(tour, -travel, { duration, delay: lagFor(tour), easing: TOUR_EASING, fill: 'both' });
      }
    },
    views: async (token) => {
      const views = await keepDecoded(screens.map((screen) => extraPicture(screen, 'scene-view')));
      if (!stillOn(token)) return;
      endView(token, viewRestAt('views'));
      for (const view of views) fade(view, 1, { duration: FADE_MS, delay: lagFor(view), fill: 'both' });
    },
    // play() at once: it waits for the data itself, and iPhones load nothing before it is called.
    clip: (token) => {
      for (const clip of clipHolders.map((holder) => clipIn(holder))) {
        // The game loops while someone watches it; playing by itself it runs once.
        clip.loop = flat && playing !== 'view';
        // A clip still fading out carries on from where it is; one at rest starts again.
        if (clip.paused) clip.currentTime = 0;
        clip.play().then(
          () => {
            if (!stillOn(token)) return;
            fade(clip, 1, { duration: CLIP_FADE_MS, fill: 'both' });
            endView(token, viewRestAt('clip'));
          },
          (error) => {
            // Resting stops a play before it starts; any other refusal leaves the still in place.
            if (error.name === 'AbortError') return;
            clip.remove();
            // With nothing left to play, a picture playing by itself goes back to rest at once.
            if (!picture.querySelector('.live-clip')) endView(token, 0);
          },
        );
      }
    },
    tilt: (token, source) => {
      endView(token, viewRestAt('tilt'));
      if (source !== 'pointer') {
        const box = picture.getBoundingClientRect();
        lean(box.left + box.width * RESTING_AIM.x, box.top + box.height * RESTING_AIM.y);
      } else if (pointer && !frame) frame = requestAnimationFrame(followPointer);
    },
  };

  const rests = {
    tour: (ms) => {
      for (const tour of picture.querySelectorAll('.scene-tour')) glide(tour, 0, { duration: ms(REWIND_MS), easing: REWIND_EASING });
    },
    views: (ms) => {
      for (const view of picture.querySelectorAll('.scene-view')) fade(view, 0, { duration: ms(FADE_MS) });
    },
    clip: (ms) => {
      for (const clip of picture.querySelectorAll('.live-clip')) {
        fade(clip, 0, { duration: ms(CLIP_FADE_MS) }).finished.then(() => {
          if (isOn()) return;
          clip.pause();
          clip.currentTime = 0;
        }, () => {});
      }
    },
    tilt: () => {
      cancelAnimationFrame(frame);
      frame = 0;
      for (const [name, value] of [['rx', '0deg'], ['ry', '0deg'], ['lx', '50%'], ['ly', '50%']]) {
        picture.style.setProperty(`--${name}`, value);
      }
    },
  };

  // source: 'pointer', 'focus' or 'view' (it came on screen and plays by itself).
  const play = (source) => {
    clearTimeout(timer);
    timer = 0;
    if (reducedMotion.matches) return;
    // Once it has played on screen, it won't play by itself again until it has left the screen.
    if (visibleAction(ratio) !== 'rest') shown = true;
    if (isOn()) {
      if (playing === 'view' && source !== 'view') adopt(source);
      return;
    }
    picture.classList.add('is-on');
    playing = source;
    run += 1;
    plays[picture.dataset.live]?.(run, source);
  };

  // instant: back at once, for a page shown again from the back/forward cache. Reduced motion is always instant.
  const rest = ({ instant = false } = {}) => {
    clearTimeout(timer);
    timer = 0;
    clearTimeout(ending);
    ending = 0;
    if (!isOn()) return;
    picture.classList.remove('is-on');
    playing = null;
    run += 1;
    rests[picture.dataset.live]?.((ms) => (instant || reducedMotion.matches ? 0 : ms));
  };

  // The pointer has to rest on the picture, and the page has to stop scrolling, before it plays. A picture that slid
  // under a still pointer waits for the pointer to move; one playing by itself, for the pointer to stop on it.
  let enteredAt = 0;
  const intend = () => {
    timer = 0;
    if (!pointed || (isOn() && playing !== 'view')) return;
    const arrived = arrivedAt({ enteredAt, wokeAt, movedAt, lastScroll, selfPlaying: playing === 'view' });
    // The pointer's next move asks again.
    if (arrived === null) return;
    const now = performance.now();
    const wait = intentWait(now - arrived, now - lastScroll);
    if (wait > 0) timer = setTimeout(intend, wait);
    else play('pointer');
  };

  target.addEventListener('pointerenter', (event) => {
    if (event.pointerType === 'touch') return;
    clearTimeout(timer);
    pointed = true;
    enteredAt = performance.now();
    intend();
  });
  target.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'touch') return;
    if (pointed && !timer) intend();
    if (picture.dataset.live !== 'tilt') return;
    pointer = { x: event.clientX, y: event.clientY };
    if (isOn() && !frame) frame = requestAnimationFrame(followPointer);
  });
  // A picture playing by itself carries on when a pointer only passes over it.
  target.addEventListener('pointerleave', (event) => {
    if (event.pointerType === 'touch') return;
    clearTimeout(timer);
    timer = 0;
    pointed = false;
    pointer = null;
    if (playing !== 'view' && !keyboardFocusIn(card)) rest();
  });
  card.addEventListener('focusin', () => {
    if (keyboardFocusIn(card)) play('focus');
  });
  card.addEventListener('focusout', (event) => {
    if (playing !== 'view' && !card.contains(event.relatedTarget)) rest();
  });

  // A big picture plays by itself once it is nearly all on screen and the page has been still a moment, once each
  // time it comes on screen. Any picture rests when most of it has left the screen.
  const settle = () => {
    viewTimer = 0;
    if (shown || visibleAction(ratio) !== 'play') return;
    const now = performance.now();
    const wait = intentWait(now - seenAt, now - lastScroll, VIEW_DELAY);
    if (wait > 0) viewTimer = setTimeout(settle, wait);
    else play('view');
  };
  const onScreen = (nowRatio) => {
    ratio = nowRatio;
    const action = visibleAction(ratio);
    if (action === 'rest') {
      shown = false;
      clearTimeout(viewTimer);
      viewTimer = 0;
      rest();
    } else if (action === 'play' && !shown && !viewTimer
      && autoPlays({ saveData, reducedMotion: reducedMotion.matches, big })) {
      seenAt = performance.now();
      settle();
    }
  };

  return { picture, play, rest, onScreen };
};

const pictures = [...document.querySelectorAll('[data-live]')].map(wire).filter(Boolean);
const restAll = () => pictures.forEach((live) => live.rest({ instant: true }));

reducedMotion.addEventListener('change', () => {
  if (reducedMotion.matches) restAll();
});
addEventListener('pageshow', (event) => {
  if (event.persisted) restAll();
});

// Each picture hears how much of it is on screen.
if ('IntersectionObserver' in window) {
  const byPicture = new Map(pictures.map((live) => [live.picture, live]));
  const watcher = new IntersectionObserver((entries) => {
    for (const entry of entries) byPicture.get(entry.target).onScreen(entry.intersectionRatio);
  }, { threshold: [0, 0.35, 0.75, 1] });
  byPicture.forEach((live, picture) => watcher.observe(picture));
}
