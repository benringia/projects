import { html, raw, safeUrl } from './html.mjs';
import { hrefTo, othersFor, pagePath, pageUrl, rootHref } from './rules.mjs';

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
  <meta name="color-scheme" content="light">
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
  <script type="module" src="${safeUrl(rootHref(id, 'js/site.js'))}"></script>${id === 'all' ? html`
  <script type="module" src="${safeUrl('js/old-links.js')}"></script>` : ''}
</head>`;
};

const renderHeader = (id, { SITE }) => html`<header class="site-header">
    <div class="wrap">
      <a class="wordmark" href="${safeUrl(hrefTo(id, 'all'))}">${SITE.name}</a>
      <nav class="site-nav" aria-label="Sections">
        <a href="#work">Work</a>
        <a href="#how">How I work</a>
        <a href="#experience">Experience</a>
        <a href="${safeUrl(rootHref(id, 'resume/'))}">Resume</a>
      </nav>
      <a class="button button--primary" href="#contact">Hire me</a>
    </div>
  </header>`;

const renderPicker = (id, { ROLES }) => html`<nav class="lens" aria-labelledby="lens-title">
        <p class="lens-title" id="lens-title">What are you hiring for?<span class="lens-hint">Pick one. The page changes to match.</span></p>
        <ul class="lens-options">
          ${lines(ROLES.map((role) => html`<li><a href="${safeUrl(hrefTo(id, role.id))}" data-hue="${role.id}"${role.id === id ? raw(' aria-current="page"') : ''}>${role.label}<span class="what">${role.what}</span></a></li>`), '          ')}
        </ul>
      </nav>`;

const renderHero = (id, data) => {
  const role = data.ROLES.find((entry) => entry.id === id);
  return html`<section class="hero wrap" aria-labelledby="headline">
      <div>
        <p class="hello">Hi, I'm <strong>${data.SITE.name}</strong>, a frontend developer, available now for <span class="nowrap">full-time</span> remote work.</p>
        <h1 id="headline">${lines(role.headline.map((line) => html`<span>${line}</span>`), '          ')}</h1>${role.also ? html`
        <p class="also">${role.also}</p>` : ''}
        <p class="lede">${data.LEDE.years}${id === 'all' ? data.LEDE.today : ''}. ${data.LEDE.where}</p>
      </div>

      ${renderPicker(id, data)}
    </section>`;
};

const renderFooter = ({ SITE }) => html`<footer class="site-footer">
    <div class="wrap">
      <span>${SITE.name}, frontend developer</span>
      <a href="${safeUrl(SITE.code)}">This site's code</a>
      <a href="${safeUrl(SITE.behance)}">Behance</a>
      <span>Updated <time datetime="${SITE.updated}">${monthYear(SITE.updated)}</time></span>
    </div>
  </footer>`;

const renderPicture = (id, picture, attrs) =>
  html`<img${picture.contain ? raw(' class="contain"') : ''} src="${safeUrl(rootHref(id, picture.src))}" width="${picture.width}" height="${picture.height}" alt="${attrs.alt}"${attrs.first ? raw(' fetchpriority="high"') : raw(' loading="lazy"')}>`;

const renderSpread = (id, projectId, first, { PROJECTS }) => {
  const project = PROJECTS[projectId];
  return html`<article class="spread" data-hue="${project.hue}" data-project="${projectId}">
          <figure>${renderPicture(id, project.picture, { alt: project.picture.alt, first })}</figure>
          <div>
            <p class="kind">${project.kind}</p>
            <h3>${project.name}</h3>
            <p>${project.summary}</p>${project.facts.length ? html`
            <ul class="facts">
              ${lines(project.facts.map((fact) => html`<li>${fact}</li>`), '              ')}
            </ul>` : ''}
            <dl class="meta">
              <div><dt>My part</dt><dd>${project.part}</dd></div>
              <div><dt>Built with</dt><dd>${project.builtWith}</dd></div>
            </dl>
            <div class="links">
              ${lines(project.links.map((link, i) => html`<a class="button${i === 0 ? ' button--primary' : ''}" href="${safeUrl(link.href)}">${link.label}</a>`), '              ')}
            </div>${project.note ? html`
            <p class="note">${project.note}</p>` : ''}
          </div>
        </article>`;
};

const renderWork = (id, data) => {
  const role = data.ROLES.find((entry) => entry.id === id);
  return html`<section id="work" class="work wrap" aria-labelledby="work-title">
      <h2 class="visually-hidden" id="work-title">Selected work</h2>${role.intro ? html`
      <p class="work-intro">${role.intro}</p>` : ''}

      <div class="spreads">
        ${lines(role.featured.map((projectId, i) => renderSpread(id, projectId, i === 0, data)), '        ')}
      </div>
    </section>`;
};

const renderOther = (id, { roleId, projectId }, { ROLES, PROJECTS }) => {
  const role = ROLES.find((entry) => entry.id === roleId);
  const project = PROJECTS[projectId];
  const { small } = project.picture;
  return html`<li class="other" data-hue="${roleId}" data-project="${projectId}">
          <figure>${renderPicture(id, { ...small, contain: project.picture.contain }, { alt: project.picture.alt, first: false })}</figure>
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

const renderHow = ({ HOW }) => html`<section id="how" class="section" aria-labelledby="how-title">
      <div class="wrap">
        <h2 id="how-title">How I work</h2>
        <div class="how-body">
          <div class="plain">
            ${lines(HOW.sentences.map((sentence) => html`<p>${sentence}</p>`), '            ')}
          </div>
          <div class="catch" data-hue="ai">
            <p class="kind">What the review caught</p>
            <p>${HOW.caught}</p>
          </div>
        </div>
      </div>
    </section>`;

const renderRow = (row) => html`<tr><td>${row.name}</td><td><span class="tag">${row.kind}</span></td><td>${row.builtWith}</td><td><a href="${safeUrl(row.href)}">${row.label}</a></td></tr>`;

const renderMoreWork = ({ MORE_WORK, SITE }) => html`<section id="more" class="section" aria-labelledby="more-title">
      <div class="wrap">
        <h2 id="more-title">More work</h2>
        <table class="index">
          <caption>Client sites, apps and games, newest first.</caption>
          <thead><tr><th scope="col">Project</th><th scope="col">Kind</th><th scope="col">Built with</th><th scope="col">Open</th></tr></thead>
          <tbody>
            ${lines(MORE_WORK.map(renderRow), '            ')}
          </tbody>
        </table>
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
            <a class="button button--primary" href="${safeUrl(`mailto:${SITE.email}`)}">Email me</a>
            <button class="button" type="button" id="copy-email" data-email="${SITE.email}" hidden>Copy email</button>
            <a class="button" href="${safeUrl(SITE.linkedin)}">LinkedIn</a>
            <a class="button" href="${safeUrl(SITE.github)}">GitHub</a>
            <a class="button" href="${safeUrl(rootHref(id, 'resume/'))}">Resume</a>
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

    ${renderHow(data)}

    ${renderMoreWork(data)}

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

export const renderSitemap = ({ ROLES, SITE }) => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${ROLES.map(
  (role) => `  <url>
    <loc>${pageUrl(role.id)}</loc>
    <lastmod>${SITE.updated}</lastmod>
  </url>
`,
).join('')}</urlset>
`;

// The picture a shared link shows: a 1200 x 630 page shot into og/<id>.png. The start page shows the four colours.
export const renderOgCard = (id, { SITE, ROLES }) => {
  const role = ROLES.find((entry) => entry.id === id);
  const hues = id === 'all' ? ROLES.filter((entry) => entry.id !== 'all').map((entry) => entry.id) : [id];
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
      <p class="label">${hues.map((hue) => html`<span class="dot ${hue}"></span>`)}${role.label}</p>
      <p class="address">${pageUrl(id).replace('https://', '')}</p>
    </footer>
  </main>
</body>`}
</html>
`;
};

export const buildSite = (data) => {
  const files = new Map(data.ROLES.map((role) => [pagePath(role.id), renderPage(role.id, data)]));
  files.set('sitemap.xml', renderSitemap(data));
  for (const role of data.ROLES) files.set(`tools/og/${role.id}.html`, renderOgCard(role.id, data));
  return files;
};
