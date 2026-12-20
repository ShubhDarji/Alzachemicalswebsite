import { Fragment } from 'react';
import Link from 'next/link';
import { LeadButton } from '@/components/LeadProvider';
import { Button } from '@/components/ui/button';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { cn } from '@/lib/utils';
import { btnXl, container, eyebrow as eyebrowCls, eyebrowLight, h2, focusRingLight } from './styles';

/** Centered page column. */
export function Container({ className, ...props }: React.ComponentProps<'div'>) {
  return <div className={cn(container, className)} {...props} />;
}

type Tone = 'plain' | 'soft' | 'navy';

const TONES: Record<Tone, string> = {
  plain: 'bg-background',
  soft: 'bg-muted',
  navy: 'bg-brand-dark text-white [&_h2]:text-white',
};

/**
 * Standard page section: vertical rhythm, background tone and the centered container.
 * Children are rendered inside the container.
 */
export function Section({
  tone = 'plain',
  children,
  className,
  id,
  'aria-labelledby': labelledBy,
  'aria-label': label,
}: {
  tone?: Tone;
  children: React.ReactNode;
  className?: string;
  id?: string;
  'aria-labelledby'?: string;
  'aria-label'?: string;
}) {
  return (
    <section id={id} aria-labelledby={labelledBy} aria-label={label} className={cn('py-14 md:py-[88px]', TONES[tone], className)}>
      <div className={container}>{children}</div>
    </section>
  );
}

export function SectionHead({ eyebrow, title, sub, id, className }: { eyebrow?: string; title: string; sub?: string; id?: string; className?: string }) {
  return (
    <header className={cn('mb-8 max-w-[720px]', className)}>
      {eyebrow && <p className={eyebrowCls}>{eyebrow}</p>}
      <h2 id={id} className={cn(h2, 'mb-[0.35em]')}>{title}</h2>
      {sub && <p className="text-[1.0625rem] text-muted-foreground">{sub}</p>}
    </header>
  );
}

/** A SectionHead with a link aligned to its right (wraps below on small screens). */
export function SectionHeadRow({ children, href, linkLabel }: { children: React.ReactNode; href: string; linkLabel: string }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-x-6 gap-y-2 [&>header]:mb-0">
      {children}
      <Button asChild variant="link" className="h-auto px-0 text-[0.9375rem] font-bold">
        <Link href={href}>
          {linkLabel} <span aria-hidden="true">&rarr;</span>
        </Link>
      </Button>
    </div>
  );
}

export function PageHero({ eyebrow, title, sub, children }: { eyebrow?: string; title: string; sub?: string; children?: React.ReactNode }) {
  return (
    <section className="bg-[radial-gradient(circle_at_90%_0%,rgba(214,40,40,0.16),transparent_40%),linear-gradient(135deg,var(--brand-dark),var(--brand))] pt-12 pb-11 text-white md:pt-[72px] md:pb-16">
      <div className={container}>
        {eyebrow && <p className={eyebrowLight}>{eyebrow}</p>}
        <h1 className="mb-[0.5em] max-w-[24ch] font-display text-[clamp(1.875rem,1.4rem+2vw,2.75rem)] leading-[1.12] font-semibold text-white">{title}</h1>
        {sub && <p className="max-w-[60ch] text-[1.0625rem] text-[#dcdcf2]">{sub}</p>}
        {children && <div className="mt-6 flex flex-wrap gap-3">{children}</div>}
      </div>
    </section>
  );
}

export function Breadcrumbs({ items }: { items: { href?: string; label: string }[] }) {
  return (
    <Breadcrumb className="pt-5 pb-1">
      <BreadcrumbList className="gap-1 text-sm sm:gap-1">
        {items.map((it, i) => (
          <Fragment key={i}>
            {i > 0 && <BreadcrumbSeparator className="text-[#a9b6bc]">/</BreadcrumbSeparator>}
          <BreadcrumbItem>
            {it.href ? (
              <BreadcrumbLink asChild className="rounded-sm text-muted-foreground underline-offset-[3px] hover:text-primary hover:underline">
                <Link href={it.href}>{it.label}</Link>
              </BreadcrumbLink>
            ) : (
              <BreadcrumbPage className="font-bold">{it.label}</BreadcrumbPage>
            )}
          </BreadcrumbItem>
          </Fragment>
        ))}
      </BreadcrumbList>
    </Breadcrumb>
  );
}

export function CtaBand({ source, title, sub, interest, phone }: { source: string; title: string; sub: string; interest?: string; phone?: string }) {
  const hid = `cta-${source.replace(/[^a-z0-9]/gi, '-')}`;
  return (
    <section className="bg-brand-dark py-12 text-white min-[900px]:py-16" aria-labelledby={hid}>
      <div className={cn(container, 'grid items-center gap-6 min-[900px]:grid-cols-[1fr_auto] min-[900px]:gap-12')}>
        <div>
          <h2 id={hid} className={cn(h2, 'mb-2 text-white')}>{title}</h2>
          <p className="text-[1.0625rem] text-[#c6dde4]">{sub}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <LeadButton source={source} interest={interest} size="xl" className={cn(btnXl, 'w-full min-[480px]:w-auto', focusRingLight)}>
            Download the brochure
          </LeadButton>
          {phone && (
            <Button asChild variant="outline-light" size="xl" className={cn(btnXl, 'w-full min-[480px]:w-auto', focusRingLight)}>
              <a href={`tel:${phone.replace(/[^\d+]/g, '')}`}>Call {phone}</a>
            </Button>
          )}
        </div>
      </div>
    </section>
  );
}
