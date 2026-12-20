import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getPage, getPageMeta, parseData } from '@/lib/pages';
import { SiteShell } from '@/components/site/SiteShell';
import { PuckPage } from '@/puck/PuckPage';

export const dynamic = 'force-dynamic';

async function load(slug: string) {
  if (slug === 'home') return null;
  const page = await getPage(slug);
  const data = page ? parseData(page.published) : null;
  return page && data ? { page, data } : null;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const found = await load((await params).slug);
  return found ? { title: found.page.title } : {};
}

export default async function BuiltPage({ params }: { params: Promise<{ slug: string }> }) {
  const found = await load((await params).slug);
  if (!found) notFound();
  return <SiteShell><PuckPage data={found.data} meta={await getPageMeta()} /></SiteShell>;
}
