# Rollback, Backup & Secret Rotation Guide

## Application Rollback

- **Cloudflare Pages (Frontend):** Dashboard → Deployments → select previous successful deployment → **Rollback to this deployment** (instant, ₹0).
- **Render / Railway (Backend):** Dashboard → Deploys/Events → redeploy previous known-good commit/image tag on `release`.
- **Git:** Never force-push `release`. Create a `hotfix/*` branch from `release`, open a PR with regression tests, and forward-port to `dev`.

## MongoDB Atlas M0 Manual Backup (Required — M0 Has No Auto-Backups)

```bash
# Export compressed archive (store securely off-site; NEVER commit to Git)
mongodump --uri="$MONGODB_URI" --archive=backups/portfolio-$(date +%Y%m%d).archive --gzip

# Restore into a target DB (double-check URI first!)
mongorestore --uri="$TARGET_MONGODB_URI" --archive=backups/portfolio-YYYYMMDD.archive --gzip --drop
```

## Secret Rotation

- **`SESSION_SECRET`:** Generate a new 32+ byte secret and update on the API host. This immediately invalidates existing CSRF derivations — owner signs in again at `/admin/login`.
- **Owner Password:** Use **Admin → Security → Change Owner Password** (rotates session and revokes all other active sessions automatically).
- **MongoDB Password:** Rotate inside MongoDB Atlas → Database Access, update `MONGODB_URI` on the API host, and verify `GET /health/ready` returns `200`.

## Ephemeral Filesystem Reminder

On Render Free and Railway Free, local disk uploads are **ephemeral** and wiped on redeploy/restart/sleep. Do not rely on local disk storage in production for files you cannot afford to lose; use optimized static assets or a free persistent media host (e.g., Cloudinary Free with PDF delivery enabled if hosting resume PDFs).
