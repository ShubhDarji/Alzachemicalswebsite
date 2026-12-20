import Link from 'next/link';
import type { SiteSettings } from '@/lib/site-settings';
import { cn } from '@/lib/utils';
import { NAV } from './Header';
import { container } from './styles';

const link = 'rounded-sm text-[#dfe1f0] underline-offset-[3px] hover:text-white hover:underline outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#15163f]';
const heading = 'mb-3.5 font-display text-[0.8125rem] font-semibold tracking-[0.08em] text-white uppercase';
const list = 'space-y-2';

export function Footer({ settings, categories }: { settings: SiteSettings; categories: { slug: string; name: string }[] }) {
  const tel = settings.phone.replace(/[^\d+]/g, '');
  return (
    <footer className="bg-[#15163f] pt-14 text-[0.9375rem] text-[#c3c5e0]">
      <div className={cn(container, 'grid grid-cols-1 gap-8 pb-10 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1.2fr] lg:gap-12')}>
        <div className="space-y-4">
          <p className="mb-2 text-xl font-extrabold text-white">{settings.brandName}</p>
          <p>{settings.tagline}</p>
          <p className="text-sm text-[#a3a6c8]">Serving {settings.serviceAreas.slice(0, 6).join(', ')} and all of India.</p>
        </div>
        <nav aria-label="Product ranges">
          <h2 className={heading}>Products</h2>
          <ul className={list}>
            {categories.map((c) => (
              <li key={c.slug}><Link className={link} href={`/categories/${c.slug}`}>{c.name}</Link></li>
            ))}
            <li><Link className={link} href="/products">All products</Link></li>
          </ul>
        </nav>
        <nav aria-label="Footer">
          <h2 className={heading}>Company</h2>
          <ul className={list}>
            <li><Link className={link} href="/">Home</Link></li>
            {NAV.map((l) => (
              <li key={l.href}><Link className={link} href={l.href}>{l.label}</Link></li>
            ))}
          </ul>
        </nav>
        <div>
          <h2 className={heading}>Contact</h2>
          <address className="not-italic">
            <ul className={list}>
              <li><a className={link} href={`tel:${tel}`}>{settings.phone}</a></li>
              <li><a className={link} href={`https://wa.me/${settings.whatsapp}`} target="_blank" rel="noopener noreferrer">WhatsApp us</a></li>
              <li><a className={cn(link, 'break-words')} href={`mailto:${settings.email}`}>{settings.email}</a></li>
              <li>{settings.address}</li>
            </ul>
          </address>
        </div>
      </div>
      {/* Bottom padding leaves room for the floating contact buttons. */}
      <div className={container}>
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-[#2a2c5e] pt-5 pb-24 text-[0.8125rem] text-[#a3a6c8]">
          <p>{settings.footerNote}</p>
          <Link className="text-[#a3a6c8] underline-offset-2 hover:text-white hover:underline" href="/privacy">Privacy notice</Link>
        </div>
      </div>
    </footer>
  );
}
