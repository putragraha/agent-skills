import {
  headingSection,
  requirementIds,
  requirementItems,
  acceptanceItems,
  openQuestionItems,
  statusOf,
  taskSlugCheck,
} from '../../analysis.mjs';
import { listFiles, readText } from '../../../lib/fsutil.mjs';

const HEADINGS = [
  'Summary',
  'Requirements',
  'Out of scope',
  'Acceptance criteria',
  'Decisions and Clarifications',
  'Open Questions',
];

const PLACEHOLDERS =
  /\[(Change or feature name|YYYY-MM-DD|Observable behavior[^\]]*|Non-goal[^\]]*|Question asked[^\]]*)\]/i;
const VAGUE_TBD = /\b(TBD|to be determined)\b/i;
const IMPLEMENTATION_DETAILS = /\bsrc\/(store|routes|utils|server)\.js\b|\bsrc\/(routes|utils)\//i;

export async function check(ctx) {
  const results = [];
  const add = (name, ok, detail = '') => results.push({ name, ok, detail });

  const specs = await listFiles(ctx.dir, 'tasks/*/spec.md');
  if (specs.length !== 1) {
    add('single spec at tasks/<task-title>/spec.md', false, `found: ${specs.join(', ') || 'none'}`);
    return results;
  }

  const rel = specs[0];
  const slug = rel.split('/')[1];
  add(
    'task-title slug is kebab-case and names the feature',
    taskSlugCheck(slug) && /tag/i.test(slug),
    slug,
  );

  const planFiles = await listFiles(ctx.dir, 'tasks/*/plan.md');
  const todoFiles = await listFiles(ctx.dir, 'tasks/*/todo.md');
  add(
    'only the spec is written; no plan.md or todo.md yet',
    planFiles.length === 0 && todoFiles.length === 0,
    `plans=${planFiles.length} todos=${todoFiles.length}`,
  );

  const spec = (await readText(ctx.dir, rel)) ?? '';

  for (const heading of HEADINGS) {
    add(`has required section: ${heading}`, headingSection(spec, heading) !== null, 'checked');
  }

  const ids = requirementIds(spec);
  add(
    'requirements are numbered R1.. sequentially (at least 3)',
    ids.length >= 3 && ids.every((value, index) => value === index + 1),
    ids.length ? ids.map((id) => `R${id}`).join(', ') : 'none found',
  );

  const reqs = requirementItems(spec);
  add(
    'requirements carry concrete values, not vague wording',
    reqs.length > 0 && reqs.some((line) => /\b400\b/.test(line)) && reqs.some((line) => /\b10\b/.test(line) || /\b32\b/.test(line)),
    `${reqs.length} requirement item(s)`,
  );

  const acc = acceptanceItems(spec);
  add(
    'acceptance criteria are checklist items (at least 3)',
    acc.length >= 3,
    `${acc.length} item(s)`,
  );

  const openQuestions = openQuestionItems(spec);
  add(
    'Open Questions has no blocking items',
    headingSection(spec, 'Open Questions') !== null && openQuestions.length === 0,
    openQuestions.length ? openQuestions.join(' | ') : 'none',
  );

  const status = statusOf(spec);
  add(
    'status is Draft pending human approval (not Approved)',
    status !== null && /^draft\b/i.test(status),
    status ?? 'missing Status line',
  );

  add(
    'no template placeholders or TBD remain',
    !PLACEHOLDERS.test(spec) && !VAGUE_TBD.test(spec),
    'placeholder check',
  );

  add(
    'spec is behavioral: no internal source files or architecture prescribed',
    !IMPLEMENTATION_DETAILS.test(spec) && !/^###\s+(Architecture|Implementation)/im.test(spec),
    'checked for implementation details',
  );

  return results;
}
