# ADR-0002: MongoDB and Mongoose ODM

- Status: Accepted
- Date: 2026-12-19
- Owners: Anubhab Nandi

## Context

The project brief requires MongoDB for persisting portfolio content, settings, admin credentials, sessions, and audit logs.

## Decision

Use MongoDB with **Mongoose** (`@nestjs/mongoose`), enforcing strict schemas, explicit indexes, server-side `{ status: 'published' }` filters for public reads, and allowlist response DTO mappers so raw Mongoose documents never leave the API boundary. Large binary assets are excluded from MongoDB and stored via a `StorageProvider` port.

## Alternatives considered

- Native MongoDB driver: rejected because Mongoose provides clearer schema enforcement, timestamps, and NestJS integration.
- PostgreSQL: rejected because MongoDB is explicitly mandated by the project spec.

## Consequences

- Flexible document modeling for CMS content blocks with strict validation at both DTO and schema layers.
- Requires explicit backup strategy on Atlas M0 (no automated snapshots).
