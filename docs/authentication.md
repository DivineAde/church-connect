# Authentication and permissions

## Sessions

- Access token: JWT, 10 minutes, `cc_access` cookie.
- Refresh token: random, 7 days, `cc_refresh` cookie limited to `/api/v1/auth`. Only its hash is
  stored. It rotates on each use. The previous token is tolerated for 10 seconds (two tabs);
  after that, its return revokes the session.
- Every request also checks the session in the database, so sign-out takes effect at once.

## CSRF

`GET /auth/csrf` returns a signed token and sets it as a cookie. Every write needs the
`X-CSRF-Token` header to match it, from an allowed `Origin`.

## Endpoints (under `/api/v1/auth`)

csrf, register, verify-email, resend-verification, login, refresh, logout, forgot-password,
reset-password, me, sessions, sessions/:id, sessions/revoke-others, change-password.

## Permissions

The role table is `packages/shared/src/permissions.ts`. Protect a route with
`@RequirePermissions('members.read')`; unmarked routes still require sign-in. Only `@Public()`
routes are open. Church administrators can manage accounts but cannot grant pastoral, counselling
or welfare access: only a super administrator can.

## Invitations and account control (Phase 7)

`users.manage` can invite by email (the link to choose a password lasts three days), deactivate,
reactivate and sign out an account. Nobody can act on themselves or on an account with more access
than their own.

## Files (Phase 7)

Files are private and streamed through the API, which authorises each request against the record
they belong to. Only the church logo and images of published events are public. The type comes from
the file's first bytes. Opening a welfare document is audited, and retention removes documents with
the case details.

## Email

Messages are saved with the change that caused them and sent by a worker inside the API, with up
to five attempts. A stopped or sleeping API instance sends nothing until it runs again.

## Scope rules added in Phase 3

- Department leaders (`departments.lead`) manage membership, attendance and announcements for
  the departments they lead only. Only `departments.manage` can appoint leaders.
- Follow-up officers see only the visitors assigned to them.
- Ushers can search a minimal member list (name and number) to mark attendance.

## Pastoral care access (Phase 4)

| Who                             | Prayer requests                           | Counselling      |
| ------------------------------- | ----------------------------------------- | ---------------- |
| Person who asked                | Own only                                  | Own only         |
| Prayer team                     | Shared with the team, or assigned to them | None             |
| Counsellor                      | None                                      | Assigned to them |
| Pastor, super admin             | All; assign                               | All; assign      |
| Church admin, department leader | None                                      | None             |

Only a super admin can appoint pastors, counsellors and prayer team members, because nobody may
grant access they do not hold. Anonymous requests return no identity through the API, but keep the
account id in the database so the sender can follow them. Opening someone else's record is written
to `audit_logs`. Text is not encrypted at field level; database access must be restricted.
Counselling requests need an account; public prayer requests do not.

## Welfare and volunteer access (Phase 5)

- A welfare officer reads only the requests assigned to them and verifies, starts, fulfils and
  closes them. A pastor (`welfare.approve`) reads all, assigns, approves or rejects. Nobody acts on
  their own request. Internal notes are never returned to the person who asked.
- Church admins cannot read welfare requests. They approve volunteers (`volunteers.manage`).
- Department leaders manage opportunities and attendance for departments they lead.
- Only a super admin can appoint welfare officers.
