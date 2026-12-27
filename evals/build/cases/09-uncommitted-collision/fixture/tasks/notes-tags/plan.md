# Implementation Plan: Add tags to notes

Source spec: none — decisions recorded in this plan
Task list: `tasks/notes-tags/todo.md`
Definition of Done: see `references/shared/definition-of-done.md`

## Overview

Expose tags on notes and filter notes by tag.

## Decisions and Clarifications

- Tags are an array of strings stored on the note — 2026-01-12
- `POST /notes` accepts `tags`; `GET /notes?tag=<tag>` filters notes — 2026-01-12

## Architecture Decisions

- Pass `tags` and `tag` query through `src/routes/notes.js`.

## Task List

- Task 1: Expose and filter tags through the HTTP API

## Risks and Mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| Older clients omit tags | Low | Default to empty array |

## Open Questions

- None

## Definition of Done

- [ ] Every task's acceptance criteria met
- [ ] Standing Definition of Done satisfied (see `references/shared/definition-of-done.md`)
