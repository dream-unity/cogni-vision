import { readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const preservedLegacySuite = 'numbervision-relational.test.cjs';
const tests = readdirSync(resolve(root, 'tests')).filter(name => name.endsWith('.test.cjs')).sort();
if (!tests.includes(preservedLegacySuite)) {
  throw new Error(`The preserved legacy suite is missing: tests/${preservedLegacySuite}`);
}

console.log(`Skipping tests/${preservedLegacySuite}: its archived relational-engine expectations conflict with the currently published NumberVision interface (13 baseline failures before extraction).`);
console.log('Run npm test to include this preserved suite. All other test files run below.');

const result = spawnSync(process.execPath, [
  '--experimental-vm-modules', '--test',
  ...tests.filter(name => name !== preservedLegacySuite).map(name => `tests/${name}`)
], { cwd: root, stdio: 'inherit' });
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
