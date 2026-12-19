## Summary

- Describe what changed and why.

## Target Branch & Promotion Check

- [ ] PR targets `dev` (for feature/bugfix/chore/docs) OR follows exact promotion order `dev -> test -> uat -> release`.
- [ ] No direct push or force push to protected branches.

## Validation

- [ ] `pnpm lint`
- [ ] `pnpm typecheck`
- [ ] `pnpm test`
- [ ] `pnpm test:e2e`
- [ ] `pnpm build`

## Security & Privacy Checklist

- [ ] No secrets, `.env` files, or credentials committed.
- [ ] No draft or private owner fields exposed via public endpoints.
- [ ] No invented personal facts, dates, or metrics published.

## Risk & Rollback Plan

- Describe any schema/index impact, compatibility risk, or rollback steps.
