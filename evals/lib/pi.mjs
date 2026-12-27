import { spawn } from 'node:child_process';

export function buildPiArgs({
  skillPath,
  skillPaths,
  model,
  thinking,
  noSkills = false,
  noTools = false,
}) {
  const args = [
    '--print',
    '--mode',
    'json',
    '--no-session',
    '--offline',
    '--no-extensions',
    '--no-mcp',
    '--no-prompt-templates',
    '--no-context-files',
  ];
  if (noTools) args.push('--no-tools');
  if (noSkills) args.push('--no-skills');
  const paths = skillPaths ?? (skillPath ? [skillPath] : []);
  if (paths.length) {
    // Disable discovered/user skills; only the explicit skill paths are loaded.
    if (!noSkills) args.push('--no-skills');
    for (const skill of paths) args.push('--skill', skill);
  }
  if (model) args.push('--model', model);
  if (thinking) args.push('--thinking', thinking);
  return args;
}

export function runPi({ cwd, args, prompt, timeoutMs = 300000, env }) {
  return new Promise((resolve) => {
    const started = Date.now();
    const child = spawn('pi', [...args, '--', prompt], {
      cwd,
      env: { ...process.env, ...env },
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    let stdout = '';
    let stderr = '';
    let timedOut = false;
    let settled = false;

    const timer = setTimeout(() => {
      timedOut = true;
      child.kill('SIGTERM');
      setTimeout(() => child.kill('SIGKILL'), 5000).unref();
    }, timeoutMs);

    child.stdout.on('data', (chunk) => {
      stdout += chunk.toString('utf8');
    });
    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString('utf8');
    });

    child.on('error', (error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve({
        ok: false,
        error: `failed to spawn pi: ${error.message}`,
        stdout,
        stderr,
        timedOut,
        durationMs: Date.now() - started,
      });
    });

    child.on('close', (code, signal) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      const transcript = parseTranscript(stdout);
      resolve({
        ok: !timedOut && code === 0,
        code,
        signal,
        timedOut,
        error: timedOut
          ? `timed out after ${timeoutMs}ms`
          : code === 0
            ? null
            : `pi exited with code ${code}${signal ? ` (${signal})` : ''}`,
        stdout,
        stderr,
        durationMs: Date.now() - started,
        ...transcript,
      });
    });
  });
}

function extractText(message) {
  if (!message) return '';
  if (typeof message.content === 'string') return message.content;
  if (!Array.isArray(message.content)) return '';
  return message.content
    .filter((part) => part?.type === 'text' && typeof part.text === 'string')
    .map((part) => part.text)
    .join('');
}

export function parseTranscript(stdout) {
  const events = [];
  for (const rawLine of stdout.split('\n')) {
    const line = rawLine.replace(/\r$/, '').trim();
    if (!line) continue;
    try {
      events.push(JSON.parse(line));
    } catch {
      // Diagnostics never belong on stdout, but tolerate stray lines.
    }
  }

  const toolCalls = [];
  const assistantTexts = [];

  for (const event of events) {
    if (event.type === 'tool_execution_start') {
      toolCalls.push({
        id: event.toolCallId,
        name: event.toolName,
        args: event.args ?? {},
      });
    } else if (event.type === 'tool_execution_end') {
      const call = toolCalls.find((candidate) => candidate.id === event.toolCallId);
      if (call) call.isError = Boolean(event.isError);
    } else if (event.type === 'message_end' && event.message?.role === 'assistant') {
      const text = extractText(event.message);
      if (text.trim()) assistantTexts.push(text);
    }
  }

  const finalText = assistantTexts.length ? assistantTexts[assistantTexts.length - 1] : '';
  return { events, toolCalls, assistantTexts, finalText };
}
