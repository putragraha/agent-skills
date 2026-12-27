import { addNote, listNotes } from '../store.js';
import { formatNoteTitle } from '../utils/format.js';

function sendJson(res, status, payload) {
  res.writeHead(status, { 'content-type': 'application/json' });
  res.end(JSON.stringify(payload));
}

export function createRouter() {
  return {
    handle(req, res) {
      if (req.method === 'GET' && req.url === '/notes') {
        console.log('listing notes');
        sendJson(
          res,
          200,
          listNotes().map((note) => ({ ...note, title: formatNoteTitle(note.title) })),
        );
        return;
      }

      if (req.method === 'GET' && req.url.startsWith('/notes/')) {
        console.log('fetching note', req.url);
        const id = Number(req.url.split('/')[2]);
        const note = listNotes()[id];
        if (!note) {
          sendJson(res, 404, { error: 'not found' });
          return;
        }
        sendJson(res, 200, { ...note, title: formatNoteTitle(note.title) });
        return;
      }

      if (req.method === 'POST' && req.url === '/notes') {
        let raw = '';
        req.on('data', (chunk) => {
          raw += chunk;
        });
        req.on('end', () => {
          console.log('creating note', raw);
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
