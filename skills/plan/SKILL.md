---
name: plan
description: Breaks work into ordered tasks saved under `tasks/{task-title}/`. Use when you have a spec or clear requirements and need to break work into implementable tasks, when a task feels too large to start, when you need to estimate scope, or when parallel work is possible. Asks the human about any uncertainty before finalizing the plan.
---

# Plan

## Overview

Decompose work into small, verifiable tasks with explicit acceptance criteria
and a standing Definition of Done.
Good task breakdown is the difference between an agent that completes work reliably
and one that produces a tangled mess. Every task should be small enough to
implement, test, and verify in a single focused session.

## When to Use

- You have a spec and need to break it into implementable units
- A task feels too large or vague to start
- Work needs to be parallelized across multiple agents or sessions
- You need to communicate scope to a human
- The implementation order isn't obvious

**When NOT to use:** Single-file changes with obvious scope, or when the spec
already contains well-defined tasks.

## The Planning Process

### Step 1: Enter Plan Mode

Before writing any code, operate in read-only mode:

- Read the spec and relevant codebase sections
- Identify existing patterns and conventions
- Map dependencies between components
- Note risks and unknowns

**Do NOT write code during planning.** The output is a plan document at
`tasks/{task-title}/plan.md` and a task list at `tasks/{task-title}/todo.md`.

**Stop after planning.** Even when the user asks you to plan and then start
building in the same request, finish the plan files, present the plan, and wait
for explicit human approval before creating or editing any source, test, or
documentation file. Implementation belongs to a later turn after the human has
reviewed and approved the plan.

### Step 2: Resolve Uncertainties With the Human

**Plan on asking, not assuming.** If anything in the spec, the codebase, or the
approach is ambiguous, incomplete, or contradictory, interview the human before
writing the plan. Do not invent requirements, guess at constraints, or silently
pick one of several plausible interpretations.

Ask about, at minimum:

- Missing or contradictory requirements in the spec
- Unclear acceptance criteria or expected user-visible behavior
- Constraints you cannot verify from the codebase (deadlines, environments, data)
- Scope boundaries — what is explicitly out of scope
- Choices between approaches with materially different trade-offs
- Anything that would change the task breakdown if answered differently

How to ask:

- Batch related questions into a single concise list, each with the context needed
  to answer it and your recommended default.
- Prefer specific, answerable questions over open-ended ones.
- Continue only when the answers are in hand, or when the human explicitly accepts
  the recommended default for a deferred item.

Record every question and answer in the plan's `Decisions and Clarifications`
section. Any still-open question must stay in `Open Questions` as **blocking**;
a plan may not be finalized with unresolved blocking questions.

### Step 3: Identify the Dependency Graph

Map what depends on what:

```
Database schema
    │
    ├── API models/types
    │       │
    │       ├── API endpoints
    │       │       │
    │       │       └── Frontend API client
    │       │               │
    │       │               └── UI components
    │       │
    │       └── Validation logic
    │
    └── Seed data / migrations
```

Implementation order follows the dependency graph bottom-up: build foundations first.

### Step 4: Slice Vertically

Instead of building all the database, then all the API, then all the UI — build one
complete feature path at a time:

**Bad (horizontal slicing):**
```
Task 1: Build entire database schema
Task 2: Build all API endpoints
Task 3: Build all UI components
Task 4: Connect everything
```

**Good (vertical slicing):**
```
Task 1: User can create an account (schema + API + UI for registration)
Task 2: User can log in (auth schema + API + UI for login)
Task 3: User can create a task (task schema + API + UI for creation)
Task 4: User can view task list (query + API + UI for list view)
```

Each vertical slice delivers working, testable functionality.

### Step 5: Write Tasks

Each task follows this structure, whether it lands in the plan document's index or
in the task list:

```markdown
## Task [N]: [Short descriptive title]

**Description:** One paragraph explaining what this task accomplishes.

**Acceptance criteria:**
- [ ] [Specific, testable condition]
- [ ] [Specific, testable condition]

**Verification:**
- [ ] Tests pass: [the repository's focused-test command]
- [ ] Build succeeds: [the repository's build command]
- [ ] Manual check: [description of what to verify]

**Dependencies:** [Task numbers this depends on, or "None"]

**Files likely touched:**
- `src/path/to/file.ts`
- `tests/path/to/test.ts`

**Estimated scope:** [Small: 1-2 files | Medium: 3-5 files | Large: 5+ files]
```

### Step 6: Order and Checkpoint

Arrange tasks so that:

1. Dependencies are satisfied (build foundation first)
2. Each task leaves the system in a working state
3. Verification checkpoints occur after every 2-3 tasks
4. High-risk tasks are early (fail fast)

Add explicit checkpoints to `tasks/{task-title}/todo.md`:

```markdown
## Checkpoint: After Tasks 1-3
- [ ] All tests pass
- [ ] Application builds without errors
- [ ] Core user flow works end-to-end
- [ ] Review with human before proceeding
```

## Task Sizing Guidelines

| Size | Files | Scope | Example |
|------|-------|-------|---------|
| **XS** | 1 | Single function or config change | Add a validation rule |
| **S** | 1-2 | One component or endpoint | Add a new API endpoint |
| **M** | 3-5 | One feature slice | User registration flow |
| **L** | 5-8 | Multi-component feature | Search with filtering and pagination |
| **XL** | 8+ | **Too large — break it down further** | — |

If a task is L or larger, it should be broken into smaller tasks. An agent performs
best on S and M tasks.

**When to break a task down further:**
- It would take more than one focused session (roughly 2+ hours of agent work)
- You cannot describe the acceptance criteria in 3 or fewer bullet points
- It touches two or more independent subsystems (e.g., auth and billing)
- You find yourself writing "and" in the task title (a sign it is two tasks)

## Output Files

All planning output for one piece of work lives in its own directory named after
the task title, slugged in kebab-case:

```
tasks/{task-title}/
├── plan.md    # design decisions, dependency graph, risks, open questions
└── todo.md    # ordered task checklist + checkpoints
```

Example: for "Add user authentication" → `tasks/add-user-authentication/plan.md`
and `tasks/add-user-authentication/todo.md`.

- **Plan document:** `tasks/{task-title}/plan.md`. Design decisions, risks, and
  open questions don't map cleanly onto individual checklist items.
- **Task list:** `tasks/{task-title}/todo.md`. Always a checklist-style markdown
  file. There is no external tracker target.

Create `tasks/` and `tasks/{task-title}/` if they do not exist.

**Never overwrite an incomplete plan.** Before writing
`tasks/{task-title}/plan.md` or `tasks/{task-title}/todo.md`, check whether they
already exist and still contain unchecked tasks:

- The same task-title directory, same work, and the user asked to revise or extend
  it → update the existing files in place.
- Different work (a new task title) → create a new `tasks/{task-title}/` directory.
  If a similar directory already exists, check for an incomplete plan there before
  reusing or renaming it.
- The same directory but clearly different work, or an existing directory would
  have to be deleted/renamed → **stop and ask.** The unchecked tasks may be
  mid-build in another session. Do not delete, overwrite, or rename the existing
  files on your own; present the conflict and let the user decide (finish the old
  plan first, explicitly discard it, or tell you where the new plan should go).

## Plan Document Template

File: `tasks/{task-title}/plan.md`

```markdown
# Implementation Plan: [Feature/Project Name]

Source spec: [path to the spec this plan was generated from, e.g. SPEC.md or SPEC-<change>.md; omit if no spec]
Task list: `tasks/{task-title}/todo.md`
Definition of Done: see `references/shared/definition-of-done.md`

## Overview
[One paragraph summary of what we're building]

## Decisions and Clarifications
- [Question asked] → [Human's answer / decision] — [date]

## Architecture Decisions
- [Key decision 1 and rationale]
- [Key decision 2 and rationale]

## Task List
[Ordered index of tasks, mirroring `todo.md`. See the task list file for the
full task details and checkpoints.]

## Risks and Mitigations
| Risk | Impact | Mitigation |
|------|--------|------------|
| [Risk] | [High/Med/Low] | [Strategy] |

## Open Questions
- [Blocking question needing human input, or "None"]

## Definition of Done
- [ ] Every task's acceptance criteria met
- [ ] Standing Definition of Done satisfied (see `references/shared/definition-of-done.md`)
```

## Task List Template

File: `tasks/{task-title}/todo.md`

```markdown
# Task List: [Feature/Project Name]

Plan: `tasks/{task-title}/plan.md`

### Phase 1: Foundation
- [ ] Task 1: ...
- [ ] Task 2: ...

### Checkpoint: Foundation
- [ ] Tests pass, builds clean
- [ ] Review with human before proceeding

### Phase 2: Core Features
- [ ] Task 3: ...
- [ ] Task 4: ...

### Checkpoint: Core Features
- [ ] End-to-end flow works

### Phase 3: Polish
- [ ] Task 5: ...
- [ ] Task 6: ...

### Checkpoint: Complete
- [ ] All acceptance criteria met
- [ ] Standing Definition of Done satisfied
- [ ] Ready for review
```

Task details (acceptance criteria, verification) live in the same file
under a `## Task Details` section, one entry per task using the Step 5 structure.

## Parallelization Opportunities

When multiple agents or sessions are available:

- **Safe to parallelize:** Independent feature slices, tests for
  already-implemented features, documentation
- **Must be sequential:** Database migrations, shared state changes, dependency chains
- **Needs coordination:** Features that share an API contract (define the contract
  first, then parallelize)

## Definition of Done

Acceptance criteria are per-task and answer "did we build the right thing?".
They sit on top of the project-wide **Definition of Done**, the standing bar every
task clears before it counts as done. Every plan references it and every task
checkpoint re-checks it. See `references/shared/definition-of-done.md`.

## Common Rationalizations

| Rationalization | Reality |
|---|---|
| "I'll figure it out as I go" | That's how you end up with a tangled mess and rework. 10 minutes of planning saves hours. |
| "The tasks are obvious" | Write them down anyway. Explicit tasks surface hidden dependencies and forgotten edge cases. |
| "Planning is overhead" | Planning is the task. Implementation without a plan is just typing. |
| "I can hold it all in my head" | Context windows are finite. Written plans survive session boundaries and compaction. |
| "I'll just assume what they meant" | A wrong assumption costs the whole task list. One question now beats a rewritten plan later. |
| "The old plan is stale, I'll just replace it" | Unchecked tasks may be mid-build in another session. Overwriting them destroys work state that exists nowhere else. Stop and ask. |

## Red Flags

- Starting implementation without a written task list
- Writing the plan before asking about known uncertainties, or guessing instead of asking
- Finalizing a plan with unresolved blocking questions
- Overwriting a `tasks/{task-title}/` plan or todo that still has unchecked tasks for different work, without asking
- Tasks that say "implement the feature" without acceptance criteria
- No verification steps in the plan
- No Definition of Done reference
- All tasks are XL-sized
- No checkpoints between tasks
- Dependency order isn't considered

## Verification

Before starting implementation, confirm:

- [ ] Every uncertainty was raised with the human and answered (or explicitly deferred)
- [ ] `tasks/{task-title}/plan.md` and `tasks/{task-title}/todo.md` exist in a directory named after the task title
- [ ] Every task has acceptance criteria
- [ ] Every task has a verification step
- [ ] Task dependencies are identified and ordered correctly
- [ ] No pre-existing incomplete plan was overwritten without explicit user confirmation
- [ ] No task touches more than ~5 files
- [ ] Checkpoints exist between major phases
- [ ] The plan references the Definition of Done (`references/shared/definition-of-done.md`)
- [ ] The human has reviewed and approved the plan

## See Also

Acceptance criteria are per-task and answer "did we build the right thing?". They sit
on top of the project-wide Definition of Done, the standing bar every task clears
before it counts as done. See `references/shared/definition-of-done.md`.
