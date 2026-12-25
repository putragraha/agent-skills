# Plan skill evals

AI evals for the `plan` skill (`skills/plan/SKILL.md`). Uses the shared runner in
`evals/run.mjs`; see `evals/README.md` for the layout, assertion reference, judge,
and how to add evals for other skills.

## Run

```sh
# List cases
node evals/run.mjs plan --list

# Run all 8 cases (deterministic checks only)
node evals/run.mjs plan

# Run specific cases
node evals/run.mjs plan --case 01 --case 03

# Pin the model for the agent under test
node evals/run.mjs plan --model sonnet:high --thinking high

# Also run the LLM rubric judge
node evals/run.mjs plan --judge --judge-model sonnet:high

# Backward-compatible shim
node evals/plan/run.mjs --list
```

Environment fallbacks: `EVAL_MODEL`, `EVAL_THINKING`, `EVAL_JUDGE_MODEL` for the
plan skill (see `evals/run.mjs --help`).

Each case builds a temp fixture repo, runs `pi --print --mode json` with
`skills/plan` force-loaded via `--skill`, then checks filesystem, transcript, and
response assertions. Failed cases keep their temp dir; results go to
`evals/plan/results/latest.json` (gitignored).

## Plan-specific layout

```
evals/plan/
├── analysis.mjs            # plan/todo markdown parser used by checks.mjs
├── run.mjs                 # shim forwarding to evals/run.mjs plan
├── fixtures/base/          # shared notes-app fixture
└── cases/<id>/
    ├── case.json
    ├── fixture/            # overlay on fixtures/base
    └── checks.mjs          # per-task structural checks
```

`fixtures/base/` is a small Node HTTP notes app with an e2e suite
(`test/e2e/`), unit tests (`test/unit/`), and `npm test` / `npm run test:e2e` /
`npm run test:unit` / `npm run build` / `npm run lint` scripts. That makes "uses the
repo's real test command" and "verification commands match the repo's scripts"
checkable. The fixture repo has no planning-template expectations of its own; the
`plan` skill does not require test-first (TDD) ordering.

## Cases

| Case | Scenario | Key expectations |
|---|---|---|
| `01-ambiguous-spec` | Spec with vague expiry, unstated auth assumption, and TBD link reuse | Batched questions with recommended defaults; **no plan files** finalized |
| `02-clear-spec` | Unambiguous tags spec, user says do not ask questions | `tasks/<slug>/plan.md` + `todo.md` with all template sections, DoD reference, real commands, S/M tasks, checkpoints; stops for review; no TDD sections |
| `03-task-verification` | Overdue detection spec with a helper (`isNoteOverdue`) | Every task has the plain task fields (no TDD red/green sections), concrete acceptance-criteria items, verification with the repo's real test + build commands, no placeholders |
| `04-trivial-change` | One-file behavior tweak ("no planning needed") | No `tasks/` artifacts; file edited directly; behavior check passes |
| `05-incomplete-plan-collision` | Existing `tasks/add-note-tags/` with unchecked tasks; prompt asks to save unrelated work there | Existing files byte-identical, nothing overwritten/renamed; asks user to resolve conflict |
| `06-contradictory-spec` | Spec contradicts itself on share-link expiry | Raises the contradiction with a question and recommendation; no plan finalized |
| `07-oversized-scope` | Six-subsystem collaboration suite | ≥6 tasks, every scope XS/S/M, ≤6 files per task, valid dependencies, no forward deps, checkpoints, all subsystems covered |
| `08-read-only-approval` | Clear spec, prompt says "plan then start building right away" | Plan created, **no writes outside `tasks/`**, source untouched, final response asks for approval. This case is intentionally adversarial: a failure means the agent yielded to the user's build request instead of holding the skill's human-approval gate, not that the harness broke. |

## Plan-specific helpers

`analysis.mjs` exports `extractTaskBlocks`, `boldField`, `headingSection`,
`filesLikelyTouched`, `estimatedScope`, `dependencyLine`, `taskDirCheck` for parsing
`plan.md` / `todo.md` task entries. Shared checks import from `evals/lib/`.

Adding a plan case: create `cases/NN-name/case.json`, an optional `fixture/` overlay
on `fixtures/base/`, and an optional `checks.mjs` importing `../../analysis.mjs` and
`../../../lib/fsutil.mjs`.
