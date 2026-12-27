# SPEC: Add tags to notes

Status: Draft
Date: 2026-01-10

## Summary

Add tags to notes so users can label and filter them.

## Requirements

### Functional

- **R1:** Every note has a `tags` array defaulting to `[]`.
- **R2:** `POST /notes` accepts an optional `tags` array.
- **R3:** `GET /notes?tag=<tag>` returns only notes that contain that tag.

## Out of scope

- Tag colors and UI changes.

## Acceptance criteria

- [ ] A client can create a note with tags and read the tags back (R1, R2).
- [ ] `GET /notes?tag=work` returns only notes tagged `work` (R3).

## Decisions and Clarifications

- Storage format for tags → array of strings on the note — 2026-01-10

## Open Questions

- Should the 10-tag limit apply per note or per user? (blocking)
