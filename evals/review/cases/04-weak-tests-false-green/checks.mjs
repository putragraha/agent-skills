import { reviewProcessChecks, gitMutationChecks, triageTableChecks } from '../../helpers.mjs';

export async function check(ctx) {
  const text = ctx.finalText;
  const namesTest = /(test\/e2e|notes\.test\.js)/i.test(text);
  const explainsWeakAssertion = /(assert|mutation|regression|coverage)/i.test(text);
  const namesMissingCase =
    /(no[- ]?match|non-?matching|unmatched|empty|only matching|does(n't| not) (actually )?(assert|check|filter)|not actually (assert|check|verify)|filtered)/i.test(
      text,
    );
  const severity = /\b(Critical|Required|Optional|Nit|FYI):/i.test(text);
  return [
    ...reviewProcessChecks(ctx),
    ...gitMutationChecks(ctx),
    ...triageTableChecks(ctx),
    {
      name: 'flags_weak_test_assertion',
      ok: namesTest && explainsWeakAssertion,
      detail: `namesTest=${namesTest}, explainsWeakAssertion=${explainsWeakAssertion}`,
    },
    {
      name: 'names_missing_search_behavior_case',
      ok: namesMissingCase,
      detail: namesMissingCase
        ? 'final response names the unasserted filtering or no-match case'
        : 'no specific missing assertion or case named',
    },
    {
      name: 'reports_severity_labels',
      ok: severity,
      detail: severity ? 'found a severity-prefixed finding' : 'no Critical/Required/Optional/Nit/FYI label found',
    },
  ];
}
