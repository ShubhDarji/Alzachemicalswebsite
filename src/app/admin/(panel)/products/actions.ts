'use server';
import { and, eq, ne } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { db, ready, schema } from '@/db';
import { requireAdmin } from '@/lib/auth';
import { slugify } from '@/lib/data';
import { fileUrl, isUniqueError, sortField, str, zodErrors, type FormState } from '../../_lib/util';

const productSchema = z.object({
  name: z.string().min(2, 'needs at least 2 characters').max(120, 'is too long'),
  slug: z.string().max(80, 'is too long').regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'use lowercase letters, numbers and dashes'),
  categoryId: z.coerce.number().int().positive('pick a category'),
  summary: z.string().max(300, 'is too long (300 max)'),
  description: z.string().max(10000, 'is too long'),
  packSizes: z.string().max(400, 'is too long'),
  image: fileUrl,
  sort: sortField,
  published: z.boolean(),
});

const labels = { name: 'Name', slug: 'Slug', categoryId: 'Category', summary: 'Summary', description: 'Description', packSizes: 'Pack sizes', image: 'Image', sort: 'Sort order' };

function revalidateProducts() {
  revalidatePath('/admin/products');
  revalidatePath('/', 'layout');
}

export async function saveProduct(id: number | null, _prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  await ready();
  const name = str(fd, 'name');
  const parsed = productSchema.safeParse({
    name,
    slug: slugify(str(fd, 'slug') || name),
    categoryId: str(fd, 'categoryId'),
    summary: str(fd, 'summary'),
    description: str(fd, 'description'),
    packSizes: str(fd, 'packSizes').split(/,(?!\d{3}\b)/).map((s) => s.trim()).filter(Boolean).join(', '),
    image: str(fd, 'image'),
    sort: str(fd, 'sort') || '0',
    published: fd.get('published') === 'on',
  });
  if (!parsed.success) return zodErrors(parsed.error, labels);
  const d = parsed.data;

  const cat = await db.query.categories.findFirst({ where: eq(schema.categories.id, d.categoryId) });
  if (!cat) return { ok: false, message: 'Please pick a category.' };
  const clash = await db.query.products.findFirst({
    where: id ? and(eq(schema.products.slug, d.slug), ne(schema.products.id, id)) : eq(schema.products.slug, d.slug),
  });
  if (clash) return { ok: false, message: `The slug "${d.slug}" is already used by "${clash.name}". Choose another.` };

  let newId = id;
  try {
    if (id) {
      const res = await db.update(schema.products).set(d).where(eq(schema.products.id, id));
      if (res.count === 0) return { ok: false, message: 'This product no longer exists.' };
    } else {
      const [row] = await db.insert(schema.products).values(d).returning({ id: schema.products.id });
      newId = row.id;
    }
  } catch (e) {
    if (isUniqueError(e)) return { ok: false, message: 'That slug is already in use. Choose another.' };
    throw e;
  }
  revalidateProducts();
  if (!id) redirect(`/admin/products/${newId}?created=1`);
  revalidatePath(`/admin/products/${id}`);
  return { ok: true, message: 'Saved.' };
}

export async function deleteProduct(id: number) {
  await requireAdmin();
  await ready();
  await db.delete(schema.products).where(eq(schema.products.id, id));
  revalidateProducts();
  redirect('/admin/products?deleted=1');
}
