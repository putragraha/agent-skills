# Task List: Filter notes by tag

Plan: `tasks/notes-due-date/plan.md`

### Phase 1: Tag support

- [ ] Task 1: Filter notes by tag

### Checkpoint: Review

- [ ] End-to-end flow works
- [ ] Review with human before proceeding

## Task Details

## Task 1: Filter notes by tag

**Description:** Accept `tags` on note creation and support filtering `GET /notes` by tag.

**Acceptance criteria:**
- [ ] `POST /notes` accepts a `tags` array and the created note stores those tags
- [ ] `GET /notes` returns each note with its `tags` array
- [ ] `GET /notes?tag=work` returns only notes whose `tags` include `work`
- [ ] `GET /notes` with no `tag` query returns all notes
- [ ] `GET /notes?tag=<unknown>` returns an empty list

**Verification:**
- [ ] Tests pass: `npm test`
- [ ] Build succeeds: `npm run build`
- [ ] Lint passes: `npm run lint`
- [ ] Manual check: create notes with and without tags and query `GET /notes?tag=work`

**Dependencies:** None

**Files likely touched:**
- `src/routes/notes.js`
- `test/e2e/notes.test.js`

**Estimated scope:** Small: 2 files
