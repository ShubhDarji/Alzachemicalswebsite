import 'server-only';
import { and, asc, desc, eq, isNull, lte, or, sql, type AnyColumn, type SQL } from 'drizzle-orm';
import { db, ready, schema } from '@/db';
import { LEAD_STATUSES, type LeadStatus } from '@/db/schema';
import { todayIST } from './util';

export type LeadFilters = { status?: LeadStatus; assigned?: number | 'none'; due?: boolean; q?: string };

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? '';

export function parseLeadFilters(sp: SP): LeadFilters {
  const f: LeadFilters = {};
  const status = one(sp.status);
  if ((LEAD_STATUSES as readonly string[]).includes(status)) f.status = status as LeadStatus;
  const a = one(sp.assigned);
  if (a === 'none') f.assigned = 'none';
  else if (/^\d+$/.test(a)) f.assigned = Number(a);
  if (one(sp.due) === '1') f.due = true;
  const q = one(sp.q).trim().slice(0, 100);
  if (q) f.q = q;
  return f;
}

function where(f: LeadFilters): SQL | undefined {
  const L = schema.leads;
  const c: (SQL | undefined)[] = [];
  if (f.status) c.push(eq(L.status, f.status));
  if (f.assigned === 'none') c.push(isNull(L.assignedTo));
  else if (typeof f.assigned === 'number') c.push(eq(L.assignedTo, f.assigned));
  if (f.due) c.push(and(lte(L.followUpAt, todayIST()), sql`${L.status} NOT IN ('won','lost')`));
  if (f.q) {
    const p = `%${f.q.replace(/[\\%_]/g, (m) => `\\${m}`)}%`;
    const lk = (col: AnyColumn) => sql`${col} ILIKE ${p} ESCAPE '\\'`;
    c.push(or(lk(L.name), lk(L.phone), lk(L.email), lk(L.company), lk(L.city), lk(L.interest)));
  }
  return c.length ? and(...c) : undefined;
}

export async function listLeads(f: LeadFilters, limit = 500) {
  await ready();
  return db.select().from(schema.leads).where(where(f)).orderBy(desc(schema.leads.createdAt), desc(schema.leads.id)).limit(limit);
}

export async function leadCounts() {
  await ready();
  const L = schema.leads;
  const rows = await db.select({ status: L.status, n: sql<number>`count(*)` }).from(L).groupBy(L.status);
  const by = Object.fromEntries(LEAD_STATUSES.map((s) => [s, 0])) as Record<LeadStatus, number>;
  let total = 0;
  for (const r of rows) { by[r.status] = Number(r.n); total += Number(r.n); }
  const [due] = await db.select({ n: sql<number>`count(*)` }).from(L)
    .where(and(lte(L.followUpAt, todayIST()), sql`${L.status} NOT IN ('won','lost')`));
  return { by, total, due: Number(due?.n ?? 0) };
}

export async function listStaff() {
  await ready();
  return db.select({ id: schema.users.id, name: schema.users.name, active: schema.users.active })
    .from(schema.users).orderBy(asc(schema.users.name));
}

