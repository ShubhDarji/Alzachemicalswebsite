# Security

## Built into the code

- **Passwords:** bcrypt (cost 12). Passwords under 12 characters, or the setup password, send the user to My account to change it after signing in.
- **Two-factor sign-in:** authenticator-app codes (TOTP), turned on by each user under Admin > My account. Each code works once. An admin can reset it for a user who lost their phone (Users page).
- **Sessions:** a random token in an httpOnly, SameSite=Lax cookie (Secure in production). Only its hash is stored. Changing your password signs out your other devices.
- **Rate limits** are stored in Postgres, so all server copies share one count:
  - Login: 10 tries per 15 minutes per IP, and 10 per 15 minutes per account.
  - Lead form: 5 per 10 minutes per IP.
- **Visitor IP:** read only from the header the host sets (`TRUSTED_IP_HEADER`, default `x-real-ip`).
- **Lead form:** server-side validation, length caps, a hidden honeypot field, and Cloudflare Turnstile when its keys are set.
- **Roles:** admin or sales, checked on the server for every admin page, action and API.
- **Page editor:** rejects unknown blocks, images that are not our own uploads, and links that are not site paths.
- **Uploads:** an allowlist of file types plus a size limit, stored under random names.
- **Headers on every response:**
  - Strict-Transport-Security (HSTS)
  - Content-Security-Policy: only this site, Cloudinary and Turnstile may load
  - X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy, Cross-Origin-Opener-Policy
  - No `X-Powered-By` header
- **Privacy:** a notice at `/privacy` under India's DPDP Act, linked from the form and the footer. Have a lawyer review it, including the 3-year retention period.

## Before going live (done outside the code)

1. **Admin password:** sign in, open My account, and set a long password. Then turn on two-factor sign-in, on every admin account.
2. **Secrets:** put them in the host's environment settings only. Never put them in a file in the repo; `.env` is git-ignored and has never been committed. Rotate any secret that was ever pasted into chat, email or a document: the Neon password, the Cloudinary API secret and the SMTP app password.
3. **Cloudflare in front of the domain:**
   - DNS proxied (orange cloud).
   - SSL mode Full (strict).
   - Turn on Bot Fight Mode and the free managed WAF rules.
   - Set `TRUSTED_IP_HEADER=cf-connecting-ip` on the host.
4. **Turnstile:** in Cloudflare > Turnstile, add the site and set `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY` on the host.
5. **Extra lock on `/admin` (optional):** Cloudflare Zero Trust > Access > add an application for `yourdomain/admin*`, allowing only staff emails. That puts an email-code check before the login page. It is free for up to 50 users.
6. **Backups:** in Neon > Settings, check the restore window (point-in-time restore), ideally 7 days or more. Do a test restore to a branch once.
7. **Updates:** run `npm audit` monthly. Next.js is pinned to an exact version, so upgrades are deliberate.
8. **HSTS preload:** only after the whole domain, subdomains included, is on HTTPS. Then submit it at hstspreload.org.
