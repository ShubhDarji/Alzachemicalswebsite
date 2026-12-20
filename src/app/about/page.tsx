import type { Metadata } from 'next';
import Link from 'next/link';
import { getCategories, getSettings } from '@/lib/data';
import { SiteShell } from '@/components/site/SiteShell';
import { CtaBand, PageHero, Section, SectionHead } from '@/components/site/Section';
import { Stats, WhyList } from '@/components/site/Cards';
import { h3, prose, textLink } from '@/components/site/styles';
import { cn } from '@/lib/utils';
import { Thumb } from '@/components/site/Thumb';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return { title: 'About us', description: s.about.body.slice(0, 160) };
}

export default async function AboutPage() {
  const [s, categories] = await Promise.all([getSettings(), getCategories()]);
  const paragraphs = s.about.body.split(/\n\s*\n/).map((t) => t.trim()).filter(Boolean);
  return (
    <SiteShell>
      <PageHero eyebrow="About us" title={s.about.heading} sub={s.tagline} />
      <Section>
        <div className="grid items-start gap-8 min-[900px]:grid-cols-[3fr_2fr] min-[900px]:gap-16">
          <div className={prose}>
            {paragraphs.map((t, i) => <p key={i}>{t}</p>)}
            {categories.length > 0 && (
              <>
                <h2 className={cn(h3, 'mt-8 font-sans')}>What we make</h2>
                <ul className="space-y-2.5">
                  {categories.map((c) => (
                    <li key={c.id} className="relative pl-7 before:absolute before:top-[0.45em] before:left-1 before:h-[7px] before:w-3 before:-rotate-45 before:border-b-[2.5px] before:border-l-[2.5px] before:border-primary before:content-['']">
                      <Link className={textLink} href={`/categories/${c.slug}`}>{c.name}</Link>{c.summary ? ` - ${c.summary}` : ''}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
          <Thumb src={s.about.image} alt={`${s.brandName} manufacturing`} label={s.brandName} className="rounded-xl border" />
        </div>
      </Section>

      {s.stats.length > 0 && <Stats items={s.stats} flat />}

      {s.whyUs.length > 0 && (
        <Section aria-labelledby="why-h">
          <SectionHead id="why-h" eyebrow="Our approach" title="How we work" />
          <WhyList items={s.whyUs} />
        </Section>
      )}

      <CtaBand source="about:band" title="Work with a Gujarat manufacturer" sub="Download the brochure to see every range, grade and pack size." phone={s.phone} />
    </SiteShell>
  );
}
