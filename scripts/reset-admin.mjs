#!/usr/bin/env node
/**
 * Sets the admin login to ADMIN_EMAIL / ADMIN_PASSWORD from .env (or the shell), on the database in DATABASE_URL.
 * Use it when you lost the password, or changed ADMIN_* in Vercel after the site had already created the admin
 * (the site only creates the first admin once, so later changes to those variables do nothing on their own).
 *
 *   npm run reset:admin
 *
 * Creates the account if it is missing, otherwise sets a new password, makes it an active admin, turns off
 * two-factor sign-in and signs it out everywhere. Prints no secrets.
 */
import postgres from 'postgres';
import bcrypt from 'bcryptjs';

const url = process.env.DATABASE_URL;
const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
const pass = process.env.ADMIN_PASSWORD || '';
if (!url) { console.error('DATABASE_URL is not set.'); process.exit(1); }
if (!email.includes('@')) { console.error('ADMIN_EMAIL is not set.'); process.exit(1); }
if (pass.length < 12) { console.error('ADMIN_PASSWORD must be at least 12 characters.'); process.exit(1); }

const isLocal = ['localhost', '127.0.0.1', '[::1]'].includes(new URL(url).hostname);
const sql = postgres(url, { ssl: isLocal ? false : 'require', prepare: false, max: 1, onnotice: () => {} });

try {
  const hash = await bcrypt.hash(pass, 12);
  const now = new Date().toISOString();
  const [u] = await sql`
    INSERT INTO users (email, name, password_hash, role, active, created_at)
    VALUES (${email}, 'Owner', ${hash}, 'admin', TRUE, ${now})
    ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash, role = 'admin', active = TRUE,
      totp_secret = '', totp_last_step = 0
    RETURNING id, (xmax = 0) AS created`;
  await sql`DELETE FROM sessions WHERE user_id = ${u.id}`;
  console.log(`${u.created ? 'Created' : 'Reset'} admin ${email} on ${new URL(url).hostname}. Sign in with the password from ADMIN_PASSWORD.`);
} catch (e) {
  console.error(e instanceof Error ? e.message : e);
  process.exitCode = 1;
} finally {
  await sql.end();
}
