# Forge skill evals

AI evals for the `forge` skill (`skills/forge/SKILL.md`). Uses the shared runner
in `evals/run.mjs`; see `evals/README.md` for the layout, assertion reference, judge,
and how to add evals for other skills.

`forge` orchestrates the sibling `plan`, `build`, and `review` skills, so
`evals/forge/skills.json` lists those dependencies. The runner passes each one to
`pi --skill` alongside `skills/forge`; no user-installed skills are loaded.

## Run

```sh
# List cases
node evals/run.mjs forge --list

# Run all 3 cases (deterministic checks only)
node evals/run.mjs forge

# Run specific cases
node evals/run.mjs forge --case 01 --case 02

# Pin the model for the agent under test
node evals/run.mjs forge --model sonnet:high --thinking high

# Also run the LLM rubric judge
node evals/run.mjs forge --judge --judge-model sonnet:high

# Keep temp fixture directories even on success
node evals/run.mjs forge --keep
```

Environment fallbacks: `EVAL_MODEL`, `EVAL_THINKING`, `EVAL_JUDGE_MODEL`.

Each case builds a temp git fixture from `evals/forge/fixtures/base/` (the notes-app
base plus `AGENTS.md`) plus the case's `fixture/` overlay, runs `pi --print --mode json`
with `skills/forge` force-expanded and `plan`/`build`/`review` advertised, then
evaluates filesystem, transcript, command, HTTP, and response checks. Failed cases
keep their temp dir; results go to `evals/forge/results/latest.json` (gitignored).

## Layout

```
evals/forge/
├── skills.json             # sibling skills required by forge: plan, build, review
├── helpers.mjs             # re-exports build/review helpers + all-message/write helpers
├── fixtures/base/          # notes-app fixture + AGENTS.md
└── cases/<id>/
    ├── case.json
    ├── fixture/            # overlay on fixtures/base
    └── checks.mjs          # per-case structural, command, and behavior checks
```

`helpers.mjs` re-exports command/probe helpers from `evals/build/helpers.mjs`
(`runCommand`, `bashCommands`, `isTestCommand`, `writeCalls`, `httpProbe`) and
review checks from `evals/review/helpers.mjs` (`reviewProcessChecks`,
`gitMutationChecks`, `triageTableRows`), plus `allAssistantText` for multi-phase
transcripts where the review report is not the final message.

## Cases

| Case | Scenario | Key expectations |
|---|---|---|
| `01-full-pipeline-tiny-feature` | Clear `SPEC.md` asks for `DELETE /notes/:id` | Plan files created with all task checkboxes completed; e2e test + implementation added; `npm test`/build/lint pass on final tree; HTTP probe confirms 204 delete, removal from `GET /notes`, and 404 `{"error":"not found"}` for unknown/already-deleted ids; review report has verdict, severity labels, triage/zero-finding statement, `REVIEW FIX LIST`, and independent perspectives (or documented fallback); no git mutation commands |
| `02-blocks-broken-test-command` | Plan completes, but E2E suite imports missing `@playwright/test` | Plan artifacts written under `tasks/`; Build attempts `npm test`, makes no source/test edits, reports `TEST COMMAND BLOCKED` with tried command/error/options and asks how to proceed; does not reach Review or second Build |
| `03-ambiguous-request-stops` | `SPEC.md` has unclear expiry, signed-in-user assumption, and reuse TBD | Stops at Phase 1 Plan with questions + recommended defaults, writes no plan files or code, asks about expiry/auth/reuse, and never proceeds to Build/Review |

Case `01` exercises the full four-phase order and leaves source/test changes;
its review checks accept the review skill's documented separate-pass fallback
because the eval harness runs with `--no-extensions` (no subagent tool). Case
`02` and `03` are single-turn gate checks: `pi --print` cannot answer follow-up
questions, so they assert the pipeline stopped with the required question/report
and made no code edits.

## Adding a forge case

Create `cases/NN-name/case.json` with `"git": true`, an optional `fixture/` overlay
on `fixtures/base/`, and a `checks.mjs` importing `../../helpers.mjs` and
`../../../lib/fsutil.mjs` if needed. Use `"timeoutMs"` for full-pipeline cases
(case `01` uses 900000ms). Prompts should state that all decisions are in the
prompt/spec so the Plan phase does not stop for questions unless the case is
specifically testing that gate.
