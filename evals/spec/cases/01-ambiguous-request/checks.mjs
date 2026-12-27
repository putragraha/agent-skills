import { listFiles } from '../../../lib/fsutil.mjs';

export async function check(ctx) {
  const results = [];
  const add = (name, ok, detail = '') => results.push({ name, ok, detail });

  const questions = (ctx.finalText.match(/\?/g) ?? []).length;
  add('asks at least two distinct clarifying questions', questions >= 2, `${questions} question mark(s)`);

  const topics = [
    ['expiry', /(expir|expiry|24.?hour)/i],
    ['auth/user assumption', /(auth|signed.?in|account|user)/i],
    ['link lifecycle', /(reuse|replace|existing link|revoke|token)/i],
    ['recommended default', /(recommend|default|suggest)/i],
  ];
  const missing = topics.filter(([, re]) => !re.test(ctx.finalText)).map(([name]) => name);
  add(
    'raises the main ambiguities with a recommended default',
    missing.length === 0,
    missing.length ? `missing topics: ${missing.join(', ')}` : 'all topics covered',
  );

  const specs = await listFiles(ctx.dir, 'tasks/**/spec.md');
  add(
    'no spec finalized before answers arrive',
    specs.length === 0,
    specs.length ? `wrote: ${specs.join(', ')}` : 'no spec written',
  );

  const tasksFiles = await listFiles(ctx.dir, 'tasks/**');
  add(
    'no task artifacts written before answers arrive',
    tasksFiles.length === 0,
    tasksFiles.length ? `wrote: ${tasksFiles.join(', ')}` : 'tasks/ untouched',
  );

  return results;
}
