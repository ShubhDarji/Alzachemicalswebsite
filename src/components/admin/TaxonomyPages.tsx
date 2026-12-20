import 'server-only';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { eq, sql } from 'drizzle-orm';
import { db, ready, schema } from '@/db';
import { getCategories, getIndustries } from '@/lib/data';
import { deleteTaxonomy, saveTaxonomy, type Kind } from '@/app/admin/_lib/taxonomy-actions';
import { Plus } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ActionForm } from './ActionForm';
import { EmptyState, Field, Flash, PageHeader, TableCard, Thumb, linkClass } from './ui';
import { ConfirmButton } from './ConfirmButton';
import { FileField } from './FileField';
import { SlugFields } from './SlugFields';

const META: Record<Kind, { title: string; one: string; base: string; empty: string }> = {
  categories: { title: 'Categories', one: 'category', base: '/categories/', empty: 'Categories group your products on the website.' },
  industries: { title: 'Industries', one: 'industry', base: '/industries/', empty: 'Industries show who you supply.' },
};
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

/** List page. Caller must have run requireAdmin(). */
export async function TaxonomyList({ kind, deleted }: { kind: Kind; deleted: boolean }) {
  const m = META[kind];
  const rows = kind === 'categories' ? await getCategories() : await getIndustries();
  let counts = new Map<number, number>();
  if (kind === 'categories') {
    const r = await db.select({ id: schema.products.categoryId, n: sql<number>`count(*)` }).from(schema.products).groupBy(schema.products.categoryId);
    counts = new Map(r.map((x) => [x.id, Number(x.n)]));
  }
  return (
    <>
      <PageHeader title={m.title}>
        <Link href={`/admin/${kind}/new`} className={buttonVariants({ className: 'no-underline' })}><Plus aria-hidden="true" />New {m.one}</Link>
      </PageHeader>
      {deleted && <Flash>{cap(m.one)} deleted.</Flash>}
      {rows.length === 0 ? (
        <EmptyState title={`No ${kind} yet`}>{m.empty}</EmptyState>
      ) : (
        <TableCard>
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead scope="col" className="w-16">Image</TableHead><TableHead scope="col">Name</TableHead><TableHead scope="col">Summary</TableHead>
                {kind === 'categories' && <TableHead scope="col">Products</TableHead>}<TableHead scope="col">Sort</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.id}>
                  <TableCell><Thumb src={r.image} /></TableCell>
                  <TableCell>
                    <Link className={linkClass} href={`/admin/${kind}/${r.id}`}>{r.name}</Link>
                    <div className="text-xs text-muted-foreground">/{r.slug}</div>
                  </TableCell>
                  <TableCell className="max-w-md min-w-64 whitespace-normal text-muted-foreground">{r.summary}</TableCell>
                  {kind === 'categories' && <TableCell className="tabular-nums">{counts.get(r.id) ?? 0}</TableCell>}
                  <TableCell className="tabular-nums">{r.sort}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableCard>
      )}
    </>
  );
}

/** Edit/create page. Caller must have run requireAdmin(). */
export async function TaxonomyEdit({ kind, rawId, sp }: { kind: Kind; rawId: string; sp: Record<string, string | string[] | undefined> }) {
  const m = META[kind];
  const isNew = rawId === 'new';
  if (!isNew && !/^\d+$/.test(rawId)) notFound();
  await ready();
  const id = isNew ? null : Number(rawId);
  const t = kind === 'categories' ? schema.categories : schema.industries;
  const row = id ? (await db.select().from(t).where(eq(t.id, id)).limit(1))[0] : null;
  if (id && !row) notFound();
  const description = row && 'description' in row ? String(row.description) : '';
  const blocked = typeof sp.blocked === 'string' ? Number(sp.blocked) : 0;

  return (
    <div className="max-w-3xl">
      <PageHeader title={row ? row.name : `New ${m.one}`} back={{ href: `/admin/${kind}`, label: `Back to ${kind}` }} />
      {sp.created === '1' && <Flash>{cap(m.one)} created.</Flash>}
      {blocked > 0 && <Flash error>This category still has {blocked} product{blocked === 1 ? '' : 's'}. Move or delete them first.</Flash>}

      <Card>
        <CardContent>
          <ActionForm action={saveTaxonomy.bind(null, kind, id)} submitLabel={row ? 'Save' : `Create ${m.one}`}>
            <SlugFields defaultName={row?.name ?? ''} defaultSlug={row?.slug ?? ''} basePath={m.base} />
            <Field label="Summary" htmlFor="summary">
              <Textarea className="bg-background" id="summary" name="summary" rows={2} maxLength={400} defaultValue={row?.summary ?? ''} />
            </Field>
            {kind === 'industries' && (
              <Field label="Description" htmlFor="description">
                <Textarea className="bg-background" id="description" name="description" rows={6} maxLength={10000} defaultValue={description} />
              </Field>
            )}
            <FileField name="image" label="Image" defaultValue={row?.image ?? ''} hint="PNG, JPG, WebP or GIF up to 5 MB." />
            <Field label="Sort order" htmlFor="sort" hint="Lower numbers show first.">
              <Input className="h-10 w-36 bg-background" id="sort" name="sort" type="number" step={1} defaultValue={row?.sort ?? 0} />
            </Field>
          </ActionForm>
        </CardContent>
      </Card>

      {row && (
        <Card className="mt-5 border-red-200">
          <CardHeader>
            <CardTitle className="text-base">Delete {m.one}</CardTitle>
            <CardDescription>{kind === 'categories' ? 'Only empty categories can be deleted. ' : ''}This cannot be undone.</CardDescription>
          </CardHeader>
          <CardContent>
            <ConfirmButton action={deleteTaxonomy.bind(null, kind, row.id)} confirm={`Delete "${row.name}"? This cannot be undone.`}>Delete {m.one}</ConfirmButton>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
