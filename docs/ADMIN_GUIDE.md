# Owner Admin Guide

## First-Time Setup

1. Start MongoDB (`docker compose up -d` locally, or configure `MONGODB_URI` for Atlas).
2. Provision the **single owner account**:
   ```bash
   pnpm seed:owner
   ```
   This prompts securely for email and password (minimum 12 characters). It refuses to create a second owner account.
3. Optional — populate initial draft records strictly from your project brief (nothing is published automatically):
   ```bash
   pnpm seed:drafts
   ```

## Managing Content (`/admin`)

1. Sign in at `/admin/login`.
2. Review **Overview** for counts of Published (`P`) vs Draft (`D`) items.
3. Edit **Profile & About** first:
   - Verify your PwC role, dates, summary, and add email/LinkedIn/GitHub only if desired.
   - Toggle **Public / Private** per field (`email`, `phone`, `location`, `availability`, social links). Private fields are never returned by public APIs.
4. Review **Skills**, **Experience**, **Projects** (including `SelfAiSeven` draft), **Education**, and **Certifications**.
   - Use **Edit** to update fields.
   - Use **↑ / ↓** arrows to control display order.
   - Use **Preview Public** in the sidebar to see how drafts + published items look together.
   - Click **Publish** only when verified. Use **Unpublish** or **Archive** anytime to remove from public view.
5. Use **Media Library** to upload JPG, PNG, WebP images or a PDF resume. Keep files **Private** until approved for public display.
6. Use **Site Settings** to reorder or hide entire sections, switch the accent theme (`cyan` / `blue` / `violet` / `emerald`), edit SEO metadata, or enable/disable the visitor contact form.
7. Use **Security** to change your password (this immediately rotates your session and logs out all other sessions).
