import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { html, raw, escapeHtml, safeUrl } from '../site/html.mjs';
import { pagePath, pageUrl, hrefTo, rootHref, othersFor } from '../site/rules.mjs';
import { oldLinkTarget } from '../js/old-links.js';
import { ROOT, webpSize } from './helpers.mjs';
import * as data from '../site/data.mjs';

test('escapeHtml escapes the five HTML characters', () => {
  assert.equal(escapeHtml(`<a href="x">Tom & Jerry's</a>`), '&lt;a href=&quot;x&quot;&gt;Tom &amp; Jerry&#39;s&lt;/a&gt;');
});
test('html escapes what it is given and keeps nested html as it is', () => {
  assert.equal(String(html`<p>${'<b>'}</p>`), '<p>&lt;b&gt;</p>');
  assert.equal(String(html`<ul>${['a', 'b'].map((t) => html`<li>${t}</li>`)}</ul>`), '<ul><li>a</li><li>b</li></ul>');
  assert.equal(String(html`<p>${null}${undefined}${false}</p>`), '<p></p>');
  assert.equal(String(html`${raw('<br>')}`), '<br>');
});
test('safeUrl lets through https:, mailto:, in-page and in-site links', () => {
  for (const url of ['https://github.com/benringia', 'mailto:someone@example.com', '#work', 'resume/', '../shopify/', './', 'img/landing.webp']) {
    assert.equal(safeUrl(url), url);
  }
});
test('safeUrl refuses every other scheme, and disguised ones', () => {
  for (const url of ['javascript:alert(1)', 'JavaScript:alert(1)', ' javascript:alert(1)', 'java\tscript:alert(1)',
    'http://example.com', 'data:text/html,x', '//evil.example', '\\evil.example', '']) {
    assert.throws(() => safeUrl(url), /unsafe url/i, JSON.stringify(url));
  }
});
const FEATURED = [
  { id: 'all', featured: ['landing', 'kiln', 'foofash', 'game'] }, { id: 'motion', featured: ['landing', 'game'] },
  { id: 'shopify', featured: ['foofash', 'devStore', 'testemp'] }, { id: 'email', featured: ['kiln', 'ompEmail'] },
  { id: 'ai', featured: ['game', 'fish', 'ilivfit'] },
];
test('pages live at the root and in a folder per role', () => {
  assert.equal(pagePath('all'), 'index.html');
  assert.equal(pagePath('email'), 'email/index.html');
  assert.equal(pageUrl('all'), 'https://benringia.github.io/projects/');
  assert.equal(pageUrl('email'), 'https://benringia.github.io/projects/email/');
});
test('links are relative to the page they sit on', () => {
  assert.equal(hrefTo('all', 'all'), './');
  assert.equal(hrefTo('all', 'email'), 'email/');
  assert.equal(hrefTo('email', 'all'), '../');
  assert.equal(hrefTo('email', 'shopify'), '../shopify/');
  assert.equal(hrefTo('email', 'email'), './');
  assert.equal(rootHref('all', 'css/site.css'), 'css/site.css');
  assert.equal(rootHref('email', 'css/site.css'), '../css/site.css');
});
test("More than shows each other area's first project the page does not feature", () => {
  assert.deepEqual(othersFor('email', FEATURED), [
    { roleId: 'motion', projectId: 'landing' }, { roleId: 'shopify', projectId: 'foofash' }, { roleId: 'ai', projectId: 'game' }]);
  assert.deepEqual(othersFor('motion', FEATURED), [
    { roleId: 'shopify', projectId: 'foofash' }, { roleId: 'email', projectId: 'kiln' }, { roleId: 'ai', projectId: 'fish' }]);
  assert.deepEqual(othersFor('all', FEATURED), []);
});
test('old tab links go to their new places', () => {
  const moves = { '#emails': 'email/', '#fswebsites': 'shopify/', '#claudecode': 'ai/', '#bots': 'ai/', '#godotgames': 'ai/',
    '#recents': '#work', '#websites': '#more', '#jsapps': '#more', '#about': '#top', '#home': '#top' };
  for (const [hash, target] of Object.entries(moves)) assert.equal(oldLinkTarget(hash), target, hash);
  for (const hash of ['', '#', '#contact', '#work', '#EMAILS', '#nothing']) assert.equal(oldLinkTarget(hash), null, hash);
});
test('the old-links script replaces the address, so Back does not bounce forward', () => {
  const source = readFileSync(new URL('../js/old-links.js', import.meta.url), 'utf8');
  assert.match(source, /location\.replace\(/);
  assert.doesNotMatch(source, /location\.assign|location\.href\s*=/);
});

const { SITE, ROLES, PROJECTS, MORE_WORK, EXPERIENCE } = data;
const otherRoles = (id) => ROLES.filter((role) => role.id !== 'all' && role.id !== id);
const sizeOf = (src) => webpSize(readFileSync(join(ROOT, src)));

test('the five pages, in picker order', () => {
  assert.deepEqual(ROLES.map((role) => role.id), ['all', 'motion', 'shopify', 'email', 'ai']);
});
test('each page features the projects the design names, in order', () => {
  assert.deepEqual(ROLES.map(({ id, featured }) => ({ id, featured })), FEATURED);
});
test("every project's picture is in img/ with its real size and alt text", () => {
  for (const [id, { picture }] of Object.entries(PROJECTS)) {
    assert.deepEqual(sizeOf(picture.src), { width: picture.width, height: picture.height }, id);
    assert.notEqual(picture.alt.trim(), '', id);
    if (!picture.small) continue;
    assert.deepEqual(sizeOf(picture.small.src), { width: picture.small.width, height: picture.small.height }, `${id} small`);
  }
});
test('every project the More than section can pick has a small picture and a one-line summary', () => {
  for (const role of ROLES) {
    for (const { projectId } of othersFor(role.id, ROLES)) {
      assert.ok(PROJECTS[projectId].picture.small, projectId);
      assert.notEqual((PROJECTS[projectId].line || '').trim(), '', projectId);
    }
  }
});
test("Ben's first rule: each role's also-line and description name the other three skills", () => {
  for (const role of otherRoles('')) {
    for (const other of otherRoles(role.id)) {
      assert.ok(role.also.includes(other.skill), `${role.id} also: ${other.skill}`);
      assert.ok(role.description.includes(other.skill), `${role.id} description: ${other.skill}`);
    }
  }
});
test('the contact address comes from site/contact.json and is a plain email address', () => {
  assert.ok(/^[^\s@<>"'&]+@[^\s@<>"'&]+\.[a-z]{2,}$/i.test(SITE.email), 'contact.json holds a plain email address');
  assert.ok(safeUrl('mailto:' + SITE.email) === 'mailto:' + SITE.email, 'safeUrl lets the contact address through');
});
test('every link in the data is https:, mailto: or inside the site', () => {
  const urls = [SITE.linkedin, SITE.github, SITE.code, SITE.behance, 'mailto:' + SITE.email, ...MORE_WORK.map((row) => row.href)];
  for (const { links, picture } of Object.values(PROJECTS)) {
    urls.push(...links.map((link) => link.href), picture.src);
    if (picture.small) urls.push(picture.small.src);
  }
  for (const url of urls) assert.equal(safeUrl(url), url);
});
test('More work keeps its 16 rows and Experience its 6', () => {
  assert.equal(MORE_WORK.length, 16);
  assert.equal(EXPERIENCE.length, 6);
});
test('the updated date is a real day, not in the future', () => {
  assert.match(SITE.updated, /^\d{4}-\d{2}-\d{2}$/);
  const day = new Date(`${SITE.updated}T00:00:00Z`);
  assert.ok(!Number.isNaN(day.getTime()) && day.toISOString().startsWith(SITE.updated));
  assert.ok(day.getTime() <= Date.now());
});
