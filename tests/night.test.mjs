// The Night redesign: what each of its tasks adds to the page scripts and styles. Run from the repo's root: node --test "tests/*.test.mjs"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { PAGES, ROOT, contrast, hexToRgb, mixOklab, pageHtml, read } from './helpers.mjs';
import * as data from '../site/data.mjs';
import { belowNow, isPill } from '../js/page-rules.js';

const HUES = ['gold', 'motion', 'shopify', 'email', 'ai'];
const toHex = (rgb) => `#${rgb.map((c) => Math.round(Math.min(1, Math.max(0, c)) * 255).toString(16).padStart(2, '0')).join('')}`;
const token = (css, name) => css.match(new RegExp(`--${name}:\\s*(#[0-9a-f]{6})`, 'i'))?.[1];
// The backgrounds text can sit on: the page, the raised surface, and a project's light (16% of its hue over the page) with the
// gold stage light (13%) over that. mixOklab's share is the first colour's.
const CSS = read('css/site.css');
export const LIT = ['#131316', '#1d1d22', ...HUES.map((hue) => toHex(mixOklab('#f2c14e', toHex(mixOklab(token(CSS, hue), '#131316', 0.16)), 0.13)))];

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

test('every text colour reads on the page, the surface and under the lights', () => {
  const [ink, ink2, dimSmall, dimLarge] = ['ink', 'ink-2', 'dim-small', 'dim-large'].map((name) => token(CSS, name));
  for (const value of [ink, ink2, dimSmall, dimLarge]) assert.ok(value, 'a token is missing from :root');
  const summary = CSS.slice(CSS.indexOf('.more > summary {'), CSS.indexOf('}', CSS.indexOf('.more > summary {')));
  assert.ok(summary.includes('color: color-mix(in oklab, var(--hue, var(--ink)) 50%, var(--ink))'));
  const summaries = ['motion', 'shopify', 'email', 'ai'].map((hue) => toHex(mixOklab(token(CSS, hue), ink, 0.5)));
  for (const bg of LIT) {
    for (const [name, color] of [['ink', ink], ['ink-2', ink2], ['dim-small', dimSmall], ...summaries.map((c, i) => [`more summary ${i}`, c])]) {
      assert.ok(contrast(hexToRgb(color), hexToRgb(bg)) >= 4.5, `${name} ${color} on ${bg}`);
    }
    assert.ok(contrast(hexToRgb(dimLarge), hexToRgb(bg)) >= 3, `dim-large ${dimLarge} on ${bg}`);
  }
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
  assert.match(css, /@property --glow \{ syntax: '<number>'; inherits: false; initial-value: 1; \}/);
  const contact = cssBlock(css, '.contact');
  assert.ok(contact.includes('var(--deep)'));
  assert.ok(contact.includes('rgba(242, 193, 78, calc(.18 * var(--glow)))'));
  assert.ok(contact.includes('rgba(210, 63, 122, calc(.26 * var(--glow)))'));
  const facts = cssBlock(css, '.hire-facts');
  assert.ok(facts.includes('border-radius: 28px') && facts.includes('rgba(255, 255, 255, .05)') && facts.includes('rgba(255, 255, 255, .1)'));
  assert.ok(facts.includes('backdrop-filter: blur('));
  assert.match(cssBlock(css, '.site-footer'), /background:\s*var\(--deep\)/);
  assert.match(cssBlock(css, '.section'), /position:\s*relative;[^}]*isolation:\s*isolate/s);
});
