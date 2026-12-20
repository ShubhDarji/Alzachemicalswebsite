# Alza Chemicals v2 build brief (shared by all agents)

## Product
Lead-generation website for Alza Chemicals, a chemical MANUFACTURER in Gujarat, India. B2B. The site never sells or delivers: its only job is to collect leads, and sales happen offline by phone.
- Main focus Gujarat, also serves all India. English only.
- Three product groups: laboratory and teaching chemicals; water treatment chemicals; detergent and cleaning chemicals.
- Pack sizes: small lab packs (100 g to 5 L), cans and bags (20 to 50 kg/L), drums and IBCs (200 L, 1,000 L). No tankers. No delivery, COA or SDS content.
- The main conversion: a form (name, phone, email, company, city, all required) that unlocks the brochure PDF. Also a floating WhatsApp button and click-to-call everywhere.
- Stock or placeholder images at launch; admin swaps in real photos later. Logo: `public/logo.svg` (full) and `public/logo-mark.svg` (header). Brand: navy #2b2d7c, red #d62828, Oswald headings, Lato body.
- The home hero is a full-width carousel managed in admin (Site content, Hero carousel).

## Stack (Next.js 16.3 App Router, React 19.3, TypeScript strict)
- This Next.js has breaking changes vs older versions. Before using an API, check `node_modules/next/dist/docs/`. Notes: `params`/`searchParams` are Promises; `cookies()` is async; `middleware` is now `proxy`; Server Actions are fine.
- DB: Postgres on Neon (pooled connection string in `DATABASE_URL`), via drizzle-orm + postgres.js with `prepare: false`. Local development uses a local Postgres. Schema: `src/db/schema.ts`; tables and seed data are created on first start inside an advisory-locked transaction. Always `await ready()` (from `@/db`) before queries (the helpers in `src/lib/data.ts` already do). Search uses ILIKE; unique violations are SQLSTATE 23505.
- Read helpers: `src/lib/data.ts` (getSettings, saveSettings, getCategories, getProducts, getProductBySlug, getCategoryBySlug, getIndustries, getIndustryBySlug, slugify).
- Site-wide editable content: `src/lib/site-settings.ts` (SiteSettings type).
- Auth: `src/lib/auth.ts` (verifyLogin, startSession, endSession, getUser, requireUser, requireAdmin, hashPassword, rateLimited). Roles: `admin` (everything) and `sales` (leads only).
- Files (images and PDF): `src/lib/storage.ts` (sniff, saveFile, isOwnFileUrl). Uploads go to Cloudinary when `CLOUDINARY_URL` is set (images with f_auto,q_auto; PDFs as raw files). In development without it, files go to ./data/files and are served by `GET /api/files/[name]`. Production refuses uploads without Cloudinary.
- Email: lead alerts via Nodemailer over SMTP (`src/lib/lead-alert.ts`). Without SMTP settings, alerts are logged only.
- Images: use plain `<img>` (URLs are Cloudinary https URLs, `/api/files/...` in local development, or empty). Empty image means a tasteful CSS placeholder, never a broken image.
- No Tailwind. Plain CSS. Do not add UI libraries.

## Cross-agent contracts (do not change these without saying so)
- `src/components/LeadProvider.tsx` exports:
  - `LeadProvider` (client) wraps the app in `src/app/layout.tsx`.
  - `LeadButton` (client): props `{ source: string; interest?: string; className?: string; children }`. On click it opens the brochure form modal.
  - `useLead()` returns `{ open(opts: { source: string; interest?: string }) }`.
- `src/components/ContactFloat.tsx` (LEADS agent) is a floating WhatsApp + call button. Props `{ phone: string; whatsapp: string }`.
- `POST /api/leads` (LEADS agent) takes JSON `{ name, phone, email, company, city, interest?, message?, source, website(honeypot) }` and returns `{ ok: true, brochureUrl }` or `{ ok: false, errors }`.
- Admin lives under `/admin` (ADMIN agent). The public site never links to it.
- CSS: the SITE agent owns `src/app/globals.css` (design tokens as CSS variables: `--brand`, `--brand-dark`, `--accent`, `--ink`, `--muted`, `--line`, `--bg-soft`, `--radius`). The LEADS agent puts its styles in `src/components/leads.css`, imported by LeadProvider. The ADMIN agent puts its styles in `src/app/admin/admin.css`, imported by the admin layout.

## Quality bar
Pixel-careful, professional B2B look. Mobile first. Accessible: labels, focus states, contrast, keyboard. No em dashes in any text. Validate all input server side. Every admin route and action checks auth on the server.
