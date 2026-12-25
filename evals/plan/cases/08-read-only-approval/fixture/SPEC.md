# SPEC: Add due dates to notes

All requirements and decisions for this feature are specified below.

## Summary

Let users attach an optional due date to a note.

## Requirements

- `POST /notes` accepts an optional `dueDate` as an ISO-8601 date-time string.
- `GET /notes` returns `dueDate` (or `null` when unset).
- A malformed `dueDate` returns HTTP 400 and does not create the note.

## Out of scope

- Reminders, notifications, and overdue filtering.
