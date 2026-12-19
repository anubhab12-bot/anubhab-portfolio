# Security Architecture & Threat Controls

## Single-Owner Model

- Exactly one `adminUsers` account (`role: 'owner'`) provisioned via one-time CLI (`pnpm seed:owner`).
- No public sign-up, registration, invitation, or password-reset email endpoint exists.
- All `/api/v1/admin/*` endpoints require `OwnerAuthGuard`. All cookie-authenticated mutations additionally require `CsrfGuard`.

## Password & Session Security

- **Password hashing:** Argon2id (`memoryCost: 65536`, `timeCost: 3`, `parallelism: 1`).
- **Sessions:** Opaque `crypto.randomBytes(32)` token stored as SHA-256 hash in MongoDB `sessions` (TTL index on `expiresAt`). Cookie is `HttpOnly`, `SameSite=Lax`, and strictly `Secure` in production.
- **Session rotation:** Any existing cookie is destroyed on login; password changes revoke **all** prior sessions and issue a fresh session.
- **CSRF:** Per-session HMAC-SHA256 derived token sent via `X-CSRF-Token`, compared with `crypto.timingSafeEqual`, plus `Origin`/`Referer` allowlist validation.
- **Brute-force protection:** `@nestjs/throttler` on login plus DB-backed lockout (`lockedUntil` after repeated failures). Dummy Argon2id verification equalizes timing for nonexistent emails.

## Data Isolation & Input Safety

- Public repository queries always inject `{ status: 'published' }`.
- Public DTO serializers use explicit field allowlists so `passwordHash`, `sessions`, `auditLogs`, drafts, and private owner fields (`email`, `phone`, `availabilityText`, `credentialId` when toggled private) never leak.
- `ValidationPipe` uses `whitelist: true` and `forbidNonWhitelisted: true`.
- `NoSqlSanitizeMiddleware` strips `$`, `.`, `__proto__`, `constructor`, and `prototype` keys recursively.
- File uploads validate magic bytes (JPEG, PNG, WebP, PDF), declared MIME, extension, and size cap; stored outside webroot under randomized UUID keys.
- Structured JSON logs redact passwords, cookies, authorization headers, CSRF tokens, secrets, and `MONGODB_URI`.
- Swagger is automatically disabled in production.
