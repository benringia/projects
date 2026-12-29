import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

export const read = (path) => readFileSync(join(ROOT, path), 'utf8').replace(/\r\n/g, '\n');

export const webpSize = (b) => {
  if (b.length < 30 || b.toString('latin1', 0, 4) !== 'RIFF' || b.toString('latin1', 8, 12) !== 'WEBP') return null;
  const kind = b.toString('latin1', 12, 16);
  if (kind === 'VP8 ') return { width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff };
  if (kind === 'VP8L') {
    return {
      width: 1 + (((b[22] & 0x3f) << 8) | b[21]),
      height: 1 + (((b[24] & 0x0f) << 10) | (b[23] << 2) | ((b[22] & 0xc0) >> 6)),
    };
  }
  if (kind === 'VP8X') return { width: 1 + b.readUIntLE(24, 3), height: 1 + b.readUIntLE(27, 3) };
  return null;
};

export const pngSize = (b) => {
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (b.length < 24 || !b.subarray(0, 8).equals(signature)) return null;
  return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
};

export const PAGES = ['all', 'motion', 'shopify', 'email', 'ai', 'automation'].map((id) => ({
  id,
  path: id === 'all' ? 'index.html' : `${id}/index.html`,
}));

export const pageHtml = (id) => read(PAGES.find((page) => page.id === id).path);

export const attr = (tag, name) => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];

const ENTITIES = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'" };

export const textOf = (markup) =>
  markup
    .replace(/<[^>]*>/g, '')
    .replace(/&(?:amp|lt|gt|quot|#39);/g, (entity) => ENTITIES[entity])
    .replace(/\s+/g, ' ')
    .trim();

// Every URL in a page's tags: href, src, each srcset candidate and the data-live-src a picture plays on hover.
export const pageUrls = (markup) =>
  [...markup.matchAll(/\s(href|src|srcset|data-live-src)="([^"]*)"/g)].flatMap(([, name, value]) =>
    (name === 'srcset' ? value.split(',').map((candidate) => candidate.trim().split(/\s+/)[0]) : [value]));

export const localRefs = (pagePath, markup) => {
  const refs = [];
  for (const value of pageUrls(markup)) {
    if (value === '' || value.startsWith('#') || /^(https:|mailto:)/i.test(value)) continue;
    const target = value.replace(/[#?].*$/, '');
    let path = posix.normalize(posix.join(posix.dirname(pagePath), target));
    if (path === './') path = 'index.html';
    else if (path.endsWith('/')) path += 'index.html';
    refs.push(path);
  }
  return refs;
};

// A script and every module it imports (import ... from './x.js' and import './x.js'), each file once, gzipped.
export const scriptBytes = (path, counted = new Set()) => {
  if (counted.has(path)) return 0;
  counted.add(path);
  const source = readFileSync(join(ROOT, path));
  const imports = [...source.toString('utf8').matchAll(/^\s*import\s+(?:[^'";]+?\s+from\s+)?['"](\.{1,2}\/[^'"]+)['"]/gm)];
  return imports.reduce(
    (total, [, ref]) => total + scriptBytes(posix.normalize(posix.join(posix.dirname(path), ref)), counted),
    gzipSync(source).length,
  );
};

// What a visitor downloads before scrolling: the page, its stylesheets (and the files they name), its scripts
// (and the modules they import) and its pictures that are not lazy. Every file but the pictures and fonts is counted gzipped.
export const firstScreenBytes = (pagePath) => {
  const page = readFileSync(join(ROOT, pagePath));
  const markup = page.toString('utf8');
  const folder = posix.dirname(pagePath);
  const fileAt = (from, ref) => posix.normalize(posix.join(posix.dirname(from), ref.replace(/[#?].*$/, '')));
  const size = (path) => readFileSync(join(ROOT, path)).length;
  let total = gzipSync(page).length;
  for (const [tag] of markup.matchAll(/<link\b[^>]*>/g)) {
    if (attr(tag, 'rel') !== 'stylesheet') continue;
    const sheet = fileAt(`${folder}/x`, attr(tag, 'href'));
    total += gzipSync(readFileSync(join(ROOT, sheet))).length;
    // A #fragment url (the water filter) points inside the page, not at a file.
    for (const [, , ref] of read(sheet).matchAll(/url\((['"]?)([^'")]+)\1\)/g)) {
      if (!ref.startsWith('#')) total += size(fileAt(sheet, ref));
    }
  }
  const scripts = new Set();
  for (const [tag] of markup.matchAll(/<script\b[^>]*>/g)) {
    const src = attr(tag, 'src');
    if (src) total += scriptBytes(fileAt(`${folder}/x`, src), scripts);
  }
  for (const [tag] of markup.matchAll(/<img\b[^>]*>/g)) {
    if (attr(tag, 'loading') === 'lazy') continue;
    total += size(fileAt(`${folder}/x`, attr(tag, 'src')));
  }
  return total;
};

export const hexToRgb = (hex) => {
  const h = hex.replace('#', '');
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
};

const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toSrgb = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
const toOklab = ([r, g, b]) => {
  const [lr, lg, lb] = [r, g, b].map(toLinear);
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
};
const fromOklab = ([L, a, b]) => {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map((c) => Math.min(1, Math.max(0, toSrgb(c))));
};

// CSS color-mix(in oklab, a share, b): share is a's part, 0 to 1
export const mixOklab = (a, b, share) => {
  const [la, lb] = [toOklab(hexToRgb(a)), toOklab(hexToRgb(b))];
  return fromOklab(la.map((v, i) => v * share + lb[i] * (1 - share)));
};

const luminance = (rgb) => {
  const [r, g, b] = rgb.map(toLinear);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

export const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
