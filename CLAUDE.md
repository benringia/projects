# CLAUDE.md

Guidance for Claude Code (claude.ai/code) in this repository.

## What the site is

Ben's public portfolio, published with GitHub Pages at https://benringia.github.io/projects/. It is five static pages:
a start page (`index.html`) and one page per kind of job (`motion/`, `shopify/`, `email/`, `ai/`). Every word, link and
picture is in `site/data.mjs`. `node build.mjs` turns that into the pages, the sitemap and the share cards. The built
files are committed, because Pages serves them as they are. No npm packages: the build and the tests use Node 22's
built-ins only.

Every page works with JavaScript off. The scripts only add small things: `js/site.js` shows Copy email, and
`js/old-links.js` (start page only) sends old `#tab` links to their new pages.

## The file map

| File | Job |
|---|---|
| `site/data.mjs` | every word, link and picture of the site |
| `site/contact.json` | Ben's email address, written by Ben |
| `site/contact.mjs` | checks the text of `contact.json`; its errors never show the address |
| `site/html.mjs` | the `html` tag (escapes text), `raw`, `escapeHtml`, `safeUrl` |
| `site/rules.mjs` | page paths, canonical addresses, relative links, the More than picks |
| `site/render.mjs` | pages, sitemap and share cards as strings; `buildSite` |
| `build.mjs` | writes `buildSite`'s output to disk |
| `index.html`, `motion/`, `shopify/`, `email/`, `ai/` | built pages, never edited by hand |
| `sitemap.xml` | built |
| `tools/og/<id>.html` | built share cards, shot into `og/` |
| `og/<id>.png` | the share pictures (1200 x 630) |
| `css/site.css` | `@font-face` and all page styles |
| `css/og.css` | the share cards' styles |
| `js/site.js` | Copy email |
| `js/old-links.js` | start page only: old `#tab` links to their new places |
| `fonts/` | WOFF2 files and their OFL licence texts |
| `img/` | the pictures (`-s.webp`: small copies) |
| `tools/make-images.py` | makes `img/` from the mockup's pictures (Pillow, one-off) |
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
   `facts`, `part`, `builtWith`, `links`, `note`, `line`, and `picture` with its real `width`, `height` and `alt`.
2. List its id in a role's `featured` (that page shows it in full), and add a row to `MORE_WORK` further down.
3. Make its picture: add a line to `PICTURES` in `tools/make-images.py`, then
   `python tools/make-images.py <mockup img dir> img`. It needs Pillow. Pictures are WebP, at most 110 KB; a small copy
   (640 px wide, at most 40 KB) is made when the line asks for one, and is what the More than section shows.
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

## Fonts

Anybody (the headlines, weight 800, width 72 to 85) and Atkinson Hyperlegible Next (the text, weights 400 to 700). Both
are under the SIL Open Font License; the licence texts are in `fonts/`. They were fetched from Google Fonts' CSS API
with a desktop Chrome `User-Agent` (`family=Anybody:wdth,wght@72..85,800` and
`family=Atkinson+Hyperlegible+Next:wght@400..700`). Only the `/* latin */` blocks were kept, so each family is one WOFF2
file in `fonts/`, 80 KB together at most. The matching `@font-face` rules are at the top of `css/site.css`. The pages
load no font from another site.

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
- Look: one bold thing per screen. No identical rounded cards, no drop shadows, no gradients, no decorative pills.
- Every page: one `h1`, a picker `nav` with `aria-current="page"` on its current link, visible focus, tap targets of at
  least 48 px, text contrast of at least 4.5:1, alt text on every picture, reduced motion respected, no sideways
  scrolling from 320 px up. The first screen is at most 150 KB.
- Every page carries the same CSP meta tag, so there is no inline script, no inline style and no `on*=` attribute. All
  text from the data goes through the `html` tag, and links are `https:`, `mailto:` or inside the site (`safeUrl`).

## Tests

`node --test "tests/*.test.mjs"` from the root (or `npm test`). Run them before every commit.
- `tests/site.test.mjs`: the pure modules (`html`, `safeUrl`, page paths and links, the More than picks, the old tab
  links) and the data (the five pages, their projects, pictures, links, the contact address, More work's rows, the
  updated date).
- `tests/assets.test.mjs`: the pictures (WebP, size limits, small copies) and the fonts (WOFF2, 80 KB, OFL texts, the
  stylesheet loading only the repo's own).
- `tests/pages.test.mjs`: the built pages match the build; titles, descriptions, canonical addresses, one `h1`, the
  picker, the also-line, the sections and links, alt text, the CSP and no inline code, the banned words, Email me and
  Copy email, motion and focus rules, the first screen's weight, the share pictures and cards, the old site's files
  gone, and no Markdown file that could break the Pages build.
- `tests/portfolio.test.mjs`: `emails/` sends visitors on to the new sites, and the resume page offers its PDF.
- `tests/privacy.test.mjs`: no file holds a term listed in `~/.private-terms` (outside every repo, since the terms are
  private themselves; those checks are skipped without it), no resume or CV document but the public one, and that one
  printed from its page with no private term in its bytes. Never write a private term into a test or any other file.
- `tests/helpers.mjs`: helpers the others share (reading files, page lists, picture sizes, link and size checks).

## Sitemap

`sitemap.xml` is built: it lists the five pages with the `updated` date from `site/data.mjs`. Change that date when
the content changes. A project site can't serve `robots.txt` (it must sit at the domain root), so the sitemap is
submitted in Google Search Console. Each project repo has its own sitemap.
