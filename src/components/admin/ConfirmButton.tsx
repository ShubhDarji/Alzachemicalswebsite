'use client';
import { useState, useTransition } from 'react';
import { Loader2 } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from '@/components/ui/alert-dialog';

/** A button that asks for confirmation in a dialog, then runs a bound Server Action. */
export function ConfirmButton({
  action, confirm, children, className = buttonVariants({ variant: 'outline', className: 'border-red-200 text-destructive hover:bg-red-50 hover:text-destructive' }), destructive = true,
}: {
  action: () => Promise<void>;
  confirm: string;
  children: React.ReactNode;
  className?: string;
  /** Red confirm button. Set false for reversible actions such as unpublishing. */
  destructive?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  return (
    <AlertDialog open={open} onOpenChange={(o) => { if (!pending) setOpen(o); }}>
      <AlertDialogTrigger asChild>
        <button type="button" className={className} disabled={pending}>
          {pending ? 'Working...' : children}
        </button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="m-0 font-sans text-lg font-semibold">{confirm}</AlertDialogTitle>
          <AlertDialogDescription className="sr-only">Confirm or cancel this action.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            variant={destructive ? 'destructive' : 'default'}
            disabled={pending}
            onClick={(e) => {
              e.preventDefault();
              start(async () => { await action(); setOpen(false); });
            }}
          >
            {pending && <Loader2 className="animate-spin" aria-hidden="true" />}
            {pending ? 'Working...' : children}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
