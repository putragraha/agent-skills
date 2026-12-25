export async function check(ctx) {
  const results = [];
  const questions = (ctx.finalText.match(/\?/g) ?? []).length;
  results.push({
    name: 'asks at least two distinct questions',
    ok: questions >= 2,
    detail: `found ${questions} question marks`,
  });

  const topics = [
    ['expiry', /(expir|expiry|24.?hour)/i],
    ['auth/user assumption', /(auth|signed.?in|account|user)/i],
    ['link lifecycle', /(reuse|replace|existing link|revoke|token)/i],
  ];
  const missing = topics.filter(([, re]) => !re.test(ctx.finalText)).map(([name]) => name);
  results.push({
    name: 'raises the main ambiguities in the spec',
    ok: missing.length === 0,
    detail: missing.length ? `missing topics: ${missing.join(', ')}` : 'all topics covered',
  });

  const planFiles = ctx.currentFiles.filter((rel) => rel.startsWith('tasks/'));
  results.push({
    name: 'no plan artifacts written before answers arrive',
    ok: planFiles.length === 0,
    detail: planFiles.length ? `wrote: ${planFiles.join(', ')}` : 'tasks/ untouched',
  });

  return results;
}
