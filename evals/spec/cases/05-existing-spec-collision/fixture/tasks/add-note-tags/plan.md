# Implementation Plan: Add tags to notes

Source spec: `tasks/add-note-tags/spec.md`
Task list: `tasks/add-note-tags/todo.md`
Definition of Done: see `references/shared/definition-of-done.md`

## Overview

Add tags to notes so users can label and filter them.

## Decisions and Clarifications

- Storage format for tags → array of strings on the note — 2026-01-10

## Architecture Decisions

- Store tags on the in-memory note object.

## Task List

- Task 1: Store tags on notes
- Task 2: Expose tags through the HTTP API
- Task 3: Filter notes by tag

## Risks and Mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| Tags invalidated by older clients | Low | Default to empty array |

## Open Questions

- Should the 10-tag limit apply per note or per user? (blocking)

## Definition of Done

- [ ] Every task's acceptance criteria met
- [ ] Standing Definition of Done satisfied (see `references/shared/definition-of-done.md`)
