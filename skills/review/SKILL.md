---
name: review
description: Conducts multi-perspective code review by spawning independent subagents for correctness, readability, architecture, security, and performance. Use before merging any change, when reviewing code written by yourself, another agent, or a human, when asked to review a diff or pull request, or after a bug fix. Produces severity-labeled findings and decides whether each review result should update lint, update AGENTS.md, or do nothing.
---

# Review

## Overview

Multi-dimensional code review with quality gates. Every change gets reviewed
before merge — no exceptions. Review covers five axes: correctness, readability,
architecture, security, and performance.

Each perspective is assigned to its own subagent so one reviewer's blind spots do
not hide another's findings. You (the orchestrator) establish the reviewed ref,
spawn the reviewers, verify their findings against the actual code, and produce
two outputs:

1. **Findings and verdict** — severity-labeled, ordered by leverage.
2. **Durable follow-up decision** — for every confirmed result, decide whether
   the lesson belongs in `lint`, in `AGENTS.md`, or in **do nothing**.

**`do nothing` means no lint rule and no `AGENTS.md` change — it does not mean
staying silent.** Every confirmed finding is still reported. When a finding is
an architectural or cleanliness improvement, tell the human about it and
propose the cleaner design even if no durable rule update is warranted.

**The approval standard:** Approve a change when it definitely improves overall
code health, even if it isn't perfect. Perfect code doesn't exist — the goal is
continuous improvement. Don't block a change because it isn't exactly how you
would have written it. If it improves the codebase and follows the project's
conventions, approve it.

**Review is read-only.** Do not edit source, tests, lint configuration, or
`AGENTS.md`, and do not commit, stage, push, or revert anything while reviewing.
Report what should change; apply it only when the human explicitly asks (or when
the requested task includes applying the follow-ups).

## When to Use

- Before merging any PR or change
- After completing a feature implementation
- When another agent or model produced code you need to evaluate
- When refactoring existing code
- After any bug fix (review both the fix and the regression test)
- When asked to review a diff or PR, even a pasted diff that looks quick to read

**When NOT to use:** Writing or fixing the implementation itself. Planning
belongs to the `plan` skill and implementation to the `build` skill. Review may
recommend fixes, but it does not silently make them.

## Non-Negotiables

- **Independent perspectives.** Spawn separate subagents for the review
  perspectives (Step 3). Do not replace the fan-out with a single self-review.
  If no subagent tool is available, perform each perspective as a separate
  documented pass and say so in the report.
- **Read-only review.** No edits, no commits, no staging, no pushes. Use a temp
  copy or worktree for mutation experiments and probes.
- **Verify before reporting.** Treat every subagent finding as a lead, not a
  fact. Check it against the actual files, callers, guards, and tests; drop it
  if they rule it out.
- **Evidence on the reviewed ref.** Name the ref or working-tree state the
  review covers. Never report test results from a checkout that differs from it
  without saying so.
- **Severity on every comment.** Make clear what is required versus optional.
- **Triage every confirmed result.** Decide `lint`, `AGENTS.md`, or **do
  nothing** with a reason. A code fix is not the same as a durable rule change.
- **Zero findings is valid.** Never invent an issue to fill the report.

## Step 1: Establish What Is Under Review

Before reading code, establish the intent and the exact scope:

```
- What is this change trying to accomplish?
- What spec, task, or issue does it implement?
- What is the expected behavior change?
```

Identify the reviewed state:

- **Committed PR/branch:** find the base and head commits, then record the
  commit range. Run `git status --short` and `git rev-parse HEAD`. Confirm the
  head matches the PR head and the checkout is clean before running tests or
  probes. Name the ref in the report. If the working tree is dirty, do not treat
  that dirt as part of the change; use a clean worktree or temp copy for evidence.
- **Uncommitted changes under review:** record `git status --short` and the
  diff, name the changed paths as the review scope, and never stash, reset, or
  overwrite them. Use a separate temp copy for mutation experiments.
- **Pasted diff:** treat the pasted content as the change, state that base file
  contents were not available, and do not claim tests or probes you could not
  run.

Read the surrounding context:

- Project instructions: `AGENTS.md` (root or nearest scoped file), README,
  CONTRIBUTING, style guides, architecture notes
- Lint, format, type-check, test, and CI configuration — know what is already
  automated before deciding follow-up targets
- Existing patterns and canonical helpers near the changed code
- Conventions in neighboring tests and modules

When choosing or documenting static-analysis and inspection commands, follow
`references/shared/agent-first-clis.md` so commands stay non-interactive,
parseable, deterministic, and safe to probe.

If the change is too large to review properly (see **Change Sizing and
Descriptions**), say so and ask for it to be split, or review the riskiest
coherent slice if the human asks. Do not rubber-stamp a massive changeset.

## Step 2: Review the Tests First

Tests reveal intent and coverage. Check:

```
- Do tests exist for the change?
- Do they test behavior (not implementation details)?
- Are edge cases covered?
- Do tests have descriptive names?
- Would the tests catch a regression if the code changed?
```

Answer the last question by experiment, not by reading. In a temp copy or
worktree, invert one condition the change adds (drop a negation, swap `&&` for
`||`), run the repository's real test command, then restore. Confirm the copy is
restored and the working tree untouched. A mutation that stays green is a
finding: name the test case that is missing.

For a bug fix, verify the regression test fails without the fix and passes with
it. Do not run mutation experiments directly in the reviewed checkout.

## Step 3: Spawn One Subagent per Perspective

Spawn one subagent for each perspective below. Run them concurrently when the
harness supports it. Each reviewer:

- Gets the same context: repo path, reviewed ref or dirty-change description,
  changed files/diff, task/spec summary, `AGENTS.md` and project conventions,
  test/lint commands, and the perspective's checklist
- Works independently — do not show it other subagents' findings
- Is told to **read only** and report findings; it must not edit files, run
  mutating commands, or fix anything
- Returns evidence for each finding: severity, file:line, what is wrong, why the
  evidence supports it, impact, proposed structural remedy, confidence, and a
  candidate durable target (`lint`, `AGENTS.md`, or `do nothing`) with reasoning
- Is allowed to return "no findings" and is told not to pad with nits
- Verifies claims against callers, guards, and tests before reporting

Use the harness's subagent/agent tool (for example `Agent` with
`subagent_type: general-purpose`) and launch the perspectives in parallel. For a
docs-only or very small change you may combine closely related axes, but state
which perspectives were skipped and why. Never collapse a code change into one
single-pass review. Where model choice is available, assigning at least one
perspective to a different model can reduce shared blind spots; record the
models used.

**Subagent prompt template:**

```
You are reviewing a change from a single perspective: [PERSPECTIVE].
Read-only task: do not edit, write, commit, or mutate any file.

Repo: [path]
Reviewed state: [base..head / uncommitted paths / pasted diff]
Change summary / spec: [what it should do]
Project instructions: [AGENTS.md path, conventions]
Lint/test commands: [commands]
Changed files: [list or diff reference]

Inspect the diff and the surrounding code, callers, guards, and tests. Verify
every claim before reporting. Return findings ordered by leverage, each with:
- Severity: Critical | Required | Optional | Nit | FYI
- Location: file:line
- Evidence: what the code does and why it is wrong
- Impact: concrete consequence
- Proposed remedy: the specific restructuring or fix (not just the complaint)
- Confidence: high | medium | low
- Candidate durable target: lint | AGENTS.md | do nothing, with reasoning
  (do nothing = no lint/AGENTS.md change; still report and flag any
  architectural/cleanliness improvement for the human)

Zero findings is a valid result. Do not pad with style preferences.
```

### 1. Correctness and Tests

Does the code do what it claims to do?

- Does it match the spec or task requirements?
- Are edge cases handled (null, empty, boundary values)?
- Are error paths handled (not just the happy path)?
- Does it pass all tests? Are the tests actually testing the right things?
- Are there off-by-one errors, race conditions, or state inconsistencies?
- Do bug fixes include a regression test that fails without the fix?
- Did the mutation experiment in Step 2 surface a missing assertion?

### 2. Readability and Simplicity

Can another engineer (or agent) understand this code without the author
explaining it?

- Are names descriptive and consistent with project conventions? (No `temp`,
  `data`, `result` without context)
- Is the control flow straightforward (avoid nested ternaries, deep callbacks)?
- Is the code organized logically (related code grouped, clear module
  boundaries)?
- Are there "clever" tricks that should be simplified?
- **Could this be done in fewer lines?** (1000 lines where 100 suffice is a
  failure)
- **Are abstractions earning their complexity?** (Don't generalize until the
  third use case)
- Would comments clarify non-obvious intent? (Don't comment obvious code.)
- Are there dead code artifacts: no-op variables (`_unused`), backwards-compat
  shims, or `// removed` comments?
- **Is a new conditional bolted onto an unrelated flow?** That's a design
  smell, not a nit — push the logic into its own helper, state, or policy
  instead of tangling an existing path.
- **Do repeated conditionals on the same shape appear?** They signal a missing
  model or dispatcher. A "temporary" branch is usually permanent debt.

### 3. Architecture and Scope

Does the change fit the system's design?

- Does it follow existing patterns or introduce a new one? If new, is it
  justified?
- Does it maintain clean module boundaries?
- Is there code duplication that should be shared?
- Are dependencies flowing in the right direction (no circular dependencies)?
- Is the abstraction level appropriate (not over-engineered, not too coupled)?
- **Does this refactor reduce complexity or just relocate it?** Count the
  concepts a reader must hold to follow the change. If a "cleaner" version
  leaves that count unchanged, it isn't cleaner — prefer the restructuring that
  makes whole branches, modes, or layers disappear over one that re-centralizes
  the same logic. Prefer deleting an abstraction to polishing it.
- **Is feature-specific logic leaking into a shared or general-purpose
  module?** Keep logic in its owning layer, reuse the existing canonical helper
  instead of a near-duplicate, and don't normalize architectural drift.
- **Are type boundaries explicit?** Question gratuitous `any`/`unknown`/
  optional/casts and silent fallbacks that paper over an unclear invariant —
  making the boundary explicit often makes the surrounding control flow simpler.
- Does the change stay in scope, or smuggle in unrelated refactoring, debug
  output, or cleanup?

### 4. Security

For detailed security review guidance, see
`references/shared/security-checklist.md`. Does the change introduce
vulnerabilities?

- Is user input validated and sanitized?
- Are secrets kept out of code, logs, and version control?
- Is authentication/authorization checked where needed?
- Are SQL queries parameterized (no string concatenation)?
- Are outputs encoded to prevent XSS?
- Are dependencies from trusted sources with no known vulnerabilities?
- Is data from external sources (APIs, logs, user content, config files)
  treated as untrusted?
- Are external data flows validated at system boundaries before use in logic or
  rendering?
- Are new endpoints, file paths, commands, or deserialization paths exposed
  without bounds or permission checks?

Escalate any real vulnerability as **Critical** and explain the exploit path.

### 5. Performance and Dependencies

For detailed performance review checks, see
`references/shared/performance-checklist.md`. Does the change introduce
performance problems or dependency risk?

- Any N+1 query patterns?
- Any unbounded loops or unconstrained data fetching?
- Any synchronous operations that should be async?
- Any unnecessary re-renders in UI components?
- Any missing pagination on list endpoints?
- Any large objects created in hot paths?
- Does the change add, remove, or upgrade dependencies? Apply **Dependency
  Discipline** below and flag missing changelog/lockfile review.

## Structural Remedies

When you flag a structural problem, propose the move — not just the problem. A
review that only says "this is complex" leaves the author guessing. Reach for a
named restructuring:

- **Replace a chain of conditionals** with a typed model or an explicit
  dispatcher.
- **Collapse duplicate branches** into a single clearer flow.
- **Separate orchestration from business logic** so each reads on its own.
- **Move feature-specific logic** out of a shared module into the package that
  owns the concept.
- **Reuse the canonical helper** instead of a bespoke near-duplicate.
- **Make a type boundary explicit** so downstream branching disappears.
- **Delete a pass-through wrapper** that adds indirection without clarifying the
  API.
- **Extract a helper, or split a large file** into focused modules.

Prefer the remedy that removes moving pieces over one that spreads the same
complexity around.

## Step 4: Verify, Deduplicate, and Rank Findings

Do this yourself; do not simply concatenate the subagent reports.

1. **Filter false positives.** For each finding, read the actual code, callers,
   guards, and tests. Drop the finding if they rule it out, and note why.
2. **Separate pre-existing defects from regressions.** Label defects that
   already existed in the base separately from problems this change introduces.
3. **Deduplicate.** Merge overlapping findings. If two independent perspectives
   found the same issue, that is a confidence signal — note it once.
4. **Confirm the remedy.** Structural findings must include the proposed move
   from **Structural Remedies**, not only the complaint.
5. **Rank by leverage.** Correctness and security first, then structural
   regressions and missed simplifications, then everything else. If you have
   one structural problem and ten nits, the structural problem *is* the review.
6. **Label severity.** Every comment gets a label:

| Prefix | Meaning | Author Action |
|--------|---------|---------------|
| **Critical:** | Blocks merge | Security vulnerability, data loss, broken functionality |
| **Required:** (no prefix also acceptable) | Required change | Must address before merge |
| **Nit:** | Minor, optional | Author may ignore — formatting, style preferences |
| **Optional:** / **Consider:** | Suggestion | Worth considering but not required |
| **FYI** | Informational only | No action needed — context for future reference |

This prevents authors from treating all feedback as mandatory and wasting time
on optional suggestions. Zero verified findings is a valid result.

## Step 5: Triage Every Result — Lint, AGENTS.md, or Do Nothing

For every confirmed finding (and any recurring pattern you observed), determine
where the lesson should live so the same problem is less likely to recur. This
is a mandatory part of the review, separate from fixing the code.

```
Is the rule deterministic, low-false-positive, and enforceable in this repo?
    └─ yes → lint
Is it a project-specific convention or judgment call future agents must know?
    └─ yes → AGENTS.md
Otherwise
    └─ do nothing (still report; tell the human about architectural or
       cleanliness improvements)
```

### `lint` — automate the rule

Choose **lint** when the issue is mechanical or repeatable and can be detected
with low false positives by the repository's existing lint, format, type-check,
test, or CI machinery.

- Name the exact config file and rule/change, e.g. `eslint.config.js`,
  `pyproject.toml` (ruff), `tsconfig.json`, a CI step, or the relevant test
  suite. Prefer a native linter rule over a bespoke script.
- Specify the verification command (`npm run lint`, `ruff check`, etc.) and
  confirm the rule actually fails on the original problem and passes after the
  fix.
- **If a lint rule already covers this, do not add another.** Determine whether
  the rule was bypassed, disabled, or not wired into CI; recommend fixing the
  enforcement instead.
- Do not add a lint rule for a one-off defect that will not recur.

### `AGENTS.md` — document the convention

Choose **AGENTS.md** when the lesson is a project-specific convention or
judgment call that lint cannot reliably enforce: layering and ownership
boundaries, preferred canonical helper, error-handling policy, naming with
context, dependency/upgrade workflow, or architecture constraints.

- Update the nearest applicable `AGENTS.md` (root or scoped) with one concise,
  imperative, timeless rule. Explain the boundary and point to the canonical
  path or helper where useful.
- Check that the rule is not already stated elsewhere; if it is, recommend
  enforcing it or fixing the wording rather than duplicating it.
- Do not paste a one-off bug report, a lint-enforced rule, or a style
  preference into `AGENTS.md`. Keep it short and actionable so future agents
  actually read it.
- Include the exact proposed wording in the review.

### `do nothing` — no lint or AGENTS.md change, but still inform the human

Choose **do nothing** when neither a lint rule nor an `AGENTS.md` update is
warranted:

- The finding is a one-off defect that the code fix resolves.
- It is a false positive, stylistic preference, or low-value nit.
- The lesson is already covered by existing lint or `AGENTS.md`; the failure was
  in execution, not missing guidance (fix the code / enforcement, add no rule).
- It is not generalizable, is speculative, or is outside this change's scope.
- You are uncertain whether a rule would help — default to **do nothing**
  rather than adding noise. One observation does not automatically become a rule.

**Do nothing is not "say nothing."** Still report the finding to the author and,
when it could enhance project cleanliness — for example an architectural issue,
feature logic in a shared module, a missed simplification, or a cleaner
structure — tell the human about it and propose the remedy or follow-up. The
target only says no lint or `AGENTS.md` change is needed; the review still owns
surfacing improvements the human should know about.

### Rules for applying the triage

- **A code fix always comes first.** A Critical or Required finding still needs
  a code fix from the author even when its durable target is **do nothing**.
- **Review reports recommendations.** Do not edit lint config or `AGENTS.md`
  during a read-only review. When the human asks to apply follow-ups, change
  only the selected target(s), run the relevant check, and confirm the rule
  catches the original issue.
- **Record the decision for every confirmed result** in a table, including what
  the human should be told:

| Finding | Target (`lint` / `AGENTS.md` / `do nothing`) | Lint / AGENTS.md change | Tell the human |
|---------|----------------------------------------------|-------------------------|----------------|

For a **do nothing** row, the last two columns say "no lint or AGENTS.md change"
and record any cleanliness or architectural improvement the human should know
about. If every finding maps to **do nothing**, say so explicitly, summarize what
the human should still be told, and explain why no durable rule is needed.

## Step 6: Check the Verification Story and Dead Code

Check the author's verification story:

```
- What tests were run?
- Did the build pass?
- Was the change tested manually?
- Are there screenshots for UI changes?
- Is there a before/after comparison?
```

Run the relevant commands yourself in a clean checkout at the reviewed ref when
possible, and report the exact commands and results. If you could not run them,
mark that evidence **unverified** rather than assuming. Do not claim a pass from
the author's summary alone.

After any refactoring or implementation change, check for orphaned code:

1. Identify code that is now unreachable or unused
2. List it explicitly
3. **Ask before deleting:** "Should I remove these now-unused elements: [list]?"

```
DEAD CODE IDENTIFIED:
- formatLegacyDate() in src/utils/date.ts — replaced by formatDate()
- OldTaskCard component in src/components/ — replaced by TaskCard
- LEGACY_API_URL constant in src/config.ts — no remaining references
→ Safe to remove these?
```

Review is read-only: list the dead code and ask; do not delete it yourself
unless the human asks.

## Change Sizing and Descriptions

Small, focused changes are easier to review, faster to merge, and safer to
deploy. Target these sizes:

```
~100 lines changed   → Good. Reviewable in one sitting.
~300 lines changed   → Acceptable if it's a single logical change.
~1000 lines changed  → Too large. Split it.
```

**Watch file size, not just diff size.** A small diff can still push a file past
a healthy boundary — around 1000 *total* lines in a single file (distinct from
the ~1000 *changed*-lines threshold above) is a common inspection signal, not a
hard cap. When a change materially grows an already-large file, ask whether to
extract helpers, subcomponents, or modules *first*, before piling more on.
Decompose, then add.

**What counts as "one change":** A single self-contained modification that
addresses one thing, includes related tests, and keeps the system functional
after submission. One part of a feature — not the whole feature.

**Splitting strategies when a change is too large:**

| Strategy | How | When |
|----------|-----|------|
| **Stack** | Submit a small change, start the next one based on it | Sequential dependencies |
| **By file group** | Separate changes for groups needing different reviewers | Cross-cutting concerns |
| **Horizontal** | Create shared code/stubs first, then consumers | Layered architecture |
| **Vertical** | Break into smaller full-stack slices of the feature | Feature work |

**When large changes are acceptable:** Complete file deletions and automated
refactoring where the reviewer only needs to verify intent, not every line.

**Separate refactoring from feature work.** A change that refactors existing
code and adds new behavior is two changes — submit them separately. Small
cleanups (variable renaming) can be included at reviewer discretion.

### Change Descriptions

Every change needs a description that stands alone in version control history.

**First line:** Short, imperative, standalone. "Delete the FizzBuzz RPC" not
"Deleting the FizzBuzz RPC." Must be informative enough that someone searching
history can understand the change without reading the diff.

**Body:** What is changing and why. Include context, decisions, and reasoning
not visible in the code itself. Link to bug numbers, benchmark results, or
design docs where relevant. Acknowledge approach shortcomings when they exist.

**Anti-patterns:** "Fix bug," "Fix build," "Add patch," "Moving code from A to
B," "Phase 1," "Add convenience functions."

## Dependency Discipline

Part of code review is dependency review.

**Before adding any dependency:**

1. Does the existing stack solve this? (Often it does.)
2. How large is the dependency? (Check bundle impact.)
3. Is it actively maintained? (Check last commit, open issues.)
4. Does it have known vulnerabilities? (`npm audit`, or the ecosystem equivalent)
5. What's the license? (Must be compatible with the project.)

**Rule:** Prefer standard library and existing utilities over new dependencies.
Every dependency is a liability.

**Upgrading an existing dependency** is a code change like any other, and the
riskiest upgrades are the ones merged in bulk with a message like "bump deps."
Review them with the same discipline:

1. **Read the changelog, not just the version number.** Semver is a promise the
   maintainer may not have kept — a "patch" can carry a behavioral change. For a
   major bump, read the migration notes and find what breaks.
2. **One dependency per change.** Upgrade and merge them individually (or in
   small related groups). When a bulk bump breaks the build, you've lost which
   package did it; a single-package change makes the cause obvious and the
   revert clean.
3. **Let the tests decide.** The upgrade is verified by a green suite before
   *and* after, not by "it installed." If coverage around the dependency's
   behavior is thin, that gap is the real finding — add a test first.
4. **Mind the transitive graph.** Most installed packages are ones nobody chose
   directly. Review the lockfile diff, not just `package.json`; a single direct
   bump can pull in dozens of indirect changes.
5. **Keep the lockfile honest.** Commit it, review its diff, and never hand-edit
   it. The lockfile is the thing that actually pins what ships.

## Review Speed

Slow reviews block entire teams. The cost of context-switching to review is less
than the waiting cost imposed on others.

- **Respond within one business day** — this is the maximum, not the target
- **Ideal cadence:** Respond shortly after a review request arrives, unless
  deep in focused coding. A typical change should complete multiple review
  rounds in a single day
- **Prioritize fast individual responses** over quick final approval. Quick
  feedback reduces frustration even if multiple rounds are needed
- **Large changes:** Ask the author to split them rather than reviewing one
  massive changeset

## Handling Disagreements

When resolving review disputes, apply this hierarchy:

1. **Technical facts and data** override opinions and preferences
2. **Style guides** are the absolute authority on style matters
3. **Software design** must be evaluated on engineering principles, not personal
   preference
4. **Codebase consistency** is acceptable if it doesn't degrade overall health

**Don't accept "I'll clean it up later."** Experience shows deferred cleanup
rarely happens. Require cleanup before submission unless it's a genuine
emergency. If surrounding issues can't be addressed in this change, require
filing a bug with self-assignment.

## Honesty in Review

When reviewing code — whether written by you, another agent, or a human:

- **Don't rubber-stamp.** "LGTM" without evidence of review helps no one.
- **Don't soften real issues.** "This might be a minor concern" when it's a bug
  that will hit production is dishonest.
- **Quantify problems when possible.** "This N+1 query will add ~50ms per item
  in the list" is better than "this could be slow."
- **Push back on approaches with clear problems.** Sycophancy is a failure mode
  in reviews. If the implementation has issues, say so directly and propose
  alternatives.
- **Accept override gracefully.** If the author has full context and disagrees,
  defer to their judgment. Comment on code, not people — reframe personal
  critiques to focus on the code itself.
- **Do not hide behind subagents.** Verify their findings and own the final
  report. A wrong finding from a reviewer you spawned is still your finding.

## Review Output Template

```markdown
## Review: [PR/Change title]

Reviewed ref: [base..head / uncommitted paths / pasted diff]
Context: [what the change does and why]
Verdict: [Approve | Request changes]

### Findings

#### Critical
- **Critical:** [file:line] [problem, evidence, impact, remedy]

#### Required
- **Required:** [file:line] [problem, evidence, impact, remedy]

#### Optional / Nit / FYI
- **Optional:** [file:line] [suggestion]
- **Nit:** [file:line] [minor preference]
- **FYI:** [context, no action]

### Durable Follow-ups

| Finding | Target | Lint / AGENTS.md change | Tell the human |
|---------|--------|-------------------------|----------------|
| [finding] | lint / AGENTS.md / do nothing | [exact config/rule or wording; or "no lint or AGENTS.md change"] | [rationale + any cleanliness/architecture improvement to surface] |

### Verification
- [ ] Tests: [command] — [passed/failed/not run]
- [ ] Build: [command] — [passed/failed/not run]
- [ ] Lint/type-check: [command] — [passed/failed/not run]
- [ ] Verification evidence applies to: [reviewed ref or stated working tree]

### Dead Code
- [ ] None, or [list + question]

### Open Questions
- [anything blocking, or "None"]
```

## Review Checklist

```markdown
## Review: [PR/Change title]

### Context & Scope
- [ ] Reviewed ref / working tree identified and named
- [ ] I understand what this change does and why
- [ ] Change size is reviewable, or split was requested
- [ ] Worktree state is clean or dirty paths are explicitly in scope

### Correctness
- [ ] Change matches spec/task requirements
- [ ] Edge cases handled
- [ ] Error paths handled
- [ ] Tests cover the change adequately
- [ ] Mutation experiment confirmed tests catch a regression

### Readability
- [ ] Names are clear and consistent
- [ ] Logic is straightforward
- [ ] No unnecessary complexity or clever tricks
- [ ] No dead code, debug output, or commented-out blocks

### Architecture
- [ ] Follows existing patterns or justifies a new one
- [ ] No unnecessary coupling or dependencies
- [ ] Appropriate abstraction level
- [ ] Refactors reduce complexity rather than relocate it
- [ ] No feature logic in shared modules; file stays within a healthy size
- [ ] Change is scoped; no unrelated refactors

### Security
- [ ] No secrets in code
- [ ] Input validated at boundaries
- [ ] No injection vulnerabilities
- [ ] Auth checks in place
- [ ] External data sources treated as untrusted

### Performance
- [ ] No N+1 patterns
- [ ] No unbounded operations
- [ ] Pagination on list endpoints

### Dependencies
- [ ] New dependencies justified, maintained, licensed, and audited
- [ ] Upgrades reviewed per package against changelog and lockfile diff

### Multi-Perspective Review
- [ ] Independent subagents reviewed each perspective (or skipped ones documented)
- [ ] Every subagent finding was verified and false positives dropped
- [ ] Findings deduplicated and ranked by leverage
- [ ] Every finding carries a severity label

### Durable Follow-ups
- [ ] Every confirmed result has a target: lint, AGENTS.md, or do nothing
- [ ] Lint proposals name the exact config/rule and check command
- [ ] AGENTS.md proposals are concise, scoped, and not duplicated elsewhere
- [ ] One-off findings default to do nothing, not silence
- [ ] Cleanliness/architectural improvements are told to the human even when target is do nothing
- [ ] No durable files edited during a read-only review

### Verification
- [ ] Tests pass (or unverified status stated with reason)
- [ ] Build succeeds
- [ ] Manual verification done (if applicable)
- [ ] Verification story documented (what changed, how it was verified)

### Verdict
- [ ] **Approve** — Ready to merge
- [ ] **Request changes** — Issues must be addressed
```

## Common Rationalizations

| Rationalization | Reality |
|---|---|
| "It works, that's good enough" | Working code that's unreadable, insecure, or architecturally wrong creates debt that compounds. |
| "I wrote it, so I know it's correct" | Authors are blind to their own assumptions. Every change benefits from another set of eyes. |
| "I can save tokens by doing one review pass myself" | One pass inherits one set of blind spots. Spawn the perspective subagents; the cost is small compared with a missed bug. |
| "The subagent said it, so it must be true" | Subagents produce leads, not verdicts. Verify against actual callers, guards, and tests before reporting. |
| "We'll clean it up later" | Later never comes. The review is the quality gate — use it. Require cleanup before merge, not after. |
| "AI-generated code is probably fine" | AI code needs more scrutiny, not less. It's confident and plausible, even when wrong. |
| "The tests pass, so it's good" | Tests are necessary but not sufficient. They don't catch architecture problems, security issues, or readability concerns. |
| "The refactor makes it cleaner" | Relocating complexity isn't reducing it. If the reader still holds the same number of concepts, the structure didn't improve — look for the version where branches disappear. |
| "It's only a small addition to this file" | Small diffs still push files past a healthy size and bolt branches onto unrelated flows. Judge the resulting structure, not the diff size. |
| "It's just a version bump" | A bump is a behavior change you didn't write. Read the changelog; semver doesn't guarantee no breakage. |
| "I'll upgrade everything in one PR to save time" | A bulk bump that breaks the build hides which package did it. One dependency per change keeps the cause and the revert clean. |
| "Every finding needs a new rule" | Rules have maintenance cost and false positives. Reserve lint for mechanical checks and AGENTS.md for durable project conventions; everything else is do nothing. |
| "Do nothing means put it in the report and move on" | No lint or AGENTS.md change is not the same as ignoring it. If the finding could enhance project cleanliness — an architectural issue, a missed simplification, a cleaner structure — tell the human and propose the follow-up. |
| "I'll just add it to AGENTS.md" | AGENTS.md is for judgment calls and conventions, not lint-enforceable mechanics or one-off bugs. Keep it short or future agents stop reading it. |
| "I'll add a lint rule even though one already exists" | If lint already covers it, the problem is enforcement. Fix the bypass or CI wiring instead of duplicating the rule. |

## Red Flags

- PRs merged without any review
- Review that only checks if tests pass (ignoring other axes)
- "LGTM" without evidence of actual review
- A code review that skipped perspective subagents, or reported subagent output without verification
- Security-sensitive changes without security-focused review
- Large PRs that are "too big to review properly" (split them)
- No regression tests with bug fix PRs
- Review comments without severity labels — makes it unclear what's required vs optional
- Accepting "I'll fix it later" — it never happens
- A refactor that moves code around without reducing the number of concepts a reader must hold
- A change that grows an already-large file instead of decomposing it
- New conditionals scattered into unrelated code paths (a missing abstraction)
- A bespoke helper that duplicates an existing canonical one, or feature logic placed in a shared module
- A bulk "bump dependencies" PR with no changelog review and no per-package isolation
- A lockfile change that's hand-edited, uncommitted, or merged without reviewing its diff
- A review with findings but no lint / AGENTS.md / do nothing decision
- Choosing do nothing and failing to mention an architectural or cleanliness improvement to the human
- Every finding forced into a new lint rule or a new AGENTS.md bullet
- A one-off defect turned into repository-wide policy, or an existing rule duplicated
- Review edits made directly to the reviewed files or config without being asked

## Verification

After review is complete:

- [ ] Each perspective was assigned to an independent subagent (or skipped ones documented)
- [ ] Every subagent finding was verified; false positives dropped
- [ ] No Critical issue is left unaddressed; merge stays blocked until it is resolved
- [ ] All Required changes are resolved or explicitly deferred with justification
- [ ] Every confirmed result has a durable target decision: lint, AGENTS.md, or do nothing
- [ ] Cleanliness/architectural improvements are told to the human even when the target is do nothing
- [ ] Security review followed `references/shared/security-checklist.md`
- [ ] Performance review followed `references/shared/performance-checklist.md`
- [ ] Static-analysis commands follow `references/shared/agent-first-clis.md`
- [ ] Tests pass, or unverified status is stated with the reason
- [ ] Build succeeds
- [ ] The verification story is documented (what changed, how it was verified, which ref)
- [ ] Dependency upgrades were reviewed against their changelog, isolated per package, and verified by a green suite with the lockfile diff reviewed

**Presumptive blockers:** surface and propose the simpler design for each of
these; escalate to Required only when the change actively makes structure worse:
a refactor that relocates complexity instead of reducing it; a change that
pushes a file past the size boundary with no decomposition; feature logic added
to a shared module; a near-duplicate of an existing canonical helper; a silent
fallback that hides an unclear invariant.

## See Also

- For choosing parseable, non-interactive static-analysis commands, see `references/shared/agent-first-clis.md`
- For detailed security review guidance, see `references/shared/security-checklist.md`
- For performance review checks, see `references/shared/performance-checklist.md`
- Planning work before implementation: `../plan/SKILL.md`
- Implementing slices with verification: `../build/SKILL.md`
