'use server';
import { eq } from 'drizzle-orm';
import bcrypt from 'bcryptjs';
import QRCode from 'qrcode';
import { z } from 'zod';
import { db, ready, schema } from '@/db';
import { checkTotp, endAllSessions, hashPassword, rateLimited, requireUser, startSession, weakPassword } from '@/lib/auth';
import { newSecret, otpauthUrl, verifyTotp } from '@/lib/totp';
import type { FormState } from '../../_lib/util';

async function me() {
  const u = await requireUser();
  await ready();
  const row = await db.query.users.findFirst({ where: eq(schema.users.id, u.id) });
  if (!row) throw new Error('User not found');
  return row;
}

const pwSchema = z.object({ current: z.string().min(1).max(200), next: z.string().max(200), confirm: z.string().max(200) });

export async function changePassword(_prev: FormState, fd: FormData): Promise<FormState> {
  const u = await me();
  if (await rateLimited(`pw-change:${u.id}`, 10, 15 * 60 * 1000)) return { ok: false, message: 'Too many attempts. Please wait 15 minutes.' };
  const p = pwSchema.safeParse({ current: String(fd.get('current') ?? ''), next: String(fd.get('next') ?? ''), confirm: String(fd.get('confirm') ?? '') });
  if (!p.success) return { ok: false, message: 'Please fill in all three fields.' };
  if (!(await bcrypt.compare(p.data.current, u.passwordHash))) return { ok: false, message: 'Your current password is wrong.' };
  if (p.data.next !== p.data.confirm) return { ok: false, message: 'The two new passwords do not match.' };
  if (weakPassword(p.data.next)) return { ok: false, message: 'Use at least 12 characters, and not the setup password. A short sentence works well.' };
  if (p.data.next === p.data.current) return { ok: false, message: 'The new password must be different.' };
  await db.update(schema.users).set({ passwordHash: await hashPassword(p.data.next) }).where(eq(schema.users.id, u.id));
  // Sign out every other device, keep this one signed in.
  await endAllSessions(u.id);
  await startSession(u.id);
  return { ok: true, message: 'Password changed. Other devices have been signed out.' };
}

export type SetupState = { secret: string; qr: string } | null;

/** Step 1: make a secret and its QR code. Nothing is saved until the user proves the app works. */
export async function startTwoFactor(): Promise<SetupState> {
  const u = await me();
  if (u.totpSecret) return null;
  const secret = newSecret();
  const qr = await QRCode.toString(otpauthUrl(secret, u.email), { type: 'svg', margin: 1, width: 200 });
  return { secret, qr };
}

/** Step 2: save the secret only if a code from it checks out. */
export async function confirmTwoFactor(secret: string, code: string): Promise<{ ok: boolean; message: string }> {
  const u = await me();
  if (await rateLimited(`2fa-setup:${u.id}`, 10, 15 * 60 * 1000)) return { ok: false, message: 'Too many attempts. Please wait 15 minutes.' };
  if (!/^[A-Z2-7]{32}$/.test(secret)) return { ok: false, message: 'Setup expired. Start again.' };
  const step = verifyTotp(secret, code);
  if (step === null) return { ok: false, message: 'That code did not match. Check the time on your phone is set automatically, then try the newest code.' };
  await db.update(schema.users).set({ totpSecret: secret, totpLastStep: step }).where(eq(schema.users.id, u.id));
  return { ok: true, message: 'Two-factor sign-in is on. You will need your phone each time you sign in.' };
}

export async function disableTwoFactor(_prev: FormState, fd: FormData): Promise<FormState> {
  const u = await me();
  if (await rateLimited(`2fa-off:${u.id}`, 10, 15 * 60 * 1000)) return { ok: false, message: 'Too many attempts. Please wait 15 minutes.' };
  if (!(await bcrypt.compare(String(fd.get('current') ?? ''), u.passwordHash))) return { ok: false, message: 'Your password is wrong.' };
  if (!(await checkTotp(u.id, String(fd.get('code') ?? '')))) return { ok: false, message: 'That code is wrong or already used.' };
  await db.update(schema.users).set({ totpSecret: '', totpLastStep: 0 }).where(eq(schema.users.id, u.id));
  return { ok: true, message: 'Two-factor sign-in is off.' };
}
