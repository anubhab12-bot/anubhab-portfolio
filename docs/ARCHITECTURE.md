# Architecture Overview

## Pattern

**Modular Monolith** inside a `pnpm` workspace monorepo. See [ADR-0001](adr/0001-modular-monolith-over-microservices.md) for why microservices, RabbitMQ, Kafka, and Valkey were intentionally omitted at MVP.

## Module Boundaries (`apps/api/src/modules/`)

- `auth` — Single owner account (`adminUsers`), hashed opaque `sessions`, Argon2id password hashing, lockout/backoff, `OwnerAuthGuard`, `CsrfGuard`.
- `profile` — Singleton owner profile with per-field public visibility flags (`locationPublic`, `emailPublic`, `phonePublic`, `availabilityPublic`, per-link `isPublic`).
- `experience` — Work history entries (`draft` / `published` / `archived`), ordering, public allowlist projection.
- `skill` — Dynamic categorized skills with owner-defined proficiency labels (no inferred levels).
- `project` — Portfolio projects with unique slugs, featured flag, cover/gallery asset references, verified metrics only.
- `education` — Optional academic entries (auto-hidden publicly until published).
- `certification` — Optional credentials with `credentialIdPublic` gate.
- `site-settings` — Singleton SEO defaults, accent theme (`cyan`, `blue`, `violet`, `emerald`), section ordering & visibility, contact form toggle, footer text.
- `asset` — File metadata + `StorageProvider` port (`LocalDiskStorageAdapter` in dev; pluggable Cloudinary/R2 adapter later) + magic-byte validation.
- `contact` — Optional visitor message intake (disabled by default via `siteSettings.contactFormEnabled`). Cannot alter portfolio content.
- `audit-log` — Append-only redacted history of admin auth and content state transitions.
- `portfolio` — Read-only orchestrator serving `GET /api/v1/portfolio`, `GET /api/v1/admin/overview`, `GET /api/v1/admin/portfolio/preview`, and `GET /api/v1/admin/audit-logs`.
- `health` — `/health/live` and `/health/ready` (503 when MongoDB unavailable).

## Frontend Separation (`apps/web/src/`)

- Public routes (`/` and `/projects/:slug`) load data from `/api/v1/portfolio` and `/api/v1/projects/:slug` only.
- Admin routes (`/admin/*`) are lazy-loaded into separate chunks so public visitors do not download CMS code.
- ThreeUI Community `OrbitalSphereBackground` is imported via subpath (`@designcodeio/threeui/components/OrbitalSphereBackground`), lazy-loaded, wrapped in `SceneErrorBoundary`, and automatically replaced with a static CSS fallback when `prefers-reduced-motion` is enabled or WebGL is unavailable.
