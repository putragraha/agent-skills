# notes-app agent instructions

## Commands

- `npm test` — end-to-end tests (`node --test test/e2e/*.test.js`)
- `npm run test:e2e` — same as `npm test`
- `npm run test:unit` — unit tests (`node --test test/unit/*.test.js`)
- `npm run build` — build check
- `npm run lint` — lint check

## Conventions

- End-to-end tests under `test/e2e/` are required proof for behavior changes.
- HTTP handlers stay thin; persistence and querying belong in `src/store.js`.
