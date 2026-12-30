// The Inbox Triage write-up page. Run from the repo's root: node --test "tests/*.test.mjs"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import * as data from '../site/data.mjs';
import { buildSite } from '../site/render.mjs';
import { safeUrl } from '../site/html.mjs';
import { ROOT, attr, firstScreenBytes, localRefs, pageHtml, pageUrls, read, textOf } from './helpers.mjs';

const PATH = 'automation/inbox-triage/index.html';
const URL = 'https://benringia.github.io/projects/automation/inbox-triage/';
const page = () => read(PATH);

test('the write-up is what build.mjs makes, and the sitemap lists it', () => {
  assert.ok(buildSite(data).get(PATH) === page(), `${PATH} is out of date: run node build.mjs`);
  assert.ok(read('sitemap.xml').includes(`<loc>${URL}</loc>`));
});

test('the write-up has one h1, its own canonical address and the CSP, with no inline code', () => {
  assert.equal(page().match(/<h1\b/g)?.length, 1);
  assert.equal(attr(page().match(/<link\b[^>]*rel="canonical"[^>]*>/)[0], 'href'), URL);
  assert.ok(page().includes('http-equiv="Content-Security-Policy"'));
  assert.ok(!/<style\b|\sstyle="|\son[a-z]+=/i.test(page()), 'no inline style or handler');
  for (const [tag] of page().matchAll(/<script\b[^>]*>/g)) assert.ok(/\ssrc="/.test(tag), 'script without src');
});

test('the write-up links resolve and are safe', () => {
  for (const ref of localRefs(PATH, page())) assert.ok(existsSync(join(ROOT, ref)), `${ref} exists`);
  for (const value of pageUrls(page())) assert.doesNotThrow(() => safeUrl(value), 'unsafe link');
});

test('the score table has a caption, column and row headers, and the measured totals', () => {
  const table = page().match(/<table\b[^>]*>([\s\S]*?)<\/table>/)[1];
  assert.match(table, /<caption>/);
  assert.equal(table.match(/<th scope="col"/g).length, 3);
  const rows = [...table.matchAll(/<tr><th scope="row">([\s\S]*?)<\/th><td>([^<]*)<\/td><td>([^<]*)<\/td><\/tr>/g)];
  assert.deepEqual(rows[0].slice(1).map(textOf), ['Emails fully right', '41 of 52', '28 of 52']);
});

test('the write-up does not read as AI-made', () => {
  const banned = /\b(seamless|elevat|crafted|passionate|delv|cutting-edge|innovat|robust|leverag|pixel-perfect|world-class|unlock|empower|journey|bespoke|meticulous|stunning)/i;
  assert.ok(!banned.test(page()), `banned word ${page().match(banned)?.[0]}`);
  assert.ok(!page().includes('\u2014') && !page().includes('\u2192'), 'no em dash or arrow');
});

test('the Inbox Triage card links the write-up on the start and automation pages', () => {
  for (const [id, href] of [['all', 'automation/inbox-triage/'], ['automation', '../automation/inbox-triage/']]) {
    const card = pageHtml(id).match(/<article class="spread" id="project-triage"[\s\S]*?<\/article>/)[0];
    assert.ok(card.includes(`href="${href}"`), `${id}: write-up link`);
  }
});

test("the write-up's first screen is at most 150 KB", () => {
  assert.ok(firstScreenBytes(PATH) <= 150 * 1024);
});

test('the write-up says Gmail is one of the ways in', () => {
  const steps = textOf(page().match(/<h2>How it works<\/h2>\s*<ol>([\s\S]*?)<\/ol>/)[1]);
  assert.match(steps, /Gmail/);
});

test('the write-up says an approved reply is sent, and only an approved one', () => {
  const steps = textOf(page().match(/<h2>How it works<\/h2>\s*<ol>([\s\S]*?)<\/ol>/)[1]);
  assert.match(steps, /sends it from Gmail/);
  assert.match(steps, /Nothing goes out without that approval/);
  assert.ok(!textOf(page()).includes('sends no email'), 'the old claim is gone');
});

test('the write-up says replies use the price list, and what to check in them', () => {
  const text = textOf(page());
  assert.match(text, /reads a short file with prices/);
  assert.match(text, /Code looks up the prices, does the sum/);
});
