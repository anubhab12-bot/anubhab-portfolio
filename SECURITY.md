# Security Policy

## Reporting a Vulnerability

If you discover a security vulnerability in this repository, **do not open a public issue**. Please report it privately to the repository owner with:

- A clear description of the vulnerability and potential impact.
- Minimal steps to reproduce.
- Any suggested remediation.

## Security Expectations

- Single-owner CMS: no public registration or public write APIs for portfolio content.
- Passwords hashed with Argon2id; sessions stored as SHA-256 hashed opaque tokens in MongoDB.
- Cookies are `HttpOnly`, `SameSite=Lax`, and `Secure` in production; CSRF token + origin checks protect all cookie-authenticated writes.
- Public endpoints enforce `{ status: 'published' }` filtering and explicit DTO field allowlists server-side.
- Secrets must come exclusively from environment variables or a secret manager; never commit `.env` files.
- Uploaded files are validated by extension, MIME type, size cap, and magic bytes, and stored under randomized keys.
