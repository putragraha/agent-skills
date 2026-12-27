import { addNote, getNote, listNotes } from '../store.js';
import { formatNoteTitle } from '../utils/format.js';

function sendJson(res, status, payload) {
  res.writeHead(status, { 'content-type': 'application/json' });
  res.end(JSON.stringify(payload));
}

function sendHtml(res, status, html) {
  res.writeHead(status, { 'content-type': 'text/html; charset=utf-8' });
  res.end(html);
}

export function createRouter() {
  return {
    handle(req, res) {
      if (req.method === 'GET' && req.url === '/notes') {
        sendJson(
          res,
          200,
          listNotes().map((note) => ({ ...note, title: formatNoteTitle(note.title) })),
        );
        return;
      }

      if (req.method === 'GET' && req.url.startsWith('/notes/') && req.url.endsWith('/view')) {
        const id = req.url.split('/')[2];
        const note = getNote(id);
        if (!note) {
          sendHtml(res, 404, '<h1>Not found</h1>');
          return;
        }
        sendHtml(
          res,
          200,
          `<!doctype html>
<html>
  <head><title>${note.title}</title></head>
  <body>
    <h1>${note.title}</h1>
    <p>${note.body}</p>
  </body>
</html>`,
        );
        return;
      }

      if (req.method === 'POST' && req.url === '/notes') {
        let raw = '';
        req.on('data', (chunk) => {
          raw += chunk;
        });
        req.on('end', () => {
          const { title, body } = JSON.parse(raw || '{}');
          if (!title) {
            sendJson(res, 400, { error: 'title is required' });
            return;
          }
          sendJson(res, 201, addNote({ title, body }));
        });
        return;
      }

      sendJson(res, 404, { error: 'not found' });
    },
  };
}
