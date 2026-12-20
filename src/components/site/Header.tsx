import Link from 'next/link';
import { LeadButton } from '@/components/LeadProvider';
import { cn } from '@/lib/utils';
import { MobileNav } from './MobileNav';
import { container, focusRing } from './styles';

export const NAV = [
  { href: '/products', label: 'Products' },
  { href: '/industries', label: 'Industries' },
  { href: '/about', label: 'About' },
  { href: '/contact', label: 'Contact' },
];

export function Header({ brandName, phone }: { brandName: string; phone: string }) {
  return (
    <header className="sticky top-0 z-50 border-b bg-white/96 backdrop-blur-md backdrop-saturate-[1.4]">
      <div className={cn(container, 'flex h-16 items-center gap-6 md:h-[72px]')}>
        <Link href="/" className={cn('mr-auto inline-flex items-center gap-2.5 rounded-md', focusRing)} aria-label={`${brandName} home`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="block h-10 w-auto" src="/logo-mark.svg" alt="" width={80} height={40} />
          <span className="font-display text-lg font-semibold tracking-[0.01em] text-primary min-[381px]:text-[1.3125rem]">{brandName}</span>
        </Link>
        <nav aria-label="Main" className="hidden min-[960px]:block">
          <ul className="flex gap-1">
            {NAV.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  className={cn('block rounded-md px-3.5 py-2 text-[0.9375rem] font-bold text-foreground transition-colors hover:bg-muted hover:text-primary', focusRing)}
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="hidden items-center gap-4 min-[960px]:flex">
          <a
            className={cn('hidden rounded-sm text-[0.9375rem] font-bold whitespace-nowrap text-foreground hover:text-primary min-[1101px]:inline', focusRing)}
            href={`tel:${phone.replace(/[^\d+]/g, '')}`}
          >
            {phone}
          </a>
          <LeadButton source="header" variant="default" size="lg" className="px-4 font-bold">Get brochure</LeadButton>
        </div>
        <MobileNav links={NAV} phone={phone} brandName={brandName} />
      </div>
    </header>
  );
}
