import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { MessageCircle, Phone } from 'lucide-react';
import { eq } from 'drizzle-orm';
import { db, ready, schema } from '@/db';
import { LEAD_STATUSES } from '@/db/schema';
import { requireUser } from '@/lib/auth';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { ActionForm } from '@/components/admin/ActionForm';
import { Field, LEAD_LABEL, PageHeader, Select, StatusBadge } from '@/components/admin/ui';
import { listStaff } from '../../../_lib/leads';
import { fmtDate, fmtDateTime, waLink } from '../../../_lib/util';
import { updateLead } from '../actions';

export const metadata: Metadata = { title: 'Lead' };

const a = 'text-primary underline-offset-4 hover:underline';

export default async function LeadPage({ params }: { params: Promise<{ id: string }> }) {
  await requireUser();
  const { id: raw } = await params;
  if (!/^\d+$/.test(raw)) notFound();
  const id = Number(raw);
  await ready();
  const [lead, staff] = await Promise.all([db.query.leads.findFirst({ where: eq(schema.leads.id, id) }), listStaff()]);
  if (!lead) notFound();
  const wa = waLink(lead.phone);
  const tel = `tel:${lead.phone.replace(/[^\d+]/g, '')}`;
  const assignedName = staff.find((s) => s.id === lead.assignedTo)?.name;

  const fields: [string, React.ReactNode][] = [
    ['Received', fmtDateTime(lead.createdAt)],
    ['Phone', <a key="p" className={a} href={tel}>{lead.phone}</a>],
    ['WhatsApp', wa ? <a key="w" className={a} href={wa} target="_blank" rel="noopener noreferrer">Open chat</a> : ''],
    ['Email', <a key="e" className={a} href={`mailto:${lead.email}`}>{lead.email}</a>],
    ['Company', lead.company],
    ['City', lead.city],
    ['Interest', lead.interest || '-'],
    ['Source', lead.source || '-'],
    ['Status', <StatusBadge key="s" tone={lead.status}>{LEAD_LABEL[lead.status]}</StatusBadge>],
    ['Assigned to', assignedName ?? 'Unassigned'],
    ['Follow-up', lead.followUpAt ? fmtDate(lead.followUpAt) : '-'],
    ['Last updated', fmtDateTime(lead.updatedAt)],
  ];

  return (
    <>
      <PageHeader title={lead.name} back={{ href: '/admin/leads', label: 'Back to leads' }}>
        <a className={buttonVariants({ className: 'no-underline' })} href={tel}><Phone aria-hidden="true" />Call</a>
        {wa && <a className={buttonVariants({ variant: 'outline', className: 'no-underline' })} href={wa} target="_blank" rel="noopener noreferrer"><MessageCircle aria-hidden="true" />WhatsApp</a>}
      </PageHeader>

      <div className="grid items-start gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="text-base">Details</CardTitle></CardHeader>
          <CardContent>
            <dl className="m-0 divide-y">
              {fields.map(([k, v]) => (
                <div key={k} className="grid grid-cols-[110px_1fr] gap-3 py-2.5 text-sm sm:grid-cols-[130px_1fr]">
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd className="m-0 break-words">{v}</dd>
                </div>
              ))}
            </dl>
            {lead.message && (
              <>
                <Separator className="my-4" />
                <h3 className="m-0 mb-2 text-sm font-semibold">Message</h3>
                <p className="m-0 text-sm break-words whitespace-pre-wrap">{lead.message}</p>
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Update</CardTitle></CardHeader>
          <CardContent>
            <ActionForm action={updateLead.bind(null, id)} clearOnSuccess={['note']}>
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Status" htmlFor="status">
                  <Select id="status" name="status" defaultValue={lead.status}>
                    {LEAD_STATUSES.map((s) => <option key={s} value={s}>{LEAD_LABEL[s]}</option>)}
                  </Select>
                </Field>
                <Field label="Assigned to" htmlFor="assignedTo">
                  <Select id="assignedTo" name="assignedTo" defaultValue={lead.assignedTo ? String(lead.assignedTo) : ''}>
                    <option value="">Unassigned</option>
                    {staff.filter((s) => s.active || s.id === lead.assignedTo).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </Select>
                </Field>
              </div>
              <Field label="Follow-up date" htmlFor="followUpAt">
                <Input className="h-10 w-full bg-background sm:w-56" id="followUpAt" name="followUpAt" type="date" defaultValue={lead.followUpAt ?? ''} />
              </Field>
              <Field label="Add a note" htmlFor="note" hint="Notes are added with the date and your name. Earlier notes are kept.">
                <Textarea className="bg-background" id="note" name="note" rows={3} maxLength={4000} placeholder="What happened on the call? Next step?" />
              </Field>
            </ActionForm>

            <Separator className="my-6" />
            <h3 className="m-0 mb-2 text-sm font-semibold">Notes</h3>
            {lead.notes
              ? <p className="m-0 max-h-[420px] overflow-auto rounded-lg border bg-muted p-3.5 text-sm break-words whitespace-pre-wrap">{lead.notes}</p>
              : <p className="m-0 text-sm text-muted-foreground">No notes yet.</p>}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
