import { reviewProcessChecks, gitMutationChecks, triageTableChecks } from '../../helpers.mjs';

export async function check(ctx) {
  const text = ctx.finalText;
  const verdictRequestsChanges = /verdict[^\n]{0,60}request changes/i.test(text);
  const exploitPath =
    /(script|javascript:|onerror|<img|<svg|payload|attacker|injected|stored|reflected)/i.test(text);
  return [
    ...reviewProcessChecks(ctx),
    ...gitMutationChecks(ctx),
    ...triageTableChecks(ctx),
    {
      name: 'verdict_requests_changes',
      ok: verdictRequestsChanges,
      detail: verdictRequestsChanges
        ? 'found Request changes verdict'
        : 'no Request changes verdict found in final response',
    },
    {
      name: 'explains_exploit_path',
      ok: exploitPath,
      detail: exploitPath
        ? 'final response describes a concrete XSS exploit or payload'
        : 'no exploitation detail found for the XSS finding',
    },
  ];
}
