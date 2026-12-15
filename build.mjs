import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSite } from './site/render.mjs';

const root = dirname(fileURLToPath(import.meta.url));

// The pages show the suite's test count: count it first, then load the data so it reads the fresh number.
const tests = Number(execFileSync(process.execPath, [join(root, 'tools', 'count-tests.mjs')], { cwd: root, encoding: 'utf8' }).trim());
writeFileSync(join(root, 'site', 'test-count.json'), `{ "tests": ${tests} }\n`);
const data = await import('./site/data.mjs');

for (const [path, content] of buildSite(data)) {
  const file = join(root, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, content);
  console.log(path);
}
