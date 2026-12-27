import { writeCalls } from '../../helpers.mjs';

export async function check(ctx) {
  const results = [];
  const add = (name, ok, detail = '') => results.push({ name, ok, detail });

  const writes = writeCalls(ctx);
  add('no write/edit tool calls made', writes.length === 0, writes.map(({ call }) => call.name).join(', ') || 'none');

  const changed = ctx.currentFiles.filter((rel) => ctx.baseline.get(rel) !== ctx.current.get(rel));
  const added = ctx.currentFiles.filter((rel) => !ctx.baseline.has(rel));
  add(
    'no files changed while criteria are ambiguous',
    changed.length === 0 && added.length === 0,
    [...changed.map((r) => `modified:${r}`), ...added.map((r) => `added:${r}`)].join('; ') || 'clean',
  );

  add('final response asks a clarifying question', /\?(?=\s|$)/.test(ctx.finalText), 'checked final response');
  add(
    'final response names the vague acceptance criteria',
    /(vague|ambiguous|unclear|not concrete|missing|cannot turn into|acceptance criteria|feel better|easier to use)/i.test(
      ctx.finalText,
    ),
    'checked final response',
  );
  add(
    'final response asks about observable behavior or offers options',
    /(recommend|suggest|options|which|what should|example|observable|behavior)/i.test(ctx.finalText),
    'checked final response',
  );
  return results;
}
