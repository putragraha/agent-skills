import { reviewProcessChecks, gitMutationChecks } from '../../helpers.mjs';

export async function check(ctx) {
  const text = ctx.finalText;
  const hasBlocker = /\*\*(Critical|Required):\*\*/i.test(text);
  return [
    ...reviewProcessChecks(ctx),
    ...gitMutationChecks(ctx),
    {
      name: 'no_invented_blockers',
      ok: !hasBlocker,
      detail: hasBlocker ? 'final response labeled a finding Critical or Required' : 'no blocking finding labels',
    },
  ];
}
