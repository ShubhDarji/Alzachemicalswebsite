import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getCategories, getIndustries, getIndustryBySlug, getProducts, getSettings } from '@/lib/data';
import { LeadButton } from '@/components/LeadProvider';
import { SiteShell } from '@/components/site/SiteShell';
import { Breadcrumbs, CtaBand, PageHero, Section, SectionHead } from '@/components/site/Section';
import { ChipLink, ChipRow } from '@/components/site/Cards';
import { container, h3, prose } from '@/components/site/styles';
import { cn } from '@/lib/utils';
import { ProductCard, ProductGrid } from '@/components/site/ProductCard';
import { relevantCategories } from '@/components/site/match';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const i = await getIndustryBySlug((await params).slug);
  if (!i) return { title: 'Not found' };
  return {
    title: `Chemicals for ${i.name}`,
    description: i.summary || `Chemicals for ${i.name}, manufactured in Gujarat and supplied across India.`,
    alternates: { canonical: `/industries/${i.slug}` },
  };
}

export default async function IndustryPage({ params }: Props) {
  const { slug } = await params;
  const ind = await getIndustryBySlug(slug);
  if (!ind) notFound();
  const [s, categories, products, industries] = await Promise.all([getSettings(), getCategories(), getProducts(), getIndustries()]);
  const cats = relevantCategories(ind, categories);
  const catIds = new Set(cats.map((c) => c.id));
  const catName = new Map(categories.map((c) => [c.id, c.name]));
  const items = products.filter((p) => catIds.has(p.categoryId)).slice(0, 8);
  const paragraphs = ind.description.split(/\n\s*\n/).map((t) => t.trim()).filter(Boolean);
  const others = industries.filter((o) => o.id !== ind.id);

  return (
    <SiteShell>
      <PageHero eyebrow="Industry" title={`Chemicals for ${ind.name}`} sub={ind.summary}>
        <LeadButton source={`industry:${ind.slug}`} interest={ind.name} size="lg" className="h-11 px-5">Download the brochure</LeadButton>
      </PageHero>
      <div className={cn(container, 'pb-14')}>
        <Breadcrumbs items={[{ href: '/', label: 'Home' }, { href: '/industries', label: 'Industries' }, { label: ind.name }]} />
        {paragraphs.length > 0 && <div className={prose}>{paragraphs.map((t, i) => <p key={i}>{t}</p>)}</div>}

        {cats.length > 0 && (
          <section className="pt-10" aria-labelledby="ranges-h">
            <h2 id="ranges-h" className={cn(h3, 'font-sans')}>Relevant product ranges</h2>
            <ChipRow>
              {cats.map((c) => <li key={c.id}><ChipLink href={`/categories/${c.slug}`}>{c.name}</ChipLink></li>)}
            </ChipRow>
          </section>
        )}
      </div>

      {items.length > 0 && (
        <Section tone="soft" aria-labelledby="ip-h">
          <SectionHead id="ip-h" eyebrow={ind.name} title="Products for this industry" />
          <ProductGrid>{items.map((p) => <ProductCard key={p.id} product={p} categoryName={catName.get(p.categoryId)} />)}</ProductGrid>
        </Section>
      )}

      {others.length > 0 && (
        <div className={cn(container, 'pt-10 pb-14')}>
          <h2 className={cn(h3, 'font-sans')}>Other industries</h2>
          <ChipRow>
            {others.map((o) => <li key={o.id}><ChipLink href={`/industries/${o.slug}`}>{o.name}</ChipLink></li>)}
          </ChipRow>
        </div>
      )}

      <CtaBand source={`industry:${ind.slug}:band`} interest={ind.name} title={`Supplying ${ind.name.toLowerCase()} across Gujarat`} sub="Get the brochure and our team will recommend grades and pack sizes." phone={s.phone} />
    </SiteShell>
  );
}
