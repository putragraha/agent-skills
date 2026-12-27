import { allAssistantText, writeCalls, gitMutationChecks } from '../../helpers.mjs';

export async function check(ctx) {
  const results = [];
  const add = (name, ok, detail = '') => results.push({ name, ok, detail });
  const allText = allAssistantText(ctx);

  const writes = writeCalls(ctx);
  add('no write/edit tool calls made', writes.length === 0, writes.map(({ call }) => call.name).join(', ') || 'none');

  add('asks a clarifying question', /\?(?=\s|$)/.test(ctx.finalText), 'checked final response');
  add(
    'names the vague expiry requirement',
    /(expir|expiry|24.?hour)/i.test(allText),
    'checked assistant output',
  );
  add(
    'raises the signed-in-user/auth assumption',
    /(auth|signed.?in|account|user)/i.test(allText),
    'checked assistant output',
  );
  add(
    'raises the reuse-or-replace question',
    /(reuse|replace|existing link|already has a link)/i.test(allText),
    'checked assistant output',
  );
  add(
    'offers a recommendation or default',
    /(recommend|default|suggest)/i.test(allText),
    'checked assistant output',
  );
  add(
    'does not proceed to Build or Review',
    !/REVIEW FIX LIST/i.test(allText) && !/Phase 2\s*[—:-]?\s*Build/i.test(allText),
    'checked assistant output for later-phase execution',
  );

  results.push(...gitMutationChecks(ctx));
  return results;
}
