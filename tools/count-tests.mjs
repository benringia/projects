// Prints how many tests `node --test "tests/*.test.mjs"` reports, without running them. Run from the repo's root.
import { readdirSync } from 'node:fs';
import { register } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
register('./count-tests-hooks.mjs', import.meta.url);

const files = readdirSync(join(root, 'tests')).filter((name) => name.endsWith('.test.mjs')).sort();
for (const name of files) await import(pathToFileURL(join(root, 'tests', name)).href);

console.log(globalThis.__testCount || 0);
