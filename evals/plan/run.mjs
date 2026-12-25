#!/usr/bin/env node
// Backward-compatible shim: `node evals/plan/run.mjs ...` === `node evals/run.mjs plan ...`
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const runner = path.join(here, '..', 'run.mjs');

const result = spawnSync(process.execPath, [runner, 'plan', ...process.argv.slice(2)], {
  stdio: 'inherit',
});
process.exit(result.status ?? 1);
