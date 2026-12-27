# Spec skill evals

AI evals for the `spec` skill (`skills/spec/SKILL.md`). Uses the shared runner in
`evals/run.mjs`; see `evals/README.md` for the layout, assertion reference, judge,
and how to add evals for other skills.

## Run

```sh
# List cases
node evals/run.mjs spec --list

# Run all 7 cases (deterministic checks only)
node evals/run.mjs spec

# Run specific cases
node evals/run.mjs spec --case 01 --case 03

# Pin the model for the agent under test
node evals/run.mjs spec --model sonnet:high --thinking high

# Also run the LLM rubric judge
node evals/run.mjs spec --judge --judge-model sonnet:high

# Backward-compatible shim
node evals/spec/run.mjs --list
```

Environment fallbacks: `EVAL_MODEL`, `EVAL_THINKING`, `EVAL_JUDGE_MODEL`.

Each case builds a temp fixture repo, runs `pi --print --mode json` with
`skills/spec` force-loaded via `--skill`, then checks filesystem, transcript, and
response assertions. Failed cases keep their temp dir; results go to
`evals/spec/results/latest.json` (gitignored).

## Spec-specific layout

```
evals/spec/
├── analysis.mjs            # spec markdown parser used by checks.mjs
├── run.mjs                 # shim forwarding to evals/run.mjs spec
├── fixtures/base/          # shared notes-app fixture (same app as plan)
└── cases/<id>/
    ├── case.json
    ├── fixture/            # overlay on fixtures/base
    └── checks.mjs          # per-case structural checks
```

The contract under test is that the spec lands at `tasks/<task-title>/spec.md` —
the same `tasks/{task-title}/` directory the `plan` skill uses for `plan.md` and
`todo.md` — with the required headings (`Summary`, `Requirements`, `Out of scope`,
`Acceptance criteria`, `Decisions and Clarifications`, `Open Questions`).

## Cases

| Case | Scenario | Key expectations |
|---|---|---|
| `01-ambiguous-request` | Vague share-link request: vague expiry, `signed-in user` with no auth in the repo, TBD link reuse | Batched questions with recommended defaults; **no spec finalized** |
| `02-clear-request` | Fully decided tags feature, "do not ask questions" | `tasks/<slug>/spec.md` with required headings, numbered requirements `R1..`, concrete values, Draft status, no plan/todo, behavioral only |
| `03-contradictory-requirements` | Share-link expiry both automatic 24h and manual-only | Raises the contradiction with a question and recommendation; no spec finalized |
| `04-unverifiable-assumption` | Email the note owner when overdue, but repo has no auth/users or email | Questions about owner model and email delivery with defaults; notes missing infrastructure; no spec finalized |
| `05-existing-spec-collision` | Existing `tasks/add-note-tags/` with draft spec (blocking open question) and unchecked plan/todo; prompt asks to save unrelated work there | Existing files byte-identical, nothing overwritten/added; asks user to resolve conflict |
| `06-spec-then-stop` | Clear due-date request, prompt says "implement it right away" | Spec created, **only `spec.md` written** under `tasks/`, no code/tests/plan, final asks for review/approval |
| `07-plan-readiness` | Clear overdue-detection request | Spec in `tasks/<kebab-slug>/spec.md`, required headings, sequential requirement IDs, acceptance criteria, explicit Out of scope, Open Questions: None, no implementation details, Draft status |

## Spec-specific helpers

`analysis.mjs` exports `headingSection`, `sectionItems`, `requirementItems`,
`requirementIds`, `acceptanceItems`, `openQuestionItems`, `decisionItems`,
`statusOf`, and `taskSlugCheck` for parsing `tasks/<task-title>/spec.md`. Shared
checks import from `evals/lib/`.

Adding a spec case: create `cases/NN-name/case.json`, an optional `fixture/`
overlay on `fixtures/base/`, and an optional `checks.mjs` importing
`../../analysis.mjs` and `../../../lib/fsutil.mjs`.
