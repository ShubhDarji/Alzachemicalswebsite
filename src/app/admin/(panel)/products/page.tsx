import type { Metadata } from 'next';
import Link from 'next/link';
import { Plus, Search } from 'lucide-react';
import { requireAdmin } from '@/lib/auth';
import { getCategories, getProducts } from '@/lib/data';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { EmptyState, Field, Flash, PageHeader, Select, StatusBadge, TableCard, Thumb, linkClass } from '@/components/admin/ui';

export const metadata: Metadata = { title: 'Products' };

export default async function ProductsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdmin();
  const sp = await searchParams;
  const q = (typeof sp.q === 'string' ? sp.q : '').trim().toLowerCase();
  const cat = typeof sp.category === 'string' && /^\d+$/.test(sp.category) ? Number(sp.category) : null;
  const [all, cats] = await Promise.all([getProducts({ includeHidden: true }), getCategories()]);
  const catName = new Map(cats.map((c) => [c.id, c.name]));
  const list = all.filter((p) => (!cat || p.categoryId === cat) && (!q || `${p.name} ${p.slug} ${p.summary}`.toLowerCase().includes(q)));

  return (
    <>
      <PageHeader title="Products">
        <Link href="/admin/products/new" className={buttonVariants({ className: 'no-underline' })}><Plus aria-hidden="true" />New product</Link>
      </PageHeader>
      {sp.deleted === '1' && <Flash>Product deleted.</Flash>}

      <form className="mb-4 grid gap-3 rounded-xl border bg-card p-4 shadow-sm md:grid-cols-[minmax(220px,2fr)_minmax(180px,1fr)_auto] md:items-end" method="get">
        <Field label="Search" htmlFor="q">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input className="h-10 bg-background pl-9" id="q" name="q" type="search" defaultValue={q} placeholder="Product name" />
          </div>
        </Field>
        <Field label="Category" htmlFor="category">
          <Select id="category" name="category" defaultValue={cat ? String(cat) : ''}>
            <option value="">All categories</option>
            {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
        </Field>
        <div className="flex gap-2">
          <Button type="submit" className="h-10 flex-1 md:flex-none">Apply</Button>
          {(q || cat) && <Link href="/admin/products" className={buttonVariants({ variant: 'ghost', className: 'h-10 flex-1 no-underline md:flex-none' })}>Clear</Link>}
        </div>
      </form>

      {list.length === 0 ? (
        <EmptyState title={all.length ? 'No products match' : 'No products yet'}>
          {all.length ? 'Try a different search or category.' : 'Add your first product to show it on the website.'}
        </EmptyState>
      ) : (
        <TableCard>
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead scope="col" className="w-16">Image</TableHead><TableHead scope="col">Name</TableHead><TableHead scope="col">Category</TableHead>
                <TableHead scope="col">Pack sizes</TableHead><TableHead scope="col">Sort</TableHead><TableHead scope="col">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {list.map((p) => (
                <TableRow key={p.id}>
                  <TableCell><Thumb src={p.image} /></TableCell>
                  <TableCell>
                    <Link className={linkClass} href={`/admin/products/${p.id}`}>{p.name}</Link>
                    <div className="text-xs text-muted-foreground">/{p.slug}</div>
                  </TableCell>
                  <TableCell>{catName.get(p.categoryId) ?? <span className="font-semibold text-destructive">Missing category</span>}</TableCell>
                  <TableCell className="max-w-72 truncate" title={p.packSizes}>{p.packSizes}</TableCell>
                  <TableCell className="tabular-nums">{p.sort}</TableCell>
                  <TableCell>{p.published ? <StatusBadge tone="won">Published</StatusBadge> : <StatusBadge tone="lost">Hidden</StatusBadge>}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableCard>
      )}
    </>
  );
}
