'use client';

import { Turnstile, turnstileOn } from '@/components/Turnstile';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';

type OpenOpts = { source: string; interest?: string };
type LeadCtx = { open(opts: OpenOpts): void };

const Ctx = createContext<LeadCtx | null>(null);

export function useLead(): LeadCtx {
  const c = useContext(Ctx);
  if (!c) throw new Error('useLead must be used inside <LeadProvider>');
  return c;
}

const WA_TEXT = "Hi Alza Chemicals, I'm interested in your products.";
const FIELDS = ['name', 'phone', 'email', 'company', 'city'] as const;
type Field = (typeof FIELDS)[number];
type Errors = Partial<Record<Field | 'message' | 'form', string>>;

const LABELS: Record<Field, string> = {
  name: 'Your name',
  phone: 'Phone',
  email: 'Email',
  company: 'Company',
  city: 'City',
};
const INPUT_PROPS: Record<Field, { type: string; autoComplete: string; inputMode?: 'tel' | 'email' }> = {
  name: { type: 'text', autoComplete: 'name' },
  phone: { type: 'tel', autoComplete: 'tel', inputMode: 'tel' },
  email: { type: 'email', autoComplete: 'email', inputMode: 'email' },
  company: { type: 'text', autoComplete: 'organization' },
  city: { type: 'text', autoComplete: 'address-level2' },
};

function validate(v: Record<string, string>): Errors {
  const e: Errors = {};
  if (v.name.trim().length < 2) e.name = 'Please enter your name.';
  const ph = v.phone.trim();
  const digits = ph.replace(/\D/g, '').length;
  if (!ph) e.phone = 'Please enter your phone number.';
  else if (!/^[\d\s+\-()]+$/.test(ph)) e.phone = 'Use digits, spaces, +, - or () only.';
  else if (digits < 10 || digits > 15) e.phone = 'Please enter a valid phone number (10 to 15 digits).';
  const em = v.email.trim();
  if (!em) e.email = 'Please enter your email.';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)) e.email = 'Please enter a valid email address.';
  if (!v.company.trim()) e.company = 'Please enter your company name.';
  if (!v.city.trim()) e.city = 'Please enter your city.';
  return e;
}

export function LeadProvider({ children, whatsapp = '' }: { children: ReactNode; whatsapp?: string }) {
  const [opts, setOpts] = useState<OpenOpts | null>(null);
  const triggerRef = useRef<HTMLElement | null>(null);

  const open = useCallback((o: OpenOpts) => {
    triggerRef.current = (document.activeElement as HTMLElement) ?? null;
    setOpts(o);
  }, []);
  const close = useCallback(() => setOpts(null), []);
  const value = useMemo(() => ({ open }), [open]);

  return (
    <Ctx.Provider value={value}>
      {children}
      {opts && <LeadModal key={`${opts.source}|${opts.interest ?? ''}`} opts={opts} whatsapp={whatsapp} onClose={close} triggerRef={triggerRef} />}
    </Ctx.Provider>
  );
}

type LeadButtonProps = Omit<React.ComponentProps<typeof Button>, 'asChild' | 'type'> & {
  source: string;
  interest?: string;
  children: ReactNode;
};

/** Opens the brochure form. Renders a shadcn Button (default variant "brand"); extra Button props pass through. */
export function LeadButton({ source, interest, className, children, variant = 'brand', size, onClick, ...rest }: LeadButtonProps) {
  const { open } = useLead();
  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      className={cn('font-bold', className)}
      aria-haspopup="dialog"
      {...rest}
      onClick={(e) => {
        onClick?.(e);
        open({ source, interest });
      }}
    >
      {children}
    </Button>
  );
}

function LeadModal({
  opts,
  whatsapp,
  onClose,
  triggerRef,
}: {
  opts: OpenOpts;
  whatsapp: string;
  onClose: () => void;
  triggerRef: React.RefObject<HTMLElement | null>;
}) {
  const uid = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const firstRef = useRef<HTMLInputElement>(null);
  const successRef = useRef<HTMLHeadingElement>(null);
  const [values, setValues] = useState<Record<string, string>>({ name: '', phone: '', email: '', company: '', city: '', message: '', website: '' });
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ brochureUrl: string } | null>(null);
  const [token, setToken] = useState('');
  const [resetKey, setResetKey] = useState(0);

  // Move focus into the success panel when it appears.
  useEffect(() => {
    if (done) successRef.current?.focus();
  }, [done]);

  function set(k: string, v: string) {
    setValues((s) => ({ ...s, [k]: v }));
    if (errors[k as Field]) setErrors((s) => ({ ...s, [k]: undefined }));
  }

  function focusFirstError(errs: Errors) {
    const k = FIELDS.find((f) => errs[f]);
    if (k) formRef.current?.querySelector<HTMLInputElement>(`[name="${k}"]`)?.focus();
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    const local = validate(values);
    if (Object.keys(local).length) {
      setErrors(local);
      focusFirstError(local);
      return;
    }
    if (turnstileOn && !token) {
      setErrors({ form: 'One moment: we are checking your browser. Please press the button again in a few seconds, or call or WhatsApp us.' });
      return;
    }
    setBusy(true);
    setErrors({});
    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...values, source: opts.source, interest: opts.interest ?? '', turnstile: token }),
      });
      const data = (await res.json().catch(() => null)) as
        | { ok: true; brochureUrl: string }
        | { ok: false; errors?: Errors }
        | null;
      if (data && data.ok) {
        setDone({ brochureUrl: data.brochureUrl || '' });
      } else {
        const errs: Errors = data && !data.ok && data.errors ? data.errors : { form: 'Something went wrong. Please try again or call us.' };
        setErrors(errs);
        focusFirstError(errs);
        setResetKey((k) => k + 1); // tokens are single use
      }
    } catch {
      setErrors({ form: 'Network error. Please check your connection and try again.' });
    } finally {
      setBusy(false);
    }
  }

  const wa = whatsapp.replace(/\D/g, '');
  const waHref = wa ? `https://wa.me/${wa}?text=${encodeURIComponent(WA_TEXT)}` : '';
  const title = 'font-display text-2xl leading-[1.2] font-semibold text-foreground';
  const sub = 'text-[0.95rem] leading-normal text-muted-foreground';

  return (
    <Dialog open onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent
        data-lead-dialog
        className={cn(
          'block max-h-[calc(100dvh-48px)] overflow-y-auto overscroll-contain rounded-2xl px-7 pt-8 pb-6 shadow-[0_24px_64px_rgba(17,24,39,0.28)] sm:max-w-[560px]',
          // Phones: bottom sheet.
          'max-sm:top-auto max-sm:bottom-0 max-sm:max-h-[92dvh] max-sm:max-w-full max-sm:translate-y-0 max-sm:rounded-b-none max-sm:px-4 max-sm:pb-[calc(20px+env(safe-area-inset-bottom))] max-sm:data-[state=open]:slide-in-from-bottom',
          '[&>[data-slot=dialog-close]]:top-3 [&>[data-slot=dialog-close]]:right-3 [&>[data-slot=dialog-close]]:grid [&>[data-slot=dialog-close]]:size-10 [&>[data-slot=dialog-close]]:place-items-center [&>[data-slot=dialog-close]]:rounded-md [&>[data-slot=dialog-close]]:hover:bg-muted [&>[data-slot=dialog-close]_svg]:size-5',
        )}
        onOpenAutoFocus={(e) => {
          e.preventDefault();
          firstRef.current?.focus();
        }}
        onCloseAutoFocus={(e) => {
          // Return focus to whatever opened the form; if it is gone (e.g. the closed mobile menu), to its toggle.
          e.preventDefault();
          const t = triggerRef.current;
          if (t && document.contains(t)) t.focus();
          else document.querySelector<HTMLElement>('[data-lead-return]')?.focus();
        }}
      >
        {done ? (
          <div className="flex flex-col items-stretch gap-3 pt-2 text-center">
            <div className="mx-auto mb-1 grid size-14 place-items-center rounded-full bg-secondary text-primary" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="28" height="28">
                <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <DialogTitle ref={successRef} tabIndex={-1} className={cn(title, 'mx-8 outline-none')}>
              Thank you, {values.name.trim().split(/\s+/)[0]}
            </DialogTitle>
            {done.brochureUrl ? (
              <>
                <DialogDescription className={cn(sub, 'mb-2')}>Your brochure is ready. Our team will also call you shortly.</DialogDescription>
                <Button asChild variant="default" size="xl" className="h-14 text-[1.0625rem] font-bold">
                  <a href={done.brochureUrl} target="_blank" rel="noopener noreferrer">Download brochure</a>
                </Button>
              </>
            ) : (
              <DialogDescription className={cn(sub, 'mb-2')}>
                We have your details. Our team will send the brochure to you on WhatsApp or email shortly.
              </DialogDescription>
            )}
            {waHref && (
              <Button asChild variant="outline" size="xl" className="font-bold text-brand-dark hover:border-primary hover:bg-white">
                <a href={waHref} target="_blank" rel="noopener noreferrer">Chat on WhatsApp</a>
              </Button>
            )}
          </div>
        ) : (
          <form ref={formRef} onSubmit={onSubmit} noValidate>
            <DialogTitle className={cn(title, 'mb-2 pr-8')}>Get the Alza Chemicals brochure</DialogTitle>
            <DialogDescription className={cn(sub, 'mb-5')}>
              {opts.interest ? (
                <>
                  Interested in <strong className="text-foreground">{opts.interest}</strong>. Share your details and get the brochure instantly.
                </>
              ) : (
                'Share your details and get the brochure instantly. Our team will call you with prices.'
              )}
            </DialogDescription>

            {errors.form && (
              <p className="mb-4 rounded-md border border-[#fecdca] bg-[#fef3f2] px-3 py-2.5 text-[0.9rem] text-[#b42318]" role="alert">
                {errors.form}
              </p>
            )}

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              {FIELDS.map((f, i) => {
                const id = `${uid}-${f}`;
                const err = errors[f];
                return (
                  <div key={f} className={cn('flex min-w-0 flex-col gap-1.5', (f === 'name' || f === 'email') && 'sm:col-span-2')}>
                    <Label htmlFor={id} className="gap-1 font-bold">
                      {LABELS[f]} <span aria-hidden="true" className="text-[#b42318]">*</span>
                    </Label>
                    <Input
                      ref={i === 0 ? firstRef : undefined}
                      id={id}
                      name={f}
                      {...INPUT_PROPS[f]}
                      required
                      aria-required="true"
                      aria-invalid={err ? true : undefined}
                      aria-describedby={err ? `${id}-err` : undefined}
                      value={values[f]}
                      onChange={(e) => set(f, e.target.value)}
                      maxLength={f === 'email' ? 200 : f === 'phone' ? 30 : 150}
                      className="h-11 text-base"
                    />
                    {err && (
                      <p id={`${id}-err`} className="text-[0.8125rem] text-[#b42318]">
                        {err}
                      </p>
                    )}
                  </div>
                );
              })}
              <div className="flex min-w-0 flex-col gap-1.5 sm:col-span-2">
                <Label htmlFor={`${uid}-message`} className="gap-1 font-bold">
                  What do you need? <span className="font-normal text-muted-foreground">(optional)</span>
                </Label>
                <Textarea
                  id={`${uid}-message`}
                  name="message"
                  rows={3}
                  maxLength={2000}
                  placeholder="Product, grade, pack size, monthly quantity"
                  value={values.message}
                  onChange={(e) => set('message', e.target.value)}
                  aria-invalid={errors.message ? true : undefined}
                  aria-describedby={errors.message ? `${uid}-message-err` : undefined}
                  className="min-h-20 resize-y text-base [field-sizing:fixed]"
                />
                {errors.message && <p id={`${uid}-message-err`} className="text-[0.8125rem] text-[#b42318]">{errors.message}</p>}
              </div>
            </div>

            {/* Honeypot: hidden from people and assistive tech, bots fill it in. */}
            <div className="absolute -left-[10000px] size-px overflow-hidden" aria-hidden="true">
              <label htmlFor={`${uid}-website`}>Website</label>
              <input id={`${uid}-website`} name="website" type="text" tabIndex={-1} autoComplete="off" value={values.website} onChange={(e) => set('website', e.target.value)} />
            </div>

            <Turnstile onToken={setToken} resetKey={resetKey} />
            <Button type="submit" size="xl" className="mt-5 w-full font-bold disabled:cursor-progress disabled:opacity-70" disabled={busy} aria-busy={busy}>
              {busy ? 'Sending...' : 'Get the brochure'}
            </Button>
            <p className="mt-3 text-center text-[0.8125rem] leading-snug text-muted-foreground">
              By sending this form you agree that Alza Chemicals may use these details to reply to your enquiry and send you the brochure.{' '}
              <a href="/privacy" target="_blank" rel="noopener" className="font-medium text-primary underline underline-offset-2">Privacy notice</a>
            </p>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

export default LeadProvider;
