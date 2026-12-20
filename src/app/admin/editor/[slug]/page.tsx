import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { requireAdmin } from '@/lib/auth';
import { getPage, getPageMeta, parseData } from '@/lib/pages';
import { blankTemplate, homeTemplate } from '@/puck/config';
import { withShared } from '@/puck/shared';
import { Editor } from './Editor';

export const metadata: Metadata = { title: 'Page editor', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  await requireAdmin();
  const { slug } = await params;
  const page = await getPage(slug);
  if (!page) notFound();
  const meta = await getPageMeta();
  const base = parseData(page.draft) ?? parseData(page.published) ?? (slug === 'home' ? homeTemplate() : blankTemplate(page.title));
  // Company info always starts from current Site content, unless this page has an unpublished draft
  // (then the draft keeps the company edits that were saved but not yet published).
  const unpublishedDraft = !!page.draft && page.draft !== page.published;
  const initial = withShared(base, meta.settings, unpublishedDraft);
  return <Editor slug={slug} title={page.title} initial={initial} meta={meta} livePath={slug === 'home' ? '/' : `/${slug}`} hasPublished={!!page.published} />;
}
