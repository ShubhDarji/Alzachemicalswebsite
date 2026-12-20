'use server';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { checkTotp, endSession, rateLimited, startSession, verifyLogin, weakPassword } from '@/lib/auth';
import { clientIp } from '@/lib/client-ip';

type State = { ok: boolean; message: string; needCode?: boolean } | null;

const schema = z.object({ email: z.string().trim().toLowerCase().min(3).max(200), password: z.string().min(1).max(200), code: z.string().max(10) });
const WINDOW = 15 * 60 * 1000;

export async function loginAction(_prev: State, fd: FormData): Promise<State> {
  const parsed = schema.safeParse({ email: fd.get('email'), password: fd.get('password'), code: String(fd.get('code') ?? '') });
  // Limit by IP (one attacker) and by account (many IPs guessing one password).
  const ipHit = await rateLimited(`admin-login:ip:${await clientIp()}`, 10, WINDOW);
  const acctHit = parsed.success && (await rateLimited(`admin-login:acct:${parsed.data.email}`, 10, WINDOW));
  if (ipHit || acctHit) return { ok: false, message: 'Too many attempts. Please wait 15 minutes and try again.' };
  if (!parsed.success) return { ok: false, message: 'Wrong email or password' };

  const user = await verifyLogin(parsed.data.email, parsed.data.password);
  if (!user) return { ok: false, message: 'Wrong email or password' };
  if (user.totp) {
    if (!parsed.data.code) return { ok: false, needCode: true, message: '' };
    if (!(await checkTotp(user.id, parsed.data.code))) return { ok: false, needCode: true, message: 'That code is wrong or already used. Enter the current code from your app.' };
  }
  await startSession(user.id);
  if (weakPassword(parsed.data.password)) redirect('/admin/account?weak=1');
  redirect('/admin/leads');
}

export async function logoutAction() {
  await endSession();
  redirect('/admin/login');
}
