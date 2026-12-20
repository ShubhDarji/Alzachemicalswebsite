import type { Metadata } from 'next';
import { asc } from 'drizzle-orm';
import { db, ready, schema } from '@/db';
import { requireAdmin } from '@/lib/auth';
import { cn } from '@/lib/utils';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { ActionForm } from '@/components/admin/ActionForm';
import { Field, PageHeader, Select, StatusBadge } from '@/components/admin/ui';
import { fmtDateTime } from '../../_lib/util';
import { createUser, resetPassword, resetTwoFactor, updateUser } from './actions';
import { ConfirmButton } from '@/components/admin/ConfirmButton';

export const metadata: Metadata = { title: 'Users' };

const inline = 'flex flex-wrap items-end gap-3 [&>[data-slot=alert]]:basis-full';
const secondary = buttonVariants({ variant: 'outline', className: 'h-10' });

export default async function UsersPage() {
  const me = await requireAdmin();
  await ready();
  const users = await db.select({
    id: schema.users.id, name: schema.users.name, email: schema.users.email, role: schema.users.role,
    active: schema.users.active, createdAt: schema.users.createdAt, totp: schema.users.totpSecret,
  }).from(schema.users).orderBy(asc(schema.users.name));

  return (
    <>
      <PageHeader title="Users" />
      <p className="-mt-3 mb-5 text-sm text-muted-foreground">Admins can change everything. Sales users only see leads.</p>

      <div className="grid gap-4">
        {users.map((u) => {
          const self = u.id === me.id;
          return (
            <Card key={u.id} className={cn('gap-4', !u.active && 'bg-muted/60')}>
              <CardHeader className="grid-cols-[1fr_auto]">
                <div className="min-w-0">
                  <CardTitle className="text-base">{u.name}{self && <span className="font-normal text-muted-foreground"> (you)</span>}</CardTitle>
                  <p className="m-0 mt-1 text-sm break-words text-muted-foreground">{u.email}, added {fmtDateTime(u.createdAt)}</p>
                </div>
                <StatusBadge tone={u.active ? 'won' : 'lost'}>{u.active ? 'Active' : 'Deactivated'}</StatusBadge>
              </CardHeader>
              <CardContent>
                <div className="grid gap-6 lg:grid-cols-[1fr_auto_1fr]">
                  <ActionForm action={updateUser.bind(null, u.id)} className={inline} submitLabel="Save" submitClass={secondary}>
                    <Field label="Role" htmlFor={`role-${u.id}`} className="min-w-40 flex-1">
                      <Select id={`role-${u.id}`} name="role" defaultValue={u.role} disabled={self}>
                        <option value="admin">Admin</option>
                        <option value="sales">Sales</option>
                      </Select>
                      {self && <input type="hidden" name="role" value="admin" />}
                    </Field>
                    <div className="flex h-10 items-center gap-2.5">
                      <Switch id={`active-${u.id}`} name="active" defaultChecked={u.active} disabled={self} />
                      <Label htmlFor={`active-${u.id}`} className="font-normal">Active</Label>
                      {self && <input type="hidden" name="active" value="on" />}
                    </div>
                  </ActionForm>
                  <Separator orientation="vertical" className="hidden lg:block" />
                  <ActionForm action={resetPassword.bind(null, u.id)} className={inline} submitLabel="Reset password" submitClass={secondary} resetOnSuccess>
                    <Field label="New password" htmlFor={`pw-${u.id}`} className="min-w-48 flex-1">
                      <Input className="h-10 bg-background" id={`pw-${u.id}`} name="password" type="password" minLength={10} autoComplete="new-password" required />
                    </Field>
                  </ActionForm>
                </div>
                {self && <p className="m-0 mt-3 text-[0.8125rem] text-muted-foreground">You cannot deactivate or demote yourself.</p>}
                <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                  <span>Two-factor sign-in: <strong className="text-foreground">{u.totp ? 'On' : 'Off'}</strong></span>
                  {u.totp && !self && (
                    <ConfirmButton action={resetTwoFactor.bind(null, u.id)} confirm={`Turn off two-factor sign-in for ${u.name}? Use this only if they lost their phone. They will be signed out and should turn it on again.`}>
                      Reset two-factor
                    </ConfirmButton>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card className="mt-6">
        <CardHeader><CardTitle className="text-base">Add a user</CardTitle></CardHeader>
        <CardContent>
          <ActionForm action={createUser} submitLabel="Create user" resetOnSuccess>
            <div className="grid items-start gap-5 md:grid-cols-2">
              <Field label="Name" htmlFor="nu-name">
                <Input className="h-10 bg-background" id="nu-name" name="name" required minLength={2} maxLength={80} />
              </Field>
              <Field label="Email" htmlFor="nu-email">
                <Input className="h-10 bg-background" id="nu-email" name="email" type="email" required autoComplete="off" />
              </Field>
              <Field label="Role" htmlFor="nu-role">
                <Select id="nu-role" name="role" defaultValue="sales">
                  <option value="sales">Sales (leads only)</option>
                  <option value="admin">Admin (everything)</option>
                </Select>
              </Field>
              <Field label="Temporary password" htmlFor="nu-pw" hint="At least 10 characters.">
                <Input className="h-10 bg-background" id="nu-pw" name="password" type="password" minLength={10} required autoComplete="new-password" />
              </Field>
            </div>
          </ActionForm>
        </CardContent>
      </Card>
    </>
  );
}
