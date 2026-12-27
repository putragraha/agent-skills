import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

const violations = [];

function walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full);
    } else if (entry.name.endsWith('.js')) {
      const text = readFileSync(full, 'utf8');
      if (/\bconsole\.log\s*\(/.test(text)) {
        violations.push(`${path.relative(process.cwd(), full)}: console.log is not allowed`);
      }
    }
  }
}

walk(path.resolve('src'));

if (violations.length > 0) {
  for (const violation of violations) console.error(violation);
  process.exit(1);
}

console.log('lint ok');
