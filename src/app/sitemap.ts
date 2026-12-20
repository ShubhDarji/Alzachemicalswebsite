import type { MetadataRoute } from 'next';
import { getCategories, getIndustries, getProducts } from '@/lib/data';
import { listPages } from '@/lib/pages';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = (process.env.SITE_URL || 'http://localhost:3000').replace(/\/+$/, '');
  const [categories, products, industries, pages] = await Promise.all([getCategories(), getProducts(), getIndustries(), listPages()]);
  const now = new Date();
  const url = (path: string, priority: number) => ({ url: `${base}${path}`, lastModified: now, priority });
  return [
    url('/', 1),
    url('/products', 0.9),
    url('/industries', 0.7),
    url('/about', 0.5),
    url('/privacy', 0.2),
    url('/contact', 0.6),
    ...categories.map((c) => url(`/categories/${c.slug}`, 0.8)),
    ...products.map((p) => url(`/products/${p.slug}`, 0.8)),
    ...industries.map((i) => url(`/industries/${i.slug}`, 0.6)),
    ...pages.filter((p) => p.slug !== 'home' && p.published).map((p) => url(`/${p.slug}`, 0.7)),
  ];
}
