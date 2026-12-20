import type { Metadata } from 'next';
import { requireAdmin } from '@/lib/auth';
import { TaxonomyList } from '@/components/admin/TaxonomyPages';

export const metadata: Metadata = { title: 'Industries' };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdmin();
  const sp = await searchParams;
  return <TaxonomyList kind="industries" deleted={sp.deleted === '1'} />;
}
