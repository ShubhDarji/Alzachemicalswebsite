import 'server-only';
import { z } from 'zod';
import { isOwnFileUrl } from '@/lib/storage';
import { fileUrl } from '@/app/admin/_lib/util';

const t = (max: number, min = 0) => z.string().min(min, min ? 'is required' : undefined).max(max, `is too long (${max} max)`);
const url = z.union([z.literal(''), z.url({ protocol: /^https$/, error: 'must be a full https:// link' })]);
const pdfUrl = z.string().refine((v) => v === '' || (isOwnFileUrl(v) && v.endsWith('.pdf')), 'must be an uploaded PDF');

export const settingsSchema = z.object({
  brandName: t(80, 1),
  tagline: t(200),
  phone: z.string().max(30).regex(/^\+?[\d\s()-]{6,30}$/, 'use digits, spaces and an optional leading +'),
  whatsapp: z.string().regex(/^\d{8,15}$/, 'digits only with country code, e.g. 919876543210'),
  email: z.email('is not a valid email'),
  address: t(400),
  mapUrl: url,
  hero: z.object({ eyebrow: t(120), heading: t(200, 1), sub: t(500), cta: t(60, 1), image: fileUrl }),
  heroSlides: z.array(z.object({ image: fileUrl.refine((v) => v !== '', 'needs an image'), heading: t(200), text: t(500) })).max(10, 'can have up to 10 slides'),
  about: z.object({ heading: t(120), body: t(5000), image: fileUrl }),
  stats: z.array(z.object({ value: t(40, 1), label: t(80, 1) })).max(8, 'can have up to 8 items'),
  whyUs: z.array(z.object({ title: t(100, 1), text: t(300) })).max(12, 'can have up to 12 items'),
  serviceAreas: z.array(t(60, 1)).max(60, 'can have up to 60 items'),
  brochureUrl: pdfUrl,
  leadAlertEmails: z.string().max(1000).refine(
    (s) => s === '' || s.split(',').every((e) => z.email().safeParse(e.trim()).success),
    'must be emails separated by commas',
  ),
  footerNote: t(300),
});

