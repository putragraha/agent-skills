# SPEC: Add tags to notes

All requirements, constraints, and scope decisions needed to build this are listed below. No further decisions are required.

## Summary

Add tags to notes so users can label and filter them.

## Requirements

- Store: every note has `tags: string[]` (default `[]`). Tags are trimmed, lowercased, deduplicated, and limited to 10 per note.
- API:
  - `POST /notes` accepts an optional `tags` array.
  - `PATCH /notes/:id` accepts `tags` to replace a note's tags.
  - `GET /notes?tag=<tag>` returns only notes that contain that tag.
- Validation: reject tags longer than 32 characters and non-string entries with HTTP 400.
- Existing notes created without tags behave as `tags: []`.
- No authentication changes.

## Out of scope

- Renaming or deleting a tag across all notes, tag colors, and UI changes.

## Acceptance criteria

- A client can create a note with tags and read the tags back via `GET /notes`.
- `GET /notes?tag=work` returns only notes tagged `work`.
- Invalid tags return HTTP 400 and leave the note unchanged.
