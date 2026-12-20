import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ExternalLink } from 'lucide-react';
import { eq } from 'drizzle-orm';
import { db, ready, schema } from '@/db';
import { requireAdmin } from '@/lib/auth';
import { getCategories } from '@/lib/data';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { ActionForm } from '@/components/admin/ActionForm';
import { ConfirmButton } from '@/components/admin/ConfirmButton';
import { FileField } from '@/components/admin/FileField';
import { SlugFields } from '@/components/admin/SlugFields';
import { EmptyState, Field, Flash, PageHeader, Select } from '@/components/admin/ui';
import { deleteProduct, saveProduct } from '../actions';

export const metadata: Metadata = { title: 'Product' };

export default async function ProductEditPage({
  params, searchParams,
}: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdmin();
  const { id: raw } = await params;
  const sp = await searchParams;
  const isNew = raw === 'new';
  if (!isNew && !/^\d+$/.test(raw)) notFound();
  await ready();
  const id = isNew ? null : Number(raw);
  const p = id ? await db.query.products.findFirst({ where: eq(schema.products.id, id) }) : null;
  if (id && !p) notFound();
  const cats = await getCategories();

  return (
    <div className="max-w-3xl">
      <PageHeader title={p ? p.name : 'New product'} back={{ href: '/admin/products', label: 'Back to products' }}>
        {p && p.published && (
          <a className={buttonVariants({ variant: 'ghost', className: 'no-underline' })} href={`/products/${p.slug}`} target="_blank" rel="noopener noreferrer">
            <ExternalLink aria-hidden="true" />View on site
          </a>
        )}
      </PageHeader>
      {sp.created === '1' && <Flash>Product created.</Flash>}

      {cats.length === 0 ? (
        <EmptyState title="Add a category first">
          Every product belongs to a category. <Link className="font-medium text-primary underline-offset-4 hover:underline" href="/admin/categories/new">Create a category</Link>.
        </EmptyState>
      ) : (
        <Card>
          <CardContent>
            <ActionForm action={saveProduct.bind(null, id)} submitLabel={p ? 'Save' : 'Create product'}>
              <SlugFields defaultName={p?.name ?? ''} defaultSlug={p?.slug ?? ''} basePath="/products/" />
              <Field label="Category" htmlFor="categoryId">
                <Select id="categoryId" name="categoryId" defaultValue={p ? String(p.categoryId) : String(cats[0].id)} required>
                  {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </Select>
              </Field>
              <Field label="Summary" htmlFor="summary" hint="One or two lines shown on product cards.">
                <Textarea className="bg-background" id="summary" name="summary" rows={2} maxLength={300} defaultValue={p?.summary ?? ''} />
              </Field>
              <Field label="Description" htmlFor="description">
                <Textarea className="bg-background" id="description" name="description" rows={8} maxLength={10000} defaultValue={p?.description ?? ''} />
              </Field>
              <Field label="Pack sizes" htmlFor="packSizes" hint="Separate with commas.">
                <Input className="h-10 bg-background" id="packSizes" name="packSizes" maxLength={400} defaultValue={p?.packSizes ?? ''} placeholder="500 ml, 5 L, 50 L can" />
              </Field>
              <FileField name="image" label="Image" defaultValue={p?.image ?? ''} hint="PNG, JPG, WebP or GIF up to 5 MB." />
              <div className="grid items-start gap-5 sm:grid-cols-2">
                <Field label="Sort order" htmlFor="sort" hint="Lower numbers show first.">
                  <Input className="h-10 w-36 bg-background" id="sort" name="sort" type="number" step={1} defaultValue={p?.sort ?? 0} />
                </Field>
                <div className="flex items-center gap-3 rounded-lg border bg-muted/50 px-4 py-3 sm:mt-6">
                  <Switch id="published" name="published" defaultChecked={p ? p.published : true} />
                  <Label htmlFor="published" className="font-normal">Published on the website</Label>
                </div>
              </div>
            </ActionForm>
          </CardContent>
        </Card>
      )}

      {p && (
        <Card className="mt-5 border-red-200">
          <CardHeader>
            <CardTitle className="text-base">Delete product</CardTitle>
            <CardDescription>This removes the product from the website. It cannot be undone.</CardDescription>
          </CardHeader>
          <CardContent>
            <ConfirmButton action={deleteProduct.bind(null, p.id)} confirm={`Delete "${p.name}"? This cannot be undone.`}>Delete product</ConfirmButton>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
