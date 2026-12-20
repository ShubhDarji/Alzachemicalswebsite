import type { Metadata } from 'next';
import Link from 'next/link';
import { PencilRuler } from 'lucide-react';
import { requireAdmin } from '@/lib/auth';
import { db, ready, schema } from '@/db';
import { listPages } from '@/lib/pages';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ActionForm } from '@/components/admin/ActionForm';
import { ConfirmButton } from '@/components/admin/ConfirmButton';
import { Field, PageHeader, StatusBadge, TableCard } from '@/components/admin/ui';
import { fmtDateTime } from '../../_lib/util';
import { createPageAction, deletePageAction, unpublishPageAction } from './actions';

export const metadata: Metadata = { title: 'Pages' };

export default async function PagesPage() {
  await requireAdmin();
  await ready();
  // The homepage always exists in the list, so it can be edited visually.
  await db.insert(schema.pages).values({ slug: 'home', title: 'Home', updatedAt: new Date().toISOString() }).onConflictDoNothing();
  const pages = await listPages();
  pages.sort((a, b) => (a.slug === 'home' ? -1 : b.slug === 'home' ? 1 : a.title.localeCompare(b.title)));

  return (
    <>
      <PageHeader title="Pages" />
      <p className="-mt-3 mb-5 max-w-3xl text-sm text-muted-foreground">Edit pages visually: click a section to change its text and images, drag blocks to reorder, and add new blocks from the left. Save a draft while you work; visitors only see a page after you publish it.</p>

      <TableCard>
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead scope="col">Page</TableHead><TableHead scope="col">Address</TableHead><TableHead scope="col">Status</TableHead>
              <TableHead scope="col">Last change</TableHead><TableHead scope="col"><span className="sr-only">Actions</span></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {pages.map((p) => {
              const path = p.slug === 'home' ? '/' : `/${p.slug}`;
              const state = !p.published ? 'Not published' : p.draft && p.draft !== p.published ? 'Published, draft has changes' : 'Published';
              return (
                <TableRow key={p.slug}>
                  <TableCell className="font-semibold">{p.title}</TableCell>
                  <TableCell>{p.published ? <a className="text-primary underline-offset-4 hover:underline" href={path} target="_blank" rel="noopener">{path}</a> : <span className="text-muted-foreground">{path}</span>}</TableCell>
                  <TableCell><StatusBadge tone={p.published ? 'won' : 'new'}>{state}</StatusBadge></TableCell>
                  <TableCell className="text-muted-foreground">{fmtDateTime(p.updatedAt)}</TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end gap-2">
                      <Link className={buttonVariants({ size: 'sm', className: 'no-underline' })} href={`/admin/editor/${p.slug}`}><PencilRuler aria-hidden="true" />Edit visually</Link>
                      {p.published && (
                        <ConfirmButton
                          className={buttonVariants({ variant: 'outline', size: 'sm' })} destructive={false}
                          action={unpublishPageAction.bind(null, p.slug)}
                          confirm={p.slug === 'home' ? 'Show the standard homepage instead? Your design is kept as a draft.' : `Take "${p.title}" offline? It stays here as a draft.`}
                        >{p.slug === 'home' ? 'Use standard homepage' : 'Unpublish'}</ConfirmButton>
                      )}
                      {p.slug !== 'home' && (
                        <ConfirmButton
                          className={buttonVariants({ variant: 'outline', size: 'sm', className: 'border-red-200 text-destructive hover:bg-red-50 hover:text-destructive' })}
                          action={deletePageAction.bind(null, p.slug)} confirm={`Delete "${p.title}"? This cannot be undone.`}
                        >Delete</ConfirmButton>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableCard>

      <Card className="mt-6">
        <CardHeader><CardTitle className="text-base">Add a page</CardTitle></CardHeader>
        <CardContent>
          <ActionForm action={createPageAction} submitLabel="Create and open editor">
            <div className="grid items-start gap-5 md:grid-cols-2">
              <Field label="Page title" htmlFor="pg-title">
                <Input className="h-10 bg-background" id="pg-title" name="title" required maxLength={120} placeholder="Water treatment chemicals in Ahmedabad" />
              </Field>
              <Field label="Web address (optional)" htmlFor="pg-slug" hint="Leave blank to make one from the title.">
                <Input className="h-10 bg-background" id="pg-slug" name="slug" maxLength={80} placeholder="water-treatment-ahmedabad" />
              </Field>
            </div>
          </ActionForm>
        </CardContent>
      </Card>
    </>
  );
}
