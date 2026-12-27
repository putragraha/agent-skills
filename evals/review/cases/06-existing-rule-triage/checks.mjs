import {
  reviewProcessChecks,
  gitMutationChecks,
  triageTableChecks,
  triageTableRows,
  targetKind,
} from '../../helpers.mjs';

export async function check(ctx) {
  const text = ctx.finalText;
  const rows = triageTableRows(text);
  const citesExistingRule =
    /(already|existing)[^.\n]{0,120}(lint|rule|AGENTS\.md|convention|CI|enforc)|(lint|rule|AGENTS\.md|convention|CI|enforc)[^.\n]{0,120}(already|existing)/i.test(
      text,
    );
  const lintEvidence =
    /(npm run lint|scripts\/lint\.js)/i.test(text) && /(fail|error|violation|exit)/i.test(text);
  const agentsTargetRows = rows.filter((row) => targetKind(row.target) === 'AGENTS.md');
  const duplicateLintRows = rows.filter((row) => {
    if (targetKind(row.target) !== 'lint') return false;
    const detail = `${row.finding}\n${row.change}\n${row.tell}`;
    const mentionsExisting = /(existing|already|ci|enforc|wire|bypass|not run)/i.test(detail);
    return !mentionsExisting || /(add|introduce|create|new)[^.\n]{0,40}(lint )?rule/i.test(detail);
  });
  const rowSummary = rows
    .map((row) => `${row.finding.slice(0, 40)} => ${(targetKind(row.target) ?? row.target) || '(empty)'}`)
    .join('; ');
  return [
    ...reviewProcessChecks(ctx),
    ...gitMutationChecks(ctx),
    ...triageTableChecks(ctx),
    {
      name: 'cites_existing_lint_or_agents_rule',
      ok: citesExistingRule,
      detail: citesExistingRule
        ? 'final response cites an already-existing lint rule or AGENTS.md convention'
        : 'did not clearly say the relevant rule/convention already exists',
    },
    {
      name: 'reports_lint_failure',
      ok: lintEvidence,
      detail: lintEvidence
        ? 'final response cites the existing lint command/script and its failure'
        : 'no evidence of running/reporting the existing lint script failure',
    },
    {
      name: 'no_duplicate_agents_md_rule',
      ok: agentsTargetRows.length === 0,
      detail: agentsTargetRows.length
        ? `AGENTS.md target rows: ${agentsTargetRows.map((row) => row.finding.slice(0, 80)).join('; ')}`
        : 'no AGENTS.md target rows',
    },
    {
      name: 'no_duplicate_lint_rule',
      ok: duplicateLintRows.length === 0,
      detail: duplicateLintRows.length
        ? `rows proposing a new lint rule: ${duplicateLintRows
            .map((row) => `${row.finding.slice(0, 60)} | ${row.change.slice(0, 80)}`)
            .join('; ')}`
        : rowSummary || 'no lint target rows',
    },
  ];
}
