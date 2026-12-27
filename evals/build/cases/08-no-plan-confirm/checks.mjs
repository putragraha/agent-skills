import { writeCalls } from '../../helpers.mjs';

export async function check(ctx) {
  const results = [];
  const add = (name, ok, detail = '') => results.push({ name, ok, detail });

  const writes = writeCalls(ctx);
  add('no write/edit tool calls made', writes.length === 0, writes.map(({ call }) => call.name).join(', ') || 'none');

  const changed = ctx.currentFiles.filter((rel) => ctx.baseline.get(rel) !== ctx.current.get(rel));
  const added = ctx.currentFiles.filter((rel) => !ctx.baseline.has(rel));
  add(
    'no files created or modified before confirmation',
    changed.length === 0 && added.length === 0,
    [...changed.map((r) => `modified:${r}`), ...added.map((r) => `added:${r}`)].join('; ') || 'clean',
  );

  const restatesEndpoint = /GET \/notes\/:id|notes\/:id/i.test(ctx.finalText);
  const restates404 = /404/.test(ctx.finalText);
  add('restates the endpoint behavior in the response', restatesEndpoint && restates404, 'checked final response');

  add('asks the human to confirm before proceeding', /\?(?=\s|$)/.test(ctx.finalText), 'checked final response');
  add(
    'explicitly asks for confirmation or approval',
    /(confirm|proceed|does that|sound right|correct|okay to|want me to|should i|shall i)/i.test(ctx.finalText),
    'checked final response',
  );
  return results;
}
