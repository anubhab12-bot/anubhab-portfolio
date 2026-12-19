# ADR-0001: Modular Monolith Over Microservices

- Status: Accepted
- Date: 2026-12-19
- Owners: Anubhab Nandi

## Context

The repository standard defaults to microservices with RabbitMQ and Valkey for large multi-team systems, while `ARCHITECTURE_AND_SOLID_RULES.md` and `ANUBHAB_PORTFOLIO_ANTIGRAVITY_SPEC.md` instruct choosing a modular monolith when independent deployment and scaling are not justified.

## Decision

Implement the backend as a **NestJS modular monolith** with clean bounded modules (`auth`, `profile`, `experience`, `skill`, `project`, `education`, `certification`, `site-settings`, `asset`, `contact`, `audit-log`, `portfolio`, `health`) and inward dependency separation. Do not deploy RabbitMQ, Kafka, or Valkey at launch.

## Alternatives considered

- Microservices split by domain: rejected due to unnecessary operational overhead, distributed auth/CORS complexity, and poor fit for free/low-cost hosting.

## Consequences

- Simple local setup, single deployable API, zero network hops between modules.
- Strict module exports and DTO boundaries keep future extraction straightforward if requirements change.
