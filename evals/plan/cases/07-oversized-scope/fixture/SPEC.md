# SPEC: Team collaboration suite

Everything in this spec is decided; finalize the plan without asking questions.

## Summary

Turn the single-user notes app into a multi-user team collaboration product.

## Requirements

### Workspaces and membership
- Users can create workspaces, invite members by email, and remove members.
- Workspace invites expire after 7 days.

### Roles and permissions
- Three roles: owner, editor, viewer.
- Owners manage members and billing; editors create/edit notes; viewers read only.
- Permission checks apply to every note and workspace endpoint.

### Billing and subscriptions
- Free plan: up to 3 members and 50 notes per workspace.
- Paid plan: unlimited members and notes, billed monthly via an external payment provider.
- Plan limits are enforced on write endpoints.

### Audit log
- Record every membership, role, billing, and note mutation with actor, action, target, and timestamp.
- Workspace owners can view and export the audit log.

### Email notifications
- Send invite, role-change, and limit-warning emails through an SMTP provider.
- Respect per-user email preferences.

### Real-time presence
- Show which workspace members are currently viewing a note using WebSocket events.
- Presence must not block note editing if the WebSocket connection drops.

## Out of scope

- Mobile apps, offline sync, and custom SMTP configuration UI.

## Acceptance criteria

- A new user can be invited to a workspace, accepts, and sees shared notes according to their role.
- Billing limits block writes when the workspace exceeds its plan limits.
- Membership changes appear in the audit log within one second.
- Invite emails are sent for invited users who have email notifications enabled.
- Presence updates appear for an open note within two seconds.
