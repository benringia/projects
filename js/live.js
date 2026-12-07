// Live screens: pointing at a project's picture brings it to life. A long page scrolls from top to bottom
// (data-live="tour"), an app turns to its second view ("views"), a recording plays ("clip") and a flat picture
// leans toward the pointer ("tilt"). Keyboard focus inside a project plays it too, and on a touch screen a big
// picture plays once it is nearly all on screen, never with Data Saver. With reduced motion nothing moves, and
// without this script the still screens show.
import { FADE_MS, PHONE_LAG, REWIND_MS, autoPlays, intentWait, tiltFor, tourDuration, visibleAction } from './live-rules.js';

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const touchOnly = matchMedia('(hover: none)');
const saveData = navigator.connection?.saveData === true;

// Only keyboard focus plays a project: browsers also focus a link that is clicked or tapped.
const FOCUS_VISIBLE = globalThis.CSS?.supports?.('selector(:focus-visible)') ?? false;
const keyboardFocusIn = (card) =>
  (FOCUS_VISIBLE ? card.querySelector(':focus-visible') !== null : card.contains(document.activeElement));

// When the page last scrolled: a picture sliding under a still pointer isn't being pointed at.
let lastScroll = -Infinity;
addEventListener('scroll', () => { lastScroll = performance.now(); }, { passive: true });

const TOUR_EASING = 'cubic-bezier(.45, .05, .35, 1)';
const REWIND_EASING = 'cubic-bezier(.2, .8, .2, 1)';
const CLIP_FADE_MS = 300;
// Where a tilt leans when no pointer aims it (keyboard focus, a phone): 72 % across, 32 % down.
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
const clipIn = (holder, loop) => {
  const made = holder.querySelector(':scope > .live-clip');
  if (made) return made;
  const video = document.createElement('video');
  video.className = 'live-clip';
  video.setAttribute('aria-hidden', 'true');
  video.muted = true;
  video.defaultMuted = true;
  video.playsInline = true;
  video.disablePictureInPicture = true;
  video.loop = loop;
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

  const isOn = () => picture.classList.contains('is-on');
  // Every wait ends here: nothing starts once the picture has rested, or rested and played again since.
  const stillOn = (token) => token === run && isOn();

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
      if (!stillOn(token) || !tours.length) return;
      // The first screen that loaded sets the pace, so the computer and the phone finish together.
      const lead = tours[0].parentElement;
      const duration = tourDuration(tours[0].offsetHeight - lead.clientHeight, lead.clientHeight);
      if (!duration) return;
      for (const tour of tours) {
        const travel = tour.offsetHeight - tour.parentElement.clientHeight;
        if (travel > 1) glide(tour, -travel, { duration, delay: lagFor(tour), easing: TOUR_EASING, fill: 'both' });
      }
    },
    views: async (token) => {
      const views = await keepDecoded(screens.map((screen) => extraPicture(screen, 'scene-view')));
      if (!stillOn(token)) return;
      for (const view of views) fade(view, 1, { duration: FADE_MS, delay: lagFor(view), fill: 'both' });
    },
    // play() at once: it waits for the data itself, and iPhones load nothing before it is called.
    clip: (token) => {
      for (const clip of clipHolders.map((holder) => clipIn(holder, flat))) {
        // A clip still fading out carries on from where it is; one at rest starts again.
        if (clip.paused) clip.currentTime = 0;
        clip.play().then(
          () => { if (stillOn(token)) fade(clip, 1, { duration: CLIP_FADE_MS, fill: 'both' }); },
          // Resting stops a play before it starts; any other refusal leaves the still in place.
          (error) => { if (error.name !== 'AbortError') clip.remove(); },
        );
      }
    },
    tilt: (token, source) => {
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

  // source: 'pointer', 'focus' or 'view' (a phone scrolled it on screen).
  const play = (source) => {
    clearTimeout(timer);
    if (reducedMotion.matches || isOn()) return;
    picture.classList.add('is-on');
    run += 1;
    plays[picture.dataset.live]?.(run, source);
  };

  // instant: back at once, for a page shown again from the back/forward cache. Reduced motion is always instant.
  const rest = ({ instant = false } = {}) => {
    clearTimeout(timer);
    if (!isOn()) return;
    picture.classList.remove('is-on');
    run += 1;
    rests[picture.dataset.live]?.((ms) => (instant || reducedMotion.matches ? 0 : ms));
  };

  // The pointer has to rest on the picture, and the page has to stop scrolling, before it plays.
  let enteredAt = 0;
  const intend = () => {
    const now = performance.now();
    const wait = intentWait(now - enteredAt, now - lastScroll);
    if (wait > 0) timer = setTimeout(intend, wait);
    else play('pointer');
  };

  target.addEventListener('pointerenter', (event) => {
    if (event.pointerType === 'touch') return;
    clearTimeout(timer);
    enteredAt = performance.now();
    intend();
  });
  target.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'touch' || picture.dataset.live !== 'tilt') return;
    pointer = { x: event.clientX, y: event.clientY };
    if (isOn() && !frame) frame = requestAnimationFrame(followPointer);
  });
  target.addEventListener('pointerleave', (event) => {
    if (event.pointerType === 'touch') return;
    clearTimeout(timer);
    pointer = null;
    if (!keyboardFocusIn(card)) rest();
  });
  card.addEventListener('focusin', () => {
    if (keyboardFocusIn(card)) play('focus');
  });
  card.addEventListener('focusout', (event) => {
    if (!card.contains(event.relatedTarget)) rest();
  });

  return { picture, big, play, rest };
};

const pictures = [...document.querySelectorAll('[data-live]')].map(wire).filter(Boolean);
const restAll = () => pictures.forEach((live) => live.rest({ instant: true }));

reducedMotion.addEventListener('change', () => {
  if (reducedMotion.matches) restAll();
});
addEventListener('pageshow', (event) => {
  if (event.persisted) restAll();
});

// Phones have no pointer to rest on a picture, so a big one plays when it is nearly all on screen.
if (autoPlays({ touchOnly: touchOnly.matches, saveData, reducedMotion: reducedMotion.matches, big: true })
  && 'IntersectionObserver' in window) {
  const bigPictures = new Map(pictures.filter((live) => live.big).map((live) => [live.picture, live]));
  const watcher = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const action = visibleAction(entry.intersectionRatio);
      if (action === 'play') bigPictures.get(entry.target).play('view');
      if (action === 'rest') bigPictures.get(entry.target).rest();
    }
  }, { threshold: [0, 0.35, 0.75, 1] });
  bigPictures.forEach((live, picture) => watcher.observe(picture));
}
