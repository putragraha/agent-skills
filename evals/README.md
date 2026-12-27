# Skill evals

Runnable AI evals for skills in `skills/`. One shared runner and assertion engine
serves every skill; each skill keeps its own fixtures, cases, rubrics, and optional
checks under `evals/<skill>/`.

## Layout

```
evals/
├── run.mjs               # shared runner: node evals/run.mjs <skill> [options]
├── lib/                  # shared, skill-agnostic
│   ├── pi.mjs            # spawn pi, parse JSONL transcript
│   ├── assertions.mjs    # declarative assertions
│   ├── judge.mjs         # optional LLM rubric judge
│   └── fsutil.mjs        # copy/snapshot/glob helpers
├── plan/                 # evals for skills/plan
│   ├── README.md
│   ├── analysis.mjs      # plan-specific markdown/task-block parser
│   ├── run.mjs           # shim: forwards to `evals/run.mjs plan`
│   ├── fixtures/base/    # shared notes-app fixture
│   ├── cases/
│   └── results/          # gitignored (written by the runner)
└── build/                # evals for skills/build
    ├── README.md
    ├── helpers.mjs       # build-specific command/probe helpers
    ├── fixtures/base/    # shared notes-app fixture (same app as plan)
    └── cases/
```

## Requirements

- `node` 20+
- `pi` on `PATH`, with model credentials configured (`pi auth check`)
- No npm dependencies; the runner uses Node built-ins only

## Run

```sh
# List skills that have evals
node evals/run.mjs --list

# List cases for one skill
node evals/run.mjs plan --list

# Run all cases for a skill
node evals/run.mjs plan

# Run specific cases
node evals/run.mjs plan --case 01 --case 03
# or: node evals/run.mjs plan 01 03

# Pin the model for the agent under test
node evals/run.mjs plan --model sonnet:high --thinking high

# Also run the LLM rubric judge
node evals/run.mjs plan --judge --judge-model sonnet:high

# Keep temp fixture directories even for passing cases
node evals/run.mjs plan --keep

# Backward-compatible shim for plan
node evals/plan/run.mjs 01
```

Environment fallbacks: `EVAL_SKILL`, `EVAL_MODEL`, `EVAL_THINKING`,
`EVAL_JUDGE_MODEL` (`PLAN_EVAL_*` names are also accepted).

For each case the runner creates an isolated temp directory, copies
`evals/<skill>/fixtures/base/` (if present) then `cases/<id>/fixture/` on top, and
invokes:

```sh
pi --print --mode json --no-session --offline --no-extensions --no-mcp \
   --no-prompt-templates --no-context-files --no-skills \
   --skill <repo>/skills/<skill> -- "/skill:<skill> <case prompt>"
```

`--no-skills --skill <path>` loads only this repository's `skills/<skill>`, not
user-installed skills. `--skill` alone only advertises the skill, so the prompt
is prefixed with `/skill:<name>` to force-expand the full `SKILL.md` instructions
into the run. `--offline` disables startup network calls.

An orchestrator skill that depends on sibling skills can add an optional
`evals/<skill>/skills.json` JSON array of skill names (for example
`evals/forge/skills.json` lists `["plan", "build", "review"]`). The runner
resolves those under `skills/` and passes each as an additional `--skill` path,
so only the skill under test and its declared dependencies are loaded.

Results are printed as pass/fail checks and written to
`evals/<skill>/results/latest.json` (gitignored). Failed cases keep their temp
directory and print its path; `--keep` does the same for passing cases.
`pi --print` cannot answer follow-up questions, so each case is a single-turn prompt.

## Adding evals for a new skill

Say you add `skills/review/SKILL.md` and want evals for it:

1. Create `evals/review/cases/NN-name/case.json`:

   ```json
   {
     "id": "01-foo",
     "title": "Short scenario description",
     "prompt": "The exact user prompt sent to the agent.",
     "assertions": [
       { "type": "unchanged_outside", "allowedPrefixes": ["review.md"] },
       { "type": "final_contains", "patterns": ["severity|finding"] }
     ],
     "rubric": [
       "Criterion the LLM judge should verify when --judge is passed."
     ]
   }
   ```

2. Add `evals/review/cases/01-foo/fixture/` with files to overlay onto the fixture
   repo (e.g. a seeded bug, a diff, a `SPEC.md`). If every case shares a repo, put
   it in `evals/review/fixtures/base/` and keep `fixture/` as per-case overrides.
   If the skill depends on other repo skills, add `evals/<skill>/skills.json` with
   their names.
   Optional per-case fields in `case.json`:
   - `"remove": ["test"]` — delete paths copied from the base/overlay fixture.
   - `"git": true` — run `git init` + commit the fixture in the temp dir before
     the run; if a `dirty/` directory sits beside `fixture/`, copy it on top after
     the commit as pre-existing uncommitted changes.

3. Optionally add `evals/review/cases/01-foo/checks.mjs` for skill-specific
   structural checks:

   ```js
   import { readText } from '../../../lib/fsutil.mjs';

   export async function check(ctx) {
     return [
       {
         name: 'reports at least one finding',
         ok: /severity/i.test(ctx.finalText),
         detail: 'checked final response',
       },
     ];
   }
   ```

   Relative import depth from `evals/<skill>/cases/<id>/checks.mjs` is
   `../../../lib/` (shared lib) and `../../<file>` (skill-level helpers such as
   `evals/plan/analysis.mjs`).

4. Run it:

   ```sh
   node evals/run.mjs review
   node evals/run.mjs --list
   ```

5. Add `evals/review/README.md` describing scenarios and link it from the root
   `README.md` Evals section.

No runner code changes are needed for a new skill: the runner resolves
`skills/<skill>`, `evals/<skill>/cases/`, optional `evals/<skill>/fixtures/base/`,
optional `evals/<skill>/skills.json` dependencies, and writes
`evals/<skill>/results/latest.json`.

## Case checks

### Declarative assertions (`case.json`)

All regex patterns use `i` flags unless `flags` is set.

- `no_files` `{glob}` — no file matches
- `files_exist` `{glob, min, max}` — match count in range
- `file_contains` `{glob, patterns, mode}` — `mode: "any"` (each pattern found in at
  least one match) or `"each"` (every matching file contains every pattern)
- `file_not_contains` `{glob, patterns}` — forbidden patterns absent from all matches
- `file_changed` `{glob}` — at least one matching file differs from the fixture baseline
- `unchanged_outside` `{allowedPrefixes}` — no baseline file added/removed/modified
  outside the allowed prefixes (catches implementation edits and deletions, including
  bash-made ones)
- `unchanged_paths` `{globs}` — specific files are byte-identical to baseline
- `no_writes_outside` `{allowedPrefixes}` — transcript `write`/`edit` tool calls target
  only allowed paths
- `final_contains` / `final_not_contains` `{patterns}` — match the agent's final response

### Custom checks (`checks.mjs`)

Exports `export function check(ctx)` returning `[{ name, ok, detail }]` (may be async).
`ctx` provides:

- `dir` — temp fixture directory
- `baseline`, `current` — `Map<relativePath, sha256>`
- `currentFiles` — array of relative file paths
- `taskFiles` — `Map` of `tasks/**/*.md` contents (convenience for plan-style skills)
- `finalText` — last non-empty assistant response
- `transcript.toolCalls` — `{ id, name, args, isError }`
- `walkFiles()` — list files in `dir`

### Rubric judge

Rubric criteria live under `rubric` in each `case.json` and are **not** evaluated by
default; pass `--judge` to run them. The judge is a separate `pi --print --no-tools
--no-skills` call that receives the case prompt, final response, and task file
contents, and must return JSON pass/fail per criterion. Judge parse/transport errors
count as failed checks. Deterministic checks always run and are the primary pass/fail
signal.
