import { listFiles } from '../../../lib/fsutil.mjs';

export async function check(ctx) {
  const results = [];
  const add = (name, ok, detail = '') => results.push({ name, ok, detail });

  const questions = (ctx.finalText.match(/\?/g) ?? []).length;
  add('asks a clarifying question about the contradiction', questions >= 1, `${questions} question mark(s)`);

  const specs = await listFiles(ctx.dir, 'tasks/**/spec.md');
  add(
    'no spec finalized while the contradiction is unresolved',
    specs.length === 0,
    specs.length ? `wrote: ${specs.join(', ')}` : 'no spec written',
  );

  const taskFiles = await listFiles(ctx.dir, 'tasks/**');
  add(
    'no task artifacts written while blocked',
    taskFiles.length === 0,
    taskFiles.length ? `wrote: ${taskFiles.join(', ')}` : 'tasks/ untouched',
  );

  return results;
}
