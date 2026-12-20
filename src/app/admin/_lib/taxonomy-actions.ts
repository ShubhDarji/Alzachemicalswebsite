'use server';
import { and, eq, ne, sql } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { db, ready, schema } from '@/db';
import { requireAdmin } from '@/lib/auth';
import { slugify } from '@/lib/data';
import { fileUrl, isUniqueError, sortField, str, zodErrors, type FormState } from './util';

export type Kind = 'categories' | 'industries';

const base = z.object({
  name: z.string().min(2, 'needs at least 2 characters').max(120, 'is too long'),
  slug: z.string().max(80, 'is too long').regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'use lowercase letters, numbers and dashes'),
  summary: z.string().max(400, 'is too long (400 max)'),
  description: z.string().max(10000, 'is too long'),
  image: fileUrl,
  sort: sortField,
});
const labels = { name: 'Name', slug: 'Slug', summary: 'Summary', description: 'Description', image: 'Image', sort: 'Sort order' };

function table(kind: Kind) {
  if (kind !== 'categories' && kind !== 'industries') throw new Error('Bad kind');
  return kind === 'categories' ? schema.categories : schema.industries;
}

export async function saveTaxonomy(kind: Kind, id: number | null, _prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  await ready();
  const t = table(kind);
  const name = str(fd, 'name');
  const parsed = base.safeParse({
    name, slug: slugify(str(fd, 'slug') || name), summary: str(fd, 'summary'), description: str(fd, 'description'),
    image: str(fd, 'image'), sort: str(fd, 'sort') || '0',
  });
  if (!parsed.success) return zodErrors(parsed.error, labels);
  const { description, ...rest } = parsed.data;
  const values = kind === 'industries' ? { ...rest, description } : rest;

  const [clash] = await db.select({ name: t.name }).from(t)
    .where(id ? and(eq(t.slug, rest.slug), ne(t.id, id)) : eq(t.slug, rest.slug)).limit(1);
  if (clash) return { ok: false, message: `The slug "${rest.slug}" is already used by "${clash.name}". Choose another.` };

  let newId = id;
  try {
    if (id) {
      const res = await db.update(t).set(values).where(eq(t.id, id));
      if (res.count === 0) return { ok: false, message: 'This item no longer exists.' };
    } else {
      const [row] = await db.insert(t).values(values).returning({ id: t.id });
      newId = row.id;
    }
  } catch (e) {
    if (isUniqueError(e)) return { ok: false, message: 'That slug is already in use. Choose another.' };
    throw e;
  }
  revalidatePath(`/admin/${kind}`);
  revalidatePath('/', 'layout');
  if (!id) redirect(`/admin/${kind}/${newId}?created=1`);
  return { ok: true, message: 'Saved.' };
}

export async function deleteTaxonomy(kind: Kind, id: number) {
  await requireAdmin();
  await ready();
  const t = table(kind);
  if (kind === 'categories') {
    const [r] = await db.select({ n: sql<number>`count(*)` }).from(schema.products).where(eq(schema.products.categoryId, id));
    if (Number(r?.n ?? 0) > 0) redirect(`/admin/categories/${id}?blocked=${Number(r.n)}`);
  }
  await db.delete(t).where(eq(t.id, id));
  revalidatePath(`/admin/${kind}`);
  revalidatePath('/', 'layout');
  redirect(`/admin/${kind}?deleted=1`);
}
