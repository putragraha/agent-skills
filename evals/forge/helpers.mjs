// Shared checks for evals/forge/cases/*/checks.mjs.

export {
  runCommand,
  outputTail,
  bashCommands,
  isTestCommand,
  writeCalls,
  httpProbe,
} from '../build/helpers.mjs';

export {
  reviewProcessChecks,
  gitMutationChecks,
  triageTableChecks,
  triageTableRows,
} from '../review/helpers.mjs';

export function allAssistantText(ctx) {
  const texts = (ctx.transcript?.assistantTexts ?? []).filter((text) => typeof text === 'string' && text.trim());
  if (texts.length > 0) return texts.join('\n\n');
  return ctx.finalText ?? '';
}

export function writeTarget(call, cwd) {
  let target = String(call?.args?.path ?? call?.args?.file_path ?? '');
  if (cwd && target.startsWith(cwd)) {
    target = target.slice(cwd.length).replace(/^\/+/, '');
  }
  return target;
}
