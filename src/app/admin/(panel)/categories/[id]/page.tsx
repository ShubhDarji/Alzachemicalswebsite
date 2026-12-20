import type { Metadata } from 'next';
import { requireAdmin } from '@/lib/auth';
import { TaxonomyEdit } from '@/components/admin/TaxonomyPages';

export const metadata: Metadata = { title: 'Categories' };

export default async function Page({
  params, searchParams,
}: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdmin();
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  return <TaxonomyEdit kind="categories" rawId={id} sp={sp} />;
}
