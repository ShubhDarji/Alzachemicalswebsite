import type { Metadata } from 'next';
import Link from 'next/link';
import { Download, Search } from 'lucide-react';
import { requireUser } from '@/lib/auth';
import { LEAD_STATUSES } from '@/db/schema';
import { cn } from '@/lib/utils';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { EmptyState, Field, LEAD_LABEL, PageHeader, Select, STATUS_TONE, StatusBadge, TableCard, linkClass } from '@/components/admin/ui';
import { leadCounts, listLeads, listStaff, parseLeadFilters } from '../../_lib/leads';
import { fmtDate, fmtDateTime, todayIST, waLink } from '../../_lib/util';

export const metadata: Metadata = { title: 'Leads' };

const chip = (active: boolean) => cn(
  'inline-flex items-center gap-2 rounded-full border bg-background py-1.5 pr-1.5 pl-3.5 text-sm font-medium text-foreground no-underline transition-colors hover:border-primary/40 hover:text-foreground',
  active && 'border-primary ring-1 ring-primary',
);
const count = 'min-w-6 rounded-full px-1.5 text-center text-xs leading-5 font-bold';

export default async function LeadsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireUser();
  const sp = await searchParams;
  const f = parseLeadFilters(sp);
  const [leads, counts, staff] = await Promise.all([listLeads(f), leadCounts(), listStaff()]);
  const staffName = new Map(staff.map((s) => [s.id, s.name]));
  const today = todayIST();

  const qs = (over: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    const base: Record<string, string | undefined> = {
      status: f.status, assigned: f.assigned === undefined ? undefined : String(f.assigned), due: f.due ? '1' : undefined, q: f.q,
    };
    for (const [k, v] of Object.entries({ ...base, ...over })) if (v) p.set(k, v);
    const s = p.toString();
    return s ? `/admin/leads?${s}` : '/admin/leads';
  };
  const exportQs = qs({}).replace('/admin/leads', '/api/admin/leads/export');
  const filtered = Boolean(f.status || f.assigned !== undefined || f.due || f.q);

  return (
    <>
      <PageHeader title="Leads">
        <a className={buttonVariants({ variant: 'outline', className: 'no-underline' })} href={exportQs}><Download aria-hidden="true" />Export CSV</a>
      </PageHeader>

      <nav className="mb-4 flex flex-wrap gap-2" aria-label="Filter by status">
        <Link href={qs({ status: undefined })} className={chip(!f.status)} aria-current={!f.status ? 'page' : undefined}>
          All <span className={cn(count, 'bg-muted')}>{counts.total}</span>
        </Link>
        {LEAD_STATUSES.map((s) => (
          <Link key={s} href={qs({ status: s })} className={chip(f.status === s)} aria-current={f.status === s ? 'page' : undefined}>
            {LEAD_LABEL[s]} <span className={cn(count, STATUS_TONE[s])}>{counts.by[s]}</span>
          </Link>
        ))}
        <Link href={qs({ due: f.due ? undefined : '1' })} className={chip(Boolean(f.due))} aria-current={f.due ? 'page' : undefined}>
          Follow-ups due <span className={cn(count, 'bg-amber-100 text-amber-900')}>{counts.due}</span>
        </Link>
      </nav>

      <form
        className="mb-4 grid gap-3 rounded-xl border bg-card p-4 shadow-sm md:grid-cols-2 xl:grid-cols-[minmax(220px,2fr)_minmax(150px,1fr)_minmax(150px,1fr)_auto_auto] xl:items-end"
        method="get" action="/admin/leads"
      >
        <Field label="Search" htmlFor="q" className="md:col-span-2 xl:col-span-1">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input className="h-10 bg-background pl-9" id="q" name="q" type="search" defaultValue={f.q ?? ''} placeholder="Name, phone, email, company, city" />
          </div>
        </Field>
        <Field label="Status" htmlFor="status">
          <Select id="status" name="status" defaultValue={f.status ?? ''}>
            <option value="">All statuses</option>
            {LEAD_STATUSES.map((s) => <option key={s} value={s}>{LEAD_LABEL[s]}</option>)}
          </Select>
        </Field>
        <Field label="Assigned to" htmlFor="assigned">
          <Select id="assigned" name="assigned" defaultValue={f.assigned === undefined ? '' : String(f.assigned)}>
            <option value="">Anyone</option>
            <option value="none">Unassigned</option>
            {staff.map((s) => <option key={s.id} value={s.id}>{s.name}{s.active ? '' : ' (inactive)'}</option>)}
          </Select>
        </Field>
        <div className="flex h-10 items-center gap-2">
          <Checkbox id="due" name="due" value="1" defaultChecked={f.due} />
          <Label htmlFor="due" className="font-normal">Follow-ups due today or overdue</Label>
        </div>
        <div className="flex gap-2">
          <Button type="submit" className="h-10 flex-1 xl:flex-none">Apply</Button>
          {filtered && <Link href="/admin/leads" className={buttonVariants({ variant: 'ghost', className: 'h-10 flex-1 no-underline xl:flex-none' })}>Clear</Link>}
        </div>
      </form>

      {leads.length === 0 ? (
        <EmptyState title={filtered ? 'No leads match these filters' : 'No leads yet'}>
          {filtered ? 'Try clearing a filter or searching for something else.' : 'New enquiries from the website will appear here.'}
        </EmptyState>
      ) : (
        <TableCard footer={leads.length >= 500 ? 'Showing the latest 500 leads. Use filters or export to see more.' : undefined}>
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                {/* Work columns first so they fit without scrolling; reference columns after. */}
                <TableHead scope="col">Date</TableHead><TableHead scope="col">Name</TableHead><TableHead scope="col">Status</TableHead><TableHead scope="col">Follow-up</TableHead>
                <TableHead scope="col">Phone</TableHead><TableHead scope="col">WhatsApp</TableHead><TableHead scope="col">City</TableHead><TableHead scope="col">Assigned to</TableHead>
                <TableHead scope="col">Company</TableHead><TableHead scope="col">Interest</TableHead><TableHead scope="col">Email</TableHead><TableHead scope="col">Source</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {leads.map((l) => {
                const overdue = l.followUpAt && l.followUpAt <= today && l.status !== 'won' && l.status !== 'lost';
                const wa = waLink(l.phone);
                return (
                  <TableRow key={l.id}>
                    <TableCell className="text-muted-foreground">{fmtDateTime(l.createdAt)}</TableCell>
                    <TableCell><Link href={`/admin/leads/${l.id}`} className={linkClass}>{l.name}</Link></TableCell>
                    <TableCell><StatusBadge tone={l.status}>{LEAD_LABEL[l.status]}</StatusBadge></TableCell>
                    <TableCell>
                      {l.followUpAt ? <span className={overdue ? 'font-semibold text-destructive' : ''}>{fmtDate(l.followUpAt)}{overdue ? (l.followUpAt === today ? ' (today)' : ' (overdue)') : ''}</span> : ''}
                    </TableCell>
                    <TableCell><a className="text-primary underline-offset-4 hover:underline" href={`tel:${l.phone.replace(/[^\d+]/g, '')}`}>{l.phone}</a></TableCell>
                    <TableCell>{wa ? <a className="text-primary underline-offset-4 hover:underline" href={wa} target="_blank" rel="noopener noreferrer">Chat</a> : ''}</TableCell>
                    <TableCell>{l.city}</TableCell>
                    <TableCell>{l.assignedTo ? staffName.get(l.assignedTo) ?? 'Unknown' : <span className="text-muted-foreground">Unassigned</span>}</TableCell>
                    <TableCell className="max-w-56 truncate" title={l.company}>{l.company}</TableCell>
                    <TableCell className="max-w-56 truncate" title={l.interest}>{l.interest}</TableCell>
                    <TableCell><a className="text-primary underline-offset-4 hover:underline" href={`mailto:${l.email}`}>{l.email}</a></TableCell>
                    <TableCell className="text-xs text-muted-foreground">{l.source}</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableCard>
      )}
    </>
  );
}
