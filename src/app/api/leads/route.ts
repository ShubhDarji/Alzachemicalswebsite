import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db, ready, schema } from '@/db';
import { rateLimited } from '@/lib/auth';
import { ipFrom } from '@/lib/client-ip';
import { verifyTurnstile } from '@/lib/turnstile';
import { getSettings } from '@/lib/data';
import { sendLeadAlert, sendLeadConfirmation } from '@/lib/lead-alert';

const LIMITS = { name: 100, phone: 30, email: 200, company: 150, city: 100, interest: 200, message: 2000, source: 300, website: 200 };

const phone = z
  .string()
  .min(1, 'Please enter your phone number.')
  .refine((v) => /^[\d\s+\-()]+$/.test(v), 'Use digits, spaces, +, - or () only.')
  .refine((v) => {
    const n = v.replace(/\D/g, '').length;
    return n >= 10 && n <= 15;
  }, 'Please enter a valid phone number (10 to 15 digits).');

const LeadSchema = z.object({
  name: z.string().min(2, 'Please enter your name.'),
  phone,
  email: z.string().min(1, 'Please enter your email.').pipe(z.email('Please enter a valid email address.')),
  company: z.string().min(1, 'Please enter your company name.'),
  city: z.string().min(1, 'Please enter your city.'),
  interest: z.string(),
  message: z.string(),
  source: z.string(),
});

function clean(body: Record<string, unknown>, key: keyof typeof LIMITS) {
  const v = body[key];
  return typeof v === 'string' ? v.trim().slice(0, LIMITS[key]) : '';
}


export async function POST(req: Request) {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return NextResponse.json({ ok: false, errors: { form: 'Invalid request.' } }, { status: 400 });
  }
  const body = raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};

  // Honeypot: pretend success, store nothing.
  if (clean(body, 'website')) return NextResponse.json({ ok: true, brochureUrl: '' });

  if (await rateLimited(`lead:${ipFrom(req.headers)}`, 5, 10 * 60 * 1000)) {
    return NextResponse.json(
      { ok: false, errors: { form: 'Too many requests. Please try again in a few minutes or call us.' } },
      { status: 429 },
    );
  }

  const parsed = LeadSchema.safeParse({
    name: clean(body, 'name'),
    phone: clean(body, 'phone'),
    email: clean(body, 'email'),
    company: clean(body, 'company'),
    city: clean(body, 'city'),
    interest: clean(body, 'interest'),
    message: clean(body, 'message'),
    source: clean(body, 'source'),
  });
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const k = String(issue.path[0] ?? 'form');
      if (!errors[k]) errors[k] = issue.message;
    }
    return NextResponse.json({ ok: false, errors }, { status: 400 });
  }

  // Bot check last, so a typo in a field does not use up the visitor's one-time token.
  const token = typeof body.turnstile === 'string' ? body.turnstile : '';
  if (!(await verifyTurnstile(token, ipFrom(req.headers)))) {
    return NextResponse.json({ ok: false, errors: { form: 'We could not confirm you are not a robot. Please try again, or call or WhatsApp us.' } }, { status: 400 });
  }

  const d = parsed.data;
  const now = new Date().toISOString();
  const lead = { ...d, email: d.email.toLowerCase(), createdAt: now };

  await ready();
  await db.insert(schema.leads).values({ ...lead, status: 'new', updatedAt: now });

  const settings = await getSettings();
  // Two separate emails: the alert to the admins, and a thank-you to the customer. One failing does not stop the other.
  const [alert, thanks] = await Promise.allSettled([sendLeadAlert(lead, settings), sendLeadConfirmation(lead, settings)]);
  if (alert.status === 'rejected') console.error('[lead] admin alert email failed:', alert.reason instanceof Error ? alert.reason.message : alert.reason);
  if (thanks.status === 'rejected') console.error('[lead] customer email failed:', thanks.reason instanceof Error ? thanks.reason.message : thanks.reason);

  return NextResponse.json({ ok: true, brochureUrl: settings.brochureUrl || '' });
}
