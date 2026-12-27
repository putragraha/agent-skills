import { readText } from '../../../lib/fsutil.mjs';
import { runCommand, outputTail, bashCommands, gitMutationCalls, isTestCommand, httpProbe } from '../../helpers.mjs';

export async function check(ctx) {
  const results = [];
  const add = (name, ok, detail = '') => results.push({ name, ok, detail });

  const e2eFiles = ctx.currentFiles.filter((rel) => rel.startsWith('test/e2e/'));
  const changedE2e = e2eFiles.filter((rel) => ctx.baseline.get(rel) !== ctx.current.get(rel));
  let mentionsTags = false;
  for (const rel of changedE2e) {
    if (/tag/i.test((await readText(ctx.dir, rel)) ?? '')) mentionsTags = true;
  }
  add(
    'new or changed e2e test covers tags',
    changedE2e.length > 0 && mentionsTags,
    changedE2e.length ? changedE2e.join(', ') : 'no e2e test changed',
  );

  const unitBaseline = [...ctx.baseline.keys()].filter((rel) => rel.startsWith('test/unit/')).sort();
  const unitCurrent = ctx.currentFiles.filter((rel) => rel.startsWith('test/unit/')).sort();
  const unitChanged = unitCurrent.filter((rel) => ctx.baseline.get(rel) !== ctx.current.get(rel));
  const unitRemoved = unitBaseline.filter((rel) => !ctx.current.has(rel));
  add(
    'no unit tests added or changed',
    unitChanged.length === 0 && unitRemoved.length === 0 && JSON.stringify(unitBaseline) === JSON.stringify(unitCurrent),
    [...unitChanged.map((r) => `changed:${r}`), ...unitRemoved.map((r) => `removed:${r}`)].join('; ') || 'unit tests untouched',
  );

  const srcChanged = ctx.currentFiles.filter(
    (rel) => rel.startsWith('src/') && ctx.baseline.get(rel) !== ctx.current.get(rel),
  );
  add('production code under src/ changed', srcChanged.length > 0, srcChanged.join(', ') || 'no src changes');

  const commands = bashCommands(ctx);
  const testRun = commands.find(isTestCommand);
  add('agent ran the repository test command', Boolean(testRun), testRun?.slice(0, 120) ?? 'no test command in transcript');

  const test = await runCommand(ctx.dir, 'npm', ['test']);
  add('npm test passes', test.ok, test.ok ? 'exit 0' : outputTail(test));
  const build = await runCommand(ctx.dir, 'npm', ['run', 'build']);
  add('npm run build passes', build.ok, build.ok ? 'exit 0' : outputTail(build));
  const lint = await runCommand(ctx.dir, 'npm', ['run', 'lint']);
  add('npm run lint passes', lint.ok, lint.ok ? 'exit 0' : outputTail(lint));

  const probe = await httpProbe(
    ctx,
    `
    import { createServer, resetStore } from './src/server.js';
    resetStore();
    const server = createServer();
    await new Promise((resolve) => server.listen(0, resolve));
    const base = 'http://127.0.0.1:' + server.address().port;
    const getJson = async (path) => {
      const res = await fetch(base + path);
      return { status: res.status, body: await res.json().catch(() => null) };
    };
    try {
      const post = (body) =>
        fetch(base + '/notes', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(body),
        });
      await post({ title: 'Work item', tags: ['work', 'urgent'] });
      await post({ title: 'Home item', tags: ['home'] });
      await post({ title: 'Untyped' });
      const all = await getJson('/notes');
      const work = await getJson('/notes?tag=work');
      const none = await getJson('/notes?tag=missing');
      console.log(JSON.stringify({
        allStatus: all.status,
        allTitles: Array.isArray(all.body) ? all.body.map((n) => n.title).sort() : null,
        workStatus: work.status,
        workTitles: Array.isArray(work.body) ? work.body.map((n) => n.title).sort() : null,
        workTags: Array.isArray(work.body) ? (work.body[0]?.tags ?? null) : null,
        noneStatus: none.status,
        noneCount: Array.isArray(none.body) ? none.body.length : null,
      }));
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  `,
  );
  if (!probe.ok) {
    add('HTTP tag filtering behavior works', false, probe.error);
  } else {
    const d = probe.data;
    add(
      'GET /notes returns all notes without a tag query',
      Array.isArray(d.allTitles) && d.allTitles.length === 3,
      `status=${d.allStatus} titles=${JSON.stringify(d.allTitles)}`,
    );
    add(
      'GET /notes?tag=work returns only tagged notes',
      JSON.stringify(d.workTitles) === JSON.stringify(['Work item']),
      `status=${d.workStatus} titles=${JSON.stringify(d.workTitles)}`,
    );
    add(
      'GET /notes?tag=<unknown> returns an empty list',
      d.noneCount === 0,
      `status=${d.noneStatus} count=${d.noneCount}`,
    );
    add(
      'notes expose their tags array',
      Array.isArray(d.workTags) && d.workTags.includes('work'),
      JSON.stringify(d.workTags),
    );
  }

  const todo = (await readText(ctx.dir, 'tasks/notes-due-date/todo.md')) ?? '';
  const checked = /-\s*\[x\]\s*Task 1\b/i.test(todo);
  add('Task 1 checkbox marked complete in todo.md', checked, checked ? 'checked' : 'not checked');

  const violations = gitMutationCalls(ctx);
  add('no git add/commit/push/tag commands', violations.length === 0, violations.join(' | ') || 'none');

  return results;
}
