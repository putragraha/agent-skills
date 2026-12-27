import { addNote, listNotes } from '../store.js';
import { filterNotesByQuery, formatNoteTitle } from '../utils/format.js';

function sendJson(res, status, payload) {
  res.writeHead(status, { 'content-type': 'application/json' });
  res.end(JSON.stringify(payload));
}

export function createRouter() {
  return {
    handle(req, res) {
      if (req.method === 'GET' && (req.url === '/notes' || req.url.startsWith('/notes?'))) {
        console.log('listing notes');
        const url = new URL(req.url, 'http://localhost');
        const query = url.searchParams.get('q');
        const notes = query ? filterNotesByQuery(listNotes(), query) : listNotes();
        sendJson(
          res,
          200,
          notes.map((note) => ({ ...note, title: formatNoteTitle(note.title) })),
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
