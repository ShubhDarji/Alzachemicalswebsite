import { eq } from 'drizzle-orm';
import { getUser } from '@/lib/auth';
import { db, ready, schema } from '@/db';
import { isOwnFileUrl } from '@/lib/storage';
import { config } from '@/puck/config';
import type { Data } from '@puckeditor/core';
import { revalidatePath } from 'next/cache';
import { getSettings, saveSettings } from '@/lib/data';
import { settingsSchema } from '@/lib/settings-schema';
import { settingsFromPage } from '@/puck/shared';

export const dynamic = 'force-dynamic';
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

/** Reject unknown blocks (top level and inside layouts), foreign images and off-site links. */
function check(data: unknown): string | null {
  if (!data || typeof data !== 'object' || !Array.isArray((data as { content?: unknown }).content)) return 'Page data is not valid.';
  let err: string | null = null;
  const walk = (v: unknown, key = '', top = false): void => {
    if (err) return;
    if (Array.isArray(v)) { v.forEach((x) => walk(x)); return; }
    if (v && typeof v === 'object') {
      const o = v as Record<string, unknown>;
      if ('props' in o && 'type' in o && !(typeof o.type === 'string' && o.type in config.components)) { err = 'The page has a block this site does not know.'; return; }
      for (const [k, x] of Object.entries(o)) walk(x, k);
      return;
    }
    if (typeof v !== 'string' || !v) return;
    if (key === 'image' && !isOwnFileUrl(v)) err = 'An image is not from an upload on this site. Upload it again.';
    if (key === 'href' && !/^\/[a-z0-9/-]*$/.test(v)) err = 'Button page address must start with / and use only lowercase letters, numbers and dashes, e.g. /products.';
    void top;
  };
  walk(data);
  return err;
}

export async function PUT(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const user = await getUser();
  if (!user) return json({ error: 'Please sign in again.' }, 401);
  if (user.role !== 'admin') return json({ error: 'Only admins can edit pages.' }, 403);
  const { slug } = await params;
  const raw = await req.text();
  if (raw.length > 512 * 1024) return json({ error: 'Page is too large.' }, 413);
  let body: { data?: unknown; publish?: boolean };
  try { body = JSON.parse(raw); } catch { return json({ error: 'Could not read the page.' }, 400); }
  const err = check(body.data);
  if (err) return json({ error: err }, 400);
  await ready();
  if (!(await db.query.pages.findFirst({ where: eq(schema.pages.slug, slug) }))) return json({ error: 'Page not found.' }, 404);
  // Publishing also publishes the shared company info edited in this page to Site content.
  if (body.publish) {
    const parsed = settingsSchema.safeParse(settingsFromPage(body.data as Data, await getSettings()));
    if (!parsed.success) {
      const i = parsed.error.issues[0];
      return json({ error: `Company info: ${i.path.join(' ').replace(/\b(\d+)\b/, (n) => `item ${Number(n) + 1}`)} ${i.message}` }, 400);
    }
    await saveSettings(parsed.data);
    revalidatePath('/', 'layout');
  }
  const value = JSON.stringify(body.data);
  const now = new Date().toISOString();
  const set = body.publish ? { draft: value, published: value, updatedAt: now } : { draft: value, updatedAt: now };
  const res = await db.update(schema.pages).set(set).where(eq(schema.pages.slug, slug)).returning({ slug: schema.pages.slug });
  if (!res.length) return json({ error: 'Page not found.' }, 404);
  return json({ ok: true, publishedAt: body.publish ? now : null });
}
