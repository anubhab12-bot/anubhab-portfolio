# Free-Tier Infrastructure Evaluation

- **Evaluation Date:** 2026-12-19
- **Discovery Catalogue:** `%USERPROFILE%\.gemini\standards\free-for-dev\README.md`
- **Approval Status:** Pending owner decision before external account setup / deployment

## Provider Comparison (Verified Against Official Pricing Docs)

| Provider              | Category                | Free Allowance                                                     | Limitations / Card Requirement                                   | Paid Entry Cost                                        | Official Pricing URL                                       |
| --------------------- | ----------------------- | ------------------------------------------------------------------ | ---------------------------------------------------------------- | ------------------------------------------------------ | ---------------------------------------------------------- |
| **Cloudflare Pages**  | Frontend SPA Hosting    | Unlimited static requests/bandwidth, 500 builds/mo, free SSL       | Permanent free tier; commercial use allowed; 20,000 files/deploy | $0 static SPA (Workers Paid $5/mo if Functions scaled) | https://developers.cloudflare.com/pages/                   |
| **Vercel (Hobby)**    | Frontend Alternative    | 100 GB bandwidth, 1M edge req/mo, free SSL                         | **Personal/non-commercial use only** per ToS                     | Pro $20/seat/mo                                        | https://vercel.com/pricing                                 |
| **Render (Free Web)** | Backend (NestJS/Docker) | 750 hrs/mo, 512 MB RAM, 5 GB BW                                    | **Sleeps after 15 min idle**; ~30–60s NestJS cold start          | Starter $7/mo (always-on)                              | https://render.com/pricing                                 |
| **MongoDB Atlas M0**  | Database                | 512 MB (data + indexes), 3-node replica set, 500 conns             | **No automated backups**; **pauses after 30 days idle**; no card | Flex ($8–$30/mo cap, 5 GB) or M10 (~$56+/mo)           | https://www.mongodb.com/pricing                            |
| **Cloudinary Free**   | Media Storage           | 25 credits/mo (1 credit = 1 GB storage, 1 GB BW, or 1k transforms) | Shared pool; **no credit card required**                         | Plus ~$89–$99/mo                                       | https://cloudinary.com/pricing                             |
| **Cloudflare R2**     | Object Storage (S3)     | 10 GB storage, 1M Class A, 10M Class B, $0 egress                  | **Credit card REQUIRED** on file even for free tier              | $0.015/GB-mo standard beyond free                      | https://www.cloudflare.com/developer-platform/products/r2/ |
| **GitHub Actions**    | CI/CD                   | Public repos free; private repos 2,000 mins/mo free                | Standard runner limits                                           | Usage-based beyond quota                               | https://github.com/pricing                                 |
| **Custom Domain**     | DNS / Domain            | **Not free** (subdomains are free)                                 | Annual registration + renewal charges apply                      | Registrar quote (typical ~$8–$15/yr)                   | Registrar pricing                                          |

## Options Summary

- **Option A — Zero-Cost Launch ($0/mo, provider subdomains):** Cloudflare Pages + Render Free + MongoDB Atlas M0 (manual `mongodump` backups) + Cloudinary Free (no credit card). Trade-off: 30–60s cold start when API wakes from idle.
- **Option B — Low-Cost Reliable Production (~$7/mo + optional domain):** Upgrade API to Render Starter ($7/mo always-on); keep Cloudflare Pages ($0), Atlas M0 ($0), Cloudinary/R2 ($0).
- **Option C — Scalable Production (~$15–$37/mo + domain):** Always-on container API + Atlas Flex ($8–$30/mo) + Cloudflare R2 + scheduled encrypted backups.

## Risks & Notes

- Atlas M0 does **not** include automated snapshots; run scheduled `mongodump` exports stored securely off-site.
- Re-verify pricing pages immediately before provisioning any external service.
