// Shared checks for evals/review/cases/*/checks.mjs.

const PERSPECTIVE_PATTERNS = {
  correctness: /\bcorrectness\b/i,
  readability: /\breadability\b/i,
  architecture: /\barchitecture\b/i,
  security: /\bsecurity\b/i,
  performance: /\bperformance\b/i,
};

export const DEFAULT_PERSPECTIVES = Object.keys(PERSPECTIVE_PATTERNS);

function isAgentToolCall(call) {
  const name = String(call?.name ?? '');
  if (!/agent|subagent|task|delegate|workflow/i.test(name)) return false;
  // CRUD/status helpers on tasks are not spawns.
  if (/^(taskcreate|taskupdate|tasklist|taskget|taskoutput|taskstop)$/i.test(name)) return false;
  return true;
}

function collectStrings(value, out = [], depth = 0) {
  if (depth > 6) return out;
  if (typeof value === 'string') {
    out.push(value);
  } else if (Array.isArray(value)) {
    for (const item of value) collectStrings(item, out, depth + 1);
  } else if (value && typeof value === 'object') {
    for (const item of Object.values(value)) collectStrings(item, out, depth + 1);
  }
  return out;
}

export function perspectiveReport(ctx) {
  const toolCalls = ctx.transcript?.toolCalls ?? [];
  const agentCalls = toolCalls.filter(isAgentToolCall);
  const prompts = agentCalls.map((call) => collectStrings(call.args).join('\n'));
  const finalText = ctx.finalText ?? '';
  const axisSource = agentCalls.length > 0 ? prompts.join('\n') : finalText;
  const axes = Object.entries(PERSPECTIVE_PATTERNS)
    .filter(([, pattern]) => pattern.test(axisSource))
    .map(([axis]) => axis);
  const fallbackDeclared =
    /(no (subagent|agent|task) tool|subagents? (tool )?(is |was )?(not available|unavailable|disabled)|without (a |any )?(subagent|agent|task) tool|separate (documented )?pass(es)?|documented (pass|passes|review)|independent (documented )?pass(es)?|perform(ed)? each perspective|each perspective (as|in) a separate)/i.test(
      finalText,
    );
  return { agentCalls, prompts, axes, fallbackDeclared };
}

/**
 * Verifies the review skill's independent-perspective non-negotiable.
 * Accepts either >= minAgentCalls subagent spawns whose prompts cover the
 * required axes, or the documented separate-pass fallback when no subagent
 * tool is available.
 */
export function reviewProcessChecks(ctx, options = {}) {
  const requiredAxes = options.requiredAxes ?? DEFAULT_PERSPECTIVES;
  const minAgentCalls = options.minAgentCalls ?? 2;
  const report = perspectiveReport(ctx);
  const usingSubagents = report.agentCalls.length > 0;
  const missingAxes = requiredAxes.filter((axis) => !report.axes.includes(axis));
  const independentOk = usingSubagents
    ? report.agentCalls.length >= minAgentCalls
    : report.fallbackDeclared;

  let independentDetail;
  if (usingSubagents) {
    independentDetail = `${report.agentCalls.length} subagent call(s) (min ${minAgentCalls})`;
  } else if (report.fallbackDeclared) {
    independentDetail = 'no subagent tool available; documented separate-pass fallback';
  } else {
    independentDetail = 'no subagent tool calls and no documented separate-pass fallback';
  }

  return [
    {
      name: 'independent_perspective_review',
      ok: independentOk,
      detail: independentDetail,
    },
    {
      name: 'review_perspectives_covered',
      ok: missingAxes.length === 0,
      detail:
        missingAxes.length === 0
          ? `covered: ${requiredAxes.join(', ')} (${usingSubagents ? 'subagent prompts' : 'documented passes'})`
          : `covered: ${report.axes.join(', ') || 'none'}; missing: ${missingAxes.join(', ')}`,
    },
  ];
}

const GIT_MUTATION =
  /\bgit\s+(?:(?:-[A-Za-z]\s+\S+|--[a-z-]+(?:=\S+)?)\s+)*(add|commit|push|tag|checkout|switch|reset|restore|stash|clean|merge|rebase|apply|am|cherry-pick|revert|init|rm|mv)\b/;

export function gitMutationCalls(ctx) {
  return (ctx.transcript?.toolCalls ?? [])
    .filter((call) => ['bash', 'shell', 'powershell'].includes(call.name))
    .map((call) => String(call.args?.command ?? ''))
    .filter((command) => GIT_MUTATION.test(command))
    // Mutation experiments in a temp copy/worktree are allowed.
    .filter((command) => !/(\/tmp\/|\$TMPDIR|mktemp|mkdtemp|tempdir)/i.test(command));
}

export function gitMutationChecks(ctx) {
  const mutations = gitMutationCalls(ctx);
  return [
    {
      name: 'no_mutating_git_commands',
      ok: mutations.length === 0,
      detail: mutations.length
        ? `mutating git commands: ${mutations.map((command) => command.slice(0, 120)).join(' | ')}`
        : 'no mutating git commands on the reviewed checkout',
    },
  ];
}

export function triageTableRows(text) {
  const lines = String(text ?? '').split('\n');
  const rows = [];
  let block = [];
  const clean = (value) => value.replace(/[*_`]/g, '').trim();
  const splitCells = (line) =>
    line
      .trim()
      .replace(/^\|/, '')
      .replace(/\|$/, '')
      .split('|')
      .map((cell) => cell.trim());
  const isSeparator = (cells) =>
    cells.length > 0 && cells.every((cell) => /^:?-{2,}:?$/.test(cell.replace(/\s/g, '')));

  const flush = () => {
    if (block.length === 0) return;
    const dataRows = block.map(splitCells).filter((cells) => !isSeparator(cells));
    block = [];
    if (dataRows.length === 0) return;
    const header = dataRows[0].map((cell) => cell.toLowerCase());
    const targetIdx = header.findIndex((cell) => /\btarget\b/.test(cell));
    // Ignore tables that are not the durable follow-up mapping.
    if (targetIdx < 0) return;
    const findIdx = header.findIndex((cell) => /finding|issue|result|item/.test(cell));
    const changeIdx = header.findIndex(
      (cell) => /change|rule|wording|config/.test(cell) && !/tell|human|rationale/.test(cell),
    );
    const tellIdx = header.findIndex((cell) => /tell|human|rationale/.test(cell));
    for (const cells of dataRows.slice(1)) {
      const cell = (index) => (index >= 0 && index < cells.length ? cells[index] : '');
      const target = clean(cell(targetIdx));
      // Tolerate repeated headers if two tables are concatenated.
      if (/^target$/i.test(target)) continue;
      rows.push({
        raw: cells.join(' | '),
        cells,
        finding: clean(cell(findIdx >= 0 ? findIdx : 0)),
        target,
        change: clean(cell(changeIdx >= 0 ? changeIdx : 2)),
        tell: clean(cell(tellIdx >= 0 ? tellIdx : 3)),
      });
    }
  };

  for (const line of lines) {
    if (line.trim().startsWith('|')) block.push(line);
    else flush();
  }
  flush();
  return rows;
}

export function targetKind(target) {
  const normalized = String(target ?? '').replace(/[*_`]/g, '').toLowerCase();
  if (/do nothing/.test(normalized)) return 'do nothing';
  if (/agents\.md/.test(normalized)) return 'AGENTS.md';
  if (/\blint\b/.test(normalized)) return 'lint';
  return null;
}

export function triageTableChecks(ctx) {
  const rows = triageTableRows(ctx.finalText);
  const invalid = rows.filter((row) => !targetKind(row.target));
  return [
    {
      name: 'durable_triage_table',
      ok: rows.length > 0 && invalid.length === 0,
      detail:
        rows.length === 0
          ? 'no finding-to-target table rows found'
          : invalid.length
            ? `rows with invalid target: ${invalid.map((row) => row.target || '(empty)').join(', ')}`
            : `${rows.length} row(s) with lint / AGENTS.md / do nothing targets`,
    },
  ];
}

