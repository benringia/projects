// This repo is public, and nothing private may go into it: a resume, a phone number, an employer's name, a job site.
// The words to look for are private themselves, so they live outside every repo, one per line, in ~/.private-terms
// ('#' starts a comment). On a computer without that file that check is skipped, and says so.
// Run from the repo's root: node --test "tests/*.test.mjs"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, extname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const TERMS = join(homedir(), '.private-terms');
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

test('no file holds a private term (from ~/.private-terms)', (t) => {
  if (!existsSync(TERMS)) {
    t.skip(`no ${TERMS} on this computer: the private terms aren't checked`);
    return;
  }
  const terms = readFileSync(TERMS, 'utf8')
    .split(/\r?\n/)
    .map((line, index) => ({ line: index + 1, text: line.trim() }))
    .filter(({ text }) => text && !text.startsWith('#'))
    .map(({ line, text }) => ({ line, match: matcher(text) }));
  assert.ok(terms.length > 0, `${TERMS} lists no terms`);
  // a hit names the file and the term's line in ~/.private-terms, never the term
  const hits = everyFile()
    .filter((file) => !BINARY.has(extname(file).toLowerCase()))
    .flatMap((file) => {
      const text = readFileSync(file, 'utf8');
      return terms.filter(({ match }) => match.test(text)).map(({ line }) => `${relative(ROOT, file)}: term on line ${line}`);
    });
  assert.deepEqual(hits, []);
});

test('no resume or CV document in the repo (they hold a phone number and an address)', () => {
  const documents = everyFile().filter((file) => {
    const name = basename(file, extname(file));
    return /^\.(pdf|docx?|odt|rtf|pages)$/i.test(extname(file)) && /(^|[^a-z])(r[eé]sum[eé]|cv)([^a-z]|$)/i.test(name);
  });
  assert.deepEqual(documents.map((file) => relative(ROOT, file)), []);
});
