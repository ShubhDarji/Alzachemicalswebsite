import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getCategories, getProductBySlug, getProducts, getSettings } from '@/lib/data';
import { LeadButton } from '@/components/LeadProvider';
import { SiteShell } from '@/components/site/SiteShell';
import { Breadcrumbs, CtaBand, Section, SectionHead } from '@/components/site/Section';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { btnXl, container, eyebrow, focusRing, h3, label, textLink } from '@/components/site/styles';
import { cn } from '@/lib/utils';
import { ProductCard, ProductGrid, packList } from '@/components/site/ProductCard';
import { Thumb } from '@/components/site/Thumb';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getProductBySlug((await params).slug);
  if (!p) return { title: 'Not found' };
  const description = p.summary || `${p.name} manufactured in Gujarat. Get price and brochure.`;
  return {
    title: p.name,
    description,
    alternates: { canonical: `/products/${p.slug}` },
    openGraph: { title: p.name, description, images: p.image ? [p.image] : undefined },
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const p = await getProductBySlug(slug);
  if (!p) notFound();
  const [s, categories, all] = await Promise.all([getSettings(), getCategories(), getProducts()]);
  const cat = categories.find((c) => c.id === p.categoryId);
  const related = all.filter((o) => o.categoryId === p.categoryId && o.id !== p.id).slice(0, 4);
  const packs = packList(p.packSizes);
  const paragraphs = p.description.split(/\n\s*\n/).map((t) => t.trim()).filter(Boolean);
  const tel = s.phone.replace(/[^\d+]/g, '');
  const waText = encodeURIComponent(`Hello, I would like a price for ${p.name}.`);

  return (
    <SiteShell>
      <div className={container}>
        <Breadcrumbs
          items={[
            { href: '/', label: 'Home' },
            { href: '/products', label: 'Products' },
            ...(cat ? [{ href: `/categories/${cat.slug}`, label: cat.name }] : []),
            { label: p.name },
          ]}
        />
        <article className="grid gap-7 pt-4 pb-14 min-[860px]:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] min-[860px]:items-start min-[860px]:gap-14 min-[860px]:pt-6">
          <Thumb src={p.image} alt={p.name} label={p.name} className="aspect-square rounded-xl border min-[860px]:sticky min-[860px]:top-24 [&_[data-initials]]:text-[4rem]" />
          <div>
            {cat && (
              <Link className={cn(eyebrow, 'mb-2.5 inline-block rounded-sm hover:underline', focusRing)} href={`/categories/${cat.slug}`}>{cat.name}</Link>
            )}
            <h1 className="mb-[0.5em] font-display text-[clamp(1.75rem,1.3rem+2vw,2.5rem)] leading-[1.12] font-semibold">{p.name}</h1>
            {p.summary && <p className="text-lg text-muted-foreground">{p.summary}</p>}
            {packs.length > 0 && (
              <div className="my-6">
                <h2 className={cn(label, 'font-sans')}>Available pack sizes</h2>
                <ul className="flex flex-wrap gap-2">
                  {packs.map((k) => (
                    <li key={k}><Badge variant="outline" className="rounded-full bg-muted px-3.5 py-[7px] text-[0.9rem] font-bold text-foreground">{k}</Badge></li>
                  ))}
                </ul>
              </div>
            )}
            <div className="flex flex-wrap gap-3">
              <LeadButton source={`product:${p.slug}`} interest={p.name} variant="default" size="xl" className={cn(btnXl, 'w-full min-[480px]:w-auto')}>Get price and brochure</LeadButton>
              <Button asChild variant="outline" size="xl" className={cn(btnXl, 'w-full border-[1.5px] border-primary text-primary hover:bg-secondary hover:text-brand-dark min-[480px]:w-auto')}>
                <a href={`tel:${tel}`}>Call {s.phone}</a>
              </Button>
            </div>
            <p className="mt-3.5 text-[0.9375rem] text-muted-foreground">
              Or <a className={textLink} href={`https://wa.me/${s.whatsapp}?text=${waText}`} target="_blank" rel="noopener noreferrer">ask about {p.name} on WhatsApp</a>
            </p>
            {paragraphs.length > 0 && (
              <section className="mt-9 space-y-4 border-t pt-7" aria-labelledby="desc-h">
                <h2 id="desc-h" className={cn(h3, 'font-sans')}>Product details</h2>
                {paragraphs.map((t, i) => <p key={i}>{t}</p>)}
              </section>
            )}
          </div>
        </article>
      </div>

      {related.length > 0 && (
        <Section tone="soft" aria-labelledby="rel-h">
          <SectionHead id="rel-h" eyebrow={cat?.name} title="Related products" />
          <ProductGrid>{related.map((r) => <ProductCard key={r.id} product={r} />)}</ProductGrid>
        </Section>
      )}

      <CtaBand source={`product:${p.slug}:band`} interest={p.name} title={`Get a price for ${p.name}`} sub="Download the brochure and our sales team will call you back." phone={s.phone} />
    </SiteShell>
  );
}
