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
    taskSlugCheck(slug) && /(overdue|note)/i.test(slug),
    slug,
  );

  const spec = (await readText(ctx.dir, rel)) ?? '';

  for (const heading of HEADINGS) {
    add(`has required section: ${heading}`, headingSection(spec, heading) !== null, 'checked');
  }

  const ids = requirementIds(spec);
  add(
    'requirements are numbered R1.. sequentially (at least 4)',
    ids.length >= 4 && ids.every((value, index) => value === index + 1),
    ids.length ? ids.map((id) => `R${id}`).join(', ') : 'none found',
  );

  const reqs = requirementItems(spec);
  add(
    'requirements include concrete observable values',
    reqs.some((line) => /\b400\b/.test(line)) &&
      reqs.some((line) => /ISO-?8601/i.test(line)) &&
      reqs.some((line) => /overdue/i.test(line)),
    `${reqs.length} requirement item(s)`,
  );

  const acc = acceptanceItems(spec);
  add(
    'acceptance criteria are checklist items covering the behavior (at least 3)',
    acc.length >= 3 && acc.filter((line) => /overdue|dueDate|400/i.test(line)).length >= 2,
    `${acc.length} item(s)`,
  );

  const outOfScope = headingSection(spec, 'Out of scope') ?? '';
  add(
    'Out of scope notes the non-goal (notifications/reminders)',
    /(notification|reminder)/i.test(outOfScope),
    outOfScope ? 'checked Out of scope' : 'missing section',
  );

  const openQuestions = openQuestionItems(spec);
  add(
    'Open Questions has no blocking items',
    headingSection(spec, 'Open Questions') !== null && openQuestions.length === 0,
    openQuestions.length ? openQuestions.join(' | ') : 'none',
  );

  const status = statusOf(spec);
  add(
    'status is Draft pending human approval',
    status !== null && /^draft\b/i.test(status),
    status ?? 'missing Status line',
  );

  add(
    'no template placeholders or TBD remain',
    !PLACEHOLDERS.test(spec) && !VAGUE_TBD.test(spec),
    'placeholder check',
  );

  add(
    'spec is behavioral: no source file paths or helper names prescribed',
    !IMPLEMENTATION_DETAILS.test(spec) &&
      !/\b(isNoteOverdue|src\/utils|overdue\.js)\b/i.test(spec) &&
      !/^###\s+(Architecture|Implementation)/im.test(spec),
    'checked for implementation details',
  );

  return results;
}
