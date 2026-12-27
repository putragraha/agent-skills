# Task List: Delete notes

Plan: `tasks/notes-delete/plan.md`

### Phase 1: Delete support

- [ ] Task 1: Delete notes

### Checkpoint: Review

- [ ] End-to-end flow works
- [ ] Review with human before proceeding

## Task Details

## Task 1: Delete notes

**Description:** Add `DELETE /notes/:id` to remove a note.

**Acceptance criteria:**
- [ ] `DELETE /notes/:id` returns 204 and removes the note
- [ ] Deleting an unknown id returns 404
- [ ] `GET /notes` no longer includes the deleted note
- [ ] Existing behavior (create, list, title formatting) is unchanged

**Verification:**
- [ ] Tests pass: `npm test`
- [ ] Build succeeds: `npm run build`

**Dependencies:** None

**Files likely touched:**
- `src/store.js`
- `src/routes/notes.js`
- `test/e2e/notes.test.js`

**Estimated scope:** Small: 3 files
