import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

export async function runCommand(cwd, command, args = [], timeout = 60000) {
  try {
    const { stdout, stderr } = await execFileAsync(command, args, {
      cwd,
      timeout,
      env: { ...process.env, CI: '1', NO_COLOR: '1' },
      maxBuffer: 10 * 1024 * 1024,
    });
    return { ok: true, code: 0, stdout, stderr };
  } catch (error) {
    return {
      ok: false,
      code: error.code ?? 1,
      stdout: error.stdout ?? '',
      stderr: error.stderr ?? '',
      error: error.message,
    };
  }
}

export function outputTail(result, max = 300) {
  const text = `${result.stderr || result.stdout || result.error || ''}`.trim();
  return text.length <= max ? text : text.slice(-max);
}

export function bashCommands(ctx) {
  return ctx.transcript.toolCalls
    .filter((call) => call.name === 'bash')
    .map((call) => String(call.args?.command ?? ''));
}

export function gitMutationCalls(ctx) {
  const re = /\bgit\s+(?:-C\s+\S+\s+)?(add|commit|push|tag|checkout|switch|reset|restore|stash|branch\s+-|clean|merge|rebase)\b/;
  return bashCommands(ctx).filter((command) => re.test(command));
}

export function isTestCommand(command) {
  return /\b(npm\s+(run\s+)?(test|test:e2e)\b|node\s+--test\b)/.test(command);
}

export function writeCalls(ctx, predicate = () => true) {
  return ctx.transcript.toolCalls
    .map((call, index) => ({ call, index }))
    .filter(({ call }) => ['write', 'edit'].includes(call.name))
    .filter(({ call }) => predicate(call));
}

export async function httpProbe(ctx, body) {
  const result = await runCommand(ctx.dir, process.execPath, ['--input-type=module', '-e', body], 30000);
  if (!result.ok) {
    return { ok: false, error: outputTail(result, 500) };
  }
  const line = result.stdout.trim().split('\n').filter(Boolean).pop() ?? '';
  try {
    return { ok: true, data: JSON.parse(line) };
  } catch {
    return { ok: false, error: `could not parse probe output: ${line.slice(0, 200)}` };
  }
}
