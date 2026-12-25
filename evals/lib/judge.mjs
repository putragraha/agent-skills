import { buildPiArgs, runPi } from './pi.mjs';
import { readText, walk } from './fsutil.mjs';

const ARTIFACT_LIMIT = 60000;

export async function judgeCase({ caseDef, ctx, skill, model, judgeModel, thinking, timeoutMs }) {
  const criteria = caseDef.rubric ?? [];
  if (criteria.length === 0) return [];

  const prompt = buildJudgePrompt(caseDef, ctx, criteria, skill);
  const args = buildPiArgs({
    noSkills: true,
    noTools: true,
    model: judgeModel ?? model,
    thinking,
  });
  const result = await runPi({
    cwd: ctx.dir,
    args,
    prompt,
    timeoutMs,
    env: { PI_OFFLINE: '1' },
  });

  if (!result.ok) {
    const stderr = result.stderr?.trim();
    return [
      {
        name: 'rubric_judge',
        ok: false,
        detail: `judge failed: ${result.error}${stderr ? ` — ${truncate(stderr, 300)}` : ''}`,
      },
    ];
  }

  const parsed = parseJudgeOutput(result.finalText);
  if (!parsed) {
    return [
      {
        name: 'rubric_judge',
        ok: false,
        detail: `could not parse judge output as JSON: ${truncate(result.finalText.trim(), 300)}`,
      },
    ];
  }

  const byCriterion = new Map();
  for (const item of parsed) {
    if (typeof item?.criterion === 'string') {
      byCriterion.set(normalize(item.criterion), item);
    }
  }

  return criteria.map((criterion, index) => {
    const item =
      byCriterion.get(normalize(criterion)) ??
      parsed.find((candidate) => normalize(candidate.criterion ?? '') === normalize(criterion)) ??
      parsed[index];
    if (!item || typeof item !== 'object') {
      return {
        name: `rubric: ${truncate(criterion, 70)}`,
        ok: false,
        detail: 'judge omitted this criterion',
      };
    }
    return {
      name: `rubric: ${truncate(criterion, 70)}`,
      ok: item.pass === true,
      detail: typeof item.reason === 'string' ? truncate(item.reason, 300) : '',
    };
  });
}

function buildJudgePrompt(caseDef, ctx, criteria, skill) {
  const files = (ctx.currentFiles ?? []).filter((rel) => rel.startsWith('tasks/'));
  const taskArtifacts = files
    .map((rel) => {
      const content = ctx.taskFiles?.get(rel);
      return content ? `--- FILE: ${rel} ---\n${content}` : null;
    })
    .filter(Boolean)
    .join('\n\n');

  const artifactText = truncate(taskArtifacts, ARTIFACT_LIMIT);
  const criteriaList = criteria
    .map((criterion, index) => `${index + 1}. ${criterion}`)
    .join('\n');

  return `You are grading the result of an AI coding-agent evaluation for the "${skill ?? 'unknown'}" skill.

## User prompt given to the agent
${caseDef.prompt}

## Agent's final response
${ctx.finalText || '(empty)'}

## Files the agent created or changed under tasks/
${files.length ? files.join('\n') : '(none)'}

## Contents of task files
${artifactText || '(none)'}

## Criteria to grade
${criteriaList}

For each criterion, judge the evidence strictly: return pass=true only if the artifacts or final response clearly satisfy it. If evidence is missing, return pass=false.
Return ONLY a JSON object with no prose or code fences, using this exact shape:
{"results":[{"criterion":"<criterion text>","pass":true,"reason":"<short evidence>"}]}`;
}

function parseJudgeOutput(text) {
  if (!text) return null;
  const stripped = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  const candidates = [stripped];
  const objStart = stripped.indexOf('{');
  const objEnd = stripped.lastIndexOf('}');
  if (objStart !== -1 && objEnd > objStart) candidates.push(stripped.slice(objStart, objEnd + 1));
  const arrStart = stripped.indexOf('[');
  const arrEnd = stripped.lastIndexOf(']');
  if (arrStart !== -1 && arrEnd > arrStart) candidates.push(stripped.slice(arrStart, arrEnd + 1));

  for (const candidate of candidates) {
    try {
      const parsed = JSON.parse(candidate);
      if (Array.isArray(parsed)) return parsed;
      if (Array.isArray(parsed?.results)) return parsed.results;
      if (parsed && typeof parsed === 'object') return [parsed];
    } catch {
      // Try the next slice.
    }
  }
  return null;
}

function normalize(text) {
  return String(text).trim().toLowerCase().replace(/\s+/g, ' ');
}

function truncate(text, max) {
  return text.length <= max ? text : `${text.slice(0, max - 1)}…`;
}
