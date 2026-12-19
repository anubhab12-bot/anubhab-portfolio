# Domain and DNS Strategy (₹0 Only)

## Primary Strategy — Option A: Provider-Issued Subdomain (Recommended)

- **Frontend (Public Portfolio + `/admin`):** `https://<project-name>.pages.dev` (Cloudflare Pages)
- **Backend API (internal origin behind proxy):** `https://<service-name>.onrender.com` (Render Free) or `https://<service>.up.railway.app` (Railway Free)
- **Why proxy `/api/*` via Cloudflare Pages Functions?**
  - Keeps **both** the public site and `/api/v1/*` on the exact same origin (`https://<project-name>.pages.dev`).
  - Admin session cookies remain **first-party `HttpOnly; Secure; SameSite=Lax`** — no third-party cookie blocking in Safari, Brave, or Incognito.
  - Simplifies CORS allow-list to one exact origin.
- **Cost:** ₹0 / $0 forever. No renewal, no registrar, no DNS changes.
- **TLS/HTTPS:** Provisioned and auto-renewed by Cloudflare.

## Optional Future Strategy — Option B: Free Delegated Subdomain

Never registered automatically. If you later want a shorter name:

1. Check availability manually on **isroot.in** (`https://isroot.in/`) — 1 subdomain free by default, **365-day manual renewal**.
2. Confirm the hosting provider accepts the subdomain and issues TLS before creating DNS records.
3. Wait for explicit owner approval before modifying any DNS records.

## Prohibited Actions

- Do **not** purchase `.com`, `.in`, or any paid domain.
- Do **not** modify DNS records without explicit owner approval.
