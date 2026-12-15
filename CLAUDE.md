# CLAUDE.md

Guidance for Claude Code (claude.ai/code) in this repository.

## What the site is

Ben's public portfolio, published with GitHub Pages at https://benringia.github.io/projects/. It is five static pages:
a start page (`index.html`) and one page per kind of job (`motion/`, `shopify/`, `email/`, `ai/`). Every word, link and
picture is in `site/data.mjs`. `node build.mjs` turns that into the pages, the sitemap and the share cards. The built
files are committed, because Pages serves them as they are. No npm packages: the build and the tests use Node 22's
built-ins only.

Every page works with JavaScript off. The scripts only add small things: `js/site.js` shows Copy email, and
`js/old-links.js` (start page only) sends old `#tab` links to their new pages. `js/hero.js` drifts the hero cards
toward a mouse or pen, moves the gold light with it, fans the cards as you scroll and centres the current tab in the
picker; without it they still lift and glow. `js/deck.js` turns the deck every 4 s, plays the front card's project, and
holds on hover (a fine pointer only), keyboard focus, the hero leaving the screen, a hidden tab or Pause; without it the
three cards stay as built. `js/live.js` brings the project
screens to life when pointed at or tabbed to, and the big ones for up to 5 s once they are on screen; without it the
still screens show. `js/arrive.js`, a small classic script in each page's head, marks a page that arrives by a slide.

A tab changes the page with a slide, only for people who allow motion (`@view-transition` in `css/site.css`): the
headline rises in, and the hero cards and the tab labels each have a view transition name, so a card on both pages
slides to its new place and the white pill moves to the new tab. On a stage too narrow for five tabs the tabs crossfade
instead. A page that arrives by a slide skips the cards' first-load deal-in, which would run under the slide and empty
the cards.

## The file map

| File | Job |
|---|---|
| `site/data.mjs` | every word, link and picture of the site |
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
| `css/site.css` | `@font-face` and all page styles |
| `css/og.css` | the share cards' styles |
| `js/arrive.js` | a classic script in the head of the five pages (it must listen before the first frame): when a page arrives by a slide (`pagereveal` with a view transition) it adds `is-arriving` to `<html>`, and the cards skip their first-load deal-in |
| `js/site.js` | Copy email; loads `js/live.js`, `js/hero.js` and `js/deck.js` |
| `js/hero.js` | the hero cards drift toward a mouse or pen, the gold light follows, the cards fan on scroll, and the current tab is centred in the picker track; the drift and the fan never on touch or with reduced motion |
| `js/hero-rules.js` | the deck's and the drift's pure rules (`TURN_MS`, `nextOrder`, `deckAllowed`, `deckRuns`, `PAUSE_KEY`, `readPaused`, `pauseLabel`, `frontTourMs`, `parallaxFor`, `fanFor`), free of the page so the tests can run them |
| `js/deck.js` | the deck turns every 4 s and the front card plays its project; it holds on hover, focus, the hero off screen, a hidden tab or Pause, which is kept for the visit in `sessionStorage` (the deck still runs if storage throws); never with reduced motion or Data Saver |
| `js/live.js` | the live screens: a project's picture plays when pointed at or focused (a tour down the page, an app's second view, a clip, a tilt); a big one also plays by itself once nearly all on screen with the page still, and is back at rest within 5 s (WCAG 2.2.2), never with Data Saver or reduced motion |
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

The page ids, in picker order: `all` (the start page), `motion`, `shopify`, `email`, `ai`.
The project ids: `landing`, `kiln`, `ompEmail`, `foofash`, `devStore`, `testemp`, `game`, `fish`, `ilivfit`.

## Changing content

1. Edit `site/data.mjs` (or `css/site.css`, or `site/render.mjs` for the markup).
2. Run `node build.mjs`.
3. Run `node --test "tests/*.test.mjs"`.
4. Commit the source and the rebuilt files together. The first test fails when a built file is out of date.

Never edit a built page by hand: the next build overwrites it.

## The email address

Its source is `site/contact.json` (`{ "email": "..." }`), and Ben edits that file himself. `site/contact.mjs` checks the
file and refuses a bad one with a fixed message. The build copies the address into all five built pages (the `mailto:` link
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
   `email`, `ai`) open `http://localhost:8093/tools/og/<id>.html`, wait for `document.fonts.ready`, and check that the
   card fits: `document.documentElement.scrollWidth <= 1200 && document.documentElement.scrollHeight <= 630`, with
   each headline item on one line. The start page's four-line headline is the tightest.
3. Take a PNG screenshot to `og/<id>.png`.
4. Re-save it smaller:
   `python -c "from PIL import Image; import sys; p=sys.argv[1]; Image.open(p).save(p, optimize=True)" og/<id>.png`
5. Look at all five, run the tests (each PNG must be 1200 x 630 and at most 300 KB), then commit.

## Scene pictures and clips

A project with a live site shows it as a scene: a computer and a phone side by side. Their pictures are in
`img/scenes/`, made by `tools/make-scenes.py`; the clips are in `video/`, made by `tools/make-clips.py`. Both read the
raw captures, which are kept outside this repo in the `captures/` folder beside the portfolio mockup on Ben's computer
(PNGs and MP4s, never committed).

What `img/scenes/` holds for each scene (`landing`, `kiln-and-tide`, `one-more-pack-email`, `foofash`, `testemp`, `fish`,
`ilivfit`):

- stills, the top of the page in the screen's shape: `<scene>-desk.webp` 800 x 505 (40 KB at most), `-desk-400`
  400 x 253 (14 KB), `-phone` 300 x 649 (20 KB) and `-phone-150` 150 x 325 (8 KB);
- tours, the whole page for the scroll on hover: `-desk-tour` 800 wide and `-phone-tour` 300 wide, 256 KB at most, cut
  at 16383 px tall (WebP's limit); every scene but `fish` and `landing`;
- second views, Fish only: `fish-desk-2` and `fish-phone-2` (its AI Pipeline tab), at the stills' sizes.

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
- Look: the hero is the page's one bold thing (Ben's call, 2026-12-10). Only it may use the availability pill with its
  green dot, the two soft lights in its dark band (gradients: gold top right and orange at the bottom, on graphite
  `#131316`), the stage panel's glass, the cards' shadows and coloured glows, and rounded pill buttons (the picker, the
  card labels). The colours are graphite and pink (`--paper #f3f3f1`, `--ink #19181c`, `--ai #d23f7a`); no purple.
  The deck is the one thing that moves past 5 s, and it has Pause (WCAG 2.2.2). Below it the page stays quiet: no gradients, no identical rounded cards,
  drop shadows only on a button that is pointed at, and Read more boxes flat and tinted. The scenes draw a computer and
  a phone, so their backdrop gradient and device shadows are part of the picture. The test "gradients belong to the
  hero and the scenes" holds this.
- Every page: one `h1`, a picker `nav` with `aria-current="page"` on its current link, visible focus, tap targets of at
  least 48 px, text contrast of at least 4.5:1, alt text on every picture, reduced motion respected, no sideways
  scrolling from 320 px up. The first screen is at most 150 KB.
- Every page carries the same CSP meta tag, so there is no inline script, no inline style and no `on*=` attribute. All
  text from the data goes through the `html` tag, and links are `https:`, `mailto:` or inside the site (`safeUrl`).

## Tests

`node --test "tests/*.test.mjs"` from the root (or `npm test`). Run them before every commit.
- `tests/site.test.mjs`: the pure modules (`html`, `safeUrl`, page paths and links, the More than picks, the old tab
  links, the hero cards' picks, the live screens' timings and tilt; the picker's short labels, the fact row,
  `briefName`, `heroLive`; the deck's rules: `nextOrder`, `deckAllowed`, `deckRuns`, `readPaused` (false when storage
  throws), `pauseLabel`, `frontTourMs`; the drift and fan: `parallaxFor`, `fanFor`) and the data (the five pages, their projects, pictures, links, the contact address, More work's rows, the
  updated date).
- `tests/assets.test.mjs`: the pictures (WebP, size limits, small copies) and the fonts (WOFF2, 80 KB, OFL texts, the
  stylesheet loading only the repo's own).
- `tests/pages.test.mjs`: the built pages match the build; titles, descriptions, canonical addresses, one `h1`, the
  hero (pill, lede, links, picker, three cards that link to their projects, only their pictures loading eagerly), the
  also-line, Read more, every button's one icon, the sections and links, alt text, the CSP and no inline code, the banned words, Email me and
  Copy email, motion and focus rules, the stage (picker, cards and deck bar in order, the fact row, the deck bar's two
  rows with room kept for Pause, 48 px controls, the picker track's scroll and fade, the current tab's focus ring), the
  view transition names (one per card, the tab labels their own layers, the slide only with motion allowed), the
  deal-in skipped on a page that arrives by a slide (`js/arrive.js` in every head), the back cards from 601 to 900 px and
  the phones' card area, the deck bar dropping the lead before the kind, the drift reading its boxes before it writes, the deck
  (allowed only with motion and no Data Saver, `:hover` trusted only for a pointer that hovers, a real Pause button,
  the markup never reordered), no purple left and the text colours at 4.5:1, the first screen's weight, the share pictures and cards, the old site's files
  gone, and no Markdown file that could break the Pages build.
- `tests/portfolio.test.mjs`: `emails/` sends visitors on to the new sites, and the resume page offers its PDF.
- `tests/privacy.test.mjs`: no file holds a term listed in `~/.private-terms` (outside every repo, since the terms are
  private themselves; those checks are skipped without it), no resume or CV document but the public one, and that one
  printed from its page with no private term in its bytes. Never write a private term into a test or any other file.
- `tests/helpers.mjs`: helpers the others share (reading files, page lists, picture sizes, link and size checks, a
  script's weight with the modules it imports).

## Sitemap

`sitemap.xml` is built: it lists the five pages with the `updated` date from `site/data.mjs`. Change that date when
the content changes. A project site can't serve `robots.txt` (it must sit at the domain root), so the sitemap is
submitted in Google Search Console. Each project repo has its own sitemap.
