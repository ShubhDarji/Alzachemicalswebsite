'use server';
import { eq } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { db, ready, schema } from '@/db';
import { LEAD_STATUSES } from '@/db/schema';
import { requireUser } from '@/lib/auth';
import { fmtDateTime, zodErrors, type FormState } from '../../_lib/util';

const updateSchema = z.object({
  status: z.enum(LEAD_STATUSES, 'pick a valid status'),
  assignedTo: z.union([z.literal(''), z.string().regex(/^\d+$/)]),
  followUpAt: z.union([z.literal(''), z.iso.date('use a valid date')]),
  note: z.string().max(4000, 'is too long (4,000 characters max)'),
});

export async function updateLead(id: number, _prev: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  await ready();
  const parsed = updateSchema.safeParse({
    status: fd.get('status'), assignedTo: fd.get('assignedTo') ?? '', followUpAt: fd.get('followUpAt') ?? '', note: String(fd.get('note') ?? '').trim(),
  });
  if (!parsed.success) return zodErrors(parsed.error, { status: 'Status', assignedTo: 'Assigned to', followUpAt: 'Follow-up date', note: 'Note' });
  const d = parsed.data;

  const lead = await db.query.leads.findFirst({ where: eq(schema.leads.id, id) });
  if (!lead) return { ok: false, message: 'This lead no longer exists.' };

  let assignedTo: number | null = null;
  if (d.assignedTo) {
    const u = await db.query.users.findFirst({ where: eq(schema.users.id, Number(d.assignedTo)) });
    if (!u) return { ok: false, message: 'That user does not exist.' };
    assignedTo = u.id;
  }

  const now = new Date().toISOString();
  let notes = lead.notes;
  if (d.note) {
    const line = `[${fmtDateTime(now)} - ${user.name}] ${d.note.replace(/\r\n/g, '\n')}`;
    notes = notes ? `${notes}\n\n${line}` : line;
  }

  await db.update(schema.leads).set({
    status: d.status, assignedTo, followUpAt: d.followUpAt || null, notes, updatedAt: now,
  }).where(eq(schema.leads.id, id));

  revalidatePath('/admin/leads');
  revalidatePath(`/admin/leads/${id}`);
  return { ok: true, message: d.note ? 'Saved. Note added.' : 'Saved.' };
}
