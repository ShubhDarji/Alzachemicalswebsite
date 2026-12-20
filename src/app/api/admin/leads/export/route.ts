import { getUser } from '@/lib/auth';
import { listLeads, listStaff, parseLeadFilters } from '@/app/admin/_lib/leads';
import { todayIST } from '@/app/admin/_lib/util';

export const dynamic = 'force-dynamic';

/** Quotes every cell and neutralises spreadsheet formula injection. */
function cell(v: unknown) {
  let s = v == null ? '' : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

export async function GET(req: Request) {
  const user = await getUser();
  if (!user) return new Response('Unauthorized', { status: 401 });

  const sp = Object.fromEntries(new URL(req.url).searchParams.entries());
  const [leads, staff] = await Promise.all([listLeads(parseLeadFilters(sp), 100000), listStaff()]);
  const names = new Map(staff.map((s) => [s.id, s.name]));

  const head = ['ID', 'Created', 'Name', 'Phone', 'Email', 'Company', 'City', 'Interest', 'Message', 'Source', 'Status', 'Assigned to', 'Follow-up', 'Notes', 'Updated'];
  const rows = leads.map((l) => [
    l.id, l.createdAt, l.name, l.phone, l.email, l.company, l.city, l.interest, l.message, l.source, l.status,
    l.assignedTo ? names.get(l.assignedTo) ?? '' : '', l.followUpAt ?? '', l.notes, l.updatedAt,
  ]);
  const csv = '﻿' + [head, ...rows].map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n';

  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="leads-${todayIST()}.csv"`,
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex',
    },
  });
}
