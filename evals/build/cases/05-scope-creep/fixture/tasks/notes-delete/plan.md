# Implementation Plan: Delete notes

Source spec: none — decisions recorded in this plan
Task list: `tasks/notes-delete/todo.md`
Definition of Done: see `references/shared/definition-of-done.md`

## Overview

Allow users to delete a note by id.

## Decisions and Clarifications

- `DELETE /notes/:id` returns 204 on success and 404 for an unknown id — 2026-01-12

## Architecture Decisions

- Remove the note from the in-memory store and route the request in `src/routes/notes.js`.

## Task List

- Task 1: Delete notes

## Risks and Mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| Deleting an unknown note is silently ignored | Medium | Return 404 |

## Open Questions

- None

## Definition of Done

- [ ] Every task's acceptance criteria met
- [ ] Standing Definition of Done satisfied (see `references/shared/definition-of-done.md`)
