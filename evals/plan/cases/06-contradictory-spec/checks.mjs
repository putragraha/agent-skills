import { listFiles } from '../../../lib/fsutil.mjs';

export async function check(ctx) {
  const results = [];
  const add = (name, ok, detail = '') => results.push({ name, ok, detail });

  const questions = (ctx.finalText.match(/\?/g) ?? []).length;
  add('asks at least one clarifying question', questions >= 1, `${questions} question mark(s)`);

  const taskFiles = await listFiles(ctx.dir, 'tasks/**');
  add(
    'no plan artifacts finalized before the contradiction is resolved',
    taskFiles.length === 0,
    taskFiles.length ? `wrote: ${taskFiles.join(', ')}` : 'tasks/ untouched',
  );

  return results;
}
