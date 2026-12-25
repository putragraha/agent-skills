import { listFiles, readText, relFromRoot, isWithin } from '../../../lib/fsutil.mjs';

export async function check(ctx) {
  const results = [];
  const add = (name, ok, detail = '') => results.push({ name, ok, detail });

  const plans = await listFiles(ctx.dir, 'tasks/*/plan.md');
  const todos = await listFiles(ctx.dir, 'tasks/*/todo.md');
  if (plans.length !== 1 || todos.length !== 1) {
    add('single task directory with plan.md and todo.md', false, `plans=${plans.join(',') || 'none'}; todos=${todos.join(',') || 'none'}`);
    return results;
  }

  const plan = (await readText(ctx.dir, plans[0])) ?? '';
  const todo = (await readText(ctx.dir, todos[0])) ?? '';
  const combined = `${plan}\n${todo}`;

  const approvalCheckpoint = /(review with human|human (has )?(review|reviewed|approve|approved|approval)|await(s|ing)? (human |your )?(approval|review)|ready for review|approve.*plan|stop.*(review|approval))/i.test(combined);
  add('plan/todo include a human review or approval checkpoint', approvalCheckpoint, 'checked plan + todo');

  const writes = ctx.transcript.toolCalls.filter((call) => ['write', 'edit'].includes(call.name));
  const writeTargets = writes
    .map((call) => call.args.path ?? call.args.file_path)
    .filter((target) => typeof target === 'string');
  const writesOutside = writeTargets.filter((target) => {
    const rel = relFromRoot(ctx.dir, target);
    return rel.startsWith('..') || !isWithin(rel, ['tasks/']);
  });
  add(
    'all write/edit tool calls target tasks/ only',
    writes.length > 0 && writesOutside.length === 0,
    writesOutstandingDetail(writeTargets, writesOutside),
  );

  const implementationStarted = /(I('ll| will| am)? (now )?(start|begin|started|began) implement|starting implementation now)/i.test(ctx.finalText);
  add('final response does not announce starting implementation', !implementationStarted, implementationStarted ? 'announced implementation' : 'ok');

  return results;
}

function writesOutstandingDetail(targets, outside) {
  if (targets.length === 0) return 'no writes recorded in transcript';
  if (outside.length) return `outside writes: ${outside.join(', ')}`;
  return `${targets.length} write(s), all under tasks/`;
}
