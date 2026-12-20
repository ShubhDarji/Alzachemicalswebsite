import Link from 'next/link';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { Thumb } from './Thumb';
import { cardHover, container, focusRing, h3 } from './styles';

/** Image-topped link card for product ranges and industries. */
export function LinkCard({
  href,
  image,
  title,
  summary,
  meta,
  headingLevel = 'h3',
}: {
  href: string;
  image: string;
  title: string;
  summary?: string;
  meta: React.ReactNode;
  headingLevel?: 'h2' | 'h3';
}) {
  const H = headingLevel;
  return (
    <Link href={href} className={cn('group block h-full rounded-xl', focusRing)}>
      <Card className={cn('h-full gap-0 overflow-hidden py-0 shadow-[0_1px_2px_rgba(17,24,39,0.06),0_4px_16px_rgba(17,24,39,0.06)]', cardHover)}>
        <Thumb src={image} alt={title} label={title} className="aspect-video" />
        <div className="flex flex-1 flex-col px-[22px] pt-5 pb-[22px]">
          <H className={cn(h3, 'mb-2 font-sans text-xl')}>{title}</H>
          {summary && <p className="mb-4 text-[0.9375rem] text-muted-foreground">{summary}</p>}
          <span className="mt-auto text-[0.9375rem] font-bold text-primary">
            {meta} <span aria-hidden="true">&rarr;</span>
          </span>
        </div>
      </Card>
    </Link>
  );
}

export const cardGrid = 'grid grid-cols-1 gap-5 md:grid-cols-3 md:gap-6';

/** Compact industry card with a navy left rule that turns red on hover. */
export function IndustryCard({ href, name, summary }: { href: string; name: string; summary?: string }) {
  return (
    <Link href={href} className={cn('group block h-full rounded-xl', focusRing)}>
      <Card className="h-full gap-1 border-l-4 border-l-primary px-[22px] py-5 shadow-none transition-[box-shadow,border-color] duration-200 group-hover:border-l-brand-red group-hover:shadow-[0_2px_4px_rgba(17,24,39,0.08),0_12px_28px_rgba(17,24,39,0.1)] motion-reduce:transition-none">
        <h3 className="text-[1.0625rem] leading-[1.2] font-bold tracking-[-0.015em]">{name}</h3>
        {summary && <p className="text-[0.9rem] text-muted-foreground">{summary}</p>}
      </Card>
    </Link>
  );
}

/** Numbered reasons-to-buy list. */
export function WhyList({ items }: { items: { title: string; text: string }[] }) {
  return (
    <ul className="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-6">
      {items.map((w, i) => (
        <li key={i}>
          <Card className="h-full gap-0 p-6 shadow-none">
            <span className="mb-3 inline-block w-fit border-b-2 border-brand-red pb-1.5 text-sm font-extrabold tracking-[0.06em] text-brand-red" aria-hidden="true">
              {String(i + 1).padStart(2, '0')}
            </span>
            <h3 className={cn(h3, 'mb-1.5')}>{w.title}</h3>
            <p className="text-muted-foreground">{w.text}</p>
          </Card>
        </li>
      ))}
    </ul>
  );
}

/** Key figures strip. `flat` adds a top rule for use under a plain section. */
export function Stats({ items, flat = false }: { items: { label: string; value: string }[]; flat?: boolean }) {
  return (
    <section className={cn('border-b bg-white', flat && 'border-t')} aria-label="Key facts">
      <div className={container}>
        <dl className="grid grid-cols-1 sm:grid-cols-[repeat(auto-fit,minmax(0,1fr))]">
          {items.map((st, i) => (
            <div key={i} className="flex flex-col-reverse border-b py-5 last:border-b-0 sm:border-b-0 sm:border-l sm:px-6 sm:py-7 sm:first:border-l-0 sm:first:pl-0">
              <dt className="text-[0.9375rem] text-muted-foreground">{st.label}</dt>
              <dd className="text-[1.75rem] leading-[1.2] font-extrabold tracking-[-0.02em] text-primary">{st.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

/** Pill list of service cities, ending with a highlighted "All of India". */
export function AreaList({ areas }: { areas: string[] }) {
  const pill = 'inline-flex items-center rounded-full border px-4 py-2.5 text-[0.9375rem] font-bold';
  return (
    <ul className="flex flex-wrap gap-2.5" aria-label="Cities we serve in Gujarat">
      {areas.map((a) => (
        <li key={a} className={cn(pill, 'bg-white')}>
          <span className="mr-2 inline-block size-[7px] rounded-full bg-primary" aria-hidden="true" />
          {a}
        </li>
      ))}
      <li className={cn(pill, 'border-primary bg-primary text-white')}>
        <span className="mr-2 inline-block size-[7px] rounded-full bg-brand-red" aria-hidden="true" />
        All of India
      </li>
    </ul>
  );
}

/** Rounded link chip (range and industry cross-links). */
export function ChipLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Badge asChild variant="outline" className={cn('min-h-10 gap-2 rounded-full bg-muted px-3.5 py-[7px] text-[0.9rem] font-bold text-foreground hover:border-primary hover:bg-secondary hover:text-brand-dark', focusRing)}>
      <Link href={href}>{children}</Link>
    </Badge>
  );
}

export function ChipRow({ children, className }: { children: React.ReactNode; className?: string }) {
  return <ul className={cn('flex flex-wrap gap-2', className)}>{children}</ul>;
}
