import 'server-only';
import { asc, eq } from 'drizzle-orm';
import { db, ready, schema } from '@/db';
import type { Data } from '@puckeditor/core';
import { getCategories, getIndustries, getProducts, getSettings } from './data';
import type { PageMeta } from '@/puck/config';

export type PageRow = typeof schema.pages.$inferSelect;

/** Slugs that already belong to fixed routes, so a builder page can't shadow them. */
export const RESERVED = new Set(['admin', 'api', 'products', 'categories', 'industries', 'about', 'contact', 'privacy', 'robots.txt', 'sitemap.xml']);
export const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export async function listPages() {
  await ready();
  return db.select().from(schema.pages).orderBy(asc(schema.pages.slug));
}

export async function getPage(slug: string) {
  await ready();
  return (await db.query.pages.findFirst({ where: eq(schema.pages.slug, slug) })) ?? null;
}

export function parseData(json: string): Data | null {
  if (!json) return null;
  try { return JSON.parse(json) as Data; } catch { return null; }
}

/** Everything the data-backed blocks (products, ranges, industries, contact) need. */
export async function getPageMeta(): Promise<PageMeta> {
  const [settings, categories, products, industries] = await Promise.all([getSettings(), getCategories(), getProducts(), getIndustries()]);
  return { settings, categories, products, industries };
}
