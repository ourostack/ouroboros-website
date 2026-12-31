import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const files = readdirSync('tests', { withFileTypes: true })
  .filter((entry) => entry.isFile() && /^[^.].*\.test\..*$/.test(entry.name))
  .map((entry) => join('tests', entry.name))
  .sort();

if (!files.length) {
  console.error('No test files found in tests/ matching *.test.*');
  process.exit(1);
}

const result = spawnSync(process.execPath, ['--test', '--test-timeout=60000', ...files], { stdio: 'inherit' });
if (result.error) console.error(result.error);
process.exit(result.status ?? 1);
