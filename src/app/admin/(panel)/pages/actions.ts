'use server';
import { eq } from 'drizzle-orm';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/auth';
import { db, ready, schema } from '@/db';
import { RESERVED, SLUG_RE } from '@/lib/pages';
import { slugify } from '@/lib/data';
import { isUniqueError } from '../../_lib/util';

type State = { ok: boolean; message: string } | null;

export async function createPageAction(_: State, fd: FormData): Promise<State> {
  await requireAdmin();
  const title = String(fd.get('title') ?? '').trim();
  const slug = slugify(String(fd.get('slug') ?? '') || title);
  if (!title) return { ok: false, message: 'Enter a page title.' };
  if (!SLUG_RE.test(slug) || slug.length > 80) return { ok: false, message: 'The web address can use only lowercase letters, numbers and dashes.' };
  if (RESERVED.has(slug) || slug === 'home') return { ok: false, message: `"/${slug}" is already used by the site. Choose another address.` };
  await ready();
  try {
    await db.insert(schema.pages).values({ slug, title, updatedAt: new Date().toISOString() });
  } catch (e) {
    if (isUniqueError(e)) return { ok: false, message: 'A page with that address already exists.' };
    throw e;
  }
  redirect(`/admin/editor/${slug}`);
}

export async function unpublishPageAction(slug: string) {
  await requireAdmin();
  await ready();
  await db.update(schema.pages).set({ published: '', updatedAt: new Date().toISOString() }).where(eq(schema.pages.slug, slug));
  revalidatePath('/admin/pages');
}

export async function deletePageAction(slug: string) {
  await requireAdmin();
  if (slug === 'home') return;
  await ready();
  await db.delete(schema.pages).where(eq(schema.pages.slug, slug));
  revalidatePath('/admin/pages');
}
