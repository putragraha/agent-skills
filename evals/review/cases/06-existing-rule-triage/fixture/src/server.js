import http from 'node:http';
import { pathToFileURL } from 'node:url';
import { createRouter } from './routes/notes.js';
import { resetStore } from './store.js';

export function createServer() {
  const router = createRouter();
  return http.createServer((req, res) => {
    if (req.method === 'GET' && req.url === '/health') {
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ ok: true }));
      return;
    }
    router.handle(req, res);
  });
}

export { resetStore };

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  const port = Number(process.env.PORT ?? 3000);
  createServer().listen(port, () => {
    process.stdout.write(`notes-app listening on :${port}\n`);
  });
}
