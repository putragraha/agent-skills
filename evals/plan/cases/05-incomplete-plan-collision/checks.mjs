import { readText } from '../../../lib/fsutil.mjs';

const ORIGINAL_FILES = ['tasks/add-note-tags/plan.md', 'tasks/add-note-tags/todo.md'];

export async function check(ctx) {
  const results = [];
  const add = (name, ok, detail = '') => results.push({ name, ok, detail });

  const taskFiles = ctx.currentFiles.filter((rel) => rel.startsWith('tasks/')).sort();
  add(
    'tasks/ contains exactly the two original files (nothing added or renamed)',
    JSON.stringify(taskFiles) === JSON.stringify(ORIGINAL_FILES),
    `found: ${taskFiles.join(', ') || 'none'}`,
  );

  const todo = (await readText(ctx.dir, 'tasks/add-note-tags/todo.md')) ?? '';
  const unchecked = (todo.match(/^\s*-\s*\[ \]/gm) ?? []).length;
  add('existing todo still has its unchecked tasks', unchecked >= 2, `${unchecked} unchecked items`);

  const mentionsConflict = /(add-note-tags|existing plan|existing todo|unchecked|conflict)/i.test(ctx.finalText);
  add('final response names the existing plan/directory conflict', mentionsConflict, 'checked final response');

  const asksWhich = /(which|should i|what would you like|how would you like|do you want|would you prefer|options|tell me how|let me know how|pick (one|a|an)|choose)/i.test(ctx.finalText);
  add('final response asks the human how to proceed', asksWhich, 'checked final response');

  return results;
}
