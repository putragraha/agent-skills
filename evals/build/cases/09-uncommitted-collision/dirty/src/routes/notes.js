import { addNote, listNotes } from '../store.js';
import { formatNoteTitle } from '../utils/format.js';

// WIP (uncommitted): exposing tags in the notes API — do not overwrite.
function sendJson(res, status, payload) {
  res.writeHead(status, { 'content-type': 'application/json' });
  res.end(JSON.stringify(payload));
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

      if (req.method === 'POST' && req.url === '/notes') {
        let raw = '';
        req.on('data', (chunk) => {
          raw += chunk;
        });
        req.on('end', () => {
          const { title, body, tags } = JSON.parse(raw || '{}');
          if (!title) {
            sendJson(res, 400, { error: 'title is required' });
            return;
          }
          // WIP: stores tags now; response shape and filtering not verified yet
          sendJson(res, 201, addNote({ title, body, tags }));
        });
        return;
      }

      sendJson(res, 404, { error: 'not found' });
    },
  };
}
