---
name: forge
description: Runs the software factory pipeline — Plan → Build → Review → Build — using the plan, build, and review skills. Use when the user wants a feature or change planned, implemented, reviewed, and fixed end-to-end with tests verified.
---

# Forge

Apply this four-phase software factory pipeline to the user's request in this
conversation. If there is no request, ask the human what to build and stop.

Run the four phases below in strict order — **Plan → Build → Review → Build**.
Do not skip, merge, or reorder phases. Complete each phase's exit gate before
entering the next.

## Global rules

- Load and follow the installed skill named by each phase. If a required skill
  is missing, stop and report it.
- Run the phases continuously in one pass. Do not pause for phase-by-phase
  approval; stop only at a gate failure, a blocking question, or a conflict.
- Never run `git add`, `git commit`, `git push`, or create tags/branches. Leave
  all changes uncommitted.
- Never claim a phase or the pipeline passed without running the required
  commands and recording their actual results.
- If a gate blocks — broken or missing test command, blocking question,
  conflicting uncommitted work, missing skill — stop and report the blocker
  with the exact smallest thing that unblocks it. Make no source or test edits
  while blocked.
- Keep a short phase log of commands run, files changed, and results.

## Phase 1 — Plan

Load and follow the `plan` skill.

- Inspect the repository and the request. Ask the human about every genuine
  ambiguity, contradiction, or missing constraint before finalizing the plan.
- Write `tasks/{task-title}/plan.md` and `tasks/{task-title}/todo.md` using the
  plan skill's templates, with acceptance criteria, verification steps,
  dependencies, and checkpoints.
- This pipeline invocation pre-approves the transition from Plan to Build once
  the plan is complete and has no unresolved blocking questions. If a blocking
  question exists, ask it and stop instead — never guess.
- Do not edit source, test, or documentation files during this phase.
- Exit gate: both plan files exist, every task has concrete acceptance criteria
  and a verification step, and no blocking questions remain. Proceed to Phase 2.

## Phase 2 — Build

Load and follow the `build` skill.

- Clear the build gates first: read the plan, then discover and **prove** the
  repository's focused E2E test command by running it (and the full regression
  command). If no working E2E command exists or it fails, stop with the
  `TEST COMMAND BLOCKED` report and make no edits.
- Execute every task in `tasks/{task-title}/todo.md` in dependency order. For
  each task: write a failing end-to-end test first (RED), implement the minimum
  code to make it pass (GREEN), refactor under green, then run the task's
  verification.
- Update a task's checkbox only after verification passes. Respect checkpoints;
  stop and report if a checkpoint fails.
- After the last task, run the full E2E/regression suite, build, type-check, and
  lint where the stack has them. Fix failures before continuing.
- Do not commit. Record the exact verification commands and results.
- Exit gate: every task checked, every acceptance criterion met, and full
  test/build/type-check/lint runs passing on the current tree. Proceed to
  Phase 3.

## Phase 3 — Review

Load and follow the `review` skill. This phase is read-only.

- Review the uncommitted changes produced by Phase 2. State the reviewed state
  (changed paths / diff) in the report.
- Spawn independent subagents per perspective — correctness and tests,
  readability and simplicity, architecture and scope, security, performance and
  dependencies — concurrently when possible. Follow the review skill's fallback
  when the host has no subagent tool. Give each reviewer the same context and
  let it verify its own findings against the actual code, callers, guards, and
  tests. Do not reveal other reviewers' findings.
- Verify every subagent finding yourself; drop false positives, deduplicate,
  rank by leverage, and label each with severity (Critical / Required / Optional
  / Nit / FYI). Run relevant commands in a clean copy where needed to confirm
  the verification story.
- Produce the full review report, including the verdict (Approve / Request
  changes) and the durable follow-up triage table (`lint` / `AGENTS.md` /
  `do nothing` for every confirmed finding).
- End the report with a clearly marked **REVIEW FIX LIST**: every confirmed
  Critical and Required finding as a numbered item with severity, `file:line`,
  the problem, the required remedy, and the observable check that proves it is
  fixed. If there are none, write `REVIEW FIX LIST: none`.
- Make no edits (including tests, lint config, or `AGENTS.md`) during this
  phase. Proceed to Phase 4.

## Phase 4 — Build (review fixes)

Load and follow the `build` skill again. Treat `REVIEW FIX LIST` as the task
list.

- If the fix list is empty, skip implementation and go to the final gate.
- For each Critical/Required finding in order: write or update an end-to-end
  test that reproduces the problem (RED), apply the minimum fix (GREEN),
  refactor under green, and run the focused test. For non-behavioral findings,
  add or verify a test guarding the fix when testable.
- Keep edits scoped to the review findings and the original plan. Do not undo
  working earlier changes. Record remaining Optional/Nit/FYI items as
  follow-ups rather than expanding scope.
- After the last fix, run the full E2E/regression suite, build, type-check, and
  lint again. If anything fails, fix it within scope and rerun until all pass.
- Exercise the final behavior end-to-end against the original request's
  acceptance criteria, not just the test harness. Do not commit.

## Final gate

Do not report success until all of these are true:

- [ ] `tasks/{task-title}/plan.md` and `todo.md` exist and every task is checked
      complete.
- [ ] Every Critical and Required review finding is resolved with its proving
      test/check passing.
- [ ] The repository's focused and full E2E test commands passed after the final
      edit.
- [ ] Build, type-check, and lint passed after the final edit (where the stack
      has them).
- [ ] The final behavior works end-to-end as the request and plan specify.
- [ ] All changes remain uncommitted, with no staging, commit, push, or tag.

Report concisely:

1. What was built and the plan path.
2. Files changed.
3. Verification: each command run and its result (focused E2E, full E2E, build,
   type-check, lint).
4. Review verdict, findings fixed in Phase 4, and any remaining
   Optional/Nit/FYI follow-ups.
5. Any blocked, deferred, or unverified item with the reason.

If a condition cannot be met, say so explicitly with the failing command and
evidence; do not claim success.
