import type { Metadata } from 'next';
import { getSettings } from '@/lib/data';
import { LeadButton } from '@/components/LeadProvider';
import { SiteShell } from '@/components/site/SiteShell';
import { PageHero, Section } from '@/components/site/Section';
import { Card } from '@/components/ui/card';
import { btnXl, label, textLink } from '@/components/site/styles';
import { cn } from '@/lib/utils';

const value = cn(textLink, 'mb-1.5 block w-fit text-[1.1875rem] no-underline hover:underline break-words');

function ContactCard({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <li>
      <Card className="h-full gap-0 p-[22px] shadow-none">
        <h2 className={label}>{title}</h2>
        {children}
        {note && <p className="text-[0.9375rem] text-muted-foreground">{note}</p>}
      </Card>
    </li>
  );
}

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Contact',
  description: 'Call, WhatsApp or email our sales team for prices and the product brochure.',
};

export default async function ContactPage() {
  const s = await getSettings();
  const tel = s.phone.replace(/[^\d+]/g, '');
  return (
    <SiteShell>
      <PageHero eyebrow="Contact" title="Talk to our sales team" sub="Call or WhatsApp for prices, grades and pack sizes. We reply during business hours, Monday to Saturday." />
      <Section>
        <div className="grid items-start gap-6 lg:grid-cols-[2fr_1fr] lg:gap-10">
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <ContactCard title="Phone" note="Tap to call our sales desk.">
              <a className={value} href={`tel:${tel}`}>{s.phone}</a>
            </ContactCard>
            <ContactCard title="WhatsApp" note="Send your requirement and quantity.">
              <a className={value} href={`https://wa.me/${s.whatsapp}`} target="_blank" rel="noopener noreferrer">Chat on WhatsApp</a>
            </ContactCard>
            <ContactCard title="Email" note="For detailed enquiries and tenders.">
              <a className={value} href={`mailto:${s.email}`}>{s.email}</a>
            </ContactCard>
            <ContactCard title="Address">
              <address className="mb-1.5 text-[1.1875rem] font-bold whitespace-pre-line not-italic">{s.address}</address>
              {s.mapUrl && <a className={cn(textLink, 'w-fit text-[0.9375rem]')} href={s.mapUrl} target="_blank" rel="noopener noreferrer">Open in Google Maps</a>}
            </ContactCard>
          </ul>
          <aside aria-labelledby="lead-h" className="rounded-xl border border-t-4 border-t-brand-red bg-muted p-7 lg:sticky lg:top-24">
            <h2 id="lead-h" className="mb-2 font-display text-[1.375rem] leading-[1.2] font-semibold">Get prices and the brochure</h2>
            <p className="mb-5 text-muted-foreground">Share your name, company and city. You get the brochure right away and our team calls you back with prices.</p>
            <LeadButton source="contact" variant="default" size="xl" className={cn(btnXl, 'w-full')}>Download the brochure</LeadButton>
            {s.serviceAreas.length > 0 && <p className="mt-4 text-sm">We supply {s.serviceAreas.join(', ')} and all of India.</p>}
          </aside>
        </div>
      </Section>
    </SiteShell>
  );
}
