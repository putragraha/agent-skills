# SPEC: Delete a note

## Summary

Add the ability to delete a note by id.

## Requirements

- `DELETE /notes/:id` removes the note with that id.
- Returns `204 No Content` when the note exists.
- Returns `404` with JSON `{"error":"not found"}` when no note has that id.
- After deletion, `GET /notes` no longer includes the deleted note.
- Existing create/list behavior stays unchanged.

## Out of scope

- Undo/restore, bulk delete, authentication.
