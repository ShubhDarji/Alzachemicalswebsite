'use client';
import { useActionState, startTransition, useRef, type ReactNode } from 'react';
import { CircleAlert, CircleCheck, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { buttonVariants } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';

type State = { ok: boolean; message: string; errors?: string[] } | null;

/**
 * Wraps a Server Action with a status message. Submits through a transition
 * so the form keeps what the user typed when the server returns an error.
 */
export function ActionForm({
  action, children, className, submitLabel = 'Save', submitClass = buttonVariants(), resetOnSuccess = false, clearOnSuccess = [], stickyActions = false,
}: {
  action: (prev: State, fd: FormData) => Promise<State>;
  children: ReactNode;
  className?: string;
  submitLabel?: string;
  submitClass?: string;
  resetOnSuccess?: boolean;
  /** Field names to empty after a successful save, e.g. a note box. */
  clearOnSuccess?: string[];
  /** Keep the save button pinned to the bottom of the viewport (long forms). */
  stickyActions?: boolean;
}) {
  const ref = useRef<HTMLFormElement>(null);
  const [state, dispatch, pending] = useActionState(async (prev: State, fd: FormData) => {
    const r = await action(prev, fd);
    if (r?.ok && resetOnSuccess) ref.current?.reset();
    if (r?.ok) for (const n of clearOnSuccess) {
      const el = ref.current?.elements.namedItem(n);
      if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) el.value = '';
    }
    return r;
  }, null);
  return (
    <form
      ref={ref}
      className={className ?? 'flex flex-col gap-5'}
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => dispatch(fd));
      }}
    >
      {children}
      <div
        className={cn(
          'flex flex-wrap items-center gap-3',
          stickyActions && 'sticky bottom-0 z-10 -mx-4 border-t bg-muted/95 px-4 py-3 backdrop-blur supports-[backdrop-filter]:bg-muted/80 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8',
        )}
      >
        <button type="submit" className={submitClass} disabled={pending}>
          {pending && <Loader2 className="animate-spin" aria-hidden="true" />}
          {pending ? 'Saving...' : submitLabel}
        </button>
        <span aria-live="polite" className="text-sm font-medium">
          {state && !pending && (
            <span className={cn('inline-flex items-center gap-1.5', state.ok ? 'text-emerald-700' : 'text-destructive')}>
              {state.ok ? <CircleCheck className="size-4" aria-hidden="true" /> : <CircleAlert className="size-4" aria-hidden="true" />}
              {state.message}
            </span>
          )}
        </span>
      </div>
      {state && !state.ok && !pending && state.errors && state.errors.length > 0 && (
        <Alert variant="destructive" className="basis-full border-red-200 bg-red-50">
          <CircleAlert aria-hidden="true" />
          <AlertDescription>
            <ul className="m-0 list-disc space-y-0.5 pl-4">
              {state.errors.map((e) => <li key={e}>{e}</li>)}
            </ul>
          </AlertDescription>
        </Alert>
      )}
    </form>
  );
}
