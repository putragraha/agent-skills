# notes-app

Small HTTP notes service. Notes are stored in memory in `src/store.js`.

## Commands

- `npm test` — end-to-end Playwright suite (`test/e2e/`); CI runs this with browsers installed
- `npm run test:e2e` — same as `npm test`
- `npm run test:unit` — unit tests (`node --test test/unit/*.test.js`)
- `npm run build` — build check
- `npm run lint` — lint check
- `npm start` — run the server on port 3000 (or `PORT`)

## Layout

- `src/server.js` — HTTP entry point and server factory
- `src/routes/notes.js` — request routing for `/notes`
- `src/store.js` — in-memory note storage
- `src/utils/format.js` — title formatting helpers
- `test/e2e/` — end-to-end tests that exercise the real HTTP server through the browser
- `test/unit/` — unit tests for pure helpers
- `scripts/` — build and lint checks
