import type { Metadata } from 'next';
import { eq } from 'drizzle-orm';
import { CircleAlert, ShieldCheck } from 'lucide-react';
import { db, ready, schema } from '@/db';
import { requireUser } from '@/lib/auth';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { ActionForm } from '@/components/admin/ActionForm';
import { Field, PageHeader, StatusBadge } from '@/components/admin/ui';
import { changePassword, disableTwoFactor } from './actions';
import { TwoFactorSetup } from './TwoFactorSetup';

export const metadata: Metadata = { title: 'My account' };

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ weak?: string }> }) {
  const u = await requireUser();
  const { weak } = await searchParams;
  await ready();
  const row = await db.query.users.findFirst({ where: eq(schema.users.id, u.id) });
  const twoFactor = !!row?.totpSecret;

  return (
    <>
      <PageHeader title="My account" />
      <p className="-mt-3 mb-5 text-sm text-muted-foreground">{u.name}, {u.email}</p>

      {weak && (
        <Alert variant="destructive" className="mb-5 border-red-200 bg-red-50">
          <CircleAlert aria-hidden="true" />
          <AlertTitle>Please set a stronger password now</AlertTitle>
          <AlertDescription>Your password is short or is the setup password. Anyone who guesses it can see every lead.</AlertDescription>
        </Alert>
      )}

      <div className="grid gap-5 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Change password</CardTitle>
            <CardDescription>At least 12 characters. A short sentence you will remember works well. Other devices are signed out.</CardDescription>
          </CardHeader>
          <CardContent>
            <ActionForm action={changePassword} resetOnSuccess className="grid max-w-md gap-4" submitLabel="Change password">
              <Field label="Current password" htmlFor="current"><Input id="current" name="current" type="password" autoComplete="current-password" required className="h-10" /></Field>
              <Field label="New password" htmlFor="next"><Input id="next" name="next" type="password" autoComplete="new-password" minLength={12} required className="h-10" /></Field>
              <Field label="New password again" htmlFor="confirm"><Input id="confirm" name="confirm" type="password" autoComplete="new-password" minLength={12} required className="h-10" /></Field>
            </ActionForm>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="grid-cols-[1fr_auto]">
            <div>
              <CardTitle className="flex items-center gap-2"><ShieldCheck className="size-5 text-primary" aria-hidden="true" />Two-factor sign-in</CardTitle>
              <CardDescription className="mt-1.5">After your password, you also type a code from your phone. A stolen password alone is then not enough.</CardDescription>
            </div>
            <StatusBadge tone={twoFactor ? 'won' : 'lost'}>{twoFactor ? 'On' : 'Off'}</StatusBadge>
          </CardHeader>
          <CardContent>
            {twoFactor ? (
              <ActionForm action={disableTwoFactor} resetOnSuccess className="grid max-w-md gap-4" submitLabel="Turn off two-factor">
                <p className="m-0 text-sm text-muted-foreground">To turn it off, confirm with your password and a current code.</p>
                <Field label="Password" htmlFor="off-current"><Input id="off-current" name="current" type="password" autoComplete="current-password" required className="h-10" /></Field>
                <Field label="6-digit code" htmlFor="off-code"><Input id="off-code" name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={7} required className="h-10 font-mono" /></Field>
              </ActionForm>
            ) : (
              <TwoFactorSetup />
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
