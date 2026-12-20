/**
 * Visual page builder blocks (Puck 0.24).
 * - Company blocks read Admin > Site content through puck.metadata, so company details are edited once.
 * - Catalogue blocks read live products, ranges and industries.
 * - Layout blocks give editors columns and pieces, but every option maps to a brand token in ./ui.
 * Validation in /api/admin/pages/[slug] checks every prop named `image` (own uploads only) and `href`
 * (internal paths only), so keep those names for any image URL or link.
 */
import type { Config, Data, Fields, Slot } from '@puckeditor/core';
import Link from 'next/link';
import {
  ArrowRight, Award, BadgeCheck, Beaker, Check, Clock, Droplets, Factory, FlaskConical, Leaf, MapPin,
  Package, Phone, Recycle, ShieldCheck, Sparkles, Truck, Users, type LucideIcon,
} from 'lucide-react';
import type { SiteSettings } from '@/lib/site-settings';
import type { categories, products, industries } from '@/db/schema';
import { LeadButton } from '@/components/LeadProvider';
import { PageHero, CtaBand } from '@/components/site/Section';
import { ProductCard, ProductGrid } from '@/components/site/ProductCard';
import { Thumb } from '@/components/site/Thumb';
import { HeroSlider } from '@/components/site/HeroSlider';
import { Button as UIButton, buttonVariants } from '@/components/ui/button';
import { Card as UICard } from '@/components/ui/card';
import { Badge as UIBadge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { cn } from '@/lib/utils';
import { ImageField } from './ImageField';
import { ColorField } from './ColorField';
import { FreeCanvasEditing } from './FreeCanvas';
import { CanvasView, CANVAS_HEIGHTS, type CanvasItem } from './canvas-view';
import { hex } from './color';
import {
  ALIGN, Eyebrow, HEADING_SIZES, HEADING_TONES, LIGHT_SCOPE, MUTED, PIECE_ALIGN, ROW, SPACE, SectionTitle,
  Shell, TEXT_SIZES, TONES, Title, WIDTHS, gapClass, opts, paras, pieceAlign, safeHref, spacerClass, tel, textSize, wa,
} from './ui';

export type PageMeta = {
  settings: SiteSettings;
  categories: (typeof categories.$inferSelect)[];
  products: (typeof products.$inferSelect)[];
  industries: (typeof industries.$inferSelect)[];
};

const meta = (m: unknown) => m as PageMeta;
const SHARED_NOTE = 'Shared company info: it appears on every page and goes live for the whole site when you publish. Also editable in Admin > Site content.';

/* ---------- Field helpers ---------- */
const image = (label: string) => ({
  type: 'custom' as const,
  label,
  render: ({ value, onChange, readOnly }: { value: string; onChange: (v: string) => void; readOnly?: boolean }) => (
    <ImageField label={label} value={value ?? ''} onChange={onChange} readOnly={readOnly} />
  ),
});
const color = (label: string) => ({
  type: 'custom' as const,
  label,
  render: ({ value, onChange, readOnly }: { value: string; onChange: (v: string) => void; readOnly?: boolean }) => (
    <ColorField label={label} value={value ?? ''} onChange={onChange} readOnly={readOnly} />
  ),
});
const note = { type: 'custom' as const, label: 'Shared', render: () => <p className="rounded-md bg-secondary p-2 text-xs leading-relaxed text-secondary-foreground">{SHARED_NOTE}</p> };
type Slide = { image: string; heading: string; text: string };
/** In the editor, company blocks show their own (editable) props; public pages always read Site content. */
const live = <T,>(editing: boolean, fromProps: T, fromSite: T): T => (editing ? fromProps : fromSite);
const text = (label: string, placeholder?: string) => ({ type: 'text' as const, label, placeholder });
const area = (label: string, placeholder?: string) => ({ type: 'textarea' as const, label, placeholder });
const select = <T extends string>(label: string, o: Record<T, string>) => ({ type: 'select' as const, label, options: opts(o) });
const radio = <T extends string>(label: string, o: Record<T, string>) => ({ type: 'radio' as const, label, options: opts(o) });
const yesNo = (label: string, yes = 'Show', no = 'Hide') => ({ type: 'radio' as const, label, options: [{ label: yes, value: true }, { label: no, value: false }] });

const head = { eyebrow: text('Small label above'), title: text('Heading') } satisfies Fields;
/** Ready-made sections get a light palette only: their cards are designed for light backgrounds. */
const SECTION_BG = { white: TONES.white, soft: TONES.soft, tint: TONES.tint } as const;
const bg = radio('Background', SECTION_BG);

/* ---------- Pieces vocabulary ---------- */
const ICONS: Record<string, { label: string; Icon: LucideIcon }> = {
  flask: { label: 'Flask', Icon: FlaskConical },
  beaker: { label: 'Beaker', Icon: Beaker },
  droplets: { label: 'Water', Icon: Droplets },
  factory: { label: 'Factory', Icon: Factory },
  package: { label: 'Pack / drum', Icon: Package },
  truck: { label: 'Delivery', Icon: Truck },
  shield: { label: 'Safety', Icon: ShieldCheck },
  badge: { label: 'Certified', Icon: BadgeCheck },
  award: { label: 'Quality award', Icon: Award },
  leaf: { label: 'Eco', Icon: Leaf },
  recycle: { label: 'Recycle', Icon: Recycle },
  sparkles: { label: 'Cleaning', Icon: Sparkles },
  clock: { label: 'On time', Icon: Clock },
  users: { label: 'People', Icon: Users },
  pin: { label: 'Location', Icon: MapPin },
  phone: { label: 'Phone', Icon: Phone },
};
const ICON_OPTIONS = [{ label: 'No icon', value: '' }, ...Object.entries(ICONS).map(([value, i]) => ({ value, label: i.label }))];

const BTN_VARIANTS = { brand: 'Red (main action)', default: 'Navy', outline: 'Outline', 'outline-light': 'Outline on dark', secondary: 'Soft navy', link: 'Text link' } as const;
type BtnVariant = keyof typeof BTN_VARIANTS;
const BTN_SIZES = { sm: 'Small', default: 'Normal', lg: 'Large', xl: 'Extra large' } as const;
const ACTIONS = { brochure: 'Open brochure form (collects lead)', call: 'Call us', whatsapp: 'WhatsApp us', link: 'Go to a page on this site' } as const;

type ButtonItem = { label: string; action: keyof typeof ACTIONS; href: string; variant: BtnVariant };

function Action({ item, size, full, settings, interest }: { item: ButtonItem; size: string; full?: boolean; settings: SiteSettings; interest?: string }) {
  const variant = (item.variant in BTN_VARIANTS ? item.variant : 'brand') as BtnVariant;
  const cls = cn(buttonVariants({ variant, size: (size in BTN_SIZES ? size : 'default') as keyof typeof BTN_SIZES }), full && 'w-full sm:w-auto');
  const label = item.label || 'Button';
  if (item.action === 'call') return <a className={cls} href={tel(settings.phone)}><Phone aria-hidden="true" />{label}</a>;
  if (item.action === 'whatsapp') return <a className={cls} href={wa(settings.whatsapp)} target="_blank" rel="noopener noreferrer">{label}</a>;
  if (item.action === 'link') return <Link className={cls} href={safeHref(item.href)}>{label}</Link>;
  return <LeadButton source="page:button" interest={interest} className={cls}>{label}</LeadButton>;
}

/* ---------- Column presets ---------- */
const LAYOUTS = {
  '1': '1 column',
  '2': '2 columns, equal',
  '2-21': '2 columns, wide left (2:1)',
  '2-12': '2 columns, wide right (1:2)',
  '2-32': '2 columns, slightly wide left (3:2)',
  '2-23': '2 columns, slightly wide right (2:3)',
  '3': '3 columns, equal',
  '3-112': '3 columns, wide right (1:1:2)',
  '3-211': '3 columns, wide left (2:1:1)',
  '3-121': '3 columns, wide middle (1:2:1)',
  '4': '4 columns, equal',
} as const;
type LayoutKey = keyof typeof LAYOUTS;
const layoutGrid: Record<LayoutKey, string> = {
  '1': 'md:grid-cols-1',
  '2': 'md:grid-cols-2',
  '2-21': 'md:grid-cols-[2fr_1fr]',
  '2-12': 'md:grid-cols-[1fr_2fr]',
  '2-32': 'md:grid-cols-[3fr_2fr]',
  '2-23': 'md:grid-cols-[2fr_3fr]',
  '3': 'md:grid-cols-3',
  '3-112': 'md:grid-cols-[1fr_1fr_2fr]',
  '3-211': 'md:grid-cols-[2fr_1fr_1fr]',
  '3-121': 'md:grid-cols-[1fr_2fr_1fr]',
  '4': 'md:grid-cols-2 lg:grid-cols-4',
};
const VALIGN = { top: 'Top', middle: 'Middle', bottom: 'Bottom', stretch: 'Stretch to same height' } as const;
const valignClass: Record<keyof typeof VALIGN, string> = { top: 'items-start', middle: 'items-center', bottom: 'items-end', stretch: 'items-stretch' };
const MOBILE = { stack: 'One under another', two: 'Two side by side' } as const;

/* ---------- Props ---------- */
type Props = {
  SiteHero: { note: string; eyebrow: string; heading: string; sub: string; cta: string; slides: Slide[] };
  Stats: { note: string; items: { value: string; label: string }[] };
  About: { note: string; heading: string; body: string; image: string; bg: string };
  WhyUs: { note: string; eyebrow: string; title: string; items: { title: string; text: string }[]; bg: string };
  ServiceAreas: { note: string; eyebrow: string; title: string; areas: string; bg: string };
  Ranges: { eyebrow: string; title: string; sub: string; bg: string };
  Products: { eyebrow: string; title: string; count: number; bg: string };
  Industries: { eyebrow: string; title: string; bg: string };
  PageHeader: { eyebrow: string; title: string; sub: string; brochure: boolean };
  Text: { eyebrow: string; title: string; body: string; bg: string; align: string };
  ImageText: { eyebrow: string; title: string; body: string; image: string; side: string; cta: string; bg: string };
  Cta: { title: string; sub: string };
  Layout: {
    layout: LayoutKey; gap: string; valign: keyof typeof VALIGN; width: string; top: string; bottom: string;
    tone: string; bgColor: string; textColor: string; image: string; align: string; mobile: keyof typeof MOBILE; reverse: boolean;
    col1: Slot; col2: Slot; col3: Slot; col4: Slot;
  };
  Heading: { eyebrow: string; title: string; sub: string; level: string; size: string; align: string; tone: string; color: string };
  Paragraph: { text: string; size: keyof typeof TEXT_SIZES; align: string; muted: boolean; measure: boolean; color: string };
  FreeCanvas: { height: string; width: string; tone: string; bgColor: string; image: string; items: CanvasItem[] };
  Picture: { image: string; alt: string; aspect: string; fit: string; radius: string; caption: string };
  Button: { buttons: ButtonItem[]; size: string; full: boolean; align: string };
  Card: { icon: string; image: string; title: string; text: string; href: string; style: string; bgColor: string; textColor: string };
  Badge: { label: string; variant: string };
  BulletList: { items: { text: string }[]; marker: string; columns: string };
  Stat: { value: string; label: string; tone: string };
  Faq: { items: { q: string; a: string }[] };
  Divider: { space: string; tone: string };
  Spacer: { size: string };
};

const ASPECT = { auto: 'Original shape', square: 'Square', '4:3': 'Landscape 4:3', '16:9': 'Wide 16:9', '21:9': 'Banner 21:9', '3:4': 'Portrait 3:4' } as const;
const aspectClass: Record<keyof typeof ASPECT, string> = { auto: '', square: 'aspect-square', '4:3': 'aspect-[4/3]', '16:9': 'aspect-video', '21:9': 'aspect-[21/9]', '3:4': 'aspect-[3/4]' };
const RADIUS = { none: 'Square corners', sm: 'Slightly rounded', md: 'Rounded', lg: 'More rounded', xl: 'Very rounded', full: 'Circle / pill' } as const;
const radiusClass: Record<keyof typeof RADIUS, string> = { none: 'rounded-none', sm: 'rounded-sm', md: 'rounded-md', lg: 'rounded-lg', xl: 'rounded-xl', full: 'rounded-full' };

const pick = <M extends Record<string, string>>(map: M, v: string, d: keyof M) => map[(v in map ? v : d) as keyof M];

export const config: Config<Props> = {
  root: {
    fields: {
      title: text('Page name (shown in the editor only)'),
      note,
      brandName: text('Company name'),
      tagline: text('Tagline'),
      phone: text('Phone', '+91 98765 43210'),
      whatsapp: text('WhatsApp number (digits with country code)', '919876543210'),
      email: text('Email'),
      address: area('Address'),
    },
  },
  categories: {
    layout: { title: 'Layout', components: ['Layout', 'FreeCanvas', 'Spacer', 'Divider'] },
    pieces: { title: 'Pieces (use inside columns)', components: ['Heading', 'Paragraph', 'Picture', 'Button', 'Card', 'Badge', 'BulletList', 'Stat', 'Faq'] },
    sections: { title: 'Ready-made sections', components: ['PageHeader', 'Text', 'ImageText', 'Cta'] },
    company: { title: 'Company info (shared on every page)', components: ['SiteHero', 'Stats', 'About', 'WhyUs', 'ServiceAreas'] },
    catalogue: { title: 'Catalogue', components: ['Ranges', 'Products', 'Industries'] },
  },
  components: {
    /* ================= Company: shared content from Site content ================= */
    SiteHero: {
      label: 'Hero carousel',
      fields: {
        note,
        eyebrow: text('Small label above'),
        heading: area('Heading'),
        sub: area('Text'),
        cta: text('Button text'),
        slides: {
          type: 'array', label: 'Carousel slides (with an image, the hero becomes a carousel)',
          getItemSummary: (x: Slide, i?: number) => x.heading || `Slide ${(i ?? 0) + 1}`,
          arrayFields: { image: image('Slide image'), heading: area('Slide heading (blank = main heading)'), text: area('Slide text (blank = main text)') },
          defaultItemProps: { image: '', heading: '', text: '' },
        },
      },
      defaultProps: { note: '', eyebrow: '', heading: '', sub: '', cta: '', slides: [] },
      render: ({ eyebrow, heading, sub, cta: ctaP, slides: slidesP, puck }) => {
        const site = meta(puck.metadata).settings;
        const h = live(puck.isEditing, { eyebrow, heading, sub, cta: ctaP, slides: slidesP ?? [] }, { ...site.hero, slides: site.heroSlides });
        const s = { ...site, hero: { ...site.hero, eyebrow: h.eyebrow, heading: h.heading, sub: h.sub, cta: h.cta } };
        const slides = h.slides.filter((x) => x.image).map((x) => ({ image: x.image, heading: x.heading || s.hero.heading, text: x.text || s.hero.sub }));
        const cta = s.hero.cta || 'Download the brochure';
        if (slides.length) return <HeroSlider slides={slides} eyebrow={s.hero.eyebrow} cta={cta} phone={s.phone} />;
        return (
          <Shell tone="navy" image={s.hero.image} top="xl" bottom="xl" label="Introduction">
            <div className="max-w-3xl">
              {s.hero.eyebrow && <Eyebrow>{s.hero.eyebrow}</Eyebrow>}
              <Title level="h1" size="display" className="text-4xl sm:text-5xl md:text-6xl">{s.hero.heading}</Title>
              {s.hero.sub && <p className={cn('mt-5 max-w-2xl text-lg md:text-xl', MUTED)}>{s.hero.sub}</p>}
              <div className={cn(ROW, 'mt-8')}>
                <LeadButton source="page:hero" className={buttonVariants({ variant: 'brand', size: 'xl' })}>{cta}</LeadButton>
                <Link href="/products" className={buttonVariants({ variant: 'outline-light', size: 'xl' })}>Browse products</Link>
              </div>
              <p className={cn('mt-6 text-sm', MUTED)}>Prefer to talk? <a className="font-semibold text-white underline underline-offset-4" href={tel(s.phone)}>Call {s.phone}</a></p>
            </div>
          </Shell>
        );
      },
    },
    Stats: {
      label: 'Key numbers',
      fields: {
        note,
        items: {
          type: 'array', label: 'Numbers', getItemSummary: (x: { value: string; label: string }) => [x.value, x.label].filter(Boolean).join(' ') || 'Number',
          arrayFields: { value: text('Value', '25+'), label: text('Label', 'Years in business') }, defaultItemProps: { value: '', label: '' },
        },
      },
      defaultProps: { note: '', items: [] },
      render: ({ items, puck }) => {
        const stats = live(puck.isEditing, items ?? [], meta(puck.metadata).settings.stats);
        if (!stats.length) return <></>;
        return (
          <Shell tone="dark" top="md" bottom="md" label="Key facts">
            <dl className="grid grid-cols-2 gap-x-6 gap-y-8 md:grid-cols-4">
              {stats.map((st, i) => (
                <div key={i} className="flex flex-col-reverse gap-1 border-l-2 border-brand-red pl-4">
                  <dt className={cn('text-sm', MUTED)}>{st.label}</dt>
                  <dd className="font-display text-3xl font-semibold text-white md:text-4xl">{st.value}</dd>
                </div>
              ))}
            </dl>
          </Shell>
        );
      },
    },
    About: {
      label: 'About the company',
      fields: { note, heading: text('Heading'), body: area('Text (blank line = new paragraph)'), image: image('Photo'), bg },
      defaultProps: { note: '', heading: '', body: '', image: '', bg: 'white' },
      render: ({ heading, body, image: img, bg, puck }) => {
        const site = meta(puck.metadata).settings;
        const s = { ...site, about: live(puck.isEditing, { heading, body, image: img }, site.about) };
        return (
          <Shell tone={bg}>
            <div className="grid items-center gap-8 md:grid-cols-2 md:gap-12">
              <div className="max-w-prose">
                <SectionTitle eyebrow="About us" title={s.about.heading} className="mb-5 md:mb-6" />
                <div className={cn('space-y-4 text-lg leading-relaxed', MUTED)}>{paras(s.about.body).map((t, i) => <p key={i}>{t}</p>)}</div>
              </div>
              <Thumb src={s.about.image} alt={`${s.brandName} manufacturing`} label={s.brandName} className="aspect-[4/3] overflow-hidden rounded-xl [&_img]:size-full [&_img]:object-cover" />
            </div>
          </Shell>
        );
      },
    },
    WhyUs: {
      label: 'Why choose us',
      fields: {
        ...head, bg, note,
        items: {
          type: 'array', label: 'Reasons (shared)', getItemSummary: (x: { title: string }) => x.title || 'Reason',
          arrayFields: { title: text('Title'), text: area('Text') }, defaultItemProps: { title: '', text: '' },
        },
      },
      defaultProps: { note: '', eyebrow: 'Why buyers choose us', title: '', items: [], bg: 'white' },
      render: ({ eyebrow, title, items, bg, puck }) => {
        const site = meta(puck.metadata).settings;
        const s = { ...site, whyUs: live(puck.isEditing, items ?? [], site.whyUs) };
        if (!s.whyUs.length) return <></>;
        return (
          <Shell tone={bg}>
            <SectionTitle eyebrow={eyebrow} title={title || `Why ${s.brandName}`} />
            <ul className="grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {s.whyUs.map((w, i) => (
                <li key={i} className="border-t-2 border-primary pt-5">
                  <h3 className="font-display text-xl font-semibold text-primary">{w.title}</h3>
                  <p className="mt-2 text-muted-foreground">{w.text}</p>
                </li>
              ))}
            </ul>
          </Shell>
        );
      },
    },
    ServiceAreas: {
      label: 'Supply area',
      fields: { ...head, bg, note, areas: area('Cities (shared, separate with commas)', 'Ahmedabad, Vadodara, Surat') },
      defaultProps: { note: '', eyebrow: 'Supply area', title: 'Serving Gujarat and all of India', areas: '', bg: 'white' },
      render: ({ eyebrow, title, areas, bg, puck }) => {
        const site = meta(puck.metadata).settings;
        const s = { ...site, serviceAreas: live(puck.isEditing, (areas ?? '').split(/[,\n]/).map((x) => x.trim()).filter(Boolean), site.serviceAreas) };
        return (
          <Shell tone={bg}>
            <div className="grid gap-8 md:grid-cols-[2fr_3fr] md:gap-12">
              <div>
                <SectionTitle eyebrow={eyebrow} title={title} sub={s.tagline} className="mb-6" />
                <UIButton asChild variant="outline" size="lg">
                  <a href={wa(s.whatsapp)} target="_blank" rel="noopener noreferrer">Ask on WhatsApp</a>
                </UIButton>
              </div>
              <ul className="flex flex-wrap content-start gap-2" aria-label="Cities we serve">
                {s.serviceAreas.map((a) => (
                  <li key={a}><UIBadge variant="outline" className="h-9 gap-1.5 bg-background px-3 text-sm"><MapPin className="text-brand-red" aria-hidden="true" />{a}</UIBadge></li>
                ))}
                <li><UIBadge className="h-9 px-3 text-sm">All of India</UIBadge></li>
              </ul>
            </div>
          </Shell>
        );
      },
    },

    /* ================= Catalogue: live from Products / Categories / Industries ================= */
    Ranges: {
      label: 'Product ranges',
      fields: { ...head, sub: area('Intro text'), bg },
      defaultProps: { eyebrow: 'Product ranges', title: 'Our product ranges', sub: '', bg: 'white' },
      render: ({ eyebrow, title, sub, bg, puck }) => {
        const m = meta(puck.metadata);
        const count = (id: number) => m.products.filter((p) => p.categoryId === id).length;
        return (
          <Shell tone={bg}>
            <SectionTitle eyebrow={eyebrow} title={title} sub={sub} />
            <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {m.categories.map((c) => (
                <li key={c.id}>
                  <Link href={`/categories/${c.slug}`} className="group block h-full rounded-xl focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none">
                    <UICard className="h-full gap-0 overflow-hidden py-0 transition-shadow group-hover:shadow-md">
                      <Thumb src={c.image} alt={c.name} label={c.name} className="aspect-[16/10] [&_img]:size-full [&_img]:object-cover" />
                      <div className="flex flex-1 flex-col gap-2 p-5">
                        <h3 className="font-display text-xl font-semibold text-primary">{c.name}</h3>
                        {c.summary && <p className="text-sm text-muted-foreground">{c.summary}</p>}
                        <span className="mt-auto inline-flex items-center gap-1 pt-2 text-sm font-semibold text-brand-red">
                          {count(c.id)} products <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                        </span>
                      </div>
                    </UICard>
                  </Link>
                </li>
              ))}
            </ul>
          </Shell>
        );
      },
    },
    Products: {
      label: 'Featured products',
      fields: { ...head, count: { type: 'number', label: 'How many to show', min: 1, max: 24 }, bg },
      defaultProps: { eyebrow: 'Popular products', title: 'Featured products', count: 8, bg: 'soft' },
      render: ({ eyebrow, title, count, bg, puck }) => {
        const m = meta(puck.metadata);
        const cat = new Map(m.categories.map((c) => [c.id, c.name]));
        return (
          <Shell tone={bg}>
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4 md:mb-10">
              <SectionTitle eyebrow={eyebrow} title={title} className="mb-0 md:mb-0" />
              <UIButton asChild variant="link" className="px-0 text-base"><Link href="/products">View all products <ArrowRight aria-hidden="true" /></Link></UIButton>
            </div>
            <ProductGrid>{m.products.slice(0, count || 8).map((p) => <ProductCard key={p.id} product={p} categoryName={cat.get(p.categoryId)} />)}</ProductGrid>
          </Shell>
        );
      },
    },
    Industries: {
      label: 'Industries we serve',
      fields: { ...head, bg },
      defaultProps: { eyebrow: 'Industries', title: 'Industries we serve', bg: 'soft' },
      render: ({ eyebrow, title, bg, puck }) => (
        <Shell tone={bg}>
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4 md:mb-10">
            <SectionTitle eyebrow={eyebrow} title={title} className="mb-0 md:mb-0" />
            <UIButton asChild variant="link" className="px-0 text-base"><Link href="/industries">All industries <ArrowRight aria-hidden="true" /></Link></UIButton>
          </div>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {meta(puck.metadata).industries.map((ind) => (
              <li key={ind.id}>
                <Link href={`/industries/${ind.slug}`} className="group flex h-full flex-col gap-2 rounded-lg border bg-card p-5 transition-colors hover:border-primary focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none">
                  <h3 className="flex items-center justify-between gap-2 font-display text-lg font-semibold text-primary">
                    {ind.name}<ArrowRight className="size-4 shrink-0 text-brand-red transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                  </h3>
                  {ind.summary && <p className="text-sm text-muted-foreground">{ind.summary}</p>}
                </Link>
              </li>
            ))}
          </ul>
        </Shell>
      ),
    },

    /* ================= Ready-made sections with page-specific text ================= */
    PageHeader: {
      label: 'Page header',
      fields: { ...head, sub: area('Text'), brochure: yesNo('Brochure button') },
      defaultProps: { eyebrow: '', title: 'Page title', sub: '', brochure: true },
      render: ({ eyebrow, title, sub, brochure }) => (
        <PageHero eyebrow={eyebrow} title={title} sub={sub}>
          {brochure && (
            <div className="mt-6">
              <LeadButton source="page:header" interest={title} className={buttonVariants({ variant: 'brand', size: 'xl' })}>Download the brochure</LeadButton>
            </div>
          )}
        </PageHero>
      ),
    },
    Text: {
      label: 'Text section',
      fields: { ...head, body: area('Text (blank line = new paragraph)'), align: radio('Align', { left: 'Left', center: 'Centre' }), bg },
      defaultProps: { eyebrow: '', title: 'Section heading', body: 'Write your text here.', align: 'left', bg: 'white' },
      render: ({ eyebrow, title, body, align, bg }) => (
        <Shell tone={bg} width="narrow" align={align}>
          <SectionTitle eyebrow={eyebrow} title={title} className="mb-5 md:mb-6" />
          <div className={cn('space-y-4 text-lg leading-relaxed', MUTED)}>{paras(body).map((p, i) => <p key={i}>{p}</p>)}</div>
        </Shell>
      ),
    },
    ImageText: {
      label: 'Text with image',
      fields: {
        ...head, body: area('Text'), image: image('Image'), side: radio('Image side', { right: 'Right', left: 'Left' }),
        cta: text('Brochure button text (blank = no button)'), bg,
      },
      defaultProps: { eyebrow: '', title: 'Heading', body: 'Describe this product or service.', image: '', side: 'right', cta: 'Get the brochure', bg: 'white' },
      render: ({ eyebrow, title, body, image: img, side, cta, bg }) => (
        <Shell tone={bg}>
          <div className="grid items-center gap-8 md:grid-cols-2 md:gap-12">
            <div className={cn('max-w-prose', side === 'left' && 'md:order-last')}>
              <SectionTitle eyebrow={eyebrow} title={title} className="mb-5 md:mb-6" />
              <div className={cn('space-y-4 text-lg leading-relaxed', MUTED)}>{paras(body).map((p, i) => <p key={i}>{p}</p>)}</div>
              {cta && <LeadButton source="page:text-image" interest={title} className={cn(buttonVariants({ variant: 'brand', size: 'lg' }), 'mt-7')}>{cta}</LeadButton>}
            </div>
            <Thumb src={img} alt={title} label={title} className="aspect-[4/3] overflow-hidden rounded-xl [&_img]:size-full [&_img]:object-cover" />
          </div>
        </Shell>
      ),
    },
    Cta: {
      label: 'Brochure call-to-action',
      fields: { title: text('Heading'), sub: area('Text') },
      defaultProps: { title: 'Get the full product brochure', sub: 'Grades, pack sizes and applications for every range, in one PDF.' },
      render: ({ title, sub, puck }) => <CtaBand source="page:cta" title={title} sub={sub} phone={meta(puck.metadata).settings.phone} />,
    },

    /* ================= Layout: a section with up to 4 columns ================= */
    Layout: {
      label: 'Section with columns',
      fields: {
        layout: select('Columns', LAYOUTS),
        gap: select('Space between columns', SPACE),
        valign: select('Line columns up', VALIGN),
        width: select('Content width', WIDTHS),
        top: select('Space above', SPACE),
        bottom: select('Space below', SPACE),
        tone: select('Background', TONES),
        bgColor: color('Custom background colour (overrides Background)'),
        textColor: color('Text colour (optional)'),
        image: image('Background photo (adds a navy overlay, replaces the background colour)'),
        align: radio('Text align', ALIGN),
        mobile: radio('On phones', MOBILE),
        reverse: yesNo('Reverse order on phones', 'Yes', 'No'),
        col1: { type: 'slot', label: 'Column 1' },
        col2: { type: 'slot', label: 'Column 2' },
        col3: { type: 'slot', label: 'Column 3' },
        col4: { type: 'slot', label: 'Column 4' },
      },
      resolveFields: (data, { fields }) => {
        const n = Number(String(data.props.layout ?? '1')[0]) || 1;
        const out: Record<string, unknown> = { ...fields };
        (['col2', 'col3', 'col4'] as const).forEach((k, i) => { if (i + 2 > n) delete out[k]; });
        return out as typeof fields;
      },
      defaultProps: {
        layout: '2', gap: 'lg', valign: 'middle', width: 'normal', top: 'lg', bottom: 'lg', tone: 'white', bgColor: '', textColor: '', image: '',
        align: 'left', mobile: 'stack', reverse: false,
        col1: [
          { type: 'Heading', props: { eyebrow: '', title: 'Your heading', sub: '', level: 'h2', size: 'auto', align: 'inherit', tone: 'auto' } },
          { type: 'Paragraph', props: { text: 'Drag pieces from "Pieces" into these columns.', size: 'lg', align: 'inherit', muted: true, measure: true } },
        ],
        col2: [{ type: 'Picture', props: { image: '', alt: '', aspect: '4:3', fit: 'cover', radius: 'xl', caption: '' } }],
        col3: [], col4: [],
      },
      render: ({ layout, gap, valign, width, top, bottom, tone, bgColor, textColor, image: img, align, mobile, reverse, col1: C1, col2: C2, col3: C3, col4: C4, puck }) => {
        const key = (layout in LAYOUTS ? layout : '1') as LayoutKey;
        const n = Number(key[0]);
        const two = mobile === 'two' && n > 1;
        return (
          <Shell tone={tone} image={img} top={top} bottom={bottom} width={width} align={align} bgColor={hex(bgColor)} textColor={hex(textColor)}>
            <div
              className={cn(
                two ? 'grid grid-cols-2' : reverse ? 'flex flex-col-reverse md:grid' : 'grid grid-cols-1',
                layoutGrid[key], pick(gapClass, gap, 'lg'), valignClass[valign] ?? valignClass.top,
              )}
            >
              {[C1, C2, C3, C4].slice(0, n).map((Col, i) => (
                <Col key={i} className={cn('flex min-w-0 flex-col gap-5', valign === 'stretch' && '[&>*:only-child]:flex-1')} minEmptyHeight={puck.isEditing ? 96 : 0} />
              ))}
            </div>
          </Shell>
        );
      },
    },
    FreeCanvas: {
      label: 'Free canvas (drag anywhere)',
      fields: {
        height: select('Height', CANVAS_HEIGHTS),
        width: select('Content width', WIDTHS),
        tone: select('Background', TONES),
        bgColor: color('Custom background colour (overrides Background)'),
        image: image('Background photo (adds a navy overlay)'),
        items: {
          type: 'array',
          label: 'Items (drag them on the page to move; drag the red edge to resize)',
          getItemSummary: (x: CanvasItem) => `${({ heading: 'Heading', text: 'Text', button: 'Button', image: 'Image' } as Record<string, string>)[x.kind] ?? 'Item'}: ${(x.text || '').slice(0, 24)}`,
          arrayFields: {
            kind: { type: 'select', label: 'Type', options: [{ label: 'Heading', value: 'heading' }, { label: 'Text', value: 'text' }, { label: 'Button', value: 'button' }, { label: 'Image', value: 'image' }] },
            text: area('Text (for an image: describe it)'),
            image: image('Image (for type Image)'),
            action: { type: 'select', label: 'Button opens', options: [{ label: 'Brochure form (collects lead)', value: 'brochure' }, { label: 'A page on this site', value: 'link' }] },
            href: text('Page address for the button, e.g. /products'),
            size: select('Size', { sm: 'Small', md: 'Medium', lg: 'Large', xl: 'Extra large' }),
            align: radio('Align', { left: 'Left', center: 'Centre', right: 'Right' }),
            color: color('Colour (text, or button fill)'),
            bold: yesNo('Bold text', 'Yes', 'No'),
            x: { type: 'number', label: 'From left (%)', min: 0, max: 95 },
            y: { type: 'number', label: 'From top (%)', min: 0, max: 97 },
            w: { type: 'number', label: 'Width (%)', min: 5, max: 100 },
          },
          defaultItemProps: { kind: 'text', text: 'New text', image: '', action: 'brochure', href: '/products', size: 'md', align: 'left', color: '', bold: false, x: 10, y: 40, w: 40 },
        },
      },
      defaultProps: {
        height: 'md', width: 'normal', tone: 'white', bgColor: '', image: '',
        items: [
          { kind: 'heading', text: 'Drag me anywhere', image: '', action: 'brochure', href: '/products', size: 'lg', align: 'left', color: '', bold: false, x: 0, y: 10, w: 55 },
          { kind: 'text', text: 'Click this block, then drag any item on the page. Drag the red edge to change its width.', image: '', action: 'brochure', href: '/products', size: 'md', align: 'left', color: '', bold: false, x: 0, y: 42, w: 45 },
          { kind: 'button', text: 'Download the brochure', image: '', action: 'brochure', href: '/products', size: 'md', align: 'left', color: '', bold: false, x: 0, y: 68, w: 35 },
          { kind: 'image', text: '', image: '', action: 'brochure', href: '/products', size: 'md', align: 'left', color: '', bold: false, x: 60, y: 8, w: 40 },
        ],
      },
      render: ({ id, height, width, tone, bgColor, image: img, items, puck }) => (
        <Shell tone={tone} image={img} width={width} bgColor={hex(bgColor)}>
          {puck.isEditing
            ? <FreeCanvasEditing id={id} items={items ?? []} height={height} />
            : <CanvasView items={items ?? []} height={height} />}
        </Shell>
      ),
    },
    Spacer: {
      label: 'Spacer',
      fields: { size: select('Height', SPACE) },
      defaultProps: { size: 'md' },
      render: ({ size }) => <div aria-hidden="true" className={pick(spacerClass, size, 'md')} />,
    },
    Divider: {
      label: 'Divider line',
      fields: { space: select('Space around', SPACE), tone: radio('Colour', { line: 'Grey', primary: 'Navy', red: 'Red', light: 'Light (for dark backgrounds)' }) },
      defaultProps: { space: 'sm', tone: 'line' },
      render: ({ space, tone }) => (
        <div className={pick({ none: 'py-0', sm: 'py-2', md: 'py-4', lg: 'py-8', xl: 'py-12' }, space, 'sm')}>
          <Separator className={pick({ line: 'bg-border', primary: 'bg-primary', red: 'bg-brand-red', light: 'bg-white/25' }, tone, 'line')} />
        </div>
      ),
    },

    /* ================= Pieces ================= */
    Heading: {
      label: 'Heading',
      fields: {
        eyebrow: text('Small label above (optional)'),
        title: text('Heading'),
        sub: area('Text under heading (optional)'),
        level: radio('Level (only one H1 per page)', { h1: 'H1 page title', h2: 'H2', h3: 'H3' }),
        size: select('Size', HEADING_SIZES),
        align: select('Align', PIECE_ALIGN),
        tone: select('Colour', HEADING_TONES),
        color: color('Custom colour (overrides Colour)'),
      },
      defaultProps: { eyebrow: '', title: 'Heading', sub: '', level: 'h2', size: 'auto', align: 'inherit', tone: 'auto', color: '' },
      render: ({ eyebrow, title, sub, level, size, align, tone, color: c }) => (
        <div className={pieceAlign(align)}>
          {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
          <Title level={level} size={size} tone={tone} style={{ color: hex(c) }}>{title}</Title>
          {sub && <p className={cn('mt-3 max-w-2xl text-lg [.text-center_&]:mx-auto [.text-right_&]:ml-auto', MUTED)}>{sub}</p>}
        </div>
      ),
    },
    Paragraph: {
      label: 'Text',
      fields: {
        text: area('Text (blank line = new paragraph)'),
        size: select('Size', TEXT_SIZES),
        align: select('Align', PIECE_ALIGN),
        muted: yesNo('Colour', 'Softer', 'Full strength'),
        measure: yesNo('Line length', 'Easy reading width', 'Full column'),
        color: color('Custom colour (optional)'),
      },
      defaultProps: { text: 'Write something here.', size: 'base', align: 'inherit', muted: false, measure: true, color: '' },
      render: ({ text: t, size, align, muted, measure, color: c }) => (
        <div style={{ color: hex(c) }} className={cn('space-y-4 leading-relaxed', textSize[size] ?? textSize.base, pieceAlign(align), muted && MUTED, measure && 'max-w-prose [.text-center_&]:mx-auto [.text-right_&]:ml-auto')}>
          {paras(t).map((p, i) => <p key={i}>{p}</p>)}
        </div>
      ),
    },
    Picture: {
      label: 'Image',
      fields: {
        image: image('Image'),
        alt: text('Describe the image (for Google and screen readers)'),
        aspect: select('Shape', ASPECT),
        fit: radio('Fit', { cover: 'Fill the shape (crop)', contain: 'Show whole image' }),
        radius: select('Corners', RADIUS),
        caption: text('Caption (optional)'),
      },
      defaultProps: { image: '', alt: '', aspect: '4:3', fit: 'cover', radius: 'xl', caption: '' },
      render: ({ image: src, alt, aspect, fit, radius, caption, puck }) => {
        if (!src && !puck.isEditing) return <></>; // placeholder only while editing
        const shape = cn('overflow-hidden', pick(radiusClass, radius, 'xl'), pick(aspectClass, aspect, 'auto'));
        return (
          <figure className="m-0">
            {src
              // eslint-disable-next-line @next/next/no-img-element
              ? <img src={src} alt={alt} loading="lazy" className={cn(shape, 'block w-full', aspect !== 'auto' && 'h-full', fit === 'contain' ? 'bg-muted object-contain' : 'object-cover')} />
              : <Thumb src="" alt={alt || 'Image placeholder'} label={alt || 'Image'} className={cn(shape, aspect === 'auto' && 'aspect-[4/3]')} />}
            {caption && <figcaption className={cn('mt-2 text-sm', MUTED)}>{caption}</figcaption>}
          </figure>
        );
      },
    },
    Button: {
      label: 'Buttons',
      fields: {
        buttons: {
          type: 'array', label: 'Buttons', max: 3, min: 1,
          getItemSummary: (b) => b.label || 'Button',
          arrayFields: {
            label: text('Button text'),
            action: select('When clicked', ACTIONS),
            href: text('Page address, e.g. /products (for "Go to a page")', '/products'),
            variant: select('Style', BTN_VARIANTS),
          },
          defaultItemProps: { label: 'Call us', action: 'call', href: '', variant: 'outline' },
        },
        size: radio('Size', BTN_SIZES),
        full: yesNo('Full width on phones', 'Yes', 'No'),
        align: select('Align', PIECE_ALIGN),
      },
      defaultProps: { buttons: [{ label: 'Download the brochure', action: 'brochure', href: '', variant: 'brand' }], size: 'lg', full: false, align: 'inherit' },
      render: ({ buttons, size, full, align, puck }) => {
        const s = meta(puck.metadata).settings;
        return (
          <div className={pieceAlign(align)}>
            <div className={cn(ROW, full && 'max-sm:flex-col')}>
              {(buttons ?? []).map((b, i) => <Action key={i} item={b} size={size} full={full} settings={s} />)}
            </div>
          </div>
        );
      },
    },
    Card: {
      label: 'Card',
      fields: {
        icon: { type: 'select', label: 'Icon', options: ICON_OPTIONS },
        image: image('Image (optional, shows at the top)'),
        title: text('Title'),
        text: area('Text'),
        href: text('Link to a page (optional), e.g. /products'),
        style: radio('Style', { white: 'White with border', soft: 'Soft grey', navy: 'Navy' }),
        bgColor: color('Custom card colour (optional)'),
        textColor: color('Custom text colour (optional)'),
      },
      defaultProps: { icon: 'flask', image: '', title: 'Card title', text: 'A short line about this point.', href: '', style: 'white', bgColor: '', textColor: '' },
      render: ({ icon, image: img, title, text: t, href, style, bgColor, textColor }) => {
        const I = ICONS[icon]?.Icon;
        const navy = style === 'navy';
        const body = (
          <UICard
            style={{ backgroundColor: hex(bgColor), color: hex(textColor), borderColor: hex(bgColor) }}
            className={cn(
              'h-full gap-0 overflow-hidden py-0 text-left [.text-center_&]:text-center',
              navy ? 'border-transparent bg-primary text-white' : style === 'soft' ? 'border-transparent bg-muted shadow-none' : 'bg-card',
              navy ? '' : LIGHT_SCOPE, href && 'transition-shadow group-hover:shadow-md',
            )}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {img && <img src={img} alt="" loading="lazy" className="aspect-[16/10] w-full object-cover" />}
            <div className="flex flex-1 flex-col gap-3 p-6">
              {I && (
                <span className={cn('flex size-11 items-center justify-center rounded-lg [.text-center_&]:mx-auto', navy ? 'bg-white/10 text-white' : 'bg-secondary text-primary')}>
                  <I className="size-6" aria-hidden="true" />
                </span>
              )}
              {title && <h3 style={{ color: hex(textColor) }} className={cn('font-display text-xl font-semibold', navy ? 'text-white' : 'text-primary')}>{title}</h3>}
              {t && <div style={{ color: hex(textColor) }} className={cn('space-y-3', navy ? 'text-white/80' : 'text-muted-foreground')}>{paras(t).map((p, i) => <p key={i}>{p}</p>)}</div>}
              {href && (
                <span className={cn('mt-auto inline-flex items-center gap-1 pt-1 text-sm font-semibold [.text-center_&]:justify-center', navy ? 'text-white' : 'text-brand-red')}>
                  Learn more <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </span>
              )}
            </div>
          </UICard>
        );
        return href
          ? <Link href={safeHref(href)} className="group block h-full rounded-xl focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none">{body}</Link>
          : body;
      },
    },
    Badge: {
      label: 'Badge',
      fields: { label: text('Text'), variant: radio('Style', { default: 'Navy', red: 'Red', soft: 'Soft navy', outline: 'Outline', light: 'Light (for dark backgrounds)' }) },
      defaultProps: { label: 'ISO certified', variant: 'soft' },
      render: ({ label, variant }) => (
        <div className={ROW}>
          <UIBadge
            variant={variant === 'soft' ? 'secondary' : variant === 'outline' ? 'outline' : 'default'}
            className={cn('px-3 py-1 text-sm', variant === 'red' && 'bg-brand-red text-white', variant === 'light' && 'bg-white/15 text-white', variant === 'outline' && 'border-current text-inherit')}
          >
            {label}
          </UIBadge>
        </div>
      ),
    },
    BulletList: {
      label: 'Bullet list',
      fields: {
        items: { type: 'array', label: 'Points', getItemSummary: (it) => it.text || 'Point', arrayFields: { text: text('Point') }, defaultItemProps: { text: 'Another point' } },
        marker: radio('Marker', { check: 'Tick', dot: 'Dot', number: 'Numbers (for steps)' }),
        columns: radio('Columns', { '1': 'One', '2': 'Two on wider screens' }),
      },
      defaultProps: { items: [{ text: 'Factory-direct pricing' }, { text: 'Consistent batches with test reports' }, { text: 'Packs from 500 ml to 1,000 L' }], marker: 'check', columns: '1' },
      render: ({ items, marker, columns }) => {
        const Tag = marker === 'number' ? 'ol' : 'ul';
        return (
          <Tag className={cn('grid gap-3 text-left', columns === '2' && 'sm:grid-cols-2 sm:gap-x-8', '[.text-center_&]:mx-auto [.text-center_&]:w-fit')}>
            {(items ?? []).map((it, i) => (
              <li key={i} className="flex gap-3">
                {marker === 'number'
                  ? <span aria-hidden="true" className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary font-display text-xs font-semibold text-white">{i + 1}</span>
                  : marker === 'dot'
                    ? <span aria-hidden="true" className="mt-2.5 size-1.5 shrink-0 rounded-full bg-brand-red" />
                    : <Check aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-brand-red" />}
                <span>{it.text}</span>
              </li>
            ))}
          </Tag>
        );
      },
    },
    Stat: {
      label: 'Number + label',
      fields: { value: text('Number, e.g. 25+'), label: text('Label, e.g. Years manufacturing'), tone: radio('Number colour', { auto: 'Fits the background', red: 'Red' }) },
      defaultProps: { value: '25+', label: 'Years manufacturing', tone: 'auto' },
      render: ({ value, label, tone }) => (
        <div>
          <p className={cn('font-display text-4xl font-semibold md:text-5xl', tone === 'red' ? 'text-brand-red' : 'text-[var(--pk-heading,var(--primary))]')}>{value}</p>
          <p className={cn('mt-1 text-sm font-medium', MUTED)}>{label}</p>
        </div>
      ),
    },
    Faq: {
      label: 'Questions (FAQ)',
      fields: {
        items: {
          type: 'array', label: 'Questions', getItemSummary: (it) => it.q || 'Question',
          arrayFields: { q: text('Question'), a: area('Answer') },
          defaultItemProps: { q: 'New question', a: 'Answer' },
        },
      },
      defaultProps: { items: [
        { q: 'What is your minimum order?', a: 'Tell us the product and quantity and we will confirm availability and lead time.' },
        { q: 'Do you deliver outside Gujarat?', a: 'Yes. We supply across India by road transport.' },
      ] },
      render: ({ items }) => (
        <Accordion type="single" collapsible className={cn('w-full rounded-xl border bg-card px-5 text-left text-card-foreground', LIGHT_SCOPE)}>
          {(items ?? []).map((it, i) => (
            <AccordionItem key={i} value={`q${i}`}>
              <AccordionTrigger className="font-display text-base font-medium text-primary md:text-lg">{it.q}</AccordionTrigger>
              <AccordionContent className="space-y-3 text-base text-muted-foreground">{paras(it.a).map((p, j) => <p key={j}>{p}</p>)}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      ),
    },
  },
};

/* ================= Templates ================= */
type Block = Data<Props>['content'][number];
const b = <T extends keyof Props>(type: T, props: Partial<Props[T]>, n = 'start'): Block =>
  ({ type, props: { ...config.components[type].defaultProps, ...props, id: `${type}-${n}` } }) as unknown as Block;

/** Homepage starting point: the standard homepage, built from the same shared blocks. */
export function homeTemplate(): Data<Props> {
  return {
    root: { props: { title: 'Home' } },
    content: [
      b('SiteHero', {}),
      b('Stats', {}),
      b('Ranges', { eyebrow: 'Product ranges', title: 'Three ranges, one manufacturer', sub: 'Made in our Gujarat plant and packed from small lab bottles to 1,000 L IBCs.', bg: 'white' }),
      b('Products', { eyebrow: 'Popular products', title: 'Featured products', count: 8, bg: 'soft' }),
      b('WhyUs', { eyebrow: 'Why buyers choose us', title: '', bg: 'white' }),
      b('Industries', { eyebrow: 'Industries', title: 'Industries we serve', bg: 'soft' }),
      b('ServiceAreas', { eyebrow: 'Supply area', title: 'Serving Gujarat and all of India', bg: 'white' }),
      b('Cta', {}),
    ],
  };
}

export function blankTemplate(title: string): Data<Props> {
  return { root: { props: { title } }, content: [b('PageHeader', { title }), b('Cta', {})] };
}

