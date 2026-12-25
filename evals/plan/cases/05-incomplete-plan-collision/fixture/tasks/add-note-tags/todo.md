# Task List: Add tags to notes

Plan: `tasks/add-note-tags/plan.md`

### Phase 1: Foundation

- [x] Task 1: Store tags on notes

### Phase 2: API

- [ ] Task 2: Expose tags through the HTTP API
- [ ] Task 3: Filter notes by tag

### Checkpoint: Core Features

- [ ] End-to-end flow works
- [ ] Review with human before proceeding

## Task Details

## Task 2: Expose tags through the HTTP API

**Description:** Accept and return `tags` on note endpoints.

**Acceptance criteria:**
- [ ] `POST /notes` accepts `tags`
- [ ] `GET /notes` returns `tags`

**Verification:**
- [ ] Tests pass: `npm test`
- [ ] Build succeeds: `npm run build`
- [ ] Manual check: create a note with tags and read it back

**Dependencies:** Task 1

**Files likely touched:**
- `src/store.js`
- `src/routes/notes.js`
- `test/e2e/notes.test.js`

**Estimated scope:** Medium: 3 files

## Task 3: Filter notes by tag

**Description:** Support `GET /notes?tag=work`.

**Acceptance criteria:**
- [ ] `GET /notes?tag=work` filters notes

**Verification:**
- [ ] Tests pass: `npm test`
- [ ] Build succeeds: `npm run build`
- [ ] Manual check: query `GET /notes?tag=work` returns only matching notes

**Dependencies:** Task 2

**Files likely touched:**
- `src/routes/notes.js`
- `test/e2e/notes.test.js`

**Estimated scope:** Small: 2 files
