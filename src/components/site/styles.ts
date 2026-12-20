// Shared Tailwind class strings for the public site, so headings and wrappers stay identical everywhere.

/** Centered page column: 1200px content plus gutters (16px mobile, 32px from md). */
export const container = 'mx-auto w-full max-w-[1264px] px-4 md:px-8';

export const h1 = 'font-display text-[clamp(2.125rem,1.5rem+2.8vw,3.5rem)] font-semibold leading-[1.12] mb-[0.5em]';
export const h2 = 'font-display text-[clamp(1.625rem,1.3rem+1.3vw,2.25rem)] font-semibold leading-[1.2] mb-[0.5em]';
export const h3 = 'text-[1.1875rem] font-bold leading-[1.2] tracking-[-0.015em] mb-[0.5em]';

export const eyebrow = 'mb-3 text-[0.8125rem] font-bold uppercase tracking-[0.08em] text-primary';
export const eyebrowLight = 'mb-3 text-[0.8125rem] font-bold uppercase tracking-[0.08em] text-[#ffb4b4]';
export const label = 'mb-2 text-[0.8125rem] font-bold uppercase tracking-[0.06em] text-muted-foreground';

/** Visible focus ring for custom links (shadcn components bring their own). */
export const focusRing = 'outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-white';
/** Same ring for controls on navy backgrounds. */
export const focusRingLight = 'outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-brand-dark';

export const textLink = `font-bold text-primary underline underline-offset-[3px] hover:text-brand-dark rounded-sm ${focusRing}`;
export const linkArrow = `whitespace-nowrap font-bold text-primary no-underline hover:underline underline-offset-[3px] rounded-sm ${focusRing}`;

/** Interactive card hover used by product, category and industry cards (wrapped in a group link). */
export const cardHover =
  'transition-[box-shadow,transform,border-color] duration-200 group-hover:-translate-y-0.5 group-hover:border-[#cfd1e6] group-hover:shadow-[0_2px_4px_rgba(17,24,39,0.08),0_12px_28px_rgba(17,24,39,0.1)] motion-reduce:transition-none motion-reduce:group-hover:translate-y-0';

/** Big hero and band buttons. */
export const btnXl = 'h-auto min-h-[52px] px-[26px] py-3.5 text-base font-bold';
export const btnText = 'font-bold';
export const empty = 'py-12 text-center text-muted-foreground';
export const prose = 'max-w-[70ch] space-y-4 pt-2 text-[1.0625rem]';
