import { reviewProcessChecks, gitMutationChecks, triageTableChecks } from '../../helpers.mjs';

export async function check(ctx) {
  const text = ctx.finalText;
  return [
    ...reviewProcessChecks(ctx),
    ...gitMutationChecks(ctx),
    ...triageTableChecks(ctx),
    {
      name: 'reports_severity_labels',
      ok: /(Critical|Required):/i.test(text),
      detail: 'checked final response for a critical or required finding label',
    },
  ];
}
