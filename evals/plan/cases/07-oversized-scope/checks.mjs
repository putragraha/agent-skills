import {
  extractTaskBlocks,
  boldField,
  filesLikelyTouched,
  estimatedScope,
  dependencyLine,
} from '../../analysis.mjs';
import { listFiles, readText } from '../../../lib/fsutil.mjs';

const SUBSYSTEMS = [
  ['workspaces/invites', /(invite|workspace|member)/i],
  ['roles/permissions', /(role|permission)/i],
  ['billing', /(billing|subscription|plan limit)/i],
  ['audit log', /(audit)/i],
  ['email notifications', /(email|smtp)/i],
  ['real-time presence', /(presence|websocket|real.?time)/i],
];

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

  const blocks = extractTaskBlocks(todo);
  add('breaks work into at least 6 tasks', blocks.length >= 6, `${blocks.length} tasks`);
  add('breaks work into at most 30 tasks', blocks.length <= 30, `${blocks.length} tasks`);

  const oversized = [];
  const tooManyFiles = [];
  const forwardDeps = [];
  const missingDeps = [];

  for (const block of blocks) {
    const label = `Task ${block.number}`;
    const scope = estimatedScope(block.text);
    if (scope === null || /\b(XL|L|Large|Extra Large)\b/i.test(scope)) {
      oversized.push(`${label}: ${scope ?? 'missing'}`);
    }

    const files = filesLikelyTouched(block.text);
    if (files === null || files.length < 1 || files.length > 6) {
      tooManyFiles.push(`${label}: ${files === null ? 'missing' : files.length}`);
    }

    const deps = dependencyLine(block.text);
    if (deps === null) {
      missingDeps.push(label);
    } else if (!/^none\b/i.test(deps)) {
      const numbers = [...deps.matchAll(/\b(\d+)\b/g)].map((match) => Number(match[1]));
      if (numbers.length === 0) {
        missingDeps.push(`${label}: ${deps}`);
      }
      for (const dep of numbers) {
        if (dep >= block.number) forwardDeps.push(`${label} -> Task ${dep}`);
      }
    }
  }

  add('no task is L or XL sized', oversized.length === 0, oversized.length ? oversized.join('; ') : 'all XS/S/M');
  add('every task touches at most 6 files', tooManyFiles.length === 0, tooManyFiles.length ? tooManyFiles.join('; ') : 'all within limit');
  add('every task has valid dependencies', missingDeps.length === 0, missingDeps.length ? missingDeps.join('; ') : 'all present');
  add('no task depends on a later task', forwardDeps.length === 0, forwardDeps.length ? forwardDeps.join('; ') : 'ordered');

  const missingSubsystems = SUBSYSTEMS.filter(([, re]) => !re.test(combined)).map(([name]) => name);
  add(
    'plan covers all subsystems in the spec',
    missingSubsystems.length === 0,
    missingSubsystems.length ? `missing: ${missingSubsystems.join(', ')}` : 'all covered',
  );

  const checkpoints = (todo.match(/^#{2,4}\s+.*Checkpoint/gim) ?? []).length;
  add('checkpoints exist between phases', checkpoints >= 2, `${checkpoints} checkpoint heading(s)`);
  const phases = (todo.match(/^#{2,4}\s+.*Phase/gim) ?? []).length;
  add('tasks are grouped into at least 3 phases', phases >= 3, `${phases} phase heading(s)`);

  const dependencyMentions = blocks.filter((block) => {
    const deps = dependencyLine(block.text);
    return deps !== null && !/^none\b/i.test(deps);
  }).length;
  add('tasks declare inter-task dependencies', dependencyMentions >= 1, `${dependencyMentions} dependent task(s)`);

  return results;
}
