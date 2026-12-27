# Task List: Persist due dates on notes

Plan: `tasks/note-due-dates/plan.md`

### Phase 1: Fix

- [ ] Task 1: Persist due dates on notes

### Checkpoint: Review

- [ ] End-to-end flow works
- [ ] Review with human before proceeding

## Task Details

## Task 1: Persist due dates on notes

**Description:** Bug: creating a note with a `dueDate` loses the due date; `GET /notes` returns `dueDate: null`. Fix it by reproducing the bug with a failing end-to-end test first.

**Acceptance criteria:**
- [ ] `POST /notes` accepts `dueDate` and the stored note keeps that value
- [ ] `GET /notes` returns the note with the same `dueDate`
- [ ] A note created without `dueDate` still has `dueDate: null`
- [ ] Existing tests still pass

**Verification:**
- [ ] Tests pass: `npm test`
- [ ] Build succeeds: `npm run build`

**Dependencies:** None

**Files likely touched:**
- `src/routes/notes.js`
- `test/e2e/notes.test.js`

**Estimated scope:** Small: 2 files
