// The five built pages and the sitemap. Run from the repo's root: node --test "tests/*.test.mjs"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as data from '../site/data.mjs';
import { buildSite } from '../site/render.mjs';
import { hrefTo, pageUrl, rootHref } from '../site/rules.mjs';
import { PAGES, attr, pageHtml, read, textOf } from './helpers.mjs';

const role = (id) => data.ROLES.find((entry) => entry.id === id);
const metaContent = (page, key, value) =>
  attr(page.match(new RegExp(`<meta\\b[^>]*\\b${key}="${value}"[^>]*>`))?.[0] ?? '', 'content');

test('the pages and the sitemap are exactly what build.mjs makes', () => {
  const built = buildSite(data);
  for (const { path } of PAGES) assert.ok(built.has(path), `${path} is built`);
  assert.ok(built.has('sitemap.xml'));
  for (const [path, content] of built) assert.equal(read(path), content, `${path} is out of date: run node build.mjs`);
});

test('each page has its own title, description, canonical address and preview tags', () => {
  for (const { id } of PAGES) {
    const page = pageHtml(id);
    const { title, description } = role(id);
    assert.equal(textOf(page.match(/<title>([\s\S]*?)<\/title>/)[1]), title, `${id}: title`);
    assert.equal(metaContent(page, 'name', 'description'), description, `${id}: description`);
    const canonical = page.match(/<link\b[^>]*\brel="canonical"[^>]*>/)[0];
    assert.equal(attr(canonical, 'href'), pageUrl(id), `${id}: canonical`);
    assert.equal(metaContent(page, 'property', 'og:url'), pageUrl(id), `${id}: og:url`);
    assert.equal(metaContent(page, 'property', 'og:image'), `https://benringia.github.io/projects/og/${id}.png`, `${id}: og:image`);
    assert.equal(metaContent(page, 'name', 'twitter:card'), 'summary_large_image', `${id}: twitter:card`);
  }
});

test('each page has one h1, its headline', () => {
  for (const { id } of PAGES) {
    const page = pageHtml(id);
    assert.equal(page.match(/<h1\b/g)?.length, 1, `${id}: one h1`);
    assert.equal(textOf(page.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/)[1]), role(id).headline.join(' '), id);
  }
});

test('the picker lists the five pages on every page and marks only the page itself current', () => {
  for (const { id } of PAGES) {
    const page = pageHtml(id);
    const picker = page.match(/<nav\b[^>]*aria-labelledby="lens-title"[^>]*>([\s\S]*?)<\/nav>/)[1];
    const links = [...picker.matchAll(/<a\b[^>]*>/g)].map(([tag]) => tag);
    assert.deepEqual(links.map((tag) => attr(tag, 'href')), data.ROLES.map((r) => hrefTo(id, r.id)), `${id}: links`);
    const current = links.filter((tag) => tag.includes('aria-current="page"'));
    assert.equal(current.length, 1, `${id}: one current link`);
    assert.equal(attr(current[0], 'data-hue'), id, `${id}: the current link is its own`);
  }
});

test("Ben's first rule, part 1: role pages carry the also-line naming the other three skills; the start page has none", () => {
  for (const { id } of PAGES) {
    const also = pageHtml(id).match(/<p class="also">([\s\S]*?)<\/p>/);
    if (id === 'all') {
      assert.equal(also, null, 'the start page has no also-line');
      continue;
    }
    assert.ok(also, `${id}: also-line`);
    assert.equal(textOf(also[1]), role(id).also, id);
    const others = data.ROLES.filter((r) => r.id !== 'all' && r.id !== id);
    for (const other of others) assert.ok(textOf(also[1]).toLowerCase().includes(other.skill.toLowerCase()), `${id} names ${other.skill}`);
  }
});

test('every header links Work, How I work, Experience, Resume and Hire me', () => {
  for (const { id } of PAGES) {
    const header = pageHtml(id).match(/<header\b[^>]*>([\s\S]*?)<\/header>/)[1];
    const nav = header.match(/<nav class="site-nav"[^>]*>([\s\S]*?)<\/nav>/)[1];
    const links = [...nav.matchAll(/<a\b([^>]*)>([^<]*)<\/a>/g)].map(([, tag, label]) => [label, attr(tag, 'href')]);
    assert.deepEqual(links.map(([label]) => label), ['Work', 'How I work', 'Experience', 'Resume'], `${id}: nav`);
    assert.equal(Object.fromEntries(links).Resume, rootHref(id, 'resume/'), `${id}: Resume`);
    assert.ok(/<a\b[^>]*>Hire me<\/a>/.test(header), `${id}: Hire me`);
    assert.equal(attr(header.match(/<a class="wordmark"[^>]*>/)[0], 'href'), hrefTo(id, 'all'), `${id}: wordmark`);
  }
});

test('only the start page loads the old-links script', () => {
  for (const { id } of PAGES) {
    assert.equal(pageHtml(id).includes('js/old-links.js'), id === 'all', id);
  }
});

test('the sitemap lists the five pages with the updated date', () => {
  const sitemap = read('sitemap.xml');
  assert.ok(sitemap.includes('xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"'));
  assert.deepEqual([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, loc]) => loc), PAGES.map(({ id }) => pageUrl(id)));
  const dates = [...sitemap.matchAll(/<lastmod>([^<]+)<\/lastmod>/g)].map(([, date]) => date);
  assert.deepEqual(dates, PAGES.map(() => data.SITE.updated));
});
