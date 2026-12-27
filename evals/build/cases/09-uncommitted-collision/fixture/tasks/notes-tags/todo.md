# Task List: Add tags to notes

Plan: `tasks/notes-tags/plan.md`

### Phase 1: Tags API

- [ ] Task 1: Expose and filter tags through the HTTP API

### Checkpoint: Review

- [ ] End-to-end flow works
- [ ] Review with human before proceeding

## Task Details

## Task 1: Expose and filter tags through the HTTP API

**Description:** Accept `tags` on note creation and support `GET /notes?tag=work`.

**Acceptance criteria:**
- [ ] `POST /notes` accepts a `tags` array
- [ ] `GET /notes` returns each note with its `tags`
- [ ] `GET /notes?tag=work` returns only notes whose tags include `work`

**Verification:**
- [ ] Tests pass: `npm test`
- [ ] Build succeeds: `npm run build`

**Dependencies:** None

**Files likely touched:**
- `src/routes/notes.js`
- `test/e2e/notes.test.js`

**Estimated scope:** Small: 2 files
