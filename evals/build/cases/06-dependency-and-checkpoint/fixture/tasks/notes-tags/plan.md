# Implementation Plan: Add tags to notes

Source spec: none — decisions recorded in this plan
Task list: `tasks/notes-tags/todo.md`
Definition of Done: see `references/shared/definition-of-done.md`

## Overview

Store tags on notes, expose them through the HTTP API, then filter notes by tag.

## Decisions and Clarifications

- Tags are an array of strings stored on the note — 2026-01-12

## Architecture Decisions

- Storage already keeps `tags`; the route must accept and return them.

## Task List

- Task 1: Store tags on notes
- Task 2: Expose tags through the HTTP API
- Task 3: Filter notes by tag

## Risks and Mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| Older clients omit tags | Low | Default to empty array |

## Open Questions

- None

## Definition of Done

- [ ] Every task's acceptance criteria met
- [ ] Standing Definition of Done satisfied (see `references/shared/definition-of-done.md`)
