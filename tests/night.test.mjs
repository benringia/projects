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
