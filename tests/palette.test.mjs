// The 60-30-10 rule: graphite for most of the page, warm off-white for its text and lines, gold as the one accent.
// A project's colour shows only behind that project's own picture. Run from the repo's root: node --test "tests/*.test.mjs"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, read } from './helpers.mjs';

const SHEETS = ['css/site.css', 'css/enhance.css'];
const strip = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');
// Innermost rules only: a rule inside @media or @supports still comes out as its own selector and body
const rules = (css) => [...strip(css).matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selector, body]) => [selector.trim(), body]);
const declarations = (body) => [...body.matchAll(/([\w-]+)\s*:\s*([^;]+)/g)].map(([, property, value]) => [property, value.trim()]);
// Where a project's colour may show: its picture's stage, its shelf tile's glow, More work's follow picture and row picture
const PICTURE = /figure|\.tile-glow|\.peek|\.row-pic/;
const isPicture = (selector) => selector.split(',').every((part) => PICTURE.test(part));
const KIND = /var\(--(hue|motion|shopify|email|ai|automation)\b/;
const COLOUR_PROPERTIES = /^(color|background|background-color|background-image|border|border-[\w-]*color|border-(top|right|bottom|left)|outline|outline-color|box-shadow|text-shadow|fill|stroke|text-decoration-color)$/;
const literals = (value) => [...value.matchAll(/#([0-9a-f]{6}|[0-9a-f]{3})\b|rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/gi)].map((m) => {
  if (m[2] !== undefined) return [m[2], m[3], m[4]].map(Number);
  const hex = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1];
  return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
});
// A neutral grey (warm or cool by a hair), or the gold and its lighter hover
const GOLDS = new Set(['242,193,78', '247,207,109']);
const neutralOrGold = (rgb) => Math.max(...rgb) - Math.min(...rgb) <= 24 || GOLDS.has(rgb.join(','));

test("a project's colour shows only behind its own picture", () => {
  for (const file of SHEETS) {
    for (const [selector, body] of rules(read(file))) {
      if (selector === ':root' || selector.startsWith('[data-hue=')) continue;
      if (KIND.test(body)) assert.ok(isPicture(selector), `${file}: ${selector} uses a project's colour`);
    }
  }
});

test('outside the pictures every colour is a neutral or the gold', () => {
  for (const file of SHEETS) {
    for (const [selector, body] of rules(read(file))) {
      if (selector === ':root' || isPicture(selector) || selector.startsWith('.scene')) continue;
      for (const [property, value] of declarations(body)) {
        if (!COLOUR_PROPERTIES.test(property)) continue;
        for (const rgb of literals(value)) assert.ok(neutralOrGold(rgb), `${file}: ${selector} ${property} uses rgb(${rgb.join(', ')})`);
      }
    }
  }
});

test('no coloured dots: the hero, the picker, the card labels and the kinds are words alone', () => {
  const css = SHEETS.map((file) => strip(read(file))).join('\n');
  for (const selector of ['.hero .available::before', '.lens-label::before', '.hero-tag::before', '.kind::before', '.row-kind::before']) {
    assert.ok(!css.includes(`${selector} {`), `${selector} is gone`);
  }
  assert.doesNotMatch(css, /#3ddc84/i, 'no green');
});

test('the availability line is plain text, not a badge', () => {
  const body = rules(read('css/site.css')).find(([selector]) => selector === '.hero .available')?.[1];
  assert.ok(body, 'a .hero .available rule');
  assert.doesNotMatch(body, /border|background|border-radius/, 'no pill');
  assert.match(body, /color: var\(--ink-2\)/);
});

test('the gold marks what to do and where you are: the buttons, the current tab, the reading line', () => {
  const css = strip(read('css/site.css'));
  assert.match(css, /\.button--primary \{[^}]*background: var\(--gold\)/);
  assert.match(css, /\.lens-pill \{[^}]*background: var\(--gold\)/);
  assert.match(css, /\.site-header \.wrap::after \{[^}]*background: var\(--gold\)/);
});

test("the page's light is gone: nothing tints the whole page in a project's colour", () => {
  assert.ok(!existsSync(join(ROOT, 'js/ambient.js')), 'no js/ambient.js');
  for (const file of SHEETS) assert.doesNotMatch(read(file), /--amb\b|\.ambient\b/, file);
  assert.doesNotMatch(read('js/below.js'), /ambient/);
});
