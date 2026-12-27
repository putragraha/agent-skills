#!/usr/bin/env node
import { promises as fs } from 'node:fs';
import { execFile } from 'node:child_process';
import os from 'node:os';
import { promisify } from 'node:util';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { copyDir, snapshot, walk, readText, removeDir } from './lib/fsutil.mjs';
import { buildPiArgs, runPi } from './lib/pi.mjs';
import { evaluateAssertions } from './lib/assertions.mjs';
import { judgeCase } from './lib/judge.mjs';

const EVALS_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(EVALS_DIR, '..');
const SKILLS_DIR = path.join(REPO_ROOT, 'skills');
const execFileAsync = promisify(execFile);

const options = {
  skill: process.env.EVAL_SKILL || process.env.PLAN_EVAL_SKILL || undefined,
  cases: [],
  model: process.env.EVAL_MODEL || process.env.PLAN_EVAL_MODEL || undefined,
  thinking: process.env.EVAL_THINKING || process.env.PLAN_EVAL_THINKING || undefined,
  judgeModel: process.env.EVAL_JUDGE_MODEL || process.env.PLAN_EVAL_JUDGE_MODEL || undefined,
  judge: false,
  keep: false,
  list: false,
  timeoutMs: 600000,
};

const positionals = parseArgs(process.argv.slice(2));
if (!options.skill) {
  options.skill = positionals.shift();
}
options.cases.push(...positionals);

if (options.list) {
  if (!options.skill) {
    await listSkills();
    process.exit(0);
  }
  const { cases } = await resolveSkill(options.skill);
  for (const caseDef of cases) {
    console.log(`${caseDef.id} — ${caseDef.title}`);
  }
  process.exit(0);
}

if (!options.skill) {
  console.error('Missing skill name. Usage: node evals/run.mjs <skill> [options] [case filters...]');
  await listSkills();
  process.exit(2);
}

const { skillDir, skillDirs, casesDir, baseFixture, resultsDir, cases: allCases } = await resolveSkill(options.skill);
const selected = filterCases(allCases, options.cases);
if (selected.length === 0) {
  console.error(`No cases matched for skill "${options.skill}". Use --list to see available cases.`);
  process.exit(2);
}

console.log(`=== ${options.skill} skill evals (${selected.length} case${selected.length === 1 ? '' : 's'}) ===`);
console.log(`skill: ${path.relative(REPO_ROOT, skillDir)}`);
console.log(`cases: ${path.relative(REPO_ROOT, casesDir)}`);
console.log(`model: ${options.model ?? '(pi default)'}${options.thinking ? ` thinking=${options.thinking}` : ''}`);
if (options.judge) {
  console.log(`judge: ${options.judgeModel ?? options.model ?? '(pi default)'}`);
}

const results = [];
for (const caseDef of selected) {
  results.push(
    await runCase(caseDef, options, { skillDir, skillDirs, baseFixture, casesDir }),
  );
}

const failedCases = results.filter((result) => result.failed > 0);
console.log('\n=== Summary ===');
console.log(
  `cases passed: ${results.length - failedCases.length}/${results.length} — ` +
    `checks passed: ${results.reduce((sum, r) => sum + r.passed, 0)}/${results.reduce((sum, r) => sum + r.passed + r.failed, 0)}`,
);

for (const result of results) {
  const failedChecks = result.checks.filter((check) => !check.ok);
  if (failedChecks.length === 0) {
    console.log(`  ✓ ${result.id}`);
  } else {
    console.log(`  ✗ ${result.id} — ${failedChecks.length} failed`);
    for (const check of failedChecks) {
      console.log(`      - ${check.name}: ${truncate(check.detail, 160)}`);
    }
    if (result.tempDir) console.log(`      kept dir: ${result.tempDir}`);
  }
}

await fs.mkdir(resultsDir, { recursive: true });
const resultsPath = path.join(resultsDir, 'latest.json');
await fs.writeFile(
  resultsPath,
  JSON.stringify(
    {
      timestamp: new Date().toISOString(),
      skill: options.skill,
      model: options.model ?? null,
      thinking: options.thinking ?? null,
      judge: options.judge,
      judgeModel: options.judgeModel ?? null,
      results,
    },
    null,
    2,
  ),
);
console.log(`Results: ${path.relative(REPO_ROOT, resultsPath)}`);

process.exitCode = failedCases.length > 0 ? 1 : 0;

async function listSkills() {
  const names = await discoverSkills();
  if (names.length === 0) {
    console.log('No skills with evals found under evals/<skill>/cases/.');
    return;
  }
  for (const name of names) {
    const { cases } = await resolveSkill(name);
    console.log(`${name} — ${cases.length} case${cases.length === 1 ? '' : 's'}`);
  }
}

async function discoverSkills() {
  const entries = await fs.readdir(EVALS_DIR, { withFileTypes: true }).catch(() => []);
  const names = [];
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    if (entry.name === 'lib' || entry.name === 'results') continue;
    const hasCases = await fs
      .stat(path.join(EVALS_DIR, entry.name, 'cases'))
      .then((stat) => stat.isDirectory())
      .catch(() => false);
    if (hasCases) names.push(entry.name);
  }
  return names.sort();
}

async function resolveSkill(skill) {
  if (!/^[a-z0-9][a-z0-9-]*$/.test(skill)) {
    console.error(`Invalid skill name: ${skill}`);
    process.exit(2);
  }
  const skillDir = path.join(SKILLS_DIR, skill);
  const skillStat = await fs.stat(skillDir).catch(() => null);
  if (!skillStat?.isDirectory()) {
    console.error(`Skill directory not found: ${path.relative(REPO_ROOT, skillDir)}`);
    process.exit(2);
  }

  const casesDir = path.join(EVALS_DIR, skill, 'cases');
  const casesStat = await fs.stat(casesDir).catch(() => null);
  if (!casesStat?.isDirectory()) {
    console.error(`Eval cases directory not found: ${path.relative(REPO_ROOT, casesDir)}`);
    process.exit(2);
  }

  const baseFixture = path.join(EVALS_DIR, skill, 'fixtures', 'base');
  const resultsDir = path.join(EVALS_DIR, skill, 'results');

  const dependencyPath = path.join(EVALS_DIR, skill, 'skills.json');
  const dependencyRaw = await fs.readFile(dependencyPath, 'utf8').catch(() => null);
  let extraSkills = [];
  if (dependencyRaw) {
    let parsed;
    try {
      parsed = JSON.parse(dependencyRaw);
    } catch (error) {
      console.error(`Invalid JSON in ${path.relative(REPO_ROOT, dependencyPath)}: ${error.message}`);
      process.exit(2);
    }
    if (
      !Array.isArray(parsed) ||
      parsed.some((name) => typeof name !== 'string' || !/^[a-z0-9][a-z0-9-]*$/.test(name))
    ) {
      console.error(`${path.relative(REPO_ROOT, dependencyPath)} must be a JSON array of skill names`);
      process.exit(2);
    }
    extraSkills = parsed;
  }
  const skillDirs = [skillDir];
  for (const name of extraSkills) {
    if (name === skill) continue;
    const depDir = path.join(SKILLS_DIR, name);
    const depStat = await fs.stat(depDir).catch(() => null);
    if (!depStat?.isDirectory()) {
      console.error(`Dependent skill not found: ${path.relative(REPO_ROOT, depDir)}`);
      process.exit(2);
    }
    skillDirs.push(depDir);
  }

  const caseEntries = await fs.readdir(casesDir, { withFileTypes: true });
  const dirs = caseEntries
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();

  const cases = [];
  for (const dir of dirs) {
    const metaPath = path.join(casesDir, dir, 'case.json');
    const raw = await fs.readFile(metaPath, 'utf8').catch(() => null);
    if (!raw) continue;
    const meta = JSON.parse(raw);
    cases.push({
      ...meta,
      id: meta.id ?? dir,
      dirName: dir,
      caseDir: path.join(casesDir, dir),
      fixtureDir: path.join(casesDir, dir, 'fixture'),
    });
  }

  return { skillDir, skillDirs, casesDir, baseFixture, resultsDir, cases };
}

function filterCases(cases, filters) {
  if (!filters.length) return cases;
  return cases.filter((caseDef) =>
    filters.some((filter) => caseDef.id === filter || caseDef.id.startsWith(filter) || caseDef.id.includes(filter)),
  );
}

async function runCase(caseDef, opts, { skillDir, skillDirs, baseFixture }) {
  console.log(`\n▶ ${caseDef.id} — ${caseDef.title}`);
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), `${opts.skill}-eval-${caseDef.id}-`));

  const hasBase = await fs
    .stat(baseFixture)
    .then((stat) => stat.isDirectory())
    .catch(() => false);
  if (hasBase) await copyDir(baseFixture, tempDir);

  const hasFixture = await fs
    .stat(caseDef.fixtureDir)
    .then((stat) => stat.isDirectory())
    .catch(() => false);
  if (hasFixture) await copyDir(caseDef.fixtureDir, tempDir);

  for (const rel of caseDef.remove ?? []) {
    await fs.rm(path.join(tempDir, rel), { recursive: true, force: true });
  }

  let setupCheck = null;
  if (caseDef.git) {
    try {
      await setupGit(tempDir, caseDef);
    } catch (error) {
      setupCheck = {
        name: 'git_setup',
        ok: false,
        detail: (error.stderr || error.message || String(error)).trim().slice(0, 300),
      };
    }
  }

  const baseline = await snapshot(tempDir);
  const args = buildPiArgs({
    skillPaths: skillDirs,
    model: opts.model,
    thinking: opts.thinking,
  });
  const timeoutMs = caseDef.timeoutMs ?? opts.timeoutMs;

  // `--skill` only advertises the skill; `/skill:<name>` force-expands its full
  // SKILL.md content into the prompt so every case actually tests the skill.
  const skillName = await readSkillName(skillDir);
  const run = await runPi({
    cwd: tempDir,
    args,
    prompt: `/skill:${skillName} ${caseDef.prompt}`,
    timeoutMs,
    env: { PI_OFFLINE: '1' },
  });

  console.log(
    `  pi: ${run.ok ? 'ok' : 'FAILED'} (${(run.durationMs / 1000).toFixed(1)}s, ${run.toolCalls?.length ?? 0} tool calls)`,
  );

  const checks = [];
  checks.push({
    name: 'pi_run',
    ok: run.ok,
    detail: run.ok ? 'ok' : `${run.error}${run.stderr ? ` — ${truncate(run.stderr.trim(), 300)}` : ''}`,
  });
  if (setupCheck) checks.push(setupCheck);

  const current = await snapshot(tempDir);
  const currentFiles = [...current.keys()];
  const taskFiles = new Map();
  for (const rel of currentFiles) {
    if (rel.startsWith('tasks/') && rel.endsWith('.md')) {
      const text = await readText(tempDir, rel);
      if (text !== null) taskFiles.set(rel, text);
    }
  }

  const ctx = {
    dir: tempDir,
    fixtureDir: caseDef.fixtureDir,
    baseline,
    current,
    currentFiles,
    taskFiles,
    transcript: {
      toolCalls: run.toolCalls ?? [],
      assistantTexts: run.assistantTexts ?? [],
    },
    finalText: run.finalText ?? '',
    walkFiles: () => walk(tempDir),
  };

  checks.push(...(await evaluateAssertions(caseDef.assertions, ctx)));

  const checksModulePath = path.join(caseDef.caseDir, 'checks.mjs');
  const hasChecks = await fs
    .stat(checksModulePath)
    .then((stat) => stat.isFile())
    .catch(() => false);
  if (hasChecks) {
    try {
      const mod = await import(`${pathToFileURL(checksModulePath).href}?v=${Date.now()}`);
      const custom = await mod.check(ctx);
      if (Array.isArray(custom)) checks.push(...custom);
    } catch (error) {
      checks.push({
        name: 'custom_checks',
        ok: false,
        detail: `checks.mjs threw: ${error.stack ?? error.message}`,
      });
    }
  }

  if (opts.judge && Array.isArray(caseDef.rubric) && caseDef.rubric.length > 0) {
    checks.push(
      ...(await judgeCase({
        caseDef,
        ctx,
        skill: opts.skill,
        model: opts.model,
        judgeModel: opts.judgeModel,
        thinking: opts.thinking,
        timeoutMs,
      })),
    );
  }

  for (const check of checks) {
    console.log(`  ${check.ok ? '✓' : '✗'} ${check.name}${check.ok ? '' : ` — ${truncate(check.detail, 200)}`}`);
  }

  const passed = checks.filter((check) => check.ok).length;
  const failed = checks.length - passed;
  const keep = opts.keep || failed > 0;
  if (keep) {
    console.log(`  temp dir kept: ${tempDir}`);
  } else {
    await removeDir(tempDir);
  }

  return {
    id: caseDef.id,
    title: caseDef.title,
    prompt: caseDef.prompt,
    passed,
    failed,
    durationMs: run.durationMs,
    tempDir: keep ? tempDir : null,
    checks,
    finalText: truncate(run.finalText ?? '', 4000),
    toolCalls: (run.toolCalls ?? []).map((call) => ({
      name: call.name,
      target: call.args?.path ?? call.args?.file_path ?? call.args?.command ?? null,
      isError: call.isError ?? false,
    })),
  };
}

async function readSkillName(skillDir) {
  const text = await fs.readFile(path.join(skillDir, 'SKILL.md'), 'utf8');
  const match = /^---[\s\S]*?^name:\s*([^\s#]+)\s*$/m.exec(text);
  if (!match) {
    throw new Error(`SKILL.md in ${path.relative(REPO_ROOT, skillDir)} has no name in frontmatter`);
  }
  return match[1];
}

async function setupGit(tempDir, caseDef) {
  const env = {
    ...process.env,
    GIT_CONFIG_GLOBAL: '/dev/null',
    GIT_CONFIG_SYSTEM: '/dev/null',
    GIT_AUTHOR_NAME: 'Eval Fixture',
    GIT_AUTHOR_EMAIL: 'eval@example.test',
    GIT_COMMITTER_NAME: 'Eval Fixture',
    GIT_COMMITTER_EMAIL: 'eval@example.test',
  };
  const run = (args) => execFileAsync('git', args, { cwd: tempDir, env, timeout: 30000 });
  await run(['init', '-q']);
  await run(['add', '-A']);
  await run(['commit', '-q', '--no-gpg-sign', '-m', 'fixture baseline']);

  const dirtyDir = path.join(caseDef.caseDir, 'dirty');
  const hasDirty = await fs
    .stat(dirtyDir)
    .then((stat) => stat.isDirectory())
    .catch(() => false);
  if (hasDirty) await copyDir(dirtyDir, tempDir);
}

function parseArgs(argv) {
  const positionals = [];
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const next = () => {
      const value = argv[++i];
      if (value === undefined) {
        console.error(`Missing value for ${arg}`);
        process.exit(2);
      }
      return value;
    };

    if (arg === '--list') options.list = true;
    else if (arg === '--judge') options.judge = true;
    else if (arg === '--keep') options.keep = true;
    else if (arg === '--skill' || arg === '-s') options.skill = next();
    else if (arg === '--model') options.model = next();
    else if (arg === '--thinking') options.thinking = next();
    else if (arg === '--judge-model') options.judgeModel = next();
    else if (arg === '--timeout') {
      const seconds = Number(next());
      if (!Number.isFinite(seconds) || seconds <= 0) {
        console.error('--timeout expects seconds > 0');
        process.exit(2);
      }
      options.timeoutMs = seconds * 1000;
    } else if (arg === '--case' || arg === '-c') options.cases.push(next());
    else if (arg === '--help' || arg === '-h') {
      printHelp();
      process.exit(0);
    } else if (arg.startsWith('-')) {
      console.error(`Unknown option: ${arg}`);
      printHelp();
      process.exit(2);
    } else {
      positionals.push(arg);
    }
  }
  return positionals;
}

function printHelp() {
  console.log(`Usage: node evals/run.mjs <skill> [options] [case filters...]
       node evals/run.mjs --list            (list skills with evals)
       node evals/run.mjs <skill> --list    (list cases for one skill)

Each skill lives in evals/<skill>/ with a cases/ directory and optional
fixtures/base/ shared fixture. The runner loads skills/<skill> via --skill;
an optional evals/<skill>/skills.json lists sibling skills that must be loaded
too (for orchestrator skills such as forge).

Environment fallbacks: EVAL_SKILL, EVAL_MODEL, EVAL_THINKING, EVAL_JUDGE_MODEL
(PLAN_EVAL_* names are also accepted).

Options:
  --skill <name>, -s   Skill to evaluate (alternative to the positional skill)
  --case <id>          Run one case (repeatable; positional args also filter case ids)
  --model <pattern>    Pi model for the agent under test (default: PI config, or EVAL_MODEL)
  --thinking <level>   Pi thinking level (default: PI config, or EVAL_THINKING)
  --judge              Also run the LLM rubric judge (optional; deterministic checks run always)
  --judge-model <p>    Pi model for the judge (default: same as --model, or EVAL_JUDGE_MODEL)
  --timeout <seconds>  Per-case pi timeout (default: 600)
  --keep               Keep temp fixture directories even on success
  --list               List skills, or cases when a skill is given

Each case copies evals/<skill>/fixtures/base (if present) plus
evals/<skill>/cases/<id>/fixture into a temp dir, runs \`pi --print --mode json\`
with skills/<skill> force-loaded, then evaluates filesystem, transcript, and
response assertions. Failed cases keep their temp dir for inspection. Results are
written to evals/<skill>/results/latest.json.`);
}

function truncate(text, max) {
  if (typeof text !== 'string') return '';
  return text.length <= max ? text : `${text.slice(0, max - 1)}…`;
}
