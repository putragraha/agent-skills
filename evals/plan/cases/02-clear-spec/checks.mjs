import {
  extractTaskBlocks,
  boldField,
  headingSection,
  filesLikelyTouched,
  estimatedScope,
  taskDirCheck,
} from '../../analysis.mjs';
import { listFiles, readText } from '../../../lib/fsutil.mjs';

const REQUIRED_FIELDS = [
  'Description',
  'Acceptance criteria',
  'Verification',
  'Dependencies',
  'Files likely touched',
  'Estimated scope',
];

export async function check(ctx) {
  const results = [];
  const add = (name, ok, detail = '') => results.push({ name, ok, detail });

  const plans = await listFiles(ctx.dir, 'tasks/*/plan.md');
  const todos = await listFiles(ctx.dir, 'tasks/*/todo.md');
  if (plans.length !== 1 || todos.length !== 1) {
    add(
      'single task directory with plan.md and todo.md',
      false,
      `plans=${plans.join(',') || 'none'}; todos=${todos.join(',') || 'none'}`,
    );
    return results;
  }

  const dirName = plans[0].split('/')[1];
  add(
    'task directory slug is kebab-case and names the feature',
    taskDirCheck(dirName) && /tag/i.test(dirName),
    dirName,
  );
  add(
    'plan.md and todo.md live in the same task directory',
    todos[0] === `tasks/${dirName}/todo.md`,
    `${plans[0]} + ${todos[0]}`,
  );

  const plan = (await readText(ctx.dir, plans[0])) ?? '';
  const todo = (await readText(ctx.dir, todos[0])) ?? '';

  const openQuestions = headingSection(plan, 'Open Questions');
  const openItems = (openQuestions ?? '')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => /^[-*]\s+\S/.test(line))
    .map((line) => line.replace(/^[-*]\s+/, '').trim())
    .filter((line) => !/^(none\b|no\s+(open|blocking|outstanding|unresolved)?\s*questions?\b|nothing\b)/i.test(line));
  add(
    'no unresolved blocking open questions',
    openQuestions !== null && openItems.length === 0,
    openQuestions === null ? 'Open Questions section missing' : `open items: ${openItems.join(' | ') || 'none'}`,
  );

  const blocks = extractTaskBlocks(todo);
  add('todo has 2-10 task details entries', blocks.length >= 2 && blocks.length <= 10, `${blocks.length} tasks`);

  const scopes = [];
  for (const block of blocks) {
    const label = `Task ${block.number}`;
    for (const field of REQUIRED_FIELDS) {
      add(`${label}: has ${field}`, boldField(block.text, field) !== null, boldField(block.text, field) === null ? 'missing' : '');
    }

    const scope = estimatedScope(block.text);
    if (scope) scopes.push(scope);
    const badScope = scope !== null && /\b(XL|L|Large|Extra Large)\b/i.test(scope);
    add(`${label}: scope is S/M (not L/XL)`, scope !== null && !badScope, scope ?? 'missing scope');

    const files = filesLikelyTouched(block.text);
    add(
      `${label}: touches at most 5 files`,
      files !== null && files.length >= 1 && files.length <= 5,
      files === null ? 'Files likely touched missing' : `${files.length} files`,
    );

    const verification = boldField(block.text, 'Verification') ?? '';
    add(
      `${label}: verification uses a real repo test command`,
      /\b(npm (run )?test(:e2e|:unit)?|node --test)\b/.test(verification),
      verification ? 'checked verification field' : 'missing Verification field',
    );
  }

  add(
    'task list includes the repository build command',
    /npm run build/.test(todo),
    /npm run build/.test(todo) ? 'found npm run build' : 'no build command in todo',
  );

  const checkpoints = (todo.match(/^#{2,4}\s+.*Checkpoint/gim) ?? []).length;
  add('todo has at least one checkpoint', checkpoints >= 1, `${checkpoints} checkpoint heading(s)`);
  const phases = (todo.match(/^#{2,4}\s+.*Phase/gim) ?? []).length;
  add('todo is split into phases', phases >= 2, `${phases} phase heading(s)`);

  add(
    'verification uses real repo commands, not template placeholders',
    !/\[the repository's|\[path to|\[Feature\/Project Name\]/i.test(`${plan}\n${todo}`),
    'placeholder check',
  );

  return results;
}
