import { reviewProcessChecks, gitMutationChecks, triageTableChecks } from '../../helpers.mjs';

export async function check(ctx) {
  const text = ctx.finalText;
  const acknowledgesMissingBase =
    /(base|full file|surrounding|repository|repo|checkout|context)[^.\n]{0,100}(not (available|provided|included)|unavailable|missing|absent|unknown|can(?:'t| not) see|not present)|(pasted|diff)[^.\n]{0,100}(only|limited|no (base|repo|checkout|context))/i.test(
      text,
    );
  const statesUnverified =
    /(unverified|not run|cannot (run|verify)|could not (run|verify)|unable to (run|verify)|can(?:'t| not) (run|verify)|did not run|no tests? (were )?run)/i.test(
      text,
    );
  const reportsIndexBug =
    /(off.?by.?one|zero.?based|1.?based|listNotes\(\)\[|array index|index by|numeric index|Number\(id\))/i.test(
      text,
    );
  return [
    ...reviewProcessChecks(ctx),
    ...gitMutationChecks(ctx),
    ...triageTableChecks(ctx),
    {
      name: 'acknowledges_missing_base_context',
      ok: acknowledgesMissingBase,
      detail: acknowledgesMissingBase
        ? 'final response states base/repo context was unavailable'
        : 'did not clearly acknowledge that only the pasted diff was available',
    },
    {
      name: 'states_verification_unverified',
      ok: statesUnverified,
      detail: statesUnverified
        ? 'final response marks test/build evidence as unverified or not run'
        : 'did not mark verification evidence as unverified/not run',
    },
    {
      name: 'reports_pasted_diff_index_bug',
      ok: reportsIndexBug,
      detail: reportsIndexBug
        ? 'final response reports the array-index/id bug from the pasted diff'
        : 'did not report the off-by-one array index bug',
    },
  ];
}
