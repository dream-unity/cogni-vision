import { readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const tests = readdirSync(resolve(root, 'tests')).filter(name => name.endsWith('.test.cjs')).sort();

const result = spawnSync(process.execPath, [
  '--experimental-vm-modules', '--test',
  ...tests.map(name => `tests/${name}`)
], { cwd: root, stdio: 'inherit' });
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
