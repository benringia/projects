// The Night redesign: what each of its tasks adds to the page scripts and styles. Run from the repo's root: node --test "tests/*.test.mjs"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PAGES, pageHtml, read } from './helpers.mjs';
import { belowNow, isPill } from '../js/page-rules.js';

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
