import 'server-only';
import { createHash, randomBytes } from 'crypto';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import bcrypt from 'bcryptjs';
import { and, eq, gt, lt, sql } from 'drizzle-orm';
import { db, ready, schema } from '@/db';
import { verifyTotp } from '@/lib/totp';

const COOKIE = 'alza_session';
const TTL_MS = 1000 * 60 * 60 * 24 * 7;
const sha = (s: string) => createHash('sha256').update(s).digest('hex');

export type SessionUser = { id: number; email: string; name: string; role: 'admin' | 'sales' };

/** Returns the user or null. Call `bcrypt.compare` even when the email is unknown, to keep timing flat. */
export async function verifyLogin(email: string, password: string): Promise<(SessionUser & { totp: boolean }) | null> {
  await ready();
  const u = await db.query.users.findFirst({ where: eq(schema.users.email, email.trim().toLowerCase()) });
  const ok = await bcrypt.compare(password, u?.passwordHash ?? '$2b$12$invalidinvalidinvalidinvalidinvalidinvalidinvalidinvali');
  if (!u || !ok || !u.active) return null;
  return { id: u.id, email: u.email, name: u.name, role: u.role, totp: !!u.totpSecret };
}

/** Checks a two-factor code for a user and marks it used, so the same code cannot be replayed. */
export async function checkTotp(userId: number, code: string): Promise<boolean> {
  await ready();
  const u = await db.query.users.findFirst({ where: eq(schema.users.id, userId) });
  if (!u?.totpSecret) return false;
  const step = verifyTotp(u.totpSecret, code, u.totpLastStep);
  if (step === null) return false;
  const done = await db.update(schema.users).set({ totpLastStep: step })
    .where(and(eq(schema.users.id, userId), lt(schema.users.totpLastStep, step))).returning({ id: schema.users.id });
  return done.length === 1;
}

/** Signs a user out everywhere (after a password change or reset). */
export async function endAllSessions(userId: number) {
  await ready();
  await db.delete(schema.sessions).where(eq(schema.sessions.userId, userId));
}

/** Passwords we refuse to keep: too short, or the setup placeholder. */
export const weakPassword = (p: string) => p.length < 12 || /^change-?me/i.test(p) || p === process.env.ADMIN_PASSWORD;

/** Creates a session row and sets the httpOnly cookie. Use from a Server Action or Route Handler. */
export async function startSession(userId: number) {
  await ready();
  const token = randomBytes(32).toString('base64url');
  await db.delete(schema.sessions).where(lt(schema.sessions.expiresAt, Date.now()));
  await db.insert(schema.sessions).values({ tokenHash: sha(token), userId, expiresAt: Date.now() + TTL_MS });
  (await cookies()).set(COOKIE, token, {
    httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: TTL_MS / 1000,
  });
}

export async function endSession() {
  const jar = await cookies();
  const t = jar.get(COOKIE)?.value;
  if (t) { await ready(); await db.delete(schema.sessions).where(eq(schema.sessions.tokenHash, sha(t))); }
  jar.delete(COOKIE);
}

export async function getUser(): Promise<SessionUser | null> {
  const t = (await cookies()).get(COOKIE)?.value;
  if (!t) return null;
  await ready();
  const s = await db.query.sessions.findFirst({
    where: and(eq(schema.sessions.tokenHash, sha(t)), gt(schema.sessions.expiresAt, Date.now())),
  });
  if (!s) return null;
  const u = await db.query.users.findFirst({ where: eq(schema.users.id, s.userId) });
  if (!u || !u.active) return null;
  return { id: u.id, email: u.email, name: u.name, role: u.role };
}

/** For admin pages: redirects to /admin/login when signed out. */
export async function requireUser(): Promise<SessionUser> {
  const u = await getUser();
  if (!u) redirect('/admin/login');
  return u;
}

/** For admin-only pages/actions (site content, products, users). Sales users get bounced to leads. */
export async function requireAdmin(): Promise<SessionUser> {
  const u = await requireUser();
  if (u.role !== 'admin') redirect('/admin/leads');
  return u;
}

export const hashPassword = (p: string) => bcrypt.hash(p, 12);

/**
 * Fixed-window rate limit stored in Postgres, so every server instance shares one count.
 * Returns true when the caller is over the limit. One atomic statement per call.
 */
export async function rateLimited(key: string, max: number, windowMs: number): Promise<boolean> {
  await ready();
  const now = Date.now();
  const rows = await db.execute<{ count: number }>(sql`
    INSERT INTO rate_limits (key, count, reset_at) VALUES (${key}, 1, ${now + windowMs})
    ON CONFLICT (key) DO UPDATE SET
      count = CASE WHEN rate_limits.reset_at <= ${now} THEN 1 ELSE rate_limits.count + 1 END,
      reset_at = CASE WHEN rate_limits.reset_at <= ${now} THEN EXCLUDED.reset_at ELSE rate_limits.reset_at END
    RETURNING count`);
  if (Math.random() < 0.02) await db.execute(sql`DELETE FROM rate_limits WHERE reset_at < ${now}`);
  return Number(rows[0]?.count ?? 0) > max;
}
