import { cn } from '@/lib/utils';

// Image with a tasteful placeholder when the URL is empty. Never renders a broken image.
export function initials(name: string) {
  const words = name.replace(/[^A-Za-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean);
  return (words.slice(0, 2).map((w) => w[0]).join('') || 'A').toUpperCase();
}

/** className can override the 4:3 aspect (e.g. `aspect-video`) and the initials size via `[&_[data-initials]]:text-...`. */
export function Thumb({ src, alt, label, className = '' }: { src: string; alt: string; label: string; className?: string }) {
  if (src) {
    return (
      <div className={cn('relative aspect-[4/3] overflow-hidden bg-muted', className)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={alt} loading="lazy" className="size-full object-cover" />
      </div>
    );
  }
  return (
    <div
      className={cn(
        'relative grid aspect-[4/3] place-items-center overflow-hidden text-primary',
        'bg-[radial-gradient(circle_at_80%_15%,rgba(214,40,40,0.22),transparent_45%),linear-gradient(140deg,#eff0f9_0%,#d3e6ec_100%)]',
        className,
      )}
      role="img"
      aria-label={alt}
    >
      <svg className="absolute right-[10%] bottom-[12%] w-[22%] max-w-[72px] opacity-35" viewBox="0 0 48 48" aria-hidden="true">
        <path d="M18 6h12M20 6v12L9 38a4 4 0 0 0 3.5 6h23a4 4 0 0 0 3.5-6L28 18V6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M13.5 32h21" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
      <span data-initials className="text-[clamp(1.75rem,6vw,2.75rem)] font-extrabold tracking-[0.02em] text-primary opacity-85" aria-hidden="true">
        {initials(label)}
      </span>
    </div>
  );
}
