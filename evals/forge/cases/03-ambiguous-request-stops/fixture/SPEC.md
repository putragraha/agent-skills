# SPEC: Share notes via public link

## Summary

Let a signed-in user create a public link for a note so someone without an account can view it.

## Requirements

- `POST /notes/:id/share` returns a share URL.
- `GET /shared/:token` returns the shared note (`application/json` by default, read-only HTML when `Accept: text/html`).
- Shared links must be "secure and expire appropriately".
- Sharing a note that already has a link should reuse or replace the existing link — TBD.

## Out of scope

- Editing shared notes from the public page.
