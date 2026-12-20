# Alza Chemicals website

Multi-page lead-generation site for Alza Chemicals, with an admin panel and a small lead CRM. See `BUILD_BRIEF.md` for the product rules and code conventions.

- **Public site:** home (full-width hero carousel), products, a page per product and category, industries, about, contact. A form (name, phone, email, company, city) unlocks the brochure PDF. Floating WhatsApp and call buttons.
- **Admin (`/admin`):** a login per person (admin and sales roles), leads CRM (status, assignee, follow-up date, notes, CSV export), products, categories, industries, site content, hero slides, brochure upload, users.

## Stack
Next.js 16 (App Router). Postgres on **Neon** via Drizzle and postgres.js. Uploads on **Cloudinary**. Lead alert emails via **Nodemailer** (SMTP).

## Run locally
```bash
npm install
cp .env.example .env   # fill it in, see below
npm run dev            # http://localhost:3000, admin at /admin
```
Tables and starter content are created automatically on first start. For a local database: `createdb alza`, then `DATABASE_URL=postgresql://localhost:5432/alza`.

## Environment variables
| Variable | Needed | What it is |
| --- | --- | --- |
| `DATABASE_URL` | always | Neon **pooled** connection string (the host contains `-pooler`), or a local Postgres URL. |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | production | The first admin login, created only when there are no users yet. |
| `CLOUDINARY_URL` | production | `cloudinary://<api_key>:<api_secret>@<cloud_name>` from the Cloudinary dashboard. Without it, development saves uploads to `./data/files`; production refuses uploads. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | for emails | Nodemailer SMTP. Gmail: `smtp.gmail.com`, port 465, an App Password. Each lead sends two emails: an alert to the addresses in Site content > lead alert emails, and a thank-you to the customer with the brochure attached (PDF up to 10 MB; bigger ones go as a link). Without SMTP, leads are only logged. |
| `SITE_URL` | production | Public URL, used in the sitemap and in email links. |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | recommended | Cloudflare Turnstile bot check on the lead form. Off when empty. |
| `TRUSTED_IP_HEADER` | behind Cloudflare | Header with the visitor's real IP, for rate limits. Default `x-real-ip` (Vercel); use `cf-connecting-ip` behind Cloudflare. |

Never commit `.env`.

## Checks
```bash
npm run lint && npx tsc --noEmit && npm run build
```

## Going live (Vercel)
1. Push the code to the GitHub repository, then import it in Vercel. The framework is detected as Next.js; no build settings are needed.
2. In Vercel > Settings > Environment Variables, add every variable above for Production. Use the Neon **pooled** URL and the real domain for `SITE_URL`.
3. Pick a function region close to the Neon database (Settings > Functions), for example Mumbai if Neon is in `ap-south-1`.
4. Deploy a Preview first. Test it: send a lead, check both emails arrive, sign in to `/admin`, and edit and publish a page.
5. Add the domain in Vercel > Domains, then follow the Cloudflare and other steps in [SECURITY.md](SECURITY.md).
6. After going live: change the admin password, turn on two-factor sign-in, upload the brochure, and replace the placeholder phone, email and address in Site content.

## Known limits
- Changing `CLOUDINARY_URL` to a different cloud makes images uploaded to the old cloud fail validation when their page is next saved.
