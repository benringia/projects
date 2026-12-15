// How I work comes alive. Each step's picture plays once and rests on its last frame, which is what the HTML shows:
// the design at a phone's, a tablet's and a desktop's width, the tests and then the review, the numbers counting up.
// On a computer (901 px and up) one stage sticks beside the steps and plays the step crossing the middle of the screen;
// on smaller screens each card's picture plays as the card comes on screen. With reduced motion or Data Saver every
// picture shows its last frame, and without this script the cards stay as built.
import { autoPlays } from './live-rules.js';
import {
  BUILD_FRAMES, COUNT_MS, DESIGN_FRAMES, FRAME_EASE_MS, REVIEW_RISE_MS, afterSwitch, countAt, frameAt, passEnds,
} from './night-rules.js';

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const saveData = navigator.connection?.saveData === true;
const wide = matchMedia('(min-width: 901px)');

const showDesign = (vis, w) => {
  if (vis.dataset.w === w) return;
  vis.dataset.w = w;
  const label = vis.querySelector('.rframe-w');
  const image = vis.querySelector(`.w-${w}`);
  if (label && image) label.textContent = image.dataset.label;
};
const showBuild = (vis, { lines, review = false }) => {
  vis.querySelectorAll('.tl').forEach((line, i) => line.classList.toggle('is-off', i >= lines));
  vis.querySelector('.review')?.classList.toggle('is-off', !review);
};
const showCount = (vis, ms) => {
  for (const num of vis.querySelectorAll('.num')) {
    const text = countAt(Number(num.dataset.value), Number(num.dataset.digits), ms);
    if (num.textContent !== text) num.textContent = text;
  }
};

// Each picture's pass: how it looks before it starts, how it looks `ms` into it (Infinity: its last frame), and when
// it is over, its last ease included.
const PASSES = {
  design: {
    first: (vis) => showDesign(vis, DESIGN_FRAMES[0].w),
    at: (vis, ms) => showDesign(vis, frameAt(DESIGN_FRAMES, ms).w),
    ends: passEnds(DESIGN_FRAMES, FRAME_EASE_MS),
  },
  build: {
    first: (vis) => showBuild(vis, { lines: 0 }),
    at: (vis, ms) => showBuild(vis, frameAt(BUILD_FRAMES, ms)),
    ends: passEnds(BUILD_FRAMES, REVIEW_RISE_MS),
  },
  measure: {
    first: (vis) => showCount(vis, 0),
    at: showCount,
    ends: COUNT_MS,
  },
};
const passOf = (vis) => PASSES[Object.keys(PASSES).find((kind) => vis.classList.contains(`vis-${kind}`))];

// A playing picture's next animation frame. Each picture owns its own, so finishing one leaves the others playing.
const running = new Map();

// Stops a picture's pass and shows its last frame at once.
const finish = (vis) => {
  cancelAnimationFrame(running.get(vis));
  running.delete(vis);
  vis.classList.remove('is-playing');
  passOf(vis)?.at(vis, Infinity);
};

// Plays a picture once from its first frame; one already playing plays on.
const play = (vis) => {
  if (!autoPlays({ saveData, reducedMotion: reducedMotion.matches, big: true })) {
    finish(vis);
    return;
  }
  const pass = passOf(vis);
  if (!pass || running.has(vis)) return;
  pass.first(vis);
  // The first frame takes hold before the eases switch on (css/enhance.css), so the pass eases on from it.
  vis.getBoundingClientRect();
  vis.classList.add('is-playing');
  const start = performance.now();
  const tick = (now) => {
    const ms = now - start;
    pass.at(vis, ms);
    if (ms < pass.ends) {
      running.set(vis, requestAnimationFrame(tick));
      return;
    }
    running.delete(vis);
    vis.classList.remove('is-playing');
  };
  running.set(vis, requestAnimationFrame(tick));
};

const comeAlive = (how) => {
  const main = how.querySelector('.how-main');
  const steps = [...how.querySelectorAll('.step')];
  const cards = steps.map((step) => step.querySelector('.vis'));
  if (!main || !steps.length || !cards.every(Boolean)) return;

  // Cards: a picture plays once nearly half its card is on screen and finishes when the card has left, so it plays
  // once each time the card arrives. A browser may keep the threshold a hair under 0.45, hence 0.449.
  const played = new Set();
  const cardWatch = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting, intersectionRatio } of entries) {
      const vis = cards[steps.indexOf(target)];
      if (!isIntersecting) {
        played.delete(vis);
        finish(vis);
      } else if (intersectionRatio >= 0.449 && !played.has(vis)) {
        played.add(vis);
        play(vis);
      }
    }
  }, { threshold: 0.45 });

  // Story: one stage beside the steps holds copies of their pictures. Screen readers skip it and read each step's
  // own picture, which stays in the step, hidden from sight.
  let stage = null;
  let current = -1;
  const staged = () => [...(stage?.children ?? [])];
  const buildStage = () => {
    stage = document.createElement('div');
    stage.className = 'story-stage';
    stage.setAttribute('aria-hidden', 'true');
    for (const vis of cards) {
      const copy = vis.cloneNode(true);
      for (const element of [copy, ...copy.querySelectorAll('[id]')]) element.removeAttribute('id');
      stage.append(copy);
    }
    main.prepend(stage);
  };

  // Lights one step and shows its picture on the stage; the others rest at their last frame. -1 lights none.
  const light = (index) => {
    current = index;
    steps.forEach((step, i) => step.classList.toggle('is-current', i === index));
    staged().forEach((vis, i) => {
      vis.classList.toggle('is-on', i === index);
      if (i !== index) finish(vis);
    });
  };
  const playStep = (index) => {
    light(index);
    play(staged()[index]);
  };

  // The steps crossing the middle tenth of the screen, in the order they came. The last to come is current and plays;
  // when the current one leaves while another is still there, that one is current again.
  const middle = new Set();
  const storyWatch = new IntersectionObserver((entries) => {
    let came = -1;
    for (const { target, isIntersecting } of entries) {
      const index = steps.indexOf(target);
      if (isIntersecting) {
        middle.add(index);
        came = index;
      } else {
        middle.delete(index);
      }
    }
    if (came >= 0) playStep(came);
    else if (middle.size && !middle.has(current)) playStep([...middle].at(-1));
  }, { rootMargin: '-45% 0px -45% 0px' });

  // The first step is current until another crosses the middle.
  const toStory = () => {
    cardWatch.disconnect();
    played.clear();
    cards.forEach(finish);
    if (!stage) buildStage();
    how.classList.add('is-story');
    light(0);
    steps.forEach((step) => storyWatch.observe(step));
  };
  const toCards = () => {
    storyWatch.disconnect();
    middle.clear();
    how.classList.remove('is-story');
    light(-1);
    steps.forEach((step) => cardWatch.observe(step));
  };
  // A switch changes How I work's height and moves everything below it. Before it, note the link the page is at and
  // where the reader is; on the next frame, take them to the link or keep them where they were (zero when the
  // browser's scroll anchoring already kept them).
  const navType = performance.getEntriesByType('navigation')[0]?.type;
  const linked = () => {
    try {
      return document.getElementById(decodeURIComponent(location.hash.slice(1)));
    } catch {
      return null;
    }
  };
  let first = true;
  const choose = () => {
    const target = linked();
    const action = afterSwitch({
      first,
      navType,
      targetFollowsHow: Boolean(target && how.compareDocumentPosition(target) & Node.DOCUMENT_POSITION_FOLLOWING),
      readerBelowHow: how.getBoundingClientRect().bottom <= 0,
    });
    const next = how.nextElementSibling;
    const before = next?.getBoundingClientRect().top;
    first = false;
    if (wide.matches) toStory();
    else toCards();
    requestAnimationFrame(() => {
      if (action === 'target') target.scrollIntoView();
      else if (action === 'keep' && next) window.scrollBy({ top: next.getBoundingClientRect().top - before, behavior: 'instant' });
    });
  };
  wide.addEventListener('change', choose);
  choose();

  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) [...cards, ...staged()].forEach(finish);
  });
};

const how = document.getElementById('how');
if (how && 'IntersectionObserver' in window) comeAlive(how);
