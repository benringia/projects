// The hero shelf's show: every 4.5 s the spotlight moves to the next tile, which rises and plays its project on the
// phone. Pointing at a tile, or tabbing to it, takes the spotlight there at once and holds it, and only then its
// computer floats in above (the desk window); leaving hands the walk back and the window goes. It runs only from 901 px up, only while the page is
// clear (deckRuns in js/hero-rules.js), and Pause holds it for the visit. Never with reduced motion or Data Saver:
// then, as without this script, the still shelf shows. The tiles never reorder; only classes change, so the tab
// order and what a screen reader reads stay the same.
import { CLIP_FADE_MS, FADE_MS } from './live-rules.js';
import { PAUSE_KEY, SHELF_MS, deckAllowed, deckRuns, pauseLabel, readPaused, spotTourMs, spotlightSlots } from './hero-rules.js';

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const saveData = navigator.connection?.saveData === true;
// A tap leaves :hover stuck, and the shelf ignores touch leaving: only a pointer that hovers takes the spotlight.
const hoverPointer = matchMedia('(hover: hover) and (pointer: fine)');
// The show needs room for the desk window; below it the shelf is a scrolling row and only the lead is centred.
const wide = matchMedia('(min-width: 901px)');
const TOUR_EASING = 'cubic-bezier(.45, .05, .35, 1)';
// Only keyboard focus takes the spotlight: a browser also focuses a tile that is clicked, mid-way to its project.
const FOCUS_VISIBLE = globalThis.CSS?.supports?.('selector(:focus-visible)') ?? false;

const hero = document.querySelector('.hero');
const stage = hero?.querySelector('.hero-stage');
const shelf = stage?.querySelector('.shelf');
const spots = [...(shelf?.querySelectorAll('.spot') ?? [])];
const headline = hero?.querySelector('h1 > span:first-child');
const dotsBox = stage?.querySelector('.hero-dots');
const nowName = stage?.querySelector('.hero-now strong');
const nowKind = stage?.querySelector('.hero-now-kind');
const nowLink = stage?.querySelector('.hero-now a');
const nowFull = nowLink?.querySelector('.visually-hidden');
const pause = stage?.querySelector('.hero-pause');

const ready = hero && stage && shelf && spots.length > 1 && headline && dotsBox && nowName && nowKind && nowLink && pause && nowFull;

// On the scrolling row the page's lead tile (the centre one) starts in the middle of the view.
const centreLead = () => {
  if (wide.matches || !shelf) return;
  const lead = spots[Math.floor((spots.length - 1) / 2)];
  if (lead) shelf.scrollLeft = lead.offsetLeft - (shelf.clientWidth - lead.offsetWidth) / 2;
};
if (ready) centreLead();

if (ready && deckAllowed({ reducedMotion: reducedMotion.matches, saveData })) {
  const dots = [...dotsBox.children];
  const walk = spotlightSlots(spots.length);
  const storedPause = () => readPaused((key) => sessionStorage.getItem(key));
  let paused = storedPause();
  const hovered = () => hoverPointer.matches && shelf.matches(':hover');
  let pointerInside = hovered();
  const keyboardFocusIn = () => (FOCUS_VISIBLE ? stage.querySelector(':focus-visible') !== null : stage.contains(document.activeElement));
  let focusInside = keyboardFocusIn();
  // A hand on a tile itself (not the bar): the pointer anywhere on the shelf, or keyboard focus on a tile.
  const tileHeld = () => (FOCUS_VISIBLE ? shelf.querySelector('.tile:focus-visible') !== null : shelf.contains(document.activeElement));
  let heroRatio = 'IntersectionObserver' in window ? 0 : 1;
  let hidden = document.visibilityState === 'hidden';
  // The moving pictures wait for the page to load, so they never slow the first screen.
  let loaded = document.readyState === 'complete';
  // The walk is the timer that moves the spotlight on; the show is the lit tile's own motion. A pointer or focus
  // holding a tile stops the walk but lets the held tile play; Pause, a hidden tab or the shelf off screen stop both.
  let walking = false;
  let showing = false;
  // Held: a pointer rests on the shelf or keyboard focus stands on a tile. Only a held spot opens its desk window
  // (and may dim the headline): the walk's spotlight plays the tile alone.
  let held = false;
  // Where the walk stands, the spotlit slot (none before the show's first turn), the one timer, and the moving
  // animations of the spotlit tile and its desk window.
  let at = -1;
  let active = -1;
  let timer = 0;
  let media = [];
  // A count that moves on every play and rest: a file that loads late starts nothing old.
  let token = 0;

  const tileOf = (slot) => spots[slot].querySelector('.tile');
  const deskOf = (slot) => spots[slot].querySelector('.shelf-desk');

  // The dots: the ones the walk has passed are full, the spotlit slot's fills over the turn (css/site.css).
  const moveDots = () => {
    const pos = walk.indexOf(active);
    dots.forEach((dot, slot) => {
      dot.classList.toggle('is-done', walk.indexOf(slot) < pos);
      dot.classList.toggle('is-now', slot === active);
    });
  };
  const restartDot = () => {
    dots[active]?.classList.remove('is-now');
    void dotsBox.offsetWidth;
    moveDots();
  };

  const showNow = (slot) => {
    const tile = tileOf(slot);
    nowName.textContent = tile.dataset.name ?? '';
    nowKind.textContent = tile.querySelector('.tile-kind')?.textContent ?? '';
    nowLink.setAttribute('href', tile.getAttribute('href'));
    nowFull.textContent = `: ${tile.querySelector('.tile-tag strong')?.textContent ?? ''}`;
  };

  // A moving picture, made the first time its spot is lit and laid over the still (under a tile's name plate).
  const layerOf = (box, className) => box.querySelector(`:scope > .${className}`);
  const imageLayer = (box, className) => {
    const made = layerOf(box, className);
    if (made) return made;
    const image = document.createElement('img');
    image.className = className;
    image.alt = '';
    image.decoding = 'async';
    image.src = box.dataset.liveSrc;
    box.append(image);
    return image;
  };
  const clipLayer = (box) => {
    const made = layerOf(box, 'hero-clip');
    if (made) return made;
    const video = document.createElement('video');
    video.className = 'hero-clip';
    video.setAttribute('aria-hidden', 'true');
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    video.disablePictureInPicture = true;
    video.preload = 'auto';
    // A clip that can't load is taken out, so the still stays; the spot's next turn in the light tries again.
    video.addEventListener('error', () => video.remove(), { once: true });
    video.src = box.dataset.liveSrc;
    box.append(video);
    return video;
  };
  // A picture that fails to load is taken out the same way.
  const decoded = async (image) => {
    try {
      await image.decode();
      return true;
    } catch {
      image.remove();
      return false;
    }
  };

  // Every moving animation of the spotlit spot goes in one list, so the show can hold, play on and rest them together.
  const track = (animation) => {
    media.push(animation);
    if (!showing) animation.pause();
  };
  const roll = (video, run) => {
    video.play().then(() => {
      if (run !== token || video.getAnimations().length) return;
      track(video.animate([{ opacity: 0 }, { opacity: 1 }], { duration: CLIP_FADE_MS, fill: 'both' }));
    }, (error) => {
      // A hold or a rest stops a play before it starts; any other refusal leaves the still in place.
      if (error.name !== 'AbortError') video.remove();
    });
  };

  const plays = {
    tour: async (box, run) => {
      const image = imageLayer(box, 'hero-tour');
      if (!(await decoded(image)) || run !== token) return;
      const travel = image.offsetHeight - box.clientHeight;
      const duration = spotTourMs(travel, box.clientHeight);
      if (!duration) return;
      track(image.animate([{ translate: '0 0' }, { translate: `0 ${-travel}px` }], { duration, easing: TOUR_EASING, fill: 'both' }));
    },
    views: async (box, run) => {
      const image = imageLayer(box, 'hero-view');
      if (!(await decoded(image)) || run !== token) return;
      track(image.animate([{ opacity: 0 }, { opacity: 1 }], { duration: FADE_MS, fill: 'both' }));
    },
    clip: (box, run) => {
      const video = clipLayer(box);
      video.currentTime = 0;
      if (showing) roll(video, run);
    },
  };

  const playBox = (box, run) => {
    if (box?.dataset.deck) plays[box.dataset.deck]?.(box, run);
  };
  const play = (slot) => {
    token += 1;
    playBox(tileOf(slot), token);
    playBox(deskOf(slot), token);
  };
  const restBox = (box) => {
    if (!box) return;
    const video = layerOf(box, 'hero-clip');
    if (video) {
      video.pause();
      video.currentTime = 0;
    }
  };
  // Back to the stills at once: rewound, the fades gone, the clips at their starts.
  const rest = (slot) => {
    token += 1;
    media.forEach((animation) => animation.cancel());
    media = [];
    restBox(tileOf(slot));
    restBox(deskOf(slot));
  };
  // The show stops: a tour holds where it is, a fade and a clip pause.
  const hold = () => {
    media.forEach((animation) => {
      if (animation.playState === 'running') animation.pause();
    });
    if (active >= 0) {
      for (const box of [tileOf(active), deskOf(active)]) layerOf(box, 'hero-clip')?.pause();
    }
  };
  // The show goes on where it stood.
  const resume = () => {
    media.forEach((animation) => {
      if (animation.playState === 'paused') animation.play();
    });
    if (active >= 0) {
      for (const box of [tileOf(active), deskOf(active)]) {
        const video = layerOf(box, 'hero-clip');
        if (video) roll(video, token);
      }
    }
  };

  // The held desk window over a centre tile reaches up into the headline; then the lights go down on its first half.
  const overcast = () => {
    if (!held || active < 0) return hero.classList.remove('is-overcast');
    requestAnimationFrame(() => {
      if (!held || active < 0) return;
      const desk = deskOf(active).getBoundingClientRect();
      const line = headline.getBoundingClientRect();
      const overlaps = desk.width > 0 && desk.top < line.bottom - 8 && desk.bottom > line.top && desk.left < line.right && desk.right > line.left;
      hero.classList.toggle('is-overcast', overlaps);
    });
  };

  // The spotlight lands on a slot: the old spot rests, the new one rises, plays and names itself in the bar.
  const setSpot = (slot) => {
    if (slot === active) return;
    if (active >= 0) {
      spots[active].classList.remove('is-on');
      rest(active);
    }
    active = slot;
    shelf.classList.add('is-live');
    spots[slot].classList.add('is-on');
    showNow(slot);
    moveDots();
    play(slot);
    overcast();
  };

  const turn = () => {
    timer = 0;
    if (!walking) return;
    try {
      at = (at + 1) % walk.length;
      setSpot(walk[at]);
    } finally {
      // Whatever happened above, the walk goes on, with one timer.
      clearTimeout(timer);
      timer = walking ? setTimeout(turn, SHELF_MS) : 0;
    }
  };

  // A pointer or keyboard focus on a spot takes the spotlight there at once and holds it there.
  const takeOver = (slot) => {
    const pos = walk.indexOf(slot);
    if (pos >= 0) at = pos;
    setSpot(slot);
  };

  // Every change asks both questions again. Only a changed answer does anything: the walk gets a fresh timer (the
  // old one cleared first) or loses it; the show plays on or holds where it stands.
  const update = () => {
    const may = loaded && wide.matches && !reducedMotion.matches;
    const walks = may && deckRuns({ paused, pointerInside, focusInside, heroRatio, hidden });
    const shows = may && !paused && !hidden && heroRatio >= 0.5;
    const holds = wide.matches && (pointerInside || tileHeld());
    if (holds !== held) {
      held = holds;
      shelf.classList.toggle('is-held', held);
      overcast();
    }
    if (shows !== showing) {
      showing = shows;
      // The water on the mirrors ripples exactly while the show plays, so Pause, a hidden tab, reduced motion or
      // the shelf off screen all stop its repainting.
      shelf.classList.toggle('is-rippling', showing);
      if (showing) {
        if (active < 0 && !walks) {
          // Nothing lit yet (the pointer landed before the first turn): light the centre now.
          at = 0;
          setSpot(walk[0]);
        }
        resume();
      } else {
        hold();
      }
    }
    if (walks !== walking) {
      walking = walks;
      clearTimeout(timer);
      timer = 0;
      stage.classList.toggle('is-turning', walking);
      // Either the first turn comes now (and arms its own next tick), or the walk picks up with a fresh timer:
      // never both, or a second timer chain would run beside the first for good.
      if (walking) {
        if (active < 0) turn();
        else {
          restartDot();
          timer = setTimeout(turn, SHELF_MS);
        }
      }
    }
  };

  dotsBox.style.setProperty('--turn', `${SHELF_MS}ms`);
  const showControls = () => {
    dotsBox.hidden = !wide.matches;
    pause.hidden = !wide.matches;
  };
  showControls();
  pause.textContent = pauseLabel(paused);

  pause.addEventListener('click', () => {
    paused = !paused;
    try {
      sessionStorage.setItem(PAUSE_KEY, paused ? '1' : '0');
    } catch {
      // Blocked storage: Pause lasts for this page only.
    }
    pause.textContent = pauseLabel(paused);
    update();
  });
  spots.forEach((spot, slot) => {
    // A touch only passes over the shelf; a mouse or pen on a spot takes the spotlight (never on the scrolling row).
    spot.addEventListener('pointerenter', (event) => {
      if (event.pointerType === 'touch' || !wide.matches) return;
      pointerInside = true;
      takeOver(slot);
      update();
    });
    const tile = tileOf(slot);
    tile.addEventListener('focus', () => {
      focusInside = keyboardFocusIn();
      if (focusInside && wide.matches) takeOver(slot);
      update();
    });
  });
  shelf.addEventListener('pointerleave', (event) => {
    if (event.pointerType === 'touch') return;
    pointerInside = false;
    update();
  });
  // Keyboard focus anywhere on the stage (a tile, Pause, See project) holds the walk: showNow must never rewrite
  // the See-project link while a reader stands on it. The tiles' own focus handlers above add the takeover.
  stage.addEventListener('focusin', () => {
    focusInside = keyboardFocusIn();
    update();
  });
  stage.addEventListener('focusout', (event) => {
    if (stage.contains(event.relatedTarget)) return;
    focusInside = false;
    update();
  });
  document.addEventListener('visibilitychange', () => {
    hidden = document.visibilityState === 'hidden';
    update();
  });
  reducedMotion.addEventListener('change', update);
  wide.addEventListener('change', () => {
    showControls();
    centreLead();
    // Down on the scrolling row the show packs up: no lit tile, no desk window, the headline back on.
    if (!wide.matches && active >= 0) {
      spots[active].classList.remove('is-on');
      shelf.classList.remove('is-live');
      hero.classList.remove('is-overcast');
      rest(active);
      active = -1;
      at = -1;
    }
    update();
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      for (const entry of entries) heroRatio = entry.intersectionRatio;
      update();
    }, { threshold: [0, 0.5, 1] }).observe(shelf);
  }
  // Back from the back/forward cache: Pause may have changed on another page of the visit, and the pointer that
  // left on a tab is somewhere else now.
  addEventListener('pageshow', (event) => {
    if (!event.persisted) return;
    paused = storedPause();
    pause.textContent = pauseLabel(paused);
    pointerInside = hovered();
    focusInside = keyboardFocusIn();
    update();
  });
  if (!loaded) {
    addEventListener('load', () => {
      loaded = true;
      update();
    }, { once: true });
  }
  update();
}
