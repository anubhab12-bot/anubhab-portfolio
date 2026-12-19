# Contributing & Git Workflow

## Branch Model

Long-lived branches (never delete or force-push):

```text
feature/<short-description> -> dev -> test -> uat -> release (tag vX.Y.Z)
```

Short-lived branch prefixes:

- `feature/<name>`
- `bugfix/<name>`
- `hotfix/<name>` (branched from `release`, then forward-ported to `dev`)
- `chore/<name>`
- `docs/<name>`
- `refactor/<name>`

## Rules

1. Always branch new work from the latest `dev`.
2. Use Pull Requests for all merges into `dev`, `test`, `uat`, and `release`.
3. Wait for all CI checks (`lint`, `typecheck`, `test`, `test:e2e`, `build`, `audit`) to pass.
4. Use Conventional Commits (`feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`, `ci:`).
5. Never commit real `.env` files, credentials, or personal secrets.
6. Never publish unverified personal portfolio facts automatically; seed data must remain `draft`.

## Local Commands

```bash
pnpm install
docker compose up -d
pnpm --filter @portfolio/shared-types build
pnpm dev
```
