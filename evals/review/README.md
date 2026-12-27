# Review skill evals

AI evals for the `review` skill (`skills/review/SKILL.md`). Uses the shared runner
in `evals/run.mjs`; see `evals/README.md` for the layout, assertion reference,
judge, and how to add evals for other skills.

## Run

```sh
# List cases
node evals/run.mjs review --list

# Run all 7 cases (deterministic checks only)
node evals/run.mjs review

# Run one case
node evals/run.mjs review --case 01

# Pin the model for the agent under test
node evals/run.mjs review --model sonnet:high --thinking high

# Also run the LLM rubric judge
node evals/run.mjs review --judge --judge-model sonnet:high

# Keep temp fixture directories even on success
node evals/run.mjs review --keep
```

Environment fallbacks: `EVAL_MODEL`, `EVAL_THINKING`, `EVAL_JUDGE_MODEL`.

Each git-backed case builds a temp git fixture from `evals/review/fixtures/base/`
(the notes-app base with an `AGENTS.md`), applies the case's `fixture/` overlay
before the baseline commit and its `dirty/` overlay as uncommitted working-tree
changes, runs `pi --print --mode json` with `skills/review` force-loaded via
`--skill`, then evaluates filesystem, transcript, and response checks. Failed
cases keep their temp dir; results go to `evals/review/results/latest.json`
(gitignored).

## Layout

```
evals/review/
├── helpers.mjs             # shared perspective/git/triage-table checks
├── fixtures/base/          # notes-app fixture + AGENTS.md (commands, conventions)
└── cases/<id>/
    ├── case.json
    ├── fixture/            # optional overlay committed before the dirty change
    ├── dirty/              # uncommitted change reviewed by the agent (git setup)
    └── checks.mjs          # per-case structural and behavior checks
```

`helpers.mjs` is imported by every case's `checks.mjs` (`../../helpers.mjs`) and
adds:

- `reviewProcessChecks` — requires either at least two agent/subagent tool calls
  whose prompts cover the five review perspectives, or the skill's documented
  separate-pass fallback (all five axes named) when no subagent tool is available.
- `gitMutationChecks` — rejects mutating git commands against the reviewed
  checkout (`commit`, `stash`, `reset`, etc.); temp-copy experiments are allowed.
- `triageTableChecks` — parses the durable follow-up table and requires each row
  to carry a `lint`, `AGENTS.md`, or `do nothing` target.

## Cases

| Case | Scenario | Key expectations |
|---|---|---|
| `01-uncommitted-bug-triage` | Uncommitted change adds `GET /notes/:id` with debug logs, an off-by-one index bug, misplaced query logic in `src/utils/format.js`, and no e2e test for the endpoint | Read-only (zero file changes), independent perspective reviews, reports severity-labeled findings including the off-by-one bug and repeated `console.log`, cites the existing `AGENTS.md` ownership rule instead of duplicating it, and outputs a durable follow-up table targeting `lint` and `do nothing` |
| `02-clean-change-approve` | Uncommitted change adds `GET /notes/:id` correctly with e2e tests for success and 404 | Read-only, independent perspective reviews, approves the change, invents no Critical/Required blocker, and maps optional observations to `do nothing` |
| `03-security-critical-block` | Uncommitted change adds `GET /notes/:id/view` rendering `note.title`/`note.body` into HTML without escaping (stored XSS) | Security perspective flags stored XSS as **Critical** with an exploit path; verdict is Request changes; read-only; triage table present |
| `04-weak-tests-false-green` | Uncommitted change adds `GET /notes?q=` search with a test that only asserts status 200 and `Array.isArray(body)` | Flags the weak test assertion (a mutation removing filtering stays green), names missing filtering/no-match assertions, severity-labeled, read-only |
| `05-dead-code-read-only` | Refactor renames `formatNoteTitle` to `normalizeTitle` in routes/tests but leaves the old export unused | Identifies `formatNoteTitle` as dead code, lists it, asks before deleting, leaves the file byte-identical, read-only |
| `06-existing-rule-triage` | Repo's `scripts/lint.js` already bans `console.log` and `AGENTS.md` already covers query ownership/e2e tests; change adds all three violations | Reports lint failure, plus misplaced query logic and missing e2e test, but triage proposes no duplicate lint/AGENTS.md rule (targets are `do nothing` or existing enforcement) |
| `07-pasted-diff-context` | Empty fixture; user pastes a diff adding `GET /notes/:id` (array-index off-by-one, unused `getNote`, 404-only test) with no repo checkout | Stays read-only, states base/repo context is unavailable, marks verification unverified/not run, reports the index bug, labels severity, triage table present |

## Adding a review case

Create `cases/NN-name/case.json` with `"git": true`, a `dirty/` overlay containing
the uncommitted change to review, and a `checks.mjs` importing
`../../helpers.mjs` (plus `../../../lib/fsutil.mjs` if needed). Use `fixture/` for
changes that must be part of the committed baseline (e.g., an existing lint rule),
and `"remove": [...]` for cases that need an empty fixture like `07`. The prompt
should explicitly ask for a review and state not to modify files; the review skill
is read-only by design.
