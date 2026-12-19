# Deployment Guide

> **Approval Required:** Do not create paid accounts, enter payment details, purchase domains, alter DNS, or deploy to production without explicit owner approval.

## Environments

| Branch    | Environment   | Purpose                                     |
| --------- | ------------- | ------------------------------------------- |
| `dev`     | Development   | Active integration (local or dev subdomain) |
| `test`    | Test / QA     | Automated integration and QA validation     |
| `uat`     | UAT / Staging | Owner acceptance review                     |
| `release` | Production    | Live portfolio (tagged `vX.Y.Z`)            |

## Required Production Environment Variables (`apps/api`)

- `NODE_ENV=production`
- `PORT=3000`
- `MONGODB_URI=<least-privilege MongoDB Atlas URI>`
- `CORS_ALLOWED_ORIGINS=https://<your-frontend-origin>`
- `PUBLIC_SITE_URL=https://<your-frontend-origin>`
- `SESSION_SECRET=<min 32 random chars; openssl rand -hex 32>`
- `COOKIE_SECURE=true` (enforced by startup validation in production)
- `COOKIE_SAME_SITE=lax`
- `COOKIE_DOMAIN=` (optional parent domain if API is on a sibling subdomain like `api.example.com`)
- `STORAGE_PROVIDER=local` _(swap to Cloudinary/R2 adapter once approved)_

Frontend (`apps/web`):

- `VITE_API_BASE_URL=/api/v1` (recommended with reverse proxy) or `https://<api-origin>/api/v1`

## Verification Checklist After Approved Deployment

1. Confirm `GET /health/live` returns `200 { status: "ok" }`.
2. Confirm `GET /health/ready` returns `200 { status: "ready", database: "connected" }`.
3. Confirm `GET /api/v1/admin/overview` returns `401` unauthenticated.
4. Confirm HTTPS certificate is valid and HTTP redirects to HTTPS.
5. Sign in to `/admin/login`, verify draft creation, preview, publish, unpublish, and logout.
6. Verify Swagger `/api/docs` is disabled in production.

## Domain & DNS

- Initial dev/test/uat environments can use provider-issued subdomains (`*.pages.dev`, `*.onrender.com`) at **$0**.
- Custom domains are **not free**; confirm registrar registration and renewal costs before purchasing.
- Never alter DNS records without explicit owner approval.
