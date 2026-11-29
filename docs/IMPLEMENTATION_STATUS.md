# Implementation status

## Phase 1: Foundation

Implemented (type-checked and production-built; **not yet run against a live database**):

- Next.js scaffold, navy design system, responsive shells (mobile bottom nav and drawer, desktop sidebar).
- Migrations: profiles, chapters, administrative years, RBAC (33 permissions, 11 roles), account requests, audit logs, notifications, rate limits, RLS, guard triggers.
- Auth: login, logout, password reset, invite activation, set-password, account status gate, proxy session refresh.
- Account request form (Zod, honeypot, rate limits) and admin review (approve with email invite, reject, remarks, role assignment with no-escalation check).
- Users page (suspend/reactivate through RLS), audit log viewer, member and admin dashboards on real queries.

Pending in Phase 1:

- RLS and guard-trigger tests (pgTAP or scripted sessions) against the hosted project.
- Role assignment UI for existing users.
- Profile editing.
- Rejection email (needs the Phase 5 email provider).

## Phases 2 to 5

Not started. Routes exist as clearly labelled "Not built yet" pages so navigation is complete.

## Known limitations

- Node 20 is deprecated by supabase-js; use Node 22 in production.
- iOS Web Push works only for the installed home-screen app on iOS 16.4+ (Phase 5).
- Remaining required docs (ARCHITECTURE, DATABASE_SCHEMA, USER_ROLES, DEPLOYMENT, API_DOCUMENTATION, CHANGELOG, SECURITY) are not yet written.
