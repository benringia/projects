// The Night redesign: what each of its tasks adds to the page scripts and styles. Run from the repo's root: node --test "tests/*.test.mjs"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { PAGES, ROOT, attr, contrast, hexToRgb, mixOklab, pageHtml, read, textOf, webpSize } from './helpers.mjs';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildSite } from '../site/render.mjs';
import * as data from '../site/data.mjs';
import { belowNow, isPill } from '../js/page-rules.js';
import {
  BUILD_FRAMES, COUNT_MS, DESIGN_FRAMES, FRAME_EASE_MS, FOLLOW, PEEK_OFFSET, PLAY_MS, REVIEW_RISE_MS, afterSwitch, countAt, frameAt, followStep, passEnds, peekTilt, leanFor,
} from '../js/night-rules.js';

const HUES = ['gold', 'motion', 'shopify', 'email', 'ai'];
const toHex = (rgb) => `#${rgb.map((c) => Math.round(Math.min(1, Math.max(0, c)) * 255).toString(16).padStart(2, '0')).join('')}`;
const token = (css, name) => css.match(new RegExp(`--${name}:\\s*(#[0-9a-f]{6})`, 'i'))?.[1];
const CSS = read('css/site.css');
const ENHANCE = read('css/enhance.css');
// Browsers draw a translucent layer over what is under it in sRGB, channel by channel: c * a + under * (1 - a)
// (source-over, straight alpha). A light made with color-mix(in oklab, X N%, transparent) is X at alpha N / 100.
const over = (base, layers) => toHex(layers.reduce((under, [hex, a]) => hexToRgb(hex).map((c, i) => c * a + under[i] * (1 - a)), hexToRgb(base)));
// A layer's strength as the styles set it, at its peak: N% in a color-mix, or an rgba alpha
const strength = (css, pattern) => {
  const found = css.match(pattern);
  assert.ok(found, `the styles have ${pattern}`);
  return found[1].endsWith('%') ? parseFloat(found[1]) / 100 : Number(found[1]);
};
const [PAPER, SURFACE, DEEP, GOLD] = ['paper', 'surface', 'deep', 'gold'].map((name) => token(CSS, name));
const WHITE = '#ffffff';
// The page's light in a project's colour or gold (js/ambient.js), then the pointer's gold light over a section (js/stage.js)
const AMBIENT = Math.max(...[...ENHANCE.matchAll(/var\(--amb\) (\d+)%/g)].map(([, n]) => n / 100));
const POINTER = strength(ENHANCE, /\n\.section::before \{[^}]*var\(--gold\) (\d+%)/);
const PAGE_LIGHTS = HUES.map((hue) => [[token(CSS, hue), AMBIENT], [GOLD, POINTER]]);
// The backgrounds text can sit on: the page, the raised surface, and the page under both lights in each colour
const LIT = [PAPER, SURFACE, ...PAGE_LIGHTS.map((lights) => over(PAPER, lights))];
// A timeline row under the pointer: the lights, then the row's hover white
const ROW_HOVER = PAGE_LIGHTS.map((lights) => over(PAPER, [...lights, [WHITE, strength(CSS, /\n\.timeline li:hover \{ background: rgba\(255, 255, 255, (\.\d+)\); \}/)]]));
// The story stage's numbers: the stage's glass, its gold glow, then the .stat's white
const STAGE = over(PAPER, [
  [WHITE, strength(ENHANCE, /\.story-stage \{[^}]*linear-gradient\(rgba\(255, 255, 255, (\.\d+)\)/)],
  [GOLD, strength(ENHANCE, /\.story-stage \{[^}]*var\(--gold\) (\d+%)/)],
  [WHITE, strength(CSS, /\n\.stat \{[^}]*background: rgba\(255, 255, 255, (\.\d+)\)/)],
]);
// Contact's facts sit on the right, under its pink light (rgba(210, 63, 122) is --ai), the pointer's light and the glass
const CONTACT = over(DEEP, [
  [token(CSS, 'ai'), strength(CSS, /\n\.contact \{[^}]*rgba\(210, 63, 122, calc\((\.\d+) \*/)],
  [GOLD, POINTER],
  [WHITE, strength(CSS, /\n\.hire-facts \{[^}]*background: rgba\(255, 255, 255, (\.\d+)\)/)],
]);
// A rule's text colour, a token's value when it names one
const colorOf = (selector) => {
  const value = CSS.match(new RegExp(`\\n${selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} \\{[^}]*?(?:^|[\\s;{])color:\\s*([^;}]+)`))?.[1]?.trim();
  assert.ok(value, `${selector} has a colour`);
  const name = value.match(/^var\(--([\w-]+)\)$/)?.[1];
  if (name) return token(CSS, name);
  return /^#[0-9a-f]{3}$/i.test(value) ? `#${[...value.slice(1)].map((c) => c + c).join('')}` : value;
};

test('below.js loads at once when the page opens scrolled or at a link, else on the first scroll', () => {
  assert.equal(belowNow({ scrollY: 0, hash: '' }), false);
  assert.equal(belowNow({ scrollY: 0, hash: '#' }), false);
  assert.equal(belowNow({ scrollY: 0, hash: '#top' }), false);
  assert.equal(belowNow({ scrollY: 1, hash: '' }), true);
  assert.equal(belowNow({ scrollY: 0, hash: '#how' }), true);
  const site = read('js/site.js');
  assert.match(site, /import\('\.\/below\.js'\)/);
  assert.doesNotMatch(site, /^import '\.\/live\.js';$/m, 'live.js waits for the first scroll');
  assert.match(site, /addEventListener\('scroll'/);
});

test('the header turns into the pill only past 16 px', () => {
  assert.equal(isPill(0), false);
  assert.equal(isPill(16), false);
  assert.equal(isPill(17), true);
});

test('no page links css/enhance.css; js/below.js adds it after live.js', () => {
  for (const { id } of PAGES) assert.ok(!pageHtml(id).includes('enhance.css'), id);
  const below = read('js/below.js');
  assert.match(below, /^import '\.\/live\.js';$/m);
  assert.match(below, /new URL\('\.\.\/css\/enhance\.css', import\.meta\.url\)/);
});

test("the page's test count is the suite's (run node build.mjs after adding or removing a test)", () => {
  const out = execFileSync(process.execPath, ['tools/count-tests.mjs'], { cwd: ROOT, encoding: 'utf8' }).trim();
  assert.match(out, /^\d+$/);
  assert.equal(Number(out), data.TEST_COUNT);
  assert.ok(data.TEST_COUNT > 150);
});

test('the lights are drawn the way browsers draw them', () => {
  assert.equal(over(PAPER, []), PAPER);
  assert.equal(over(PAPER, [[WHITE, 1]]), WHITE);
  assert.equal(over('#000000', [[WHITE, 0.5]]), '#808080', 'half white over black is mid grey in sRGB, not in Oklab');
  assert.equal(over('#000000', [[WHITE, 0.5], [WHITE, 0.5]]), '#bfbfbf', 'layer by layer');
  assert.deepEqual([AMBIENT, POINTER], [0.16, 0.13]);
});

test('every text colour reads on the page, the surface and under the lights', () => {
  const [ink, ink2, dimSmall, dimLarge] = ['ink', 'ink-2', 'dim-small', 'dim-large'].map((name) => token(CSS, name));
  for (const value of [ink, ink2, dimSmall, dimLarge]) assert.ok(value, 'a token is missing from :root');
  const reads = (name, color, bg, least) => {
    const ratio = contrast(hexToRgb(color), hexToRgb(bg));
    assert.ok(ratio >= least, `${name} ${color} on ${bg}: ${ratio.toFixed(2)}:1, needs ${least}:1`);
  };
  for (const bg of LIT) {
    for (const [name, color] of [['ink', ink], ['ink-2', ink2], ['dim-small', dimSmall]]) reads(name, color, bg, 4.5);
    reads('dim-large', dimLarge, bg, 3);
  }
  // Dimmer means dimmer: --dim-large under --dim-small under --ink
  assert.ok(contrast(hexToRgb(dimLarge), hexToRgb(PAPER)) < contrast(hexToRgb(dimSmall), hexToRgb(PAPER)), '--dim-large is dimmer than --dim-small');
  assert.ok(contrast(hexToRgb(dimSmall), hexToRgb(PAPER)) < contrast(hexToRgb(ink), hexToRgb(PAPER)), '--dim-small is dimmer than --ink');
  // A timeline row under the pointer: its dates and words, and its role in --ink
  for (const bg of ROW_HOVER) {
    for (const selector of ['.timeline time', '.timeline span']) reads(selector, colorOf(selector), bg, 4.5);
    reads('ink', ink, bg, 4.5);
  }
  // The story stage's numbers: their small labels and the white figures
  reads('.stat span', colorOf('.stat span'), STAGE, 4.5);
  reads('.stat b', colorOf('.stat b'), STAGE, 4.5);
  // Contact's facts on their glass
  reads('.hire-facts dt', colorOf('.hire-facts dt'), CONTACT, 4.5);
  reads('.hire-facts dd', colorOf('.hire-facts dd'), CONTACT, 4.5);
  // Read more's summary: in a featured spread (#work is not a .section, so no pointer light) under the page's light in any
  // colour; in How I work, its own colour under both lights
  const summary = CSS.slice(CSS.indexOf('.more > summary {'), CSS.indexOf('}', CSS.indexOf('.more > summary {')));
  assert.ok(summary.includes('color: color-mix(in oklab, var(--hue, var(--ink)) 50%, var(--ink))'));
  const summaryOf = (hue) => toHex(mixOklab(token(CSS, hue), ink, 0.5));
  assert.match(pageHtml('all'), /<section id="work" class="work wrap"/);
  for (const hue of HUES) {
    for (const light of HUES) reads(`${hue} summary`, summaryOf(hue), over(PAPER, [[token(CSS, light), AMBIENT]]), 4.5);
  }
  const howHue = pageHtml('all').match(/<section id="how"[\s\S]*?<details class="more" data-hue="(\w+)">/)[1];
  for (const bg of LIT) reads(`How I work's ${howHue} summary`, summaryOf(howHue), bg, 4.5);
});

test("CLAUDE.md's scripts paragraph names every script the pages run", () => {
  const notes = read('CLAUDE.md');
  const start = notes.indexOf('Every page works with JavaScript off.');
  assert.ok(start >= 0, 'the scripts paragraph');
  const paragraph = notes.slice(start, notes.indexOf('\n\n', start));
  const scripts = readdirSync(join(ROOT, 'js')).filter((file) => file.endsWith('.js') && !file.endsWith('-rules.js'));
  for (const file of scripts) assert.ok(paragraph.includes(`\`js/${file}\``), `js/${file}`);
});

test('each page tells the browser it is dark', () => {
  for (const { id } of PAGES) assert.match(pageHtml(id), /<meta name="color-scheme" content="dark">/, id);
  assert.match(CSS.slice(CSS.indexOf(':root {'), CSS.indexOf('}', CSS.indexOf(':root {'))), /color-scheme:\s*dark;/);
});

const cssBlock = (css, selector) => {
  const start = css.indexOf(`\n${selector} {`);
  assert.ok(start >= 0, `${selector} has a rule`);
  return css.slice(start, css.indexOf('}', start));
};
// Everything inside an at-rule that starts with `head`, braces balanced.
const atRule = (css, head) => {
  const start = css.indexOf(head);
  assert.ok(start >= 0, `${head} exists`);
  let depth = 0;
  for (let i = css.indexOf('{', start); i < css.length; i++) {
    if (css[i] === '{') depth++;
    if (css[i] === '}' && --depth === 0) return css.slice(start, i);
  }
  return assert.fail(`${head} never closes`);
};
// [start, end] of every at-rule that starts with `head`, braces balanced.
const blocksOf = (css, head) => {
  const blocks = [];
  for (let start = css.indexOf(head); start >= 0; start = css.indexOf(head, start + 1)) {
    let depth = 0;
    for (let i = css.indexOf('{', start); i < css.length; i++) {
      if (css[i] === '{') depth++;
      if (css[i] === '}' && --depth === 0) {
        blocks.push([start, i]);
        break;
      }
    }
  }
  return blocks;
};

test('the header lies over the hero with no bar, and the hero takes its height back', () => {
  const css = read('css/site.css');
  const header = cssBlock(css, '.site-header');
  assert.match(header, /margin-bottom:\s*-68px/);
  assert.match(header, /pointer-events:\s*none/);
  assert.match(header, /height:\s*68px/);
  assert.doesNotMatch(header, /background|border/);
  assert.match(cssBlock(css, '.hero'), /padding:[^;]*\+ 68px/);
  assert.match(atRule(css, '@media (min-width: 901px)'), /\.hero \{ min-height: 100svh; \}/);
});

test('past 16 px the header is a glass pill at most 860 px wide', () => {
  const css = read('css/site.css');
  const pill = cssBlock(css, '.site-header.is-pill .wrap');
  for (const part of ['min(var(--page), 860px)', '56px', 'margin-top: 6px', 'rgba(19, 19, 22, .55)', 'blur(18px) saturate(1.8)', 'rgba(255, 255, 255, .14)', '999px']) {
    assert.ok(pill.includes(part), `the pill has ${part}`);
  }
  assert.ok(pill.includes('-webkit-backdrop-filter'), 'prefixed blur too');
  assert.match(cssBlock(css, '.site-header.is-pill .site-nav a'), /color:\s*#fff;/, 'the links read in full white on the glass');
  assert.ok(atRule(css, '@supports not').includes('rgba(19, 19, 22, .94)'), 'a plainer glass without blur');
});

test('without JavaScript the header scrolls away with the hero', () => {
  assert.match(atRule(read('css/site.css'), '@media (scripting: none)'), /\.site-header \{ position: relative; \}/);
});

test('header.js only toggles is-pill from isPill', () => {
  const source = read('js/header.js');
  assert.match(source, /import \{ isPill \} from '\.\/page-rules\.js';/);
  assert.match(source, /addEventListener\('scroll'[\s\S]*passive: true/);
  assert.match(source, /requestAnimationFrame/);
  assert.match(source, /classList\.toggle\('is-pill'/);
  assert.match(read('js/site.js'), /^import '\.\/header\.js';$/m);
});

test('the header eases only for people who allow motion', () => {
  const block = atRule(read('css/site.css'), '@media (prefers-reduced-motion: reduce)');
  assert.match(block, /\.site-header \.wrap[^}]*transition:\s*none/);
});

test('the spreads alternate sides above 900 px', () => {
  const css = read('css/site.css');
  assert.match(cssBlock(css, '.spread'), /grid-template-columns:\s*7fr 5fr/);
  assert.match(cssBlock(css, '.spread'), /align-items:\s*center/);
  assert.match(cssBlock(css, '.spread'), /perspective:\s*1600px/);
  const wide = atRule(css, '@media (min-width: 901px)');
  assert.match(wide, /\.spread:nth-child\(even\) \{ grid-template-columns: 5fr 7fr; \}/);
  assert.match(wide, /\.spread:nth-child\(even\) > figure \{ order: 2; \}/);
});

test("each spread's picture sits on a stage lit in its project's colour", () => {
  const stage = cssBlock(read('css/site.css'), '.spread figure');
  for (const part of ['28px', 'clamp(18px, 3vw, 36px)', 'color-mix(in oklab, var(--hue) 42%, transparent)', 'color-mix(in oklab, var(--gold) 20%, transparent)',
    'var(--surface)', 'rgba(255, 255, 255, .1)', 'position: relative', 'isolation: isolate']) {
    assert.ok(stage.includes(part), `the stage has ${part}`);
  }
  assert.match(stage, /box-shadow:[^;]*var\(--hue\)/);
});

test("the scenes' backdrops use their own colours at 16% and 5%", () => {
  assert.match(cssBlock(read('css/site.css'), '.scene'), /linear-gradient\(139\.8deg, rgb\(var\(--from\) \/ \.16\), rgb\(var\(--to\) \/ \.05\)\)/);
});

test('the More than cards sit on small stages with 18 px corners', () => {
  const css = read('css/site.css');
  const stage = cssBlock(css, '.other figure');
  assert.match(stage, /border-radius:\s*18px/);
  assert.match(stage, /var\(--hue\)/);
  assert.doesNotMatch(stage, /transition/, 'its light changes a gradient, which no transition can ease');
  assert.match(css, /\.other:hover figure \{[^}]*var\(--hue\)/);
});

test('section headings keep room under their descenders', () => {
  const css = read('css/site.css');
  for (const selector of ['.section h2', '.more-than h2']) {
    const rule = cssBlock(css, selector);
    assert.ok(rule.includes('clamp(2.6rem, 5.6vw, 4.6rem)'), selector);
    assert.ok(rule.includes('padding-bottom: .14em'), selector);
    assert.ok(rule.includes('margin: 0 0 calc(36px - .14em)'), selector);
  }
  assert.match(cssBlock(read('css/site.css'), '.work'), /padding:\s*clamp\(48px, 6vw, 80px\) 0 40px/);
});

test('the experience line runs down the years and the newest dot is gold', () => {
  const css = read('css/site.css');
  assert.match(cssBlock(css, '.timeline'), /padding-left:\s*34px/);
  const line = cssBlock(css, '.timeline::before');
  assert.match(line, /width:\s*2px/);
  assert.match(line, /linear-gradient\(var\(--gold\), color-mix\(in oklab, var\(--ai\) 60%, transparent\) 45%, transparent\)/);
  const item = cssBlock(css, '.timeline li');
  assert.ok(item.includes('padding: 18px 22px') && item.includes('border-radius: 18px') && item.includes('border-bottom: 0'));
  assert.match(cssBlock(css, '.timeline li::before'), /width:\s*12px[^}]*background:\s*var\(--gold\)/s);
  assert.match(css, /\.timeline li:not\(:first-child\)::before \{ background: #75726b;/);
  assert.match(css, /\.timeline li:hover \{ background: rgba\(255, 255, 255, \.05\); \}/);
});

test('contact sits on the deep dark with the hero\'s two lights, its facts on glass, and the footer continues the dark', () => {
  const css = read('css/site.css');
  assert.match(css, /@property --lights \{ syntax: '<number>'; inherits: false; initial-value: 1; \}/);
  const contact = cssBlock(css, '.contact');
  assert.ok(contact.includes('var(--deep)'));
  assert.ok(contact.includes('rgba(242, 193, 78, calc(.18 * var(--lights, 1)))'));
  assert.ok(contact.includes('rgba(210, 63, 122, calc(.26 * var(--lights, 1)))'));
  assert.doesNotMatch(contact, /var\(--lights\)/, 'lit in full where @property is missing');
  const facts = cssBlock(css, '.hire-facts');
  assert.ok(facts.includes('border-radius: 28px') && facts.includes('rgba(255, 255, 255, .05)') && facts.includes('rgba(255, 255, 255, .1)'));
  assert.ok(facts.includes('backdrop-filter: blur('));
  assert.match(cssBlock(css, '.site-footer'), /background:\s*var\(--deep\)/);
  assert.match(cssBlock(css, '.section'), /position:\s*relative;[^}]*isolation:\s*isolate/s);
});

test('a custom property registered with @property is never given a value its syntax refuses', () => {
  // A registered property set to a value outside its syntax computes to its initial value, so whatever reads it breaks
  const fits = {
    '<number>': (value) => /^[+-]?(\d+\.?\d*|\.\d+)$/.test(value),
    '<color>': (value) => /^(#[0-9a-f]{3,8}|(rgba?|hsla?|oklab|oklch|color-mix|color)\(.*\)|[a-z]+)$/i.test(value),
  };
  const sheets = ['css/site.css', 'css/enhance.css'].map((file) => [file, read(file).replace(/\/\*[\s\S]*?\*\//g, '')]);
  const registered = new Map(sheets.flatMap(([, css]) => [...css.matchAll(/@property --([\w-]+) \{[^}]*syntax: '([^']+)'/g)].map(([, name, syntax]) => [name, syntax])));
  assert.ok(registered.size >= 2, 'the page light and the contact lights are registered');
  for (const [name, syntax] of registered) {
    assert.ok(fits[syntax], `--${name}: a check for ${syntax}`);
    for (const [file, css] of sheets) {
      for (const [, value] of css.matchAll(new RegExp(`(?:^|[{;\\s])--${name}\\s*:\\s*([^;}]+)`, 'g'))) {
        assert.ok(fits[syntax](value.trim()), `${file}: --${name} is registered as ${syntax} but set to "${value.trim()}"`);
      }
    }
  }
  assert.ok(!registered.has('glow'), "the hero cards' --glow, a shadow list, stays unregistered");
});

const howOf = (id) => pageHtml(id).match(/<section id="how"[\s\S]*?<\/section>/)[0];
const stepsOf = (id) => [...howOf(id).matchAll(/<li class="step" data-step="([a-z]+)">([\s\S]*?)<\/li>/g)];

test('How I work shows three steps, each with its picture, title and words, in the HTML', () => {
  assert.deepEqual(data.HOW.steps.map((step) => step.title), ['Design', 'Build', 'Measure']);
  for (const { id } of PAGES) {
    const how = howOf(id);
    assert.match(how, /<section id="how" class="section how"/, id);
    assert.equal(how.match(/<ol class="steps">/g).length, 1, id);
    const steps = stepsOf(id);
    assert.deepEqual(steps.map((step) => step[1]), ['design', 'build', 'measure'], id);
    steps.forEach(([, key, body], i) => {
      assert.match(body, new RegExp(`<div class="step-pic">\\s*<div class="vis vis-${key}`), `${id}: ${key} picture`);
      assert.equal(textOf(body.match(/<h3>([\s\S]*?)<\/h3>/)[1]), data.HOW.steps[i].title, `${id}: ${key} title`);
      assert.equal(textOf(body.match(/<\/div>\s*<h3>[\s\S]*?<\/h3>\s*<p>([\s\S]*?)<\/p>/)[1]), textOf(data.HOW.steps[i].text), `${id}: ${key} words`);
    });
  }
});

test("the pictures' HTML is their last frame", () => {
  const [phone, tablet, desk] = data.HOW.widths;
  assert.deepEqual(data.HOW.widths.map((width) => width.label), ['390 px phone', '900 px tablet', '1440 px desktop']);
  assert.deepEqual(data.HOW.terminal, ['$ node --test', `running ${data.TEST_COUNT} tests`, `pass ${data.TEST_COUNT}   fail 0`]);
  for (const { id } of PAGES) {
    const [design, build, measure] = stepsOf(id).map((step) => step[2]);
    assert.match(design, /<div class="vis vis-design" data-w="desk">/, id);
    assert.equal(textOf(design.match(/<span class="rframe-w">([\s\S]*?)<\/span>/)[1]), '1440 px desktop', id);
    const lines = [...build.matchAll(/<span class="tl (cmd|dim|ok)">([^<]*)<\/span>/g)].map((m) => [m[1], m[2]]);
    assert.deepEqual(lines, [['cmd', '$ node --test'], ['dim', `running ${data.TEST_COUNT} tests`], ['ok', `pass ${data.TEST_COUNT}   fail 0`]], id);
    const review = build.match(/<div class="review">\s*<strong>([^<]*)<\/strong>\s*<p>([^<]*)<\/p>\s*<p class="fixed">([^<]*)<\/p>/);
    assert.deepEqual(review.slice(1), [
      'Second review of my landing page',
      'The contrast check skipped the worst 1% of pixels: 3.14:1.',
      'Fixed: every pixel checked, 4.64:1 at worst.',
    ], id);
    const stats = [...measure.matchAll(/<div class="stat"><b><span class="num" data-value="([^"]*)" data-digits="(\d)">([^<]*)<\/span>([^<]*)<\/b><span>([^<]*)<\/span><\/div>/g)];
    assert.deepEqual(stats.map((m) => [m[1], m[2], m[3], m[4], m[5]]), [
      ['150', '0', '150', ' KB', 'the most any page of this site loads before you scroll'],
      ['4.64', '2', '4.64', ':1', 'the worst text contrast on my landing page, every pixel checked'],
      [String(data.TEST_COUNT), '0', String(data.TEST_COUNT), '', 'tests on this site, run before every change ships'],
    ], id);
  }
  assert.equal(phone.src, 'img/scenes/foofash-phone.webp');
  assert.equal(tablet.src, 'img/how/foofash-tablet.webp');
  assert.equal(desk.src, 'img/scenes/foofash-desk.webp');
});

test('the design pictures are lazy and decorative, one per width, with their labels', () => {
  for (const { id } of PAGES) {
    const frame = stepsOf(id)[0][2].match(/<div class="rframe">([\s\S]*?)<\/div>/)[1];
    const images = [...frame.matchAll(/<img [^>]*>/g)].map((m) => m[0]);
    assert.equal(images.length, 3, id);
    images.forEach((tag, i) => {
      const width = data.HOW.widths[i];
      assert.ok(attr(tag, 'class') === `w-${width.w}`, `${id}: ${width.w} class`);
      assert.ok(attr(tag, 'src').endsWith(width.src), `${id}: ${width.src}`);
      assert.equal(attr(tag, 'alt'), '', id);
      assert.equal(attr(tag, 'loading'), 'lazy', id);
      assert.equal(attr(tag, 'data-label'), width.label, id);
      assert.equal(attr(tag, 'width'), String(width.width), id);
      assert.equal(attr(tag, 'height'), String(width.height), id);
    });
  }
});

test('the How I work cards are three across above 900 px and one column below', () => {
  const css = read('css/site.css');
  const steps = cssBlock(css, '.steps');
  assert.match(steps, /display:\s*grid/);
  assert.match(steps, /grid-template-columns:\s*repeat\(3, minmax\(0, 1fr\)\)/);
  assert.match(css, /@media \(max-width: 900px\) \{ \.steps \{ grid-template-columns: minmax\(0, 1fr\); \}/);
  const card = cssBlock(css, '.step');
  assert.ok(card.includes('var(--surface)') && card.includes('border: 1px solid var(--line)') && card.includes('border-radius: 24px'));
  assert.match(cssBlock(css, '.tl'), /display:\s*block;\s*white-space:\s*pre/);
  assert.doesNotMatch(css, /\.how-body/);
  assert.match(cssBlock(css, '.rframe img'), /opacity:\s*0/);
  assert.match(cssBlock(css, '.rframe img'), /object-position:\s*left top;/, "the store's headline starts at its first letter");
});

test("a step's picture stage grows with its content instead of clipping it", () => {
  const stage = cssBlock(read('css/site.css'), '.step-pic');
  assert.match(stage, /min-height:\s*300px/);
  assert.doesNotMatch(stage, /(^|[\s;{])height:/);
  assert.doesNotMatch(stage, /overflow:\s*hidden/);
});

test('the header never pushes the page sideways on a 320 px phone', () => {
  const css = read('css/site.css');
  const rules = [...css.matchAll(/([^{}]*)\{([^{}]*)\}/g)].filter(([, head, body]) => /wordmark/.test(head) && /white-space:\s*nowrap/.test(body));
  assert.ok(rules.length > 0, 'the name stays on one line somewhere');
  for (const [full] of rules) {
    const before = css.slice(0, css.indexOf(full));
    const media = before.lastIndexOf('@media');
    const open = before.indexOf('{', media);
    const inside = media >= 0 && !before.slice(open).includes('\n}') ? before.slice(media, open) : '';
    const min = Number(inside.match(/min-width:\s*(\d+)px/)?.[1] ?? 0);
    assert.ok(min >= 375, `the wordmark's nowrap sits in a min-width of at least 375px, not "${inside || 'the base rules'}"`);
  }
});

test("above 900 px the three cards' pictures share one row height", () => {
  const css = read('css/site.css');
  const wide = atRule(css, '@media (min-width: 901px)');
  assert.match(wide, /\.step \{[^}]*display:\s*grid/);
  assert.match(wide, /\.step \{[^}]*grid-row:\s*span 3/);
  assert.match(wide, /\.step \{[^}]*grid-template-rows:\s*subgrid/);
  assert.match(wide, /\.step \{[^}]*row-gap:\s*0/);
});

test('the design picture goes phone, tablet, desktop', () => {
  for (const [ms, w] of [[0, 'phone'], [1499, 'phone'], [1500, 'tablet'], [3000, 'desk'], [99999, 'desk'], [-5, 'phone']]) {
    assert.equal(frameAt(DESIGN_FRAMES, ms).w, w, `${ms} ms`);
  }
});

test('the terminal shows a line every 0.5 s, then the review', () => {
  assert.equal(frameAt(BUILD_FRAMES, 499).lines, 1);
  assert.equal(frameAt(BUILD_FRAMES, 500).lines, 2);
  assert.equal(frameAt(BUILD_FRAMES, 1000).lines, 3);
  assert.ok(!frameAt(BUILD_FRAMES, 1699).review, 'no review before 1.7 s');
  assert.equal(frameAt(BUILD_FRAMES, 1700).review, true);
});

test('the numbers count up over 1.4 s and land exactly', () => {
  assert.equal(countAt(150, 0, 0), '0');
  assert.equal(countAt(150, 0, 1400), '150');
  assert.equal(countAt(4.64, 2, 1400), '4.64');
  assert.equal(countAt(150, 0, 5000), '150');
  for (const [value, digits] of [[150, 0], [4.64, 2]]) {
    const counts = [0, 350, 700, 1050, 1400].map((ms) => Number(countAt(value, digits, ms)));
    counts.slice(1).forEach((count, i) => assert.ok(count >= counts[i], `${value} never goes down: ${counts}`));
  }
});

test('every pass ends within 4.8 s', () => {
  assert.equal(PLAY_MS, 4800);
  for (const end of [passEnds(DESIGN_FRAMES, FRAME_EASE_MS), passEnds(BUILD_FRAMES, REVIEW_RISE_MS), COUNT_MS]) {
    assert.ok(end <= PLAY_MS, `a pass ends at ${end} ms`);
  }
});

test('pictures play only when autoPlays says so', () => {
  const source = read('js/how.js');
  assert.match(source, /import \{[^}]*\bautoPlays\b[^}]*\} from '\.\/live-rules\.js';/);
  assert.match(source, /autoPlays\(\{[^}]*\bbig: true\b[^}]*\}\)/);
  assert.match(source, /matchMedia\('\(prefers-reduced-motion: reduce\)'\)/);
  assert.match(source, /navigator\.connection\?\.saveData === true/);
});

test('the story turns on above 900 px and off again, with one stage hidden from screen readers', () => {
  const source = read('js/how.js');
  const wide = source.match(/(\w+) = matchMedia\('\(min-width: 901px\)'\)/)?.[1];
  assert.ok(wide, 'the story asks for 901 px and up');
  assert.match(source, new RegExp(`\\b${wide}\\.addEventListener\\('change'`));
  assert.match(source, /setAttribute\('aria-hidden', 'true'\)/);
  assert.match(source, /cloneNode\(true\)/);
  assert.match(source, /rootMargin: '-45% 0px -45% 0px'/);
  assert.match(source, /threshold: 0?\.45\b/, 'the cards play once nearly half on screen');
});

test('when How I work changes height, a link below it is still reached and a reader below it stays put', () => {
  const opened = { first: true, navType: 'navigate', targetFollowsHow: false, readerBelowHow: false };
  assert.equal(afterSwitch(opened), 'none');
  assert.equal(afterSwitch({ ...opened, targetFollowsHow: true }), 'target');
  assert.equal(afterSwitch({ ...opened, targetFollowsHow: true, readerBelowHow: true }), 'target');
  assert.equal(afterSwitch({ ...opened, targetFollowsHow: true, navType: 'prerender' }), 'target');
  assert.equal(afterSwitch({ ...opened, targetFollowsHow: true, navType: undefined }), 'target', 'no navigation timing');
  assert.equal(afterSwitch({ ...opened, readerBelowHow: true }), 'keep');
  for (const navType of ['reload', 'back_forward']) {
    assert.equal(afterSwitch({ ...opened, navType, targetFollowsHow: true }), 'none', `${navType}: the browser puts the reader back`);
    assert.equal(afterSwitch({ ...opened, navType, targetFollowsHow: true, readerBelowHow: true }), 'keep', navType);
  }
  const later = { ...opened, first: false, targetFollowsHow: true };
  assert.equal(afterSwitch(later), 'none', 'only the first switch goes to the link');
  assert.equal(afterSwitch({ ...later, readerBelowHow: true }), 'keep');
});

test('how.js notes the link and the reader before the switch and acts on the next frame', () => {
  const source = read('js/how.js');
  assert.match(source, /import \{[^}]*\bafterSwitch\b[^}]*\} from '\.\/night-rules\.js';/);
  assert.match(source, /performance\.getEntriesByType\('navigation'\)\[0\]\?\.type/);
  assert.match(source, /decodeURIComponent\(location\.hash\.slice\(1\)\)/);
  assert.match(source, /compareDocumentPosition\([^)]*\) & Node\.DOCUMENT_POSITION_FOLLOWING/);
  assert.match(source, /getBoundingClientRect\(\)\.bottom <= 0/);
  const choose = source.match(/const choose = \(\) => \{([\s\S]*?)\n  \};/)?.[1];
  assert.ok(choose, 'choose() in js/how.js');
  const switches = choose.search(/toStory\(\)/);
  for (const before of ['afterSwitch(', 'getBoundingClientRect().top']) {
    assert.ok(choose.indexOf(before) >= 0 && choose.indexOf(before) < switches, `${before} comes before the switch`);
  }
  const frame = choose.slice(choose.indexOf('requestAnimationFrame('));
  assert.ok(choose.indexOf('requestAnimationFrame(') > switches, 'it acts on the next frame');
  assert.match(frame, /\.scrollIntoView\(\)/);
  assert.match(frame, /scrollBy\(\{ top: [^}]*, behavior: 'instant' \}\)/);
});

test('the story dims by colour only, to the contrast tokens', () => {
  const css = read('css/enhance.css').replace(/\/\*[\s\S]*?\*\//g, '');
  const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selector, body]) => [selector.trim(), body]);
  assert.ok(rules.some(([selector, body]) => /\.step h3$/.test(selector) && body.includes('var(--dim-large)')), 'a dim title');
  assert.ok(rules.some(([selector, body]) => /\.step p$/.test(selector) && body.includes('var(--dim-small)')), 'dim words');
  for (const part of ['h3', 'p']) {
    assert.ok(rules.some(([selector, body]) => new RegExp(`\\.step\\.is-current ${part}$`).test(selector) && /color:\s*var\(--ink\)/.test(body)), `the current step's ${part} at full strength`);
  }
  for (const [selector, body] of rules) {
    if (/\.step(?![\w-])/.test(selector)) assert.doesNotMatch(body, /(^|[\s;])opacity\s*:/, `${selector} sets no opacity`);
  }
  const crossfade = 'transition: opacity .5s, scale .7s var(--ease)';
  assert.equal(css.split(crossfade).length - 1, 1, 'the stage crossfades its pictures');
  const allowed = blocksOf(css, '@media (prefers-reduced-motion: no-preference)');
  for (const { index } of css.matchAll(/transition\s*:/g)) {
    assert.ok(allowed.some(([start, end]) => index > start && index < end), `the transition at ${index} waits for motion to be allowed`);
  }
});

test('below.js loads how.js', () => {
  assert.match(read('js/below.js'), /await Promise\.all\(\[[^\]]*import\('\.\/how\.js'\)[^\]]*\]\);/);
});

const moreOf = (id) => pageHtml(id).match(/<section id="more"[\s\S]*?<\/section>/)[0];
const rowsOf = (id) => [...moreOf(id).matchAll(/<li class="work-row"[^>]*>[\s\S]*?<\/li>/g)].map(([row]) => row);
const KIND_HUES = {
  'One More Pack landing page': 'motion',
  'One More Pack': 'ai',
  'Kiln & Tide email': 'email',
  'One More Pack email': 'email',
  'iLivFit Hub': 'ai',
  Fish: 'ai',
  Petfit: 'ai',
  Foofash: 'shopify',
  'Ben Dev Store': 'shopify',
  Testemp: 'shopify',
  'Barlow Blinds': 'client',
  'Byrom Audiology': 'client',
  'LDP Transport': 'client',
  'Hortons Steam Fair': 'client',
  'Bezza Wear': 'client',
  'Flappy Plane': 'ai',
};

test('More work is one list: a row per project in order, each one link to its old target', () => {
  for (const { id } of PAGES) {
    const section = moreOf(id);
    assert.ok(!section.includes('<table'), `${id}: no table left`);
    assert.match(section, /<ul class="work-list">/, id);
    assert.match(section, /<p class="visually-hidden">Client sites, apps and games, newest first\.<\/p>/, id);
    const rows = rowsOf(id);
    assert.equal(rows.length, data.MORE_WORK.length, `${id}: rows`);
    rows.forEach((row, i) => {
      const want = data.MORE_WORK[i];
      const link = row.match(/<a class="row-name"[^>]*>([\s\S]*?)<\/a>/);
      assert.ok(link, `${id}: row ${i} has its link`);
      assert.equal(attr(link[0], 'href'), want.href, `${id}: ${want.name} href`);
      assert.equal(textOf(link[1]), want.name, `${id}: name ${i}`);
      assert.equal(textOf(row.match(/<span class="row-open">([\s\S]*?)<\/span>/)[1]), want.label, `${id}: ${want.name} open word`);
      assert.equal(textOf(row.match(/<span class="row-kind">([\s\S]*?)<\/span>/)[1]), want.kind, `${id}: ${want.name} kind`);
      assert.equal(textOf(row.match(/<span class="row-stack">([\s\S]*?)<\/span>/)[1]), want.builtWith, `${id}: ${want.name} stack`);
    });
    assert.ok(section.includes('<p class="older">'), `${id}: the older line stays`);
  }
});

test('each More work row has its kind\'s colour', () => {
  assert.deepEqual(data.MORE_WORK.map((row) => row.name), Object.keys(KIND_HUES));
  for (const { id } of PAGES) {
    rowsOf(id).forEach((row, i) => assert.equal(attr(row.match(/<li\b[^>]*>/)[0], 'data-hue'), KIND_HUES[data.MORE_WORK[i].name], `${id}: ${data.MORE_WORK[i].name}`));
  }
  assert.match(read('css/site.css'), /\[data-hue="client"\] \{ --hue: var\(--gold\); \}/);
});

test('row pictures are lazy, decorative and sized to their files', () => {
  for (const { id } of PAGES) {
    rowsOf(id).forEach((row, i) => {
      const { name, picture } = data.MORE_WORK[i];
      assert.match(row, /<span class="row-pic"><img\b/, `${id}: ${name} has a picture`);
      const tag = row.match(/<img\b[^>]*>/)[0];
      assert.equal(attr(tag, 'alt'), '', `${id}: ${name} alt`);
      assert.equal(attr(tag, 'loading'), 'lazy', `${id}: ${name} lazy`);
      assert.equal(attr(tag, 'src').replaceAll('../', ''), picture.small, `${id}: ${name} src is the small copy`);
      assert.equal(attr(tag, 'srcset').replaceAll('../', ''), `${picture.small} ${picture.smallWidth}w, ${picture.src} ${picture.width}w`, `${id}: ${name} srcset`);
      assert.equal(attr(tag, 'sizes'), '(max-width: 900px) 60px, 340px', `${id}: ${name} sizes`);
      assert.equal(attr(tag, 'width'), String(picture.width), `${id}: ${name} width`);
      assert.equal(attr(tag, 'height'), String(picture.height), `${id}: ${name} height`);
    });
  }
  for (const { name, picture } of data.MORE_WORK) {
    assert.deepEqual(webpSize(readFileSync(join(ROOT, picture.src))), { width: picture.width, height: picture.height }, `${name}: ${picture.src}`);
    assert.equal(webpSize(readFileSync(join(ROOT, picture.small))).width, picture.smallWidth, `${name}: ${picture.small}`);
  }
});

test('a row without a picture shows its name on a tile hidden from screen readers', () => {
  const files = buildSite({ ...data, MORE_WORK: [{ ...data.MORE_WORK[0], picture: undefined }] });
  const page = files.get('index.html');
  const row = page.match(/<li class="work-row"[\s\S]*?<\/li>/)[0];
  assert.match(row, /<span class="row-pic row-tile" aria-hidden="true">/);
  assert.ok(!row.includes('<img'), 'no image');
  assert.ok(row.match(/row-tile[^>]*>([\s\S]*?)<\/span>/)[1].includes(data.MORE_WORK[0].name));
});

// The pointed-at name: --hue mixed with --ink at the share the hover rule names; the open pill: --hue at 75% over white.
const hueHex = (css, hue) => (hue === 'client' ? token(css, 'gold') : token(css, hue));
test('the pointed-at row and the dimmed rows keep their contrast', () => {
  const css = read('css/site.css');
  const ink = token(css, 'ink');
  const onLight = token(css, 'on-light');
  const name = css.match(/\.work-row:is\(:hover, :focus-within\) \.row-name \{[^}]*color: color-mix\(in oklab, var\(--hue\) (\d+)%, var\(--ink\)\)/);
  assert.ok(name, 'the pointed-at name mixes --hue toward --ink');
  assert.match(css, /\.work-row:is\(:hover, :focus-within\) \.row-open \{[^}]*background: color-mix\(in oklab, var\(--hue\) 75%, #fff\)[^}]*color: var\(--on-light\)/);
  // The pointed-at name sits on the page's lights and its row's own light, which is strongest under the name
  const rowLight = strength(css, /\n\.work-row::before \{[^}]*var\(--hue\) (\d+%)/);
  for (const hue of ['motion', 'shopify', 'email', 'ai', 'client']) {
    const color = mixOklab(hueHex(css, hue), ink, Number(name[1]) / 100);
    const lit = [...LIT, ...PAGE_LIGHTS.map((lights) => over(PAPER, [...lights, [hueHex(css, hue), rowLight]]))];
    for (const bg of lit) assert.ok(contrast(color, hexToRgb(bg)) >= 3, `${hue} name ${toHex(color)} on ${bg}`);
    const pill = mixOklab(hueHex(css, hue), '#ffffff', 0.75);
    assert.ok(contrast(hexToRgb(onLight), pill) >= 4.5, `${hue} open pill`);
  }
  const dim = css.match(/\.work-list:has\(\.work-row:hover\) \.work-row:not\(:hover\):not\(:focus-within\) \.row-name \{[^}]*color: var\(--dim-large\)/);
  assert.ok(dim, 'dimmed names use --dim-large');
  assert.match(css, /\.work-list:has\(\.work-row:hover\) \.work-row:not\(:hover\):not\(:focus-within\) :is\(\.row-kind[^{]*\{[^}]*color: var\(--dim-small\)/);
});

test('a focused row lights like a pointed-at one, and nothing slides for reduced motion', () => {
  const css = read('css/site.css').replace(/\/\*[\s\S]*?\*\//g, '');
  const [start, end] = blocksOf(css, '@media (hover: hover) and (pointer: fine)').find(([from, to]) => css.slice(from, to).includes('.work-row'));
  let lit = 0;
  for (const [, selector] of css.slice(css.indexOf('{', start) + 1, end).matchAll(/([^{}]+)\{[^{}]*\}/g)) {
    if (!/\.work-row/.test(selector) || !/:hover/.test(selector) || /:has\(/.test(selector)) continue;
    lit++;
    assert.ok(selector.includes(':focus-within'), selector.trim());
  }
  assert.ok(lit >= 3, 'the name, the light and the pill light up');
  const calm = blocksOf(css, '@media (prefers-reduced-motion: no-preference)');
  for (const { index } of css.matchAll(/\.(row-name|row-open|row-kind|row-stack|work-row)[^{}]*\{[^{}]*transition\s*:/g)) {
    assert.ok(calm.some(([from, to]) => index > from && index < to), `the row transition at ${index} waits for motion to be allowed`);
  }
});

test('with reduced motion every colour change is instant', () => {
  const colour = (property) => /^(color|background|box-shadow|all)$|-color$/.test(property);
  for (const file of ['css/site.css', 'css/enhance.css']) {
    const css = read(file).replace(/\/\*[\s\S]*?\*\//g, '');
    const calm = blocksOf(css, '@media (prefers-reduced-motion: no-preference)');
    const reduce = blocksOf(css, '@media (prefers-reduced-motion: reduce)');
    const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ index: m.index, selectors: m[1].trim().split(/\s*,\s*/), body: m[2] }));
    const inside = (blocks, index) => blocks.some(([from, to]) => index > from && index < to);
    // A transition outside the no-preference blocks is fine only where the reduce block switches it off
    const off = new Set(rules.filter((rule) => inside(reduce, rule.index) && /transition:\s*none/.test(rule.body)).flatMap((rule) => rule.selectors));
    for (const { index, selectors, body } of rules) {
      const value = body.match(/(?:^|[\s;])transition\s*:\s*([^;]+)/)?.[1];
      if (!value || value.trim() === 'none' || inside(calm, index)) continue;
      const properties = value.split(/,(?![^(]*\))/).map((part) => part.trim().split(/\s+/)[0]);
      if (!properties.some(colour)) continue;
      assert.ok(selectors.every((selector) => off.has(selector)), `${file}: ${selectors.join(', ')} eases a colour (${properties.join(', ')}) outside the no-preference blocks`);
    }
  }
});

test('a focused row is never dimmed while the mouse points at another', () => {
  const css = read('css/site.css').replace(/\/\*[\s\S]*?\*\//g, '');
  const dims = [...css.matchAll(/([^{}]*\.work-list:has\(\.work-row:hover\)[^{}]*)\{/g)].map(([, selector]) => selector.trim());
  assert.ok(dims.length >= 2, 'the names and the small words dim');
  for (const selector of dims) assert.ok(selector.includes('.work-row:not(:hover):not(:focus-within)'), selector);
});

test('the follow picture closes 16% of the distance a frame', () => {
  assert.equal(FOLLOW, 0.16);
  assert.deepEqual(PEEK_OFFSET, { x: 28, y: -110 });
  assert.equal(followStep(0, 100), 16);
  assert.equal(followStep(100, 100), 100);
  assert.equal(followStep(50, 0), 42);
});

test('the follow picture tilts with its speed, at most 8 degrees', () => {
  assert.equal(peekTilt(0), 0);
  assert.equal(peekTilt(50), 3);
  assert.equal(peekTilt(1000), 8);
  assert.equal(peekTilt(-1000), -8);
});

test('the follow picture is decorative and only for a mouse or pen', () => {
  const source = read('js/list.js');
  assert.match(source, /aria-hidden/);
  assert.match(source, /'mouse'/);
  assert.match(source, /'pen'/);
  assert.ok(source.includes('(hover: hover) and (pointer: fine)'));
  assert.ok(source.includes('prefers-reduced-motion'));
  const css = read('css/enhance.css');
  assert.match(css, /@media \(hover: none\) \{\s*\.peek \{ display: none; \}/);
});

test('below.js loads list.js', () => {
  assert.match(read('js/below.js'), /await Promise\.all\(\[[^\]]*import\('\.\/list\.js'\)[^\]]*\]\);/);
});

test('a stage leans toward the pointer, at most 2.5 degrees up and down and 3.5 sideways', () => {
  const box = { left: 0, top: 0, width: 200, height: 100 };
  const middle = leanFor(100, 50, box);
  assert.equal(Math.abs(middle.rx), 0);
  assert.equal(Math.abs(middle.ry), 0);
  const corner = leanFor(0, 0, box);
  assert.equal(corner.rx, 2.5);
  assert.equal(corner.ry, -3.5);
  const far = leanFor(-500, 999, box);
  assert.equal(far.rx, -2.5);
  assert.equal(far.ry, -3.5);
  assert.equal(far.mx, 0);
  assert.equal(far.my, 100);
  for (const value of Object.values(far)) assert.equal(typeof value, 'number');
});

test('the lean and the stage light are for a mouse or pen and never with reduced motion; the lean reads before it writes', () => {
  const source = read('js/stage.js');
  assert.match(source, /'mouse'/);
  assert.match(source, /'pen'/);
  assert.ok(source.includes('(hover: hover) and (pointer: fine)'));
  assert.ok(source.includes('prefers-reduced-motion'));
  const body = /const frame = \(\) => \{([\s\S]*?)\n  \};/.exec(source)?.[1];
  assert.ok(body, 'frame() in js/stage.js');
  const reads = [...body.matchAll(/getBoundingClientRect\(\)/g)].map((match) => match.index);
  const writes = [...body.matchAll(/\.setProperty\(|\.classList\.(add|remove|toggle)\(/g)].map((match) => match.index);
  assert.ok(reads.length > 0 && writes.length > 0, 'it reads and writes');
  assert.ok(Math.max(...reads) < Math.min(...writes), 'every read comes before the first write');
  assert.match(body, /reducedMotion\.matches/, 'the lean is skipped with reduced motion');
  assert.match(source, /reducedMotion\.addEventListener\('change'/, 'a lean settles when reduced motion turns on');
});

test("a stage holding a picture live.js already tilts gets the light but never --rx or --ry", () => {
  const source = read('js/stage.js');
  assert.ok(source.includes(`.flat[data-live="tilt"]`), 'it looks for the tilting picture');
  assert.match(source, /dataset\.lean === 'on'/, 'both lean writes wait for the lean flag');
  // Every --rx or --ry write sits in a block that opens on the lean flag: an if on dataset.lean, or a loop over [data-lean="on"]
  const lines = source.split('\n');
  // The line that opens the innermost block around line i
  const opener = (i) => {
    let depth = 0;
    for (let j = i - 1; j >= 0; j--) {
      for (const char of [...lines[j]].reverse()) {
        if (char === '}') depth++;
        if (char === '{' && depth-- === 0) return lines[j];
      }
    }
    return '';
  };
  let writes = 0;
  lines.forEach((line, i) => {
    if (!/setProperty\('--r[xy]'/.test(line)) return;
    writes++;
    assert.match(opener(i), /^\s*(if|for) \(.*(dataset\.lean === 'on'|\[data-lean="on"\])/, `line ${i + 1} writes the lean outside the lean flag's block`);
  });
  assert.ok(writes >= 4, 'the lean is written and settled');
  assert.match(source, /element\.dataset\.lean = leans && !element\.querySelector\('\.flat\[data-live="tilt"\]'\) \? 'on' : 'off';/);
});

test("the page's light follows the spread in the middle of the screen, gold elsewhere, easing over 1.2 s only for people who allow motion", () => {
  const source = read('js/ambient.js');
  assert.match(source, /setAttribute\('aria-hidden', 'true'\)/);
  assert.ok(source.includes("-45% 0px -45% 0px"));
  assert.match(source, /setProperty\('--amb'/);
  assert.match(source, /removeProperty\('--amb'\)/);
  const css = read('css/enhance.css');
  assert.match(css, /@property --amb \{[^}]*initial-value: #f2c14e;/);
  assert.match(css, /var\(--amb\) 16%/);
  assert.match(css, /var\(--amb\) 9%/);
  const outside = css.replace(/@media \(prefers-reduced-motion: no-preference\) \{[\s\S]*?\n\}/g, '');
  assert.doesNotMatch(outside, /--amb 1\.2s/);
  assert.match(css, /@media \(prefers-reduced-motion: no-preference\) \{\s*:root \{ transition: --amb 1\.2s var\(--ease\); \}/);
});

test("the pointer's gold light is 13% and 620 px; a stage's light is its colour at 30% and 460 px", () => {
  const css = read('css/enhance.css');
  assert.match(css, /\.section::before \{[^}]*radial-gradient\(620px circle at var\(--mx\) var\(--my\), color-mix\(in oklab, var\(--gold\) 13%, transparent\), transparent 70%\)/);
  assert.match(css, /\.spread figure::before \{[^}]*radial-gradient\(460px circle at var\(--mx\) var\(--my\), color-mix\(in oklab, var\(--hue\) 30%, transparent\), transparent 70%\)/);
  assert.match(css, /\.spread figure \{ transform: rotateX\(var\(--rx, 0deg\)\) rotateY\(var\(--ry, 0deg\)\); \}/);
});

test('below.js loads stage.js and ambient.js', () => {
  const below = read('js/below.js');
  assert.match(below, /import\('\.\/stage\.js'\)/);
  assert.match(below, /import\('\.\/ambient\.js'\)/);
});

// Task 11: the scroll motion. Every scroll-driven animation lives in one block at the end of css/site.css.
const SCROLL_KEYFRAMES = ['settle', 'drift', 'rise', 'wipe', 'fan', 'draw', 'light-up', 'hero-leave', 'fill', 'lights-up'];
const motionHead = '@media (prefers-reduced-motion: no-preference) {\n  @supports (animation-timeline: view())';
const scrollBlock = () => atRule(read('css/site.css'), motionHead);
const outsideScrollBlock = () => {
  const css = read('css/site.css');
  const start = css.indexOf(motionHead);
  return css.slice(0, start) + css.slice(start + scrollBlock().length);
};

test('every scroll-driven animation is inside the motion block', () => {
  const block = scrollBlock();
  for (const file of ['css/site.css', 'css/enhance.css']) {
    const css = read(file);
    const total = [...css.matchAll(/animation-timeline:/g)].length;
    const inside = file === 'css/site.css' ? [...block.matchAll(/animation-timeline:/g)].length : 0;
    assert.equal(inside, total, `${file}: every animation-timeline sits in the block`);
  }
  assert.ok([...block.matchAll(/animation-timeline:/g)].length >= 10);
});

test('outside the motion block nothing hides content', () => {
  const rest = outsideScrollBlock();
  for (const name of SCROLL_KEYFRAMES) {
    const used = [...rest.matchAll(new RegExp(`animation:[^;{}]*(?<![\\w-])${name}(?![\\w-])`, 'g'))];
    assert.equal(used.length, 0, `${name} is used only inside the block`);
  }
  const hiders = /(^|\n)([^{}\n]*(\.spread|\.other|\.work-row|\.timeline li|\.step|\.section h2|\.more-than h2|\.contact \.wrap|\.older|\.hero-grid)[^{}\n]*)\{([^}]*)\}/g;
  for (const [, , selector, , body] of rest.matchAll(hiders)) {
    if (selector.includes('::')) continue; // a light or a dot drawn by the element, not the element
    assert.doesNotMatch(body, /opacity:\s*0\s*[;}]|clip-path/, `${selector.trim()} stays visible`);
  }
});

test("the scroll motion's numbers are the design's", () => {
  const css = read('css/site.css');
  const has = (text) => assert.ok(css.includes(text), text);
  has('@keyframes settle { from { opacity: 0; translate: 0 70px; scale: .93; rotate: x 16deg; } }');
  has('@keyframes drift { from { translate: 0 26px; } to { translate: 0 -26px; } }');
  has('@keyframes rise { from { opacity: 0; translate: 0 36px; } }');
  has('@keyframes wipe { from { clip-path: inset(0 0 100% 0); translate: 0 .5em; } to { clip-path: inset(0); } }');
  has('@keyframes fan { from { opacity: 0; translate: 0 90px; rotate: var(--fan); scale: .94; } }');
  has('@keyframes hero-leave { to { opacity: .1; translate: 0 90px; scale: .95; filter: blur(4px); } }');
  has('@keyframes draw { from { scale: 1 0; } to { scale: 1 1; } }');
  has('@keyframes lights-up { from { --lights: 0; } to { --lights: 1; } }');
  const block = scrollBlock();
  assert.match(block, /\.hero-grid, \.hero-facts \{[^}]*hero-leave[^}]*exit 0% exit 90%/);
  assert.match(block, /\.spread > figure \{[^}]*settle[^}]*entry 0% cover 38%/);
  assert.match(block, /\.spread :is\(\.scene, \.flat\) \{[^}]*drift[^}]*cover;/);
  assert.match(block, /\.section h2, \.more-than h2 \{[^}]*wipe[^}]*cover 32%/);
  assert.match(block, /--fan: -5deg/);
  assert.match(block, /--fan: 0deg/);
  assert.match(block, /--fan: 5deg/);
  assert.match(block, /\.contact \{[^}]*lights-up/);
  assert.match(block, /\.timeline::before \{[^}]*draw/);
  assert.match(block, /\.timeline li::before \{[^}]*light-up/);
  assert.doesNotMatch(block, /\.hero \{[^}]*animation/, 'the hero itself never animates');
});

test('a piece that rises shows in full once it holds keyboard focus', () => {
  const block = scrollBlock();
  const rule = block.match(/:is\(([^)]*(?:\([^)]*\))?[^)]*)\):focus-within \{ animation: none; \}/);
  assert.ok(rule, 'a :focus-within rule in the motion block stops the animation');
  const pieces = rule[1].split(',').map((piece) => piece.trim());
  for (const piece of ['.work-row', '.older', '#how .more', '.contact .wrap > *']) assert.ok(pieces.includes(piece), piece);
});

test("the header's reading line fills with the page's scroll, only in the pill", () => {
  const css = read('css/site.css');
  const line = cssBlock(css, '.site-header .wrap::after');
  assert.match(line, /height: 2px/);
  assert.match(line, /background: var\(--gold\)/);
  assert.match(line, /scale: 0 1/);
  assert.match(line, /opacity: 0/);
  assert.match(cssBlock(css, '.site-header.is-pill .wrap::after'), /opacity: 1/);
  assert.match(scrollBlock(), /\.site-header \.wrap::after \{[^}]*fill linear both; animation-timeline: scroll\(root\)/);
});

test('Read more grows over 0.45 s only where the browser can animate to auto and the reader allows motion', () => {
  const block = atRule(read('css/site.css'), '@media (prefers-reduced-motion: no-preference) {\n  @supports (interpolate-size: allow-keywords) and selector(::details-content)');
  assert.match(block, /:root \{ interpolate-size: allow-keywords; \}/);
  assert.match(block, /\.more::details-content \{[^}]*block-size: 0; overflow: clip; transition: block-size \.45s var\(--ease\), content-visibility \.45s allow-discrete;/);
  assert.match(block, /\.more\[open\]::details-content \{ block-size: auto; \}/);
});

test("the hero's content leaves with the hero, on one timeline", () => {
  const block = scrollBlock();
  assert.match(block, /\.hero \{[^}]*view-timeline: --hero block;/);
  assert.match(block, /\.hero-grid, \.hero-facts \{[^}]*hero-leave linear both; animation-timeline: --hero; animation-range: exit 0% exit 90%;/);
  assert.doesNotMatch(block, /\.hero-grid[^{]*\{[^}]*animation-timeline: view\(\)/, 'never the content own exit');
  assert.doesNotMatch(block, /\.hero-facts[^{]*\{[^}]*animation-timeline: view\(\)/, 'never the fact row own exit');
});
