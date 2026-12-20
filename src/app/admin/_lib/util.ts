import 'server-only';
import { z } from 'zod';
import { isOwnFileUrl } from '@/lib/storage';

export type FormState = { ok: boolean; message: string; errors?: string[] } | null;

/** Turns a zod error into friendly lines: "Name: is required". */
export function zodErrors(e: z.ZodError, labels: Record<string, string> = {}): FormState {
  const errors = e.issues.map((i) => {
    const key = String(i.path[0] ?? '');
    return `${labels[key] ?? key}: ${i.message}`;
  });
  return { ok: false, message: 'Please fix the highlighted problems.', errors };
}

export const str = (fd: FormData, k: string) => {
  const v = fd.get(k);
  return typeof v === 'string' ? v.trim() : '';
};

/** Image/file URLs must be empty or one of our own uploads (Cloudinary, or local disk in development). */
export const fileUrl = z.string().refine((v) => v === '' || isOwnFileUrl(v), 'is not a valid uploaded file');

export const sortField = z.coerce.number().int('must be a whole number').min(-9999).max(9999);

/** Today's date in India (YYYY-MM-DD), used for follow-up comparisons. */
export function todayIST() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}

export function fmtDateTime(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(d);
}

export function fmtDate(ymd: string | null) {
  if (!ymd) return '';
  const d = new Date(`${ymd}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return ymd;
  return new Intl.DateTimeFormat('en-IN', { timeZone: 'UTC', day: '2-digit', month: 'short', year: 'numeric' }).format(d);
}

export const waLink = (phone: string) => {
  let d = phone.replace(/\D/g, '');
  if (d.length === 10) d = `91${d}`;
  return d ? `https://wa.me/${d}` : '';
};

/** True for a unique-constraint violation (Postgres SQLSTATE 23505), whether thrown directly or wrapped by Drizzle. */
export const isUniqueError = (e: unknown): boolean => {
  const x = e as { code?: string; cause?: unknown } | null;
  return x?.code === '23505' || (x?.cause != null && isUniqueError(x.cause));
};
