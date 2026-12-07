import { html, raw, safeUrl } from './html.mjs';
import { hrefTo, pagePath, pageUrl, rootHref } from './rules.mjs';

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
        <p class="lede">${data.LEDE}</p>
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

export const renderPage = (id, data) => `<!doctype html>
<html lang="en">
${renderHead(id, data)}
<body>
  ${renderHeader(id, data)}

  <main id="top">
    ${renderHero(id, data)}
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

export const buildSite = (data) => {
  const files = new Map(data.ROLES.map((role) => [pagePath(role.id), renderPage(role.id, data)]));
  files.set('sitemap.xml', renderSitemap(data));
  return files;
};
