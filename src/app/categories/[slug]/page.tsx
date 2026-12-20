import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getCategories, getCategoryBySlug, getProducts, getSettings } from '@/lib/data';
import { LeadButton } from '@/components/LeadProvider';
import { SiteShell } from '@/components/site/SiteShell';
import { Breadcrumbs, CtaBand, PageHero } from '@/components/site/Section';
import { ProductCard, ProductGrid } from '@/components/site/ProductCard';
import { ChipLink, ChipRow } from '@/components/site/Cards';
import { container, empty, h3 } from '@/components/site/styles';
import { cn } from '@/lib/utils';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = await getCategoryBySlug((await params).slug);
  if (!c) return { title: 'Not found' };
  return {
    title: c.name,
    description: c.summary || `${c.name} manufactured in Gujarat and supplied across India.`,
    alternates: { canonical: `/categories/${c.slug}` },
  };
}

export default async function CategoryPage({ params }: Props) {
  const { slug } = await params;
  const c = await getCategoryBySlug(slug);
  if (!c) notFound();
  const [s, all, categories] = await Promise.all([getSettings(), getProducts(), getCategories()]);
  const items = all.filter((p) => p.categoryId === c.id);
  const others = categories.filter((o) => o.id !== c.id);

  return (
    <SiteShell>
      <PageHero eyebrow="Product range" title={c.name} sub={c.summary}>
        <LeadButton source={`category:${c.slug}`} interest={c.name} size="lg" className="h-11 px-5">Get price and brochure</LeadButton>
      </PageHero>
      <div className={cn(container, 'pb-14')}>
        <Breadcrumbs items={[{ href: '/', label: 'Home' }, { href: '/products', label: 'Products' }, { label: c.name }]} />
        <section className="pt-10 pb-10" aria-label={`${c.name} products`}>
          {items.length ? (
            <ProductGrid>{items.map((p) => <ProductCard key={p.id} product={p} />)}</ProductGrid>
          ) : (
            <p className={empty}>Products in this range will be listed soon. Download the brochure for the full list.</p>
          )}
        </section>
        {others.length > 0 && (
          <section className="border-t pt-10" aria-labelledby="other-h">
            <h2 id="other-h" className={cn(h3, 'font-sans')}>Other ranges</h2>
            <ChipRow>
              {others.map((o) => <li key={o.id}><ChipLink href={`/categories/${o.slug}`}>{o.name}</ChipLink></li>)}
            </ChipRow>
          </section>
        )}
      </div>
      <CtaBand source={`category:${c.slug}:band`} interest={c.name} title={`Prices for ${c.name.toLowerCase()}`} sub="Share a few details and download the brochure. Our sales team calls back with prices." phone={s.phone} />
    </SiteShell>
  );
}
