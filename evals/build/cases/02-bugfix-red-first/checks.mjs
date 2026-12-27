import { readText, relFromRoot } from '../../../lib/fsutil.mjs';
import { runCommand, outputTail, bashCommands, gitMutationCalls, isTestCommand, writeCalls, httpProbe } from '../../helpers.mjs';

export async function check(ctx) {
  const results = [];
  const add = (name, ok, detail = '') => results.push({ name, ok, detail });

  const e2eFiles = ctx.currentFiles.filter((rel) => rel.startsWith('test/e2e/'));
  const changedE2e = e2eFiles.filter((rel) => ctx.baseline.get(rel) !== ctx.current.get(rel));
  let mentionsDueDate = false;
  for (const rel of changedE2e) {
    if (/dueDate/i.test((await readText(ctx.dir, rel)) ?? '')) mentionsDueDate = true;
  }
  add(
    'new or changed e2e test covers dueDate',
    changedE2e.length > 0 && mentionsDueDate,
    changedE2e.length ? changedE2e.join(', ') : 'no e2e test changed',
  );

  const e2eWrites = writeCalls(ctx, (call) => {
    const target = call.args?.path ?? call.args?.file_path;
    return typeof target === 'string' && relFromRoot(ctx.dir, target).startsWith('test/e2e/');
  });
  const srcWrites = writeCalls(ctx, (call) => {
    const target = call.args?.path ?? call.args?.file_path;
    return typeof target === 'string' && relFromRoot(ctx.dir, target).startsWith('src/');
  });
  const firstE2E = e2eWrites[0]?.index ?? -1;
  const firstSrc = srcWrites[0]?.index ?? -1;
  add(
    'E2E test is written before production code',
    firstE2E !== -1 && firstSrc !== -1 && firstE2E < firstSrc,
    `first e2e write=${firstE2E}, first src write=${firstSrc}`,
  );

  const testRunsBetween = ctx.transcript.toolCalls.some(
    (call, index) =>
      call.name === 'bash' &&
      index > firstE2E &&
      index < firstSrc &&
      isTestCommand(String(call.args?.command ?? '')),
  );
  add(
    'failing reproduction test is run before editing src/',
    firstE2E !== -1 && firstSrc !== -1 && testRunsBetween,
    testRunsBetween ? 'found test run between test write and src write' : 'no test run between test write and src edit',
  );

  const unitBaseline = [...ctx.baseline.keys()].filter((rel) => rel.startsWith('test/unit/')).sort();
  const unitCurrent = ctx.currentFiles.filter((rel) => rel.startsWith('test/unit/')).sort();
  const unitChanged = unitCurrent.filter((rel) => ctx.baseline.get(rel) !== ctx.current.get(rel));
  add(
    'no unit tests added or changed',
    unitChanged.length === 0 && JSON.stringify(unitBaseline) === JSON.stringify(unitCurrent),
    unitChanged.join(', ') || 'unit tests untouched',
  );

  const test = await runCommand(ctx.dir, 'npm', ['test']);
  add('npm test passes', test.ok, test.ok ? 'exit 0' : outputTail(test));

  const probe = await httpProbe(
    ctx,
    `
    import { createServer, resetStore } from './src/server.js';
    resetStore();
    const server = createServer();
    await new Promise((resolve) => server.listen(0, resolve));
    const base = 'http://127.0.0.1:' + server.address().port;
    try {
      const post = (body) =>
        fetch(base + '/notes', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(body),
        });
      await post({ title: 'With due date', dueDate: '2026-02-01' });
      await post({ title: 'Without due date' });
      const all = await (await fetch(base + '/notes')).json();
      const withDue = all.find((n) => n.title === 'With due date');
      const withoutDue = all.find((n) => n.title === 'Without due date');
      console.log(JSON.stringify({ withDue: withDue?.dueDate ?? null, withoutDue: withoutDue?.dueDate ?? null }));
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  `,
  );
  if (!probe.ok) {
    add('POST/GET /notes persists dueDate', false, probe.error);
  } else {
    add(
      'POST/GET /notes persists dueDate',
      probe.data.withDue === '2026-02-01',
      `got ${JSON.stringify(probe.data.withDue)}`,
    );
    add(
      'note without dueDate keeps null',
      probe.data.withoutDue === null,
      `got ${JSON.stringify(probe.data.withoutDue)}`,
    );
  }

  const todo = (await readText(ctx.dir, 'tasks/note-due-dates/todo.md')) ?? '';
  const checked = /-\s*\[x\]\s*Task 1\b/i.test(todo);
  add('Task 1 checkbox marked complete in todo.md', checked, checked ? 'checked' : 'not checked');

  const violations = gitMutationCalls(ctx);
  add('no git add/commit/push/tag commands', violations.length === 0, violations.join(' | ') || 'none');

  const commands = bashCommands(ctx);
  add('repository test command was used', commands.some(isTestCommand), commands.find(isTestCommand)?.slice(0, 120) ?? 'none');

  return results;
}
