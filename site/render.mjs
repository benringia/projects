import { html, raw, safeUrl } from './html.mjs';
import { briefName, hrefTo, othersFor, pagePath, pageUrl, rootHref, sceneFiles, shelfDesk, shelfHref, shelfOrder, shelfTile } from './rules.mjs';
import { icon } from './icons.mjs';
import { WRITEUP } from './writeup.mjs';

const CSP =
  "default-src 'self'; img-src 'self'; style-src 'self'; font-src 'self'; script-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'";

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const lines = (items, indent = '') => raw(items.map(String).join(`\n${indent}`));

const monthYear = (isoDate) => {
  const [year, month] = isoDate.split('-');
  return `${MONTHS[Number(month) - 1]} ${year}`;
};

const renderHead = (id, { SITE, ROLES }) => {
  const role = ROLES.find((entry) => entry.id === id);
  const url = pageUrl(id);
  const alt = `${SITE.name}: ${role.headline.join(' ')}`;
  return html`<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="dark">
  <meta http-equiv="Content-Security-Policy" content="${raw(CSP)}">
  <title>${role.title}</title>
  <meta name="description" content="${role.description}">
  <link rel="canonical" href="${safeUrl(url)}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="${SITE.name}">
  <meta property="og:title" content="${role.title}">
  <meta property="og:description" content="${role.description}">
  <meta property="og:url" content="${safeUrl(url)}">
  <meta property="og:image" content="${safeUrl(`${SITE.base}og/${id}.png`)}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${alt}">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" href="${safeUrl(rootHref(id, 'app-icon/favicon.ico'))}">
  <link rel="stylesheet" href="${safeUrl(rootHref(id, 'css/site.css'))}">
  <script src="${safeUrl(rootHref(id, 'js/arrive.js'))}"></script>
  <script type="module" src="${safeUrl(rootHref(id, 'js/site.js'))}"></script>${id === 'all' ? html`
  <script type="module" src="${safeUrl('js/old-links.js')}"></script>` : ''}
</head>`;
};

// A button: its label, then the icon its caller names.
const renderButton = ({ label, href, icon: name }, { primary = false } = {}) =>
  html`<a class="button${primary ? ' button--primary' : ''}" href="${safeUrl(href)}">${label}${icon(name)}</a>`;

const renderHeader = (id, { SITE }) => html`<header class="site-header">
    <div class="wrap">
      <a class="wordmark" href="${safeUrl(hrefTo(id, 'all'))}">${SITE.name}</a>
      <nav class="site-nav" aria-label="Sections">
        <a href="#work">Work</a>
        <a href="#how">How I work</a>
        <a href="#experience">Experience</a>
        <a href="${safeUrl(rootHref(id, 'resume/'))}">Resume</a>
      </nav>
      ${renderButton({ label: 'Hire me', href: '#contact', icon: 'mail' }, { primary: true })}
    </div>
  </header>`;

const renderPicker = (id, { ROLES }) => html`<nav class="lens" aria-labelledby="lens-title">
          <p class="lens-title" id="lens-title">What are you hiring for?</p>
          <ul class="lens-options">
            ${lines(ROLES.map((role) => html`<li><a href="${safeUrl(hrefTo(id, role.id))}" data-hue="${role.id}"${role.id === id ? raw(' aria-current="page"><span class="lens-pill" aria-hidden="true"></span>') : raw('>')}<span class="lens-label">${role.tab}</span></a></li>`), '            ')}
          </ul>
        </nav>`;

// A shelf tile's phone picture. The three centre tiles load with the page (the centre one first), the rest wait.
const TILE_SIZES = '(max-width: 900px) 42vw, 200px';
const tilePicture = (id, tile, slot) => {
  const load = slot === 4 ? 'high' : slot === 3 || slot === 5 ? 'eager' : 'lazy';
  const srcset = tile.small ? html` srcset="${[[tile.small, tile.smallWidth], [tile.src, tile.width]].map(([src, width]) => `${fileUrl(id, src)} ${width}w`).join(', ')}" sizes="${TILE_SIZES}"` : '';
  return html`<img src="${fileUrl(id, tile.src)}"${srcset} width="${tile.width}" height="${tile.height}" alt=""${LOADING[load]}>`;
};

// The shelf: all nine projects as phones on one row, the page's lead centre and tallest, each tile a link to its
// project further down. The spot never moves (it is the hover target); js/shelf.js spotlights one tile at a time.
// What a tile plays goes in data-deck with data-live-src (never data-live, which js/live.js wires); the desk window
// over the spotlit tile carries its own. The glow and the mirror are drawn layers; the desk window repeats the
// project on a computer, so it says nothing new to a screen reader.
const renderShelf = (id, { ROLES, PROJECTS }) => html`<div class="shelf">
            ${lines(shelfOrder(id, ROLES).map((projectId, slot) => {
    const project = PROJECTS[projectId];
    const tile = shelfTile(project.picture);
    const desk = shelfDesk(project.picture);
    const tileFile = tile.liveSrc ? html` data-deck="${tile.live}" data-live-src="${fileUrl(id, tile.liveSrc)}"` : '';
    const deskFile = desk.liveSrc ? html` data-deck="${desk.live}" data-live-src="${fileUrl(id, desk.liveSrc)}"` : '';
    const deskSrcset = desk.small ? html` srcset="${`${fileUrl(id, desk.small)} ${desk.smallWidth}w, ${fileUrl(id, desk.src)} ${desk.width}w`}" sizes="400px"` : '';
    return html`<span class="spot" data-slot="${slot}" data-project="${projectId}" data-hue="${project.hue}">
              <a class="tile" href="${safeUrl(shelfHref(id, projectId, project.hue, ROLES))}" data-name="${briefName(project.name)}"${tileFile}>${tilePicture(id, tile, slot)}<span class="tile-tag"><strong>${briefName(project.name)}</strong> <span class="tile-kind">${project.short}</span><span class="visually-hidden">. See project: ${project.name}</span></span></a><span class="tile-glow" aria-hidden="true"></span><span class="mirror" aria-hidden="true"><img src="${fileUrl(id, tile.src)}" width="${tile.width}" height="${tile.height}" alt="" loading="lazy"></span><span class="shelf-desk" aria-hidden="true"${deskFile}><img src="${fileUrl(id, desk.src)}"${deskSrcset} width="${desk.width}" height="${desk.height}" alt="" loading="lazy"><span class="desk-badge">On a computer</span></span>
            </span>`;
  }), '            ')}
          </div>`;

// The water filter for the mirrors: a turbulence surface that never quite settles. The CSS applies it only on the
// rippling shelf (js/shelf.js marks it while the show plays), and only for people who allow motion.
const WATER = raw(`<svg width="0" height="0" aria-hidden="true"><filter id="water" x="-20%" y="-20%" width="140%" height="140%"><feTurbulence type="fractalNoise" baseFrequency="0.012 0.09" numOctaves="2" seed="3" result="noise"><animate attributeName="baseFrequency" dur="7s" values="0.012 0.09;0.016 0.12;0.012 0.09" repeatCount="indefinite"/></feTurbulence><feDisplacementMap in="SourceGraphic" in2="noise" scale="9" xChannelSelector="R" yChannelSelector="G"/></filter></svg>`);

// Under the shelf: which project the spotlight is on, and the script's dots and Pause (hidden until it shows them).
const renderShelfBar = (id, { ROLES, PROJECTS }) => {
  const order = shelfOrder(id, ROLES);
  const projectId = order[4];
  const project = PROJECTS[projectId];
  return html`<div class="hero-deck">
            <span class="hero-dots" aria-hidden="true" hidden>${raw('<i></i>'.repeat(order.length))}</span>
            <p class="hero-now"><span class="hero-now-lead">Now showing</span> <strong>${briefName(project.name)}</strong> <span class="hero-now-kind">${project.short}</span> <a href="#project-${projectId}">See project<span class="visually-hidden">: ${project.name}</span></a></p>
            <button class="hero-pause" type="button" hidden>Pause motion</button>
          </div>`;
};

// The first screen: who Ben is, the page's headline in two halves with the three cards and the deck bar between them,
// how to reach him, then the picker; four facts close it. The h1 stays one sentence in the markup, before the cards:
// the styles put its halves above and below them.
const renderHero = (id, data) => {
  const role = data.ROLES.find((entry) => entry.id === id);
  if (role.headline.length !== 2) throw new Error(`${id}: a headline is two halves, one above the cards and one below`);
  return html`<section class="hero" aria-labelledby="headline">
      <div class="hero-glow" aria-hidden="true"></div>
      <div class="wrap hero-grid">
        <p class="available">Available now for <span class="nowrap">full-time</span> remote work</p>
        <h1 id="headline">${lines(role.headline.map((line) => html`<span>${line}</span>`), '          ')}</h1>
        <div class="hero-stage">
          ${renderShelf(id, data)}
          ${renderShelfBar(id, data)}
          ${WATER}
        </div>
        <p class="lede">${data.LEDE}</p>
        <div class="links hero-links">
          ${renderButton({ label: 'See my work', href: '#work', icon: 'down' }, { primary: true })}
          ${renderButton({ label: 'Email me', href: `mailto:${data.SITE.email}`, icon: 'mail' })}
        </div>${role.also ? html`
        <p class="also">${role.also}</p>` : ''}
      </div>
      <ul class="wrap hero-facts">
        ${lines(data.HERO_FACTS.map(([title, detail]) => html`<li><strong>${title}</strong> <span>${detail}</span></li>`), '        ')}
      </ul>
    </section>
    <div class="lens-band wrap">
        ${renderPicker(id, data)}
    </div>`;
};

const renderFooter = ({ SITE }) => html`<footer class="site-footer">
    <div class="wrap">
      <span>${SITE.name}, frontend developer</span>
      <a href="${safeUrl(SITE.code)}">This site's code</a>
      <a href="${safeUrl(SITE.behance)}">Behance</a>
      <span>Updated <time datetime="${SITE.updated}">${monthYear(SITE.updated)}</time></span>
    </div>
  </footer>`;

// What the browser picks a still's width from: a featured project's picture, or a More than card's.
const SIZES = {
  spread: { desk: '(max-width: 900px) 58vw, min(410px, 31vw)', phone: '(max-width: 900px) 17vw, min(120px, 9.2vw)' },
  other: { desk: '(max-width: 700px) 94px, min(235px, 18vw)', phone: '(max-width: 700px) 28px, min(70px, 5.4vw)' },
};
// The hero cards' pictures load with the page, the front one first; every other picture waits until it is near.
const LOADING = { high: raw(' fetchpriority="high"'), eager: '', lazy: raw(' loading="lazy"') };

const fileUrl = (id, path) => safeUrl(rootHref(id, path));

const renderStill = (id, screen, sizes, load) =>
  html`<img src="${fileUrl(id, screen.src)}" srcset="${fileUrl(id, screen.small)} ${screen.smallWidth}w, ${fileUrl(id, screen.src)} ${screen.width}w" sizes="${sizes}" width="${screen.width}" height="${screen.height}" alt=""${LOADING[load]}>`;

// A computer and a phone drawn in HTML, so their screens can move; the scene is one picture to a screen reader.
const renderScene = (id, projectId, picture, { small }) => {
  const { desk, phone } = sceneFiles(picture.scene, picture.live);
  const sizes = SIZES[small ? 'other' : 'spread'];
  return html`<div class="scene" data-project="${projectId}" data-live="${picture.live}" role="img" aria-label="${picture.alt}">
            <div class="scene-window"><div class="scene-bar"></div><div class="scene-screen" data-live-src="${fileUrl(id, desk.live)}">${renderStill(id, desk, sizes.desk, 'lazy')}</div></div>
            <div class="scene-phone"><div class="scene-screen" data-live-src="${fileUrl(id, phone.live)}">${renderStill(id, phone, sizes.phone, 'lazy')}</div></div>
          </div>`;
};

const renderFlat = (id, projectId, picture, { small }) => {
  const shown = small ? picture.small : picture;
  if (!shown) throw new Error(`${projectId} has no small picture for a More than card`);
  const clip = picture.live === 'clip' ? html` data-live-src="${fileUrl(id, picture.clip)}"` : '';
  return html`<div class="flat" data-live="${picture.live}"${clip}><img src="${fileUrl(id, shown.src)}" width="${shown.width}" height="${shown.height}" alt="${picture.alt}"${LOADING.lazy}></div>`;
};

const renderPicture = (id, projectId, project, options) => (project.picture.scene
  ? renderScene(id, projectId, project.picture, options)
  : renderFlat(id, projectId, project.picture, options));

// A project's buttons; a write-up, a page of this site, goes after the first one.
const projectLinks = (id, { links, writeup }) => (writeup
  ? [links[0], { label: 'Read the write-up', href: rootHref(id, writeup), icon: 'document' }, ...links.slice(1)]
  : links);

const renderSpread = (id, projectId, { PROJECTS }) => {
  const project = PROJECTS[projectId];
  return html`<article class="spread" id="project-${projectId}" data-hue="${project.hue}" data-project="${projectId}">
          <figure>${renderPicture(id, projectId, project, { small: false })}</figure>
          <div>
            <p class="kind">${project.kind}</p>
            <h3>${project.name}</h3>
            <p class="line">${project.line}</p>
            <details class="more">
              <summary>Read more<span class="visually-hidden"> about ${project.name}</span></summary>
              <div class="more-body">${project.summary !== project.line ? html`
                <p>${project.summary}</p>` : ''}${project.facts.length ? html`
                <ul class="facts">
                  ${lines(project.facts.map((fact) => html`<li>${fact}</li>`), '                  ')}
                </ul>` : ''}
                <dl class="meta"><div><dt>My part</dt><dd>${project.part}</dd></div></dl>
              </div>
            </details>
            <dl class="meta">
              <div><dt>Built with</dt><dd>${project.builtWith}</dd></div>
            </dl>
            <div class="links">
              ${lines(projectLinks(id, project).map((link, i) => renderButton(link, { primary: i === 0 })), '              ')}
            </div>${project.note ? html`
            <p class="note">${project.note}</p>` : ''}
          </div>
        </article>`;
};

const renderWork = (id, data) => {
  const role = data.ROLES.find((entry) => entry.id === id);
  return html`<section id="work" class="work wrap" aria-labelledby="work-title">
      <h2 class="visually-hidden" id="work-title">Selected work</h2>

      <div class="spreads">
        ${lines(role.featured.map((projectId) => renderSpread(id, projectId, data)), '        ')}
      </div>
    </section>`;
};

const renderOther = (id, { roleId, projectId }, { ROLES, PROJECTS }) => {
  const role = ROLES.find((entry) => entry.id === roleId);
  const project = PROJECTS[projectId];
  return html`<li class="other" id="project-${projectId}" data-hue="${roleId}" data-project="${projectId}">
          <figure>${renderPicture(id, projectId, project, { small: true })}</figure>
          <p class="kind">${role.label}</p>
          <h3>${project.name}</h3>
          <p>${project.line}</p>
          <a href="${safeUrl(hrefTo(id, roleId))}">${role.see}</a>
        </li>`;
};

const renderMoreThan = (id, data) => {
  if (id === 'all') return '';
  const role = data.ROLES.find((entry) => entry.id === id);
  return html`

    <section id="more-than" class="more-than wrap" aria-labelledby="more-than-title">
      <h2 id="more-than-title">${role.moreThan}</h2>
      <ul class="others">
        ${lines(othersFor(id, data.ROLES).map((other) => renderOther(id, other, data)), '        ')}
      </ul>
    </section>`;
};

const renderDesignPic = (id, { widths }) => html`<div class="vis vis-design" data-w="desk">
              <div class="rframe">
                ${lines(widths.map((width) => html`<img class="w-${width.w}" src="${fileUrl(id, width.src)}" alt="" loading="lazy" width="${width.width}" height="${width.height}" data-label="${width.label}">`), '                ')}
              </div>
              <span class="rframe-w">${widths[2].label}</span>
            </div>`;

const renderBuildPic = (id, { terminal, review }) => html`<div class="vis vis-build">
              <div class="term">
                ${lines(terminal.map((text, i) => html`<span class="tl ${['cmd', 'dim', 'ok'][i]}">${text}</span>`), '                ')}
              </div>
              <div class="review">
                <strong>${review.title}</strong>
                <p>${review.found}</p>
                <p class="fixed">${review.fixed}</p>
              </div>
            </div>`;

const renderMeasurePic = (id, { measures }) => html`<div class="vis vis-measure">
              ${lines(measures.map((m) => html`<div class="stat"><b><span class="num" data-value="${m.value}" data-digits="${m.digits}">${m.value.toFixed(m.digits)}</span>${m.unit}</b><span>${m.label}</span></div>`), '              ')}
            </div>`;

const STEP_PICS = { design: renderDesignPic, build: renderBuildPic, measure: renderMeasurePic };

const renderStep = (id, step, HOW) => html`<li class="step" data-step="${step.id}">
            <div class="step-pic">
              ${STEP_PICS[step.id](id, HOW)}
            </div>
            <h3>${step.title}</h3>
            <p>${step.text}</p>
          </li>`;

const renderHow = (id, { HOW }) => html`<section id="how" class="section how" aria-labelledby="how-title">
      <div class="wrap">
        <h2 id="how-title">How I work</h2>
        <div class="how-main">
          <ol class="steps">
            ${lines(HOW.steps.map((step) => renderStep(id, step, HOW)), '            ')}
          </ol>
          <details class="more" data-hue="ai">
            <summary>What the review caught</summary>
            <div class="more-body"><p>${HOW.caught}</p></div>
          </details>
        </div>
      </div>
    </section>`;

const renderRow = (id, row) => {
  const { picture } = row;
  const pic = picture
    ? html`<span class="row-pic"><img src="${fileUrl(id, picture.small)}" srcset="${fileUrl(id, picture.small)} ${picture.smallWidth}w, ${fileUrl(id, picture.src)} ${picture.width}w" sizes="(max-width: 900px) 60px, 340px" width="${picture.width}" height="${picture.height}" alt="" loading="lazy"></span>`
    : html`<span class="row-pic row-tile" aria-hidden="true">${row.name}</span>`;
  return html`<li class="work-row" data-hue="${row.hue}">${pic}<a class="row-name" href="${safeUrl(row.href)}">${row.name}</a><span class="row-kind">${row.kind}</span><span class="row-stack">${row.builtWith}</span><span class="row-open">${row.label}</span></li>`;
};

const renderMoreWork = (id, { MORE_WORK, SITE }) => html`<section id="more" class="section" aria-labelledby="more-title">
      <div class="wrap">
        <h2 id="more-title">More work</h2>
        <p class="visually-hidden">Client sites, apps and games, newest first.</p>
        <ul class="work-list">
          ${lines(MORE_WORK.map((row) => renderRow(id, row)), '          ')}
        </ul>
        <p class="older">Older practice projects (JavaScript exercises and small games) are on <a href="${safeUrl(SITE.github)}">GitHub</a>.</p>
      </div>
    </section>`;

const renderExperience = ({ EXPERIENCE }) => html`<section id="experience" class="section" aria-labelledby="experience-title">
      <div class="wrap">
        <h2 id="experience-title">Experience</h2>
        <ol class="timeline" reversed>
          ${lines(EXPERIENCE.map((job) => html`<li><time>${job.when}</time><div><strong>${job.role}</strong><span>${job.text}</span></div></li>`), '          ')}
        </ol>
      </div>
    </section>`;

const renderContact = (id, { SITE, FACTS }) => html`<section id="contact" class="section contact" aria-labelledby="contact-title">
      <div class="wrap">
        <div>
          <h2 id="contact-title">Send me the job post.</h2>
          <p>Tell me what you're hiring for and I'll answer with the work that fits it.</p>
          <div class="links">
            ${renderButton({ label: 'Email me', href: `mailto:${SITE.email}`, icon: 'mail' }, { primary: true })}
            <button class="button" type="button" id="copy-email" data-email="${SITE.email}" hidden><span class="copy-label">Copy email</span>${icon('copy')}</button>
            ${renderButton({ label: 'LinkedIn', href: SITE.linkedin, icon: 'external' })}
            ${renderButton({ label: 'GitHub', href: SITE.github, icon: 'external' })}
            ${renderButton({ label: 'Resume', href: rootHref(id, 'resume/'), icon: 'document' })}
          </div>
          <p class="visually-hidden" id="copy-status" aria-live="polite"></p>
        </div>
        <dl class="hire-facts">
          ${lines(FACTS.map(([term, detail]) => html`<div><dt>${term}</dt><dd>${detail}</dd></div>`), '          ')}
        </dl>
      </div>
    </section>`;

const renderBody = (id, data) => html`${renderHero(id, data)}

    ${renderWork(id, data)}${renderMoreThan(id, data)}

    ${renderHow(id, data)}

    ${renderMoreWork(id, data)}

    ${renderExperience(data)}

    ${renderContact(id, data)}`;

export const renderPage = (id, data) => `<!doctype html>
<html lang="en">
${renderHead(id, data)}
<body>
  ${renderHeader(id, data)}

  <main id="top">
    ${renderBody(id, data)}
  </main>

  ${renderFooter(data)}
</body>
</html>
`;

// The write-up sits two folders down, so its own links climb two levels.
const up = (path) => `../../${path}`;

export const renderWriteup = ({ SITE }) => {
  const url = `${pageUrl('all')}${WRITEUP.path}`;
  const { picture, scores, stillFailing } = WRITEUP;
  const page = html`<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="dark">
  <meta http-equiv="Content-Security-Policy" content="${raw(CSP)}">
  <title>${WRITEUP.title}</title>
  <meta name="description" content="${WRITEUP.description}">
  <link rel="canonical" href="${safeUrl(url)}">
  <meta property="og:type" content="article">
  <meta property="og:site_name" content="${SITE.name}">
  <meta property="og:title" content="${WRITEUP.title}">
  <meta property="og:description" content="${WRITEUP.description}">
  <meta property="og:url" content="${safeUrl(url)}">
  <meta property="og:image" content="${safeUrl(`${SITE.base}og/automation.png`)}">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" href="${safeUrl(up('app-icon/favicon.ico'))}">
  <link rel="stylesheet" href="${safeUrl(up('css/site.css'))}">
  <link rel="stylesheet" href="${safeUrl(up('css/writeup.css'))}">
  <script type="module" src="${safeUrl(up('js/header.js'))}"></script>
</head>
<body>
  <header class="site-header">
    <div class="wrap">
      <a class="wordmark" href="../../">${SITE.name}</a>
      <nav class="site-nav" aria-label="Sections">
        <a href="../">AI automation</a>
        <a href="${safeUrl(up('resume/'))}">Resume</a>
      </nav>
      ${renderButton({ label: 'Hire me', href: `mailto:${SITE.email}`, icon: 'mail' }, { primary: true })}
    </div>
  </header>

  <main class="writeup">
    <article class="wrap">
      <h1>${WRITEUP.headline}</h1>
      <p class="writeup-lede">${WRITEUP.lede}</p>
      <figure><img src="${safeUrl(up(picture.src))}" srcset="${safeUrl(up(picture.small))} ${picture.smallWidth}w, ${safeUrl(up(picture.src))} ${picture.width}w" sizes="(max-width: 800px) 100vw, 720px" width="${picture.width}" height="${picture.height}" alt="${picture.alt}"></figure>

      <h2>How it works</h2>
      <ol>
        ${lines(WRITEUP.steps.map((step) => html`<li>${step}</li>`), '        ')}
      </ol>

      <h2>Scores</h2>
      <p>${scores.intro}</p>
      <table>
        <caption>${scores.caption}</caption>
        <thead><tr>${lines(scores.columns.map((column) => html`<th scope="col">${column}</th>`))}</tr></thead>
        <tbody>
          ${lines(scores.rows.map(([measure, model, rules]) => html`<tr><th scope="row">${measure}</th><td>${model}</td><td>${rules}</td></tr>`), '          ')}
        </tbody>
      </table>
      <p>${scores.note}</p>

      <h2>What failed and what I changed</h2>
      <dl>
        ${lines(WRITEUP.fixed.map(([failure, change]) => html`<div><dt>${failure}</dt><dd>${change}</dd></div>`), '        ')}
      </dl>

      <h2>What still fails</h2>
      <p>${stillFailing.intro}</p>
      <ul>
        ${lines(stillFailing.items.map((item) => html`<li>${item}</li>`), '        ')}
      </ul>

      <h2>Cost and time</h2>
      <p>${WRITEUP.cost}</p>
      <div class="links">
        ${lines(WRITEUP.links.map((link, i) => renderButton({ ...link, href: link.href ?? `mailto:${SITE.email}` }, { primary: i === 0 })), '        ')}
      </div>
    </article>
  </main>

  ${renderFooter({ SITE })}
</body>`;
  return `<!doctype html>\n<html lang="en">\n${page}\n</html>\n`;
};

export const renderSitemap = ({ ROLES, SITE }) => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[...ROLES.map((role) => pageUrl(role.id)), `${pageUrl('all')}${WRITEUP.path}`].map(
  (url) => `  <url>
    <loc>${url}</loc>
    <lastmod>${SITE.updated}</lastmod>
  </url>
`,
).join('')}</urlset>
`;

// The picture a shared link shows: a 1200 x 630 page shot into og/<id>.png
export const renderOgCard = (id, { SITE, ROLES }) => {
  const role = ROLES.find((entry) => entry.id === id);
  return `<!doctype html>
<html lang="en">
${html`<head>
  <meta charset="utf-8">
  <meta name="robots" content="noindex">
  <meta http-equiv="Content-Security-Policy" content="${raw(CSP)}">
  <title>Share picture: ${role.label}</title>
  <link rel="stylesheet" href="../../css/og.css">
</head>
<body>
  <main class="card">
    <p class="who"><strong>${SITE.name}</strong>, frontend developer</p>
    <h1>${lines(role.headline.map((line) => html`<span>${line}</span>`), '      ')}</h1>
    <footer>
      <p class="label">${role.label}</p>
      <p class="address">${pageUrl(id).replace('https://', '')}</p>
    </footer>
  </main>
</body>`}
</html>
`;
};

export const buildSite = (data) => {
  const files = new Map(data.ROLES.map((role) => [pagePath(role.id), renderPage(role.id, data)]));
  files.set(`${WRITEUP.path}index.html`, renderWriteup(data));
  files.set('sitemap.xml', renderSitemap(data));
  for (const role of data.ROLES) files.set(`tools/og/${role.id}.html`, renderOgCard(role.id, data));
  return files;
};
