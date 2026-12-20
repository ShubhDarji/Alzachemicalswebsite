import type { Metadata } from 'next';
import { getIndustries, getSettings } from '@/lib/data';
import { SiteShell } from '@/components/site/SiteShell';
import { CtaBand, PageHero, Section } from '@/components/site/Section';
import { LinkCard, cardGrid } from '@/components/site/Cards';
import { empty } from '@/components/site/styles';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Industries',
  description: 'Chemicals for laboratories, schools and colleges, water treatment plants and cleaning product makers across Gujarat and India.',
};

export default async function IndustriesPage() {
  const [s, industries] = await Promise.all([getSettings(), getIndustries()]);
  return (
    <SiteShell>
      <PageHero eyebrow="Industries" title="Industries we serve" sub="The right grade and pack size for how you use it, from teaching labs to treatment plants." />
      <Section>
        {industries.length === 0 ? (
          <p className={empty}>Industry details are coming soon. Call us to discuss your application.</p>
        ) : (
          <ul className={cardGrid}>
            {industries.map((i) => (
              <li key={i.id}>
                <LinkCard href={`/industries/${i.slug}`} image={i.image} title={i.name} summary={i.summary} meta="Learn more" headingLevel="h2" />
              </li>
            ))}
          </ul>
        )}
      </Section>
      <CtaBand source="industries:band" title="Tell us about your application" sub="Download the brochure and we will suggest the right products and pack sizes." phone={s.phone} />
    </SiteShell>
  );
}
