import type { Metadata } from 'next';
import { requireAdmin } from '@/lib/auth';
import { getSettings } from '@/lib/data';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { ActionForm } from '@/components/admin/ActionForm';
import { FileField } from '@/components/admin/FileField';
import { HeroSlidesField } from '@/components/admin/HeroSlidesField';
import { SectionTabs } from '@/components/admin/SectionTabs';
import { Field, PageHeader } from '@/components/admin/ui';
import { saveSiteSettings } from './actions';

export const metadata: Metadata = { title: 'Site content' };

function F({ name, label, value, hint, type = 'text', rows, maxLength, required }: {
  name: string; label: string; value: string; hint?: string; type?: string; rows?: number; maxLength?: number; required?: boolean;
}) {
  const id = `s-${name.replace('.', '-')}`;
  return (
    <Field label={label} htmlFor={id} hint={hint}>
      {rows
        ? <Textarea className="bg-background" id={id} name={name} rows={rows} maxLength={maxLength} defaultValue={value} required={required} />
        : <Input className="h-10 bg-background" id={id} name={name} type={type} maxLength={maxLength} defaultValue={value} required={required} />}
    </Field>
  );
}

function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
        {description && <CardDescription className="max-w-3xl">{description}</CardDescription>}
      </CardHeader>
      <CardContent className="flex flex-col gap-5">{children}</CardContent>
    </Card>
  );
}

const row = 'grid items-start gap-5 md:grid-cols-2';

export default async function SitePage() {
  await requireAdmin();
  const s = await getSettings();
  return (
    <div className="max-w-4xl">
      <PageHeader title="Site content" />
      <ActionForm action={saveSiteSettings} className="flex flex-col gap-5" submitLabel="Save all changes" stickyActions>
        <SectionTabs
          sections={[
            {
              id: 'brand', label: 'Brand and contact', content: (
                <Section title="Brand and contact">
                  <div className={row}>
                    <F name="brandName" label="Brand name" value={s.brandName} maxLength={80} required />
                    <F name="tagline" label="Tagline" value={s.tagline} maxLength={200} />
                  </div>
                  <div className={row}>
                    <F name="phone" label="Phone" value={s.phone} type="tel" hint="Shown on the site and used for click-to-call, e.g. +91 98765 43210." required />
                    <F name="whatsapp" label="WhatsApp number" value={s.whatsapp} hint="Digits only with country code, e.g. 919876543210." required />
                  </div>
                  <F name="email" label="Email" value={s.email} type="email" required />
                  <F name="address" label="Address" value={s.address} rows={2} maxLength={400} />
                  <F name="mapUrl" label="Map link" value={s.mapUrl} type="url" hint="A Google Maps https:// link. Leave empty to hide the map." />
                </Section>
              ),
            },
            {
              id: 'hero', label: 'Home hero', content: (
                <div className="flex flex-col gap-5">
                  <Section title="Home page hero">
                    <F name="hero.eyebrow" label="Small line above the heading" value={s.hero.eyebrow} maxLength={120} />
                    <F name="hero.heading" label="Heading" value={s.hero.heading} rows={2} maxLength={200} required />
                    <F name="hero.sub" label="Sub heading" value={s.hero.sub} rows={3} maxLength={500} />
                    <F name="hero.cta" label="Button text" value={s.hero.cta} maxLength={60} required />
                    <FileField name="hero.image" label="Hero background image" defaultValue={s.hero.image} hint="Optional wide background behind the text. PNG, JPG or WebP up to 5 MB." />
                  </Section>
                  <Section
                    title="Hero carousel"
                    description="The whole top section of the home page rotates through these slides. Use wide landscape photos (at least 1600 px wide), up to 10 slides. A slide with an empty heading or text uses the hero heading and sub heading above. With no slides, the hero above shows on its own."
                  >
                    <HeroSlidesField initial={s.heroSlides} />
                  </Section>
                </div>
              ),
            },
            {
              id: 'about', label: 'About', content: (
                <Section title="About">
                  <F name="about.heading" label="Heading" value={s.about.heading} maxLength={120} />
                  <F name="about.body" label="Text" value={s.about.body} rows={6} maxLength={5000} />
                  <FileField name="about.image" label="About image" defaultValue={s.about.image} />
                </Section>
              ),
            },
            {
              id: 'lists', label: 'Lists', content: (
                <Section title="Lists">
                  <F name="stats" label="Stats" value={s.stats.map((x) => `${x.value} | ${x.label}`).join('\n')} rows={4}
                    hint="One per line: value | label. Example: 25+ | Years in business" />
                  <F name="whyUs" label="Why choose us" value={s.whyUs.map((x) => `${x.title} | ${x.text}`).join('\n')} rows={5}
                    hint="One per line: title | short text." />
                  <F name="serviceAreas" label="Service areas" value={s.serviceAreas.join('\n')} rows={5} hint="One city per line." />
                </Section>
              ),
            },
            {
              id: 'brochure', label: 'Brochure and alerts', content: (
                <Section title="Brochure and lead alerts">
                  <FileField name="brochureUrl" label="Brochure PDF" kind="pdf" defaultValue={s.brochureUrl} hint="PDF up to 20 MB. Visitors get it after filling in the form." />
                  <F name="leadAlertEmails" label="Lead alert emails" value={s.leadAlertEmails} hint="Who gets an email for each new lead. Separate with commas." />
                  <F name="footerNote" label="Footer note" value={s.footerNote} maxLength={300} />
                </Section>
              ),
            },
          ]}
        />
      </ActionForm>
    </div>
  );
}
