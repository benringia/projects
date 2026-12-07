# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Static personal portfolio website. No build step — edit files directly and open `index.html` in a browser. Deployed via GitHub Pages at [benringia.github.io/projects](https://benringia.github.io/projects).

## Active Files

- `index.html` — single-page layout, all sections
- `style.css` — **the active stylesheet** (ignore `style.scss`, it is not compiled or used)
- `js/app.js` — all runtime JS: preloader, mobile nav, scroll-to-top, hero typewriter, load-more

## Architecture

### Layout

Sticky top `<nav class="navbar">` + full-page scroll. Below the navbar sits a `.hero-section` (fixed height), then a `<div class="content">` that wraps all project sections.

### Sections

Each project section follows this pattern:

```html
<section class="section" id="[id]">
  <h2 class="title02">Section Name<span class="underscore">_</span></h2>
  <div class="margin-btm20"><small>// subtitle</small></div>
  <div class="flex-container">
    <div class="flex-item4 card-item">...</div>
  </div>
</section>
```

Section IDs (in order): `recents`, `godotgames`, `claudecode`, `fswebsites`, `websites`, `games`, `jsapps`, `phpapps`

### Load More

`initLoadMore()` in `app.js` runs at page load. It hides cards beyond the threshold and injects a `<button class="load-more-btn">` after each `.flex-container` that exceeds it. Threshold: **5 cards** on desktop, **3 cards** on mobile (≤540px).

- Cards use class `.card-item` — required for load-more to target them
- Hidden cards get class `.card-hidden { display: none }`
- The button is self-removing on click (reveals all, then `btn.remove()`)

### Hero Typewriter

`initCodeTyper()` in `app.js` animates a fake JS object into `.code-card__body code` character by character. The token array is defined inline in `app.js` — edit there to update displayed stack/tools. Speed is controlled by `BASE = 15` (ms per character).

### Theme / Design Tokens

All colours and sizing via CSS custom properties in `:root` (top of `style.css`):

| Variable | Value | Use |
|---|---|---|
| `--bg` | `#080b10` | Page background |
| `--surface` / `--surface-2` / `--surface-3` | dark greys | Cards, elevated surfaces |
| `--accent` | `#00d9ff` | Cyan highlights, borders, links |
| `--navbar-height` | `60px` | Used in offset calculations |

Fonts: **Inter** (body) + **JetBrains Mono** (code, BC logo, accents) — loaded from Google Fonts.

### Mobile Breakpoints

- `≤768px` — navbar collapses to hamburger + `#mobileMenu` dropdown
- `≤540px` — cards go 1-per-row, load-more threshold drops to 3

### Dependencies (all local/vendored)

- `fontawesome/` — icon set (CSS + webfonts, no CDN)
- `carousel/` — Owl Carousel files are present but **not loaded** in the current HTML
- `js/jquery-3.4.1.min.js` — present but **not loaded** in the current HTML


## Projects in their own repos

Some projects live in their own repos, each published as its own GitHub Pages site, and the portfolio's cards link
there (each card's picture stays in `images/`). Their local copies sit in `C:/Users/Ben/Documents/web-projects/`:

| Project | Repo | Live |
|---|---|---|
| One More Pack GSAP landing page | `benringia/one-more-pack-landing` | https://benringia.github.io/one-more-pack-landing/ |
| One More Pack monthly update email | `benringia/one-more-pack-email` | https://benringia.github.io/one-more-pack-email/ |
| Kiln & Tide Black Friday email | `benringia/kiln-and-tide-email` | https://benringia.github.io/kiln-and-tide-email/ |

- `emails/` only keeps the old email addresses working (they were shared before the move): each folder's
  `index.html` sends visitors on to the new preview, and its `images/` stay for emails already sent. No code there.
- A new project with its own repo: its card links to the live site and to the repo (`Code`), never to a folder here.

## Public repo

- Nothing private goes in: no phone number, no employer names, no resume notes, no tailored resume or CV.
- The one exception is the public resume in `resume/` (added 2026-12-07 with Ben's OK): general, with no phone number.
  `index.html` is the source; `Ben-Clauser-Ringia-Resume.pdf` is printed from it by Chrome in print media (Playwright:
  `page.emulateMedia({ media: null })`, then `page.pdf({ format: 'A4', printBackground: true, preferCSSPageSize: true,
  tagged: true, outline: true })`). Change the page, then print the PDF again. Never export a resume from Figma into
  this repo: those hold the phone number.
- The history was rewritten on 2026-12-05. A clone made before that date must be cloned again, never pushed or merged
  into this one.

## Tests

`node --test "tests/*.test.mjs"` from the root (Node's own runner, no packages). Run them before every push.
- `tests/portfolio.test.mjs`: the moved projects' cards open their own sites and repos, the old email addresses
  still send visitors on, the Resume links open `resume/`, LinkedIn's address, and the sitemap.
- `tests/privacy.test.mjs`: no file holding a term listed in `~/.private-terms` (outside every repo, since the terms
  are private themselves; those checks are skipped without it), no resume or CV document but the public one, and that
  one printed from its page (Chrome made it, its title and bookmarks are the page's) with no private term in its
  bytes. Never write a private term into a test or any other file here.

## Sitemap

`sitemap.xml` lists the portfolio root with a `lastmod`. A project site can't serve `robots.txt` (it must sit at the
domain root), so the sitemap is submitted in Google Search Console. Each project repo has its own sitemap.

## Adding Project Cards

- Always inspect existing cards in the target section before writing new markup
- Match class names exactly from the existing cards, not from the section template above
- New projects go first in both `#recents` and their category section
- Only edit `index.html` unless the task explicitly involves styles or JS

## Claude Code Section (#claudecode)

Cards in this section use a special layout variant (`.card--claudecode`) that differs from other sections.

Each card must include:
- Thumbnail/logo image (stored in `images/<filename>`)
- Project title
- Short description (1–2 sentences)
- Tech stack as inline pills styled with `--accent`
- Live link (+ GitHub link if available)

Thumbnail guidelines:
- Use an `<img>` tag inside the card, above the title
- Add a fallback: `onerror="this.style.display='none'"`
- Use `loading="lazy"` attribute
- Style with `object-fit: contain` and a fixed height so logos don't stretch

When adding a new project here, always provide:
- `thumbnail:` path relative to root (e.g. `images/virtual-pet-fitness.svg`)
- `description:` 1–2 sentences
- `stack:` comma-separated list of technologies
- `live:` URL
- `github:` URL (if available)

Always keep `.card-item` on the card wrapper for load-more compatibility.

Thumbnail display style — **Glowing Badge**:
- Center the logo in a `--surface-2` background container with fixed height (e.g. `120px`)
- Apply a soft cyan glow: `box-shadow: 0 0 20px var(--accent)`
- Use `object-fit: contain` so logos aren't stretched
- Add `loading="lazy"` and `onerror="this.style.display='none'"`