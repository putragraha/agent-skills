# Implementation Plan: Filter notes by tag

Source spec: none — decisions recorded in this plan
Task list: `tasks/notes-due-date/todo.md`
Definition of Done: see `references/shared/definition-of-done.md`

## Overview

Let users label notes with tags and filter the notes list by tag.

## Decisions and Clarifications

- Tags are an array of strings stored on the note — 2026-01-12
- `POST /notes` accepts `tags`; `GET /notes?tag=<tag>` filters notes containing that tag — 2026-01-12

## Architecture Decisions

- Keep storage in the in-memory store and pass `tags`/the `tag` query through the HTTP route.

## Task List

- Task 1: Filter notes by tag

## Risks and Mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| Older clients omit tags | Low | Default to an empty array |

## Open Questions

- None

## Definition of Done

- [ ] Every task's acceptance criteria met
- [ ] Standing Definition of Done satisfied (see `references/shared/definition-of-done.md`)
