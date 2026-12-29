import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { html, raw, escapeHtml, safeUrl } from '../site/html.mjs';
import { pagePath, pageUrl, hrefTo, rootHref, othersFor, sceneFiles, SHELF, shelfOrder, shelfTile, shelfDesk, shelfHref, briefName, heroLive } from '../site/rules.mjs';
import { oldLinkTarget } from '../js/old-links.js';
import {
  PHONE_LAG, VIEW_DELAY, VIEW_MS, arrivedAt, autoPlays, intentWait, pointingAt, tiltFor, tourDuration, viewRestAt,
  viewTourDuration, visibleAction,
} from '../js/live-rules.js';
import {
  PAUSE_KEY, SHELF_MS, deckAllowed, deckRuns, pauseLabel, readPaused, spotTourMs, spotlightSlots,
} from '../js/hero-rules.js';
import { parseContact } from '../site/contact.mjs';
import { ICONS, icon } from '../site/icons.mjs';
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
  { id: 'all', featured: ['triage', 'kyc', 'game', 'foofash', 'landing', 'kiln'] }, { id: 'motion', featured: ['landing', 'game'] },
  { id: 'shopify', featured: ['foofash', 'devStore', 'testemp'] }, { id: 'email', featured: ['kiln', 'ompEmail'] },
  { id: 'ai', featured: ['kyc', 'game', 'fish', 'ilivfit'] },
  { id: 'automation', featured: ['triage'] },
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
    { roleId: 'motion', projectId: 'landing' }, { roleId: 'shopify', projectId: 'foofash' }, { roleId: 'ai', projectId: 'kyc' }, { roleId: 'automation', projectId: 'triage' }]);
  assert.deepEqual(othersFor('motion', FEATURED), [
    { roleId: 'shopify', projectId: 'foofash' }, { roleId: 'email', projectId: 'kiln' }, { roleId: 'ai', projectId: 'kyc' }, { roleId: 'automation', projectId: 'triage' }]);
  assert.deepEqual(othersFor('all', FEATURED), []);
});
test('a tour runs 0.75 s a screen, between 4 and 6 s, and not at all for a page that fits', () => {
  assert.equal(tourDuration(0, 500), 0);
  assert.equal(tourDuration(1, 500), 0);
  assert.equal(tourDuration(500, 500), 4000);
  assert.equal(tourDuration(3000, 500), 4500);
  assert.equal(tourDuration(20000, 500), 6000);
  assert.equal(tourDuration(3000, 0), 0);
});

test('a picture plays once the pointer has rested on it 150 ms and the page has not scrolled for 150 ms', () => {
  assert.equal(intentWait(0, Infinity), 150);
  assert.equal(intentWait(150, Infinity), 0);
  assert.equal(intentWait(400, 1000), 0);
  assert.equal(intentWait(200, 40), 110);
  assert.equal(intentWait(60, 100), 90);
});

test('a picture on screen plays by itself once it has been there 400 ms and the page has been still as long', () => {
  assert.equal(VIEW_DELAY, 400);
  assert.equal(intentWait(0, Infinity, VIEW_DELAY), 400);
  assert.equal(intentWait(400, 1000, VIEW_DELAY), 0);
  assert.equal(intentWait(1000, 100, VIEW_DELAY), 300);
});

test('a pointer points at a picture only once it has moved since the page last scrolled', () => {
  // A picture that slid under a still pointer as the page scrolled.
  assert.equal(pointingAt({ pointed: true, movedAt: 900, lastScroll: 1000 }), false);
  assert.equal(pointingAt({ pointed: true, movedAt: 1100, lastScroll: 1000 }), true);
  assert.equal(pointingAt({ pointed: false, movedAt: 1100, lastScroll: 1000 }), false);
  // Nothing has moved or scrolled yet.
  assert.equal(pointingAt({ pointed: true, movedAt: -Infinity, lastScroll: -Infinity }), false);
  assert.equal(pointingAt({ pointed: true, movedAt: 50, lastScroll: -Infinity }), true);
});

test('the pointer wait counts from the pointer arriving, and on a picture playing by itself from it stopping', () => {
  // The page still: from when the pointer came onto the picture, moving or not.
  assert.equal(arrivedAt({ enteredAt: 1000, wokeAt: 100, movedAt: 1100, lastScroll: -Infinity, selfPlaying: false }), 1000);
  // A picture that slid under a still pointer: nothing until the pointer moves...
  assert.equal(arrivedAt({ enteredAt: 1000, wokeAt: 100, movedAt: 500, lastScroll: 990, selfPlaying: false }), null);
  // ...then from its first move.
  assert.equal(arrivedAt({ enteredAt: 1000, wokeAt: 1300, movedAt: 1350, lastScroll: 990, selfPlaying: false }), 1300);
  // A pointer passing over a picture playing by itself doesn't take it over: it has to stop on it.
  assert.equal(arrivedAt({ enteredAt: 1000, wokeAt: 100, movedAt: 1400, lastScroll: -Infinity, selfPlaying: true }), 1400);
  assert.equal(arrivedAt({ enteredAt: 1000, wokeAt: 100, movedAt: 500, lastScroll: 990, selfPlaying: true }), null);
});

test('a picture that plays by itself is back at rest by 4.8 s, its phone screen included', () => {
  // 0.2 s inside the 5 s, for a timer that fires late or a frame that lands late.
  assert.equal(VIEW_MS, 4800);
  const kinds = ['tour', 'views', 'clip', 'tilt'];
  const restAt = Object.fromEntries(kinds.map((kind) => [kind, viewRestAt(kind)]));
  assert.deepEqual(restAt, { tour: 4150, views: 4420, clip: 4500, tilt: 4550 });
  // A long page's tour is quicker, so the phone's, a little behind, is down before the way back.
  assert.equal(viewTourDuration(20000, 500), 4000);
  assert.ok(viewTourDuration(20000, 500) + PHONE_LAG <= viewRestAt('tour'));
  assert.equal(viewTourDuration(500, 500), 4000);
  assert.equal(viewTourDuration(0, 500), 0);
});

test('a big picture plays at 75% on screen and rests under 35%', () => {
  assert.equal(visibleAction(1), 'play');
  assert.equal(visibleAction(0.75), 'play');
  assert.equal(visibleAction(0.5), null);
  assert.equal(visibleAction(0.35), null);
  assert.equal(visibleAction(0.34), 'rest');
  assert.equal(visibleAction(0), 'rest');
});

test('a big picture plays by itself on a computer or a phone, never with Data Saver or reduced motion', () => {
  const big = { saveData: false, reducedMotion: false, big: true };
  assert.equal(autoPlays(big), true);
  for (const change of [{ saveData: true }, { reducedMotion: true }, { big: false }]) {
    assert.equal(autoPlays({ ...big, ...change }), false, JSON.stringify(change));
  }
});

test('the tilt leans toward the pointer, 14 degrees across and 10 up and down, with the light under it', () => {
  const box = { left: 100, top: 50, width: 400, height: 200 };
  assert.deepEqual(tiltFor(300, 150, box), { rx: '0.00deg', ry: '0.00deg', lx: '50.0%', ly: '50.0%' });
  assert.deepEqual(tiltFor(500, 50, box), { rx: '5.00deg', ry: '7.00deg', lx: '100.0%', ly: '0.0%' });
  assert.deepEqual(tiltFor(900, 900, box), { rx: '-5.00deg', ry: '7.00deg', lx: '100.0%', ly: '100.0%' });
  assert.deepEqual(tiltFor(10, 10, { left: 0, top: 0, width: 0, height: 0 }), { rx: '0.00deg', ry: '0.00deg', lx: '50.0%', ly: '50.0%' });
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
const pictureFiles = ({ picture }) => (picture.scene
  ? Object.values(sceneFiles(picture.scene, picture.live)).flatMap(({ src, small, live }) => [src, small, live])
  : [picture.src, picture.small?.src, picture.clip].filter(Boolean));

test('the six pages, in picker order', () => {
  assert.deepEqual(ROLES.map((role) => role.id), ['all', 'motion', 'shopify', 'email', 'ai', 'automation']);
});
test('each page features the projects the design names, in order', () => {
  assert.deepEqual(ROLES.map(({ id, featured }) => ({ id, featured })), FEATURED);
});
test("every picture has alt text; a flat one is in img/ with its real size", () => {
  for (const [id, { picture }] of Object.entries(PROJECTS)) {
    assert.notEqual(picture.alt.trim(), '', id);
    if (picture.scene) continue;
    assert.deepEqual(sizeOf(picture.src), { width: picture.width, height: picture.height }, id);
    if (!picture.small) continue;
    assert.deepEqual(sizeOf(picture.small.src), { width: picture.small.width, height: picture.small.height }, `${id} small`);
  }
});
test('every flat picture is a wide screenshot of the work, never a logo (scenes are drawn 1200:675)', () => {
  for (const [id, { picture }] of Object.entries(PROJECTS)) {
    if (picture.scene) continue;
    assert.ok(picture.width / picture.height >= 1.7, `${id}: ${picture.width} x ${picture.height} is not a wide screenshot`);
    if (picture.small) assert.ok(picture.small.width / picture.small.height >= 1.7, `${id} small: not a wide screenshot`);
  }
});
test("sceneFiles names each screen's still, small still and moving part", () => {
  assert.deepEqual(sceneFiles('foofash', 'tour'), {
    desk: { src: 'img/scenes/foofash-desk.webp', small: 'img/scenes/foofash-desk-400.webp', width: 800, height: 505, smallWidth: 400, live: 'img/scenes/foofash-desk-tour.webp' },
    phone: { src: 'img/scenes/foofash-phone.webp', small: 'img/scenes/foofash-phone-150.webp', width: 300, height: 649, smallWidth: 150, live: 'img/scenes/foofash-phone-tour.webp' },
  });
  assert.equal(sceneFiles('fish', 'views').phone.live, 'img/scenes/fish-phone-2.webp');
  assert.equal(sceneFiles('landing', 'clip').desk.live, 'video/landing-desk.mp4');
  assert.throws(() => sceneFiles('fish', 'spin'), /Unknown live kind: "spin"/);
});

test("each project moves as the spec's table says", () => {
  const moves = Object.fromEntries(Object.entries(PROJECTS).map(([id, { picture }]) => [id, `${picture.scene ? 'scene' : 'flat'} ${picture.live}`]));
  assert.deepEqual(moves, {
    kyc: 'scene tour', landing: 'scene clip', kiln: 'scene tour', ompEmail: 'scene tour', foofash: 'scene tour',
    devStore: 'flat tilt', testemp: 'scene tour', game: 'flat clip', fish: 'scene views', ilivfit: 'scene tour', triage: 'scene views',
  });
});

test('every still, picture and clip the data names is in the repo', () => {
  for (const [id, project] of Object.entries(PROJECTS)) {
    for (const file of pictureFiles(project)) assert.ok(existsSync(join(ROOT, file)), `${id}: ${file}`);
  }
});

test('every project the More than section can pick has a scene or a small picture, and a one-line summary', () => {
  for (const role of ROLES) {
    for (const { projectId } of othersFor(role.id, ROLES)) {
      assert.ok(PROJECTS[projectId].picture.scene || PROJECTS[projectId].picture.small, projectId);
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
  for (const project of Object.values(PROJECTS)) urls.push(...project.links.map((link) => link.href), ...pictureFiles(project));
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

test('every link in the data names a known icon, and an unknown icon is refused', () => {
  for (const [id, project] of Object.entries(data.PROJECTS)) {
    for (const link of project.links) assert.ok(Object.hasOwn(ICONS, link.icon), `${id}: ${link.label} has icon ${link.icon}`);
  }
  assert.throws(() => icon('nope'), /Unknown icon: "nope"/);
  assert.match(String(icon('mail')), /^<svg\b[^>]*aria-hidden="true"[^>]*focusable="false"/);
});

test('every featured project has its short line', () => {
  for (const role of ROLES) {
    for (const id of role.featured) assert.notEqual((PROJECTS[id].line || '').trim(), '', `${role.id}: ${id}`);
  }
});

test("the shelf is the base order turned so the page's lead project stands centre", () => {
  assert.deepEqual(SHELF, ['ilivfit', 'ompEmail', 'kiln', 'game', 'kyc', 'foofash', 'landing', 'fish', 'triage']);
  const shelves = Object.fromEntries(data.ROLES.map((role) => [role.id, shelfOrder(role.id, data.ROLES)]));
  // Every page shows all nine, each page's lead at slot 4, and neighbours stay neighbours (a turn, not a shuffle).
  for (const [id, shelf] of Object.entries(shelves)) {
    assert.deepEqual([...shelf].sort(), [...SHELF].sort(), `${id}: all nine projects`);
    const lead = data.ROLES.find((role) => role.id === id).featured[0];
    assert.equal(shelf[4], lead, `${id}: the lead stands centre`);
  }
  assert.deepEqual(shelves.all, ['kyc', 'foofash', 'landing', 'fish', 'triage', 'ilivfit', 'ompEmail', 'kiln', 'game']);
  assert.deepEqual(shelves.motion, ['kiln', 'game', 'kyc', 'foofash', 'landing', 'fish', 'triage', 'ilivfit', 'ompEmail']);
  assert.deepEqual(shelves.email, ['fish', 'triage', 'ilivfit', 'ompEmail', 'kiln', 'game', 'kyc', 'foofash', 'landing']);
  assert.throws(() => shelfOrder('nope', data.ROLES), /Unknown page: nope/);
  // A page whose featured list holds no shelf project would silently mis-rotate: it throws instead.
  assert.throws(() => shelfOrder('all', [{ id: 'all', featured: ['petfit'] }]), /no shelf project/);
});

test("shelfHref: a project this page lays out gets its anchor; any other tile leads to its own role's page", () => {
  assert.equal(shelfHref('all', 'kyc', 'ai', data.ROLES), '#project-kyc');
  assert.equal(shelfHref('all', 'testemp', 'shopify', data.ROLES), 'shopify/#project-testemp');
  assert.equal(shelfHref('email', 'testemp', 'shopify', data.ROLES), '../shopify/#project-testemp');
  // More than lays out one project per other role, and its card carries the project's anchor too.
  assert.equal(shelfHref('motion', 'kyc', 'ai', data.ROLES), '#project-kyc');
  assert.throws(() => shelfHref('all', 'petfit', 'ai', data.ROLES), /laid out neither/);
});

test("shelfTile: a scene's phone side with its moving file, or a flat picture's small copy, still", () => {
  const p = data.PROJECTS;
  assert.deepEqual(shelfTile(p.kyc.picture), {
    src: 'img/scenes/kyc-phone.webp', small: 'img/scenes/kyc-phone-150.webp', width: 300, height: 649, smallWidth: 150,
    live: 'tour', liveSrc: 'img/scenes/kyc-phone-tour.webp',
  });
  assert.deepEqual(shelfTile(p.landing.picture).liveSrc, 'video/landing-phone.mp4');
  assert.deepEqual(shelfTile(p.fish.picture).liveSrc, 'img/scenes/fish-phone-2.webp');
  const game = shelfTile(p.game.picture);
  assert.deepEqual([game.src, game.live, game.liveSrc], ['img/one-more-pack-s.webp', null, null]);
  assert.throws(() => shelfTile({ src: 'x.webp', live: 'clip' }), /small copy/);
});

test("shelfDesk: a scene's computer side, or the flat picture itself; what moves comes from heroLive", () => {
  const p = data.PROJECTS;
  assert.deepEqual(shelfDesk(p.kyc.picture), {
    src: 'img/scenes/kyc-desk.webp', small: 'img/scenes/kyc-desk-400.webp', width: 800, height: 505, smallWidth: 400,
    live: 'tour', liveSrc: 'img/scenes/kyc-desk-tour.webp',
  });
  assert.deepEqual(shelfDesk(p.game.picture).liveSrc, 'video/one-more-pack.mp4');
  assert.deepEqual(shelfDesk(p.landing.picture).liveSrc, 'video/landing-desk.mp4');
  assert.deepEqual(shelfDesk(p.fish.picture).liveSrc, 'img/scenes/fish-desk-2.webp');
});

test('every project has a short kind of two words at most for its shelf label', () => {
  const shorts = Object.fromEntries(Object.entries(data.PROJECTS).map(([id, project]) => [id, project.short]));
  assert.deepEqual(shorts, {
    kyc: 'React app', landing: 'Motion page', kiln: 'HTML email', ompEmail: 'HTML email', foofash: 'Shopify theme',
    devStore: 'Shopify theme', testemp: 'Client store', game: 'Roblox game', fish: 'AI tool', ilivfit: 'Client platform', triage: 'AI tool',
  });
  for (const short of Object.values(shorts)) assert.ok(short.split(' ').length <= 2, short);
});

test('the picker tabs have short labels, in picker order', () => {
  assert.deepEqual(data.ROLES.map((r) => r.tab), ['All', 'Motion', 'Shopify', 'Email', 'AI and games', 'AI automation']);
});
test('the start page says automation in its headline, title and description, and centres Inbox Triage', () => {
  const start = data.ROLES.find((role) => role.id === 'all');
  assert.deepEqual(start.headline, ['I build pages', 'and automations.']);
  assert.match(start.title, /AI automation/);
  assert.match(start.description, /AI automation/);
  assert.equal(shelfOrder('all', data.ROLES)[4], 'triage');
});
test('the hero fact row: four facts, in order', () => {
  assert.deepEqual(data.HERO_FACTS, [
    ['Full-time remote', 'Can start right away'],
    ['UTC+8', 'Overlaps US, UK and Australian teams'],
    ['Replies within a day', 'Send me the job post'],
    ['Claude Code daily', 'Tests first, every change read'],
  ]);
});
test('briefName keeps a project name up to its first comma', () => {
  assert.equal(briefName('Foofash, a pet store and vet clinic'), 'Foofash');
  assert.equal(briefName('Kiln & Tide, Black Friday early access'), 'Kiln & Tide');
  assert.equal(briefName('Testemp'), 'Testemp');
});
test('heroLive: what each hero card plays', () => {
  const p = data.PROJECTS;
  assert.deepEqual(heroLive(p.landing.picture), { live: 'clip', src: 'video/landing-desk.mp4' });
  assert.deepEqual(heroLive(p.game.picture), { live: 'clip', src: 'video/one-more-pack.mp4' });
  assert.deepEqual(heroLive(p.fish.picture), { live: 'views', src: 'img/scenes/fish-desk-2.webp' });
  assert.deepEqual(heroLive(p.foofash.picture), { live: 'tour', src: 'img/scenes/foofash-desk-tour.webp' });
  assert.deepEqual(heroLive(p.devStore.picture), { live: 'tilt', src: null });
  assert.throws(() => heroLive({ src: 'x.webp', live: 'spin' }));
});

test('spotlightSlots walks from the centre to the right, wraps, and ends at its left neighbour', () => {
  assert.deepStrictEqual(spotlightSlots(9), [4, 5, 6, 7, 8, 0, 1, 2, 3]);
  assert.deepStrictEqual(spotlightSlots(3), [1, 2, 0]);
  assert.deepStrictEqual(spotlightSlots(1), [0]);
  assert.deepStrictEqual(spotlightSlots(0), []);
});
test('deckAllowed is true only with no reduced motion and no Data Saver', () => {
  assert.equal(deckAllowed({ reducedMotion: false, saveData: false }), true);
  assert.equal(deckAllowed({ reducedMotion: true, saveData: false }), false);
  assert.equal(deckAllowed({ reducedMotion: false, saveData: true }), false);
  assert.equal(deckAllowed({ reducedMotion: true, saveData: true }), false);
});
test('deckRuns needs the page clear, the hero half on screen and the tab showing', () => {
  const clear = { paused: false, pointerInside: false, focusInside: false, heroRatio: 1, hidden: false };
  assert.equal(deckRuns(clear), true);
  assert.equal(deckRuns({ ...clear, paused: true }), false);
  assert.equal(deckRuns({ ...clear, pointerInside: true }), false);
  assert.equal(deckRuns({ ...clear, focusInside: true }), false);
  assert.equal(deckRuns({ ...clear, heroRatio: 0.49 }), false);
  assert.equal(deckRuns({ ...clear, heroRatio: 0.5 }), true);
  assert.equal(deckRuns({ ...clear, hidden: true }), false);
});
test('readPaused reads the stored pause and is false when storage throws', () => {
  assert.equal(PAUSE_KEY, 'hero-deck-paused');
  assert.equal(readPaused(() => '1'), true);
  assert.equal(readPaused(() => null), false);
  assert.equal(readPaused(() => '0'), false);
  assert.equal(readPaused(() => { throw new Error('blocked'); }), false);
});
test('pauseLabel names the button by what it does next', () => {
  assert.equal(pauseLabel(true), 'Play motion');
  assert.equal(pauseLabel(false), 'Pause motion');
});
test('spotTourMs caps a long tour under the spotlight turn and is 0 for a page that fits', () => {
  assert.equal(SHELF_MS, 4500);
  assert.equal(spotTourMs(5000, 500), 3900);
  assert.equal(spotTourMs(0, 500), 0);
});
