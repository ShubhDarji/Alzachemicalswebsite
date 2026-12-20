import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getUser } from '@/lib/auth';
import { LoginForm } from '@/components/admin/LoginForm';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { loginAction } from './actions';

export const metadata: Metadata = { title: 'Sign in' };

export default async function LoginPage() {
  if (await getUser()) redirect('/admin/leads');
  return (
    <main className="adm-shell grid min-h-svh place-items-center bg-muted px-4 py-10">
      <Card className="w-full max-w-sm gap-6 py-8">
        <CardHeader className="justify-items-center gap-3 px-7 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.svg" alt="Alza Chemicals" width={130} height={78} className="mx-auto mb-1 block h-auto w-[130px]" />
          <CardTitle>
            <h1 className="m-0 font-display text-2xl font-semibold tracking-normal">Sign in to admin</h1>
          </CardTitle>
          <CardDescription>For Alza staff. Use the email and password you were given.</CardDescription>
        </CardHeader>
        <CardContent className="px-7">
          <LoginForm action={loginAction} />
        </CardContent>
      </Card>
    </main>
  );
}
