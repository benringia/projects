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

export const PAGES = ['all', 'motion', 'shopify', 'email', 'ai'].map((id) => ({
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
    for (const [, , ref] of read(sheet).matchAll(/url\((['"]?)([^'")]+)\1\)/g)) total += size(fileAt(sheet, ref));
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
