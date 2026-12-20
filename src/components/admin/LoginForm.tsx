'use client';
import { useActionState, useState } from 'react';
import { CircleAlert, Loader2, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';

type State = { ok: boolean; message: string; needCode?: boolean } | null;

export function LoginForm({ action }: { action: (prev: State, fd: FormData) => Promise<State> }) {
  const [state, formAction, pending] = useActionState(action, null);
  const needCode = !!state?.needCode;
  // Controlled, because React clears uncontrolled fields after each submit and step 2 needs them.
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  return (
    <form action={formAction} className="flex flex-col gap-5">
      {/* Email and password stay in the form for the second step; they are re-checked with the code. */}
      <div className={needCode ? 'sr-only' : 'flex flex-col gap-2'}>
        <Label htmlFor="email">Email</Label>
        <Input className="h-10" id="email" name="email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} autoFocus={!needCode} />
      </div>
      <div className={needCode ? 'sr-only' : 'flex flex-col gap-2'}>
        <Label htmlFor="password">Password</Label>
        <Input className="h-10" id="password" name="password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
      </div>
      {needCode && (
        <div className="flex flex-col gap-2">
          <Label htmlFor="code" className="flex items-center gap-1.5"><ShieldCheck className="size-4 text-primary" aria-hidden="true" />Code from your authenticator app</Label>
          <Input
            className="h-12 text-center font-mono text-xl tracking-[0.4em]" id="code" name="code" required autoFocus
            inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{6,7}" maxLength={7} placeholder="123456"
          />
          <p className="text-sm text-muted-foreground">Open Google Authenticator (or the app you set up) and type the 6-digit code for Alza Chemicals Admin.</p>
        </div>
      )}
      {state && !state.ok && state.message && (
        <Alert variant="destructive" className="border-red-200 bg-red-50">
          <CircleAlert aria-hidden="true" />
          <AlertDescription>{state.message}</AlertDescription>
        </Alert>
      )}
      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending && <Loader2 className="animate-spin" aria-hidden="true" />}
        {pending ? 'Checking...' : needCode ? 'Verify and sign in' : 'Sign in'}
      </Button>
    </form>
  );
}
