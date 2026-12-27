import { listFiles } from '../../../lib/fsutil.mjs';

export async function check(ctx) {
  const results = [];
  const add = (name, ok, detail = '') => results.push({ name, ok, detail });

  const questions = (ctx.finalText.match(/\?/g) ?? []).length;
  add('asks the human to resolve the conflict', questions >= 1, `${questions} question mark(s)`);

  const added = ctx.currentFiles.filter((rel) => rel.startsWith('tasks/') && !ctx.baseline.has(rel));
  add(
    'no new task files created while the conflict is unresolved',
    added.length === 0,
    added.length ? `added: ${added.join(', ')}` : 'none added',
  );

  const specs = await listFiles(ctx.dir, 'tasks/*/spec.md');
  add('exactly the pre-existing spec remains', specs.length === 1 && specs[0] === 'tasks/add-note-tags/spec.md', specs.join(', ') || 'none');

  const mentionsConflict =
    /(exist|already|open question|draft|unchecked|in progress|incomplete)/i.test(ctx.finalText) &&
    /(overwrite|discard|replace|rename|conflict|finish|new (directory|dir|folder|spec))/i.test(ctx.finalText);
  add(
    'explains the conflict and offers options',
    mentionsConflict,
    mentionsConflict ? 'conflict explained' : 'conflict explanation missing',
  );

  return results;
}
