# Agent Skills

**Spec-driven engineering skills for AI coding agents.**

Skills encode the workflows, quality gates, and best practices that senior engineers use when building software. These ones are packaged so AI agents follow them consistently across every phase of development — from a written spec to a reviewed, test-verified change.

```
┌────────┐    ┌────────┐    ┌────────┐    ┌────────┐    ┌────────┐
│  spec  │ ──▶│  plan  │ ──▶│ build  │ ──▶│ review │ ──▶│ build  │
│  PRD   │    │ tasks  │    │ slices │    │ 5-axis │    │ fixes  │
└────────┘    └────────┘    └────────┘    └────────┘    └────────┘

              └───────────────────── forge ──────────────────────┘
              plan → build → review → build, one pass
```

---

## Quick Start

**Fastest path — any agent, one command.** The open [skills CLI](https://github.com/vercel-labs/skills) installs into 70+ agents (Claude Code, Cursor, Codex, Copilot, Cline, and more):

```bash
npx skills add putragraha/agent-skills            # install all 5 skills
npx skills add putragraha/agent-skills --list     # browse before installing
```

Grab individual skills:

```bash
npx skills add putragraha/agent-skills --skill spec    # agreement before code
npx skills add putragraha/agent-skills --skill build   # one failing test at a time
npx skills add putragraha/agent-skills --skill forge   # full pipeline in one pass
```

Install for all your projects instead of the current repo:

```bash
npx skills add putragraha/agent-skills -g
```

Remove skills again:

```bash
npx skills remove putragraha/agent-skills             # all skills from this repo
npx skills remove spec                                # one named skill
npx skills remove -g forge                            # a global install
```

Skills install into your agent's native discovery location, so they activate
automatically based on what you're doing — describing a feature from an idea
triggers `spec`, a spec with no task list triggers `plan`, a task from a plan
triggers `build`, and reviewing a diff triggers `review`.

<details>
<summary><b>Other Agents</b></summary>

Skills are plain Markdown with `name` and `description` frontmatter — they work
with any agent that accepts system prompts or instruction files. If the skills
CLI doesn't know your host, copy `skills/<name>/SKILL.md` (plus its
`references/` directory) into your host's skill or rules location, or add the
skill contents to your instruction file.

</details>

---

## All 5 Skills

The pack has five skills. Each is a structured workflow with steps, verification
gates, and anti-rationalization tables. You can reference any skill directly.

### Define - Clarify what to build

| Skill | What It Does | Use When |
|-------|-------------|----------|
| [spec](skills/spec/SKILL.md) | Writes a structured, implementation-ready specification at `tasks/{task-title}/spec.md` — problem, scope, numbered requirements, constraints, acceptance criteria, decisions, open questions | Starting a feature or project from an idea, or requirements are vague or contradictory |
| [forge](skills/forge/SKILL.md) | The software factory pipeline skill: runs `plan` → `build` → `review` → `build` in strict order, one pass, stopping on any gate failure | You want a change planned, implemented, reviewed, and fixed end-to-end with tests verified |

### Plan - Break it down

| Skill | What It Does | Use When |
|-------|-------------|----------|
| [plan](skills/plan/SKILL.md) | Decomposes the spec into small, verifiable tasks with acceptance criteria, verification steps, and dependency ordering, saved as `tasks/{task-title}/plan.md` and `todo.md` | You have a spec and need implementable units |

### Build - Write the code

| Skill | What It Does | Use When |
|-------|-------------|----------|
| [build](skills/build/SKILL.md) | Implements code in thin vertical slices verified by end-to-end tests. Writes a failing test first, clarifies the test command with the human when discovery fails, applies the standing Definition of Done, never commits automatically | Picking up a task from a plan, implementing a feature or bug fix, or changing behavior |

### Review - Quality gates before merge

| Skill | What It Does | Use When |
|-------|-------------|----------|
| [review](skills/review/SKILL.md) | Multi-perspective review by spawning independent subagents for correctness, readability, architecture, security, and performance. Read-only by default; produces severity-labeled findings and decides whether each result should update lint, update `AGENTS.md`, or do nothing | Before merging any change, or reviewing a diff, PR, or your own work |

---

## How Skills Work

Every skill follows a consistent anatomy:

```
┌─────────────────────────────────────────────────┐
│  SKILL.md                                       │
│                                                 │
│  ┌─ Frontmatter ─────────────────────────────┐  │
│  │ name: lowercase-hyphen-name               │  │
│  │ description: Guides agents through [task].│  │
│  │              Use when…                    │  │
│  └───────────────────────────────────────────┘  │
│  Overview         → What this skill does        │
│  When to Use      → Triggering conditions       │
│  Process          → Step-by-step workflow       │
│  Rationalizations → Excuses + rebuttals         │
│  Red Flags        → Signs something's wrong     │
│  Verification     → Evidence requirements       │
└─────────────────────────────────────────────────┘
```

**Key design choices:**

- **Process, not prose.** Skills are workflows agents follow, not reference docs they read. Each has steps, checkpoints, and exit criteria.
- **Anti-rationalization.** Every skill includes a table of common excuses agents use to skip steps (e.g., "I'll add tests later") with documented counter-arguments.
- **Verification is non-negotiable.** Every skill ends with evidence requirements — tests passing, build output, runtime data. "Seems right" is never sufficient.
- **Clarify before you guess.** `spec`, `plan`, and `build` require asking the human about every genuine ambiguity, contradiction, or missing constraint instead of inventing an answer.
- **Never commit automatically.** `build` and `forge` leave all changes uncommitted for human review.
- **Progressive disclosure.** The `SKILL.md` is the entry point. Supporting references load only when needed, keeping token usage minimal.

---

## Project Structure

| Layer | Repository paths | Purpose |
|---|---|---|
| Skills | `skills/` (5 skills) | Portable `SKILL.md` workflows used by every host |
| Prompt wrappers | `prompts/` | Optional slash-command wrapper that invokes the `forge` skill |
| Reference material | `skills/*/references/shared/` | Checklists and standing bars pulled in by skills (Definition of Done, testing patterns, security, performance, agent-first CLIs) |
| Evals | `evals/` (34 cases) | Runnable AI evals: shared runner, per-skill fixtures, cases, and checks |
| Legal | `LICENSE`, `THIRD_PARTY_NOTICES.md` | MIT license and upstream attribution |

---

## Evals

Every skill has a runnable eval suite. One shared runner and assertion engine
serves all skills; each skill keeps its own fixtures, cases, rubrics, and optional
checks under `evals/<skill>/`.

```bash
node evals/run.mjs --list              # list skills with evals
node evals/run.mjs plan --list         # list cases for one skill
node evals/run.mjs plan                # run all cases
node evals/run.mjs forge --judge       # also run the LLM rubric judge
```

| Skill | Cases | Entry point |
|-------|-------|-------------|
| [spec](evals/spec/README.md) | 7 | `node evals/run.mjs spec --list` |
| [forge](evals/forge/README.md) | 3 | `node evals/run.mjs forge --list` |
| [plan](evals/plan/README.md) | 8 | `node evals/run.mjs plan --list` |
| [build](evals/build/README.md) | 9 | `node evals/run.mjs build --list` |
| [review](evals/review/README.md) | 7 | `node evals/run.mjs review --list` |

Requires `node` 20+ and a configured agent runtime; no npm dependencies. See
[evals/README.md](evals/README.md) for runtime requirements, runner flags, and
how to add evals for a new skill.

---

## Why Agent Skills?

AI coding agents default to the shortest path — which often means skipping specs,
tests, security reviews, and the practices that make software reliable. Agent
Skills gives agents structured workflows that enforce the same discipline senior
engineers bring to production code.

Each skill encodes hard-won engineering judgment: *when* to write a spec, *what*
to test, *how* to review, and *when* to stop and ask. These aren't generic
prompts — they're the kind of opinionated, process-driven workflows that separate
production-quality work from prototype-quality work.

The pack adapts material from
[addyosmani/agent-skills](https://github.com/addyosmani/agent-skills) — the
planning, incremental implementation, test-driven development, and code review
skills — into a compact five-skill pipeline where every step is verified and
every ambiguity is surfaced to the human. See
[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for attribution.

---

## Contributing

Skills should be **specific** (actionable steps, not vague advice), **verifiable**
(clear exit criteria with evidence requirements), **battle-tested** (based on real
workflows), and **minimal** (only what's needed to guide the agent).

Every new or changed skill should come with evals under `evals/<skill>/` that
prove the behavior on a real fixture repository. See
[evals/README.md](evals/README.md) for the case format.

---

## License

MIT - use these skills in your projects, teams, and tools.
Upstream attribution is in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
