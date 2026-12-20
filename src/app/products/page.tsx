import type { Metadata } from 'next';
import { getCategories, getProducts, getSettings } from '@/lib/data';
import { SiteShell } from '@/components/site/SiteShell';
import { PageHero, CtaBand, SectionHead, SectionHeadRow } from '@/components/site/Section';
import { ChipLink, ChipRow } from '@/components/site/Cards';
import { container, empty } from '@/components/site/styles';
import { cn } from '@/lib/utils';
import { ProductCard, ProductGrid } from '@/components/site/ProductCard';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Products',
  description: 'Laboratory and teaching chemicals, water treatment chemicals and detergent and cleaning chemicals, manufactured in Gujarat.',
};

export default async function ProductsPage() {
  const [s, categories, products] = await Promise.all([getSettings(), getCategories(), getProducts()]);
  const groups = categories
    .map((c) => ({ c, items: products.filter((p) => p.categoryId === c.id) }))
    .filter((g) => g.items.length > 0);

  return (
    <SiteShell>
      <PageHero eyebrow="Products" title="Our products" sub="Every product is made in our Gujarat plant. Ask for prices, grades and pack sizes in one brochure." />
      {groups.length > 1 && (
        <nav aria-label="Jump to a product range" className="sticky top-16 z-10 mb-2 border-b bg-white py-4 md:top-[72px]">
          <div className={container}>
            <ChipRow className="max-[559px]:-mx-4 max-[559px]:flex-nowrap max-[559px]:overflow-x-auto max-[559px]:px-4 max-[559px]:[scrollbar-width:none]">
              {groups.map(({ c, items }) => (
                <li key={c.id} className="shrink-0">
                  <ChipLink href={`#${c.slug}`}>
                    {c.name} <span className="rounded-full bg-white px-2 py-px text-xs font-normal text-muted-foreground">{items.length}</span>
                  </ChipLink>
                </li>
              ))}
            </ChipRow>
          </div>
        </nav>
      )}
      <div className={container}>
        {groups.length === 0 && <p className={empty}>Products will be listed here soon. Download the brochure or call us for the full range.</p>}
        {groups.map(({ c, items }, gi) => (
          <section key={c.id} id={c.slug} className={cn('pt-10 pb-4', gi > 0 && 'border-t', gi === groups.length - 1 && 'pb-14')} aria-labelledby={`h-${c.slug}`}>
            <SectionHeadRow href={`/categories/${c.slug}`} linkLabel="Range overview">
              <SectionHead id={`h-${c.slug}`} title={c.name} sub={c.summary || undefined} />
            </SectionHeadRow>
            <ProductGrid>
              {items.map((p) => <ProductCard key={p.id} product={p} />)}
            </ProductGrid>
          </section>
        ))}
      </div>
      <CtaBand source="products:band" title="Need a price or a product not listed?" sub="Get the brochure and our team will call you back with prices." phone={s.phone} />
    </SiteShell>
  );
}
