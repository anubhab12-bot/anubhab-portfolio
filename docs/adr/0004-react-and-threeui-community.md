# ADR-0004: React + Vite and ThreeUI Community (MIT)

- Status: Accepted
- Date: 2026-12-19
- Owners: Anubhab Nandi

## Context

The owner requested using free ThreeUI Community components while also knowing Angular and React.

## Decision

Use **React 19 + TypeScript + Vite** with **`@designcodeio/threeui` v1.2.0** (MIT-licensed Community edition) for selective 3D/shader hero visuals, lazy-loaded behind `ErrorBoundary` + `Suspense` with static fallbacks for `prefers-reduced-motion` and non-WebGL environments.

## Alternatives considered

- Angular: rejected because `@designcodeio/threeui` is published as a React component library requiring full adaptation/reimplementation for Angular.

## Consequences

- Direct, license-clean reuse of Community 3D components while keeping all portfolio content semantic HTML/CSS for accessibility and SEO.
- Zero Pro/Beta or account-gated components included.
