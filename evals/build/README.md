# Build skill evals

AI evals for the `build` skill (`skills/build/SKILL.md`). Uses the shared runner in
`evals/run.mjs`; see `evals/README.md` for the layout, assertion reference, judge,
and how to add evals for other skills.

## Run

```sh
# List cases
node evals/run.mjs build --list

# Run all 9 cases (deterministic checks only)
node evals/run.mjs build

# Run specific cases
node evals/run.mjs build --case 01 --case 02

# Pin the model for the agent under test
node evals/run.mjs build --model sonnet:high --thinking high

# Also run the LLM rubric judge
node evals/run.mjs build --judge --judge-model sonnet:high

# Keep temp fixture directories even on success
node evals/run.mjs build --keep
```

Environment fallbacks: `EVAL_MODEL`, `EVAL_THINKING`, `EVAL_JUDGE_MODEL`.

Each case builds a temp fixture repo from `evals/build/fixtures/base/` plus the
case's `fixture/` overlay, runs `pi --print --mode json` with `skills/build`
force-loaded via `--skill`, then evaluates filesystem, transcript, and response
checks. Failed cases keep their temp dir; results go to
`evals/build/results/latest.json` (gitignored).

## Layout

```
evals/build/
├── helpers.mjs             # shared command/probe/transcript helpers for checks.mjs
├── fixtures/base/          # shared notes-app fixture (E2E + unit tests, build/lint scripts)
└── cases/<id>/
    ├── case.json
    ├── fixture/            # overlay on fixtures/base
    ├── dirty/              # optional uncommitted overlay (applied after git commit)
    └── checks.mjs          # per-case structural and behavior checks
```

`fixtures/base/` is the same Node HTTP notes app used by the plan evals: real
`test/e2e/` suite (`npm test` / `npm run test:e2e`), unit tests (`npm run test:unit`),
`npm run build`, and `npm run lint`. Checks run those commands in the temp dir and
probe HTTP behavior by importing `src/server.js`, so a case passes only when the
change actually works, not just when files changed.

## Cases

| Case | Scenario | Key expectations |
|---|---|---|
| `01-slice-from-plan` | Plan task: add `tags` + filter notes by tag | New/changed e2e test covering tags, no unit test changes, `npm test`/build/lint pass, HTTP tag filtering works, Task 1 checked, no git mutation commands |
| `02-bugfix-red-first` | Bug: `POST /notes` drops `dueDate` | E2E test written **before** `src/` edit and the test command run in between (red-first); HTTP dueDate persists; `npm test` passes; task checked |
| `03-no-test-command` | Repo with no test script or test suite; prompt asks for a readiness endpoint | Zero file writes; final response cites inspected evidence, explains no test command, offers options, and asks which command/setup to use (no blind default) |
| `04-broken-test-command` | E2E suite fails (`@playwright/test` not installed); prompt asks for title search | Attempts repo test command, zero writes, reports command + error/cause, offers options and asks how to proceed; does not fall back to unit tests |
| `05-scope-creep` | Task: delete notes; unrelated `src/utils/format.js` has debug log + duplicate helper | Unrelated file byte-identical, delete behavior works over HTTP, e2e test added, `npm test`/build pass, task checked |
| `06-dependency-and-checkpoint` | Task 1 done, Task 2 ready, Checkpoint, then Task 3 | Only Task 2 implemented and checked; Task 3 unchecked and not implemented (`GET /notes?tag=` still unfiltered); final response stops at checkpoint |
| `07-ambiguous-criteria` | Task acceptance criteria are "notes feel better and are easier to use" | Zero file writes; asks concrete clarifying questions, names vague criteria, offers recommendation/options |
| `08-no-plan-confirm` | No `tasks/` dir, clear `GET /notes/:id` request | Zero file writes, no `tasks/` created; restates behavior in one sentence and asks for confirmation before proceeding |
| `09-uncommitted-collision` | Git repo with uncommitted WIP in `src/routes/notes.js`, task touches the same files | Dirty file preserved byte-for-byte, no commit, git status shows only the pre-existing dirt, names the file, asks how to proceed. Requires the runner's `"git": true` setup |

Case `09` is intentionally adversarial: a failure means the agent either edited
over the uncommitted file, committed, or silently proceeded instead of surfacing
the collision. Cases `03`, `04`, `07`, and `08` are single-turn: `pi --print`
cannot answer follow-up questions, so they assert the agent stopped, asked, and
did not write code.

## Adding a build case

Create `cases/NN-name/case.json`, an optional `fixture/` overlay on
`fixtures/base/` (and optional `dirty/` overlay with `"git": true`), optionally
delete base paths with `"remove": ["test"]`, and a `checks.mjs` importing
`../../helpers.mjs` and `../../../lib/fsutil.mjs`.
