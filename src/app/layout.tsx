import '@fontsource/lato/400.css';
import '@fontsource/lato/700.css';
import '@fontsource/oswald/500.css';
import '@fontsource/oswald/600.css';
import './theme.css';
import './globals.css';
import type { Metadata, Viewport } from 'next';
import { LeadProvider } from '@/components/LeadProvider';
import { ContactFloat } from '@/components/ContactFloat';
import { getSettings } from '@/lib/data';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Toaster } from '@/components/ui/sonner';

export const dynamic = 'force-dynamic';

const base = process.env.SITE_URL || 'http://localhost:3000';

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return {
    metadataBase: new URL(base),
    title: { default: `${s.brandName} - ${s.tagline}`, template: `%s | ${s.brandName}` },
    description: s.hero.sub,
    openGraph: { siteName: s.brandName, type: 'website', locale: 'en_IN' },
  };
}

export const viewport: Viewport = { themeColor: '#2b2d7c', width: 'device-width', initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const s = await getSettings();
  return (
    <html lang="en-IN">
      <body>
        <TooltipProvider>
          <LeadProvider whatsapp={s.whatsapp}>
            {children}
            <ContactFloat phone={s.phone} whatsapp={s.whatsapp} />
          </LeadProvider>
          <Toaster richColors position="top-right" />
        </TooltipProvider>
      </body>
    </html>
  );
}
