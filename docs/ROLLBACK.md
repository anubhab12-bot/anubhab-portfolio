# Rollback & Database Backup Runbook

## Application Rollback

1. Identify the last known-good release tag on `release` (e.g., `v1.0.0`).
2. On your hosting provider (Cloudflare Pages / Render), roll back to the previous deployment artifact or redeploy the tagged commit.
3. Confirm `GET /health/live` and `GET /health/ready` return `200`.
4. Verify `/` loads published portfolio data and `/admin/login` functions.
5. Fix the defect on a `hotfix/*` branch from `release`, open a PR with regression tests, and forward-port to `dev`.

## Manual MongoDB Backup & Restore (Required on Atlas M0)

```bash
# Backup (never commit .archive files; store encrypted off-site)
mongodump --uri="$MONGODB_URI" --archive=backups/portfolio-$(date +%Y%m%d).archive --gzip

# Restore into target environment (verify URI carefully before running)
mongorestore --uri="$TARGET_MONGODB_URI" --archive=backups/portfolio-YYYYMMDD.archive --gzip --drop
```

> **Caution:** Never run `--drop` against production without explicit owner approval and a verified copy of the latest backup.
