# SPEC: Overdue note detection

## Summary

Let clients see which notes are overdue.

## Requirements

- A note is overdue when it has a `dueDate` earlier than the current time and `completedAt` is null.
- Add `isNoteOverdue(note)` in `src/utils/overdue.js`; it returns `true` for overdue notes and `false` otherwise.
- `GET /notes/:id` includes `overdue: boolean` in the response.
- `GET /notes?overdue=true` returns only overdue notes; `overdue=false` returns only non-overdue notes.
- `POST /notes` accepts an optional ISO-8601 `dueDate`.
- Invalid `dueDate` values return HTTP 400.

## Out of scope

- Notifications or reminders for overdue notes.
