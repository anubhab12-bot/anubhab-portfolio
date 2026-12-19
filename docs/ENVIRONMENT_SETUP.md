# Environment Setup Guide (Local & Zero-Cost Production)

## Local Development

```bash
cp .env.example .env
# Generate a strong random SESSION_SECRET (32+ chars):
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Fill in `.env` (never commit `.env`):

- `MONGODB_URI=mongodb://127.0.0.1:27017/anubhab_portfolio`
- `SESSION_SECRET=<generated-64-hex-chars>`
- `CORS_ALLOWED_ORIGINS=http://localhost:5173,http://127.0.0.1:5173`
- `PUBLIC_SITE_URL=http://localhost:5173`

## Production Environment Variables

### Backend API (`Render Free` or `Railway Free`)

| Variable               | Value                                                                                                                                | Secret? |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | ------- |
| `NODE_ENV`             | `production`                                                                                                                         | No      |
| `PORT`                 | `3000` (or provider-assigned `$PORT`)                                                                                                | No      |
| `MONGODB_URI`          | MongoDB Atlas M0 least-privilege connection string                                                                                   | **Yes** |
| `SESSION_SECRET`       | Fresh random 64-hex string (do not reuse local secret)                                                                               | **Yes** |
| `CORS_ALLOWED_ORIGINS` | `https://<project-name>.pages.dev`                                                                                                   | No      |
| `PUBLIC_SITE_URL`      | `https://<project-name>.pages.dev`                                                                                                   | No      |
| `COOKIE_SECURE`        | `true`                                                                                                                               | No      |
| `COOKIE_SAME_SITE`     | `lax` (when using Cloudflare Pages Functions same-origin proxy)                                                                      | No      |
| `STORAGE_PROVIDER`     | `local` _(do not rely on ephemeral disk for persistent uploads; use repo static assets/verified URLs or Cloudinary once configured)_ | No      |
| `SWAGGER_ENABLED`      | `false` (auto-disabled when `NODE_ENV=production`)                                                                                   | No      |

### Frontend (`Cloudflare Pages`)

| Variable                                     | Value                                                      | Secret? |
| -------------------------------------------- | ---------------------------------------------------------- | ------- |
| `VITE_API_BASE_URL`                          | `/api/v1`                                                  | No      |
| `API_UPSTREAM_ORIGIN` _(Pages Function env)_ | `https://<your-api-service>.onrender.com` (or Railway URL) | No      |

### One-Time Production Owner Provisioning

Run **once** from your trusted local machine pointing temporarily to the production `MONGODB_URI` (or in a one-off shell on the backend host), then immediately clear `MONGODB_URI` from your local shell history:

```bash
pnpm --filter @portfolio/api seed:owner
# Optional: seed known facts strictly as DRAFTS (nothing auto-published)
pnpm --filter @portfolio/api seed:drafts
```
