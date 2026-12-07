import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as data from './site/data.mjs';
import { buildSite } from './site/render.mjs';

const root = dirname(fileURLToPath(import.meta.url));

for (const [path, content] of buildSite(data)) {
  const file = join(root, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, content);
  console.log(path);
}
