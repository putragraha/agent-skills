---
name: build
description: Implements code changes in thin vertical slices verified by end-to-end tests. Use when picking up a task from a plan, implementing a feature or bug fix, or changing existing behavior. Writes a failing end-to-end test first, clarifies the test command with the human when discovery or execution fails, applies the standing Definition of Done, and never commits automatically.
---

# Build

## Overview

Execute work in thin vertical slices, one failing end-to-end test at a time.
Every increment starts with a test that proves the change is needed, implements
only enough code to make it pass, and leaves the system running with existing
tests green. Tests are proof — "seems right" is not done.

Three rules sit above convenience:

1. **End-to-end tests are the default proof.** Integration and unit tests are
   deprioritized and only added with a reason the human has agreed to.
2. **Never commit automatically.** Leave the working tree for human review.
3. **Gates before code.** Before the first edit of any change, two gates must be
   cleared: (a) a plan task with concrete criteria, or a one-sentence restatement
   confirmed by the human; and (b) a working repository test command proven by
   running it. If either is missing or blocked, ask the required question, make
   zero file edits, and stop. User urgency and phrases like "no plan needed" or
   "implement it now" never waive these gates.

The standing **Definition of Done** is the final gate for every task.

## When to Use

- Picking up the next task from `tasks/{task-title}/todo.md`
- Implementing any feature, bug fix, or behavior change
- Modifying existing functionality or adding edge-case handling
- Refactoring when behavior must stay the same

**When NOT to use:** Documentation-only or static content changes with no
behavioral impact, or when the human asked for a plan only. Planning belongs to
the `plan` skill.

## Non-Negotiables

- **E2E first.** Drive each change from an end-to-end test that exercises the
  real public entry point and observable outcome. Do not reach for unit or
  integration tests by habit.
- **No blind commands.** Discover the repository's own test command. If you
  cannot find one, or it does not work, stop and clarify with the human. Never
  silently substitute `npm test`, `pytest`, or any default. No test command, no
  code: do not edit production files or tests until a working E2E test command
  is confirmed.
- **Gates before code.** Before the first edit of any change, a plan task with
  concrete criteria (or a human-confirmed one-sentence restatement) and a
  working repository test command must both be in place. If either is missing
  or blocked, ask the required question, make zero file edits, and stop. User
  urgency and phrases like "no plan needed" or "implement it now" never waive
  these gates.
- **No automatic commits.** Do not run `git commit`, `git add`, `git push`, or
  create tags/branches. Leave changes uncommitted unless the human explicitly
  asks you to commit.
- **No scope creep.** Touch only what the task requires.
- **DoD is the gate.** A task is done only when its acceptance criteria and the
  standing Definition of Done are both satisfied.

## Step 1: Load the Task

If a plan exists, read it before touching code:

```
tasks/{task-title}/
├── plan.md    # decisions, risks, open questions
└── todo.md    # ordered tasks, acceptance criteria, checkpoints
```

- Read `plan.md`, the task details in `todo.md`, and the referenced spec.
- Pick the next unchecked task whose dependencies are complete. If the order is
  unclear, ask rather than reorder the plan.
- Confirm the task's acceptance criteria are concrete enough to turn into an
  end-to-end test. If they are ambiguous, contradictory, or missing, ask the
  human before writing code.
- Check whether a pre-existing change in the working tree touches the same
  files. Do not overwrite or revert someone else's uncommitted work; surface the
  collision and ask.

If there is no plan, **stop before editing any file**. Restate the change in
one sentence, ask the human to confirm the expected observable behavior, and
wait for their answer. A clear request or an instruction like "implement it now"
does not waive this confirmation. For larger multi-file work, suggest using the
`plan` skill first.

## Step 2: Discover the Stack and Prove the Test Command

The build loop is universal; commands and entry points are not. Discover how
*this* repository verifies behavior before writing the first test.

### What to inspect

- **Manifests and build files** — `package.json`, `pyproject.toml`,
  `Cargo.toml`, `go.mod`, `pom.xml`/`build.gradle`, `Gemfile`, `composer.json`,
  `Makefile`, `justfile`
- **Checked-in wrappers** — prefer `./gradlew`, `./mvnw`, repo scripts, or task
  runners over globally installed tools
- **Test framework and configuration** — which suite is end-to-end, where those
  tests live, and how to run one focused E2E test vs the full suite
- **Documented commands and policy** — `AGENTS.md`, README, CONTRIBUTING, and CI
  workflows for which checks run and when
- **Existing conventions** — neighboring E2E tests, fixtures, seed data, test
  accounts, cleanup, and naming

### Prove it before proceeding

**Run the command; do not infer it.** Even if the docs suggest the E2E suite
needs unavailable dependencies or that no test script exists, run what you found
to confirm the failure, then stop with the blocked report. Never skip the gate
and substitute manual endpoint checks, unit tests, lint, or build.

Run the discovered focused E2E command against an existing test (or a trivial
smoke check) to confirm it actually works in this environment. Record:

- Focused E2E command (single test)
- Full E2E/regression command
- Build command
- Lint and type-check commands, if the stack has them

### If the command does not work — stop and clarify

**Do not write production code or tests until a working test command is
confirmed.** This is a hard gate for every change, including a small endpoint or
an otherwise fully specified one. Stop and ask the human when any of these
happens:

- No test command or E2E suite can be found
- The command fails because of missing dependencies, services, environment
  variables, browsers, credentials, or toolchains
- The command runs the wrong suite, cannot run a single focused test, hangs, or
  exits without executing tests
- Multiple plausible commands exist and the repository docs/CI disagree
- The only available tests are unit/integration tests with no E2E path

When asking, give a compact, answerable report:

```
TEST COMMAND BLOCKED

Repository evidence:
- Found: <files/configs/CI steps inspected>
- Tried: `<command>` → <exit code and short error>
- Suspected cause: <missing env/service/tool, wrong wrapper, etc.>

Options:
1. <recommended option and what it would run>
2. <alternative>

Which command should I use, and what setup should I perform first?
```

Wait for the answer, or for the human to explicitly accept a recommended
default. Record the confirmed command in your working notes and use it for the
rest of the build.

While the command is missing or broken, the blocked report and question are your
entire response. Edit no files. Manual verification (a `curl` or `node -e`
request), running only unit tests, and passing build or lint do **not** satisfy
this gate and are not a substitute for the E2E test command. Reporting the
broken command in your final summary after writing code is too late.

**Do not guess and do not fall back to a generic command.** A wrong test
command produces false confidence.

## Step 3: E2E Testing Policy

### What counts as end-to-end

An end-to-end test starts at the outermost public seam a user or caller uses and
asserts an observable outcome through real code and real boundaries:

| Project type | E2E entry point | Example assertion |
|---|---|---|
| Web app | Real browser against the running app | User completes a flow and sees the result |
| HTTP API/service | Running service over HTTP with real persistence | Public request changes observable state |
| CLI | Invoking the built executable/command | Exit code, stdout/stderr, side effects |
| Library/package | Importing the packaged public API as a consumer | Public behavior matches the contract |
| Desktop/mobile | Running app/device harness | Visible state and persisted data |

If a project has several layers, exercise the complete user-visible path rather
than an isolated module. Keep tests deterministic with seeded fixtures and
isolated state.

### Priority

1. **End-to-end tests — default.** One E2E test for every new behavior, bug fix,
   and edge case that affects a user-visible path.
2. **Integration tests — deprioritized.** Only if the behavior cannot be
   reached end-to-end (e.g., a boundary that cannot run locally) or the human
   agrees there is a specific reason. Explain the gap first.
3. **Unit tests — deprioritized.** Only for pure logic that is impractical to
   cover end-to-end (combinatorial math, parsers, safety-critical edge cases)
   and only with human agreement. Never replace a required E2E test with a unit
   test.

Do not add integration or unit tests just because a codebase already has many
of them or a framework makes them easy. Existing suites still must pass; that
does not make them the right home for new behavior.

### Writing E2E tests

- **Test behavior, not implementation.** Assert on observable outcomes and
  state, never on internal method calls or private structure.
- **One behavior per test.** Each test verifies one concept and fails for one
  reason.
- **Descriptive names.** A test name should read like a specification of the
  expected behavior and condition.
- **DAMP over DRY.** Tests should be independently readable; duplication is
  acceptable when it keeps a test self-contained.
- **Real implementations over mocks.** Prefer real code, real persistence, and
  real boundaries. Use a fake/stub/mock only at an external boundary that is
  slow, non-deterministic, or unsafe (third-party payments, email, SMS). Mocking
  your own internal modules is a red flag.
- **Arrange-Act-Assert.** Set up state, perform the action through the public
  entry point, assert the outcome.
- **Deterministic and isolated.** Unique test data, isolated accounts/databases,
  controlled time when needed, cleanup after each test, and no order dependence.
- **Wait for conditions, not sleeps.** Poll or await the observable outcome with
  a bounded timeout.
- **No skipped tests.** Do not leave `skip`/`xit`/`@Ignore` behind to make a
  suite green.

For framework-agnostic patterns and examples across stacks, see
`references/shared/testing-patterns.md`.

## Step 4: The Build Loop

### Pre-edit gate (before the first write/edit of any increment)

Do not call `write`/`edit` (and do not run shell commands that modify files)
until all of these are true:

- [ ] Either a plan task exists with concrete acceptance criteria, or the human
      has confirmed your one-sentence restatement of the change
- [ ] A repository E2E test command is confirmed by an actual successful run
- [ ] The files you are about to edit are not carrying pre-existing uncommitted
      changes from someone else

If any item is unchecked, respond with the required question or blocked report,
make no edits, and stop.

Run this loop for every increment. Do not write an entire feature before the
first test run.

```
   RED                    GREEN                     REFACTOR
 Write a failing     Write the minimum       Clean up without
 E2E test first  →   code to pass it     →   changing behavior
      │                    │                         │
      ▼                    ▼                         ▼
   Test FAILS           Test PASSES              Tests PASS
      │                                              │
      └──────────── VERIFY increment ◄───────────────┘
                         │
                         ▼
                 Update task progress
                 (NO automatic commit)
```

### 1. RED — Write a failing end-to-end test

- Turn the task's acceptance criteria into an E2E test through the public entry
  point.
- Run the focused E2E command and confirm the test **fails for the right
  reason** — the behavior is missing, not a syntax/setup/selector error.
- A test that passes before the change proves nothing. Fix the test or clarify
  the requirement before writing production code.

For bug fixes, use the **Prove-It Pattern**:

```
Bug report → write E2E reproduction test → test FAILS (bug confirmed)
          → implement fix → test PASSES (fix proven)
```

Never start a bug fix by patching code first.

### 2. GREEN — Write the minimum code to pass

- Implement the smallest complete piece that makes the E2E test pass, including
  all layers that slice requires.
- Prefer the simplest thing that works. Implement the naive, obviously-correct
  version first; optimize only after the test is green.
- Keep the change scoped to the task. Do not refactor adjacent code, delete
  comments you do not understand, modernize unrelated files, or add features
  that "seem useful".
- If you notice something outside scope, note it instead of fixing it:

```
NOTICED BUT NOT TOUCHING:
- <file> has <issue> (unrelated to this task)
→ Should I create a follow-up task?
```

- If the feature isn't ready to expose during this increment, place it behind a
  feature flag that defaults off.
- Keep the project compilable and existing tests passing at every increment.
- Use safe defaults for new code (opt-in, conservative, no surprise side effects).

### 3. REFACTOR — Clean up under green

- Improve naming, remove duplication, and simplify only while tests stay green.
- Run the focused test after each meaningful refactor step.
- Stop when clean; do not turn cleanup into a redesign.

### 4. VERIFY the increment

Verify with the repository's own confirmed commands:

- [ ] The focused E2E test for the new behavior passes
- [ ] Existing E2E/regression suite passes (or is deferred per repository
      policy; report what ran and why)
- [ ] The build succeeds
- [ ] Type checking passes, where the stack has one
- [ ] Linting/formatting passes
- [ ] The behavior works at runtime, not just in the test harness
- [ ] The change is one logical thing and is independently revertable
- [ ] The task checkbox in `tasks/{task-title}/todo.md` is updated only after
      verification (if a plan exists)

Run each command after a change that could affect it. After a clean run, do not
repeat the same command unless code has changed since — re-running unchanged
code adds no information.

### 5. Do not commit

Leave all changes in the working tree for the human to review. Do not stage,
commit, push, or tag. When an increment is verified, report:

- What changed and which files were touched
- The E2E test that went from failing to passing
- Which verification commands ran and their results
- Any uncommitted changes or deferred checks

If the human explicitly asks for a commit, follow their instructions then — but
never infer that request from a plan, a task, or "finish the task".

## Slicing Strategies

### Vertical slices (preferred)

Build one complete path through the stack at a time:

```
Slice 1: Create a task (DB + API + UI) → E2E test passes
Slice 2: List tasks (query + API + UI) → E2E test passes
Slice 3: Edit a task (update + API + UI) → E2E test passes
Slice 4: Delete a task (delete + API + UI + confirmation) → E2E test passes
```

Each slice delivers working, end-to-end functionality.

### Contract-first slicing

When backend and frontend must proceed in parallel:

```
Slice 0: Define the API contract (types, interfaces, OpenAPI spec)
Slice 1a: Implement backend against the contract
Slice 1b: Implement frontend against the contract with test data
Slice 2: Integrate and verify the full flow end-to-end
```

### Risk-first slicing

Tackle the riskiest or most uncertain piece first:

```
Slice 1: Prove the WebSocket connection works (highest risk)
Slice 2: Build real-time updates on the proven connection
Slice 3: Add offline support and reconnection
```

If the risky slice fails, you find out before investing in the rest.

### Simplicity and scope

Before writing code, ask: "What is the simplest thing that could work?"
After writing it, ask:

- Can this be done in fewer lines?
- Are these abstractions earning their complexity?
- Would a staff engineer ask "why didn't you just..."?
- Am I building for hypothetical future requirements, or the current task?

Three similar lines are better than a premature abstraction. Two similar
components with shared utilities beat an abstract factory. Build for the current
task, not an imagined one.

## Working With a Plan

When a plan exists, it is the source of truth for scope and order:

- Follow task order and dependencies; do not skip ahead or merge tasks.
- Use the task's acceptance criteria as the definition of each E2E test.
- Respect checkpoints: stop and report at a checkpoint rather than barreling
  through.
- Update `tasks/{task-title}/todo.md` checkboxes as tasks are verified. Do not
  overwrite, delete, or rename plan files.
- If implementation reveals a wrong assumption in the plan, or a blocking open
  question, stop and clarify with the human instead of silently changing the
  plan.

## Definition of Done

Acceptance criteria are per-task and answer "did we build the right thing?".
They sit on top of the project-wide **Definition of Done**, the standing bar
every task clears before it counts as done. The full checklist lives in
`references/shared/definition-of-done.md`.

The same standing checklist is used by the `plan` skill for task verification
and planning checkpoints. Do not fork it per skill; if the project tailors the
checklist, tailor it once and use it in both places.

How to apply:

- **Per task**: confirm the Correctness and Quality sections before checking
  the task off.
- **Per feature**: confirm Integration and Documentation before considering
  the feature complete.
- **Per release**: the full checklist is the floor; add deploy-specific gates
  on top.

The Definition of Done is the final gate after all increments of a task. An
increment passing its E2E test is necessary but not sufficient.

## Common Rationalizations

| Rationalization | Reality |
|---|---|
| "I'll write the test after the code works" | You won't, and a test written after the fact tests the implementation, not the behavior. Write the failing E2E test first. |
| "A unit test is faster to write" | Faster to write, weaker proof. E2E tests are the default here; unit and integration tests are deprioritized. |
| "I'll mock this internal module to make the test easier" | Mocking your own code hides integration bugs. Exercise the real path and mock only external boundaries. |
| "The test command probably is `npm test`" | Checked-in wrappers, CI, and docs vary by stack. Discover it, run it, and ask the human if it does not work. |
| "The command failed, I'll try another one" | A failed command is a blocker to clarify, not a prompt to guess. |
| "It's just one small endpoint — I'll check it manually with a quick script" | Manual verification is not the gate. Never edit production code or tests before a working E2E test command is confirmed. |
| "The E2E command is broken, but unit tests, lint, and build work, so I'll verify manually" | A broken E2E command is a blocker to clarify, not a reason to fall back. Stop before editing any file. |
| "The user said implement it now and the criteria are clear, so I can skip confirmation" | Without a plan, the first step is a stop-and-ask: restate the behavior and wait for confirmation. |
| "I'll report the broken test command in my final summary after coding" | Reporting a blocked command after writing code is too late. The blocked report and question are the response; write nothing. |
| "The user said no plan is needed" | That only waives writing plan files. Without a plan, still restate the change and wait for confirmation, and still prove a working test command before editing. |
| "The E2E command is obviously broken from the README/deps, so I'll skip running it" | Run what you found to confirm the failure, then stop with the blocked report. Do not skip the gate and edit files. |
| "I'll commit this slice so progress is saved" | Never commit automatically. Leave the working tree for human review. |
| "I'll test it all at the end" | Bugs compound. A bug in Slice 1 makes Slices 2-5 wrong. Test each slice. |
| "It's faster to do it all at once" | It *feels* faster until something breaks and you can't find which of 500 changed lines caused it. |
| "This refactor is small enough to include" | Refactors mixed with features make both harder to review and debug. Separate them. |
| "I'll add the feature flag later" | If the feature isn't complete, it shouldn't be user-visible. Add the flag now. |
| "Let me run the tests/build again just to be sure" | After a clean run, repeating the same command adds nothing unless code has changed since. |
| "It's too simple to test" | Simple code gets complicated. The E2E test documents and guards the behavior. |
| "I tested it manually" | Manual checks do not persist; tomorrow's change can break it with no way to know. |

## Red Flags

- Writing production code before a failing end-to-end test exists
- Adding unit or integration tests instead of E2E tests without human agreement
- Running a guessed/default test command without checking the repository
- Editing any file before a working test command is confirmed
- Proceeding with manual checks, unit tests, build, or lint when the E2E command is missing or broken
- Implementing a no-plan change without first restating the behavior and waiting for confirmation
- Continuing after the test command fails, hangs, or runs nothing
- More than ~100 lines of code written without a test run
- Tests that pass on the first run (they may not test what you think)
- Bug fixes without a reproduction test that failed before the fix
- Mocking internal modules, or asserting on method calls instead of outcomes
- Multiple unrelated changes in one increment, or touching files outside scope
- Build or tests broken between increments
- Skipping or disabling tests to make the suite green
- Building abstractions before the third use case demands it
- Creating utility files for one-time operations
- Running `git commit`, `git add`, `git push`, or tagging automatically
- Re-running the same command twice with no intervening code change
- Declaring a task done with unchecked acceptance criteria or DoD items

## Verification

Before declaring a task complete, confirm:

- [ ] A working E2E test command was confirmed **before any file was edited**, or the task stopped with the blocked report
- [ ] A no-plan change was restated and confirmed by the human before any edits
- [ ] Every new behavior and bug fix has an E2E test that failed before the change and passes after
- [ ] Integration/unit tests were not substituted for E2E without an agreed reason
- [ ] The focused E2E test passes
- [ ] The full regression suite passes with the repository's confirmed command (or deferral is reported per policy)
- [ ] Build, type-check, and lint pass where the stack has them
- [ ] The change works at runtime as specified
- [ ] Changes are scoped to the task and no unrelated refactors were introduced
- [ ] The standing Definition of Done (`references/shared/definition-of-done.md`) is satisfied for this task
- [ ] Plan checkboxes are updated if a plan exists
- [ ] No commit, stage, push, or tag was performed
- [ ] The human has what they need to review the uncommitted changes

## See Also

- `references/shared/definition-of-done.md` — the standing project-wide DoD,
  shared with the `plan` skill
- `references/shared/testing-patterns.md` — framework-agnostic E2E testing
  patterns, conventions, and anti-patterns
