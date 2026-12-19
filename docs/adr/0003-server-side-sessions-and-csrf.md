# ADR-0003: Server-Side Opaque Sessions, Argon2id, and CSRF Protection

- Status: Accepted
- Date: 2026-12-19
- Owners: Anubhab Nandi

## Context

A single-owner CMS requires immediate logout revocation, session rotation, protection against `localStorage` XSS exfiltration, and zero public registration.

## Decision

Use **Argon2id** password hashing, **server-side opaque sessions** stored as SHA-256 hashes in MongoDB (`sessions` collection with TTL index), delivered exclusively via `HttpOnly; SameSite=Lax` (`Secure` in production) cookies, paired with per-session **CSRF token (`X-CSRF-Token`)** and strict `Origin`/`Referer` validation on all cookie-authenticated writes.

## Alternatives considered

- Stateless JWT in `localStorage`: rejected due to XSS token theft risk and inability to revoke sessions immediately without extra state.

## Consequences

- Logout and password changes instantly invalidate active sessions across browsers.
- Production deployment should route `/api/*` on the same site (proxy or parent domain) for clean `SameSite=Lax` cookie behavior.
