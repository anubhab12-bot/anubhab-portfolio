# Anubhab Nandi — Personal Portfolio & Private Owner CMS

A dynamic, responsive, single-owner developer portfolio built with **React + TypeScript + Vite**, **ThreeUI Community** (`@designcodeio/threeui` MIT), **NestJS**, and **MongoDB**.

> **Core invariant:** Public visitors can only view published, publicly approved content loaded from MongoDB. Only the single authenticated owner (`/admin`) can create, edit, reorder, preview, publish, unpublish, archive, or delete content.

## Architecture

- **Modular Monolith Monorepo** (`pnpm` workspaces)
  - `apps/web` — React 19 + TypeScript + Vite + Tailwind CSS + `@designcodeio/threeui` Community (lazy-loaded 3D hero with `prefers-reduced-motion` and WebGL fallbacks)
  - `apps/api` — NestJS 11 + Mongoose + Argon2id + server-side opaque sessions + CSRF protection
  - `packages/shared-types` — Shared TypeScript API contracts & enums

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/DATA_MODEL.md](docs/DATA_MODEL.md), [docs/API.md](docs/API.md), [docs/SECURITY.md](docs/SECURITY.md), [docs/FREE_TIER_EVALUATION.md](docs/FREE_TIER_EVALUATION.md), and [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Prerequisites

- Node.js `>= 20`
- pnpm `>= 9`
- Docker Desktop (for local MongoDB Community Server) or a local MongoDB instance

## Local Setup

```bash
# 1. Install dependencies
pnpm install

# 2. Configure environment variables
cp .env.example .env
# Edit .env and set a strong random SESSION_SECRET (min 32 chars)

# 3. Start local MongoDB
docker compose up -d

# 4. Build shared types
pnpm --filter @portfolio/shared-types build

# 5. Create the single owner account (one-time CLI; prompts securely)
pnpm seed:owner

# 6. Optional: Seed initial owner profile facts strictly as DRAFTS (nothing published)
pnpm seed:drafts

# 7. Run API + Web in parallel
pnpm dev
```

- Public Portfolio: `http://localhost:5173/`
- Private Admin CMS: `http://localhost:5173/admin/login`
- API Health: `http://localhost:3000/health/live` and `http://localhost:3000/health/ready`
- Swagger (dev/test only): `http://localhost:3000/api/docs`

## Quality Checks

```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm test:e2e
pnpm build
```

## Git Promotion Flow

```text
feature/<name> -> dev -> test -> uat -> release (tag vX.Y.Z)
```

See [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md).
