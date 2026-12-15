// The five built pages and the sitemap. Run from the repo's root: node --test "tests/*.test.mjs"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as data from '../site/data.mjs';
import { buildSite } from '../site/render.mjs';
import { hrefTo, pageUrl, rootHref, othersFor, heroCards, heroLive, briefName } from '../site/rules.mjs';
import { oldLinkTarget } from '../js/old-links.js';
import { safeUrl } from '../site/html.mjs';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { gzipSync } from 'node:zlib';
import { PAGES, ROOT, attr, contrast, hexToRgb, mixOklab, firstScreenBytes, localRefs, pageHtml, pageUrls, pngSize, read, scriptBytes, textOf } from './helpers.mjs';
import { REST_MS } from '../js/live-rules.js';

const role = (id) => data.ROLES.find((entry) => entry.id === id);
const metaContent = (page, key, value) =>
  attr(page.match(new RegExp(`<meta\\b[^>]*\\b${key}="${value}"[^>]*>`))?.[0] ?? '', 'content');

test('the pages, the sitemap and the share cards are exactly what build.mjs makes', () => {
  const built = buildSite(data);
  for (const { id, path } of PAGES) {
    assert.ok(built.has(path), `${path} is built`);
    assert.ok(built.has(`tools/og/${id}.html`), `tools/og/${id}.html is built`);
  }
  assert.ok(built.has('sitemap.xml'));
  for (const [path, content] of built) assert.ok(read(path) === content, `${path} is out of date: run node build.mjs`);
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
    assert.ok(/<a\b[^>]*>Hire me<svg\b/.test(header), `${id}: Hire me`);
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

const CSP =
  "default-src 'self'; img-src 'self'; style-src 'self'; font-src 'self'; script-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'";

const spreads = (page) => [...page.matchAll(/<article class="spread"[^>]*>[\s\S]*?<\/article>/g)].map(([markup]) => markup);

test('each page features exactly its projects, in order', () => {
  for (const { id } of PAGES) {
    const projects = spreads(pageHtml(id)).map((markup) => attr(markup.match(/<article[^>]*>/)[0], 'data-project'));
    assert.deepEqual(projects, role(id).featured, id);
  }
});

test("Ben's first rule, part 2: role pages show the other three areas and link their pages; the start page does not", () => {
  for (const { id } of PAGES) {
    const page = pageHtml(id);
    const items = [...page.matchAll(/<li class="other"[^>]*>[\s\S]*?<\/li>/g)].map(([markup]) => markup);
    const expected = othersFor(id, data.ROLES);
    assert.equal(page.includes('id="more-than"'), id !== 'all', `${id}: More than section`);
    assert.deepEqual(
      items.map((markup) => ({ roleId: attr(markup.match(/<li[^>]*>/)[0], 'data-hue'), projectId: attr(markup.match(/<li[^>]*>/)[0], 'data-project') })),
      expected,
      id,
    );
    items.forEach((markup, i) => {
      assert.equal(attr(markup.match(/<a\b[^>]*>/)[0], 'href'), hrefTo(id, expected[i].roleId), `${id}: link ${i}`);
    });
    if (id !== 'all') assert.equal(textOf(page.match(/<section id="more-than"[\s\S]*?<h2[^>]*>([\s\S]*?)<\/h2>/)[1]), role(id).moreThan, `${id}: heading`);
  }
});

test('every page has How I work, the whole More work table, Experience and Contact', () => {
  for (const { id } of PAGES) {
    const page = pageHtml(id);
    for (const section of ['how', 'more', 'experience', 'contact']) assert.ok(page.includes(`<section id="${section}"`), `${id}: #${section}`);
    const body = page.match(/<tbody>([\s\S]*?)<\/tbody>/)[1];
    assert.equal(body.match(/<tr\b/g).length, data.MORE_WORK.length, `${id}: table rows`);
    assert.equal(page.match(/<ol class="timeline"[^>]*>([\s\S]*?)<\/ol>/)[1].match(/<li\b/g).length, data.EXPERIENCE.length, `${id}: timeline`);
    assert.equal(page.match(/<dl class="hire-facts">([\s\S]*?)<\/dl>/)[1].match(/<dt\b/g).length, data.FACTS.length, `${id}: facts`);
  }
});

test('the projects that live in their own repos open their own site and code', () => {
  const OWN = [['landing', 'one-more-pack-landing', ['how-it-moves.html']], ['kiln', 'kiln-and-tide-email', []], ['ompEmail', 'one-more-pack-email', []]];
  for (const { id } of PAGES) {
    for (const markup of spreads(pageHtml(id))) {
      const project = attr(markup.match(/<article[^>]*>/)[0], 'data-project');
      const own = OWN.find(([key]) => key === project);
      if (!own) continue;
      const [, repo, extra] = own;
      assert.ok(markup.includes(`href="https://benringia.github.io/${repo}/"`), `${id}: ${project} site`);
      assert.ok(markup.includes(`href="https://github.com/benringia/${repo}"`), `${id}: ${project} code`);
      for (const file of extra) assert.ok(markup.includes(`href="https://benringia.github.io/${repo}/${file}"`), `${id}: ${project} ${file}`);
    }
  }
});

test('a scene reads as one picture: one label, its screens decorative; a flat picture has alt text', () => {
  for (const { id } of PAGES) {
    const page = pageHtml(id);
    for (const [tag] of page.matchAll(/<div class="scene"[^>]*>/g)) {
      assert.equal(attr(tag, 'role'), 'img', `${id}: scene role`);
      assert.ok(attr(tag, 'aria-label'), `${id}: scene label`);
    }
    // The hero cards' pictures are decorative too: each card's link text names its project (tested below).
    const body = page.replace(/<div class="hero-cards">[\s\S]*?<\/div>/, '');
    for (const [tag] of body.matchAll(/<img\b[^>]*>/g)) {
      assert.equal(attr(tag, 'alt') === '', attr(tag, 'src').includes('img/scenes/'), `${id}: ${attr(tag, 'src')} alt`);
      assert.ok(Number(attr(tag, 'width')) > 0 && Number(attr(tag, 'height')) > 0, `${id}: ${attr(tag, 'src')} size`);
    }
  }
});

const heroCardLinks = (page) => [...page.matchAll(/<a class="hero-card"[^>]*>[\s\S]*?<\/a>/g)].map(([markup]) => markup);

test('each page has three hero cards, each a link to its project further down that page', () => {
  for (const { id } of PAGES) {
    const page = pageHtml(id);
    const cards = heroCardLinks(page);
    const expected = heroCards(id, data.ROLES).map((card) => card.projectId);
    assert.equal(cards.length, 3, `${id}: three cards`);
    cards.forEach((markup, i) => {
      const project = data.PROJECTS[expected[i]];
      const href = attr(markup.match(/<a\b[^>]*>/)[0], 'href');
      assert.equal(href, `#project-${expected[i]}`, `${id}: card ${i} links its project`);
      assert.ok(page.includes(`id="project-${expected[i]}"`), `${id}: ${href} is on the page`);
      assert.equal(textOf(markup.match(/<strong>([\s\S]*?)<\/strong>/)[1]), project.short, `${id}: card ${i} label`);
      assert.ok(textOf(markup).includes(project.name), `${id}: card ${i} names ${project.name}`);
      assert.equal(attr(markup.match(/<img\b[^>]*>/)[0], 'alt'), '', `${id}: card ${i} picture is decorative`);
      assert.equal(markup.match(/<svg\b[^>]*>/g)?.length, 1, `${id}: card ${i} arrow`);
    });
    assert.equal(new Set(cards.map((markup) => textOf(markup))).size, 3, `${id}: three different link names`);
  }
});

test("only the hero cards' pictures load with the page, the front one first; every other picture waits", () => {
  for (const { id } of PAGES) {
    const page = pageHtml(id);
    const cardImgs = heroCardLinks(page).map((markup) => markup.match(/<img\b[^>]*>/)[0]);
    const all = [...page.matchAll(/<img\b[^>]*>/g)].map(([tag]) => tag);
    assert.deepEqual(all.slice(0, 3), cardImgs, `${id}: the cards' pictures come first`);
    all.forEach((tag, i) => {
      assert.equal(attr(tag, 'loading'), i < 3 ? undefined : 'lazy', `${id}: picture ${i} loading`);
      assert.equal(attr(tag, 'fetchpriority'), i === 0 ? 'high' : undefined, `${id}: picture ${i} priority`);
    });
  }
});

test('no id on a page is an old tab link, so old links still move on', () => {
  for (const { id } of PAGES) {
    for (const [, value] of pageHtml(id).matchAll(/\sid="([^"]*)"/g)) assert.equal(oldLinkTarget(`#${value}`), null, `${id}: #${value}`);
  }
});

test('tall screenshots, second views and clips are never in a src or srcset', () => {
  for (const { id } of PAGES) {
    const page = pageHtml(id);
    const loaded = [...page.matchAll(/\s(?:src|srcset)="([^"]*)"/g)].map(([, value]) => value).join(' ');
    assert.ok(!/-tour\.webp|-2\.webp|\.mp4/.test(loaded), `${id}: a moving part loads with the page`);
    assert.ok(!/<video\b/.test(page), `${id}: no video tag in the page`);
  }
});

test('each live picture names what it plays: two screens for a scene, a clip for a flat picture, nothing to tilt', () => {
  for (const { id } of PAGES) {
    for (const [, figure] of pageHtml(id).matchAll(/<figure>([\s\S]*?)<\/figure>/g)) {
      const live = attr(figure.match(/<div class="(?:scene|flat)"[^>]*>/)[0], 'data-live');
      const sources = [...figure.matchAll(/\sdata-live-src="([^"]*)"/g)];
      const expected = figure.includes('class="scene"') ? 2 : { clip: 1, tilt: 0 }[live];
      assert.equal(sources.length, expected, `${id}: ${live}`);
    }
  }
});

test('every file in img/ and video/ is on a page', () => {
  const used = new Set(PAGES.flatMap(({ id, path }) => localRefs(path, pageHtml(id))));
  const files = ['img', 'video'].flatMap((dir) => readdirSync(join(ROOT, dir), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => relative(ROOT, join(entry.parentPath, entry.name)).split(sep).join('/')));
  for (const file of files) assert.ok(used.has(file), `${file} is on no page`);
});

test('gradients belong to the hero and the scenes; drop shadows also to a pointed-at button', () => {
  for (const [, selector, body] of read('css/site.css').replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const where = selector.trim();
    const bold = /^\.(scene|flat|hero)/.test(where);
    if (/gradient\(/.test(body)) assert.ok(bold, `gradient in ${where}`);
    // A drop shadow: any box-shadow layer that isn't inset (an inset one is an edge drawn inside, like the gold bottom).
    const layers = [...body.matchAll(/box-shadow\s*:([^;]*)/g)].flatMap(([, value]) => value.replace(/\([^()]*\)/g, '').split(','));
    if (layers.some((layer) => !/^\s*(inset|none)\b/.test(layer))) {
      const hoveredButton = where.split(',').every((part) => part.includes('.button') && part.includes(':hover'));
      assert.ok(bold || hoveredButton, `drop shadow in ${where}`);
    }
  }
});

test('every link inside the site resolves to a file', () => {
  for (const { id, path } of PAGES) {
    for (const ref of localRefs(path, pageHtml(id))) assert.ok(existsSync(join(ROOT, ref)), `${id}: ${ref} exists`);
  }
});

test('links are https:, mailto: or inside the site', () => {
  for (const { id } of PAGES) {
    for (const value of pageUrls(pageHtml(id))) assert.doesNotThrow(() => safeUrl(value), `${id}: unsafe link`);
  }
});

test('no inline script, inline style or event handler, and the CSP is set', () => {
  for (const { id } of PAGES) {
    const page = pageHtml(id);
    for (const [tag] of page.matchAll(/<script\b[^>]*>/g)) assert.ok(/\ssrc="/.test(tag), `${id}: script without src`);
    assert.ok(!/<style\b/.test(page), `${id}: no style tag`);
    assert.ok(!/\sstyle="/.test(page), `${id}: no style attribute`);
    assert.ok(!/\son[a-z]+=/i.test(page), `${id}: no event handler`);
    assert.equal(metaContent(page, 'http-equiv', 'Content-Security-Policy'), CSP, `${id}: CSP`);
  }
});

test('no page reads as AI-made: none of the banned words, em dashes or arrows', () => {
  const banned = /\b(seamless|elevat|crafted|passionate|delv|cutting-edge|innovat|robust|leverag|pixel-perfect|world-class|unlock|empower|journey|bespoke|meticulous|stunning)/i;
  for (const { id } of PAGES) {
    const page = pageHtml(id);
    assert.ok(!banned.test(page), `${id}: banned word ${page.match(banned)?.[0]}`);
    assert.ok(!page.includes('\u2014'), `${id}: em dash`);
    assert.ok(!page.includes('\u2192'), `${id}: arrow`);
  }
});

test('LinkedIn opens linkedin.com/in/benringia on every page', () => {
  for (const { id } of PAGES) {
    const page = pageHtml(id);
    assert.ok(page.includes('href="https://www.linkedin.com/in/benringia/"'), `${id}: LinkedIn`);
    assert.ok(!page.includes('linkedin.com/in/ben-clauser-ringia'), `${id}: old LinkedIn address`);
  }
});

test('Email me and Copy email use the address from site/contact.json; Copy email is hidden until the script shows it', () => {
  const email = JSON.parse(read('site/contact.json')).email;
  assert.ok(typeof email === 'string' && email.includes('@'), 'contact.json holds an address');
  for (const { id } of PAGES) {
    const page = pageHtml(id);
    const mails = [...page.matchAll(/<a\b[^>]*href="mailto:[^"]*"[^>]*>[\s\S]*?<\/a>/g)].map(([tag]) => tag);
    const emailMe = mails.filter((tag) => textOf(tag) === 'Email me');
    assert.ok(emailMe.length > 0, `${id}: Email me link`);
    for (const tag of mails) assert.ok(attr(tag, 'href') === `mailto:${email}`, `${id}: every mailto: uses the address`);
    const copy = page.match(/<button\b[^>]*id="copy-email"[^>]*>([\s\S]*?)<\/button>/);
    assert.ok(copy, `${id}: Copy email button`);
    assert.ok(/\shidden(\s|>)/.test(copy[0].match(/<button\b[^>]*>/)[0]), `${id}: Copy email starts hidden`);
    assert.ok(attr(copy[0], 'data-email') === email, `${id}: Copy email uses the address`);
    assert.ok(copy[1].includes('<span class="copy-label">Copy email</span>'), `${id}: Copy email's label span`);
    assert.ok(/<p\b[^>]*id="copy-status"[^>]*aria-live="polite"/.test(page), `${id}: status line`);
  }
});

test('every button has exactly one icon, hidden from screen readers', () => {
  for (const { id } of PAGES) {
    const buttons = [...pageHtml(id).matchAll(/<(a|button)\b[^>]*\bclass="button[^"]*"[^>]*>([\s\S]*?)<\/\1>/g)];
    assert.ok(buttons.length > 0, `${id}: buttons`);
    for (const [markup, , inner] of buttons) {
      const svgs = [...inner.matchAll(/<svg\b[^>]*>/g)].map(([tag]) => tag);
      assert.equal(svgs.length, 1, `${id}: ${textOf(markup)} has one icon`);
      assert.equal(attr(svgs[0], 'aria-hidden'), 'true', `${id}: ${textOf(markup)} icon hidden`);
    }
  }
});

test('Copy email changes only its label, so its icon stays', () => {
  const source = read('js/site.js');
  assert.match(source, /copyLabel\.textContent = 'Copied'/);
  assert.ok(!source.includes('copyButton.textContent'), 'never rewrites the whole button');
});

test('no page links where the projects used to be', () => {
  for (const { id, path } of PAGES) {
    const page = pageHtml(id);
    for (const ref of localRefs(path, page)) assert.ok(!/^(one-more-pack|emails)\//.test(ref), `${id}: ${ref}`);
    assert.ok(!/github\.com\/benringia\/projects\/(tree|blob)\/master\/(one-more-pack|emails)/.test(page), `${id}: old repo link`);
  }
  assert.ok(!existsSync(join(ROOT, 'one-more-pack')), 'no one-more-pack/ folder');
});

test('the page change animates only for people who allow motion', () => {
  const css = read('css/site.css');
  const start = css.indexOf('@media (prefers-reduced-motion: no-preference)');
  assert.ok(start >= 0, 'a no-preference block');
  assert.equal(css.split('@view-transition').length - 1, 1, 'one @view-transition');
  let depth = 0;
  let end = css.length;
  for (let i = css.indexOf('{', start); i < css.length; i++) {
    if (css[i] === '{') depth++;
    if (css[i] === '}' && --depth === 0) {
      end = i;
      break;
    }
  }
  const at = css.indexOf('@view-transition');
  assert.ok(at > start && at < end, '@view-transition is inside the no-preference block');
});

test('the stylesheet asks nothing from other sites', () => {
  for (const file of ['css/site.css', 'css/enhance.css']) {
    const css = read(file);
    assert.ok(!/@import/.test(css), `${file}: no @import`);
    assert.ok(!/url\(\s*['"]?https?:/i.test(css), `${file}: no url(http`);
  }
});

test('keyboard focus shows on the picker and everywhere else', () => {
  assert.ok(/:focus-visible[^{]*\{[^}]*outline\s*:/.test(read('css/site.css')), 'a :focus-visible outline');
});

test("each page's first screen is at most 150 KB", () => {
  for (const { id, path } of PAGES) {
    const bytes = firstScreenBytes(path);
    assert.ok(bytes <= 150 * 1024, `${id}: first screen is ${(bytes / 1024).toFixed(1)} KB, the limit is 150 KB`);
  }
});

test('the first screen counts the modules the page scripts import', () => {
  const gz = (path) => gzipSync(readFileSync(join(ROOT, path))).length;
  assert.equal(scriptBytes('js/site.js'), gz('js/site.js') + gz('js/hero.js') + gz('js/hero-rules.js') + gz('js/deck.js') + gz('js/live-rules.js') + gz('js/page-rules.js'));
});

test('the hero cards lean only for a mouse or pen, never with reduced motion, using the live screens\' tiltFor', () => {
  const source = read('js/hero.js');
  assert.match(source, /import \{[^}]*\btiltFor\b[^}]*\} from '\.\/live-rules\.js';/);
  assert.match(source, /pointerType === 'touch'/);
  assert.match(source, /matchMedia\('\(prefers-reduced-motion: reduce\)'\)/);
  assert.match(read('js/site.js'), /^import '\.\/hero\.js';$/m);
});

test('the hero follows a mouse or pen only, never touch or reduced motion', () => {
  const source = read('js/hero.js');
  assert.match(source, /import \{[^}]*\bparallaxFor\b[^}]*\bfanFor\b[^}]*\} from '\.\/hero-rules\.js';|import \{[^}]*\bfanFor\b[^}]*\bparallaxFor\b[^}]*\} from '\.\/hero-rules\.js';/);
  assert.match(source, /import \{[^}]*\btiltFor\b[^}]*\} from '\.\/live-rules\.js';/);
  assert.match(source, /pointerType === 'touch'/);
  assert.match(source, /matchMedia\('\(prefers-reduced-motion: reduce\)'\)/);
  assert.match(source, /matchMedia\('\(pointer: fine\)'\)/);
  assert.match(source, /'scroll', [^)]*passive: true/);
  assert.doesNotMatch(source, /scrollIntoView/);
});

// A box read after a write makes the browser work the style out again in the middle of the frame.
test('the drift reads both boxes before it writes, so a pointer frame works the style out once', () => {
  const body = /const follow = \(\) => \{([\s\S]*?)\n  \};/.exec(read('js/hero.js'))?.[1];
  assert.ok(body, 'follow() in js/hero.js');
  const reads = [...body.matchAll(/getBoundingClientRect\(\)/g)].map((match) => match.index);
  const writes = [...body.matchAll(/\.setProperty\(|\.classList\.(add|remove|toggle)\(/g)].map((match) => match.index);
  assert.equal(reads.length, 2, "the cards' box and the hero's");
  assert.ok(writes.length > 0, 'it writes');
  assert.ok(Math.max(...reads) < Math.min(...writes), 'every read comes before the first write');
});

test("the cards drift and fan by their slot's depth, and the light moves, only for people who allow motion", () => {
  const css = siteCss();
  const depth = (slot) => Number(css.match(new RegExp(`\\[data-slot="${slot}"\\][^{]*\\{[^}]*--depth:\\s*(\\d+)`))?.[1]);
  assert.ok(depth(0) > depth(1) && depth(1) > depth(2) && depth(2) > 0, 'deeper slots drift less');
  assert.match(css, /\[data-slot="1"\][^{]*\{[^}]*--fan:\s*26;/);
  assert.match(css, /\[data-slot="2"\][^{]*\{[^}]*--fan:\s*-26;/);
  assert.match(css, /\[data-slot="0"\][^{]*\{[^}]*--fan:\s*0;/);
  const card = css.match(/\.hero-card \{[^}]*\}/)[0];
  assert.match(card, /transform:[^;]*var\(--px[^;]*var\(--sp/);
  assert.doesNotMatch(card, /(^|[\s;])(translate|scale)\s*:/);
  const blocks = noPreferenceBlocks(css);
  let glows = 0;
  for (const match of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const [, selector, body] = match;
    if (!/\.hero-glow/.test(selector)) continue;
    if (/transition\s*:|opacity\s*:/.test(body)) {
      assert.ok(blocks.some(([start, end]) => match.index > start && match.index < end), selector.trim());
    }
    if (/gradient/.test(body)) {
      glows++;
      assert.match(body, /color-mix\(in oklab, var\(--gold\) 50%, transparent\)/);
      assert.doesNotMatch(body, /--hue/);
    }
  }
  assert.equal(glows, 1, 'the light has one gradient');
});

test('the hero cards slide, lean and pulse only for people who allow motion', () => {
  const css = read('css/site.css').replace(/\/\*[\s\S]*?\*\//g, '');
  const blocks = noPreferenceBlocks(css);
  const inside = (index) => blocks.some(([start, end]) => index > start && index < end);
  let moving = 0;
  for (const match of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const [, selector, body] = match;
    if (!/\.hero-card|:target/.test(selector)) continue;
    // Moving: an animation or a transition, or a hover, focus or target state that lifts, grows, turns or fades a card.
    // The fan's resting turn is a still picture, and the label showing on hover isn't motion.
    const state = /:hover|:focus-visible|:target/.test(selector) && !selector.includes('.hero-tag');
    if (/animation\s*:|transition\s*:/.test(body) || (state && /--lift|--s\s*:|--rot\s*:|opacity|filter/.test(body))) {
      moving++;
      assert.ok(inside(match.index), selector.trim());
    }
  }
  assert.ok(moving > 0, 'the cards move somewhere');
});

// Every @media block: its condition and where its braces start and end.
const mediaBlocks = (css) => [...css.matchAll(/@media([^{]*)\{/g)].map((match) => {
  let depth = 0;
  for (let i = match.index + match[0].length - 1; i < css.length; i++) {
    if (css[i] === '{') depth++;
    if (css[i] === '}' && --depth === 0) return { header: match[1], start: match.index, end: i };
  }
  return { header: match[1], start: match.index, end: css.length };
});
const siteCss = () => read('css/site.css').replace(/\/\*[\s\S]*?\*\//g, '');

// The widest headline line in ems of the h1's own font (Instrument Sans 700 at -0.035em), measured in Chromium: the
// AI page's. A headline line with more characters needs measuring again.
const LONGEST_HEADLINE = { characters: 17, em: 8.39 };

test('every headline line fits its column: the h1 grows with the hero text, never past its longest line', () => {
  const css = siteCss();
  assert.match(css, /\.hero-text\s*\{[^}]*container-type:\s*inline-size/, 'the hero text is a size container');
  for (const role of data.ROLES) {
    for (const line of role.headline) assert.ok(line.length <= LONGEST_HEADLINE.characters, `measure "${line}" again`);
  }
  const sized = [...css.matchAll(/(?:^|[}\s])h1\s*\{([^}]*)\}/g)].map(([, body]) => body).filter((body) => /font(-size)?\s*:/.test(body));
  assert.ok(sized.length > 0, 'the h1 has a size');
  for (const body of sized) {
    const cqi = body.match(/([\d.]+)cqi/);
    assert.ok(cqi, `the h1 is sized by its column: ${body.trim()}`);
    assert.ok((Number(cqi[1]) / 100) * LONGEST_HEADLINE.em <= 0.98, 'the longest line fits with room to spare');
  }
});

test('a card lifts on hover only where a pointer can hover, so a tapped card does not stay lifted on a phone', () => {
  const css = siteCss();
  const hoverBlocks = mediaBlocks(css).filter(({ header }) => header.includes('(hover: hover)'));
  let hovers = 0;
  for (const match of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (!/\.hero-card/.test(match[1]) || !/:hover/.test(match[1].replace(/:not\([^)]*\)/g, ''))) continue;
    hovers++;
    assert.ok(hoverBlocks.some(({ start, end }) => match.index > start && match.index < end), match[1].trim());
  }
  assert.ok(hovers > 0, 'the cards answer a hover somewhere');
});

test('on touch screens and narrow ones every card shows its label at its top left, inside the card', () => {
  const css = siteCss();
  const block = mediaBlocks(css).find(({ header }) => header.includes('(max-width: 900px)') && header.includes('(hover: none)'));
  assert.ok(block, 'one block for narrow and touch screens');
  const tag = css.slice(block.start, block.end).match(/\.hero-tag\s*\{([^}]*)\}/);
  assert.ok(tag, 'the label is placed there');
  for (const property of [/top:/, /left:/, /opacity:\s*1/, /max-width:/]) assert.match(tag[1], property);
});

// From 601 to 900 px the stage is one column as wide as the screen. Master's back cards (66 % wide, the left one 26 %
// down) leave no corner of the card area empty, and a card area at most 7.25 tall to 10 wide keeps the whole stage,
// picker and deck bar included, under the header on a 900 x 900 screen. A phone's stage fits its screen anyway, and
// there the wider back cards would cover the left card's label: phones keep the cards and the taller area they had.
test('from 601 to 900 px the back cards fill the card area and the stage fits the screen; phones keep every label clear', () => {
  const css = siteCss();
  const blocks = mediaBlocks(css);
  const rulesIn = ({ start, end }) => [...css.slice(css.indexOf('{', start) + 1, end).matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .map(([, selector, body]) => ({ selectors: selector.split(',').map((s) => s.trim()), body }));
  const bodyOf = (block, selector) => rulesIn(block).filter((rule) => rule.selectors.includes(selector)).map((rule) => rule.body).join(';');
  const ratioOf = (body) => {
    const match = /aspect-ratio:\s*([\d.]+)\s*\/\s*([\d.]+)/.exec(body);
    return match ? Number(match[2]) / Number(match[1]) : NaN;
  };
  const wide = blocks.find(({ header }) => header.trim() === '(min-width: 601px) and (max-width: 900px)');
  assert.ok(wide, 'a block for 601 to 900 px');
  for (const slot of [1, 2]) assert.match(bodyOf(wide, `.hero-card[data-slot="${slot}"]`), /(^|[;\s])width:\s*66%/, `slot ${slot} is 66% wide`);
  assert.match(bodyOf(wide, '.hero-card[data-slot="2"]'), /(^|[;\s])top:\s*26%/, 'the left card sits 26% down');
  assert.ok(ratioOf(bodyOf(wide, '.hero-cards')) <= 0.725, 'the card area is at most 7.25 tall to 10 wide');
  const narrow = blocks.find(({ header, start, end }) => header.trim() === '(max-width: 900px)' && /\.hero-cards\s*\{/.test(css.slice(start, end)));
  assert.ok(narrow && wide.start > narrow.start, 'after the narrow block, so it wins there');
  assert.ok(ratioOf(bodyOf(narrow, '.hero-cards')) >= 0.8, 'phones keep a card area at least 8 tall to 10 wide');
  for (const block of blocks.filter((entry) => entry !== wide)) {
    assert.doesNotMatch(css.slice(block.start, block.end), /\.hero-card\[data-slot="[12]"\][^{]*\{[^}]*(width|top):/, `no other block moves the back cards (${block.header.trim()})`);
  }
});

test('"See project" hides wherever the cards are too narrow for it: up to 1140 px and on touch screens', () => {
  const css = siteCss();
  const block = mediaBlocks(css).find(({ header, start, end }) => {
    const width = header.match(/\(max-width: (\d+)px\)/);
    return width && Number(width[1]) >= 1140 && header.includes('(hover: none)')
      && /\.hero-tag \.go\s*\{[^}]*clip-path:\s*inset\(50%\)/.test(css.slice(start, end));
  });
  assert.ok(block);
});

test('live screens stay still with reduced motion, and nothing plays by itself on Data Saver', () => {
  const source = read('js/live.js');
  assert.match(source, /matchMedia\('\(prefers-reduced-motion: reduce\)'\)/);
  assert.match(source, /saveData/);
  assert.match(read('js/below.js'), /^import '\.\/live\.js';$/m);
});

// [start, end] of every @media (prefers-reduced-motion: no-preference) block, by counting braces.
const noPreferenceBlocks = (css) => {
  const marker = '@media (prefers-reduced-motion: no-preference)';
  const blocks = [];
  for (let start = css.indexOf(marker); start >= 0; start = css.indexOf(marker, start + 1)) {
    let depth = 0;
    for (let i = css.indexOf('{', start); i < css.length; i++) {
      if (css[i] === '{') depth++;
      if (css[i] === '}' && --depth === 0) {
        blocks.push([start, i]);
        break;
      }
    }
  }
  return blocks;
};

test('the live pictures turn and fade only for people who allow motion', () => {
  const css = read('css/site.css');
  const blocks = noPreferenceBlocks(css);
  const inside = (index) => blocks.some(([start, end]) => index > start && index < end);
  for (const match of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const [, selector, body] = match;
    if (/^\s*\.(scene|flat)/.test(selector) && /rotate[XY]\(|transition\s*:/.test(body)) assert.ok(inside(match.index), selector.trim());
  }
});

test('the tilt and its light turn back in the time the live screens count on, so a picture playing by itself rests in time', () => {
  const rules = [...read('css/site.css').matchAll(/\.flat\[data-live="tilt"\][^{]*\{([^}]*)\}/g)].map((match) => match[1]);
  const seconds = rules.flatMap((rule) => [...rule.matchAll(/transition:\s*[\w-]+\s+([\d.]+)s/g)].map((match) => Number(match[1])));
  // The lean (the picture's transform) and the light (its ::after's opacity).
  assert.equal(seconds.length, 2);
  assert.equal(Math.max(...seconds) * 1000, REST_MS.tilt);
});

test("each page's preview picture exists: a 1200 x 630 PNG of at most 300 KB", () => {
  for (const { id } of PAGES) {
    const file = join(ROOT, 'og', `${id}.png`);
    assert.ok(existsSync(file), `og/${id}.png exists`);
    const bytes = readFileSync(file);
    assert.deepEqual(pngSize(bytes), { width: 1200, height: 630 }, `og/${id}.png is 1200 x 630`);
    assert.ok(bytes.length <= 300 * 1024, `og/${id}.png is ${(bytes.length / 1024).toFixed(1)} KB, the limit is 300 KB`);
  }
});

const cardHtml = (id) => read(`tools/og/${id}.html`);

test("each share card shows the name, the headline line by line, the page's label with its colours and its address", () => {
  for (const { id } of PAGES) {
    const body = cardHtml(id).match(/<body>([\s\S]*?)<\/body>/)[1];
    const headline = [...body.match(/<h1>([\s\S]*?)<\/h1>/)[1].matchAll(/<span>([^<]*)<\/span>/g)].map(([, line]) => textOf(line));
    assert.deepEqual(headline, role(id).headline, `${id}: one line per headline item`);
    for (const words of [data.SITE.name, 'frontend developer', role(id).label, pageUrl(id).replace('https://', '')]) {
      assert.ok(textOf(body).includes(words), `${id}: shows ${words}`);
    }
    const dots = [...body.matchAll(/<span class="dot ([a-z]+)"><\/span>/g)].map(([, hue]) => hue);
    assert.deepEqual(dots, id === 'all' ? ['motion', 'shopify', 'email', 'ai'] : [id], `${id}: its colour dots`);
  }
});

test('the share cards stay out of search, follow the page rules and draw with the repo fonts, no gradient or shadow', () => {
  for (const { id } of PAGES) {
    const card = cardHtml(id);
    assert.deepEqual(localRefs(`tools/og/${id}.html`, card), ['css/og.css'], `${id}: links only css/og.css`);
    assert.equal(metaContent(card, 'name', 'robots'), 'noindex', `${id}: noindex`);
    assert.equal(metaContent(card, 'http-equiv', 'Content-Security-Policy'), CSP, `${id}: CSP`);
    assert.ok(!/<script\b|<style\b|\sstyle="|\son[a-z]+=/i.test(card), `${id}: no script, inline style or event handler`);
    assert.ok(!/[\w.%+-]+@[\w.-]+\.[a-z]{2,}/i.test(card), `${id}: no email address`);
  }
  const css = read('css/og.css');
  assert.ok(!/gradient|shadow/i.test(css), 'css/og.css: no gradient or shadow');
  const fonts = [...css.matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/g)].map(([, url]) => url);
  assert.deepEqual(fonts, ['../fonts/instrument-sans-latin.woff2'], 'css/og.css: the repo font');
});

test('nothing is condensed: no font-stretch on the pages, the share cards or the resume', () => {
  for (const path of ['css/site.css', 'css/og.css', 'resume/index.html']) assert.ok(!read(path).includes('font-stretch'), path);
});

test("the old site's files are gone", () => {
  const gone = ['style.css', 'style.css.map', 'style.scss', 'js/app.js', 'js/carousel.js', 'js/jquery-3.4.1.min.js',
    'fontawesome', 'carousel', 'images', 'preloader.gif', 'hero.jpeg', '.DS_Store', 'app-icon/.DS_Store'];
  for (const path of gone) assert.ok(!existsSync(join(ROOT, path)), `${path} is still there`);
});

test('no Markdown file can break the GitHub Pages build', () => {
  const walk = (dir) => readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap((entry) => {
    if (/^[_.]/.test(entry.name) || entry.name === 'node_modules') return [];
    const path = dir ? `${dir}/${entry.name}` : entry.name;
    if (entry.isDirectory()) return walk(path);
    return path.endsWith('.md') ? [path] : [];
  });
  for (const path of walk('')) assert.ok(!/\{\{|\{%/.test(read(path)), `${path} holds a Liquid marker`);
});

const cssBlock = (css, selector) => {
  const start = css.indexOf(`
${selector} {`);
  assert.ok(start >= 0, `${selector} has a rule`);
  return css.slice(start, css.indexOf('}', start));
};

test('the wordmark, the nav, the More than, More work and footer links are at least 48 px to tap', () => {
  const css = read('css/site.css');
  for (const selector of ['.wordmark', '.other a', '.index a', '.site-footer a', '.site-nav a']) {
    const block = cssBlock(css, selector);
    assert.ok(/min-height\s*:\s*48px/.test(block), `${selector} has min-height: 48px`);
    if (['.index a', '.site-footer a', '.site-nav a'].includes(selector)) assert.ok(/min-width\s*:\s*48px/.test(block), `${selector} has min-width: 48px`);
  }
});

test('the sticky header has a plain background before its color-mix one', () => {
  const block = cssBlock(read('css/site.css'), '.site-header');
  const plain = block.search(/background\s*:\s*var\(--paper\)/);
  assert.ok(plain >= 0 && plain < block.indexOf('color-mix'), 'plain background comes first');
});

test('.button never wraps its words', () => {
  assert.ok(/white-space\s*:\s*nowrap/.test(cssBlock(read('css/site.css'), '.button')), '.button has nowrap');
});

test('the More work column headers are hidden visually, never with display: none', () => {
  const css = read('css/site.css');
  assert.ok(!/\.index thead\s*\{[^}]*display\s*:\s*none/.test(css), 'thead is not display: none');
  assert.ok(/\.index thead\s*\{[^}]*clip-path/.test(css), 'thead is visually hidden');
});

test('no page has the old intro line over Work', () => {
  for (const { id } of PAGES) assert.ok(!pageHtml(id).includes('class="work-intro"'), id);
});

test('Read more folds the long text; the line, Built with, the buttons and the note stay in sight', () => {
  for (const { id } of PAGES) {
    for (const markup of spreads(pageHtml(id))) {
      const project = data.PROJECTS[attr(markup.match(/<article[^>]*>/)[0], 'data-project')];
      const fold = markup.match(/<details class="more">([\s\S]*?)<\/details>/);
      assert.ok(fold, `${id}: ${project.name} has Read more`);
      const inside = textOf(fold[1]);
      const outside = textOf(markup.replace(fold[0], ''));
      const summary = textOf(fold[1].match(/<summary>([\s\S]*?)<\/summary>/)[1]);
      assert.ok(summary.startsWith('Read more') && summary.includes(project.name), `${id}: ${project.name} summary names it`);
      if (project.summary !== project.line) assert.ok(inside.includes(textOf(project.summary)), `${id}: ${project.name} summary inside`);
      for (const fact of project.facts) assert.ok(inside.includes(textOf(fact)), `${id}: ${fact} inside`);
      assert.ok(inside.includes('My part') && inside.includes(textOf(project.part)), `${id}: ${project.name} My part inside`);
      assert.ok(outside.includes(textOf(project.line)), `${id}: ${project.name} line outside`);
      assert.ok(!inside.includes('Built with') && outside.includes(textOf(project.builtWith)), `${id}: ${project.name} Built with outside`);
      for (const link of project.links) assert.ok(outside.includes(link.label), `${id}: ${link.label} outside`);
      if (project.note) assert.ok(outside.includes(project.note), `${id}: note outside`);
    }
  }
});

test('How I work folds the review story behind What the review caught', () => {
  for (const { id } of PAGES) {
    const how = pageHtml(id).match(/<section id="how"[\s\S]*?<\/section>/)[0];
    const fold = how.match(/<details class="more"[^>]*>([\s\S]*?)<\/details>/);
    assert.ok(fold, `${id}: a fold`);
    assert.equal(textOf(fold[1].match(/<summary>([\s\S]*?)<\/summary>/)[1]), 'What the review caught', id);
    assert.ok(textOf(fold[1]).includes(textOf(data.HOW.caught)), `${id}: the story inside`);
    const outside = textOf(how.replace(fold[0], ''));
    for (const sentence of data.HOW.sentences) assert.ok(outside.includes(textOf(sentence)), `${id}: ${sentence}`);
  }
});

test('the More work caption is for screen readers only', () => {
  for (const { id } of PAGES) assert.match(pageHtml(id), /<caption class="visually-hidden">/, id);
});

test('the hero says Ben is available, then the headline and one plain lede, the same on every page', () => {
  const LEDE = "I'm Ben Clauser Ringia, a frontend developer with nine years of HTML, CSS and JavaScript, working remote from the Philippines (UTC+8).";
  assert.equal(data.LEDE, LEDE);
  for (const { id } of PAGES) {
    const page = pageHtml(id);
    const hero = page.match(/<section class="hero"[\s\S]*?<\/section>/)?.[0];
    assert.ok(hero, `${id}: the hero band`);
    assert.equal(textOf(hero.match(/<p class="available">([\s\S]*?)<\/p>/)[1]), 'Available now for full-time remote work', `${id}: pill`);
    assert.equal(textOf(hero.match(/<p class="lede">([\s\S]*?)<\/p>/)[1]), LEDE, `${id}: lede`);
    assert.ok(hero.includes('<h1 id="headline">'), `${id}: the headline is in the hero`);
    assert.ok(!page.includes('class="hello"'), `${id}: no hello line`);
  }
});

test('the hero offers See my work and Email me', () => {
  const email = JSON.parse(read('site/contact.json')).email;
  for (const { id } of PAGES) {
    const hero = pageHtml(id).match(/<section class="hero"[\s\S]*?<\/section>/)[0];
    const buttons = [...hero.matchAll(/<a\b[^>]*class="button[^"]*"[^>]*>[\s\S]*?<\/a>/g)].map(([tag]) => tag);
    assert.deepEqual(buttons.map((tag) => textOf(tag)), ['See my work', 'Email me'], id);
    assert.equal(attr(buttons[0], 'href'), '#work', `${id}: See my work`);
    assert.ok(attr(buttons[0], 'class').includes('button--primary'), `${id}: See my work is gold`);
    assert.ok(buttons[0].includes('<path d="M12 5v14"/>'), `${id}: See my work points down`);
    assert.ok(attr(buttons[1], 'href') === `mailto:${email}`, `${id}: Email me writes an email`);
  }
});

test('the picker sits in the hero, its labels alone: no hint, no descriptions', () => {
  for (const { id } of PAGES) {
    const page = pageHtml(id);
    const hero = page.match(/<section class="hero"[\s\S]*?<\/section>/)[0];
    assert.ok(hero.includes('aria-labelledby="lens-title"'), `${id}: the picker is in the hero`);
    assert.ok(!page.includes('lens-hint') && !page.includes('class="what"'), id);
  }
  for (const role of data.ROLES) assert.ok(!('what' in role), `${role.id}: no description`);
});

test('iLivFit is spelled as on the public resume in every page text', () => {
  for (const { id } of PAGES) assert.ok(!pageHtml(id).includes('iLivfit'), `${id}: iLivfit`);
});

test("the start page's description does not claim hand testing", () => {
  assert.ok(!role('all').description.includes('tested by hand'));
});

test('the More work table has no colour dot on its kinds', () => {
  const css = read('css/site.css');
  assert.ok(!css.includes('.index .tag::before'), 'no .index .tag::before');
  for (const { id } of PAGES) assert.ok(!pageHtml(id).includes(`class="tag" data-hue`), `${id}: tag with a hue`);
});

test('the facts lists use plain bullets, not coloured squares', () => {
  const css = read('css/site.css');
  assert.ok(!css.includes('.facts li::before'), 'no .facts li::before');
  assert.ok(css.includes('.facts li::marker'), 'a .facts li::marker rule');
  assert.ok(/\.facts \{[^}]*list-style: disc/.test(css), '.facts uses disc bullets');
});

test('the More than links balance their lines', () => {
  const css = read('css/site.css');
  const start = css.indexOf('\n.other a {');
  assert.ok(css.slice(start, css.indexOf('}', start)).includes('text-wrap: balance'));
});

const OLD_PURPLE = ['#f3f1f9', '#1b1530', '#4b4565', '#dad5ea', '#7647d6', '#160f2b', '#d9d4ea', '#bdb6d6', '#3a3352',
  'rgba(118, 71, 214', 'rgba(27, 21, 48', 'rgba(22, 15, 43', '234 228 250', '238 230 252', '236 231 252',
  '40 30 80', '60 40 90', '44 36 84'];
test('no purple is left: none of the old purple values in the stylesheets or the resume page', () => {
  for (const path of ['css/site.css', 'css/og.css', 'resume/index.html']) {
    const text = read(path).toLowerCase();
    for (const value of OLD_PURPLE) assert.ok(!text.includes(value), `${path}: ${value}`);
  }
});

test('every text colour made from a hue reads at 4.5:1 on the paper and on white', () => {
  const css = read('css/site.css');
  const token = (name) => css.match(new RegExp(`--${name}:\\s*(#[0-9a-f]{6})`, 'i'))?.[1];
  const [paper, ink, ink2] = ['paper', 'ink', 'ink-2'].map(token);
  for (const value of [paper, ink, ink2]) assert.ok(value, 'a token is missing from :root');
  const summary = css.slice(css.indexOf('.more > summary {'), css.indexOf('}', css.indexOf('.more > summary {')));
  assert.ok(summary.includes('color: color-mix(in oklab, var(--hue, var(--ink)) 70%, var(--ink))'));
  const ratio = (a, b) => contrast(a, hexToRgb(b));
  for (const hue of ['motion', 'shopify', 'email', 'ai']) {
    const text = mixOklab(token(hue), ink, 0.7);
    assert.ok(ratio(text, paper) >= 4.5, `${hue} on the paper`);
    assert.ok(ratio(text, '#ffffff') >= 4.5, `${hue} on white`);
  }
  assert.ok(ratio(hexToRgb(ink2), paper) >= 4.5, 'ink-2 on the paper');
  for (const light of ['#d6d4cf', '#b3b0aa']) assert.ok(ratio(hexToRgb(light), ink) >= 4.5, `${light} on the ink`);
});

const heroOf = (page) => page.match(/<section class="hero"[\s\S]*?<\/section>/)[0];

test('the stage holds the picker, the three cards and the deck bar, in that order', () => {
  for (const { id } of PAGES) {
    const hero = heroOf(pageHtml(id));
    const at = ['class="hero-stage"', 'aria-labelledby="lens-title"', 'class="hero-cards"', 'class="hero-deck"'].map((needle) => hero.indexOf(needle));
    assert.ok(at.every((n) => n >= 0) && at.every((n, i) => i === 0 || n > at[i - 1]), `${id}: stage order ${at}`);
    const picker = hero.match(/<nav\b[^>]*aria-labelledby="lens-title"[^>]*>([\s\S]*?)<\/nav>/)[1];
    const links = [...picker.matchAll(/<a\b[^>]*>[\s\S]*?<\/a>/g)].map(([markup]) => markup);
    assert.deepEqual(links.map((markup) => textOf(markup)), data.ROLES.map((r) => r.tab), `${id}: tabs`);
    const pills = links.filter((markup) => markup.includes('class="lens-pill"'));
    assert.equal(pills.length, 1, `${id}: one pill`);
    assert.ok(pills[0].includes('aria-current="page"'), `${id}: the pill is in the current link`);
  }
});

test('each hero card names its project, its slot and what it plays', () => {
  for (const { id } of PAGES) {
    const page = pageHtml(id);
    const cards = heroCardLinks(page);
    heroCards(id, data.ROLES).forEach(({ projectId }, i) => {
      const tag = cards[i].match(/<a\b[^>]*>/)[0];
      const live = heroLive(data.PROJECTS[projectId].picture);
      assert.equal(attr(tag, 'data-project'), projectId, `${id}: card ${i} project`);
      assert.equal(attr(tag, 'data-slot'), String(i), `${id}: card ${i} slot`);
      assert.equal(attr(tag, 'data-deck'), live.live, `${id}: card ${i} kind`);
      assert.equal(textOf(attr(tag, 'data-name') ?? ''), briefName(data.PROJECTS[projectId].name), `${id}: card ${i} brief name`);
      assert.equal(attr(tag, 'data-live-src'), live.src ? rootHref(id, live.src) : undefined, `${id}: card ${i} file`);
      assert.ok(!/\sdata-live=/.test(tag), `${id}: card ${i} has no data-live`);
    });
  }
});

test('the deck bar names the front card and hides its controls until the script shows them', () => {
  for (const { id } of PAGES) {
    const hero = heroOf(pageHtml(id));
    const front = heroCards(id, data.ROLES)[0].projectId;
    const deck = hero.match(/<div class="hero-deck">([\s\S]*?)<\/div>/)[1];
    const now = deck.match(/<p class="hero-now">([\s\S]*?)<\/p>/)[1];
    assert.equal(textOf(now.match(/<strong>([\s\S]*?)<\/strong>/)[1]), briefName(data.PROJECTS[front].name), `${id}: now showing`);
    assert.equal(attr(now.match(/<a\b[^>]*>/)[0], 'href'), `#project-${front}`, `${id}: now link`);
    assert.ok(/<span class="hero-dots"[^>]*\shidden/.test(deck), `${id}: dots hidden`);
    const button = deck.match(/<button class="hero-pause"[^>]*>([\s\S]*?)<\/button>/);
    assert.ok(/\shidden/.test(button[0]) && !button[0].includes('aria-pressed'), `${id}: pause hidden, no aria-pressed`);
    assert.equal(textOf(button[1]), 'Pause motion', id);
  }
});

test('the hero ends with the fact row', () => {
  for (const { id } of PAGES) {
    const facts = heroOf(pageHtml(id)).match(/<ul class="wrap hero-facts">([\s\S]*?)<\/ul>/)[1];
    const items = [...facts.matchAll(/<li><strong>([\s\S]*?)<\/strong> <span>([\s\S]*?)<\/span><\/li>/g)].map((m) => [textOf(m[1]), textOf(m[2])]);
    assert.deepEqual(items, data.HERO_FACTS.map(([a, b]) => [a, b]), id);
  }
});

test("the hero's light is decorative", () => {
  for (const { id } of PAGES) {
    const hero = heroOf(pageHtml(id));
    assert.ok(hero.startsWith('<section class="hero" aria-labelledby="headline">\n      <div class="hero-glow" aria-hidden="true"></div>'), id);
  }
});

test("the stage's controls are 48 px to tap", () => {
  const css = read('css/site.css').replace(/\/\*[\s\S]*?\*\//g, '');
  for (const selector of ['.lens a', '.hero-pause', '.hero-now a']) {
    const found = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].some(([, sel, body]) =>
      sel.split(',').some((s) => s.trim() === selector) && /min-height:\s*48px/.test(body));
    assert.ok(found, `${selector} sets min-height: 48px`);
  }
});

test('the picker track scrolls at every width and fades its ends only where the stage is too narrow for five tabs', () => {
  const css = read('css/site.css').replace(/\/\*[\s\S]*?\*\//g, '');
  const top = css.replace(/@(media|container)[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '');
  assert.ok(/\.hero \.lens-options\s*\{[^}]*overflow-x:\s*auto/.test(top), 'the track scrolls at every width');
  assert.ok(!/\.hero \.lens-options\s*\{[^}]*mask-image/.test(top), 'no fade where the tabs fit');
  assert.ok(/@container \(max-width: \d+px\)\s*\{\s*\.hero \.lens-options\s*\{[^}]*mask-image/.test(css), 'the fade is tied to the stage width');
  assert.ok(/\.hero-stage\s*\{[^}]*container-type:\s*inline-size/.test(css), 'the stage is the container');
});

test('the current tab, white on its white pill, has a dark focus ring; the fade keeps clear of a focused tab', () => {
  const css = read('css/site.css').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.ok(/\.lens a\[aria-current="page"\]:focus-visible\s*\{[^}]*outline-color:\s*var\(--ink\)/.test(css), 'dark ring on the pill');
  assert.ok(/\.hero \.lens-options\s*\{[^}]*scroll-padding-inline:\s*18px[^}]*mask-image:[^}]*18px/.test(css), 'the fade is 18px and scroll padding matches');
});

test('every hero card has its own view transition name, one per project', () => {
  const css = read('css/site.css');
  for (const id of Object.keys(data.PROJECTS)) {
    assert.match(css, new RegExp(`\\.hero-card\\[data-project="${id}"\\]\\s*\\{\\s*view-transition-name:\\s*card-${id};`), id);
  }
  const names = new Set([...css.matchAll(/view-transition-name:\s*([\w-]+)/g)].map((match) => match[1]));
  const expected = new Set(['headline', 'lens-pill', 'none', ...data.ROLES.map((r) => `tab-${r.id}`), ...Object.keys(data.PROJECTS).map((id) => `card-${id}`)]);
  assert.deepEqual(names, expected);
});

test('the pill slides and new cards deal in only for people who allow motion', () => {
  const css = read('css/site.css');
  const blocks = noPreferenceBlocks(css);
  const inside = (index) => blocks.some(([start, end]) => index > start && index < end);
  for (const match of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const [, selector, body] = match;
    // The reduced-motion block's own `(*)` rules switch every transition animation off.
    if (/::view-transition-(group|old|new)\((?!\*\))/.test(selector) || /::view-transition-(group|old|new)\(\*\.hero-card\)/.test(selector)) {
      assert.ok(inside(match.index), selector.trim());
    }
  }
  assert.match(css, /::view-transition-new\(\*\.hero-card\):only-child\s*\{[^}]*animation:/);
  assert.match(css, /::view-transition-old\(\*\.hero-card\):only-child\s*\{[^}]*animation:/);
});

// The cards' first-load deal-in would run under the slide a tab starts and leave each card's live picture empty. A
// classic script in the head (it blocks the first frame, so it is listening before pagereveal; a module can be late)
// marks a page that arrives by a slide, and there the deal-in is off.
test('a page that arrives by a slide skips the first-load deal-in, so its cards slide whole', () => {
  for (const { id } of PAGES) {
    const head = pageHtml(id).match(/<head>([\s\S]*?)<\/head>/)[1];
    const tag = head.match(/<script\b[^>]*\ssrc="[^"]*js\/arrive\.js"[^>]*><\/script>/)?.[0];
    assert.ok(tag, `${id}: js/arrive.js in the head`);
    assert.equal(attr(tag, 'src'), rootHref(id, 'js/arrive.js'), `${id}: its path`);
    assert.ok(!/\s(type|defer|async)\b/.test(tag), `${id}: a classic script that blocks the first frame`);
    const sheet = head.search(/<link rel="stylesheet"/);
    assert.ok(sheet >= 0 && head.indexOf(tag) > sheet, `${id}: after the stylesheet`);
  }
  const source = read('js/arrive.js');
  assert.match(source, /addEventListener\('pagereveal', \(event\) => \{\s*if \(event\.viewTransition\) document\.documentElement\.classList\.add\('is-arriving'\);\s*\}\);/);
  assert.doesNotMatch(source, /^\s*(import|export)\b/m, 'no module syntax');
  const css = siteCss();
  const deal = /(?:^|[}\s])\.hero-card\s*\{[^}]*animation:\s*hero-deal\b/.exec(css);
  const off = /\.is-arriving \.hero-card\s*\{\s*animation:\s*none;?\s*\}/.exec(css);
  assert.ok(deal && off, 'the deal-in, and the rule that turns it off');
  assert.ok(off.index > deal.index, 'the rule comes after the deal-in');
  const blocks = noPreferenceBlocks(css);
  assert.ok(blocks.some(([start, end]) => off.index > start && off.index < end), 'in a no-preference block');
});

test('each tab label is its own layer after the pill, and the track hands its names back where it scrolls', () => {
  for (const { id } of PAGES) {
    const picker = pageHtml(id).match(/<nav\b[^>]*aria-labelledby="lens-title"[^>]*>([\s\S]*?)<\/nav>/)[1];
    const current = picker.match(/<a\b[^>]*aria-current="page"[^>]*>[\s\S]*?<\/a>/)[0];
    assert.ok(current.indexOf('class="lens-pill"') >= 0 && current.indexOf('class="lens-label"') > current.indexOf('class="lens-pill"'), `${id}: label after pill`);
    assert.equal(picker.match(/class="lens-label"/g).length, data.ROLES.length, `${id}: a label in every tab`);
  }
  const css = read('css/site.css');
  for (const { id } of data.ROLES) {
    assert.match(css, new RegExp(`\\.lens a\\[data-hue="${id}"\\] \\.lens-label\\s*\\{\\s*view-transition-name:\\s*tab-${id};`), id);
  }
  const rule = css.match(/@container \(max-width: 490px\)\s*\{\s*\.lens-pill,[^{]*\.lens-label\s*\{\s*view-transition-name:\s*none;/);
  assert.ok(rule, 'the none rule for pill and labels sits in the 490px container query');
  const blocks = noPreferenceBlocks(css);
  assert.ok(blocks.some(([start, end]) => rule.index > start && rule.index < end), 'and in the no-preference block');
});

// js/deck.js without its comments, so a word in a comment proves nothing.
const deckSource = () => read('js/deck.js').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/.*$/gm, '');

// A tap leaves :hover stuck on a phone, and the deck ignores touch leave events: trusted, a tab tapped before Back would
// hold the deck for the rest of the visit. Only a pointer that really hovers may say it rests on the stage.
test('the deck trusts :hover only for a pointer that hovers', () => {
  const source = deckSource();
  const gate = /const (\w+) = matchMedia\('\(hover: hover\) and \(pointer: fine\)'\);/.exec(source)?.[1];
  assert.ok(gate, 'a hover-capable fine-pointer media query');
  const reads = [...source.matchAll(/[^\n;]*\.matches\(':hover'\)/g)].map(([line]) => line);
  assert.ok(reads.length > 0, 'the deck reads :hover');
  for (const line of reads) assert.match(line, new RegExp(`\\b${gate}\\.matches && \\w+\\.matches\\(':hover'\\)`), line.trim());
});

test('the deck runs only for people who allow motion and never on Data Saver', () => {
  const source = deckSource();
  for (const name of ['deckAllowed', 'deckRuns', 'nextOrder', 'readPaused', 'TURN_MS']) {
    assert.match(source, new RegExp(`import \\{[^}]*\\b${name}\\b[^}]*\\} from '\\./hero-rules\\.js';`), name);
  }
  assert.match(source, /matchMedia\('\(prefers-reduced-motion: reduce\)'\)/);
  assert.match(source, /navigator\.connection\?\.saveData/);
  // Blocked storage throws: sessionStorage is read only through readPaused, which catches, and written only in a try.
  const uses = source.match(/sessionStorage/g)?.length ?? 0;
  const reads = source.match(/readPaused\(\(key\) => sessionStorage\.getItem\(key\)\)/g)?.length ?? 0;
  const writes = source.match(/try \{\s*sessionStorage\.setItem\(PAUSE_KEY, [^;]*\);\s*\} catch/g)?.length ?? 0;
  assert.ok(reads === 1 && writes === 1, `read ${reads}, guarded writes ${writes}`);
  assert.equal(uses, reads + writes, 'no other use of sessionStorage');
  assert.match(read('js/site.js'), /^import '\.\/deck\.js';$/m);
  assert.ok(read('js/site.js').indexOf("import './deck.js';") > read('js/site.js').indexOf("import './hero.js';"), 'after hero.js');
});

test('the deck never moves the cards in the markup', () => {
  const source = deckSource();
  assert.match(source, /dataset\.slot\s*=/);
  for (const move of ['insertBefore', 'prepend(', '.before(', '.after(', 'replaceChildren', 'insertAdjacent']) {
    assert.ok(!source.includes(move), move);
  }
});

test("the deck's pause is a real button whose label says what it will do", () => {
  const source = deckSource();
  assert.match(source, /import \{[^}]*\bpauseLabel\b[^}]*\} from '\.\/hero-rules\.js';/);
  assert.match(source, /\.textContent = pauseLabel\(paused\)/);
  assert.doesNotMatch(source, /aria-pressed|ariaPressed/);
});

test('the dots fill only for people who allow motion', () => {
  const css = siteCss();
  const blocks = noPreferenceBlocks(css);
  const inside = (index) => blocks.some(([start, end]) => index > start && index < end);
  let fills = 0;
  for (const match of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const [, selector, body] = match;
    if (!/\.hero-dots/.test(selector) || !/animation/.test(body)) continue;
    assert.ok(inside(match.index), selector.trim());
    if (/animation:\s*hero-dot var\(--turn\)/.test(body)) fills++;
  }
  assert.equal(fills, 1, 'the dot in front fills over the turn');
  assert.match(css, /\.hero-stage:not\(\.is-turning\) \.hero-dots i\.is-now::before\s*\{[^}]*animation-play-state:\s*paused/);
  assert.match(css, /\.hero-dots i\.is-done::before\s*\{/);
  assert.match(css, /@keyframes hero-dot\b/);
});

// The rules, outside any @media or @container block, whose selector list holds `selector` exactly.
const topRules = (css, selector) => {
  const top = css.replace(/@(media|container)[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '');
  return [...top.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .filter(([, sel]) => sel.split(',').some((part) => part.trim() === selector))
    .map(([, , body]) => body);
};

test('the deck bar is two rows: the now-line across, then the dots at the left and Pause at the right', () => {
  const css = siteCss();
  assert.ok(topRules(css, '.hero-deck').some((body) => /display:\s*grid/.test(body)), 'the bar is a grid');
  assert.match(topRules(css, '.hero-now').join(';'), /grid-area:\s*1 \/ 1 \/ 2 \/ 3\b/, 'the now-line has row 1 to itself');
  assert.match(topRules(css, '.hero-dots').join(';'), /grid-area:\s*2 \/ 1\b/, 'the dots start row 2');
  const pause = topRules(css, '.hero-pause').join(';');
  assert.match(pause, /grid-(area|row):\s*2\b/, 'Pause sits on row 2');
  assert.match(pause, /justify-self:\s*end/, 'at the right');
  assert.match(pause, /min-height:\s*48px/);
});

// On a narrow stage the lead ("Now showing") drops first and the kind stays: two cards of one project in a row (One More
// Pack on /motion/ and /email/) then still read differently. The kind drops only where the name, the kind and See project
// can't share the line; a 390 px phone's stage holds 20rem, so it keeps the kind.
test('See project is never clipped: only the name ellipsizes, the lead drops on a narrow stage and the kind only on a narrower one', () => {
  const css = siteCss();
  const now = topRules(css, '.hero-now').join(';');
  assert.doesNotMatch(now, /overflow\s*:|text-overflow/, 'the now-line clips nothing');
  assert.match(topRules(css, '.hero-now a').join(';'), /flex:\s*none/, 'the link never shrinks');
  // Its focus ring is drawn inside it (Pause's row sits right under it), so side padding keeps the ring off the words.
  assert.match(topRules(css, '.hero-now a').join(';'), /padding:\s*0 6px/, 'room inside the link for its ring');
  assert.match(topRules(css, '.hero-now strong').join(';'), /min-width:\s*0[^}]*overflow:\s*hidden[^}]*text-overflow:\s*ellipsis|text-overflow:\s*ellipsis/, 'the name ellipsizes');
  const ellipsized = [...css.matchAll(/([^{}]+)\{([^{}]*text-overflow[^{}]*)\}/g)].map(([, sel]) => sel.trim()).filter((sel) => sel.includes('hero-now'));
  assert.deepEqual(ellipsized, ['.hero-now strong'], 'nothing else in the now-line ellipsizes');
  const dropsAt = (piece) => Number(new RegExp(`@container \\(max-width: ([\\d.]+)rem\\)\\s*\\{[^}]*\\.hero-now-${piece}[^{]*\\{\\s*display:\\s*none`).exec(css)?.[1]);
  const lead = dropsAt('lead');
  const kind = dropsAt('kind');
  assert.ok(lead > 0 && kind > 0, 'the lead and the kind each drop on a narrow stage');
  assert.ok(lead > kind, `the lead drops first (up to ${lead}rem), the kind only on a narrower stage (up to ${kind}rem)`);
  assert.ok(kind < 20, `a 390 px phone (a 20rem stage) keeps the kind, which drops up to ${kind}rem`);
  for (const { header, start, end } of mediaBlocks(css)) {
    assert.ok(!/hero-now-(lead|kind)/.test(css.slice(start, end)), `the lead and kind follow the stage, not the screen (${header.trim()})`);
  }
});

test('the bar keeps room for Pause\'s row wherever the deck can run, so nothing moves when it shows', () => {
  const css = siteCss();
  const block = mediaBlocks(css).find(({ header }) => /\(scripting: enabled\)/.test(header) && /\(prefers-reduced-motion: no-preference\)/.test(header));
  assert.ok(block, 'a scripting-enabled, no-preference block');
  const body = css.slice(block.start, block.end);
  assert.match(body, /\.hero-deck\s*\{[^}]*grid-template-rows:\s*auto minmax\(48px, auto\)/);
});

// At 1440 x 900 the fact row sits right above the fold; the running deck's second row (48 px) must not push it down.
test('where the deck runs, the stage pays for Pause\'s row itself, so the fact row stays in the first screen', () => {
  const css = siteCss();
  const block = mediaBlocks(css).find(({ header }) => /\(scripting: enabled\)/.test(header) && /\(prefers-reduced-motion: no-preference\)/.test(header));
  const running = css.slice(block.start, block.end);
  const clampMax = (body) => Number(/height:\s*clamp\(\s*\d+px,[^,()]*,\s*(\d+)px\)/.exec(body)?.[1]);
  const padTop = (body) => Number(/padding-top:\s*(\d+)px/.exec(body)?.[1]);
  const ruleIn = (text, selector) => new RegExp(`(?:^|[}\\s])${selector.replace('.', '\\.')}\\s*\\{([^}]*)\\}`).exec(text)?.[1] ?? '';
  const stillCards = clampMax(topRules(css, '.hero-cards').join(';'));
  const runCards = clampMax(ruleIn(running, '.hero-cards'));
  const stillPad = padTop(topRules(css, '.hero-deck').join(';'));
  const runPad = padTop(ruleIn(running, '.hero-deck'));
  assert.ok(stillCards && runCards && stillPad >= 0 && runPad >= 0, 'both card areas and both bar paddings are set');
  assert.ok((stillCards - runCards) + (stillPad - runPad) >= 48, `the running deck gives back ${(stillCards - runCards) + (stillPad - runPad)} px of 48`);
});
