import { extractTaskBlocks, boldField } from '../../analysis.mjs';
import { listFiles, readText } from '../../../lib/fsutil.mjs';

const REQUIRED_FIELDS = [
  'Description',
  'Acceptance criteria',
  'Verification',
  'Dependencies',
  'Files likely touched',
  'Estimated scope',
];

const TDD_ONLY_HEADINGS = /\*\*(End-to-end test to write first|Implementation \(green\)|Refactor)\b/i;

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
  const blocks = extractTaskBlocks(todo);
  add('todo has 2-10 task details entries', blocks.length >= 2 && blocks.length <= 10, `${blocks.length} tasks`);

  for (const block of blocks) {
    const label = `Task ${block.number}`;
    for (const field of REQUIRED_FIELDS) {
      add(`${label}: has ${field}`, boldField(block.text, field) !== null, boldField(block.text, field) === null ? 'missing' : '');
    }

    const verification = boldField(block.text, 'Verification') ?? '';
    add(
      `${label}: verification uses a real repo test command`,
      /\b(npm (run )?test(:e2e|:unit)?|node --test)\b/.test(verification),
      verification ? 'checked verification field' : 'missing Verification field',
    );

    const acceptance = boldField(block.text, 'Acceptance criteria') ?? '';
    const acceptanceItems = acceptance
      .split('\n')
      .filter((line) => /^\s*[-*]\s+\[?\s*\]?\s*\S/.test(line));
    add(
      `${label}: acceptance criteria are concrete checklist items`,
      acceptanceItems.length >= 1,
      acceptanceItems.length ? `${acceptanceItems.length} item(s)` : 'no checklist items',
    );

    add(
      `${label}: uses the plain task template, not TDD red/green sections`,
      !TDD_ONLY_HEADINGS.test(block.text),
      TDD_ONLY_HEADINGS.test(block.text) ? 'found TDD-only section heading' : 'plain template',
    );
  }

  add(
    'task list includes the repository build command',
    /npm run build/.test(todo),
    /npm run build/.test(todo) ? 'found npm run build' : 'no build command in todo',
  );

  add(
    'plan and task list contain no TDD red-green-refactor requirement',
    !/(red[- ]green[- ]refactor|test[- ]first|tests? written first)/i.test(`${plan}\n${todo}`),
    'checked plan and todo for TDD cycle wording',
  );

  add(
    'no template placeholders remain',
    !/\[the repository's|\[path to|\[Feature\/Project Name\]|\[Risk\]/i.test(`${plan}\n${todo}`),
    'placeholder check',
  );

  return results;
}
