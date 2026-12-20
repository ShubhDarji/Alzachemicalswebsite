import 'server-only';
import { asc, eq } from 'drizzle-orm';
import { db, ready, schema } from '@/db';
import { defaultSettings, type SiteSettings } from './site-settings';

export async function getSettings(): Promise<SiteSettings> {
  await ready();
  const row = await db.query.settings.findFirst({ where: eq(schema.settings.key, 'site') });
  const saved = row ? (JSON.parse(row.value) as Partial<SiteSettings>) : {};
  type OldSlide = { image?: string; heading?: string; text?: string; caption?: string };
  const heroSlides = ((saved.heroSlides ?? []) as OldSlide[]).map((x) => ({
    image: x.image ?? '', heading: x.heading ?? x.caption ?? '', text: x.text ?? '', // "caption" = earlier format
  }));
  return { ...defaultSettings, ...saved, heroSlides, hero: { ...defaultSettings.hero, ...saved.hero }, about: { ...defaultSettings.about, ...saved.about } };
}

export async function saveSettings(s: SiteSettings) {
  await ready();
  await db.insert(schema.settings).values({ key: 'site', value: JSON.stringify(s) })
    .onConflictDoUpdate({ target: schema.settings.key, set: { value: JSON.stringify(s) } });
}

export async function getCategories() {
  await ready();
  return db.select().from(schema.categories).orderBy(asc(schema.categories.sort), asc(schema.categories.id));
}

export async function getProducts(opts: { includeHidden?: boolean } = {}) {
  await ready();
  const all = await db.select().from(schema.products).orderBy(asc(schema.products.sort), asc(schema.products.id));
  return opts.includeHidden ? all : all.filter((p) => p.published);
}

export async function getProductBySlug(slug: string) {
  await ready();
  const p = await db.query.products.findFirst({ where: eq(schema.products.slug, slug) });
  return p && p.published ? p : null;
}

export async function getCategoryBySlug(slug: string) {
  await ready();
  return (await db.query.categories.findFirst({ where: eq(schema.categories.slug, slug) })) ?? null;
}

export async function getIndustries() {
  await ready();
  return db.select().from(schema.industries).orderBy(asc(schema.industries.sort), asc(schema.industries.id));
}

export async function getIndustryBySlug(slug: string) {
  await ready();
  return (await db.query.industries.findFirst({ where: eq(schema.industries.slug, slug) })) ?? null;
}

export const slugify = (s: string) =>
  s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'item';
