// The portfolio page's cards for the projects that live in their own repos, each published as its own GitHub Pages
// site, and the old addresses of the two emails: they were shared (job applications, the resume) before the move, so
// they keep working. Run from the repo's root: node --test "tests/*.test.mjs"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const read = (path) => readFileSync(join(ROOT, path), 'utf8');
const attr = (tag, name) => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];
const page = read('index.html');

const PORTFOLIO = 'https://benringia.github.io/projects/';
const site = (repo) => `https://benringia.github.io/${repo}/`;
const code = (repo) => `https://github.com/benringia/${repo}`;

// Each project: its card's title, its repo, the sections showing its card, and the card's links to its own site
const PROJECTS = [
  {
    title: 'One More Pack - GSAP Landing Page',
    repo: 'one-more-pack-landing',
    sections: ['recents', 'godotgames'],
    links: { Site: '', 'How it moves': 'how-it-moves.html' },
  },
  {
    title: 'Kiln &amp; Tide - Black Friday Promo Email (EDM)',
    repo: 'kiln-and-tide-email',
    sections: ['recents', 'emails'],
    links: { Email: '' },
  },
  {
    title: 'One More Pack - Monthly Update Email (EDM)',
    repo: 'one-more-pack-email',
    sections: ['recents', 'emails'],
    links: { Email: '' },
  },
];
const MOVED_EMAILS = [
  ['emails/one-more-pack', 'one-more-pack-email'],
  ['emails/kiln-and-tide', 'kiln-and-tide-email'],
];

// The cards of a portfolio section, comments left out
function cardsOf(id) {
  const section = page.match(new RegExp(`<section\\b[^>]*\\bid="${id}"[^>]*>([\\s\\S]*?)</section>`));
  assert.ok(section, `no #${id}`);
  return section[1].replace(/<!--[\s\S]*?-->/g, '').split(/<div class="flex-item4 card-item[^"]*">/).slice(1);
}

// A card's links by what they say (<code>Site</code>), and the link round its picture
function linksOf(card) {
  const labelled = [...card.matchAll(/<a\b([^>]*)><code>([^<]+)<\/code><\/a>/g)].map(([, tag, label]) => [label, attr(tag, 'href')]);
  return { picture: attr(card.match(/<a\b[^>]*>/)?.[0] ?? '', 'href'), ...Object.fromEntries(labelled) };
}

for (const project of PROJECTS) {
  for (const id of project.sections) {
    test(`#${id}: "${project.title}" opens its own site and its own repo`, () => {
      const card = cardsOf(id).find((body) => body.includes(`<h4 class="title04">${project.title}</h4>`));
      assert.ok(card, 'no card');
      const links = linksOf(card);
      assert.equal(links.picture, site(project.repo), 'the picture');
      for (const [label, path] of Object.entries(project.links)) assert.equal(links[label], site(project.repo) + path, label);
      assert.equal(links.Code, code(project.repo), 'Code');
    });
  }
}

test('no link points where the projects used to be', () => {
  assert.doesNotMatch(page, /(?:href|src)="\.\/(?:one-more-pack|emails)\//);
  assert.doesNotMatch(page, /github\.com\/benringia\/projects\/(?:tree|blob)\/master\/(?:one-more-pack|emails)/);
  assert.ok(!existsSync(join(ROOT, 'one-more-pack')), 'the landing page lives in its own repo');
});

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

test('Resume, in the nav and the phone menu, opens the resume page', () => {
  const links = [...page.matchAll(/<li\b([^>]*)><a\b([^>]*)>Resume<\/a><\/li>/g)];
  assert.equal(links.length, 2, 'the nav and the phone menu');
  for (const [, item, link] of links) {
    assert.equal(attr(link, 'href'), 'resume/');
    assert.doesNotMatch(item + link, /disabled|onclick/, 'it can be clicked');
  }
});

test('the resume page offers its PDF and a way back to the portfolio', () => {
  assert.ok(existsSync(join(ROOT, 'resume/index.html')), 'no resume/index.html');
  const resume = read('resume/index.html');
  assert.ok(resume.includes('href="Ben-Clauser-Ringia-Resume.pdf"'), 'the PDF link');
  assert.ok(existsSync(join(ROOT, 'resume/Ben-Clauser-Ringia-Resume.pdf')), 'the PDF');
  assert.ok(resume.includes('href="../"'), 'the way back');
});

test('LinkedIn opens linkedin.com/in/benringia', () => {
  assert.ok(page.includes('href="https://www.linkedin.com/in/benringia/"'), 'the address Ben uses');
  assert.doesNotMatch(page, /linkedin\.com\/in\/ben-clauser-ringia/, 'the old address');
});

test('the sitemap lists the portfolio, with a date', () => {
  const sitemap = read('sitemap.xml');
  assert.deepEqual([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, loc]) => loc), [PORTFOLIO]);
  const date = sitemap.match(/<lastmod>([^<]+)<\/lastmod>/)?.[1] ?? '';
  assert.match(date, /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(new Date(`${date}T00:00:00Z`) <= new Date(), `lastmod ${date} is in the future`);
});
