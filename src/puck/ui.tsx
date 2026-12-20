/**
 * Page builder design tokens and layout primitives.
 * Every option an editor can pick maps to a fixed, brand-bound Tailwind class here:
 * no free colours, no free pixel values. Class strings are written out in full so Tailwind finds them.
 *
 * Tone-aware text: a Shell sets --pk-heading / --pk-muted for its background, and pieces read them,
 * so a heading is navy on white and white on navy without the editor changing anything.
 */
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type Opt<T extends string = string> = { label: string; value: T };
export const opts = <T extends string>(o: Record<T, string>): Opt<T>[] => (Object.keys(o) as T[]).map((value) => ({ value, label: o[value] }));

/* ---------- Section backgrounds ---------- */
export const TONES = {
  white: 'White',
  soft: 'Soft grey',
  tint: 'Light navy tint',
  red: 'Light red tint',
  navy: 'Navy',
  dark: 'Dark navy',
} as const;
export type Tone = keyof typeof TONES;

const LIGHT_TEXT = '[--pk-heading:var(--primary)] [--pk-muted:var(--muted-foreground)] [--pk-accent:var(--brand-red)] text-foreground';
const DARK_TEXT = '[--pk-heading:var(--color-white)] [--pk-muted:color-mix(in_oklab,var(--color-white)_78%,transparent)] [--pk-accent:var(--color-white)] text-white';
export const LIGHT_SCOPE = LIGHT_TEXT;

const toneClass: Record<Tone, string> = {
  white: `bg-background ${LIGHT_TEXT}`,
  soft: `bg-muted ${LIGHT_TEXT}`,
  tint: `bg-secondary ${LIGHT_TEXT}`,
  red: `bg-brand-red/[0.06] ${LIGHT_TEXT}`,
  navy: `bg-primary ${DARK_TEXT}`,
  dark: `bg-brand-dark ${DARK_TEXT}`,
};
export const isDark = (t: string) => t === 'navy' || t === 'dark';

/* ---------- Spacing, width, gap ---------- */
export const SPACE = { none: 'None', sm: 'Small', md: 'Medium', lg: 'Large', xl: 'Extra large' } as const;
export type Space = keyof typeof SPACE;
const padTop: Record<Space, string> = { none: 'pt-0', sm: 'pt-6 md:pt-8', md: 'pt-10 md:pt-14', lg: 'pt-14 md:pt-20', xl: 'pt-20 md:pt-28' };
const padBottom: Record<Space, string> = { none: 'pb-0', sm: 'pb-6 md:pb-8', md: 'pb-10 md:pb-14', lg: 'pb-14 md:pb-20', xl: 'pb-20 md:pb-28' };
export const gapClass: Record<Space, string> = { none: 'gap-0', sm: 'gap-4', md: 'gap-6 md:gap-8', lg: 'gap-8 md:gap-12', xl: 'gap-10 md:gap-16' };
export const spacerClass: Record<Space, string> = { none: 'h-0', sm: 'h-4', md: 'h-8', lg: 'h-12 md:h-16', xl: 'h-16 md:h-24' };

export const WIDTHS = { narrow: 'Narrow (reading width)', normal: 'Normal', wide: 'Wide', full: 'Full width' } as const;
export type Width = keyof typeof WIDTHS;
const widthClass: Record<Width, string> = { narrow: 'max-w-3xl', normal: 'max-w-6xl', wide: 'max-w-7xl', full: 'max-w-none' };

export const ALIGN = { left: 'Left', center: 'Centre', right: 'Right' } as const;
export type Align = keyof typeof ALIGN;
export const alignClass: Record<Align, string> = { left: 'text-left', center: 'text-center', right: 'text-right' };
/** Piece-level align adds "inherit", so pieces follow their section by default. */
export const PIECE_ALIGN = { inherit: 'Same as section', ...ALIGN } as const;
export type PieceAlign = keyof typeof PIECE_ALIGN;
export const pieceAlign = (a: string) => (a in alignClass ? alignClass[a as Align] : '');
/** Flex rows (buttons, badges) follow the text alignment around them. */
export const ROW = 'flex flex-wrap gap-3 [.text-center_&]:justify-center [.text-right_&]:justify-end';

export function Container({ width = 'normal', className, children }: { width?: Width; className?: string; children: ReactNode }) {
  return <div className={cn('mx-auto w-full px-4 sm:px-6 lg:px-8', widthClass[width] ?? widthClass.normal, className)}>{children}</div>;
}

/** Full-width band with a brand background, optional photo under a navy overlay, and padding tokens. */
export function Shell({
  tone = 'white', image, top = 'lg', bottom = 'lg', width = 'normal', align, id, label, className, bgColor, textColor, children,
}: {
  tone?: string; image?: string; top?: string; bottom?: string; width?: string; align?: string; bgColor?: string; textColor?: string;
  id?: string; label?: string; className?: string; children: ReactNode;
}) {
  const t: Tone = image ? 'dark' : tone in toneClass ? (tone as Tone) : 'white';
  return (
    <section
      id={id}
      aria-label={label}
      style={{ backgroundColor: image ? undefined : bgColor, color: textColor, ...(textColor ? { '--pk-heading': textColor, '--pk-muted': textColor, '--pk-accent': textColor } : {}) } as React.CSSProperties}
      className={cn('relative isolate overflow-hidden', toneClass[t], padTop[top as Space] ?? padTop.lg, padBottom[bottom as Space] ?? padBottom.lg, align && pieceAlign(align))}
    >
      {image && (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={image} alt="" loading="lazy" className="absolute inset-0 -z-20 size-full object-cover" />
          <div aria-hidden="true" className="absolute inset-0 -z-10 bg-brand-dark/80" />
        </>
      )}
      <Container width={width as Width} className={className}>{children}</Container>
    </section>
  );
}

/* ---------- Type ---------- */
export const HEADING_SIZES = { auto: 'Match the level', sm: 'Small', md: 'Medium', lg: 'Large', xl: 'Extra large', display: 'Display' } as const;
export type HeadingSize = keyof typeof HEADING_SIZES;
const headingSize: Record<Exclude<HeadingSize, 'auto'>, string> = {
  sm: 'text-xl md:text-2xl',
  md: 'text-2xl md:text-3xl',
  lg: 'text-3xl md:text-4xl',
  xl: 'text-4xl md:text-5xl',
  display: 'text-5xl md:text-6xl',
};
const levelSize = { h1: 'xl', h2: 'lg', h3: 'sm' } as const;
export const HEADING_TONES = { auto: 'Fits the background', primary: 'Navy', foreground: 'Near black', white: 'White', red: 'Red' } as const;
const headingTone: Record<keyof typeof HEADING_TONES, string> = {
  auto: 'text-[var(--pk-heading,var(--primary))]',
  primary: 'text-primary',
  foreground: 'text-foreground',
  white: 'text-white',
  red: 'text-brand-red',
};

export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn('mb-3 font-display text-sm font-medium tracking-wide text-[var(--pk-accent,var(--brand-red))] uppercase', className)}>{children}</p>;
}

export function Title({
  level = 'h2', size = 'auto', tone = 'auto', className, id, style, children,
}: { level?: string; size?: string; tone?: string; className?: string; id?: string; style?: React.CSSProperties; children: ReactNode }) {
  const Tag = (level === 'h1' || level === 'h3' ? level : 'h2') as 'h1' | 'h2' | 'h3';
  const s = size in headingSize ? (size as keyof typeof headingSize) : levelSize[Tag];
  return (
    <Tag id={id} style={style} className={cn('font-display leading-tight font-semibold text-balance', headingSize[s], headingTone[(tone in headingTone ? tone : 'auto') as keyof typeof headingTone], className)}>
      {children}
    </Tag>
  );
}

/** Eyebrow + h2 + intro line, used by the ready-made sections. */
export function SectionTitle({ eyebrow, title, sub, className }: { eyebrow?: string; title: string; sub?: string; className?: string }) {
  if (!eyebrow && !title && !sub) return null;
  return (
    <header className={cn('mb-8 max-w-2xl md:mb-10 [.text-center_&]:mx-auto', className)}>
      {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
      {title && <Title>{title}</Title>}
      {sub && <p className="mt-3 text-lg text-[var(--pk-muted,var(--muted-foreground))]">{sub}</p>}
    </header>
  );
}

export const TEXT_SIZES = { sm: 'Small', base: 'Normal', lg: 'Large', xl: 'Intro (extra large)' } as const;
export const textSize: Record<keyof typeof TEXT_SIZES, string> = { sm: 'text-sm', base: 'text-base', lg: 'text-lg', xl: 'text-xl leading-relaxed' };
export const MUTED = 'text-[var(--pk-muted,var(--muted-foreground))]';

export const paras = (t: string) => (t || '').split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean);
export const tel = (phone: string) => `tel:${phone.replace(/[^\d+]/g, '')}`;
export const wa = (num: string) => `https://wa.me/${num.replace(/\D/g, '')}`;
export const safeHref = (h: string) => (/^\/[a-z0-9/-]*$/.test(h || '') ? h : '/');
