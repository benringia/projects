// The Night redesign: what each of its tasks adds to the page scripts and styles. Run from the repo's root: node --test "tests/*.test.mjs"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { PAGES, ROOT, pageHtml, read } from './helpers.mjs';
import * as data from '../site/data.mjs';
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

test("the page's test count is the suite's (run node build.mjs after adding or removing a test)", () => {
  const out = execFileSync(process.execPath, ['tools/count-tests.mjs'], { cwd: ROOT, encoding: 'utf8' }).trim();
  assert.match(out, /^\d+$/);
  assert.equal(Number(out), data.TEST_COUNT);
  assert.ok(data.TEST_COUNT > 150);
});
