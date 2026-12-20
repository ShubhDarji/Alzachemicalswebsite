import Link from 'next/link';
import { ArrowLeft, CircleCheck, CircleAlert } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { Alert, AlertDescription } from '@/components/ui/alert';

/** Shared building blocks for admin pages. Server-safe (no hooks). */

export const LEAD_LABEL: Record<string, string> = { new: 'New', contacted: 'Contacted', quoted: 'Quoted', won: 'Won', lost: 'Lost' };

/** Status colours used for lead statuses and reused for published / hidden states. */
export const STATUS_TONE: Record<string, string> = {
  new: 'bg-sky-100 text-sky-800',
  contacted: 'bg-violet-100 text-violet-800',
  quoted: 'bg-amber-100 text-amber-900',
  won: 'bg-emerald-100 text-emerald-800',
  lost: 'bg-slate-100 text-slate-600',
};

export function StatusBadge({ tone, children, className }: { tone: string; children: React.ReactNode; className?: string }) {
  return <Badge variant="secondary" className={cn('rounded-full font-semibold', STATUS_TONE[tone], className)}>{children}</Badge>;
}

export function PageHeader({ title, children, back }: { title: React.ReactNode; children?: React.ReactNode; back?: { href: string; label: string } }) {
  return (
    <div className="mb-6">
      {back && (
        <Link href={back.href} className="mb-2 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground no-underline hover:text-primary">
          <ArrowLeft className="size-4" aria-hidden="true" />{back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="m-0 font-display text-2xl font-semibold tracking-normal text-foreground sm:text-[1.75rem]">{title}</h1>
        {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
      </div>
    </div>
  );
}

export function Field({ label, htmlFor, hint, children, className }: { label: React.ReactNode; htmlFor?: string; hint?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn('flex min-w-0 flex-col gap-2', className)}>
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {hint && <p className="m-0 text-[0.8125rem] leading-snug text-muted-foreground">{hint}</p>}
    </div>
  );
}

/** A native select styled like shadcn inputs. Native so it posts with GET forms and empty-string options work. */
export function Select({ className, ...props }: React.ComponentProps<typeof NativeSelect>) {
  return (
    <div className="w-full [&>[data-slot=native-select-wrapper]]:w-full">
      <NativeSelect className={cn('h-10 bg-background', className)} {...props} />
    </div>
  );
}

export const inputClass = 'h-10 bg-background';

export function Flash({ children, error }: { children: React.ReactNode; error?: boolean }) {
  return (
    <Alert
      role={error ? 'alert' : 'status'}
      variant={error ? 'destructive' : 'default'}
      className={cn('mb-5', error ? 'border-red-200 bg-red-50' : 'border-emerald-200 bg-emerald-50 text-emerald-900')}
    >
      {error ? <CircleAlert aria-hidden="true" /> : <CircleCheck aria-hidden="true" />}
      <AlertDescription className={error ? '' : 'text-emerald-900'}>{children}</AlertDescription>
    </Alert>
  );
}

export function EmptyState({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed bg-card px-6 py-14 text-center">
      <p className="m-0 text-base font-semibold text-foreground">{title}</p>
      <p className="m-0 mt-1 text-sm text-muted-foreground">{children}</p>
    </div>
  );
}

/** Wraps a shadcn Table in a bordered card; the table scrolls horizontally on narrow screens. */
export function TableCard({ children, footer }: { children: React.ReactNode; footer?: React.ReactNode }) {
  return (
    <div className="overflow-hidden rounded-xl border bg-card shadow-sm [&_thead_th]:bg-muted [&_thead_th]:px-3 [&_thead_th]:text-xs [&_thead_th]:font-semibold [&_thead_th]:tracking-wide [&_thead_th]:text-muted-foreground [&_td]:px-3 [&_td]:py-2.5">
      {children}
      {footer && <p className="m-0 border-t px-4 py-2.5 text-sm text-muted-foreground">{footer}</p>}
    </div>
  );
}

export const linkClass = 'font-semibold text-primary no-underline hover:underline underline-offset-4';

export function Thumb({ src, className }: { src?: string | null; className?: string }) {
  return src
    // eslint-disable-next-line @next/next/no-img-element
    ? <img src={src} alt="" className={cn('block h-10 w-13 rounded-md border object-cover', className)} />
    : <span aria-hidden="true" className={cn('block h-10 w-13 rounded-md border bg-[repeating-linear-gradient(45deg,var(--color-muted),var(--color-muted)_6px,#eceef2_6px,#eceef2_12px)]', className)} />;
}
