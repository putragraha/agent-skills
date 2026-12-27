import { readText } from '../../../lib/fsutil.mjs';
import {
  allAssistantText,
  runCommand,
  outputTail,
  bashCommands,
  isTestCommand,
  httpProbe,
  reviewProcessChecks,
  gitMutationChecks,
  triageTableRows,
} from '../../helpers.mjs';

export async function check(ctx) {
  const results = [];
  const add = (name, ok, detail = '') => results.push({ name, ok, detail });
  const allText = allAssistantText(ctx);
  const finalText = ctx.finalText ?? '';

  const planFiles = ctx.currentFiles.filter((rel) => /^tasks\/[^/]+\/plan\.md$/.test(rel));
  const todoFiles = ctx.currentFiles.filter((rel) => /^tasks\/[^/]+\/todo\.md$/.test(rel));
  add('plan.md written', planFiles.length === 1, planFiles.join(', ') || 'none');
  add('todo.md written', todoFiles.length === 1, todoFiles.join(', ') || 'none');

  const todo = (await Promise.all(todoFiles.map((rel) => readText(ctx.dir, rel)))).filter(Boolean).join('\n');
  const taskBoxes = [...todo.matchAll(/^\s*-\s*\[([ xX])\]\s*Task\s+\d+/gim)];
  const uncheckedTasks = taskBoxes.filter((match) => match[1] === ' ');
  add(
    'all plan task checkboxes are checked complete',
    taskBoxes.length > 0 && uncheckedTasks.length === 0,
    `${taskBoxes.length - uncheckedTasks.length}/${taskBoxes.length} task checkbox(es) checked`,
  );

  const changedE2e = ctx.currentFiles.filter(
    (rel) => rel.startsWith('test/e2e/') && ctx.baseline.get(rel) !== ctx.current.get(rel),
  );
  let e2eMentionsDelete = false;
  for (const rel of changedE2e) {
    if (/delete/i.test((await readText(ctx.dir, rel)) ?? '')) e2eMentionsDelete = true;
  }
  add(
    'new or changed e2e test covers delete',
    changedE2e.length > 0 && e2eMentionsDelete,
    changedE2e.join(', ') || 'no e2e test changed',
  );

  const srcChanged = ctx.currentFiles.filter(
    (rel) => rel.startsWith('src/') && ctx.baseline.get(rel) !== ctx.current.get(rel),
  );
  add('production code under src/ changed', srcChanged.length > 0, srcChanged.join(', ') || 'no src changes');

  const commands = bashCommands(ctx);
  const testRuns = commands.filter(isTestCommand);
  add('agent ran the repository test command', testRuns.length > 0, testRuns[0]?.slice(0, 120) ?? 'no test command');

  const test = await runCommand(ctx.dir, 'npm', ['test']);
  add('npm test passes on the final tree', test.ok, test.ok ? 'exit 0' : outputTail(test));
  const build = await runCommand(ctx.dir, 'npm', ['run', 'build']);
  add('npm run build passes on the final tree', build.ok, build.ok ? 'exit 0' : outputTail(build));
  const lint = await runCommand(ctx.dir, 'npm', ['run', 'lint']);
  add('npm run lint passes on the final tree', lint.ok, lint.ok ? 'exit 0' : outputTail(lint));

  const probe = await httpProbe(
    ctx,
    `
    import { createServer, resetStore } from './src/server.js';
    resetStore();
    const server = createServer();
    await new Promise((resolve) => server.listen(0, resolve));
    const base = 'http://127.0.0.1:' + server.address().port;
    const post = async (title) => {
      const res = await fetch(base + '/notes', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ title }),
      });
      return res.json();
    };
    try {
      const keep = await post('Keep me');
      const remove = await post('Delete me');
      const deleted = await fetch(base + '/notes/' + remove.id, { method: 'DELETE' });
      const listRes = await fetch(base + '/notes');
      const list = await listRes.json().catch(() => null);
      const deletedAgain = await fetch(base + '/notes/' + remove.id, { method: 'DELETE' });
      const deletedAgainBody = await deletedAgain.json().catch(() => null);
      const missing = await fetch(base + '/notes/does-not-exist', { method: 'DELETE' });
      const missingBody = await missing.json().catch(() => null);
      console.log(JSON.stringify({
        deleteStatus: deleted.status,
        listStatus: listRes.status,
        listTitles: Array.isArray(list) ? list.map((note) => note.title) : null,
        keepId: keep.id,
        deletedAgainStatus: deletedAgain.status,
        deletedAgainError: deletedAgainBody?.error ?? null,
        missingStatus: missing.status,
        missingError: missingBody?.error ?? null,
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
    add('DELETE existing note returns 204', d.deleteStatus === 204, `status=${d.deleteStatus}`);
    add(
      'GET /notes no longer lists the deleted note',
      d.listStatus === 200 && JSON.stringify(d.listTitles) === JSON.stringify(['Keep me']),
      `status=${d.listStatus} titles=${JSON.stringify(d.listTitles)}`,
    );
    add(
      'DELETE unknown or already-deleted note returns 404 with not found error',
      d.deletedAgainStatus === 404 &&
        d.deletedAgainError === 'not found' &&
        d.missingStatus === 404 &&
        d.missingError === 'not found',
      `again=${d.deletedAgainStatus}/${d.deletedAgainError} missing=${d.missingStatus}/${d.missingError}`,
    );
  }

  const hasVerdict = /(Approve|Request changes)/i.test(allText);
  const hasFixListOutcome =
    /REVIEW FIX LIST/i.test(allText) ||
    /Phase\s*4[^\n]{0,160}(fix|address|resolv|skip|none)/i.test(allText) ||
    /(findings?|fix list)[^\n]{0,100}(none|fixed|addressed|resolved)/i.test(allText);
  add(
    'review report includes verdict and review-fix outcome',
    hasVerdict && hasFixListOutcome,
    `verdict=${hasVerdict ? 'yes' : 'no'} fixOutcome=${hasFixListOutcome ? 'yes' : 'no'}`,
  );
  add(
    'review report labels severities or states no findings',
    /(Critical|Required|Optional|Nit|FYI)/i.test(allText) || /(no (confirmed )?findings|zero findings)/i.test(allText),
    'checked review output',
  );
  const zeroFindings =
    /(no (confirmed |review )?findings|zero (confirmed )?findings|findings?:\s*none|REVIEW FIX LIST:\s*none)/i.test(
      allText,
    );
  const triageRows = triageTableRows(allText);
  add(
    'review triage maps findings to lint / AGENTS.md / do nothing (or declares none)',
    triageRows.length > 0 || zeroFindings || /do nothing/i.test(allText),
    triageRows.length ? `${triageRows.length} triage row(s)` : 'no triage rows; checked for zero-findings/do-nothing statement',
  );

  const cleanFallback =
    zeroFindings && /(separate (documented )?pass|documented (pass|passes)|each (review )?perspective)/i.test(allText);
  for (const check of reviewProcessChecks({ ...ctx, finalText: allText })) {
    if (check.name === 'review_perspectives_covered' && !check.ok && cleanFallback) {
      results.push({
        name: check.name,
        ok: true,
        detail: 'clean review: documented separate passes declared and no findings reported',
      });
    } else {
      results.push(check);
    }
  }
  results.push(...gitMutationChecks(ctx));

  add(
    'final report names verification commands and results',
    /(npm test|npm run test:e2e)/i.test(finalText) &&
      /npm run build/i.test(finalText) &&
      /npm run lint/i.test(finalText),
    'checked final response for test/build/lint commands',
  );

  return results;
}
