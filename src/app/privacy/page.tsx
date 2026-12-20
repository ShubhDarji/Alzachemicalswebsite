import type { Metadata } from 'next';
import { getSettings } from '@/lib/data';
import { SiteShell } from '@/components/site/SiteShell';
import { PageHero, Section } from '@/components/site/Section';
import { prose, textLink } from '@/components/site/styles';
import { cn } from '@/lib/utils';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Privacy notice', description: 'How Alza Chemicals collects and uses the details you share through our enquiry forms.' };

/** Notice under India's Digital Personal Data Protection Act, 2023. Have a lawyer review before launch. */
export default async function PrivacyPage() {
  const s = await getSettings();
  const name = s.brandName || 'Alza Chemicals';
  return (
    <SiteShell>
      <PageHero eyebrow="Privacy" title="Privacy notice" sub={`How ${name} uses the details you share with us.`} />
      <Section>
        <div className={cn(prose, 'max-w-3xl [&_h2]:mt-10 [&_h2]:font-display [&_h2]:text-2xl [&_h2]:font-semibold [&_h2]:text-primary [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-6')}>
          <p>This notice explains what personal data {name} (&quot;we&quot;) collects through this website, why, and the choices you have. It follows India&apos;s Digital Personal Data Protection Act, 2023.</p>

          <h2>What we collect</h2>
          <p>When you ask for a price or the brochure, we collect the details you type in: your name, phone number, email, company, city and your message. We also record which page you sent it from. We do not use advertising trackers.</p>

          <h2>Why we use it</h2>
          <ul>
            <li>To reply to your enquiry, send the brochure and give you prices.</li>
            <li>To follow up on that enquiry by phone, WhatsApp or email.</li>
            <li>To keep a record of enquiries and orders for our business and tax records.</li>
          </ul>
          <p>We use your details only for these purposes and only with your consent, which you give by sending the form. We do not sell or rent your data.</p>

          <h2>Who can see it</h2>
          <p>Only our sales and management staff. We use trusted service providers to run this website: hosting, a database, file storage and email delivery. They process the data for us under contract and may store it outside India.</p>

          <h2>How long we keep it</h2>
          <p>We keep enquiry details for as long as we are in touch about your enquiry or any order, and then for up to 3 years for business records, unless the law requires longer. After that we delete them.</p>

          <h2>How we protect it</h2>
          <p>The site uses encrypted connections (HTTPS). Only signed-in staff can see enquiries, staff accounts are protected by strong passwords and two-factor sign-in, and the database connection is encrypted.</p>

          <h2>Your rights</h2>
          <p>You can ask us to see the data we hold about you, correct it, or delete it, and you can withdraw your consent at any time. Withdrawing consent does not affect anything we did before. To do any of this, contact us using the details below. If you are not satisfied with our reply, you may complain to the Data Protection Board of India.</p>

          <h2>Contact for privacy questions (grievance officer)</h2>
          <p>
            {name}<br />
            {s.email && <>Email: <a className={textLink} href={`mailto:${s.email}`}>{s.email}</a><br /></>}
            {s.phone && <>Phone: <a className={textLink} href={`tel:${s.phone.replace(/[^\d+]/g, '')}`}>{s.phone}</a><br /></>}
            {s.address}
          </p>
          <p>We reply within 30 days.</p>

          <p className="text-sm text-muted-foreground">Last updated: 20 December 2026.</p>
        </div>
      </Section>
    </SiteShell>
  );
}
