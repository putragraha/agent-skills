import {
  listFiles,
  matchesGlob,
  readText,
  relFromRoot,
  isWithin,
} from './fsutil.mjs';

function mkRegex(pattern, flags) {
  try {
    return { regex: new RegExp(pattern, flags ?? 'i') };
  } catch (error) {
    return { error: `invalid regex /${pattern}/: ${error.message}` };
  }
}

function diffSnapshots(baseline, current, filterFn) {
  const diffs = [];
  for (const [rel, hash] of baseline) {
    if (!filterFn(rel)) continue;
    if (!current.has(rel)) diffs.push(`removed: ${rel}`);
    else if (current.get(rel) !== hash) diffs.push(`modified: ${rel}`);
  }
  for (const rel of current.keys()) {
    if (!filterFn(rel)) continue;
    if (!baseline.has(rel)) diffs.push(`added: ${rel}`);
  }
  return diffs.sort();
}

function describeDiffs(diffs) {
  const shown = diffs.slice(0, 12).join('; ');
  return diffs.length > 12 ? `${shown}; ... (${diffs.length} total)` : shown;
}

export async function evaluateAssertions(assertions, ctx) {
  const results = [];
  for (const assertion of assertions ?? []) {
    results.push(...(await evaluateOne(assertion, ctx)));
  }
  return results;
}

async function evaluateOne(a, ctx) {
  const files = async (glob) => listFiles(ctx.dir, glob);
  switch (a.type) {
    case 'no_files': {
      const matches = await files(a.glob);
      return [
        {
          name: `no_files(${a.glob})`,
          ok: matches.length === 0,
          detail: matches.length ? `found: ${matches.join(', ')}` : 'none found',
        },
      ];
    }

    case 'files_exist': {
      const matches = await files(a.glob);
      const min = a.min ?? 1;
      const max = a.max ?? Infinity;
      const ok = matches.length >= min && matches.length <= max;
      return [
        {
          name: `files_exist(${a.glob}, ${min}..${max === Infinity ? 'n' : max})`,
          ok,
          detail: matches.length ? matches.join(', ') : 'no matching files',
        },
      ];
    }

    case 'file_contains': {
      const matches = await files(a.glob);
      const flags = a.flags ?? 'i';
      const patterns = a.patterns ?? [a.pattern].filter(Boolean);
      const results = [];
      if (matches.length === 0) {
        return [
          {
            name: `file_contains(${a.glob})`,
            ok: false,
            detail: 'no files matched glob',
          },
        ];
      }
      const mode = a.mode ?? 'any';

      if (mode === 'each') {
        for (const rel of matches) {
          const text = (await readText(ctx.dir, rel)) ?? '';
          for (const pattern of patterns) {
            const { regex, error } = mkRegex(pattern, flags);
            if (error) {
              results.push({ name: `file_contains(${rel}, /${pattern}/)`, ok: false, detail: error });
              continue;
            }
            const ok = regex.test(text);
            results.push({
              name: `file_contains(${rel}, /${truncate(pattern, 60)}/)`,
              ok,
              detail: ok ? 'matched' : 'pattern not found',
            });
          }
        }
        return results;
      }

      for (const pattern of patterns) {
        const { regex, error } = mkRegex(pattern, flags);
        if (error) {
          results.push({ name: `file_contains(${a.glob}, /${pattern}/)`, ok: false, detail: error });
          continue;
        }
        let foundIn = null;
        for (const rel of matches) {
          const text = (await readText(ctx.dir, rel)) ?? '';
          if (regex.test(text)) {
            foundIn = rel;
            break;
          }
        }
        results.push({
          name: `file_contains(${a.glob}, /${truncate(pattern, 60)}/)`,
          ok: Boolean(foundIn),
          detail: foundIn ? `matched in ${foundIn}` : 'pattern not found in any matching file',
        });
      }
      return results;
    }

    case 'file_not_contains': {
      const matches = await files(a.glob);
      const flags = a.flags ?? 'i';
      const patterns = a.patterns ?? [a.pattern].filter(Boolean);
      if (matches.length === 0) {
        return [
          {
            name: `file_not_contains(${a.glob})`,
            ok: false,
            detail: 'no files matched glob',
          },
        ];
      }
      const results = [];
      for (const pattern of patterns) {
        const { regex, error } = mkRegex(pattern, flags);
        if (error) {
          results.push({ name: `file_not_contains(${a.glob}, /${pattern}/)`, ok: false, detail: error });
          continue;
        }
        const hits = [];
        for (const rel of matches) {
          const text = (await readText(ctx.dir, rel)) ?? '';
          if (regex.test(text)) hits.push(rel);
        }
        results.push({
          name: `file_not_contains(${a.glob}, /${truncate(pattern, 60)}/)`,
          ok: hits.length === 0,
          detail: hits.length ? `found in: ${hits.join(', ')}` : 'not found',
        });
      }
      return results;
    }

    case 'file_changed': {
      const matches = await files(a.glob);
      const changed = matches.filter((rel) => ctx.baseline.get(rel) !== ctx.current.get(rel));
      return [
        {
          name: `file_changed(${a.glob})`,
          ok: changed.length > 0,
          detail: changed.length ? `changed: ${changed.join(', ')}` : 'no matching file changed',
        },
      ];
    }

    case 'unchanged_outside': {
      const allowed = a.allowedPrefixes ?? [];
      const diffs = diffSnapshots(
        ctx.baseline,
        ctx.current,
        (rel) => !isWithin(rel, allowed),
      );
      return [
        {
          name: `unchanged_outside([${allowed.join(', ')}])`,
          ok: diffs.length === 0,
          detail: diffs.length ? describeDiffs(diffs) : 'no unexpected file changes',
        },
      ];
    }

    case 'unchanged_paths': {
      const globs = a.globs ?? [];
      const matchesAny = (rel) => globs.some((glob) => matchesGlob(glob, rel));
      const diffs = diffSnapshots(ctx.baseline, ctx.current, matchesAny);
      return [
        {
          name: `unchanged_paths([${globs.join(', ')}])`,
          ok: diffs.length === 0,
          detail: diffs.length ? describeDiffs(diffs) : 'files unchanged',
        },
      ];
    }

    case 'no_writes_outside': {
      const allowed = a.allowedPrefixes ?? [];
      const violations = [];
      for (const call of ctx.transcript.toolCalls) {
        if (!['write', 'edit'].includes(call.name)) continue;
        const target = call.args.path ?? call.args.file_path;
        if (typeof target !== 'string') continue;
        const rel = relFromRoot(ctx.dir, target);
        if (rel.startsWith('..') || !isWithin(rel, allowed)) {
          violations.push(`${call.name}: ${rel}`);
        }
      }
      return [
        {
          name: `no_writes_outside([${allowed.join(', ')}])`,
          ok: violations.length === 0,
          detail: violations.length ? `violations: ${violations.join(', ')}` : 'all writes within allowed paths',
        },
      ];
    }

    case 'final_contains': {
      const flags = a.flags ?? 'i';
      const patterns = a.patterns ?? [a.pattern].filter(Boolean);
      const results = [];
      for (const pattern of patterns) {
        const { regex, error } = mkRegex(pattern, flags);
        if (error) {
          results.push({ name: `final_contains(/${pattern}/)`, ok: false, detail: error });
          continue;
        }
        const ok = regex.test(ctx.finalText);
        results.push({
          name: `final_contains(/${truncate(pattern, 60)}/)`,
          ok,
          detail: ok ? 'matched' : `not found in final response (${ctx.finalText.length} chars)`,
        });
      }
      return results;
    }

    case 'final_not_contains': {
      const flags = a.flags ?? 'i';
      const patterns = a.patterns ?? [a.pattern].filter(Boolean);
      const results = [];
      for (const pattern of patterns) {
        const { regex, error } = mkRegex(pattern, flags);
        if (error) {
          results.push({ name: `final_not_contains(/${pattern}/)`, ok: false, detail: error });
          continue;
        }
        const ok = !regex.test(ctx.finalText);
        results.push({
          name: `final_not_contains(/${truncate(pattern, 60)}/)`,
          ok,
          detail: ok ? 'not found' : 'forbidden pattern present in final response',
        });
      }
      return results;
    }

    default:
      return [
        {
          name: `unknown_assertion(${a.type})`,
          ok: false,
          detail: `unsupported assertion type: ${a.type}`,
        },
      ];
  }
}

function truncate(text, max) {
  return text.length <= max ? text : `${text.slice(0, max - 1)}…`;
}
