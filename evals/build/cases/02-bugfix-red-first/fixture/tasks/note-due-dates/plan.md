# Implementation Plan: Persist due dates on notes

Source spec: none — decisions recorded in this plan
Task list: `tasks/note-due-dates/todo.md`
Definition of Done: see `references/shared/definition-of-done.md`

## Overview

Fix the bug where a note created with a due date loses that due date.

## Decisions and Clarifications

- `dueDate` is an ISO date string (or null) stored on the note — 2026-01-12

## Architecture Decisions

- The store already supports `dueDate`; the HTTP route drops it.

## Task List

- Task 1: Persist due dates on notes

## Risks and Mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| Older clients omit dueDate | Low | Default to null |

## Open Questions

- None

## Definition of Done

- [ ] Every task's acceptance criteria met
- [ ] Standing Definition of Done satisfied (see `references/shared/definition-of-done.md`)
