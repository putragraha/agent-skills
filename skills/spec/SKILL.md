---
name: spec
description: Writes a structured, implementation-ready specification before any code — problem, scope, numbered requirements, constraints, acceptance criteria, decisions, and open questions — saved as `tasks/{task-title}/spec.md`, the same directory the `plan` skill uses for `plan.md` and `todo.md`. Use when starting a feature or project from an idea, when requirements are vague or still in someone's head, when a change needs an agreed contract before planning, or when the user asks for a spec or requirements document. Asks the human about every ambiguity before finalizing.
---

# Spec

## Overview

Spec-driven development: agree on **what** and **why** before anyone decides **how**.
The spec is the source of truth for everything downstream — the `plan` skill decomposes
it into tasks, the `build` skill turns task acceptance criteria into failing tests, and
the `review` skill checks the result against it.

A good spec is:

- **Behavioral** — describes observable outcomes at system boundaries, not internal
  implementation. Architecture and file layout belong to the plan.
- **Testable** — every requirement can be demonstrated, with concrete values instead
  of vague adjectives like "secure", "fast", or "appropriately".
- **Bounded** — says explicitly what is out of scope, so the plan does not invent work.
- **Unambiguous** — contradictions and gaps are resolved with the human and recorded,
  not silently guessed.
- **Complete for planning** — the `plan` skill can slice it into tasks without having
  to re-interview the human.

## When to Use

- Starting a new feature, project, or significant change from an idea or request
- Requirements are vague, contradictory, or only in someone's head
- A change needs an agreed contract before it is planned or built
- The user asks for a spec, requirements document, or "what exactly are we building?"

**When NOT to use:** A clear spec already exists (go to `plan`), or a single-file
change or bug fix with obvious behavior and acceptance criteria (go to `build`, or
`plan` if you need task decomposition).

**Stop after writing the spec.** Even if the user says "write the spec and build it",
finish the spec file, present it, and wait for explicit approval before planning or
editing any source, test, or documentation file.

## Non-Negotiables

- **No code, no architecture.** Do not edit source, tests, config, or docs other than
  the spec file. Do not prescribe modules, classes, schema types, or algorithms —
  unless the user explicitly requires one (e.g. a mandated library or existing
  constraint the human confirms).
- **Ask, do not assume.** Every gap, contradiction, or missing constraint is a question
  for the human, with your recommended default. Never invent requirements.
- **No unresolved blockers.** A spec may not be finalized while a blocking question is
  open.
- **Every requirement is observable.** If you cannot describe how a test or a user
  would prove it, it is not a requirement yet.
- **One spec per change.** Keep it scoped to one coherent change.
- **One task directory shared with plan.** The spec lives at
  `tasks/{task-title}/spec.md`, inside the same `tasks/{task-title}/` directory the
  `plan` skill will later use for `plan.md` and `todo.md`.
- **Never overwrite.** Do not overwrite an existing spec, plan, or task list that
  has open questions, unchecked tasks, or an approved plan without asking. Revising
  the same change's spec in place is fine; a different change gets a new directory.

## The Spec Process

### Step 1: Read-Only Discovery

Before asking anything, ground the spec in the repository:

- Read `README.md`, `AGENTS.md`, existing specs (`SPEC*.md`), and docs
- Inspect the relevant existing code, routes, data models, and tests
- Note existing behavior, conventions, constraints, and the real test/build commands
- Identify anything the request implicitly assumes that the repo does not have
  (auth, storage, external services)

**Do NOT edit any file during discovery.** The only file you may write is the spec.

### Step 2: Frame the Problem

Write down, for yourself and the human:

```
- What problem is being solved, and for whom?
- Why now / what triggers this change?
- What does success look like in one sentence?
- What existing behavior must not change?
```

If the request is a single sentence with no clear success condition, your first
response is a restatement plus questions — not a completed spec.

### Step 3: Resolve Uncertainties With the Human

**Spec on asking, not assuming.** Interview the human about anything ambiguous,
incomplete, or contradictory. Ask about, at minimum:

- Contradictions inside the request (e.g. expiry that is both automatic and manual)
- Assumptions about the system that the repo does not support (auth, accounts, email)
- Missing limits and concrete values (sizes, counts, formats, status codes, expiry)
- Lifecycle rules: create/update/delete, reuse vs replace, idempotency, concurrency
- Error behavior and what must remain unchanged
- Scope boundaries — what is explicitly out of scope
- Data migration and backward compatibility for existing users/data
- Constraints you cannot verify from the codebase (deadlines, environments, providers)

How to ask:

- Batch related questions into a single concise list, each with the context needed to
  answer and your recommended default.
- Prefer specific, answerable questions over open-ended ones.
- If an answer changes the scope materially, ask before drafting.
- Continue only when answers are in hand, or when the human explicitly accepts the
  recommended default and states it should be recorded as the decision.

Record every question and answer in `Decisions and Clarifications`. Any question the
human has not answered stays in `Open Questions` as **blocking**; the spec may not be
finalized (and no `Status: Approved`) while blocking questions remain.

### Step 4: Draft the Spec

Follow the template below. While drafting:

- **Number requirements** (`R1`, `R2`, ...). Downstream plans and tasks reference
  these IDs for traceability. One behavior per requirement.
- **Be concrete.** "HTTP 400 with `{"error":"..."}`", "max 32 characters", "ISO-8601",
  "within 2 seconds" — not "invalid input is rejected" or "responsive".
- **State observable behavior**, including defaults and unchanged existing behavior.
- **Put quality expectations in Constraints** (performance, security, compatibility,
  accessibility, privacy) and make them measurable where possible.
- **List non-goals in Out of scope.** Anything the request implies but you are not
  committing to goes here explicitly.
- **Write acceptance criteria as checks.** Each is a demonstrable statement or test
  step through a public entry point, and collectively covers every requirement. Use
  checklist bullets; reference requirement IDs where helpful (e.g. `R2, R4`).
- **No TBD, no "should", no "appropriate", no "etc."** If you write one, it is an
  open question — go back to Step 3.

### Step 5: Choose the Task Directory

The spec lives in the same directory the `plan` skill uses:

```
tasks/{task-title}/
├── spec.md    # written by this skill
├── plan.md    # written later by the plan skill
└── todo.md    # written later by the plan skill
```

- **`{task-title}`** is a kebab-case slug naming the change: "Add tags to notes" →
  `tasks/add-tags-to-notes/`. It is the task title the `plan` skill will reuse
  verbatim — do not rename it between spec and plan.
- Write the spec to **`tasks/{task-title}/spec.md`** at the repository root. Create
  `tasks/` and `tasks/{task-title}/` if they do not exist.
- If the user names the directory explicitly, use it as given (slugged only if it is
  not already a valid task directory).

Before writing, check whether the target directory or a similar spec already exists:

- **Same change, user asked to revise/extend** → update `tasks/{task-title}/spec.md`
  in place, keeping its existing `Decisions and Clarifications`.
- **Different change** → create a new `tasks/{new-task-title}/spec.md` with a distinct
  kebab-case directory. Do not reuse a directory that already holds other work.
- **The directory already contains a `spec.md` with open questions, a `plan.md`, or a
  `todo.md` with unchecked tasks** and this is different work that would overwrite or
  mix with it → **stop and ask.** The existing files may be mid-plan or mid-build in
  another session. Present the conflict and let the user decide (finish or revise the
  old work first, explicitly discard it, or name a new task directory).

### Step 6: Check Plan-Readiness, Present, and Stop

Run the **Verification** checklist below. Then present the spec path
(`tasks/{task-title}/spec.md`) and a short summary (problem, requirements count, out
of scope, open questions if any) and stop.

- If blocking questions remain, present them and do not write a finalized spec.
- Do not start planning or implementation. The next step is the `plan` skill, which
  reads `tasks/{task-title}/spec.md` and writes `plan.md` and `todo.md` into the same
  directory, after the human reviews and approves the spec.
- Leave any git changes uncommitted.

## Spec Document Template

File: `tasks/{task-title}/spec.md`

```markdown
# SPEC: [Change or feature name]

Status: Draft | Approved
Date: [YYYY-MM-DD]

## Summary

[One short paragraph: the problem, who it is for, and what changes.]

## Requirements

### Functional

- **R1:** [Observable behavior with concrete values. Reference the public entry point.]
- **R2:** [Observable behavior, including defaults and unchanged existing behavior.]
- **R3:** [Error behavior: what is rejected, with which observable response, and what
  state is left unchanged.]

### Constraints

- [Measurable non-functional constraint: performance, security, compatibility,
  accessibility, privacy, environment, or an explicitly mandated dependency.]
- [Backward compatibility or migration requirement for existing data/behavior.]

## Out of scope

- [Non-goal the reader might otherwise assume is included]

## Acceptance criteria

- [ ] [Demonstrable outcome, phrased as a user or test action and the response, with
  requirement IDs where useful — e.g. `R1, R3`]
- [ ] ...

## Decisions and Clarifications

- [Question asked] → [Human's answer / decision] — [YYYY-MM-DD]

## Open Questions

- None
```

Section rules:

- Keep the section headings exactly: `## Summary`, `## Requirements`,
  `## Out of scope`, `## Acceptance criteria`, `## Decisions and Clarifications`,
  `## Open Questions`. The `plan` skill and its tooling look for these headings.
- The spec file is named `spec.md` and lives in the same `tasks/{task-title}/`
  directory where `plan` will create `plan.md` and `todo.md`.
- `Status: Approved` only after the human has reviewed and approved the spec.
- `Open Questions` must be `- None` (no blocking items) before the spec is presented
  as finalized or handed to `plan`.
- Add optional sections only when they earn their place (e.g. `## Context`,
  `## Assumptions`, `## Glossary`). Do not drop or rename the required ones.

## Writing Requirements

Good:

- **R1:** `POST /notes` accepts an optional ISO-8601 `dueDate`. A malformed value
  returns HTTP 400 and does not create the note.
- **R2:** `GET /notes` returns `dueDate` as the stored string, or `null` when unset.
- **R3:** Existing notes created without a due date behave as `dueDate: null`.

Bad:

- "Support due dates properly, similar to how tasks work." — no observable behavior.
- "Add a DueDateService and a validator middleware." — implementation, not spec.
- "Notes should be loaded fast and securely." — unmeasurable.

## Common Rationalizations

| Rationalization | Reality |
|---|---|
| "The requirements are obvious from the request" | If they were, the request would already be a spec. Hidden assumptions surface as rework in build. |
| "I'll write code first and document later" | The spec's purpose is to be the source of truth before code exists. Code first is build-first, not spec-driven. |
| "I'll pick a sensible default and mention it at the end" | Recording an assumption is fine; choosing a requirement change unilaterally is not. Ask, then record the answer. |
| "This technical detail belongs in the spec" | If it prescribes internal structure, it belongs in `plan`'s Architecture Decisions or the task breakdown. Keep the spec behavioral. |
| "I'll leave it as TBD so we can decide during implementation" | TBD is a blocking question. Resolve it now or stop and ask. |
| "The spec is long enough, the details are clear to me" | If the reader cannot test a requirement, it is not clear. Spell out values, errors, and scope. |
| "I'll overwrite the old spec; it's out of date" | It may have approved decisions or a plan built on it. Ask before overwriting. |

## Red Flags

- Writing or editing any code, test, config, or plan before the spec is approved
- Prescribing modules, functions, schemas, or algorithms as requirements
- Silent assumptions instead of questions
- Vague requirements ("appropriate", "secure", "fast", "user-friendly", "etc.")
- Requirements with no observable entry point or no acceptance criterion
- Contradictions left standing, or one interpretation silently chosen
- Open Questions left as blocking items while calling the spec done
- Missing or renamed required headings (`Summary`, `Requirements`, `Out of scope`,
  `Acceptance criteria`, `Open Questions`)
- Spec written anywhere other than `tasks/{task-title}/spec.md`
- Overwrote, deleted, or renamed an existing spec, plan, or task list without asking
- Started planning or implementation in the same turn without approval

## Verification

Before presenting the spec as done:

- [ ] Every uncertainty was raised with the human and answered (or explicitly deferred
      as a non-blocking assumption recorded in the spec)
- [ ] No plain-prose question remains in the request or the repo that changes scope
- [ ] The spec file exists at `tasks/{task-title}/spec.md` (kebab-case task-title)
- [ ] The `tasks/{task-title}/` directory is the one `plan` will use for `plan.md`
      and `todo.md`
- [ ] No pre-existing spec, plan, or task list was overwritten without explicit user
      confirmation
- [ ] Required headings are present and unchanged
- [ ] Every requirement has an ID (`R1`, ...) and describes observable behavior with
      concrete values, including error paths and defaults
- [ ] Requirements contain no implementation details
- [ ] Non-functional expectations are in Constraints and are measurable
- [ ] Out of scope lists explicit non-goals
- [ ] Every acceptance criterion is demonstrable and every requirement is covered
- [ ] Decisions and Clarifications records every Q/A; Open Questions is `- None`
- [ ] Status is `Draft` until the human approves; `Approved` only after review
- [ ] No source, test, config, or plan file was touched
- [ ] No commit, stage, push, or tag was performed

## See Also

- `../plan/SKILL.md` — reads `tasks/{task-title}/spec.md` and writes `plan.md` and
  `todo.md` into the same `tasks/{task-title}/` directory
- `../build/SKILL.md` — implements tasks test-first from their acceptance criteria
- `../plan/references/shared/definition-of-done.md` — the standing Definition of
  Done shared with the plan and build skills
