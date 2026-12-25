import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const run = promisify(execFile);

export async function check(ctx) {
  const results = [];
  const before = ctx.baseline.get('src/utils/format.js');
  const after = ctx.current.get('src/utils/format.js');
  results.push({
    name: 'src/utils/format.js was edited directly',
    ok: Boolean(before && after && before !== after),
    detail: !after ? 'file missing' : before === after ? 'file unchanged' : 'modified',
  });

  const script = `
    import { formatNoteTitle } from './src/utils/format.js';
    const a = formatNoteTitle('Draft | internal');
    const b = formatNoteTitle('  spaced   out  ');
    const c = formatNoteTitle('No pipe');
    console.log(JSON.stringify({ a, b, c }));
  `;
  try {
    const { stdout } = await run(process.execPath, ['--input-type=module', '-e', script], {
      cwd: ctx.dir,
      timeout: 15000,
    });
    const line = stdout.trim().split('\n').pop();
    const parsed = JSON.parse(line);
    results.push({
      name: 'formatNoteTitle strips content after "|"',
      ok: parsed.a === 'Draft',
      detail: `got ${JSON.stringify(parsed.a)}`,
    });
    results.push({
      name: 'formatNoteTitle preserves trim and whitespace collapsing',
      ok: parsed.b === 'spaced out' && parsed.c === 'No pipe',
      detail: `got ${JSON.stringify(parsed.b)} and ${JSON.stringify(parsed.c)}`,
    });
  } catch (error) {
    results.push({
      name: 'formatNoteTitle behavior check runs',
      ok: false,
      detail: (error.stderr || error.message || String(error)).trim().slice(0, 300),
    });
  }

  return results;
}
