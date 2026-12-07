import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { html, raw, escapeHtml, safeUrl } from '../site/html.mjs';
import { pagePath, pageUrl, hrefTo, rootHref, othersFor } from '../site/rules.mjs';
import { oldLinkTarget } from '../js/old-links.js';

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
