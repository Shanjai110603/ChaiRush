// Fails the build when everything shipped is over the first-load budget.
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const BUDGET = 3 * 1024 * 1024;
const total = readdirSync('dist', { recursive: true })
  .map((name) => statSync(join('dist', name)))
  .filter((stat) => stat.isFile())
  .reduce((sum, stat) => sum + stat.size, 0);

console.log(`dist is ${(total / 1024 / 1024).toFixed(2)} MB uncompressed (budget 3 MB)`);
if (total > BUDGET) process.exit(1);
