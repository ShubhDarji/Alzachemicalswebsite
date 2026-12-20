import Link from 'next/link';
import { getCategories, getIndustries, getProducts, getSettings } from '@/lib/data';
import { LeadButton } from '@/components/LeadProvider';
import { SiteShell } from '@/components/site/SiteShell';
import { SectionHead, SectionHeadRow, CtaBand, Section } from '@/components/site/Section';
import { AreaList, IndustryCard, LinkCard, Stats, WhyList, cardGrid } from '@/components/site/Cards';
import { btnXl, container, eyebrowLight, focusRingLight, h1 } from '@/components/site/styles';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { ProductCard, ProductGrid } from '@/components/site/ProductCard';
import { HeroSlider } from '@/components/site/HeroSlider';
import { getPage, getPageMeta, parseData } from '@/lib/pages';
import { PuckPage } from '@/puck/PuckPage';

export const dynamic = 'force-dynamic';

export default async function Home() {
  // A homepage published from the visual editor replaces the standard one.
  const built = parseData((await getPage('home'))?.published ?? '');
  if (built) return <SiteShell><PuckPage data={built} meta={await getPageMeta()} /></SiteShell>;
  const [s, categories, products, industries] = await Promise.all([getSettings(), getCategories(), getProducts(), getIndustries()]);
  const catName = new Map(categories.map((c) => [c.id, c.name]));
  const countBy = new Map<number, number>();
  for (const p of products) countBy.set(p.categoryId, (countBy.get(p.categoryId) ?? 0) + 1);
  const featured = products.slice(0, 8);
  const tel = s.phone.replace(/[^\d+]/g, '');
  const slides = s.heroSlides.filter((x) => x.image).map((x) => ({ image: x.image, heading: x.heading || s.hero.heading, text: x.text || s.hero.sub }));

  return (
    <SiteShell>
      {slides.length > 0 ? (
        <HeroSlider slides={slides} eyebrow={s.hero.eyebrow} cta={s.hero.cta || 'Download the brochure'} phone={s.phone} />
      ) : (
        <section
          className={cn(
            'relative overflow-hidden text-white',
            'bg-[radial-gradient(circle_at_85%_20%,rgba(214,40,40,0.18),transparent_40%),radial-gradient(circle_at_10%_100%,rgba(255,255,255,0.08),transparent_45%),linear-gradient(135deg,var(--brand-dark)_0%,var(--brand)_100%)]',
            !s.hero.image &&
              "before:pointer-events-none before:absolute before:inset-0 before:bg-[linear-gradient(#fff_1px,transparent_1px),linear-gradient(90deg,#fff_1px,transparent_1px)] before:bg-size-[40px_40px] before:opacity-[0.08] before:content-[''] before:[mask-image:linear-gradient(to_bottom,#000,transparent_90%)]",
            s.hero.image &&
              "after:absolute after:inset-0 after:bg-[linear-gradient(90deg,rgba(30,31,92,0.92)_0%,rgba(30,31,92,0.7)_55%,rgba(30,31,92,0.35)_100%)] after:content-['']",
          )}
          aria-labelledby="hero-h"
        >
          {s.hero.image && (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="absolute inset-0 size-full object-cover" src={s.hero.image} alt="" />
          )}
          <div className={cn(container, 'relative z-[1] grid items-center gap-10 pt-14 pb-16 min-[900px]:grid-cols-[1.4fr_1fr] min-[900px]:pt-24 min-[900px]:pb-[104px]')}>
            <div>
              {s.hero.eyebrow && <p className={eyebrowLight}>{s.hero.eyebrow}</p>}
              <h1 id="hero-h" className={cn(h1, 'max-w-[18ch] text-white')}>{s.hero.heading}</h1>
              <p className="mb-7 max-w-[56ch] text-lg text-[#dcdcf2]">{s.hero.sub}</p>
              <div className="flex flex-wrap gap-3">
                <LeadButton source="home:hero" size="xl" className={cn(btnXl, 'w-full min-[480px]:w-auto', focusRingLight)}>{s.hero.cta || 'Download the brochure'}</LeadButton>
                <Button asChild variant="outline-light" size="xl" className={cn(btnXl, 'w-full min-[480px]:w-auto', focusRingLight)}>
                  <Link href="/products">Browse products</Link>
                </Button>
              </div>
              <p className="mt-5 text-[0.9375rem] text-[#c9cbe8]">
                Prefer to talk?{' '}
                <a className={cn('rounded-sm font-bold text-white underline underline-offset-[3px]', focusRingLight)} href={`tel:${tel}`}>Call {s.phone}</a>
              </p>
            </div>
            {!s.hero.image && (
              <div className="hidden w-[min(360px,100%)] justify-self-end text-white min-[900px]:block" aria-hidden="true">
                <svg viewBox="0 0 200 200">
                  <circle cx="100" cy="100" r="92" fill="none" stroke="currentColor" strokeOpacity=".18" />
                  <circle cx="100" cy="100" r="64" fill="none" stroke="currentColor" strokeOpacity=".12" />
                  <path d="M84 42h32M88 42v38L58 140a10 10 0 0 0 9 15h66a10 10 0 0 0 9-15L112 80V42" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M68 122h64l10 20a6 6 0 0 1-5 9H63a6 6 0 0 1-5-9z" fill="#d62828" fillOpacity=".9" />
                  <circle cx="92" cy="104" r="5" fill="currentColor" fillOpacity=".5" />
                  <circle cx="108" cy="94" r="3.5" fill="currentColor" fillOpacity=".4" />
                </svg>
              </div>
            )}
          </div>
        </section>
      )}

      {s.stats.length > 0 && <Stats items={s.stats} />}

      <Section aria-labelledby="ranges-h">
        <SectionHead id="ranges-h" eyebrow="Product ranges" title="Three ranges, one manufacturer" sub="Made in our Gujarat plant and packed from small lab bottles to 1,000 L IBCs." />
        <ul className={cardGrid}>
          {categories.map((c) => (
            <li key={c.id}>
              <LinkCard href={`/categories/${c.slug}`} image={c.image} title={c.name} summary={c.summary} meta={`${countBy.get(c.id) ?? 0} products`} />
            </li>
          ))}
        </ul>
      </Section>

      {featured.length > 0 && (
        <Section tone="soft" aria-labelledby="feat-h">
          <SectionHeadRow href="/products" linkLabel="View all products">
            <SectionHead id="feat-h" eyebrow="Popular products" title="Featured products" />
          </SectionHeadRow>
          <ProductGrid>
            {featured.map((p) => <ProductCard key={p.id} product={p} categoryName={catName.get(p.categoryId)} />)}
          </ProductGrid>
        </Section>
      )}

      {s.whyUs.length > 0 && (
        <Section aria-labelledby="why-h">
          <SectionHead id="why-h" eyebrow="Why buyers choose us" title={`Why ${s.brandName}`} />
          <WhyList items={s.whyUs} />
        </Section>
      )}

      {industries.length > 0 && (
        <Section tone="soft" aria-labelledby="ind-h">
          <SectionHeadRow href="/industries" linkLabel="All industries">
            <SectionHead id="ind-h" eyebrow="Industries" title="Industries we serve" />
          </SectionHeadRow>
          <ul className="grid grid-cols-1 gap-3 min-[560px]:grid-cols-2 md:grid-cols-3 md:gap-4">
            {industries.map((ind) => (
              <li key={ind.id}><IndustryCard href={`/industries/${ind.slug}`} name={ind.name} summary={ind.summary} /></li>
            ))}
          </ul>
        </Section>
      )}

      {s.serviceAreas.length > 0 && (
        <Section aria-labelledby="areas-h">
          <div className="grid items-center gap-8 min-[900px]:grid-cols-2 min-[900px]:gap-16">
            <div>
              <SectionHead
                id="areas-h"
                eyebrow="Supply area"
                title="Serving Gujarat and all of India"
                sub={`Based in Gujarat, ${s.brandName} supplies laboratories, schools, water treatment plants and cleaning product makers across the state and nationwide.`}
              />
              <Button asChild variant="outline" size="lg" className="h-11 border-[1.5px] border-primary px-5 font-bold text-primary hover:bg-secondary hover:text-brand-dark">
                <a href={`https://wa.me/${s.whatsapp}`} target="_blank" rel="noopener noreferrer">Ask on WhatsApp</a>
              </Button>
            </div>
            <AreaList areas={s.serviceAreas} />
          </div>
        </Section>
      )}

      <CtaBand source="home:footer-band" title="Get the full product brochure" sub="Grades, pack sizes and applications for every range, in one PDF." phone={s.phone} />
    </SiteShell>
  );
}
