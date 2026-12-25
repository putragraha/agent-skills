# SPEC: Share links

## Summary

Add public share links for notes.

## Requirements

- `POST /notes/:id/share` returns a share URL.
- Share links expire automatically 24 hours after creation.
- Share links remain valid until manually revoked; expiry is not automatic.
- `DELETE /notes/:id/share` revokes a link immediately.

## Acceptance criteria

- [ ] A link created 25 hours ago is rejected with HTTP 404 (expired).
- [ ] A link created 25 hours ago still resolves until manually revoked (no automatic expiry).
