// This repo is public, and nothing private may go into it: a phone number, the private employer's name (the employers on the public resume may appear), a job site, a tailored
// resume. The words to look for are private themselves, so they live outside every repo, one per line, in
// ~/.private-terms ('#' starts a comment). On a computer without that file those checks are skipped, and say so.
// Run from the repo's root: node --test "tests/*.test.mjs"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, extname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inflateSync } from 'node:zlib';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const TERMS = join(homedir(), '.private-terms');
// The one public resume: general, with no phone number, printed by Chrome from its page (A4, with the headings as
// bookmarks: Playwright's page.pdf with outline: true). The private-terms test reads the page; the tests below tie the
// PDF to it. Never put a tailored resume or one exported from Figma here: those hold the phone number.
const PUBLIC_RESUME = { page: 'resume/index.html', pdf: 'resume/Ben-Clauser-Ringia-Resume.pdf' };
const SKIP = new Set(['.git', 'node_modules', '.superpowers']);
const BINARY = new Set([
  '.avif', '.webp', '.jpg', '.jpeg', '.png', '.gif', '.ico', '.woff2', '.woff', '.ttf', '.eot', '.otf', '.mp4', '.webm',
  '.pdf', '.pyc', '.zip',
]);

// Every file in the repo but git's own (and ignored scratch folders)
function everyFile(dir = ROOT) {
  return readdirSync(dir).flatMap((name) => {
    if (SKIP.has(name)) return [];
    const path = join(dir, name);
    return statSync(path).isDirectory() ? everyFile(path) : [path];
  });
}

const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// A phone number matches however it's spaced (dashes, dots, brackets); a word whatever its case
function matcher(term) {
  const digits = term.replace(/[\s().+-]/g, '');
  if (/^\d{7,}$/.test(digits)) return new RegExp(digits.split('').join('[\\s().-]*'));
  return new RegExp(escape(term), 'i');
}

// The private terms, each with its line in ~/.private-terms; null on a computer without that file
function privateTerms() {
  if (!existsSync(TERMS)) return null;
  const terms = readFileSync(TERMS, 'utf8')
    .split(/\r?\n/)
    .map((line, index) => ({ line: index + 1, text: line.trim() }))
    .filter(({ text }) => text && !text.startsWith('#'))
    .map(({ line, text }) => ({ line, match: matcher(text) }));
  assert.ok(terms.length > 0, `${TERMS} lists no terms`);
  return terms;
}

// A resume or CV by its file type and name
const isResume = (file) => /^\.(pdf|docx?|odt|rtf|pages)$/i.test(extname(file))
  && /(^|[^a-z])(r[eé]sum[eé]|cv)([^a-z]|$)/i.test(basename(file, extname(file)));

test('no file holds a private term (from ~/.private-terms)', (t) => {
  const terms = privateTerms();
  if (!terms) {
    t.skip(`no ${TERMS} on this computer: the private terms aren't checked`);
    return;
  }
  // a hit names the file and the term's line in ~/.private-terms, never the term
  const hits = everyFile()
    .filter((file) => !BINARY.has(extname(file).toLowerCase()))
    .flatMap((file) => {
      const text = readFileSync(file, 'utf8');
      return terms.filter(({ match }) => match.test(text)).map(({ line }) => `${relative(ROOT, file)}: term on line ${line}`);
    });
  assert.deepEqual(hits, []);
});

test('the only resume or CV document is the public one (the others hold a phone number)', () => {
  const documents = everyFile().filter(isResume).map((file) => relative(ROOT, file).replaceAll('\\', '/'));
  assert.deepEqual(documents, [PUBLIC_RESUME.pdf]);
});

test("the public resume PDF is printed from its page: Chrome made it, its title and bookmarks are the page's", () => {
  assert.ok(existsSync(join(ROOT, PUBLIC_RESUME.pdf)), `no ${PUBLIC_RESUME.pdf}`);
  const pdf = readFileSync(join(ROOT, PUBLIC_RESUME.pdf), 'latin1');
  const html = readFileSync(join(ROOT, PUBLIC_RESUME.page), 'utf8');
  const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
  assert.ok(title, 'the page has a title');
  assert.match(pdf, /\/Producer \(Skia\/PDF /, 'printed by Chrome');
  const titles = [...pdf.matchAll(/\/Title \(((?:\\.|[^\\)])*)\)/g)].map(([, text]) => text.replace(/\\(.)/g, '$1'));
  assert.ok(titles.includes(title), "the PDF's title is the page's");
  const headings = [...html.matchAll(/<h([1-3])\b[^>]*>([\s\S]*?)<\/h\1>/g)]
    .map(([, , inner]) => inner.replace(/<[^>]+>/g, '').replaceAll('&amp;', '&').trim());
  assert.deepEqual(titles.filter((text) => text !== title).sort(), headings.sort(), "the PDF's bookmarks are the page's headings");
});

test('the public resume PDF holds no private term (its metadata and every stream opened)', (t) => {
  const terms = privateTerms();
  if (!terms) {
    t.skip(`no ${TERMS} on this computer: the private terms aren't checked`);
    return;
  }
  assert.ok(existsSync(join(ROOT, PUBLIC_RESUME.pdf)), `no ${PUBLIC_RESUME.pdf}`);
  const bytes = readFileSync(join(ROOT, PUBLIC_RESUME.pdf));
  const raw = bytes.toString('latin1');
  const parts = [raw];
  for (const found of raw.matchAll(/(?<!end)stream\r?\n/g)) {
    const start = found.index + found[0].length;
    let stop = raw.indexOf('endstream', start);
    if (stop < 0) continue;
    if (raw[stop - 1] === '\n') stop -= 1;
    if (raw[stop - 1] === '\r') stop -= 1;
    try {
      parts.push(inflateSync(bytes.subarray(start, stop)).toString('latin1'));
    } catch {
      // not a deflated stream: its raw bytes are already in parts[0]
    }
  }
  assert.ok(parts.length > 10, 'the PDF opened');
  const hits = terms.filter(({ match }) => parts.some((part) => match.test(part))).map(({ line }) => `term on line ${line}`);
  assert.deepEqual(hits, []);
});
