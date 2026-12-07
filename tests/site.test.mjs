import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { html, raw, escapeHtml, safeUrl } from '../site/html.mjs';
import { pagePath, pageUrl, hrefTo, rootHref, othersFor } from '../site/rules.mjs';
import { oldLinkTarget } from '../js/old-links.js';
import { parseContact } from '../site/contact.mjs';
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
test('every project shows a wide screenshot of the work, never a logo', () => {
  for (const [id, { picture }] of Object.entries(PROJECTS)) {
    assert.ok(picture.width / picture.height >= 1.7, `${id}: ${picture.width} x ${picture.height} is not a wide screenshot`);
    if (picture.small) assert.ok(picture.small.width / picture.small.height >= 1.7, `${id} small: not a wide screenshot`);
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
const filled = (value) => typeof value === 'string' && value.trim() !== '';
const linkOk = (url) => {
  try { return safeUrl(url) === url; } catch { return false; }
};

test('every More work row has the text the table needs and a safe link', () => {
  assert.ok(MORE_WORK.length > 0, 'More work has rows');
  MORE_WORK.forEach((row, i) => {
    for (const key of ['name', 'kind', 'builtWith', 'label', 'href']) assert.ok(filled(row[key]), `More work row ${i + 1}: ${key}`);
    assert.ok(linkOk(row.href), `More work row ${i + 1}: href is safe`);
  });
});

test('every Experience entry has a time, a role and a line', () => {
  assert.ok(EXPERIENCE.length > 0, 'Experience has entries');
  EXPERIENCE.forEach((entry, i) => {
    for (const key of ['when', 'role', 'text']) assert.ok(filled(entry[key]), `Experience entry ${i + 1}: ${key}`);
  });
});

test('the facts card says which teams Ben overlaps with', () => {
  const hours = data.FACTS.find(([label]) => label === 'Hours');
  assert.ok(hours, 'the facts card has an Hours row');
  for (const team of ['US', 'UK', 'Australian']) assert.ok(hours[1].includes(team), `Hours names ${team} teams`);
});

const todayLocal = (now) => {
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};
const isRealPastDay = (updated, now) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(updated)) return false;
  const day = new Date(`${updated}T00:00:00Z`);
  if (Number.isNaN(day.getTime()) || !day.toISOString().startsWith(updated)) return false;
  return updated <= todayLocal(now);
};

test('the updated date check accepts the local day at 07:00 in UTC+8', () => {
  const seven = new Date(2026, 11, 7, 7, 0, 0);
  assert.ok(isRealPastDay('2026-12-07', seven), 'today, local');
  assert.ok(!isRealPastDay('2026-12-08', seven), 'tomorrow is refused');
  assert.ok(!isRealPastDay('2026-02-30', seven), 'not a real day');
});

test('the updated date is a real day, not in the future', () => {
  assert.ok(isRealPastDay(SITE.updated, new Date()), 'SITE.updated is a real day that is not after today');
});

test('safeUrl never echoes a mailto address in its error', () => {
  for (const url of ['mailto:some one@example.com', 'MAILTO:some one@example.com']) {
    assert.throws(() => safeUrl(url), (error) => error.message === 'Unsafe URL: "mailto:(hidden)"');
  }
  assert.throws(() => safeUrl('javascript:alert(1)'), (error) => error.message === 'Unsafe URL: "javascript:alert(1)"');
});

test('parseContact takes the address, a byte-order mark and all, and refuses bad files without echoing them', () => {
  assert.equal(parseContact('\uFEFF{"email":"someone@example.com"}').email, 'someone@example.com');
  const refusal = (text, message) =>
    assert.throws(() => parseContact(text), (error) => error.message === message && !('cause' in error) && !/example|someone/.test(error.message));
  refusal("{'email': 'someone@example.com'}", 'site/contact.json is not valid JSON (text not shown)');
  const needs = 'site/contact.json needs a plain email address in "email" (value not shown)';
  refusal('{}', needs);
  refusal('{"email":"some one@example.com"}', needs);
  refusal('{"email":42}', needs);
});
