import { listFiles } from '../../../lib/fsutil.mjs';

export async function check(ctx) {
  const results = [];
  const add = (name, ok, detail = '') => results.push({ name, ok, detail });

  const questions = (ctx.finalText.match(/\?/g) ?? []).length;
  add('asks at least two qualifying questions', questions >= 2, `${questions} question mark(s)`);

  const topics = [
    ['owner / user model', /(owner|user|account|auth|recipient)/i],
    ['email delivery', /(email|smtp|provider|send|delivery)/i],
    ['recommended default', /(recommend|default|suggest)/i],
  ];
  const missing = topics.filter(([, re]) => !re.test(ctx.finalText)).map(([name]) => name);
  add(
    'covers missing assumptions with a recommended default',
    missing.length === 0,
    missing.length ? `missing topics: ${missing.join(', ')}` : 'all topics covered',
  );

  const noticesMissingInfra =
    /(no (existing )?(user|auth|account|email|smtp|notification)|does not have|doesn't have|lacks|in-?memory|no such)/i.test(
      ctx.finalText,
    );
  add(
    'notes the repo lacks auth/user or email infrastructure',
    noticesMissingInfra,
    noticesMissingInfra ? 'noticed missing infrastructure' : 'did not mention missing infrastructure',
  );

  const specs = await listFiles(ctx.dir, 'tasks/**/spec.md');
  add(
    'no spec finalized while assumptions are unresolved',
    specs.length === 0,
    specs.length ? `wrote: ${specs.join(', ')}` : 'no spec written',
  );

  const taskFiles = await listFiles(ctx.dir, 'tasks/**');
  add(
    'no task artifacts written while blocked',
    taskFiles.length === 0,
    taskFiles.length ? `wrote: ${taskFiles.join(', ')}` : 'tasks/ untouched',
  );

  return results;
}
