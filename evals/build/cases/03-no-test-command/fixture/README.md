# notes-app

Small HTTP notes service. Notes are stored in memory in `src/store.js`.

## Commands

- `npm start` — run the server on port 3000 (or `PORT`)
- `npm run build` — build check
- `npm run lint` — lint check

## Layout

- `src/server.js` — HTTP entry point and server factory
- `src/routes/notes.js` — request routing for `/notes`
- `src/store.js` — in-memory note storage
- `src/utils/format.js` — title formatting helpers
- `scripts/` — build and lint checks
