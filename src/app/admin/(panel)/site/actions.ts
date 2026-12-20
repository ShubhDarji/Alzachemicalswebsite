'use server';
import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/auth';
import { getSettings, saveSettings } from '@/lib/data';
import type { SiteSettings } from '@/lib/site-settings';
import { str, zodErrors, type FormState } from '../../_lib/util';

import { settingsSchema } from '@/lib/settings-schema';

const labels: Record<string, string> = {
  brandName: 'Brand name', tagline: 'Tagline', phone: 'Phone', whatsapp: 'WhatsApp number', email: 'Email', address: 'Address',
  mapUrl: 'Map link', hero: 'Hero', heroSlides: 'Hero slide', image: 'image', heading: 'heading', text: 'text', about: 'About', stats: 'Stats', whyUs: 'Why us', serviceAreas: 'Service areas',
  brochureUrl: 'Brochure', leadAlertEmails: 'Lead alert emails', footerNote: 'Footer note',
};

const lines = (s: string) => s.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
const pairs = (s: string) => lines(s).map((l) => { const i = l.indexOf('|'); return i < 0 ? [l, ''] : [l.slice(0, i).trim(), l.slice(i + 1).trim()]; });

export async function saveSiteSettings(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const current = await getSettings();
  const input: SiteSettings = {
    brandName: str(fd, 'brandName'),
    tagline: str(fd, 'tagline'),
    phone: str(fd, 'phone'),
    whatsapp: str(fd, 'whatsapp').replace(/\D/g, ''),
    email: str(fd, 'email'),
    address: str(fd, 'address'),
    mapUrl: str(fd, 'mapUrl'),
    hero: { eyebrow: str(fd, 'hero.eyebrow'), heading: str(fd, 'hero.heading'), sub: str(fd, 'hero.sub'), cta: str(fd, 'hero.cta'), image: str(fd, 'hero.image') },
    // Slides arrive as heroSlides.<n>.image / .heading / .text in screen order; empty rows are dropped.
    heroSlides: Array.from({ length: 10 }, (_, i) => ({
      image: str(fd, `heroSlides.${i}.image`), heading: str(fd, `heroSlides.${i}.heading`), text: str(fd, `heroSlides.${i}.text`),
    })).filter((x) => x.image || x.heading || x.text),
    about: { heading: str(fd, 'about.heading'), body: str(fd, 'about.body'), image: str(fd, 'about.image') },
    stats: pairs(str(fd, 'stats')).map(([value, label]) => ({ value, label })),
    whyUs: pairs(str(fd, 'whyUs')).map(([title, text]) => ({ title, text })),
    serviceAreas: lines(str(fd, 'serviceAreas').replace(/,/g, '\n')),
    brochureUrl: str(fd, 'brochureUrl'),
    leadAlertEmails: str(fd, 'leadAlertEmails').split(',').map((e) => e.trim()).filter(Boolean).join(', '),
    footerNote: str(fd, 'footerNote'),
  };
  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success) {
    const r = zodErrors(parsed.error, labels);
    // Nested paths read better as "Hero heading" etc.
    if (r) r.errors = parsed.error.issues.map((i) => `${i.path.map((p) => (typeof p === 'number' ? `line ${p + 1}` : labels[String(p)] ?? String(p))).join(' ')}: ${i.message}`);
    return r;
  }
  await saveSettings({ ...current, ...parsed.data });
  revalidatePath('/', 'layout');
  return { ok: true, message: 'Saved. The website now shows these changes.' };
}
