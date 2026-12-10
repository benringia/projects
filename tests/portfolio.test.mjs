// The old addresses of the two emails that moved into their own repos (they were shared in job applications and the
// resume before the move, so they keep working), the emails/ README, and the resume page's PDF and way back.
// Run from the repo's root: node --test "tests/*.test.mjs"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const read = (path) => readFileSync(join(ROOT, path), 'utf8');
const site = (repo) => `https://benringia.github.io/${repo}/`;
const code = (repo) => `https://github.com/benringia/${repo}`;

const MOVED_EMAILS = [
  ['emails/one-more-pack', 'one-more-pack-email'],
  ['emails/kiln-and-tide', 'kiln-and-tide-email'],
];

for (const [folder, repo] of MOVED_EMAILS) {
  test(`${folder}/ sends visitors on to ${site(repo)} and keeps its images for emails already sent`, () => {
    const html = read(`${folder}/index.html`);
    assert.ok(html.includes(`<meta http-equiv="refresh" content="0; url=${site(repo)}">`), 'the refresh');
    assert.ok(html.includes(`<link rel="canonical" href="${site(repo)}">`), 'the canonical address');
    assert.ok(html.includes(`<a href="${site(repo)}">`), 'a link to follow by hand');
    assert.ok(read(`${folder}/README.md`).includes(code(repo)), 'the README names the new repo');
    assert.ok(readdirSync(join(ROOT, folder, 'images')).length > 0, 'the images stay');
    assert.ok(!existsSync(join(ROOT, folder, 'template.html')), 'the code lives in the new repo');
  });
}

test('emails/ (the resume links to it) says where each email lives now', () => {
  const readme = read('emails/README.md');
  for (const [, repo] of MOVED_EMAILS) {
    assert.ok(readme.includes(code(repo)), `${repo}: its repo`);
    assert.ok(readme.includes(site(repo)), `${repo}: its preview`);
  }
  assert.ok(!existsSync(join(ROOT, 'emails/build_preview.py')), 'each repo builds its own preview');
});

test('the resume page offers its PDF and a way back to the portfolio', () => {
  assert.ok(existsSync(join(ROOT, 'resume/index.html')), 'no resume/index.html');
  const resume = read('resume/index.html');
  assert.ok(resume.includes('href="Ben-Clauser-Ringia-Resume.pdf"'), 'the PDF link');
  assert.ok(existsSync(join(ROOT, 'resume/Ben-Clauser-Ringia-Resume.pdf')), 'the PDF');
  assert.ok(resume.includes('href="../"'), 'the way back');
});

test('the resume page serves its own font and asks nothing from Google', () => {
  const page = read('resume/index.html');
  assert.ok(!/fonts\.googleapis\.com|fonts\.gstatic\.com/.test(page), 'no Google Fonts');
  const urls = [...page.matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/g)].map(([, url]) => url);
  assert.ok(urls.length > 0, 'a font url()');
  for (const url of urls) assert.equal(url, '../fonts/instrument-sans-latin.woff2');
});
