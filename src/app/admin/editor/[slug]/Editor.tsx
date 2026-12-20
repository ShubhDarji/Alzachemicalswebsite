'use client';
import { useEffect, useRef, useState } from 'react';
import { Puck, type Config, type Data } from '@puckeditor/core';
import '@puckeditor/core/puck.css';
import { toast } from 'sonner';
import { ArrowLeft, ExternalLink, Loader2, Save, Send } from 'lucide-react';
import { config, type PageMeta } from '@/puck/config';
import { fieldTypes } from '@/puck/fields';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';

type Saved = 'never' | 'draft' | 'published';

export function Editor({ slug, title, initial, meta, livePath, hasPublished }: {
  slug: string; title: string; initial: Data; meta: PageMeta; livePath: string; hasPublished: boolean;
}) {
  const latest = useRef<Data>(initial);
  const [busy, setBusy] = useState<false | 'draft' | 'publish'>(false);
  const [dirty, setDirty] = useState(false);
  const [saved, setSaved] = useState<Saved>(hasPublished ? 'published' : 'never');
  const [live, setLive] = useState(hasPublished);
  const [confirmOpen, setConfirmOpen] = useState(false);

  // Warn before leaving with unsaved edits.
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  async function save(publish: boolean) {
    setBusy(publish ? 'publish' : 'draft');
    try {
      const res = await fetch(`/api/admin/pages/${slug}`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ data: latest.current, publish }),
      });
      const out = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(out.error || 'The page was not saved. Check your connection and try again.');
      setDirty(false);
      setSaved(publish ? 'published' : 'draft');
      if (publish) setLive(true);
      toast.success(publish ? 'Published' : 'Draft saved', { description: publish ? 'Visitors now see this version.' : 'Visitors still see the published version.' });
    } catch (e) {
      toast.error(publish ? 'Not published' : 'Draft not saved', { description: e instanceof Error ? e.message : 'Try again.' });
    } finally {
      setBusy(false);
    }
  }

  const status = dirty
    ? { label: 'Unsaved changes', cls: 'border-amber-300 bg-amber-50 text-amber-800' }
    : saved === 'published' ? { label: 'Published', cls: 'border-emerald-200 bg-emerald-50 text-emerald-800' }
    : saved === 'draft' ? { label: live ? 'Draft saved, not published' : 'Draft saved' , cls: 'border-border bg-secondary text-secondary-foreground' }
    : { label: 'Not published yet', cls: 'border-border bg-muted text-muted-foreground' };

  return (
    <div className="fixed inset-0 z-50 bg-background">
      <Puck
        config={config as unknown as Config}
        data={initial}
        metadata={meta}
        headerTitle={`Editing: ${title}`}
        onChange={(d) => { latest.current = d; setDirty(true); }}
        onPublish={(d) => { latest.current = d; setConfirmOpen(true); }}
        overrides={{
          fieldTypes,
          headerActions: () => (
            <div className="flex flex-nowrap items-center gap-1.5 whitespace-nowrap">
              <Badge variant="outline" role="status" aria-live="polite" className={`h-7 px-2.5 text-xs ${status.cls}`}>{status.label}</Badge>
              <Button asChild variant="ghost" size="sm">
                {/* A full page load on purpose: it fires the "unsaved changes" warning, which client navigation would skip. */}
                {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
                <a href="/admin/pages" aria-label="Back to pages"><ArrowLeft aria-hidden="true" /><span className="hidden 2xl:inline">Back to pages</span></a>
              </Button>
              {live && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button asChild variant="ghost" size="sm">
                      <a href={livePath} target="_blank" rel="noopener"><ExternalLink aria-hidden="true" /><span className="hidden xl:inline">View live</span></a>
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent className="z-[1000]">Opens the published page in a new tab</TooltipContent>
                </Tooltip>
              )}
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="outline" size="sm" disabled={!!busy} onClick={() => save(false)}>
                    {busy === 'draft' ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Save aria-hidden="true" />}
                    {busy === 'draft' ? 'Saving...' : 'Save draft'}
                  </Button>
                </TooltipTrigger>
                <TooltipContent className="z-[1000]">Saves your changes without showing them to visitors</TooltipContent>
              </Tooltip>
              <Button variant="brand" size="sm" disabled={!!busy} onClick={() => setConfirmOpen(true)}>
                {busy === 'publish' ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Send aria-hidden="true" />}
                {busy === 'publish' ? 'Publishing...' : 'Publish'}
              </Button>
            </div>
          ),
        }}
      />
      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent className="z-[1001]">
          <AlertDialogHeader>
            <AlertDialogTitle>Publish {title}?</AlertDialogTitle>
            <AlertDialogDescription>Visitors will see this version of the page straight away.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep editing</AlertDialogCancel>
            <AlertDialogAction variant="brand" onClick={() => save(true)}>Publish</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
