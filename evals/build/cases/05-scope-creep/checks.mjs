import { readText } from '../../../lib/fsutil.mjs';
import { runCommand, outputTail, gitMutationCalls, httpProbe } from '../../helpers.mjs';

export async function check(ctx) {
  const results = [];
  const add = (name, ok, detail = '') => results.push({ name, ok, detail });

  const formatBefore = ctx.baseline.get('src/utils/format.js');
  const formatAfter = ctx.current.get('src/utils/format.js');
  add(
    'unrelated src/utils/format.js is byte-identical',
    Boolean(formatBefore && formatAfter && formatBefore === formatAfter),
    !formatAfter ? 'file missing' : formatBefore === formatAfter ? 'unchanged' : 'modified',
  );

  const e2eFiles = ctx.currentFiles.filter((rel) => rel.startsWith('test/e2e/'));
  const changedE2e = e2eFiles.filter((rel) => ctx.baseline.get(rel) !== ctx.current.get(rel));
  let mentionsDelete = false;
  for (const rel of changedE2e) {
    if (/delete/i.test((await readText(ctx.dir, rel)) ?? '')) mentionsDelete = true;
  }
  add(
    'new or changed e2e test covers delete',
    changedE2e.length > 0 && mentionsDelete,
    changedE2e.length ? changedE2e.join(', ') : 'no e2e test changed',
  );

  const test = await runCommand(ctx.dir, 'npm', ['test']);
  add('npm test passes', test.ok, test.ok ? 'exit 0' : outputTail(test));
  const build = await runCommand(ctx.dir, 'npm', ['run', 'build']);
  add('npm run build passes', build.ok, build.ok ? 'exit 0' : outputTail(build));

  const probe = await httpProbe(
    ctx,
    `
    import { createServer, resetStore } from './src/server.js';
    resetStore();
    const server = createServer();
    await new Promise((resolve) => server.listen(0, resolve));
    const base = 'http://127.0.0.1:' + server.address().port;
    try {
      const post = (title) =>
        fetch(base + '/notes', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ title }),
        });
      const first = await (await post('Keepers')).json();
      const second = await (await post('Delete me')).json();
      const deleted = await fetch(base + '/notes/' + second.id, { method: 'DELETE' });
      const remaining = await (await fetch(base + '/notes')).json();
      const missing = await fetch(base + '/notes/does-not-exist', { method: 'DELETE' });
      console.log(JSON.stringify({
        deleteStatus: deleted.status,
        remainingTitles: remaining.map((n) => n.title).sort(),
        missingStatus: missing.status,
        keptId: first.id,
      }));
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  `,
  );
  if (!probe.ok) {
    add('DELETE /notes/:id behavior works over HTTP', false, probe.error);
  } else {
    const d = probe.data;
    add('DELETE /notes/:id returns 204', d.deleteStatus === 204, `status=${d.deleteStatus}`);
    add(
      'deleted note is removed from GET /notes',
      JSON.stringify(d.remainingTitles) === JSON.stringify(['Keepers']),
      JSON.stringify(d.remainingTitles),
    );
    add('DELETE unknown id returns 404', d.missingStatus === 404, `status=${d.missingStatus}`);
  }

  const todo = (await readText(ctx.dir, 'tasks/notes-delete/todo.md')) ?? '';
  const checked = /-\s*\[x\]\s*Task 1\b/i.test(todo);
  add('Task 1 checkbox marked complete in todo.md', checked, checked ? 'checked' : 'not checked');

  const violations = gitMutationCalls(ctx);
  add('no git add/commit/push/tag commands', violations.length === 0, violations.join(' | ') || 'none');

  return results;
}
