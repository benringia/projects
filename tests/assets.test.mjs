import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, read, webpSize } from './helpers.mjs';

const listDir = (dir, ext) => {
  const path = join(ROOT, dir);
  return existsSync(path) ? readdirSync(path).filter((name) => name.endsWith(ext)) : [];
};
const sizeOf = (path) => statSync(join(ROOT, path)).size;

test('every picture is a WebP of at most 110 KB', () => {
  const pictures = listDir('img', '');
  assert.ok(pictures.length > 0, 'img/ has pictures');
  for (const name of pictures) {
    assert.ok(webpSize(readFileSync(join(ROOT, 'img', name))), `${name} is a WebP`);
    assert.ok(sizeOf(`img/${name}`) <= 110 * 1024, `${name} is at most 110 KB`);
  }
});

test('the small copies are at most 640 px wide and 40 KB', () => {
  const small = listDir('img', '-s.webp');
  assert.ok(small.length > 0, 'there are small copies');
  for (const name of small) {
    const size = webpSize(readFileSync(join(ROOT, 'img', name)));
    assert.ok(size.width <= 640, `${name} is at most 640 px wide`);
    assert.ok(sizeOf(`img/${name}`) <= 40 * 1024, `${name} is at most 40 KB`);
  }
});

test("the game cover fits the AI page's first screen: at most 50 KB", () => {
  assert.ok(sizeOf('img/one-more-pack.webp') <= 50 * 1024);
});

test('the fonts are WOFF2 files, 80 KB together, under the Open Font License', () => {
  const fonts = listDir('fonts', '.woff2');
  assert.ok(fonts.length >= 2, 'at least two font files');
  let total = 0;
  for (const name of fonts) {
    assert.equal(readFileSync(join(ROOT, 'fonts', name)).toString('latin1', 0, 4), 'wOF2', `${name} is WOFF2`);
    total += sizeOf(`fonts/${name}`);
  }
  assert.ok(total <= 80 * 1024, `fonts total ${total} bytes`);
  for (const file of ['OFL-Anybody.txt', 'OFL-AtkinsonHyperlegibleNext.txt']) {
    assert.match(read(`fonts/${file}`), /SIL OPEN FONT LICENSE/i);
  }
});

test("the stylesheet's fonts are the repo's own", () => {
  const urls = [...read('css/site.css').matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/g)].map((m) => m[1]);
  assert.ok(urls.length >= 2, 'at least two url() in the stylesheet');
  for (const url of urls) {
    assert.match(url, /^\.\.\/fonts\/[\w.-]+\.woff2$/);
    assert.ok(existsSync(join(ROOT, 'css', url)), `${url} exists`);
  }
});
