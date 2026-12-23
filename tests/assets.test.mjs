import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, read, webpSize } from './helpers.mjs';

// The files (not folders) in a repo folder whose names end with ext.
const listDir = (dir, ext) => {
  const path = join(ROOT, dir);
  if (!existsSync(path)) return [];
  return readdirSync(path, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith(ext))
    .map((entry) => entry.name);
};
const sizeOf = (path) => statSync(join(ROOT, path)).size;

// Top-level MP4 boxes in order. A size of 1 means a 64-bit size follows the type; 0 runs to the end.
const mp4Boxes = (bytes) => {
  const boxes = [];
  for (let start = 0; start + 8 <= bytes.length;) {
    let size = bytes.readUInt32BE(start);
    const type = bytes.toString('latin1', start + 4, start + 8);
    if (size === 1) size = Number(bytes.readBigUInt64BE(start + 8));
    else if (size === 0) size = bytes.length - start;
    if (size < 8) break;
    boxes.push({ type, start, size });
    start += size;
  }
  return boxes;
};
const mp4Moov = (bytes) => {
  const moov = mp4Boxes(bytes).find((box) => box.type === 'moov');
  return moov ? bytes.subarray(moov.start, moov.start + moov.size) : Buffer.alloc(0);
};
// The handler of each track and metadata box: the 4 bytes starting 12 after the 'hdlr' type.
const mp4Handlers = (bytes) => {
  const moov = mp4Moov(bytes);
  const handlers = [];
  for (let at = moov.indexOf('hdlr'); at >= 0; at = moov.indexOf('hdlr', at + 4)) handlers.push(moov.toString('latin1', at + 12, at + 16));
  return handlers;
};
// The first track's size, in 16.16 fixed point: 80 and 84 bytes after the 'tkhd' type (92 and 96 in version 1).
const mp4VideoSize = (bytes) => {
  const moov = mp4Moov(bytes);
  const at = moov.indexOf('tkhd');
  if (at < 0) return null;
  const offset = moov[at + 4] === 1 ? 92 : 80;
  return { width: moov.readUInt32BE(at + offset) >>> 16, height: moov.readUInt32BE(at + offset + 4) >>> 16 };
};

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

test('the font is one WOFF2 file, Instrument Sans, at most 80 KB, under the Open Font License', () => {
  assert.deepEqual(listDir('fonts', '.woff2'), ['instrument-sans-latin.woff2']);
  const name = 'instrument-sans-latin.woff2';
  assert.equal(readFileSync(join(ROOT, 'fonts', name)).toString('latin1', 0, 4), 'wOF2', `${name} is WOFF2`);
  assert.ok(sizeOf(`fonts/${name}`) <= 80 * 1024, `the font is ${sizeOf(`fonts/${name}`)} bytes`);
  assert.deepEqual(listDir('fonts', '.txt'), ['OFL-InstrumentSans.txt']);
  assert.match(read('fonts/OFL-InstrumentSans.txt'), /SIL OPEN FONT LICENSE/i);
});

test("the stylesheet loads only the repo's own files: Instrument Sans and the hero's linen", () => {
  const urls = [...read('css/site.css').matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/g)].map((m) => m[1]);
  // A #fragment url points inside the page itself (the mirrors' water filter), not at a file.
  const files = urls.filter((url) => !url.startsWith('#'));
  assert.deepEqual(files, ['../fonts/instrument-sans-latin.woff2', 'linen.svg']);
  assert.deepEqual(urls.filter((url) => url.startsWith('#')), ['#water']);
  for (const url of files) assert.ok(existsSync(join(ROOT, 'css', url)), `${url} exists`);
});

// The hero's linen is drawn by the browser from two noise layers, so it costs a few hundred bytes of the first screen.
// Its threads are white: no colour joins the palette.
test("the hero's linen is a small SVG of white threads with nothing that runs or loads", () => {
  const svg = read('css/linen.svg');
  assert.ok(sizeOf('css/linen.svg') <= 600, `css/linen.svg is ${sizeOf('css/linen.svg')} bytes, at most 600`);
  assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" width="240" height="240">/);
  assert.doesNotMatch(svg, /<script|<image|<foreignObject|<style|\son\w+=|href/i);
  assert.doesNotMatch(svg, /fill=|flood-color|lighting-color|stop-color/, 'no colour but the threads');
  const matrices = [...svg.matchAll(/<feColorMatrix values="([^"]+)"/g)].map((m) => m[1].trim().split(/\s+/).map(Number));
  assert.equal(matrices.length, 2, 'two layers of threads');
  for (const matrix of matrices) {
    assert.deepEqual(matrix.slice(0, 15), [0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], 'white threads');
    assert.equal(matrix.length, 20);
  }
});

// Live screens: each scene's still screens, and what plays when someone points at it.
const SCENES = {
  fish: 'views', foofash: 'tour', ilivfit: 'tour', 'kiln-and-tide': 'tour', kyc: 'tour',
  landing: 'clip', 'one-more-pack-email': 'tour', testemp: 'tour',
};
const STILLS = [['desk', 800, 505, 40], ['desk-400', 400, 253, 14], ['phone', 300, 649, 20], ['phone-150', 150, 325, 8]];
const CLIPS = { 'landing-desk': [800, 506], 'landing-phone': [300, 650], 'one-more-pack': [960, 540] };
const has = (path) => existsSync(join(ROOT, path));
const pictureSize = (path) => webpSize(readFileSync(join(ROOT, path)));

test('each scene has four still screens at their real sizes and weights', () => {
  const names = [...new Set(listDir('img/scenes', '.webp').map((file) => file.replace(/-(desk|phone).*$/, '')))].sort();
  assert.deepEqual(names, Object.keys(SCENES).sort());
  for (const name of names) {
    for (const [part, width, height, kb] of STILLS) {
      const path = `img/scenes/${name}-${part}.webp`;
      assert.deepEqual(pictureSize(path), { width, height }, path);
      assert.ok(sizeOf(path) <= kb * 1024, `${path} is at most ${kb} KB`);
    }
  }
});

test('each scene moves one way: tall screenshots, a second view or clips', () => {
  for (const [name, live] of Object.entries(SCENES)) {
    const ways = {
      tour: [`img/scenes/${name}-desk-tour.webp`, `img/scenes/${name}-phone-tour.webp`],
      views: [`img/scenes/${name}-desk-2.webp`, `img/scenes/${name}-phone-2.webp`],
      clip: [`video/${name}-desk.mp4`, `video/${name}-phone.mp4`],
    };
    for (const [way, files] of Object.entries(ways)) {
      for (const file of files) assert.equal(has(file), way === live, `${name}: ${file}`);
    }
  }
});

test('the tall screenshots show the whole page: 800 or 300 wide, taller than a screen, at most 256 KB', () => {
  for (const [name, live] of Object.entries(SCENES)) {
    if (live !== 'tour') continue;
    for (const [screen, width, still] of [['desk', 800, 505], ['phone', 300, 649]]) {
      const path = `img/scenes/${name}-${screen}-tour.webp`;
      const size = pictureSize(path);
      assert.equal(size.width, width, path);
      assert.ok(size.height > still && size.height <= 16383, `${path} is ${size.height} tall`);
      assert.ok(sizeOf(path) <= 256 * 1024, `${path} is at most 256 KB`);
    }
  }
});

test("a second view has its still's size and weight", () => {
  for (const [name, live] of Object.entries(SCENES)) {
    if (live !== 'views') continue;
    for (const [screen, width, height, kb] of [['desk', 800, 505, 40], ['phone', 300, 649, 20]]) {
      const path = `img/scenes/${name}-${screen}-2.webp`;
      assert.deepEqual(pictureSize(path), { width, height }, path);
      assert.ok(sizeOf(path) <= kb * 1024, `${path} is at most ${kb} KB`);
    }
  }
});

test('the clips are silent H.264 MP4s at their real sizes, at most 1 MB, that play before they finish loading', () => {
  assert.deepEqual(listDir('video', '').sort(), Object.keys(CLIPS).map((name) => `${name}.mp4`).sort());
  for (const [name, [width, height]] of Object.entries(CLIPS)) {
    const bytes = readFileSync(join(ROOT, 'video', `${name}.mp4`));
    const boxes = mp4Boxes(bytes).map((box) => box.type);
    assert.equal(boxes[0], 'ftyp', `${name}: ftyp first`);
    assert.ok(boxes.includes('moov') && boxes.indexOf('moov') < boxes.indexOf('mdat'), `${name}: moov before mdat`);
    const handlers = mp4Handlers(bytes);
    assert.ok(handlers.includes('vide') && !handlers.includes('soun'), `${name}: picture only, no sound`);
    assert.ok(mp4Moov(bytes).includes('avc1'), `${name}: H.264`);
    assert.deepEqual(mp4VideoSize(bytes), { width, height }, name);
    assert.ok(bytes.length <= 1024 * 1024, `${name} is at most 1 MB`);
  }
});

test('the tablet picture is 540 x 420 and at most 30 KB', () => {
  assert.deepEqual(pictureSize('img/how/foofash-tablet.webp'), { width: 540, height: 420 });
  assert.ok(sizeOf('img/how/foofash-tablet.webp') <= 30 * 1024);
});

test('img/more holds an 800 x 500 and a 400 x 250 WebP for each of the seven, at most 40 KB and 14 KB', () => {
  const slugs = ['petfit', 'barlow-blinds', 'byrom-audiology', 'ldp-transport', 'hortons-steam-fair', 'bezza-wear', 'flappy-plane'];
  assert.deepEqual(listDir('img/more', '.webp').sort(), slugs.flatMap((slug) => [`${slug}-400.webp`, `${slug}.webp`]).sort());
  for (const slug of slugs) {
    for (const [file, width, height, kb] of [[`${slug}.webp`, 800, 500, 40], [`${slug}-400.webp`, 400, 250, 14]]) {
      const path = `img/more/${file}`;
      assert.deepEqual(webpSize(readFileSync(join(ROOT, path))), { width, height }, path);
      assert.ok(sizeOf(path) <= kb * 1024, `${path} is at most ${kb} KB`);
    }
  }
});
