# CLAUDE.md

Guidance for Claude Code (claude.ai/code) in this repository.

## What the site is

Ben's public portfolio, published with GitHub Pages at https://benringia.github.io/projects/. It is six static pages:
a start page (`index.html`) and one page per kind of job (`motion/`, `shopify/`, `email/`, `ai/`, `automation/`). Every word, link and
picture is in `site/data.mjs`. `node build.mjs` turns that into the pages, the sitemap and the share cards. The built
files are committed, because Pages serves them as they are. No npm packages: the build and the tests use Node 22's
built-ins only.

Every page works with JavaScript off. The scripts only add small things: `js/site.js` shows Copy email, and
`js/old-links.js` (start page only) sends old `#tab` links to their new pages. `js/hero.js` moves the gold light with
a mouse or pen and centres the current tab in the picker. `js/shelf.js` runs the shelf's show from 901 px up: every
4.5 s the spotlight moves to the next tile, which rises and plays; pointing at a tile or tabbing to it takes the
spotlight there, holds it and floats its desk window in above, and the show stops on the shelf leaving the screen, a
hidden tab or Pause; below 901 px it only centres the lead tile in the scrolling row; without it the still shelf
shows, and tiles still lift and glow on hover. `js/live.js` brings the project
screens to life when pointed at or tabbed to, and the big ones by themselves once they are on screen, each ending within
4.8 s on its last frame; without it the still screens show. `js/header.js` turns the header into the glass pill once
the page scrolls. `js/below.js` loads everything below the hero on the first scroll: `js/how.js` plays How I work's
pictures (a sticky story beside the steps on a computer), `js/list.js` trails a project's picture beside the pointer
over More work, and `js/stage.js` leans the project stages and lights them and the sections under a mouse or pen;
without them every section stays as built. `js/arrive.js`, a small classic script in each page's head, marks a page that arrives by a slide.

A tab changes the page with a slide, only for people who allow motion (`@view-transition` in `css/site.css`): the
headline rises in, and the hero cards and the tab labels each have a view transition name, so a card on both pages
slides to its new place and the gold pill moves to the new tab. On a picker too narrow for six tabs the tabs crossfade
instead. A page that arrives by a slide skips the cards' first-load deal-in, which would run under the slide and empty
the cards.

## The file map

| File | Job |
|---|---|
| `site/data.mjs` | every word, link and picture of the site, except the write-up's |
| `site/writeup.mjs` | the words and numbers of the Inbox Triage write-up (`automation/inbox-triage/`, built by `renderWriteup`, styled by `css/writeup.css`); update its scores when the project's eval changes. A project with `writeup` set gets a Read the write-up button |
| `site/contact.json` | Ben's email address, written by Ben |
| `site/contact.mjs` | checks the text of `contact.json`; its errors never show the address |
| `site/html.mjs` | the `html` tag (escapes text), `raw`, `escapeHtml`, `safeUrl` |
| `site/icons.mjs` | the buttons' and hero cards' line icons; `icon(name)` throws on an unknown name |
| `site/rules.mjs` | page paths, canonical addresses, relative links, the More than picks, each page's three hero cards |
| `site/render.mjs` | pages, sitemap and share cards as strings; `buildSite` |
| `build.mjs` | writes `buildSite`'s output to disk |
| `index.html`, `motion/`, `shopify/`, `email/`, `ai/` | built pages, never edited by hand |
| `sitemap.xml` | built |
| `tools/og/<id>.html` | built share cards, shot into `og/` |
| `og/<id>.png` | the share pictures (1200 x 630) |
| `css/site.css` | `@font-face` and the page styles; the below-the-hero styles are in `css/enhance.css` |
| `css/og.css` | the share cards' styles |
| `js/arrive.js` | a classic script in the head of the six pages (it must listen before the first frame): when a page arrives by a slide (`pagereveal` with a view transition) it adds `is-arriving` to `<html>`, and the tiles skip their first-load deal-in |
| `js/site.js` | Copy email; loads `js/hero.js`, `js/shelf.js` and `js/header.js`; loads `js/below.js` on the first scroll, or at once when the page opens scrolled or at a `#` link (`belowNow`) |
| `js/page-rules.js` | `PILL_AT = 16`, `isPill(scrollY)` (the header turns into the pill past it) and `belowNow` (when the below-the-hero scripts load), free of the page so the tests can run them |
| `js/header.js` | toggles `is-pill` on `.site-header` from `isPill(scrollY)`: a passive scroll listener, one update per frame |
| `js/below.js` | everything below the hero, loaded with a dynamic import so none of it counts toward the first screen's 150 KB: it imports `js/live.js`, appends `css/enhance.css`, then loads `js/how.js`, `js/list.js` and `js/stage.js` |
| `js/how.js` | How I work: on a computer (901 px and up) a sticky story beside the steps; below that, each card's picture plays once as the card arrives. The story is about a screen taller than the cards, so after a switch it takes the reader to a link below How I work or keeps a reader below it in place (`afterSwitch`) |
| `js/list.js` | More work's follow picture, which trails the pointer over the list (mouse and pen only) |
| `js/stage.js` | the project stages lean toward the pointer and light up under it (mouse and pen only) |
| `js/night-rules.js` | the Night sections' numbers and functions (`PLAY_MS`, `DESIGN_FRAMES`, `countAt`, `frameAt`, `afterSwitch`, `followStep`, `leanFor` and the rest), free of the page so the tests can run them in Node |
| `css/enhance.css` | the below-the-hero styles; `js/below.js` adds it, and no page links it |
| `tools/count-tests.mjs` | prints how many tests the suite reports, without running them; `tools/count-tests-hooks.mjs` is its resolve hook, which maps `node:test` to a counting stub |
| `site/test-count.json` | built: the suite's test count, which `node build.mjs` writes; `site/data.mjs` exports it as `TEST_COUNT` |
| `tools/make-shots.py` | crops the captures into `img/how/` and `img/more/` (WebP; quality from 80 down by 5 until each file is under its limit); see Captures for How I work and More work |
| `img/how/`, `img/more/` | the How I work and More work pictures, made by `tools/make-shots.py` |
| `js/hero.js` | the hero cards drift toward a mouse or pen, the gold light follows, the cards fan on scroll, and the current tab is centred in the picker track; the drift and the fan never on touch or with reduced motion |
| `js/hero-rules.js` | the deck's and the drift's pure rules (`TURN_MS`, `nextOrder`, `deckAllowed`, `deckRuns`, `PAUSE_KEY`, `readPaused`, `pauseLabel`, `frontTourMs`, `parallaxFor`, `fanFor`), free of the page so the tests can run them |
| `js/deck.js` | the deck turns every 4 s and the front card plays its project; it holds on hover, focus, the hero off screen, a hidden tab or Pause, which is kept for the visit in `sessionStorage` (the deck still runs if storage throws); never with reduced motion or Data Saver |
| `js/live.js` | the live screens: a project's picture plays when pointed at or focused (a tour down the page, an app's second view, a clip, a tilt); a big one also plays by itself once nearly all on screen with the page still, ends within 4.8 s and rests on its last frame, its still (WCAG 2.2.2), never with Data Saver or reduced motion |
| `js/live-rules.js` | the live screens' timings and rules, free of the page so the tests can run them |
| `js/old-links.js` | start page only: old `#tab` links to their new places |
| `fonts/` | WOFF2 files and their OFL licence texts |
| `img/` | the pictures (`-s.webp`: small copies) |
| `img/scenes/` | the scenes' pictures: stills `-desk`, `-desk-400`, `-phone`, `-phone-150`; whole pages `-tour`; Fish's second views `-2` (see Scene pictures and clips) |
| `video/` | the clips that play in a scene or a picture (see Scene pictures and clips) |
| `tools/make-images.py` | makes `img/` from the mockup's pictures (Pillow, one-off) |
| `tools/make-scenes.py` | makes `img/scenes/` from the captures (Pillow) |
| `tools/make-clips.py` | makes `video/` from the recordings (imageio-ffmpeg) |
| `tests/` | the tests (see Tests) |
| `resume/` | the public resume page and its PDF |
| `emails/` | old email addresses, kept so shared links work |
| `app-icon/` | the favicon |
| `vault-starter/` | a notes starter kit, not part of the site |

The page ids, in picker order: `all` (the start page), `motion`, `shopify`, `email`, `ai`, `automation`.
The `automation` page is for AI automation and agent projects: add new ones to its `featured`, with hue `automation`.
The project ids: `landing`, `kiln`, `ompEmail`, `foofash`, `devStore`, `testemp`, `game`, `fish`, `triage`, `ilivfit`.

## Changing content

1. Edit `site/data.mjs` (or `css/site.css`, or `site/render.mjs` for the markup).
2. Run `node build.mjs`.
3. Run `node --test "tests/*.test.mjs"`.
4. Commit the source and the rebuilt files together. The first test fails when a built file is out of date.

Never edit a built page by hand: the next build overwrites it.

## The email address

Its source is `site/contact.json` (`{ "email": "..." }`), and Ben edits that file himself. `site/contact.mjs` checks the
file and refuses a bad one with a fixed message. The build copies the address into all six built pages (the `mailto:` link
and `data-email`), so it is in the repo's public files too. Never open `site/contact.json`. Never type the address into a
script, a test, a doc or a commit message. Tests that need a sample use `someone@example.com`. Never print a built page
raw, and never print a `git diff` or `git show` of one: pipe it through
`sed -E 's/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[a-z]{2,}/<address>/g'`.

## Adding a project

1. Add an entry to `PROJECTS` in `site/data.mjs`. Copy a neighbour for the fields: `hue`, `kind`, `name`, `summary`,
   `facts`, `part`, `builtWith`, `links`, `note`, `line`, and `picture` (see step 3).
2. List its id in a role's `featured` (that page shows it in full), and add a row to `MORE_WORK` further down.
3. Give it a picture. A project with a live page gets a scene, a computer and a phone the CSS draws: capture the page
   (see Scene pictures and clips), run `tools/make-scenes.py`, and set `picture: { scene: '<name>', live, alt }`, where
   `live` is `'tour'` (on hover the screens scroll the whole page), `'views'` (they show a second view) or `'clip'`
   (they play recordings made by `tools/make-clips.py`), and the `alt` describes both screens: it is the scene's one
   label. Then give it a palette in `css/site.css`: `.scene[data-project="<id>"] { --from: r g b; --to: r g b; --shade:
   r g b; }`. A project without a live page gets a flat picture: add a line to `PICTURES` in `tools/make-images.py`,
   then `python tools/make-images.py <mockup img dir> img`. It needs Pillow. Pictures are WebP, at most 110 KB; a small
   copy (640 px wide, at most 40 KB) is made when the line asks for one, and is what the More than section shows. Set
   `picture: { src, width, height, alt, small, live: 'tilt' }` (it turns toward the pointer), or `live: 'clip'` with
   `clip: 'video/<name>.mp4'` from `tools/make-clips.py`.
4. Run `node build.mjs`, then the tests. A project in its own repo links to its live site and to its repo (`Code`),
   never to a folder here.
5. If the project changes a page's headline, re-shoot that page's share picture.

## Re-shooting the share pictures

Do this after any change to a page's headline, label or colours. `node build.mjs` rewrites `tools/og/<id>.html`; the
PNGs in `og/` are shot from them by hand.

1. Serve the repo's root on port 8093, for example `python -m http.server 8093`.
2. In Playwright, set a 1200 x 630 viewport with `deviceScaleFactor: 1`. For each id (`all`, `motion`, `shopify`,
   `email`, `ai`, `automation`) open `http://localhost:8093/tools/og/<id>.html`, wait for `document.fonts.ready`, and check that the
   card fits: `document.documentElement.scrollWidth <= 1200 && document.documentElement.scrollHeight <= 630`, with
   each headline item on one line. The AI page's "with Claude Code." is the widest line.
3. Take a PNG screenshot to `og/<id>.png`.
4. Re-save it smaller:
   `python -c "from PIL import Image; import sys; p=sys.argv[1]; Image.open(p).save(p, optimize=True)" og/<id>.png`
5. Look at all six, run the tests (each PNG must be 1200 x 630 and at most 300 KB), then commit.

## Scene pictures and clips

A project with a live site shows it as a scene: a computer and a phone side by side. Their pictures are in
`img/scenes/`, made by `tools/make-scenes.py`; the clips are in `video/`, made by `tools/make-clips.py`. Both read the
raw captures, which are kept outside this repo in the `captures/` folder beside the portfolio mockup on Ben's computer
(PNGs and MP4s, never committed).

What `img/scenes/` holds for each scene (`landing`, `kiln-and-tide`, `one-more-pack-email`, `foofash`, `testemp`, `fish`,
`ilivfit`, `inbox-triage`):

- stills, the top of the page in the screen's shape: `<scene>-desk.webp` 800 x 505 (40 KB at most), `-desk-400`
  400 x 253 (14 KB), `-phone` 300 x 649 (20 KB) and `-phone-150` 150 x 325 (8 KB);
- tours, the whole page for the scroll on hover: `-desk-tour` 800 wide and `-phone-tour` 300 wide, 256 KB at most, cut
  at 16383 px tall (WebP's limit); every scene but `fish` and `landing`;
- second views, Fish and Inbox Triage: `fish-desk-2` and `fish-phone-2` (its AI Pipeline tab), `inbox-triage-desk-2` and
  `-phone-2` (its All emails list), at the stills' sizes.

The clips are silent H.264 MP4s that can start before they have loaded (`+faststart`), 1 MiB at most:
`landing-desk.mp4` 800 x 506, `landing-phone.mp4` 300 x 650 and `one-more-pack.mp4` 960 x 540. The game clip loops, so
it is cut from 4.4 s to 9.4 s of the game's trailer: after the pack opening's letterbox bars, before the trailer cuts to
the Open 10 grid.

### Capturing

Use Playwright. Computer: a 1440 x 900 viewport and a full-page screenshot (1425 wide without the scrollbar). Phone: a
new context with a 390 x 844 viewport, `deviceScaleFactor: 1`, `isMobile` and `hasTouch`, full page. Save them in the
captures folder as `<scene>-desk.png` and `<scene>-phone.png` (`-desk-2.png` and `-phone-2.png` for Fish's second
view). Each site's quirks:

- Foofash: the store opens on a password page. Enter the store password from Foofash's `note` in `site/data.mjs`.
- iLivFit: a timed popup and a hero slider. Click `button.popup-close` if it shows, hide `#popupWrap`, make one
  `.hero-slide` `active` (slide 0 on the computer, slide 1 on the phone), wait about 1.3 s, then shoot.
- Testemp: hide its cookie banner, `#silktide-wrapper`.
- The two emails: the computer capture in a 1000 x 632 viewport; the phone context with `colorScheme: 'dark'`, so the
  phones show the emails' dark mode.
- Fish: the first view as it opens, the second after picking its AI Pipeline tab.
- Inbox Triage: viewport shots (no full page: the phone's bottom bar is fixed), the first of `#/approve`, the second of
  `#/emails` (the inbox list).
- The landing page: its stills are its first screen 2.5 s after load (the intro done), scrollbars hidden. Its pinned
  section only moves in a recording, so it has clips instead of tours. Record a 1425 x 900 computer context and a
  390 x 844 phone context (`deviceScaleFactor: 2`, `isMobile`), both with `bypassCSP: true` and scrollbars hidden: wait
  2.5 s after load, scroll to the bottom with an eased `requestAnimationFrame` loop over 8 s, and hold 0.6 s.
  Playwright's `recordVideo` needs Playwright's own ffmpeg. Without it, record a CDP screencast (`Page.startScreencast`,
  JPEG, at most 800 x 506 or 300 x 650, every frame acknowledged), keep each frame with its timestamp, and join the
  frames at their real times (ffmpeg's concat demuxer with each frame's duration, then `fps=30`, CRF 12) into
  `landing-desk.mp4` and `landing-phone.mp4`. Start the recording 0.3 s before the scroll: `make-clips.py` cuts 8.9 s
  from the start.
- The game: `one-more-pack-trailer.mp4` is a copy of the game's 30 s trailer, the cut without sound.

### Making them

```
python tools/make-scenes.py <captures dir> .
python tools/make-clips.py <captures dir> .
node --test tests/assets.test.mjs
```

`make-scenes.py` needs Pillow. It lowers each WebP's quality by 5 (from 80, tours from 75) until the file fits its limit,
and stops below 30. `make-clips.py` needs imageio-ffmpeg. It raises the CRF by 2 from 23 until the clip is 1 MiB or
less, and stops past 35. Both print what they wrote. Look at the results before committing: every still the top of its
page with no black bars, every tour whole with no popup or banner, the email phones dark.

## How I work and More work pictures

`img/how/` and `img/more/` are made by `tools/make-shots.py` from captures of the live pages, taken at 1440 x 900 (the
tablet one at 900 x 700) into the mockup's captures folder, with cookie banners and popups hidden first. Run it with
`python -P tools/make-shots.py <captures dir> .` (it needs Pillow). Each file is a WebP cropped from the top of its
capture; the quality starts at 80 and drops by 5 until the file is under its limit. Look at the results before
committing.

## Fonts

One family, Instrument Sans, under the SIL Open Font License (the licence text is `fonts/OFL-InstrumentSans.txt`).
Titles are weight 700 with `letter-spacing: -0.035em`, body text 400, buttons 600; normal width only, so no
`font-stretch` anywhere. It was fetched from Google Fonts' CSS API with a desktop Chrome `User-Agent`
(`family=Instrument+Sans:wght@400..700`). Only the `/* latin */` block was kept: one WOFF2 file in `fonts/` (30 KB;
80 KB at most). The matching `@font-face` is at the top of `css/site.css`, `css/og.css` and the resume page's own
`<style>`. No page, the resume included, loads a font from another site.

## Projects in their own repos

Some projects live in their own repos, each published as its own GitHub Pages site, and the portfolio's pages link
there (each project's picture stays in `img/`). Their local copies sit in `C:/Users/Ben/Documents/web-projects/`:

| Project | Repo | Live |
|---|---|---|
| One More Pack GSAP landing page | `benringia/one-more-pack-landing` | https://benringia.github.io/one-more-pack-landing/ |
| One More Pack monthly update email | `benringia/one-more-pack-email` | https://benringia.github.io/one-more-pack-email/ |
| Kiln & Tide Black Friday email | `benringia/kiln-and-tide-email` | https://benringia.github.io/kiln-and-tide-email/ |

- `emails/` only keeps the old email addresses working (they were shared before the move): each folder's
  `index.html` sends visitors on to the new preview, and its `images/` stay for emails already sent. No code there.
- A new project with its own repo: its entry links to the live site and to the repo (`Code`), never to a folder here.

## Public repo

- Nothing private goes in: no phone number, no private employer's name, no job site's name, no resume notes, no
  tailored resume or CV. Employer names appear only as on the public resume: the Experience timeline and Testemp's
  "My part".
- The one resume allowed is the public one in `resume/`: general, with no phone number. `index.html` is the source;
  `Ben-Clauser-Ringia-Resume.pdf` is printed from it by Chrome in print media (Playwright:
  `page.emulateMedia({ media: null })`, then `page.pdf({ format: 'A4', printBackground: true, preferCSSPageSize: true,
  tagged: true, outline: true })`). Change the page, then print the PDF again. Never export a resume from Figma into
  this repo: those hold the phone number.
- The history was rewritten on 2026-12-05. A clone made before that date must be cloned again, never pushed or merged
  into this one.
- Pushing `master` publishes the live site. Work on a branch, and let Ben decide when it goes live.
- No Markdown file may contain a Liquid marker (two opening curly braces, or an opening curly brace and a percent
  sign): Pages' Jekyll would try to render it. Files and folders whose names start with `_` or `.` are skipped by
  Jekyll, and by the test.

## Not AI slop

- Copy: plain first-person sentences with facts and numbers. No slogan headlines, no "X, not Y", no three-beat
  taglines, no filler lines, no em dashes or arrows in page text.
- Banned words: seamless, elevate, crafted, passionate, delve, cutting-edge, innovative, robust, leverage,
  pixel-perfect, world-class, unlock, empower, journey, bespoke, meticulous, stunning.
- Look (the Night look, Ben's call, 2026-12-15, made strict 60-30-10 on 2026-12-22): the whole page is the hero's
  dark. 60% graphite `#131316` on raised `#1d1d22`; 30% warm off-white, text `#f3f3f1` and `#c2bfb9`, lines
  `rgba(255, 255, 255, .1)`; 10% gold `#f2c14e`, only for what to do and where you are (the buttons, the current tab,
  the header's reading line, More work's pointed-at Open pill, today's year, How I work's current step, contact's one
  light, the pointer's light). A project's colour shows only behind that project's own picture: its stage, its hero
  card's glow, More work's follow picture and row tile. No coloured dots anywhere (no status light, no dot by a tab or
  a kind), no page light, no second colour on a stage; the share cards have no dots either. `tests/palette.test.mjs`
  checks it. Gradients and shadows use only palette colours (the test "gradients and shadows use only the palette").
  Text that isn't current dims by colour, to `--dim-large` (3:1) or `--dim-small` (4.5:1), never by opacity.
  Every motion tied to the scroll lives in the one motion block at the end of `css/site.css`, and nothing outside it
  hides content. A picture that plays by itself ends within 4.8 s and rests on its last frame. The one exception is the
  deck, which keeps turning, so it has Pause (WCAG 2.2.2). The tokens: `--paper #131316`, `--ink #f3f3f1`,
  `--on-light #19181c`, and the project colours `--motion`, `--shopify`, `--email`, `--ai #d23f7a` (pink); no purple.
  The hero is one centred column (Ben's call, 2026-12-22): each page's headline is two short halves in `site/data.mjs`,
  the first above the shelf and the second below it, in letters up to 7rem. The h1 stays one sentence in the
  markup, before the tiles; the styles place its halves (subgrid) and draw the stage over its empty middle row, so the
  tiles take the clicks. A half wider than the AI page's "with Claude Code." needs measuring (`LONGEST_HEADLINE`).
  The hero lies in a smooth dark studio (Ben's call, 2026-12-23, replacing the linen): one radial from `#1c1c21`
  behind the shelf down to `#0e0e11` at the edges, no texture, so the floor's light pool and the water on the
  mirrors are the only dressing. The hero's text must read at 4.5:1 on the room's brightest spot under the gold
  light; brighten the text, not the room, if a label stops reading.
- Every page: one `h1`, a picker `nav` with `aria-current="page"` on its current link, visible focus, tap targets of at
  least 48 px, text contrast of at least 4.5:1, alt text on every picture, reduced motion respected, no sideways
  scrolling from 320 px up. The first screen is at most 150 KB.
- Every page carries the same CSP meta tag, so there is no inline script, no inline style and no `on*=` attribute. All
  text from the data goes through the `html` tag, and links are `https:`, `mailto:` or inside the site (`safeUrl`).

## Tests

`node --test "tests/*.test.mjs"` from the root (or `npm test`). Run them before every commit. After adding or removing a
test, run `node build.mjs` before reading the results: the pages show the suite's test count.
- `tests/site.test.mjs`: the pure modules (`html`, `safeUrl`, page paths and links, the More than picks, the old tab
  links, the shelf's order and pieces (`shelfOrder`, `shelfHref`, `shelfTile`, `shelfDesk`), the live screens' timings
  and tilt; the picker's short labels, the fact row, `briefName`, `heroLive`; the show's rules: `spotlightSlots`,
  `deckAllowed`, `deckRuns`, `readPaused` (false when storage throws), `pauseLabel`, `spotTourMs`) and the data (the
  six pages, their projects, pictures, links, the contact address, More work's rows, the updated date).
- `tests/assets.test.mjs`: the pictures (WebP, size limits, small copies) and the fonts (WOFF2, 80 KB, OFL texts, the
  stylesheet loading only the repo's own).
- `tests/pages.test.mjs`: the built pages match the build; titles, descriptions, canonical addresses, one `h1`, the
  hero (availability line, lede, links, picker, nine tiles that link to their projects, only the three centre stills loading eagerly), the
  also-line, Read more, every button's one icon, the sections and links, alt text, the CSP and no inline code, the banned words, Email me and
  Copy email, motion and focus rules, the hero's order (the h1, the stage with the shelf and its bar, the lede,
  the buttons; the picker in its own band after the hero), the headline's two halves on either side of the shelf, the fact row, the bar's two
  rows with room kept for Pause from 901 px up, 48 px controls, the picker track's scroll and fade, the current tab's focus ring), the
  view transition names (one per tile, the tab labels their own layers, the slide only with motion allowed), the
  deal-in skipped on a page that arrives by a slide (`js/arrive.js` in every head), the scrolling row up to 900 px
  (no lift, glow, mirror, desk window or floor), the bar dropping the lead before the kind, the light reading its box before it writes, the show
  (allowed only with motion and no Data Saver, `:hover` trusted only for a pointer that hovers, a real Pause button,
  the markup never reordered, one walk timer, focus anywhere on the stage holding the walk, the desk window and
  headline dim only for a hand on a tile, the floor and mirrors, the water rippling only while the show plays),
  no purple left, the first screen's weight, the share pictures and cards, the old site's files
  gone, and no Markdown file that could break the Pages build.
- `tests/portfolio.test.mjs`: `emails/` sends visitors on to the new sites, and the resume page offers its PDF.
- `tests/privacy.test.mjs`: no file holds a term listed in `~/.private-terms` (outside every repo, since the terms are
  private themselves; those checks are skipped without it), no resume or CV document but the public one, and that one
  printed from its page with no private term in its bytes. Never write a private term into a test or any other file.
- `tests/night.test.mjs`: the Night look: the load order of the below-the-hero scripts (`js/site.js`, `js/below.js`) and
  the header's pill, the rules in `js/night-rules.js` and `js/page-rules.js`, every text colour at 4.5:1 (3:1 for the
  large dim titles) on the page, the surface and under the lights, drawn as browsers draw them (sRGB source-over, layer
  by layer: the pointer light, a timeline row's hover, the story stage, contact's glass, the hero's text on the
  room's brightest spot under the hero's gold light), colour changes
  instant with reduced motion, every picture pass ending within 4.8 s, the scroll motion (every `animation-timeline`
  inside the one block, nothing outside it hiding content), and the test count.
- `tests/palette.test.mjs`: the 60-30-10 rule: a project's colour only in a picture's rules, every other colour a
  neutral or the gold, no coloured dots (hero, picker, card labels, kinds), the availability line plain text, the gold
  on the buttons, the current tab and the reading line, and no page light.
- `tests/helpers.mjs`: helpers the others share (reading files, page lists, picture sizes, link and size checks, a
  script's weight with the modules it imports).

## Sitemap

`sitemap.xml` is built: it lists the six pages with the `updated` date from `site/data.mjs`. Change that date when
the content changes. A project site can't serve `robots.txt` (it must sit at the domain root), so the sitemap is
submitted in Google Search Console. Each project repo has its own sitemap.
