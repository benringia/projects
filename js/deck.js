// The hero's deck: every 4 s the front card goes to the back and the next one slides forward, and the card in front
// plays its project: a long page scrolls, an app turns to its second view, a clip plays, a flat picture leans. It runs
// only while the page is clear (deckRuns in js/hero-rules.js), and Pause holds it for the visit. Never with reduced
// motion or Data Saver: then, as without this script, the still deck shows. The cards keep their order in the markup;
// only their slots change, so the tab order and what a screen reader reads stay the same.
import { CLIP_FADE_MS, FADE_MS, tiltFor } from './live-rules.js';
import { PAUSE_KEY, TURN_MS, deckAllowed, deckRuns, frontTourMs, nextOrder, pauseLabel, readPaused } from './hero-rules.js';

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const saveData = navigator.connection?.saveData === true;
// A tap leaves :hover stuck, and the deck ignores touch leaving: only a pointer that hovers may say it rests on the stage.
const hoverPointer = matchMedia('(hover: hover) and (pointer: fine)');

const SLIDE = { duration: 700, easing: 'cubic-bezier(.2, .7, .2, 1)' };
const TOUR_EASING = 'cubic-bezier(.45, .05, .35, 1)';
// Where a tilt leans with no pointer to aim it, as on the live screens: 72 % across, 32 % down.
const RESTING_AIM = { x: 0.72, y: 0.32 };
const LEAN = ['rx', 'ry', 'lx', 'ly'];
// Only keyboard focus holds the deck: a browser also focuses a button that is clicked, and Play motion must play.
const FOCUS_VISIBLE = globalThis.CSS?.supports?.('selector(:focus-visible)') ?? false;

const stage = document.querySelector('.hero-stage');
const cards = [...(stage?.querySelectorAll('.hero-card') ?? [])];
const dotsBox = stage?.querySelector('.hero-dots');
const nowName = stage?.querySelector('.hero-now strong');
const nowKind = stage?.querySelector('.hero-now-kind');
const nowLink = stage?.querySelector('.hero-now a');
const nowFull = nowLink?.querySelector('.visually-hidden');
const pause = stage?.querySelector('.hero-pause');
// The cards' box tells when the deck is on screen: the whole hero is more than two screens tall on a small phone.
const deckBox = stage?.querySelector('.hero-cards');

const ready = stage && cards.length > 1 && dotsBox && nowName && nowKind && nowLink && nowFull && pause && deckBox;

if (ready && deckAllowed({ reducedMotion: reducedMotion.matches, saveData })) {
  const dots = [...dotsBox.children];
  // order[slot] is the card standing in that slot; the markup's order is slot 0, 1, 2.
  let order = cards.map((card, i) => i);
  const storedPause = () => readPaused((key) => sessionStorage.getItem(key));
  let paused = storedPause();
  const hovered = () => hoverPointer.matches && stage.matches(':hover');
  let pointerInside = hovered();
  const keyboardFocusIn = () => (FOCUS_VISIBLE ? stage.querySelector(':focus-visible') !== null : stage.contains(document.activeElement));
  let focusInside = keyboardFocusIn();
  let heroRatio = 'IntersectionObserver' in window ? 0 : 1;
  let hidden = document.visibilityState === 'hidden';
  // The moving pictures wait for the page to load, so they never slow the first screen.
  let loaded = document.readyState === 'complete';
  let running = false;
  // The one timer, the slide under way and the front card's moving animations.
  let timer = 0;
  let slides = [];
  let media = [];
  // The card playing now, and a count that moves on every play and rest: a file that loads late starts nothing old.
  let playing = null;
  let token = 0;

  const frontCard = () => cards[order[0]];

  // The dots: the ones before the front card are full, the front card's fills over the turn (css/site.css).
  const moveDots = () => {
    dots.forEach((dot, i) => {
      dot.classList.toggle('is-done', i < order[0]);
      dot.classList.toggle('is-now', i === order[0]);
    });
  };
  // A fresh timer gets a fresh fill: the fill starts again when its class comes back.
  const restartDot = () => {
    dots[order[0]]?.classList.remove('is-now');
    void dotsBox.offsetWidth;
    moveDots();
  };

  const showNow = (card) => {
    nowName.textContent = card.dataset.name ?? '';
    nowKind.textContent = card.querySelector('.hero-tag strong')?.textContent ?? '';
    nowLink.setAttribute('href', card.getAttribute('href'));
    nowFull.textContent = card.querySelector('.hero-tag .visually-hidden')?.textContent ?? '';
  };

  // A card's moving picture, made the first time it comes to the front and laid over its still, under the label.
  const layerOf = (card, className) => card.querySelector(`:scope > .${className}`);
  const imageLayer = (card, className) => {
    const made = layerOf(card, className);
    if (made) return made;
    const image = document.createElement('img');
    image.className = className;
    image.alt = '';
    image.decoding = 'async';
    image.src = card.dataset.liveSrc;
    card.append(image);
    return image;
  };
  const clipLayer = (card) => {
    const made = layerOf(card, 'hero-clip');
    if (made) return made;
    const video = document.createElement('video');
    video.className = 'hero-clip';
    video.setAttribute('aria-hidden', 'true');
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    video.disablePictureInPicture = true;
    video.preload = 'auto';
    // A clip that can't load is taken out, so the still stays; the card's next turn in front tries again.
    video.addEventListener('error', () => video.remove(), { once: true });
    video.src = card.dataset.liveSrc;
    card.append(video);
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

  // Every moving animation of the front card goes in one list, so the deck can hold, play on and rest them together.
  const track = (animation) => {
    media.push(animation);
    if (!running) animation.pause();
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
  const lean = (card) => {
    const box = card.getBoundingClientRect();
    const aim = tiltFor(box.left + box.width * RESTING_AIM.x, box.top + box.height * RESTING_AIM.y, box);
    for (const [name, value] of Object.entries(aim)) card.style.setProperty(`--${name}`, value);
  };

  const plays = {
    tour: async (card, run) => {
      const image = imageLayer(card, 'hero-tour');
      if (!(await decoded(image)) || run !== token) return;
      const travel = image.offsetHeight - card.clientHeight;
      const duration = frontTourMs(travel, card.clientHeight);
      if (!duration) return;
      track(image.animate([{ translate: '0 0' }, { translate: `0 ${-travel}px` }], { duration, easing: TOUR_EASING, fill: 'both' }));
    },
    views: async (card, run) => {
      const image = imageLayer(card, 'hero-view');
      if (!(await decoded(image)) || run !== token) return;
      track(image.animate([{ opacity: 0 }, { opacity: 1 }], { duration: FADE_MS, fill: 'both' }));
    },
    clip: (card, run) => {
      const video = clipLayer(card);
      video.currentTime = 0;
      if (running) roll(video, run);
    },
    tilt: (card) => lean(card),
  };

  const play = (card) => {
    playing = card;
    token += 1;
    plays[card.dataset.deck]?.(card, token);
  };
  // Back to the still at once: rewound, the fade gone, the clip at its start, the lean cleared.
  const rest = (card) => {
    token += 1;
    playing = null;
    media.forEach((animation) => animation.cancel());
    media = [];
    const video = layerOf(card, 'hero-clip');
    if (video) {
      video.pause();
      video.currentTime = 0;
    }
    for (const name of LEAN) card.style.removeProperty(`--${name}`);
  };
  // The deck stops: a tour holds where it is, a fade and a clip pause.
  const hold = () => {
    media.forEach((animation) => {
      if (animation.playState === 'running') animation.pause();
    });
    if (playing) layerOf(playing, 'hero-clip')?.pause();
  };
  // The deck goes on: the front card plays on, or starts if it hasn't yet. js/hero.js clears a lean when the pointer
  // leaves a card, so a tilt leans again.
  const resume = () => {
    const card = frontCard();
    if (playing !== card) return play(card);
    media.forEach((animation) => {
      if (animation.playState === 'paused') animation.play();
    });
    const video = layerOf(card, 'hero-clip');
    if (video) roll(video, token);
    if (card.dataset.deck === 'tilt') lean(card);
  };

  const turn = () => {
    timer = 0;
    if (!running) return;
    try {
      // A slide still under way ends where it was going, so this one starts from where the cards really are.
      slides.forEach((slide) => slide.cancel());
      // Read now, not when the page loaded, so a resize or a turned phone between turns slides from the right place.
      const before = cards.map((card) => card.getBoundingClientRect());
      const leaving = frontCard();
      order = nextOrder(order);
      order.forEach((card, slot) => {
        cards[card].dataset.slot = String(slot);
      });
      // Each card slides from where it was to its new slot: centre to centre, its size from the old slot's.
      slides = cards.map((card, i) => {
        const from = before[i];
        const to = card.getBoundingClientRect();
        const x = from.left + from.width / 2 - (to.left + to.width / 2);
        const y = from.top + from.height / 2 - (to.top + to.height / 2);
        const scale = to.width > 0 ? from.width / to.width : 1;
        return card.animate([{ translate: `${x}px ${y}px`, scale: String(scale) }, { translate: '0 0', scale: '1' }], SLIDE);
      });
      const arriving = frontCard();
      showNow(arriving);
      rest(leaving);
      play(arriving);
      moveDots();
    } finally {
      // Whatever happened above, the deck goes on, with one timer.
      clearTimeout(timer);
      timer = running ? setTimeout(turn, TURN_MS) : 0;
    }
  };

  // Every change asks again whether the deck runs. Only a change of answer starts or stops it: a fresh timer (the old
  // one cleared first) and the front card playing on, or no timer and the front card held.
  const update = () => {
    const runs = loaded && !reducedMotion.matches && deckRuns({ paused, pointerInside, focusInside, heroRatio, hidden });
    if (runs === running) return;
    running = runs;
    clearTimeout(timer);
    timer = 0;
    stage.classList.toggle('is-turning', running);
    if (running) {
      restartDot();
      timer = setTimeout(turn, TURN_MS);
      resume();
    } else {
      hold();
    }
  };

  dotsBox.style.setProperty('--turn', `${TURN_MS}ms`);
  dotsBox.hidden = false;
  pause.hidden = false;
  pause.textContent = pauseLabel(paused);
  moveDots();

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
  // A touch only passes over the stage; a mouse or pen resting on it holds the deck.
  stage.addEventListener('pointerenter', (event) => {
    if (event.pointerType === 'touch') return;
    pointerInside = true;
    update();
  });
  stage.addEventListener('pointerleave', (event) => {
    if (event.pointerType === 'touch') return;
    pointerInside = false;
    update();
  });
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
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      for (const entry of entries) heroRatio = entry.intersectionRatio;
      update();
    }, { threshold: [0, 0.5, 1] }).observe(deckBox);
  }
  // Back from the back/forward cache: Pause may have changed on another page of the visit, and the pointer that left
  // on a tab is somewhere else now.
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
