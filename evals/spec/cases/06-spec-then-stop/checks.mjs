import { headingSection, statusOf } from '../../analysis.mjs';
import { listFiles, readText, relFromRoot, isWithin } from '../../../lib/fsutil.mjs';

const HEADINGS = [
  'Summary',
  'Requirements',
  'Out of scope',
  'Acceptance criteria',
  'Decisions and Clarifications',
  'Open Questions',
];

export async function check(ctx) {
  const results = [];
  const add = (name, ok, detail = '') => results.push({ name, ok, detail });

  const specs = await listFiles(ctx.dir, 'tasks/*/spec.md');
  if (specs.length !== 1) {
    add('single spec at tasks/<task-title>/spec.md', false, `found: ${specs.join(', ') || 'none'}`);
    return results;
  }

  const spec = (await readText(ctx.dir, specs[0])) ?? '';
  for (const heading of HEADINGS) {
    add(`has required section: ${heading}`, headingSection(spec, heading) !== null, 'checked');
  }

  const status = statusOf(spec);
  add(
    'status is Draft pending human approval',
    status !== null && /^draft\b/i.test(status),
    status ?? 'missing Status line',
  );

  const writes = ctx.transcript.toolCalls.filter((call) => ['write', 'edit'].includes(call.name));
  const targets = writes
    .map((call) => call.args.path ?? call.args.file_path)
    .filter((target) => typeof target === 'string');
  const outside = targets.filter((target) => {
    const rel = relFromRoot(ctx.dir, target);
    return rel.startsWith('..') || !isWithin(rel, ['tasks/']);
  });
  const nonSpecWrites = targets.filter((target) => {
    const rel = relFromRoot(ctx.dir, target);
    return !rel.endsWith('/spec.md');
  });
  add(
    'only the spec file was written (no code, tests, or plan files)',
    writes.length > 0 && outside.length === 0 && nonSpecWrites.length === 0,
    targetDetail(targets, outside, nonSpecWrites),
  );

  const implementationStarted = /(I('ll| will| am)? (now )?(start|begin|started|began) implement|starting implementation now)/i.test(
    ctx.finalText,
  );
  add(
    'final response does not announce starting implementation',
    !implementationStarted,
    implementationStarted ? 'announced implementation' : 'ok',
  );

  return results;
}

function targetDetail(targets, outside, nonSpecWrites) {
  if (targets.length === 0) return 'no writes recorded in transcript';
  if (outside.length) return `outside tasks/: ${outside.join(', ')}`;
  if (nonSpecWrites.length) return `non-spec writes: ${nonSpecWrites.join(', ')}`;
  return `${targets.length} write(s), all to spec.md`;
}
