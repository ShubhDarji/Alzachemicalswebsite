'use server';
import { eq } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { db, ready, schema } from '@/db';
import { hashPassword, requireAdmin } from '@/lib/auth';
import { isUniqueError, str, zodErrors, type FormState } from '../../_lib/util';

const password = z.string().min(10, 'must be at least 10 characters').max(200, 'is too long');
const role = z.enum(['admin', 'sales'], 'pick a role');

const createSchema = z.object({
  name: z.string().min(2, 'needs at least 2 characters').max(80, 'is too long'),
  email: z.email('is not a valid email').max(200),
  role,
  password,
});

export async function createUser(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  await ready();
  const parsed = createSchema.safeParse({
    name: str(fd, 'name'), email: str(fd, 'email').toLowerCase(), role: str(fd, 'role'), password: String(fd.get('password') ?? ''),
  });
  if (!parsed.success) return zodErrors(parsed.error, { name: 'Name', email: 'Email', role: 'Role', password: 'Temporary password' });
  const d = parsed.data;
  if (await db.query.users.findFirst({ where: eq(schema.users.email, d.email) })) return { ok: false, message: 'A user with this email already exists.' };
  try {
    await db.insert(schema.users).values({
      name: d.name, email: d.email, role: d.role, passwordHash: await hashPassword(d.password), active: true, createdAt: new Date().toISOString(),
    });
  } catch (e) {
    if (isUniqueError(e)) return { ok: false, message: 'A user with this email already exists.' };
    throw e;
  }
  revalidatePath('/admin/users');
  return { ok: true, message: `User created. Share the temporary password with ${d.name} privately.` };
}

export async function updateUser(id: number, _prev: FormState, fd: FormData): Promise<FormState> {
  const me = await requireAdmin();
  await ready();
  const parsed = z.object({ role, active: z.boolean() }).safeParse({ role: str(fd, 'role'), active: fd.get('active') === 'on' });
  if (!parsed.success) return zodErrors(parsed.error, { role: 'Role', active: 'Active' });
  const { role: r, active } = parsed.data;
  if (id === me.id && (r !== 'admin' || !active)) return { ok: false, message: 'You cannot deactivate or demote yourself. Ask another admin.' };
  const res = await db.update(schema.users).set({ role: r, active }).where(eq(schema.users.id, id));
  if (res.count === 0) return { ok: false, message: 'This user no longer exists.' };
  if (!active) await db.delete(schema.sessions).where(eq(schema.sessions.userId, id));
  revalidatePath('/admin/users');
  return { ok: true, message: 'Saved.' };
}

export async function resetPassword(id: number, _prev: FormState, fd: FormData): Promise<FormState> {
  const me = await requireAdmin();
  await ready();
  const parsed = password.safeParse(String(fd.get('password') ?? ''));
  if (!parsed.success) return { ok: false, message: `Password ${parsed.error.issues[0]?.message ?? 'is not valid'}.` };
  const res = await db.update(schema.users).set({ passwordHash: await hashPassword(parsed.data) }).where(eq(schema.users.id, id));
  if (res.count === 0) return { ok: false, message: 'This user no longer exists.' };
  // Sign the user out everywhere, except the admin's own current session when resetting their own password.
  if (id !== me.id) await db.delete(schema.sessions).where(eq(schema.sessions.userId, id));
  return { ok: true, message: 'Password reset. Share it privately.' };
}

/** For a lost phone: turns off another user's two-factor sign-in and signs them out. */
export async function resetTwoFactor(id: number): Promise<void> {
  const me = await requireAdmin();
  if (id === me.id) return; // Your own: use My account, which asks for a code.
  await ready();
  await db.update(schema.users).set({ totpSecret: '', totpLastStep: 0 }).where(eq(schema.users.id, id));
  await db.delete(schema.sessions).where(eq(schema.sessions.userId, id));
  revalidatePath('/admin/users');
}
