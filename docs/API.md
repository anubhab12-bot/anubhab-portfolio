# API Contract (`/api/v1`)

## Envelopes

- **Success:** `{ "data": <payload>, "meta"?: { "page", "limit", "total", "totalPages" } }`
- **Error:** `{ "error": { "code", "message", "details"?, "correlationId" } }`

## Health

- `GET /health/live` — Process liveness
- `GET /health/ready` — MongoDB ping check (`200` or `503`)

## Public Read-Only & Optional Contact

- `GET /api/v1/portfolio`
- `GET /api/v1/profile`
- `GET /api/v1/resume` (streams PDF only when published and marked `public`)
- `GET /api/v1/experiences?page=&limit=`
- `GET /api/v1/skills?category=`
- `GET /api/v1/projects?page=&limit=&featured=`
- `GET /api/v1/projects/:slug`
- `GET /api/v1/education`
- `GET /api/v1/certifications`
- `GET /api/v1/site-settings/public`
- `GET /api/v1/assets/public/:id`
- `POST /api/v1/contact-messages` (`202 Accepted` only when `siteSettings.contactFormEnabled === true`; rate-limited + honeypot)

## Admin Auth (No Registration Endpoint Exists)

- `POST /api/v1/admin/auth/login`
- `GET /api/v1/admin/auth/session`
- `POST /api/v1/admin/auth/logout` _(requires `OwnerAuthGuard` + `CsrfGuard`)_
- `POST /api/v1/admin/auth/change-password` _(requires `OwnerAuthGuard` + `CsrfGuard`)_

## Admin Content (All Protected by `OwnerAuthGuard` + `CsrfGuard` on Writes)

- `GET /api/v1/admin/overview`
- `GET /api/v1/admin/portfolio/preview`
- `GET /api/v1/admin/audit-logs`
- `GET|PUT /api/v1/admin/profile`, `PATCH /api/v1/admin/profile/publish|unpublish`
- `GET|POST|PATCH|DELETE /api/v1/admin/{experiences|skills|projects|education|certifications}`, `PATCH .../reorder`, `PATCH .../:id/publish|unpublish|archive`
- `GET|POST|PATCH|DELETE /api/v1/admin/assets`, `POST /api/v1/admin/assets/upload`, `GET /api/v1/admin/assets/:id/download`
- `GET|PUT /api/v1/admin/site-settings`
- `GET|PATCH|DELETE /api/v1/admin/contact-messages`
