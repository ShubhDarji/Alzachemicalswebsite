'use client';
import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { MenuIcon } from 'lucide-react';
import { LeadButton } from '@/components/LeadProvider';
import { Button } from '@/components/ui/button';
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { cn } from '@/lib/utils';
import { focusRing } from './styles';

export function MobileNav({ links, phone, brandName }: { links: { href: string; label: string }[]; phone: string; brandName?: string }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  return (
    <div className="min-[960px]:hidden">
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          {/* data-lead-return: the lead form returns focus here when it was opened from inside this menu. */}
          <Button variant="ghost" size="icon" className="-mr-2 size-11 text-foreground [&_svg:not([class*='size-'])]:size-6" data-lead-return>
            <MenuIcon aria-hidden="true" />
            <span className="sr-only">Open menu</span>
          </Button>
        </SheetTrigger>
        <SheetContent
          side="right"
          className="w-full gap-0 overflow-y-auto sm:max-w-sm"
          // The lead form takes focus when it opens from this menu; do not pull it back to the toggle.
          onCloseAutoFocus={(e) => { if (document.querySelector('[data-lead-dialog]')) e.preventDefault(); }}
        >
          <SheetHeader className="border-b px-4 py-5">
            <SheetTitle className="font-display text-xl text-primary">{brandName || 'Menu'}</SheetTitle>
            <SheetDescription className="sr-only">Site navigation</SheetDescription>
          </SheetHeader>
          <nav aria-label="Mobile" className="px-4">
            <ul>
              {links.map((l) => (
                <li key={l.href}>
                  <SheetClose asChild>
                    <Link
                      href={l.href}
                      aria-current={pathname.startsWith(l.href) ? 'page' : undefined}
                      className={cn('block border-b px-1 py-3.5 text-lg font-bold text-foreground aria-[current=page]:text-primary', focusRing)}
                    >
                      {l.label}
                    </Link>
                  </SheetClose>
                </li>
              ))}
            </ul>
          </nav>
          <div className="grid gap-3 px-4 pt-6 pb-8">
            <LeadButton source="header:mobile" variant="default" size="xl" className="w-full font-bold" onClick={() => setOpen(false)}>
              Download the brochure
            </LeadButton>
            <Button asChild variant="outline" size="xl" className="w-full border-primary font-bold text-primary hover:bg-secondary hover:text-brand-dark">
              <a href={`tel:${phone.replace(/[^\d+]/g, '')}`}>Call {phone}</a>
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
