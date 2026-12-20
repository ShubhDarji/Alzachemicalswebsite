'use client';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { CircleAlert, CircleCheck, Loader2, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { confirmTwoFactor, startTwoFactor, type SetupState } from './actions';

export function TwoFactorSetup() {
  const router = useRouter();
  const [setup, setSetup] = useState<SetupState>(null);
  const [code, setCode] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; message: string } | null>(null);
  const [pending, start] = useTransition();

  if (!setup) {
    return (
      <Button type="button" disabled={pending} onClick={() => start(async () => { setMsg(null); setSetup(await startTwoFactor()); })}>
        {pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <ShieldCheck aria-hidden="true" />}
        Turn on two-factor sign-in
      </Button>
    );
  }
  return (
    <div className="grid gap-5 md:grid-cols-[auto_1fr] md:items-start">
      {/* The SVG is generated on our server by the qrcode library from the otpauth URL; it contains no user input. */}
      <div className="w-[200px] rounded-lg border bg-white p-2" aria-label="QR code for your authenticator app" role="img" dangerouslySetInnerHTML={{ __html: setup.qr }} />
      <form
        className="grid max-w-sm gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          start(async () => {
            const r = await confirmTwoFactor(setup.secret, code);
            setMsg(r);
            if (r.ok) { setSetup(null); router.refresh(); }
          });
        }}
      >
        <ol className="m-0 list-decimal space-y-1 pl-5 text-sm text-muted-foreground">
          <li>Install Google Authenticator or Microsoft Authenticator on your phone.</li>
          <li>In the app, tap + and scan this QR code.</li>
          <li>Type the 6-digit code the app shows.</li>
        </ol>
        <p className="m-0 text-xs text-muted-foreground">Can&apos;t scan? Enter this key in the app: <code className="font-mono break-all text-foreground">{setup.secret.match(/.{1,4}/g)?.join(' ')}</code></p>
        <Label htmlFor="setup-code">6-digit code</Label>
        <Input id="setup-code" value={code} onChange={(e) => setCode(e.target.value)} inputMode="numeric" autoComplete="one-time-code" maxLength={7} required className="h-11 font-mono text-lg tracking-[0.3em]" />
        {msg && !msg.ok && <Alert variant="destructive"><CircleAlert aria-hidden="true" /><AlertDescription>{msg.message}</AlertDescription></Alert>}
        <div className="flex gap-2">
          <Button type="submit" disabled={pending}>{pending && <Loader2 className="animate-spin" aria-hidden="true" />}Confirm and turn on</Button>
          <Button type="button" variant="ghost" onClick={() => { setSetup(null); setMsg(null); }}>Cancel</Button>
        </div>
      </form>
      {msg?.ok && <Alert className="md:col-span-2"><CircleCheck aria-hidden="true" /><AlertDescription>{msg.message}</AlertDescription></Alert>}
    </div>
  );
}
